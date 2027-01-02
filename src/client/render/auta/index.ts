import {autoType, zielona} from '../../../shared/catalog/auta.ts'
import {Shape} from '../kit.ts'
import {kolo} from './kolo.ts'
import {type Auto, type Detal, type Lampa, MY, type Projekt, TABLICA, zbuduj, zgas} from './nadwozie.ts'
import {PRAD} from './prad.ts'
import {ROBOCZE} from './robocze.ts'
import {SPORTOWE} from './sportowe.ts'
import {SWOJSKIE} from './swojskie.ts'
import {TERENOWE} from './terenowe.ts'
import {ULICZNE, UZYTKOWE} from './uzytkowe.ts'
import {ZAGRANICZNE} from './zagraniczne.ts'

/** Klucz to id z katalogu */
export const PROJEKTY: Readonly<Record<string, Projekt>> = {
  ...SWOJSKIE,
  ...ZAGRANICZNE,
  ...TERENOWE,
  ...SPORTOWE,
  ...PRAD,
  ...UZYTKOWE,
  ...ULICZNE,
  ...ROBOCZE
}

const made = new Map<string, Auto>()
function auto(id: string, color: string, detal: Detal, kola = true, otwarte = false): Auto {
  const key = `${id}|${color}|${detal}|${kola}|${otwarte}`
  let a = made.get(key)
  if (!a) {
    const p = PROJEKTY[id]
    if (!p) throw new Error(`Auto bez modelu: ${autoType(id).name}`)
    made.set(key, (a = zbuduj(p, color, detal, kola, zielona(autoType(id).fuel) ? TABLICA.zielona : TABLICA.biala, otwarte)))
  }
  return a
}

/**
 * Model auta: przód w +X, koła na y = 0, środek w (0, 0). Wynik jest wspólny dla wszystkich aut tego koloru.
 * Bez `kola` zostaje samo nadwozie, a koła z `wheelModel` rysuje się osobno w miejscach z `wheelSpots`, żeby się kręciły.
 * Drzwi do góry są otwarte na wystawie, a w jeździe (`otwarte` na false) zamknięte.
 */
export const autoModel = (id: string, color: string, kola = true, otwarte = true): Shape =>
  auto(id, color, 0, kola, otwarte && maSkrzydla(id)).s
/** Czy drzwi tego auta podnoszą się do góry */
export const maSkrzydla = (id: string): boolean => PROJEKTY[id]?.skrzydla !== undefined
/** To samo auto do ruchu ulicznego: bez klamek i szczelin */
export const autoModelMid = (id: string, color: string): Shape => auto(id, color, 1).s
/** Z daleka: sama sylwetka, szyby i światła */
export const autoModelFar = (id: string, color: string): Shape => auto(id, color, 2).s

const dark = new WeakMap<Shape, Shape>()
/** Każdy z powyższych modeli po zgaszeniu świateł, czyli zaparkowany */
export function autoOff(lit: Shape): Shape {
  let s = dark.get(lit)
  if (!s) dark.set(lit, (s = zgas(lit)))
  return s
}

export interface WheelSpot {
  x: number
  y: number
  z: number
  r: number
  wide: number
}
const plain = (id: string): Auto => auto(id, autoType(id).colors[0]!, 2)
/** Środki lic kół; z > 0 to prawa strona */
export const wheelSpots = (id: string): readonly WheelSpot[] => plain(id).spots()

/** Gdzie świecą światła stop: dokładnie na tylnych lampach tego auta */
export const lampyStop = (id: string): readonly Lampa[] => plain(id).stopy

const wheels = new Map<string, Shape>()
/** Koło tylnej osi o osi Z, licem w +Z; na lewą stronę obraca się je o 180° wokół pionu, a na inne osie skaluje do ich `r` */
export function wheelModel(id: string): Shape {
  let s = wheels.get(id)
  if (!s) {
    const {r, wide} = wheelSpots(id)[0]!
    wheels.set(id, (s = new Shape()))
    kolo(s, r, wide, PROJEKTY[id]!.k.felga, 0)
  }
  return s
}

/** W aucie bez dachu widać, kto siedzi za kierownicą */
export const isOpen = (id: string): boolean => !PROJEKTY[id]!.k.cab && !PROJEKTY[id]!.k.budka

/** Jak wysoko sięga głowa w aucie bez dachu */
export const headroom = (id: string): number => (PROJEKTY[id]!.k.dach ?? Infinity) * MY

/** Gdzie jest głowa kierowcy */
export const seatSpot = (id: string): readonly [number, number, number] => plain(id).glowa()
