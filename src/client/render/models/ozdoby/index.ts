import {colorOf, type OzdobaType, ozdobaType} from '../../../../shared/catalog/ozdoby.ts'
import {tr} from '../../../../shared/i18n/tlumacz.ts'
import {Shape} from '../../kit.ts'
import type {Ekran} from '../../tablice.ts'
import {textWidth, write} from '../napisy.ts'
import {MODELE_BANERY} from './banery.ts'
import {Forma, type Model, type Zarowka} from './forma.ts'
import {MODELE_LAMPKI} from './lampki.ts'
import {MODELE_LATARNIE} from './latarnie.ts'
import {MODELE_NEONY} from './neony.ts'
import {MODELE_OCHRONA, SMIGLO, smiglo} from './ochrona.ts'
import {MODELE_OGIEN} from './ogien.ts'
import {MODELE_OGROD} from './ogrod.ts'
import {MODELE_POMNIKI} from './pomniki.ts'
import {MODELE_SWIETA} from './swieta.ts'
import {MODELE_TABLICE, rama} from './tablice.ts'
import {MODELE_ULICA} from './ulica.ts'

const MODELE: Record<string, Model> = {
  ...MODELE_LATARNIE,
  ...MODELE_LAMPKI,
  ...MODELE_OGIEN,
  ...MODELE_NEONY,
  ...MODELE_ULICA,
  ...MODELE_OGROD,
  ...MODELE_SWIETA,
  ...MODELE_POMNIKI,
  ...MODELE_OCHRONA,
  ...MODELE_TABLICE,
  ...MODELE_BANERY
}

export interface OzdobaModel {
  shape: Shape
  bulbs: readonly Zarowka[]
  screens: readonly Ekran[]
  /** Najwyższy punkt */
  tall: number
}

const made = new Map<string, OzdobaModel>()

export const hasModel = (type: OzdobaType): boolean => Object.hasOwn(MODELE, type.id) || type.image !== undefined

/** Drobiazg na środku, frontem do +Z. Ten sam typ i kolor to zawsze ten sam obiekt. */
export function ozdobaModel(id: string, color?: string): OzdobaModel {
  const type = ozdobaType(id)
  const paint = (type.tint ? color : undefined) ?? colorOf(type)
  const key = `${id}|${paint}`
  let model = made.get(key)
  if (!model) {
    const f = new Forma(type, paint)
    const build = MODELE[id] ?? (type.image ? rama : null)
    if (!build) throw new Error(`Drobiazg bez modelu: ${id}`)
    build(f)
    let tall = 0
    for (let i = 1; i < f.s.position.length; i += 3) tall = Math.max(tall, f.s.position[i]!)
    made.set(key, (model = {shape: f.s, bulbs: f.bulbs, screens: f.screens, tall}))
  }
  return model
}

/** Do katalogu: ten sam model, a na nim przykładowy napis z prawdziwych liter, bo obrazek nie zna tekstur */
export function obrazOzdoby(id: string, color?: string): Shape {
  const {shape, screens} = ozdobaModel(id, color)
  // W świecie śmigło kręci się osobno (zywioly/slady.ts), a na obrazku musi być na swoim miejscu
  if (id === 'wentylator') return new Shape().add(shape).add(smiglo(), 0, SMIGLO.y, SMIGLO.z)
  const front = screens.filter(e => e.empty && !e.turn && !e.lean)
  if (!front.length) return shape
  const s = new Shape().add(shape)
  for (const e of front) {
    if (e.paper) s.box(e.x, e.y - e.h / 2, e.z - 0.001, e.w, e.h, 0.001, e.paper, {bottom: true})
    const text = tr(e.empty!)
    const words = text.split(' ')
    const most = Math.max(1, Math.min(4, Math.round(Math.sqrt((textWidth(text) * e.h) / (e.w * 1.3)))))
    const wide = textWidth(text) / most
    const lines = ['']
    for (const word of words) {
      const line = lines.at(-1)!
      if (line && textWidth(`${line} ${word}`) > wide * 1.12 && lines.length < most) lines.push(word)
      else lines[lines.length - 1] = line ? `${line} ${word}` : word
    }
    const h = Math.min((e.h * 0.8) / (lines.length * 1.3), (e.w * 0.94) / Math.max(...lines.map(textWidth)) / 0.8)
    const ink = e.ink === 'kolor' ? (color ?? colorOf(ozdobaType(id))) : (e.ink ?? '#23283a')
    s.as({neon: e.neon ?? 0, season: 'czysty'}, () => {
      for (const [i, line] of lines.entries())
        write(s, 0, e.x, e.y + ((lines.length - 1) / 2 - i) * h * 1.35, e.z, line, h, ink, {fit: e.w * 0.94, bold: 1.3})
    })
  }
  return s
}
