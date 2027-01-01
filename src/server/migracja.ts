import {START_MONEY, xpForLevel} from '../shared/balance.ts'
import {wardrobeWith} from '../shared/catalog/rzeczy.ts'
import {buildingType} from '../shared/catalog/buildings.ts'
import {dirsOf, distance, DX, DY, opposite, type Point, SIDES, tileKey, tileOf} from '../shared/geo.ts'
import {goalAt, goalBefore, goalId, GOALS} from '../shared/goals.ts'
import {type Msg, msg} from '../shared/i18n/tlumacz.ts'
import {MinHeap} from '../shared/heap.ts'
import {cellsOf} from '../shared/obrys.ts'
import {isWater} from '../shared/worldgen.ts'
import type {Store} from './store.ts'
import {type Building, freshHobby, type Player, type Station} from './types.ts'
import type {World} from './world.ts'

/** Podnosimy, gdy generator albo zasady zmienią się tak, że starej mapy nie da się już używać */
export const WORLD_VERSION = 2

/** Ile gotówki przechodzi do nowego świata: dziękujemy za stary, ale nikt nie zaczyna z fortuną */
export const carriedMoney = (old: number): number => START_MONEY + Math.min(5000, Math.max(0, Math.round(old * 0.05)))

/** Co zostaje graczowi: kim jest, czego się nauczył i co nazbierał do albumu. Mapa, tabor i budynki zostają w starym świecie. */
export function carryOver(old: Player): Player {
  const now = {...freshHobby(), ...old}
  const {id, key, name, look, country, xp, level, seen, gear, gears, fish, album, pages, titles, title, wardrobe, nowosci, bezReklam} = now
  return {
    ...freshHobby(),
    id,
    key,
    name,
    look,
    ...(country !== undefined && {country}),
    ...(nowosci && {nowosci}),
    // Kupione na zawsze, więc nowy świat tego nie zabiera
    ...(bezReklam && {bezReklam}),
    xp,
    level,
    seen,
    gear,
    gears,
    fish,
    album,
    pages,
    titles,
    title,
    wardrobe: wardrobeWith(wardrobe, look),
    money: carriedMoney(old.money),
    x: 0,
    y: 0,
    goal: 0,
    cel: goalId(0),
    stats: {},
    explored: [],
    riding: null,
    auto: null,
    statek: null,
    wanted: null
  }
}

/**
 * Zlecenia i wieści o majątku zapisywały się kiedyś jako gotowe polskie zdania. Wracają do wzoru ze wstawkami,
 * bo tylko taki klient umie przełożyć.
 */
export function unfill(p: Player): void {
  for (const o of p.orders) {
    const {title, task, need, place} = o
    if (typeof title === 'string' && place && title.endsWith(`: ${place.name}`))
      o.title = msg(`${title.slice(0, -place.name.length)}{miasto}`, {miasto: place.name})
    if (typeof task === 'string' && task.includes(` ${need} `)) o.task = msg(task.replace(` ${need} `, ' {n} '), {n: need})
  }
  p.news = p.news.map((text): Msg => {
    const [, imie, cena] = (typeof text === 'string' && /^(.+) kupuje twoją ziemię za ([\d\s]+) zł$/.exec(text)) || []
    return imie && cena ? msg('{imie} kupuje twoją ziemię za {cena:zl}', {imie, cena: Number(cena.replaceAll(/\s/g, ''))}) : text
  })
}

/** Do wersji 0.3 te cele były przed torem. Dziś są za nim, więc kto na nich stał, ominąłby całą pierwszą linię. */
const ONCE_FIRST: readonly string[] = ['kram', 'gacie', 'szalas', 'czynsz']

/** Lista celów się zmienia, a gracz ma zostać przy swoim. Stare zapisy znają tylko jego numer na poprzedniej liście. */
export function findGoal(p: Player): void {
  p.cel ??= goalBefore(p.goal)
  const at = goalAt(p.cel)
  const missed = ONCE_FIRST.includes(p.cel) ? GOALS.slice(0, at).findIndex(g => (p.stats[g.stat] ?? 0) < g.count) : -1
  p.goal = missed < 0 ? at : missed
  p.cel = goalId(p.goal)
}

