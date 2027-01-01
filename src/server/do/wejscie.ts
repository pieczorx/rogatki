import {BUILD_RANGE, canUse, REACH, type Tool, TOOL_LEVEL} from '../../shared/balance.ts'
import {naBilet, type Polka} from '../../shared/bilet.ts'
import {gotowy} from '../../shared/budowy.ts'
import {type Dir, distance, inWorld, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import type {Action, ActionResult} from '../../shared/protocol.ts'
import {type Layer, MAX_TILES, type Szyny} from '../../shared/rail.ts'
import type {PlanWiaduktu} from '../../shared/wiadukty.ts'
import {maBilet} from '../bilet-stan.ts'
import {type Game, refuse} from '../game.ts'
import {otwarte} from '../klucze.ts'
import type {Building, Player} from '../types.ts'

/** Moduł czynności: zwraca wynik dla swoich czynności, a dla cudzych undefined */
export type Doer = (g: Game, p: Player, a: Action) => ActionResult | undefined

const TOOL_NAMES: Record<Tool, string> = {
  tunel: 'Tunele',
  trakcja: 'Trakcja',
  trolejbus: 'Sieć trolejbusowa',
  tramwaj: 'Tramwaje',
  maszynista: 'Maszyniści',
  przejazd: 'Lepsze przejazdy',
  droga: 'Drogi'
}

export const needTool = (p: Player, tool: Tool): void => {
  if (!canUse(tool, p.level)) refuse(msg('{co} od poziomu {poziom}', {co: msg(TOOL_NAMES[tool]), poziom: TOOL_LEVEL[tool]}))
}

/** Rzecz z katalogu, do której trzeba dorosnąć */
export const needLevel = (p: Player, {name, level = 1}: {name: string; level?: number}): void => {
  if (level > p.level) refuse(msg('{co}: od poziomu {poziom}', {co: msg(name), poziom: level}))
}

/**
 * Rzecz na bilet miesięczny. Pyta się o to tylko przy kupowaniu i budowaniu, nigdy przy tym, co ktoś już ma. Na serwerze bez
 * kasy albo bez logowania nikt nie miałby jak kupić biletu, więc wszystko jest tam dla wszystkich.
 */
export const needBilet = (g: Game, p: Player, polka: Polka, {id, name}: {id: string; name: string}): void => {
  if (naBilet(polka, id) && otwarte().bilet && !maBilet(g, p.id)) refuse(msg('{co}: z biletem miesięcznym', {co: msg(name)}))
}

export const needNear = (p: Player, x: number, y: number, range = BUILD_RANGE): void => {
  if (distance(p.x, p.y, x + 0.5, y + 0.5) > range) refuse('Za daleko, trzeba podejść bliżej')
}

/** Na placu budowy nikt jeszcze nie sprzedaje, nie naprawia i nie woduje */
export const needGotowy = (b: Building): void => {
  if (!gotowy(b)) refuse('Tu jeszcze trwa budowa')
}

export const needReach = (p: Player, x: number, y: number): void => needNear(p, x, y, REACH + 4)

// Wiadomość z sieci może zawierać cokolwiek, więc pola sprawdzamy, zanim trafią do reguł gry

export const int = (v: unknown): number =>
  typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 2 ** 31 ? v : refuse('Zła liczba')
/** Liczba sztuk do kupienia albo sprzedania */
export const amount = (v: unknown, most = 999): number => {
  const n = int(v)
  return n >= 1 && n <= most ? n : refuse('Zła liczba')
}
export const tile = (x: unknown, y: unknown): Point => {
  const p = {x: int(x), y: int(y)}
  return inWorld(p.x, p.y) ? p : refuse('Tam kończy się świat')
}
export const tiles = (v: unknown): Point[] => {
  if (!Array.isArray(v) || !v.length || v.length > MAX_TILES) return refuse(msg('Naraz najwyżej {n} {n|pole|pola|pól}', {n: MAX_TILES}))
  return v.map((p: unknown) => (Array.isArray(p) ? tile(p[0], p[1]) : refuse('Złe pole')))
}
/** Wiadukty w planie toru; resztę sprawdza `checkTrack` */
export const wiadukty = (v: unknown): PlanWiaduktu[] =>
  v === undefined
    ? []
    : Array.isArray(v) && v.length <= MAX_TILES
      ? v.map((one: Partial<PlanWiaduktu> | null) => ({type: text(one?.type), at: int(one?.at), n: int(one?.n)}))
      : refuse('Zła liczba')
export const layer = (v: unknown): Layer => (v === 'tram' || v === 'bus' || v === 'woda' ? v : 'rail')
/** Warstwa z szynami: drogę buduje się osobną czynnością */
export const szyny = (v: unknown): Szyny => (v === 'tram' ? 'tram' : 'rail')
export const text = (v: unknown): string => (typeof v === 'string' ? v : '')
export const dir = (v: unknown): Dir => {
  const d = int(v)
  return d >= 0 && d < 8 ? (d as Dir) : refuse('Zły kierunek')
}
