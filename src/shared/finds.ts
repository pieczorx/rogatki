import {type Season, SEASON_MS, weatherAt, yearAt} from './climate.ts'
import {type Dir, DX, DY, inWorld, SIDES, tileKey} from './geo.ts'
import type {TileView} from './rail.ts'
import {chance, hash} from './random.ts'
import {Terrain} from './worldgen.ts'

/**
 * Znaleziska: co leży w trawie, wynika z ziarna i zegara, więc nic nie trzeba wysyłać.
 * Serwer pamięta tylko, co kto już podniósł, i sprawdza to tą samą funkcją, którą klient rysuje.
 */

export type FindGroup = 'grzyby' | 'owoce' | 'kwiaty' | 'las' | 'plaza' | 'swieta' | 'zguby'

interface FindSpec {
  name: string
  group: FindGroup
  price: number
  joke: string
}

export const FINDS = {
  borowik: {name: 'Borowik', group: 'grzyby', price: 14, joke: 'Miejsca nie zdradzamy nawet rodzinie.'},
  kurka: {name: 'Kurka', group: 'grzyby', price: 9, joke: 'Nie gdacze. Sprawdzone.'},
  maslak: {name: 'Maślak', group: 'grzyby', price: 7, joke: 'Śliski typ.'},
  muchomor: {name: 'Muchomor', group: 'grzyby', price: 3, joke: 'Ładny. Do zupy tylko raz.'},
  truskawka: {name: 'Truskawka', group: 'owoce', price: 8, joke: 'Kaszubska, jak każda.'},
  jagody: {name: 'Jagody', group: 'owoce', price: 9, joke: 'Teraz zęby pasują do munduru.'},
  jablko: {name: 'Jabłko', group: 'owoce', price: 6, joke: 'Spadło niedaleko od jabłoni.'},
  krokus: {name: 'Krokus', group: 'kwiaty', price: 10, joke: 'Obok stoi zakaz zrywania. Tamten zostaje.'},
  tulipan: {name: 'Tulipan', group: 'kwiaty', price: 8, joke: 'Na przeprosiny za spóźnienie.'},
  chaber: {name: 'Chaber', group: 'kwiaty', price: 7, joke: 'Rolnik mówi, że to chwast. Poeta milczy.'},
  szyszka: {name: 'Szyszka', group: 'las', price: 6, joke: 'Sosna rzuciła pierwsza.'},
  kasztan: {name: 'Kasztan', group: 'las', price: 6, joke: 'Brakuje tylko zapałek i będzie konik.'},
  muszla: {name: 'Muszla', group: 'plaza', price: 7, joke: 'Słychać morze i komunikat o opóźnieniu.'},
  bursztyn: {name: 'Bursztyn', group: 'plaza', price: 45, joke: 'W środku komar z biletem miesięcznym.'},
  jajko: {name: 'Pisanka', group: 'swieta', price: 20, joke: 'Zając twierdzi, że to nie jego.'},
  prezent: {name: 'Prezent', group: 'swieta', price: 28, joke: 'Pewnie skarpety.'},
  parasol: {name: 'Parasol', group: 'zguby', price: 16, joke: 'Zgubiony w dniu, gdy przestało padać.'},
  walizka: {name: 'Walizka', group: 'zguby', price: 26, joke: 'W środku druga walizka.'},
  szczeka: {name: 'Sztuczna szczęka', group: 'zguby', price: 22, joke: 'Właściciel nic nie mówi.'},
  rekawiczka: {name: 'Rękawiczka', group: 'zguby', price: 9, joke: 'Lewa. Zawsze lewa.'},
  kanapka: {name: 'Kanapka', group: 'zguby', price: 12, joke: 'Z jajkiem. Przedział był pusty nie bez powodu.'}
} as const satisfies Record<string, FindSpec>

export type FindId = keyof typeof FINDS
export const FIND_IDS = Object.keys(FINDS) as FindId[]
export const findOf = (id: FindId): FindSpec => FINDS[id]

/** Co tyle rosną nowe: cztery razy w ciągu pory roku */
export const FIND_MS = SEASON_MS / 4
export const findEpoch = (time: number): number => Math.floor(time / FIND_MS)

/** Jedno miejsce na znalezisko przypada na kwadrat o takim boku */
export const FIND_CELL = 11
/** Tak daleko sięga łapa */
export const FIND_REACH = 2.1
/** Co które pole toru ma przy sobie zgubę */
const LOST_EVERY = 26

export interface FindSpot {
  x: number
  y: number
  find: FindId
}

type Share = readonly [FindId, number]

/** Co rośnie na danym terenie: szanse sumują się do mniej niż 1, reszta to puste miejsce */
function sharesFor(kind: Terrain, season: Season, quarter: number, afterStorm: boolean): readonly Share[] {
  const holiday: Share[] =
    season === 'wiosna' && quarter === 1
      ? [['jajko', 0.3]]
      : season === 'zima' && (quarter === 1 || quarter === 2)
        ? [['prezent', 0.22]]
        : []
  if (kind === Terrain.BEACH) return [['bursztyn', afterStorm ? 0.75 : 0.03], ...(season === 'zima' ? [] : ([['muszla', 0.2]] as const))]
  if (kind === Terrain.FOREST) {
    if (season === 'jesien')
      return [
        ['borowik', 0.2],
        ['kurka', 0.2],
        ['maslak', 0.16],
        ['muchomor', 0.16],
        ['kasztan', 0.08]
      ]
    if (season === 'lato')
      return [
        ['jagody', 0.5],
        ['kurka', 0.1]
      ]
    return [...holiday, ['szyszka', season === 'zima' ? 0.35 : 0.25]]
  }
  if (kind === Terrain.GRASS || kind === Terrain.FIELD || kind === Terrain.HILL) {
    if (season === 'wiosna') return [...holiday, ['krokus', quarter < 2 ? 0.3 : 0.05], ['tulipan', 0.2]]
    if (season === 'lato')
      return [
        ['truskawka', 0.34],
        ['chaber', 0.16]
      ]
    if (season === 'jesien')
      return [
        ['jablko', 0.24],
        ['kasztan', 0.16]
      ]
    return holiday
  }
  return []
}

