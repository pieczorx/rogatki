import type {BiomeId} from '../../shared/biomy.ts'
import {czynny, gotowy} from '../../shared/budowy.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {GWIAZDKA_KASA, GWIAZDKA_PUNKTUALNOSC, GWIAZDKA_TLOK} from '../../shared/cele/gwiazdki.ts'
import type {LiniaZGwiazdkami} from '../../shared/cele/typy.ts'
import {distance} from '../../shared/geo.ts'
import {tylkoTowar} from '../../shared/kolejka.ts'
import {obieg} from '../../shared/kursy.ts'
import {przystankiKursu} from '../../shared/linia.ts'
import {Terrain} from '../../shared/worldgen.ts'
import type {Game} from '../game.ts'
import {punktualnoscOf, znanyOdcinek} from '../sim/rozklad.ts'
import {specOf} from '../sim/trains.ts'
import type {Player, Station, Train} from '../types.ts'
import {stanOf} from './stan.ts'
import {ukryty} from './ukryte.ts'

/**
 * Co wiadomo o liniach gracza: jak idą (gwiazdki za tłok, zarobek i punktualność), jak są długie i przez co jadą.
 * Wszystko zbiera się przy okazji zwykłych postojów, więc po restarcie serwera każda linia musi raz przejechać swój kurs.
 */

interface Przebieg {
  /** Po zmianie kursu liczy się od nowa */
  kurs: string
  odjazdy: number
  /** Zapełnienie przy odjeździe, średnia z ostatnich */
  tlok: number
  /** Ile odjazdów z rzędu było pełnych i ile pustych */
  pelne: number
  puste: number
  od: number
  bylo: number
  /** Złotych na minutę */
  zarobek: number
}
const przebiegi = new WeakMap<Train, Przebieg>()

/** Kiedy na przystanku ostatni raz ktoś wysiadł i ile pojazdów stanęło tam od tamtej pory */
const cisza = new WeakMap<Station, {od: number; ile: number}>()

/** Tyle odjazdów trzeba, żeby w ogóle oceniać linię */
const OCENIA_PO = 6
/** Mniejszy pojazd zapełnia się sam, więc pełny kurs nic nie znaczy */
const PELNY_OD = 20
const PUSTY_OD = 100
/** Zarobek liczy się z takich kawałków czasu */
const OKNO_MS = 3 * 60_000

const przebiegOf = (g: Game, t: Train): Przebieg => {
  const kurs = `${t.tryb ?? ''}${przystankiKursu(t)}`
  let p = przebiegi.get(t)
  if (!p || p.kurs !== kurs) przebiegi.set(t, (p = {kurs, odjazdy: 0, tlok: 0, pelne: 0, puste: 0, od: g.time, bylo: t.earned, zarobek: 0}))
  return p
}

/** Pojazd stanął na przystanku */
export function stanal(g: Game, t: Train, s: Station): void {
  if (t.driver?.kind !== 'maszynista' || tylkoTowar(stopTypeOf(s)) || !specOf(t).seats) return
  const c = cisza.get(s)
  if (c) c.ile++
  else cisza.set(s, {od: g.time, ile: 1})
}

/** Ktoś wysiadł */
export const wysiedli = (s: Station): void => void cisza.delete(s)

/** Od kiedy nikt tu nie wysiada, choć pojazdy stają; null, gdy nie ma o czym mówić */
export function ciszaOd(s: Station, najmniej: number): number | null {
  const c = cisza.get(s)
  return c && c.ile >= najmniej ? c.od : null
}

