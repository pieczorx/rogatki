import {GIFT_REACH, GIFTS, GIFTS_A_DAY, HIT_RADIUS, IMMUNE_MS, SLOW_MS, THROW_MS, THROW_RANGE, TRACTOR_REACH} from '../../shared/balance.ts'
import {traitOf} from '../../shared/catalog/rzeczy.ts'
import {type GearId, GEARS, type GestureId, GESTURES} from '../../shared/characters.ts'
import {DAY_MS, yearAt} from '../../shared/climate.ts'
import {FIND_REACH, findAt, findEpoch, type FindId, findOf, FINDS} from '../../shared/finds.ts'
import {chunkAt, distance, tileKey} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {frozenIn, snowyIn} from '../../shared/seasons.ts'
import {jest} from '../../shared/sekrety/daty.ts'
import {type TitleId, TITLES} from '../../shared/titles.ts'
import {isWater} from '../../shared/worldgen.ts'
import {pomachal} from '../cele/ukryte.ts'
import {type Game, refuse, type Session} from '../game.ts'
import {startle} from '../sim/crossings.ts'
import {calm} from '../sim/events.ts'
import * as misje from '../sim/misje.ts'
import {gest} from '../sim/sekrety/ludzie.ts'
import {gestSekretu, listWButelce, spadlo} from '../sim/sekrety-swiat.ts'
import type {Player} from '../types.ts'
import {advanceOrders} from './orders.ts'
import {raceOf} from './race.ts'

const sessionOf = (g: Game, p: Player): Session => g.sessions.get(p.id)!

const onFoot = (p: Player, why: string): void => {
  if (p.riding !== null) refuse(why)
}

// --- Znaleziska ---

export function collect(g: Game, p: Player, x: number, y: number): FindId {
  onFoot(p, 'Z pociągu nie dosięgniesz')
  const reach = FIND_REACH * (p.gear === 'traktorek' ? TRACTOR_REACH : 1) * traitOf(p.items, sessionOf(g, p).buffs, 'rece', g.time)
  // Zapas na krok, który jeszcze nie doszedł z sieci
  if (distance(p.x, p.y, x + 0.5, y + 0.5) > reach + 0.9) refuse('Za daleko')
  const find = findAt(g.world, g.world.gen.seed, x, y, g.time) ?? refuse('Tu już nic nie ma')
  const epoch = findEpoch(g.time)
  if (p.taken.epoch !== epoch) p.taken = {epoch, keys: []}
  const key = tileKey(x, y)
  if (p.taken.keys.includes(key)) refuse('To już masz')
  p.taken.keys.push(key)
  p.pocket[find] = (p.pocket[find] ?? 0) + 1
  g.tell(p, {taken: p.taken, pocket: p.pocket})
  const {group} = findOf(find)
  g.experience(p, 2, 'przygody')
  g.bump(p, 'znaleziska')
  if (group === 'grzyby' || group === 'zguby') g.bump(p, group)
  advanceOrders(g, p, o => o.kind === 'zbior' && o.group === group)
  misje.znalezisko(g, p, group)
  if (find === 'butelka') listWButelce(g, p)
  return find
}

// --- Gesty i rzuty ---

export function gesture(g: Game, p: Player, id: GestureId): void {
  if (!Object.hasOwn(GESTURES, id)) refuse('Nie ma takiego gestu')
  if (!g.ready(p, 'gest', 700)) return
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'gest', player: p.id, gesture: id})
  // Machanie do pustego pola liczy się tylko raz, na naukę
  if (!p.stats.gesty || nearest(g, p, p.x, p.y, 12)) g.bump(p, 'gesty')
  misje.gest(g, p, id)
  gest(g, p, id)
  pomachal(g, p)
  gestSekretu(g, p, id)
}

function nearest(g: Game, me: Player, x: number, y: number, reach: number): Session | null {
  let best: Session | null = null
  let near = reach
  for (const s of g.sessions.values()) {
    if (s.player === me || s.player.riding !== null) continue
    const far = distance(s.player.x, s.player.y, x, y)
    if (far >= near) continue
    near = far
    best = s
  }
  return best
}

/** Kto w kogo i kiedy trafił: ta sama para najwyżej kilka razy na minutę */
const hits = new WeakMap<Game, Map<string, number[]>>()
const HITS_A_MINUTE = 3

export function throwAt(g: Game, p: Player, x: number, y: number): void {
  onFoot(p, 'Z pociągu nie rzucamy. Regulamin.')
  if (!Number.isFinite(x) || !Number.isFinite(y)) refuse('Źle rzucone')
  const {season} = yearAt(g.time)
  const snowy = snowyIn(g.world.biome(Math.floor(p.x), Math.floor(p.y)), g.time)
  const sezonowe = (): 'sniezka' | 'pomidor' =>
    snowy ? 'sniezka' : season === 'lato' || season === 'jesien' ? 'pomidor' : refuse('Pomidory dopiero wschodzą')
  const what = jest('dyngus', g.time) ? 'woda' : sezonowe()
  if (!g.ready(p, 'rzut', THROW_MS)) return
  const far = distance(p.x, p.y, x, y)
  const k = far > THROW_RANGE ? THROW_RANGE / far : 1
  const tx = p.x + (x - p.x) * k
  const ty = p.y + (y - p.y) * k
  const target = nearest(g, p, tx, ty, HIT_RADIUS)
  let hit: Player | null = null
  if (target && target.immuneUntil <= g.time) {
    const all = hits.get(g) ?? new Map<string, number[]>()
    hits.set(g, all)
    const pair = `${p.id}>${target.player.id}`
    const recent = (all.get(pair) ?? []).filter(at => g.time - at < 60_000)
    if (recent.length >= HITS_A_MINUTE) refuse(msg('{imie} ma dość. Daj chwilę spokoju.', {imie: target.player.name}))
    all.set(pair, [...recent, g.time])
    hit = target.player
    target.slowUntil = g.time + SLOW_MS
    target.immuneUntil = g.time + IMMUNE_MS
    g.bump(p, 'trafienia')
    g.bump(hit, 'trafiony')
    g.experience(p, 2, 'przygody')
  }
  if (!hit) {
    startle(g, p, tx, ty)
    calm(g, p, tx, ty, 2, 1)
    misje.rzut(g, p, tx, ty)
    spadlo(g, what, tx, ty)
  }
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'rzut', player: p.id, what, x: p.x, y: p.y, tx, ty, hit: hit?.id ?? null})
}

