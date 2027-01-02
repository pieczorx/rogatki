import {chunkAt, distance, tileKey} from '../../../shared/geo.ts'
import type {SekretId} from '../../../shared/sekrety/index.ts'
import type {Scenka} from '../../../shared/sekrety/scenki.ts'
import {sekretObok} from '../../do/sekrety.ts'
import type {Game, Session} from '../../game.ts'
import type {Player} from '../../types.ts'

/** Scenka, która właśnie trwa, i to, co wie o niej tylko serwer */
export interface Trwa extends Scenka {
  /** Od ilu milisekund trwania i z ilu pól liczy się, że ktoś ją widział; null = odkrycie przychodzi inną drogą */
  widac: {po: number; zasieg: number} | null
  /** Pola, na których nikt teraz nie jedzie */
  pola?: readonly number[]
  /** Kto już o niej wie */
  komu: WeakSet<Session>
}
export type NowaScenka = Omit<Scenka, 'nr' | 'los' | 'kat' | 'od'> &
  Partial<Pick<Scenka, 'kat' | 'od'>> & {widac?: Trwa['widac']; pola?: readonly number[]}

interface Scena {
  nr: number
  lista: Map<number, Trwa>
  /** Pole -> do kiedy nikt tędy nie jedzie, bo ktoś mały albo bardzo duży stoi na środku */
  zajete: Map<number, number>
}
const sceny = new WeakMap<Game, Scena>()
export function scenaOf(g: Game): Scena {
  let s = sceny.get(g)
  if (!s) sceny.set(g, (s = {nr: 1, lista: new Map(), zajete: new Map()}))
  return s
}

/** Tyle scenek naraz mieści się na świecie, w którym gra pięćdziesiąt osób; więcej znaczyłoby błąd */
const NAJWIECEJ = 240
const WIDAC = {po: 2500, zasieg: 13}

const sam = ({widac: _w, pola: _p, komu: _k, ...s}: Trwa): Scenka => s

function pokaz(g: Game, s: Trwa): void {
  const key = chunkAt(s.x, s.y)
  for (const q of g.sessions.values()) {
    if (s.komu.has(q) || !q.chunks.has(key)) continue
    s.komu.add(q)
    g.out.player(q.player.id, 'efekt', {t: 'scenka', s: sam(s)})
  }
}

/** Zaczyna scenkę; każdy, kto ma ją w zasięgu wzroku, dowiaduje się o niej raz */
export function wystaw(g: Game, {widac = WIDAC, pola, ...n}: NowaScenka): Trwa {
  const scena = scenaOf(g)
  const s: Trwa = {
    nr: scena.nr++,
    los: Math.floor(g.random() * 1e6),
    kat: 0,
    od: g.time,
    ...n,
    widac,
    ...(pola && {pola}),
    komu: new WeakSet()
  }
  if (scena.lista.size >= NAJWIECEJ) scena.lista.delete(scena.lista.keys().next().value!)
  scena.lista.set(s.nr, s)
  if (pola) for (const key of pola) scena.zajete.set(key, s.do)
  pokaz(g, s)
  return s
}

/** Coś się w scence zmieniło, więc wszyscy muszą usłyszeć o niej jeszcze raz */
export function zmien(g: Game, s: Trwa, zmiana: Partial<Scenka>): void {
  Object.assign(s, zmiana)
  if (zmiana.etap !== undefined) s.zmiana = g.time
  s.komu = new WeakSet()
  pokaz(g, s)
}

/** Kończy scenkę po chwili, żeby dało się ładnie zejść ze sceny */
export function zwin(g: Game, s: Trwa, po = 2000): void {
  puscRuch(g, s)
  if (s.do > g.time + po) zmien(g, s, {do: g.time + po})
}

export function puscRuch(g: Game, s: Trwa): void {
  const {zajete} = scenaOf(g)
  for (const key of s.pola ?? []) zajete.delete(key)
  delete s.pola
}

/** Czy na tym polu ktoś właśnie przechodzi i trzeba poczekać */
export const zajetePrzezScenke = (g: Game, key: number): boolean => {
  const {zajete} = scenaOf(g)
  return zajete.size > 0 && (zajete.get(key) ?? 0) > g.time
}
export const saZajete = (g: Game): boolean => scenaOf(g).zajete.size > 0

/** Trwające scenki danego rodzaju */
export function* trwajace(g: Game, co: Scenka['co']): Generator<Trwa> {
  for (const s of scenaOf(g).lista.values()) if (s.co === co && s.do > g.time) yield s
}
export function trwa(g: Game, co: Scenka['co'], ref: number): Trwa | undefined {
  for (const s of trwajace(g, co)) if (s.ref === ref) return s
  return undefined
}
export const blisko = (g: Game, co: Scenka['co'], x: number, y: number, far: number): boolean => {
  for (const s of trwajace(g, co)) if (distance(s.x, s.y, x, y) < far) return true
  return false
}

/** Przyczepione do pociągu, auta albo gracza jedzie razem z nim */
function zaKim(g: Game, s: Trwa): void {
  if (s.ref === undefined) return
  const t = g.world.trains.get(s.ref)
  if (t && JEDZIE.has(s.co)) Object.assign(s, g.trainSpot(t))
}
const JEDZIE: ReadonlySet<Scenka['co']> = new Set(['cyberklocek-caly', 'mis-pasazer', 'kot-na-dachu', 'drezyna-ekspres', 'rytm-trabienia'])

/** Raz na sekundę: kto doszedł, ten dowiaduje się o scence, a kto patrzy dość długo, ten ją odkrywa */
export function stepScenki(g: Game): void {
  const {lista, zajete} = scenaOf(g)
  for (const [key, until] of zajete) if (until <= g.time) zajete.delete(key)
  for (const s of lista.values()) {
    if (s.do <= g.time) {
      lista.delete(s.nr)
      continue
    }
    zaKim(g, s)
    pokaz(g, s)
    if (s.widac && g.time - s.od >= s.widac.po) sekretObok(g, s.co as SekretId, s.x, s.y, s.widac.zasieg)
  }
}

/** Gracze w promieniu. Samo `playersNear` oddaje wszystkich z całego kawałka mapy, czyli także kogoś dziesięć pól dalej. */
export function* wPoblizu(g: Game, x: number, y: number, far: number): Generator<Player> {
  for (const p of g.playersNear(x, y, far)) if (distance(p.x, p.y, x, y) <= far) yield p
}

export const poleOf = (x: number, y: number): number => tileKey(Math.floor(x), Math.floor(y))