/** Pojazd ruszył z przystanku */
export function ruszyl(g: Game, t: Train): void {
  if (t.driver?.kind !== 'maszynista' || t.stops.length < 2) return
  const owner = g.world.players.get(t.owner)
  const p = przebiegOf(g, t)
  const {seats} = specOf(t)
  p.odjazdy++
  if (g.time - p.od >= OKNO_MS) {
    const teraz = ((t.earned - p.bylo) * 60_000) / (g.time - p.od)
    p.zarobek = p.zarobek ? (p.zarobek + teraz) / 2 : teraz
    p.od = g.time
    p.bylo = t.earned
  }
  if (!seats) return
  const wsrod = t.groups.reduce((sum, one) => sum + one.count, 0)
  p.tlok += (Math.min(1, wsrod / seats) - p.tlok) * Math.max(1 / p.odjazdy, 0.12)
  p.pelne = wsrod >= seats && seats >= PELNY_OD ? p.pelne + 1 : 0
  p.puste = !wsrod && seats >= PUSTY_OD ? p.puste + 1 : 0
  if (!owner) return
  if (p.pelne >= obieg(t.stops.length, t.tryb).length) {
    p.pelne = 0
    g.bump(owner, 'pelne-kursy')
  }
  if (p.puste >= 3) ukryty(g, owner, 'ekspres-powietrze')
}

// --- Linie ---

/** Pojazdy na jednym kursie razem ze swoimi przystankami */
export interface Linia {
  linia: string
  pojazdy: Train[]
  stops: Station[]
  /** Pola w jedną stronę; 0, gdy ktoś jeszcze nie przejechał całej */
  pola: number
}

const jezdzi = (t: Train): boolean => t.driver?.kind === 'maszynista' && t.stops.length > 1

/** W jedną stronę: wahadło od końca do końca, a w pętli połowa kółka */
function dlugosc(t: Train, stops: readonly Station[]): number {
  const n = stops.length
  let pola = 0
  for (let i = 0; i < (t.tryb === 'wahadlo' ? n - 1 : n); i++) {
    const [a, b] = [stops[i]!, stops[(i + 1) % n]!]
    const o = znanyOdcinek(a, b) ?? (t.tryb === 'wahadlo' ? znanyOdcinek(b, a) : undefined)
    if (!o) return 0
    pola += o.pola
  }
  return Math.round(t.tryb === 'wahadlo' ? pola : pola / 2)
}

/** Linie tego gracza, które ktoś prowadzi; promy też */
export function linieOf(g: Game, p: Player): Linia[] {
  const out = new Map<string, Linia>()
  for (const t of g.world.pojazdy()) {
    if (t.owner !== p.id || !jezdzi(t)) continue
    const key = przystankiKursu(t)
    const known = out.get(key)
    if (known) {
      known.pojazdy.push(t)
      continue
    }
    const stops = t.stops.flatMap(id => g.world.stations.get(id) ?? [])
    if (stops.length > 1) out.set(key, {linia: t.linia ?? '', pojazdy: [t], stops, pola: dlugosc(t, stops)})
  }
  return [...out.values()]
}

/** Jak idzie linia; null, gdy jest na to za wcześnie */
export function ocena(l: Linia): LiniaZGwiazdkami | null {
  const znane = l.pojazdy.flatMap(t => {
    const p = przebiegi.get(t)
    return p && p.odjazdy >= OCENIA_PO && specOf(t).seats ? [{t, p}] : []
  })
  if (!znane.length) return null
  const czasy = l.pojazdy.flatMap(t => punktualnoscOf(t) ?? [])
  const srednia = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length)
  return {
    linia: l.linia,
    warstwa: l.pojazdy[0]!.layer,
    od: l.stops[0]!.name,
    do: l.stops.at(-1)!.name,
    pojazdy: l.pojazdy.length,
    tlok: srednia(znane.map(z => z.p.tlok)),
    zarobek: Math.round(znane.reduce((sum, z) => sum + z.p.zarobek, 0)),
    punktualnosc: srednia(czasy),
    pola: l.pola
  }
}

export const ileGwiazdek = (o: LiniaZGwiazdkami): number =>
  Number(o.tlok >= GWIAZDKA_TLOK) + Number(o.zarobek >= GWIAZDKA_KASA) + Number(o.punktualnosc >= GWIAZDKA_PUNKTUALNOSC)

// --- Przez co jadą ---

/** Co tyle pól zagląda się, jaka to kraina: żadna nie jest węższa */
const KROK = 16
const krainyOdcinkow = new WeakMap<readonly number[], ReadonlySet<BiomeId>>()