// --- Prezenty ---

export function give(g: Game, p: Player, to: number, money: number | undefined, find: FindId | undefined): void {
  const other = g.sessions.get(to)?.player ?? refuse('Nie ma tu tej osoby')
  if (other === p) refuse('Sobie to nie prezent')
  if (distance(p.x, p.y, other.x, other.y) > GIFT_REACH) refuse('Trzeba podejść bliżej')
  if (!g.ready(p, 'prezent', 900)) return
  if (find !== undefined) {
    if (!Object.hasOwn(FINDS, find) || !p.pocket[find]) refuse('Tego nie masz w kieszeni')
    p.pocket[find]!--
    if (!p.pocket[find]) delete p.pocket[find]
    other.pocket[find] = (other.pocket[find] ?? 0) + 1
    g.tell(p, {pocket: p.pocket})
    g.tell(other, {pocket: other.pocket})
    g.world.touch('gracz', p)
    g.world.touch('gracz', other)
  } else {
    if (!money || !GIFTS.includes(money)) return refuse('Taka suma nie wchodzi w grę')
    const day = Math.floor(g.time / DAY_MS)
    if (p.gave.day !== day) p.gave = {day, sum: 0}
    if (p.gave.sum + money > GIFTS_A_DAY) refuse('Na dziś koniec hojności')
    g.charge(p, money)
    p.gave.sum += money
    g.earn(other, money)
  }
  g.bump(p, 'prezenty')
  g.experience(p, 3, 'przygody')
  g.toast(
    other,
    find
      ? msg('Prezent od {imie}: {co}', {imie: p.name, co: msg(findOf(find).name)})
      : msg('Prezent od {imie}: {ile:zl}', {imie: p.name, ile: money!}),
    'dobrze'
  )
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'prezent', player: p.id, to, what: find ?? 'pieniadze'})
}

// --- Pojazdy osobiste ---

export function addGear(g: Game, p: Player, id: GearId): void {
  p.gears.push(id)
  g.tell(p, {gears: p.gears})
  g.bump(p, 'osobiste')
}

/** Nowy pojazd rusza od razu, jeśli ma po czym */
export function tryMount(g: Game, p: Player, id: GearId): void {
  if (p.riding === null && fits(g, p, id) && !g.canSwim(p.x, p.y) && !raceOf(g, p)) mount(g, p, id)
}

/** Sanki i skuter śnieżny jadą tylko po śniegu i lodzie */
export const fits = (g: Game, p: Player, id: GearId): boolean => {
  if (!GEARS[id].snow) return true
  const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
  return (isWater(g.world.kind(x, y)) ? frozenIn : snowyIn)(g.world.biome(x, y), g.time)
}

export function mount(g: Game, p: Player, id: GearId | null): void {
  if (id !== null) {
    if (!p.gears.includes(id)) refuse('Tego jeszcze nie masz')
    onFoot(p, 'Najpierw wysiądź z pociągu')
    if (!fits(g, p, id)) refuse('Bez śniegu to tylko ławka')
    if (g.canSwim(p.x, p.y)) refuse('W wodzie działa tylko pieseczek')
    if (raceOf(g, p) && id !== 'hulajnoga') refuse('Regulamin: nogi albo hulajnoga')
  }
  if (p.gear === id) return
  p.gear = id
  g.tell(p, {gear: id})
  g.showPlayer(p)
  g.world.touch('gracz', p)
}

/** Co sekundę: śnieg się skończył, więc sanki i skuter stają */
export function stepGears(g: Game): void {
  for (const {player: p} of g.sessions.values()) {
    if (p.gear === null || p.riding !== null || fits(g, p, p.gear)) continue
    mount(g, p, null)
    g.toast(p, 'Koniec śniegu, koniec jazdy')
  }
}

// --- Tytuły ---

const BY_STAT = Map.groupBy(Object.keys(TITLES) as TitleId[], id => TITLES[id].stat as string)

/** Wołane po każdej zmianie licznika */
export function awardTitles(g: Game, p: Player, stat: string): void {
  for (const id of BY_STAT.get(stat) ?? []) {
    const {count, name} = TITLES[id]
    if ((p.stats[TITLES[id].stat] ?? 0) < count || p.titles.includes(id)) continue
    p.titles.push(id)
    g.tell(p, {titles: p.titles})
    g.toast(p, msg('Nowy tytuł: {tytul}', {tytul: msg(name)}), 'dobrze')
    // Pierwszy tytuł zakłada się sam, żeby było wiadomo, że w ogóle są
    if (p.title === null) wearTitle(g, p, id)
  }
}

export function wearTitle(g: Game, p: Player, id: TitleId | null): void {
  if (id !== null && !p.titles.includes(id)) refuse('Tego tytułu jeszcze nie masz')
  p.title = id
  g.tell(p, {title: id})
  g.showPlayer(p)
  g.world.touch('gracz', p)
}

export const slowed = (g: Game, p: Player): boolean => sessionOf(g, p).slowUntil > g.time