/** Czy pole jest wolne: znalezisko nie leży pod domem ani na szynach */
const free = (w: TileView, x: number, y: number): boolean =>
  inWorld(x, y) && !w.blocked(x, y) && !w.rail(x, y) && !w.tram(x, y) && !w.road(x, y)

/** To, co wspólne dla całego rozdania; liczy się rzadko, a pyta o nie każda komórka */
let shared: {epoch: number; season: Season; quarter: number; storm: boolean} | null = null
function deal(epoch: number): NonNullable<typeof shared> {
  if (shared?.epoch === epoch) return shared
  const start = epoch * FIND_MS
  const {season, progress} = yearAt(start + FIND_MS / 2)
  const storm = [0, 1, 2, 3].some(i => weatherAt(start - i * 3 * 60_000).kind === 'burza')
  return (shared = {epoch, season, quarter: Math.floor(progress * 4), storm})
}

/** Znalezisko w komórce siatki albo null */
export function findInCell(w: TileView, seed: number, cellX: number, cellY: number, epoch: number): FindSpot | null {
  const h = hash(cellX, cellY, seed ^ Math.imul(epoch, 7919))
  const x = cellX * FIND_CELL + (h % FIND_CELL)
  const y = cellY * FIND_CELL + ((h >>> 8) % FIND_CELL)
  let roll = chance(h, 3, 5)
  const {season, quarter, storm} = deal(epoch)
  for (const [find, share] of sharesFor(w.kind(x, y), season, quarter, storm)) {
    roll -= share
    if (roll < 0) return free(w, x, y) ? {x, y, find} : null
  }
  return null
}

const LOST: readonly FindId[] = ['parasol', 'rekawiczka', 'kanapka', 'walizka', 'szczeka', 'rekawiczka', 'parasol', 'kanapka']

/** Zguba, która wypadła z pociągu na tym polu toru, albo null */
export function lostAt(w: TileView, seed: number, x: number, y: number, epoch: number): FindSpot | null {
  if (!w.rail(x, y)) return null
  const h = hash(x, y, seed ^ Math.imul(epoch, 104_729))
  if (h % LOST_EVERY) return null
  const d = SIDES[(h >>> 9) & 3]! as Dir
  const at = {x: x + DX[d], y: y + DY[d]}
  const kind = w.kind(at.x, at.y)
  if (kind < Terrain.BEACH || kind > Terrain.HILL || !free(w, at.x, at.y)) return null
  return {...at, find: LOST[(h >>> 12) & 7]!}
}

/** Co leży na tym polu. Tak serwer sprawdza, czy klient naprawdę coś znalazł. */
export function findAt(w: TileView, seed: number, x: number, y: number, time: number): FindId | null {
  const epoch = findEpoch(time)
  const grown = findInCell(w, seed, Math.floor(x / FIND_CELL), Math.floor(y / FIND_CELL), epoch)
  if (grown?.x === x && grown.y === y) return grown.find
  for (const d of SIDES) {
    const lost = lostAt(w, seed, x + DX[d], y + DY[d], epoch)
    if (lost?.x === x && lost.y === y) return lost.find
  }
  return null
}

/** Wszystko, co leży w prostokącie pól */
export function findsIn(w: TileView, seed: number, x0: number, y0: number, x1: number, y1: number, time: number): FindSpot[] {
  const epoch = findEpoch(time)
  const out = new Map<number, FindSpot>()
  const add = (s: FindSpot | null): void => {
    if (!s || s.x < x0 || s.y < y0 || s.x > x1 || s.y > y1) return
    // Dwa tory mogą zgubić coś na to samo pole: rozstrzyga to samo pytanie, które zada serwer
    const find = findAt(w, seed, s.x, s.y, time)
    if (find) out.set(tileKey(s.x, s.y), {x: s.x, y: s.y, find})
  }
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = y0 - 1; y <= y1 + 1; y++) if (w.rail(x, y)) add(lostAt(w, seed, x, y, epoch))
  for (let cx = Math.floor(x0 / FIND_CELL); cx <= Math.floor(x1 / FIND_CELL); cx++)
    for (let cy = Math.floor(y0 / FIND_CELL); cy <= Math.floor(y1 / FIND_CELL); cy++) add(findInCell(w, seed, cx, cy, epoch))
  return [...out.values()]
}

/** Co rośnie w tej chwili, do kalendarza */
export function growsNow(time: number): FindId[] {
  const {season, quarter, storm} = deal(findEpoch(time))
  const kinds = [Terrain.FOREST, Terrain.GRASS, Terrain.BEACH]
  return [...new Set(kinds.flatMap(k => sharesFor(k, season, quarter, storm).map(([id]) => id)))]
}
