import type {StatekType} from './catalog/statki.ts'
import {CHUNK_TILES, chunkAt, DX, DY, inWorld, tileIndex} from './geo.ts'
import {isWater, Terrain} from './worldgen.ts'

/**
 * Głębokość wody. Gracz ma móc ją policzyć na palcach: każde pole szerokości rzeki to pół metra pod kilem. Jeziora i morze
 * są głębokie już przy brzegu, a dalej jeszcze głębsze. Wszystko wynika z samych rodzajów pól, więc serwer i przeglądarka
 * mają zawsze te same liczby, a w terenie nic się nie zmienia.
 */

/** Metry pod kilem na każde pole szerokości rzeki */
export const NA_POLE = 0.5
/** Szersza rzeka nie jest już głębsza; środek jeziora ma tyle samo */
export const RZEKA_MAX = 6
/** Przy samym brzegu i ile przybywa na każde pole dalej */
export const JEZIORO = {brzeg: 4, dalej: 0.5} as const
export const MORZE = {brzeg: 10, dalej: 2, max: 40} as const

/** Tyle pól od siebie szuka się brzegu: dalszy nic już nie zmienia */
const DALEKO = 15
/** Szerokość liczy się z najszerszego miejsca w okolicy, więc wyrwa w brzegu ani jeden głaz nie robią progu w środku nurtu */
const OKOLICA = 2

/** Tyle z widoku świata trzeba, żeby znać dno */
export interface Dno {
  kind(x: number, y: number): Terrain
}

interface Kawalek {
  /** Szerokość wody w danym polu, w dziesiątych częściach pola; 0 = jeszcze nie liczona */
  szer: Uint8Array
  /** Głębokość w decymetrach; 0 = jeszcze nie liczona */
  dno: Uint16Array
}

/** Tyle kawałków mapy mieści pamięć jednego widoku */
const PAMIETA = 3000
const znane = new WeakMap<Dno, Map<number, Kawalek>>()
/** Ostatnio pytany kawałek: punkty jednej burty leżą zwykle obok siebie */
let ostatni: {view: Dno; key: number; tu: Kawalek} | null = null

function kawalek(view: Dno, x: number, y: number): Kawalek {
  const key = chunkAt(x, y)
  if (ostatni?.view === view && ostatni.key === key) return ostatni.tu
  let all = znane.get(view)
  if (!all) znane.set(view, (all = new Map()))
  let tu = all.get(key)
  if (!tu) {
    if (all.size >= PAMIETA) all.clear()
    all.set(key, (tu = {szer: new Uint8Array(CHUNK_TILES), dno: new Uint16Array(CHUNK_TILES)}))
  }
  ostatni = {view, key, tu}
  return tu
}

const mokro = (view: Dno, x: number, y: number): boolean => inWorld(x, y) && isWater(view.kind(x, y))

/** Ile kroków w tę stronę jest jeszcze woda */
function wBok(view: Dno, x: number, y: number, dx: number, dy: number): number {
  let n = 0
  while (n < DALEKO && mokro(view, x + dx * (n + 1), y + dy * (n + 1))) n++
  return n
}

/** Najkrótsza droga z brzegu na brzeg przez to pole, w dziesiątych częściach pola */
function przekroj(view: Dno, x: number, y: number): number {
  const {szer} = kawalek(view, x, y)
  const i = tileIndex(x, y)
  if (szer[i]) return szer[i]!
  let best = 255
  for (const d of [0, 1, 2, 3] as const) {
    const krok = d & 1 ? 14.14 : 10
    best = Math.min(best, (1 + wBok(view, x, y, DX[d], DY[d]) + wBok(view, x, y, -DX[d], -DY[d])) * krok)
  }
  return (szer[i] = Math.max(1, Math.round(best)))
}

/** Najbliższy ląd: 1 = pole przy samym brzegu */
function odBrzegu(view: Dno, x: number, y: number, most: number): number {
  for (let r = 1; r < most; r++)
    for (let i = -r; i <= r; i++)
      if (!mokro(view, x + i, y - r) || !mokro(view, x + i, y + r) || !mokro(view, x - r, y + i) || !mokro(view, x + r, y + i)) return r
  return most
}

/** Szerokość rzeki w tym miejscu, w polach */
export function szerokosc(view: Dno, x: number, y: number): number {
  let best = 0
  for (let dx = -OKOLICA; dx <= OKOLICA; dx++)
    for (let dy = -OKOLICA; dy <= OKOLICA; dy++) {
      const [u, v] = [x + dx, y + dy]
      // Za cienkim cyplem może być już inna woda, dużo szersza
      if (!mokro(view, u, v) || !mokro(view, x + Math.sign(dx), y + Math.sign(dy)) || !mokro(view, x + (dx >> 1), y + (dy >> 1))) continue
      best = Math.max(best, przekroj(view, u, v))
    }
  return best / 10
}

/** Głębokość wody na polu, w metrach; 0 na lądzie */
export function glebokosc(view: Dno, x: number, y: number): number {
  if (!inWorld(x, y)) return MORZE.max
  const {dno} = kawalek(view, x, y)
  const i = tileIndex(x, y)
  if (!dno[i]) {
    const kind = view.kind(x, y)
    if (!isWater(kind)) return 0
    dno[i] = Math.round(policz(view, kind, x, y) * 10)
  }
  return dno[i]! / 10
}

function policz(view: Dno, kind: Terrain, x: number, y: number): number {
  if (kind === Terrain.RIVER) return Math.min(RZEKA_MAX, szerokosc(view, x, y) * NA_POLE)
  const {brzeg, dalej} = kind === Terrain.LAKE ? JEZIORO : MORZE
  const max = kind === Terrain.LAKE ? RZEKA_MAX : MORZE.max
  return Math.min(max, brzeg + (odBrzegu(view, x, y, Math.ceil((max - brzeg) / dalej) + 1) - 1) * dalej)
}

/** Tyle wody jest na polu tego rodzaju choćby przy samym brzegu; rzeka nic nie obiecuje */
const conajmniej = (kind: Terrain): number => (kind === Terrain.RIVER ? 0 : kind === Terrain.LAKE ? JEZIORO.brzeg : MORZE.brzeg)

/** Czy statek nie dotyka tu dna. Na jeziorze i morzu zwykle wiadomo to od razu, bez mierzenia. */
export const nieSzoruje = (view: Dno, {zanurzenie}: Pick<StatekType, 'zanurzenie'>, x: number, y: number): boolean => {
  const kind = view.kind(x, y)
  return isWater(kind) && (zanurzenie <= conajmniej(kind) || zanurzenie <= glebokosc(view, x, y) + 1e-6)
}

/** Brzegi są zaokrąglone i rzeka się wije, więc kadłub potrzebuje półtora swojej szerokości */
const ZAPAS = 1.5
/** Najwęższa rzeka, którą ten statek przepłynie, w polach: dość głęboka i dość szeroka; `null` = na żadną rzekę nie wejdzie */
export const rzekaDla = ({zanurzenie, width}: Pick<StatekType, 'zanurzenie' | 'width'>): number | null =>
  zanurzenie > RZEKA_MAX ? null : Math.max(1, Math.ceil(zanurzenie / NA_POLE - 1e-6), Math.ceil(width * ZAPAS - 1e-6))