/**
 * Dawniej jechało się do miejscowości, a dziś do przystanku. Kto czeka albo już jedzie, dostaje przystanek w tej samej
 * miejscowości, najchętniej na trasie swojego pociągu. Bez tego stałby na peronie na zawsze i zajmował miejsce następnym.
 * Kogo miejscowość znikła z mapy, ten nie ma dokąd jechać i wraca do domu.
 */
export function aimAtStops(w: World): void {
  // Zlecenie liczy gości według miejscowości, więc oni zostają przy swoim
  const guests = new Set([...w.players.values()].flatMap(p => p.orders.filter(o => o.kind === 'goscie').map(o => o.town)))
  const old = (to: number): boolean => w.towns.has(to) && !w.stations.has(to) && !guests.has(to)
  const donikad = (to: number): boolean => !w.stations.has(Math.abs(to)) && !w.towns.has(to)
  const stopIn = (town: number, from: Station, course: ReadonlySet<number>): Station | undefined =>
    [...w.stations.values()]
      .filter(s => s.town === town && s.layer === from.layer && s !== from)
      .toSorted(
        (a, b) =>
          Number(course.has(b.id)) - Number(course.has(a.id)) || distance(a.x, a.y, from.x, from.y) - distance(b.x, b.y, from.x, from.y)
      )[0]
  for (const s of w.stations.values()) {
    const lost = Object.keys(s.waiting).filter(to => old(Number(to)) || donikad(Number(to)))
    if (!lost.length) continue
    const course = new Set([...w.trains.values()].filter(t => t.stops.includes(s.id)).flatMap(t => t.stops))
    for (const to of lost) {
      const stop = stopIn(Number(to), s, course)
      if (stop) s.waiting[stop.id] = (s.waiting[stop.id] ?? 0) + s.waiting[to]!
      delete s.waiting[to]
    }
    w.touch('stacja', s)
  }
  for (const t of w.trains.values()) {
    for (const group of t.groups) {
      const from = w.stations.get(group.from)
      const stop = from && old(group.to) ? stopIn(group.to, from, new Set(t.stops)) : undefined
      if (!stop) continue
      group.to = stop.id
      w.touch('pociag', t)
    }
  }
}

/** Najdłuższy objazd domu, który stoi na drodze. Dalej to już inna droga, a nie objazd. */
const DETOUR = 22
const CLEARED = 'domy-z-drogi'

/**
 * Generator stawiał kiedyś chaty, nie patrząc na szosy między wsiami, i co szesnasta stanęła na jezdni. Chata gminy przenosi
 * się obok razem z lokatorami, a dom gracza zostaje, więc to droga go omija. Raz, przy pierwszym starcie.
 */
export function leaveRoads(w: World): void {
  if (w.noted(CLEARED, false)) return
  const people = w.crowd()
  const inTheWay = [...w.buildings.values()].filter(b => roadUnder(w, b).length > 0)
  for (const b of inTheWay) {
    if (b.owner !== null) goAround(w, b)
    else moveHut(w, b, people)
  }
  w.note(CLEARED, true)
}

const roadUnder = (w: World, b: Building): Point[] =>
  cellsOf(buildingType(b.type), b.turn)
    .filter(c => c.solid)
    .map(c => ({x: b.x + c.x, y: b.y + c.y}))
    .filter(q => w.road(q.x, q.y) !== 0 && !isWater(w.kind(q.x, q.y)))

function moveHut(w: World, b: Building, people: ReadonlySet<number>): void {
  const town = w.towns.get(b.town ?? -1)
  const at = town && w.emptyLot(town, buildingType(b.type).size, people, b)
  if (!at) return
  w.removeBuilding(b)
  Object.assign(b, at)
  w.addBuilding(b)
}

