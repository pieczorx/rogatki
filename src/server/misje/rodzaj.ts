import {distance, type Point} from '../../shared/geo.ts'
import type {Msg} from '../../shared/i18n/tlumacz.ts'
import {type MisjaKrok, type Postac, type Rodzina, ZASIEG_ROZMOWY} from '../../shared/misje.ts'
import type {Okolica} from './okolica.ts'

/** Krok w szkicu: silnik zamienia `naCzas` na limit policzony z długości drogi */
export interface Krok extends MisjaKrok {
  /** Ile razy więcej czasu, niż potrzebuje ktoś, kto biegnie */
  naCzas?: number
}

export interface Szkic {
  title: Msg
  prosba: Msg
  puenta: Msg
  kto: Postac
  kroki: Krok[]
  /** Ile to roboty poza samym chodzeniem, 0-6 */
  trud: number
}

export interface Rodzaj {
  rodzina: Rodzina
  /** Od którego poziomu */
  poziom?: number
  /** Nadaje się na pierwszą sprawę w życiu: jedna prosta czynność, blisko, za darmo, bez pośpiechu i na nogach */
  start?: true
  /** Wystarczy jej kawałek suchej ziemi, więc wypełnia propozycje tam, gdzie inne się nie układają */
  pewna?: true
  /** Tani warunek, zanim zaczniemy szukać miejsc */
  gdy?: (o: Okolica) => boolean
  zrob: (o: Okolica) => Szkic
  /** Część dłuższej historii: pokazuje się dopiero po poprzedniej */
  watek?: {id: string; czesc: number; z: number}
}

type Dodatki = Partial<Omit<Krok, 'co' | 'text' | 'at'>>

export const idz = (at: Point, text: Msg, o: Dodatki & {r?: number} = {}): Krok => {
  const {r = 3, ...rest} = o
  return {co: 'idz', text, at: {x: at.x, y: at.y, r}, ...rest}
}

export const gadaj = (kto: Postac, text: Msg, mowi: Msg, o: Dodatki = {}): Krok => ({
  co: 'rozmowa',
  text,
  at: {x: kto.x, y: kto.y, r: ZASIEG_ROZMOWY},
  kto,
  mowi,
  ...o
})

/** Guzik w jednym miejscu; z `need` trzeba nacisnąć kilka razy */
export const zrob = (at: Point, text: Msg, guzik: Msg, o: Dodatki & {r?: number} = {}): Krok => {
  const {r = ZASIEG_ROZMOWY, ...rest} = o
  return {co: 'akcja', text, at: {x: at.x, y: at.y, r}, guzik, ...rest, ...(rest.need && {have: 0})}
}

/** Koło, w którym mieszczą się wszystkie punkty */
export function kolo(points: readonly Point[], zapas = 4): {x: number; y: number; r: number} {
  const x = points.reduce((sum, q) => sum + q.x, 0) / points.length
  const y = points.reduce((sum, q) => sum + q.y, 0) / points.length
  return {x, y, r: Math.ceil(Math.max(...points.map(q => distance(q.x, q.y, x, y)))) + zapas}
}

/** Ten sam guzik w kilku miejscach */
export const wszedzie = (punkty: NonNullable<MisjaKrok['punkty']>, text: Msg, guzik: Msg, o: Dodatki = {}): Krok => ({
  co: 'akcja',
  text,
  at: kolo(punkty),
  punkty,
  guzik,
  have: 0,
  need: punkty.length,
  ...o
})

/** Coś leży gdzieś w kole o promieniu `r`, a dokładne miejsce widać dopiero z bliska */
export function szukaj(o: Okolica, gdzie: Point, r: number, text: Msg, guzik: Msg, d: Dodatki = {}): Krok {
  const a = o.los() * Math.PI * 2
  const off = o.los() * r * 0.7
  return {
    co: 'akcja',
    text,
    at: {x: gdzie.x + Math.cos(a) * off, y: gdzie.y + Math.sin(a) * off, r},
    punkty: [{x: gdzie.x, y: gdzie.y}],
    ukryte: true,
    guzik,
    have: 0,
    need: 1,
    ...d
  }
}

/** Liczy coś, co i tak robi się w grze */
export const policz = (licznik: Krok['licznik'], need: number, text: Msg, o: Dodatki & {at?: Krok['at']} = {}): Krok => ({
  co: 'licz',
  text,
  licznik,
  have: 0,
  need,
  ...o
})
