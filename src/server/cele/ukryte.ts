import {weatherIn} from '../../shared/biomy.ts'
import {gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {idZaSekrety, PROGI_SEKRETOW, UKRYTE, type UkrytyId} from '../../shared/cele/ukryte.ts'
import {DAY_MS, hourAt, weatherAt} from '../../shared/climate.ts'
import type {FishId} from '../../shared/fish.ts'
import {distance} from '../../shared/geo.ts'
import type {Stat} from '../../shared/goals.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {frozenIn} from '../../shared/seasons.ts'
import {szczytPod} from '../../shared/szczyty.ts'
import {zdarzenie} from '../analityka.ts'
import type {Game, Session} from '../game.ts'
import type {Player, Station, Train} from '../types.ts'
import {ciszaOd} from './linie.ts'
import {pokazCele, stanOf, zaplac} from './stan.ts'

/** Ukryte cele: kiedy co się zalicza. Nazwy i żarty są w `shared/cele/ukryte.ts`. */

/** Zalicza ukryty cel. Liczy się tylko pierwszy raz. */
export function ukryty(g: Game, p: Player, id: UkrytyId | `sekrety-${number}`): void {
  const cel = UKRYTE[id]
  const c = stanOf(p)
  if (!cel || c.ukryte.includes(id)) return
  c.ukryte = [...c.ukryte, id]
  zdarzenie('cel', {gracz: p.id, co: `ukryty:${id}`, ile: p.grane ?? 0})
  // Zero na koncie ma zostać zerem: inaczej komuś bez grosza nagroda płaciłaby dalej za prąd i paliwo
  const zero = id === 'puste-kieszenie'
  zaplac(
    g,
    p,
    'ukryty',
    zero ? 'Ukryty cel: {co}. +{xp} pkt.' : 'Ukryty cel: {co}. +{xp} pkt i {kasa:zl}.',
    cel.nazwa,
    'Ukryty cel!',
    !zero
  )
  g.toast(p, msg(cel.zart))
  pokazCele(g, p)
}

const noc = (time: number): boolean => {
  const h = hourAt(time)
  return h >= 23 || h < 3
}
const polnoc = (time: number): boolean => {
  const h = hourAt(time)
  return h >= 23.5 || h < 0.5
}

/** Progi zwykłych liczników, o których nikt nie mówi głośno */
const PROGI: Partial<Record<Stat, [ile: number, id: UkrytyId]>> = {
  gacie: [6, 'szafa-gaci'],
  trafiony: [20, 'pomidorowa'],
  zguby: [30, 'zbieracz-zgub'],
  plywanie: [2000, 'foka']
}

/** Wołane po każdej zmianie licznika, więc musi być tanie */
export function ukrytePoLiczniku(g: Game, p: Player, stat: Stat): void {
  const prog = PROGI[stat]
  if (prog && (p.stats[stat] ?? 0) >= prog[0]) ukryty(g, p, prog[1])
  if (stat === 'sekrety') {
    for (const n of PROGI_SEKRETOW) if ((p.sekrety?.length ?? 0) >= n) ukryty(g, p, idZaSekrety(n) as `sekrety-${number}`)
  } else if (stat === 'zdjecia') {
    if (polnoc(g.time)) ukryty(g, p, 'zdjecie-niczego')
  } else if (stat === 'ryby') {
    if (noc(g.time) && frozenIn(g.world.biome(Math.floor(p.x), Math.floor(p.y)), g.time)) ukryty(g, p, 'przerebel-o-polnocy')
  }
}

/** Trzy śmieci, z których dałoby się już dokądś pojechać */
const ZESTAW: readonly FishId[] = ['but', 'skladak', 'opona']

export function zWody(g: Game, p: Player, fish: FishId): void {
  if (!ZESTAW.includes(fish)) return
  const {slady} = stanOf(p)
  slady[`dno:${fish}`] = g.time
  if (ZESTAW.every(id => g.time - (slady[`dno:${id}`] ?? -Infinity) <= DAY_MS)) ukryty(g, p, 'zestaw-z-dna')
}

/** Ktoś wykonał gest, choćby do pustego pola */
export function pomachal(g: Game, p: Player): void {
  if (weatherIn(g.world.biome(Math.floor(p.x), Math.floor(p.y)), weatherAt(g.time)).storm > 0.5) ukryty(g, p, 'machanie-w-burzy')
  if (szczytPod(g.world.gen, p.x, p.y)) ukryty(g, p, 'machanie-ze-szczytu')
}

// --- Raz na sekundę: kto czym jedzie i kto stoi w miejscu ---

const stoi = new WeakMap<Session, {x: number; y: number; od: number}>()
const MINUTA = 60_000

function przyPeronie(g: Game, p: Player): boolean {
  for (const id of g.world.stationGrid.near(p.x, p.y, 3)) {
    const s = g.world.stations.get(id)!
    if (distance(s.x + 0.5, s.y + 0.5, p.x, p.y) <= 3) return true
  }
  return false
}

/** `pola` to droga, którą pojazd zrobił w tej sekundzie */
function wPojezdzie(p: Player, t: Train, pola: number): void {
  const {slady} = stanOf(p)
  if (t.cars[0]!.type.startsWith('drezyna')) slady.drezyna = (slady.drezyna ?? 0) + pola
  if (t.owner === p.id && t.driver?.kind === 'maszynista') slady.okno = (slady.okno ?? 0) + 1
}

/** Pola przejechane przez znajomych, które nie złożyły się jeszcze na całą dziesiątkę */
const reszta = new WeakMap<Player, number>()
const PO_ILE = 10

export function coSekunde(g: Game): void {
  for (const s of g.sessions.values()) {
    const p = s.player
    if (p.riding !== null) {
      const t = g.world.trains.get(p.riding)
      if (!t) continue
      const pola = t.motion.v
      wPojezdzie(p, t, pola)
      if (t.owner === p.id || !p.friends.includes(t.owner) || !pola) continue
      const owner = g.world.players.get(t.owner)
      if (!owner) continue
      const razem = (reszta.get(owner) ?? 0) + pola
      if (razem >= PO_ILE) g.bump(owner, 'podwozka', Math.floor(razem))
      reszta.set(owner, razem >= PO_ILE ? razem % 1 : razem)
      continue
    }
    if (p.statek !== null) {
      if (noc(g.time)) {
        const {slady} = stanOf(p)
        slady.noc = (slady.noc ?? 0) + 1
      }
      continue
    }
    if (p.auto !== null) continue
    const was = stoi.get(s)
    if (!was || was.x !== p.x || was.y !== p.y) stoi.set(s, {x: p.x, y: p.y, od: g.time})
    else if (g.time - was.od >= 5 * MINUTA) {
      if (przyPeronie(g, p)) ukryty(g, p, 'honorowy-pasazer')
      stoi.set(s, {...was, od: g.time})
    }
  }
}

// --- Raz na kilka sekund: majątek ---

/** Tak długa nazwa nie mieści się już na tablicy */
const DLUGA_NAZWA = 24
/** Od jednego przystanku widać drugi */
const WIDAC = 14
const PUSTKOWIE = 60
const SWOJE_ZDANIE = 5

const zmieniona = ({renamed}: {renamed?: number}): boolean => renamed !== undefined

/** Jeden dom na raz, po kolei: wokół każdego trzeba się rozejrzeć */
function samotnyDom(g: Game, p: Player): boolean {
  const ids = [...(g.world.estates.get(p.id) ?? [])]
  if (!ids.length) return false
  const {slady} = stanOf(p)
  slady.dom = ((slady.dom ?? 0) + 1) % ids.length
  const b = g.world.buildings.get(ids[slady.dom]!)!
  if (!gotowy(b) || !buildingType(b.type).housing) return false
  for (const id of g.world.buildingGrid.near(b.x, b.y, PUSTKOWIE)) {
    const o = g.world.buildings.get(id)!
    if (o !== b && distance(o.x, o.y, b.x, b.y) <= PUSTKOWIE) return false
  }
  return true
}

const naPiechote = (t: Train, stops: readonly Station[]): boolean =>
  t.driver?.kind === 'maszynista' && stops.length === 2 && distance(stops[0]!.x, stops[0]!.y, stops[1]!.x, stops[1]!.y) <= WIDAC

export function ukryteZMajatku(g: Game, p: Player): void {
  const w = g.world
  const {slady} = stanOf(p)
  if ((slady.drezyna ?? 0) >= 1000) ukryty(g, p, 'tysiac-drezyna')
  if ((slady.okno ?? 0) >= 15 * 60) ukryty(g, p, 'okno-pasazera')
  if ((slady.noc ?? 0) >= 5 * 60) ukryty(g, p, 'kapitan-nocny')
  if (p.money === 0 && p.level >= SWOJE_ZDANIE) ukryty(g, p, 'puste-kieszenie')
  if ((p.pocket.muchomor ?? 0) >= 10) ukryty(g, p, 'muchomory')

  const tabor = [...w.taborOf(p.id)]
  const imiona = Map.groupBy(tabor.filter(zmieniona), t => t.name)
  if ([...imiona.values()].some(list => list.length >= 3)) ukryty(g, p, 'trojaczki')
  if (imiona.has(p.name)) ukryty(g, p, 'imie-wlasne')
  let wGarazu = 0
  for (const t of tabor) {
    if (t.garaz) wGarazu++
    else if (t.motion.v > 0 && t.linia === '13' && t.driver?.kind === 'maszynista') ukryty(g, p, 'trzynastka')
    if (t.cars.length >= 13) ukryty(g, p, 'dlugi-sklad')
    if (t.stops.length === 2 && t.motion.v > 0) {
      if (
        naPiechote(
          t,
          t.stops.flatMap(id => w.stations.get(id) ?? [])
        )
      )
        ukryty(g, p, 'pieszo-szybciej')
    }
  }
  if (wGarazu >= 10) ukryty(g, p, 'muzeum')

  const moje = w.stops.get(p.id)
  for (const id of moje ?? []) {
    const s = w.stations.get(id)
    if (!s) continue
    if (zmieniona(s) && s.name.length >= DLUGA_NAZWA) ukryty(g, p, 'dluga-nazwa')
    const od = ciszaOd(s, 5)
    if (od !== null && g.time - od >= DAY_MS) ukryty(g, p, 'nikt-nie-wysiada')
  }
  if (p.level >= SWOJE_ZDANIE && p.level === tabor.length && p.level === moje?.size) ukryty(g, p, 'trzy-po-trzy')
  if (samotnyDom(g, p)) ukryty(g, p, 'sam-sobie-sasiad')
}
