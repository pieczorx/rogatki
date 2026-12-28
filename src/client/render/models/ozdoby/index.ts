import {colorOf, type OzdobaType, ozdobaType} from '../../../../shared/catalog/ozdoby.ts'
import type {Shape} from '../../kit.ts'
import type {Ekran} from '../../tablice.ts'
import {MODELE_BANERY} from './banery.ts'
import {Forma, type Model, type Zarowka} from './forma.ts'
import {MODELE_LAMPKI} from './lampki.ts'
import {MODELE_LATARNIE} from './latarnie.ts'
import {MODELE_TABLICE, rama} from './tablice.ts'

const MODELE: Record<string, Model> = {...MODELE_LATARNIE, ...MODELE_LAMPKI, ...MODELE_TABLICE, ...MODELE_BANERY}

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
