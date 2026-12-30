import {Matrix4, Quaternion, Vector3} from 'three'
import {statekType} from '../../../shared/catalog/statki.ts'
import {Shape} from '../kit.ts'
import {DREWNIANE} from './drewno.ts'
import {JACHTY} from './jacht.ts'
import {pelnaLadownia} from './ladownie.ts'
import {czysc, Lodz, type ProjektStatku, type StatekPart, type StatekSeat} from './lodz.ts'
import {MEMY} from './mem.ts'
import {MOTOROWE} from './motor.ts'
import {PASAZERSKIE} from './pasazer.ts'
import {PROMY} from './promy.ts'
import {ROBOCZE} from './praca.ts'
import {WOJENNE} from './wojenny.ts'
import {ZAGLOWE} from './zagiel.ts'

export type {StatekPart, StatekSeat} from './lodz.ts'

/** Klucz to id z katalogu */
export const STATKI_3D: Readonly<Record<string, ProjektStatku>> = {
  ...DREWNIANE,
  ...ZAGLOWE,
  ...MOTOROWE,
  ...JACHTY,
  ...ROBOCZE,
  ...PASAZERSKIE,
  ...PROMY,
  ...WOJENNE,
  ...MEMY
}

const made = new Map<string, Lodz>()
/** Pierwszy gotowy model tego typu: miejsca i światła są takie same w każdym kolorze */
const any = new Map<string, Lodz>()
function statek(id: string, color: string, far = false): Lodz {
  const key = `${id}|${color}|${far}`
  let a = made.get(key)
  if (!a) {
    const p = STATKI_3D[id]
    if (!p) throw new Error(`Statek bez modelu: ${statekType(id).name}`)
    a = new Lodz(p.k, color, far)
    p.rys(a)
    czysc(a.s)
    for (const part of a.parts) if (part.shape) czysc(part.shape)
    made.set(key, a)
    if (!far && !any.has(id)) any.set(id, a)
  }
  return a
}
const plain = (id: string): Lodz => any.get(id) ?? statek(id, statekType(id).colors[0]!)

/**
 * Kadłub z tym, co się na nim nie rusza: dziób w +X, linia wody na y = 0, część podwodna pod nią.
 * Wynik jest wspólny dla wszystkich statków tego koloru, więc nie wolno go zmieniać.
 */
export const statekModel = (id: string, color: string): Shape => statek(id, color).s

/** Żagle, wiosła, śruby, radary, wieże, bandery i dymy. Bryły są wspólne, więc takie same części da się rysować kopiami. */
export const statekParts = (id: string, color: string): readonly StatekPart[] => statek(id, color).parts

/** Gdzie stoją i siedzą ludzie. Pierwszy jest sternik, a miejsc jest tyle, ile `seats` w katalogu. */
export const statekSeats = (id: string): readonly StatekSeat[] => plain(id).seats

export const statekLights = (id: string): Lodz['lights'] => plain(id).lights

const [os, pion, obrot] = [new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Quaternion()]
/** Deski pomostu nad wodą i mniej więcej długość klapy */
const [POMOST, DLUGA] = [0.25, 0.55]
/** Klapa promu: `w` 1 = podniesiona, 0 = leży na pomoście */
export function klapaNa(p: StatekPart, w: number, into: Matrix4): Matrix4 {
  const lezy = Math.asin((POMOST - p.y) / DLUGA)
  const kat = new Quaternion().setFromAxisAngle(pion, p.turn).multiply(obrot.setFromAxisAngle(os, lezy + w * (1.4 - lezy)))
  return into.compose(new Vector3(p.x, p.y, p.z), kat, new Vector3(1, 1, 1))
}

const together = (a: Lodz, kinds: (p: StatekPart) => boolean): Shape => {
  const s = new Shape().add(a.s)
  for (const p of a.parts) {
    if (!p.shape || !kinds(p)) continue
    if (p.kind === 'rampa') s.place(p.shape, klapaNa(p, 1, new Matrix4()))
    else s.add(p.shape, p.x, p.y, p.z, p.turn)
  }
  return s
}

const whole = new Map<string, Shape>()
const once = (key: string, make: () => Shape): Shape => {
  let s = whole.get(key)
  if (!s) whole.set(key, (s = make()))
  return s
}

/** Cały statek razem z częściami w spoczynku i towarem w odkrytej ładowni: do miniatur, na lawetę i do postoju w porcie */
export const statekShape = (id: string, color: string): Shape =>
  once(`${id}|${color}`, () => {
    const s = together(statek(id, color), () => true)
    const towar = pelnaLadownia(id)
    return towar ? s.add(towar) : s
  })

/** Z daleka: sama sylwetka, bez ruchomych części, relingów i drobiazgów, a na kotwicy także bez żagli */
export const statekModelFar = (id: string, color: string, sails = true): Shape =>
  once(`${id}|${color}|far${sails}`, () => together(statek(id, color, true), p => (p.kind === 'zagiel' && sails) || p.kind === 'wieza'))