/** Prowadzi drogę dookoła domu po wolnej, niczyjej ziemi. Gdy się nie da, zostaje jak jest. */
function goAround(w: World, b: Building): void {
  const under = roadUnder(w, b)
  // Szerokiej drogi ani przejazdu nikt nie przełoży sam
  if (under.some(q => w.pasy(q.x, q.y) || w.rail(q.x, q.y) || w.tram(q.x, q.y))) return
  const closed = new Set(under.map(q => tileKey(q.x, q.y)))
  const ends = new Map<number, Point>()
  for (const q of under)
    for (const d of dirsOf(w.road(q.x, q.y))) {
      const n = {x: q.x + DX[d], y: q.y + DY[d]}
      if (!closed.has(tileKey(n.x, n.y))) ends.set(tileKey(n.x, n.y), n)
    }
  const [first, ...rest] = ends.values()
  const paths = first ? rest.map(end => detour(w, first, end, closed)) : []
  if (paths.includes(null)) return
  const surface = w.surface(under[0]!.x, under[0]!.y)
  for (const q of under) {
    for (const d of dirsOf(w.road(q.x, q.y)))
      w.setTile('road', q.x + DX[d], q.y + DY[d], w.road(q.x + DX[d], q.y + DY[d]) & ~(1 << opposite(d)))
    w.setTile('road', q.x, q.y, 0)
    w.setTile('surface', q.x, q.y, 0)
  }
  for (const path of paths as Point[][])
    for (const [i, q] of path.entries()) {
      if (!w.road(q.x, q.y)) w.setTile('surface', q.x, q.y, surface)
      const n = path[i + 1]
      const d = n && SIDES.find(d => q.x + DX[d] === n.x && q.y + DY[d] === n.y)
      if (d !== undefined) w.link('road', q.x, q.y, d)
    }
}

/** Najtańsza droga między dwoma polami: chętnie tym, co już leży, a dalej po ziemi, na której nic nie ma */
function detour(w: World, from: Point, to: Point, closed: ReadonlySet<number>): Point[] | null {
  const best = new Map<number, number>([[tileKey(from.x, from.y), 0]])
  const back = new Map<number, number>()
  const heap = new MinHeap()
  heap.push(tileKey(from.x, from.y), 0)
  while (heap.size) {
    const key = heap.pop()
    const p = tileOf(key)
    if (p.x === to.x && p.y === to.y) {
      const out = [p]
      for (let k = back.get(key); k !== undefined; k = back.get(k)) out.push(tileOf(k))
      return out.reverse()
    }
    const g = best.get(key)!
    for (const d of SIDES) {
      const [x, y] = [p.x + DX[d], p.y + DY[d]]
      const n = tileKey(x, y)
      if (closed.has(n)) continue
      const linked = (w.road(p.x, p.y) & (1 << d)) !== 0
      if (!linked && !joinable(w, p.x, p.y)) continue
      if (!linked && !(w.road(x, y) ? joinable(w, x, y) : w.vacant(x, y))) continue
      const next = g + (linked ? 0.2 : 1)
      if (next > DETOUR || next >= (best.get(n) ?? Infinity)) continue
      best.set(n, next)
      back.set(n, key)
      heap.push(n, next)
    }
  }
  return null
}

/** Czy na tym polu wolno dołożyć skręt: nie na przejeździe, nie na moście i nie w szerokiej drodze */
const joinable = (w: World, x: number, y: number): boolean =>
  !(w.pasy(x, y) || w.rail(x, y) || w.tram(x, y) || isWater(w.kind(x, y))) && !w.occupied.has(tileKey(x, y))

/** Tyle punktów kosztował poziom do wersji 0.10, gdy trzydziesty był ostatni */
const xpBefore = (level: number): number => (level <= 1 ? 0 : Math.round(40 * (level - 1) ** 1.9))
/** Poziomy podrożały. Nikt nie spada, a to, co zebrał od ostatniego awansu, także pod dawnym sufitem, idzie na następne. */
export function repriceLevel(p: Player): void {
  p.xp = xpForLevel(p.level) + Math.max(0, p.xp - xpBefore(p.level))
}

/** Stary świat trafia do pliku obok, a w bazie zostają sami gracze. Zwraca true, gdy zaczęto od nowa. */
export function moveToNewWorld(store: Store): boolean {
  if (store.meta('ziarno') === null || Number(store.meta('swiat') ?? 1) >= WORLD_VERSION) return false
  const players = store.all<Player>('gracz').map(carryOver)
  store.startOver(players, WORLD_VERSION)
  return true
}