function krainyPo(g: Game, szkic: readonly number[]): ReadonlySet<BiomeId> {
  const known = krainyOdcinkow.get(szkic)
  if (known) return known
  const out = new Set<BiomeId>()
  for (let i = 0; i + 3 < szkic.length; i += 2) {
    const [ax, ay, bx, by] = [szkic[i]!, szkic[i + 1]!, szkic[i + 2]!, szkic[i + 3]!]
    const n = Math.max(1, Math.ceil(distance(ax, ay, bx, by) / KROK))
    for (let k = 0; k <= n; k++) out.add(g.world.biome(Math.round(ax + ((bx - ax) * k) / n), Math.round(ay + ((by - ay) * k) / n)))
  }
  krainyOdcinkow.set(szkic, out)
  return out
}

/** Krainy za oknem na całej linii */
export function krainyLinii(g: Game, l: Linia): Set<BiomeId> {
  const out = new Set<BiomeId>()
  for (const [i, a] of l.stops.entries()) {
    out.add(g.world.biome(a.x, a.y))
    const b = l.stops[(i + 1) % l.stops.length]!
    const o = znanyOdcinek(a, b)
    if (o) for (const kraina of krainyPo(g, o.szkic)) out.add(kraina)
  }
  return out
}

/** Tak blisko plaży przystanek stoi nad morzem, a takiej drogi trzeba, żeby mówić o dwóch morzach */
const PLAZA = 12
const DALEKO = 300
const nadMorzem = new WeakMap<Station, boolean>()

function morze(g: Game, s: Station): boolean {
  let known = nadMorzem.get(s)
  if (known !== undefined) return known
  known = false
  for (let dy = -PLAZA; dy <= PLAZA && !known; dy += 2)
    for (let dx = -PLAZA; dx <= PLAZA && !known; dx += 2) known = g.world.gen.kind(s.x + dx, s.y + dy) <= Terrain.SEA
  nadMorzem.set(s, known)
  return known
}

export const odMorzaDoMorza = (g: Game, l: Linia): boolean =>
  l.pola > 0 &&
  l.pojazdy[0]!.layer === 'rail' &&
  l.stops.some((a, i) => l.stops.slice(i + 1).some(b => distance(a.x, a.y, b.x, b.y) >= DALEKO && morze(g, a) && morze(g, b)))

const LOD: readonly BiomeId[] = ['lodowiec', 'tundra']
const PALMY: readonly BiomeId[] = ['tropiki', 'dzungla', 'pustynia']
export const odLoduDoPalm = (g: Game, l: Linia): boolean => {
  const krainy = l.stops.map(s => g.world.biome(s.x, s.y))
  return l.pola > 0 && krainy.some(k => LOD.includes(k)) && krainy.some(k => PALMY.includes(k))
}

// --- Turyści pod własnym cudem ---

/** Tyle samo, ile turysta przejdzie od przystanku w `sim/turysci.ts` */
const SPACER = 14
const cudaPrzy = new WeakMap<Station, {until: number; czyje: ReadonlySet<number>}>()

export function turysciNaMiejscu(g: Game, p: Player, s: Station, n: number): void {
  let known = cudaPrzy.get(s)
  if (!known || known.until < g.time) {
    const czyje = new Set<number>()
    for (const id of g.world.buildingGrid.near(s.x, s.y, SPACER)) {
      const b = g.world.buildings.get(id)!
      const type = czynny(b)
      if (b.owner !== null && gotowy(b) && type.group === 'cud' && distance(b.x, b.y, s.x, s.y) <= SPACER + type.size) czyje.add(b.owner)
    }
    cudaPrzy.set(s, (known = {until: g.time + 30_000, czyje}))
  }
  if (known.czyje.has(p.id)) g.bump(p, 'turysci', n)
}

/** Towar dojechał do odbiorcy: pierwszy raz każdego rodzaju liczy się do kolekcji */
export function dowieziono(g: Game, p: Player, goods: Goods): void {
  const {widziane} = stanOf(p)
  if (widziane.towary.includes(goods)) return
  widziane.towary = [...widziane.towary, goods]
  g.world.touch('gracz', p)
}
