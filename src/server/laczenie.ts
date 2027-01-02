import {type PageId, PAGE_IDS, PAGES, pageStamps, type StampId, stampOf} from '../shared/album.ts'
import {GEAR_PRICE, REFUND, START_MONEY} from '../shared/balance.ts'
import {ITEMS, wardrobeWith} from '../shared/catalog/rzeczy.ts'
import {chunkAt} from '../shared/geo.ts'
import {MIERZONE} from '../shared/cele/typy.ts'
import {GOALS, type Stat, USUAL_GRANT} from '../shared/goals.ts'
import type {Msg} from '../shared/i18n/tlumacz.ts'
import type {Karta} from '../shared/konto.ts'
import type {Sms} from '../shared/protocol.ts'
import {headTile} from '../shared/motion.ts'
import {polacz, SPRZED} from '../shared/nowosci/index.ts'
import {polaczFinanse, przepiszZKim} from '../shared/surowce.ts'
import {plotCorner} from '../shared/ziemia.ts'
import {polaczoneStatystyki} from './analityka.ts'
import {passBlock} from './banery.ts'
import {polaczBilety} from './bilet.ts'
import {polaczCele} from './cele/stan.ts'
import {przepiszTydzien} from './cele/tydzien.ts'
import {wloz} from './do/dary.ts'
import {quitRace} from './do/race.ts'
import {pushPhone} from './do/telefon.ts'
import {electMayor} from './do/town.ts'
import type {Game} from './game.ts'
import {refuse} from './game.ts'
import {type Account, accountWith} from './konta.ts'
import {fleetOf, own} from './sim/auta.ts'
import {uporzadkujLinie} from './sim/linie.ts'
import {armadaOf, ownStatek} from './sim/statki.ts'
import {comeBack} from './sim/ziemia.ts'
import {przepiszRachunek} from './sim/zywioly.ts'
import type {Kind} from './store.ts'
import type {Ozdoba, Player, Town} from './types.ts'

/**
 * Dwie postacie stają się jedną: wszystko, co ma właściciela, przechodzi z `from` na `to`, a `from` znika ze świata.
 *
 * Nowe pole gracza dopisuje się w `RULES`, a nowy rodzaj rzeczy w `MOVES`; jednego i drugiego pilnują typy.
 * Numeru gracza schowanego w środku rzeczy typy nie zobaczą, więc szuka go `tests/konta.test.ts`.
 */

/** Tyle prawdziwej gry musi mieć za sobą postać, żeby opłacało się ją z czymś łączyć tylko z sentymentu */
const REAL_PLAY_S = 10 * 60
const REAL_LEVEL = 2
const GAP_MS = 24 * 60 * 60_000
/** Tyle leży kopia obu postaci sprzed połączenia */
const KEPT_MS = 30 * 24 * 60 * 60_000

// --- Postać z dwóch postaci ---

const both = <T>(a: readonly T[], b: readonly T[]): T[] => [...new Set([...a, ...b])]
const fresh = <T>(a: readonly T[], b: readonly T[]): T[] => {
  const known = new Set(a)
  return b.filter(x => !known.has(x))
}

type Counts<K extends string> = Partial<Record<K, number>>
function join<K extends string>(a: Counts<K>, b: Counts<K>, how: (x: number, y: number, key: K) => number): Counts<K> {
  const out = {...a}
  for (const [key, n] of Object.entries(b) as [K, number][]) out[key] = how(out[key] ?? 0, n, key)
  return out
}
const plus = (x: number, y: number): number => x + y

/** Liczniki, które mówią, ile różnych rzeczy już było: to, co obie postacie mają wspólne, liczy się raz */
const UNIQUE: Partial<Record<Stat, (a: Player, b: Player) => number>> = {
  odkryte: (a, b) => fresh(a.explored, b.explored).length,
  zdjecia: (a, b) => fresh(a.album, b.album).length,
  szczyty: (a, b) => fresh(a.szczyty ?? [], b.szczyty ?? []).length,
  sensacje: (a, b) => fresh(a.album, b.album).filter(id => stampOf(id).page === 'wydarzenia').length,
  sekrety: (a, b) => fresh(a.sekrety ?? [], b.sekrety ?? []).length
}
/** Rekordy: liczy się lepszy */
const BEST: ReadonlySet<string> = new Set(['miasta', 'znajomi', ...MIERZONE] satisfies Stat[])

const fullPages = (album: readonly StampId[]): PageId[] => PAGE_IDS.filter(page => pageStamps(page).every(id => album.includes(id)))
const sumOf = <T>(list: readonly T[], price: (one: T) => number): number => list.reduce((sum, one) => sum + price(one), 0)

/** To samo kupione dwa razy: druga sztuka wraca do sklepu za pół ceny */
function resale(a: Player, b: Player): number {
  const twice = (id: string): boolean => (a.items[id] ?? 0) > 0 && !ITEMS.get(id)?.once
  const things = [...Object.keys(b.items).filter(twice), ...b.wardrobe.filter(id => a.wardrobe.includes(id))]
  const gears = b.gears.filter(id => a.gears.includes(id))
  return Math.round((sumOf(things, id => ITEMS.get(id)?.price ?? 0) + sumOf(gears, id => GEAR_PRICE[id])) * REFUND)
}

/** Pieniądze dodają się bez tego, co każdy dostaje na start i za te same cele: inaczej opłacałoby się hodować postacie */
function money(a: Player, b: Player): number {
  const given =
    START_MONEY +
    sumOf(GOALS.slice(0, Math.min(a.goal, b.goal)), goal => goal.reward + (goal.grant ? USUAL_GRANT[goal.grant] : 0)) +
    sumOf(
      b.pages.filter(page => a.pages.includes(page)),
      page => PAGES[page].reward
    )
  const brought = b.money > 0 ? Math.max(0, b.money - given) : b.money
  // Strona albumu, którą zapełniły dopiero obie razem, należy się tak samo jak zapełniona samemu
  const filled = fullPages(both(a.album, b.album)).filter(page => !a.pages.includes(page) && !b.pages.includes(page))
  return a.money + brought + resale(a, b) + sumOf(filled, page => PAGES[page].reward)
}

interface Pair {
  g: Game
  to: Player
  from: Player
  /** Czyje imię i wygląd zostają */
  face: Player
}

const others = ({to, from}: Pair, ids: readonly number[]): number[] => ids.filter(id => id !== to.id && id !== from.id)
const blockedBy = (pair: Pair): number[] => others(pair, both(pair.to.blocked, pair.from.blocked))
/** Zakaz jest mocniejszy od znajomości, z której strony by nie przyszedł */
const quarrel = (pair: Pair, id: number): boolean => {
  const other = pair.g.world.players.get(id)
  return !other || blockedBy(pair).includes(id) || other.blocked.includes(pair.to.id) || other.blocked.includes(pair.from.id)
}
const friendsOf = (pair: Pair): number[] => others(pair, both(pair.to.friends, pair.from.friends)).filter(id => !quarrel(pair, id))

type Rules = {[K in keyof Required<Player>]: (a: Player, b: Player, pair: Pair) => Player[K]}

const RULES: Rules & Record<string, (a: Player, b: Player, pair: Pair) => unknown> = {
  id: a => a.id,
  key: a => a.key,
  name: (_a, _b, {face}) => face.name,
  look: (_a, _b, {face}) => face.look,
  country: (_a, _b, {face}) => face.country,
  // Zostaje tam, gdzie właśnie stoi ktoś, kto się loguje
  x: (_a, b) => b.x,
  y: (_a, b) => b.y,
  z: (_a, b) => b.z,
  money,
  xp: (a, b) => Math.max(a.xp, b.xp),
  level: (a, b) => Math.max(a.level, b.level),
  goal: (a, b) => Math.max(a.goal, b.goal),
  stats: (a, b) =>
    join(a.stats, b.stats, (x, y, stat) => (BEST.has(stat) ? Math.max(x, y) : x + Math.min(y, UNIQUE[stat]?.(a, b) ?? Infinity))),
  explored: (a, b) => both(a.explored, b.explored),
  szczyty: (a, b) => both(a.szczyty ?? [], b.szczyty ?? []),
  riding: () => null,
  auto: () => null,
  statek: () => null,
  deck: () => undefined,
  na: () => undefined,
  wisi: () => undefined,
  wanted: () => null,
  seen: (a, b) => Math.max(a.seen, b.seen),
  closed: (a, b) => a.closed || b.closed,
  // Z dwóch cenników zostaje tańszy: kto jeździł po jednych i drugich torach, nie może na połączeniu stracić
  stawka: (a, b) => ((a.stawka?.razy ?? 1) <= (b.stawka?.razy ?? 1) ? a.stawka : b.stawka),
  // Gdy obie postacie zgodziły się na różne ceny, zostaje niższa: najwyżej gra zapyta jeszcze raz
  myta: (a, b) => (a.myta || b.myta ? join(a.myta ?? {}, b.myta ?? {}, (x, y) => (x && y ? Math.min(x, y) : x || y)) : undefined),
  crashes: (a, b) => (a.crashes || b.crashes ? [...(a.crashes ?? []), ...(b.crashes ?? [])].sort((x, y) => x - y) : undefined),
  bannedUntil: (a, b) => (a.bannedUntil || b.bannedUntil ? Math.max(a.bannedUntil ?? 0, b.bannedUntil ?? 0) : undefined),
  grane: (a, b) => (a.grane ?? 0) + (b.grane ?? 0),
  nowosci: (a, b) => polacz(a.nowosci ?? SPRZED, b.nowosci ?? SPRZED),
  ksiega: (a, b) => polaczFinanse(a.ksiega, b.ksiega),
  // Suma dwóch majątków nie ma jednej chwili wyjścia, z którą dałoby się ją porównać
  wyjscie: () => undefined,
  sekrety: (a, b) => both(a.sekrety ?? [], b.sekrety ?? []),
  // Punkty zostają po lepszej postaci, więc i ich rozpis
  punkty: (a, b) => (a.xp >= b.xp ? a : b).punkty,
  cele: (a, b) => polaczCele(a.cele, b.cele),
  odprawieni: (a, b) => (a.odprawieni || b.odprawieni ? both(a.odprawieni ?? [], b.odprawieni ?? []) : undefined),

  gear: a => a.gear,
  gears: (a, b) => both(a.gears, b.gears),
  pocket: (a, b) => join(a.pocket, b.pocket, plus),
  taken: ({taken: a}, {taken: b}) => (a.epoch === b.epoch ? {epoch: a.epoch, keys: both(a.keys, b.keys)} : a.epoch > b.epoch ? a : b),
  album: (a, b) => both(a.album, b.album),
  pages: (a, b) => both(both(a.pages, b.pages), fullPages(both(a.album, b.album))),
  fish: (a, b) => join(a.fish, b.fish, (x, y) => Math.max(x, y)),
  orders: (a, b) => {
    const ids = new Set(a.orders.map(o => o.id))
    return [...a.orders, ...b.orders.filter(o => !ids.has(o.id))]
  },
  orderLog: (a, b) => both(b.orderLog, a.orderLog),
  title: (a, b) => a.title ?? b.title,
  titles: (a, b) => both(a.titles, b.titles),
  gave: ({gave: a}, {gave: b}) =>
    a.day === b.day
      ? {day: a.day, sum: a.sum + b.sum, rzeczy: (a.rzeczy ?? 0) + (b.rzeczy ?? 0), fotki: (a.fotki ?? 0) + (b.fotki ?? 0)}
      : a.day > b.day
        ? a
        : b,
  items: (a, b) => join(a.items, b.items, (x, y, id) => (ITEMS.get(id)?.once ? x + y : Math.max(x, y))) as Record<string, number>,
  bag: (a, b) => join(a.bag, b.bag, plus),
  depot: (a, b) => join(a.depot, b.depot, plus),
  wardrobe: (a, b, {face}) => wardrobeWith(both(a.wardrobe, b.wardrobe), face.look),
  friends: (_a, _b, pair) => friendsOf(pair),
  asks: (a, b, pair) => {
    const known = new Set(friendsOf(pair))
    return others(pair, both(a.asks, b.asks)).filter(id => !known.has(id) && !quarrel(pair, id))
  },
  zgody: (a, b, pair) => friendsOf(pair).filter(id => a.zgody.includes(id) || b.zgody.includes(id)),
  blocked: (_a, _b, pair) => blockedBy(pair),
  sms: (a, b, pair) => {
    const known = new Set(friendsOf(pair))
    return [...a.sms, ...b.sms].filter(s => known.has(s.with)).sort((x, y) => x.at - y.at)
  },
  // Liczy się na końcu, z prośb i wiadomości, które naprawdę zostały
  unread: () => 0,
  shops: (a, b) => both(a.shops, b.shops),
  owed: (a, b) => a.owed + b.owed,
  news: (a, b) => [...a.news, ...b.news],
  show: (a, b) => a.show ?? b.show,
  misje: (a, b) => {
    const ids = new Set(a.misje.map(m => m.id))
    return [...a.misje, ...b.misje.filter(m => !ids.has(m.id))]
  },
  misjeLog: (a, b) => both(b.misjeLog, a.misjeLog),
  watki: (a, b) => join(a.watki, b.watki, (x, y) => Math.max(x, y)) as Record<string, number>,
  kompas: (a, b, pair) => {
    const known = friendsOf(pair)
    return [a.kompas, b.kompas].find(id => id !== null && known.includes(id)) ?? null
  },
  // Wyłączone na zawsze, więc wystarczy, że zapłaciła jedna z postaci
  bezReklam: (a, b) => a.bezReklam ?? b.bezReklam,
  cel: (a, b) => (a.goal >= b.goal ? a : b).cel,
  // Połączona postać ma już inne domy i przystanki, więc pierwszą linię szuka się jej od nowa
  trasa: () => undefined,
  start: a => a.start
}

const unreadOf = (p: Player): number => p.asks.length + p.sms.filter(s => s.fresh).length

/** Kieszenie po rozpakowaniu prezentów z rozmów, które znikają. Samej postaci nie rusza, bo łączenie da się cofnąć. */
function zDarami(p: Player, sms: readonly Sms[]): Player {
  const out = {...p, pocket: {...p.pocket}, items: {...p.items}, bag: {...p.bag}}
  for (const s of sms) if (!s.mine && s.czeka && s.dar) wloz(out, s.dar)
  return out
}

/** Jak wyjdzie po połączeniu. Niczego jeszcze nie zmienia. */
export function blend(g: Game, to: Player, from: Player, face: Player): Player {
  const out: Record<string, unknown> = {}
  for (const [key, rule] of Object.entries(RULES)) {
    const value = rule(to, from, {g, to, from, face})
    if (value !== undefined) out[key] = value
  }
  const p = out as unknown as Player
  // Rozmowa, która nie przetrwa połączenia, na przykład samego ze sobą, zostawia po sobie nierozpakowane prezenty
  for (const s of [...to.sms, ...from.sms]) if (!s.mine && s.czeka && s.dar && !p.friends.includes(s.with)) wloz(p, s.dar)
  p.unread = unreadOf(p)
  return p
}

// --- Karta postaci ---

const countOf = <T extends {owner: number | null}>(all: Iterable<T>, ids: readonly number[]): number => {
  let n = 0
  for (const one of all) if (one.owner !== null && ids.includes(one.owner)) n++
  return n
}

/** `ids`: czyj majątek liczyć; przy łączeniu obu naraz */
export function cardOf(g: Game, p: Player, ids: readonly number[] = [p.id]): Karta {
  const w = g.world
  const {name, look, level, money: cash} = p
  return {
    name,
    look,
    country: p.country ?? '',
    level,
    money: cash,
    budynki: sumOf(ids, id => w.estates.get(id)?.size ?? 0),
    dzialki: sumOf(ids, id => w.land.get(id)?.size ?? 0),
    stacje: countOf(w.stations.values(), ids),
    pociagi: countOf(w.trains.values(), ids) + countOf(w.garaz.values(), ids),
    auta: countOf(w.autos.values(), ids),
    statki: countOf(w.statki.values(), ids),
    stemple: p.album.length
  }
}

/** Kto zapłacił prawdziwymi pieniędzmi, na pewno nie hoduje postaci dla nagród na start */
const paid = (g: Game, p: Player): boolean => [...g.world.zakupy.values()].some(z => z.player === p.id && z.status === 'zaplacone')

/** Nic tu nie ma poza tym, co dostaje się na wejściu */
export function emptyHanded(g: Game, p: Player): boolean {
  const c = cardOf(g, p)
  const bought = p.gears.length + p.wardrobe.length + Object.keys(p.items).length
  const owned = c.budynki + c.dzialki + c.stacje + c.pociagi + c.auta + c.statki + c.stemple + bought + p.friends.length
  return p.level === 1 && p.goal === 0 && !owned && p.money <= START_MONEY && !countOf(g.world.ozdoby.values(), [p.id])
}

/** Powód, dla którego tych dwóch postaci nie da się teraz połączyć */
export function whyNot(g: Game, to: Player, from: Player): Msg | null {
  if (to === from) return 'To jest ta sama postać'
  if (to.wanted || from.wanted) return 'Trwa pościg. Najpierw policja, potem papiery.'
  const last = Math.max(accountWith(g.world, to)?.melded ?? 0, accountWith(g.world, from)?.melded ?? 0)
  if (g.time - last < GAP_MS) return 'Łączyć postacie można raz na dobę. Wróć tu jutro.'
  if (paid(g, from)) return null
  // Bez licznika są tylko postacie starsze od niego, a te swoje już przeszły
  const short = from.grane !== undefined && from.grane < REAL_PLAY_S
  return from.level < REAL_LEVEL || short ? 'Ta postać jest na to za młoda: trzeba 10 minut gry i 2. poziomu.' : null
}

// --- Przeprowadzka rzeczy ---

interface Move extends Pair {
  /** Cofa zmiany po kolei od końca, gdy coś się wywróci w połowie */
  undo: (() => void)[]
  /** Co przeszło: do kopii na wypadek pomyłki */
  moved: Partial<Record<Kind, number[]>>
  /** Kawałki, w których coś zmieniło właściciela */
  places: Set<number>
  towns: Set<Town>
  /** Gracze, u których zmienił się telefon */
  phones: Set<Player>
}

function change<T extends object>(m: Move, thing: T, patch: Partial<T>): void {
  const before = {...thing}
  m.undo.push(() => {
    for (const key of Object.keys(patch)) if (!Object.hasOwn(before, key)) delete thing[key as keyof T]
    Object.assign(thing, before)
  })
  Object.assign(thing, patch)
}

function note(m: Move, kind: Kind, id: number, x?: number, y?: number): void {
  ;(m.moved[kind] ??= []).push(id)
  if (x !== undefined && y !== undefined) m.places.add(chunkAt(Math.floor(x), Math.floor(y)))
}

interface Owned {
  id: number
  owner: number | null
}

/** Rzecz wychodzi ze spisów i wraca do nich z nowym właścicielem, więc żaden spis nie zostaje przy starym */
function pass<T extends Owned>(
  m: Move,
  kind: Kind,
  all: Iterable<T>,
  out: (one: T) => void,
  back: (one: T) => void,
  spot: (one: T) => {x: number; y: number}
): void {
  const give = (one: T, owner: number): void => {
    out(one)
    one.owner = owner
    back(one)
  }
  for (const one of all) {
    if (one.owner !== m.from.id) continue
    m.undo.push(() => give(one, m.from.id))
    give(one, m.to.id)
    const {x, y} = spot(one)
    note(m, kind, one.id, x, y)
  }
}

const here = <T extends {x: number; y: number}>(one: T): T => one

const MOVES: Record<Kind, (m: Move) => void> = {
  dzialka(m) {
    const w = m.g.world
    for (const plot of w.land.get(m.from.id) ?? []) {
      const deed = w.parcel(plot)!
      m.undo.push(() => w.setParcel(deed))
      w.setParcel({...deed, owner: m.to.id})
      const {x, y} = plotCorner(plot)
      note(m, 'dzialka', plot, x, y)
      const town = w.towns.get(w.plots.get(plot) ?? -1)
      if (town) m.towns.add(town)
    }
  },
  budynek(m) {
    const w = m.g.world
    for (const id of w.estates.get(m.from.id) ?? []) {
      const b = w.buildings.get(id)!
      m.undo.push(() => w.giveBuilding(b, m.from.id))
      w.giveBuilding(b, m.to.id)
      note(m, 'budynek', id, b.x, b.y)
      const town = w.towns.get(b.town ?? -1)
      if (town) m.towns.add(town)
    }
  },
  stacja(m) {
    const w = m.g.world
    pass(
      m,
      'stacja',
      w.stations.values(),
      s => w.removeStation(s),
      s => w.addStation(s),
      here
    )
  },
  pociag(m) {
    const w = m.g.world
    pass(
      m,
      'pociag',
      [...w.taborOf(m.from.id)],
      t => w.removeTrain(t),
      t => w.addTrain(t),
      t => headTile(t.motion)
    )
  },
  most(m) {
    const w = m.g.world
    pass(
      m,
      'most',
      w.bridges.values(),
      b => w.removeBridge(b),
      b => w.addBridge(b),
      here
    )
  },
  wezel(m) {
    const w = m.g.world
    pass(
      m,
      'wezel',
      [...w.spis.all.values()],
      one => w.removeWezel(one),
      one => w.addWezel(one),
      here
    )
  },
  wiadukt(m) {
    const w = m.g.world
    pass(
      m,
      'wiadukt',
      [...w.wiadukty.all.values()],
      one => w.removeWiadukt(one),
      one => w.addWiadukt(one),
      here
    )
  },
  semafor(m) {
    const w = m.g.world
    pass(
      m,
      'semafor',
      w.signals.values(),
      s => w.removeSignal(s),
      s => w.addSignal(s),
      here
    )
  },
  statek(m) {
    const w = m.g.world
    const armada = armadaOf(m.g)
    pass(
      m,
      'statek',
      w.statki.values(),
      s => {
        armada.owned.get(s.owner)?.delete(s)
        w.removeStatek(s)
      },
      s => {
        w.addStatek(s)
        ownStatek(armada, s)
      },
      here
    )
  },
  ozdoba(m) {
    const w = m.g.world
    pass(
      m,
      'ozdoba',
      w.ozdoby.values(),
      o => w.removeOzdoba(o),
      o => w.addOzdoba(o),
      here
    )
  },
  auto(m) {
    const w = m.g.world
    const fleet = fleetOf(m.g)
    const out = (a: Parameters<typeof own>[1]): void => {
      fleet.owned.get(a.owner)?.delete(a)
      w.removeAuto(a)
    }
    const back = (a: Parameters<typeof own>[1]): void => {
      w.addAuto(a)
      own(fleet, a)
    }
    pass(m, 'auto', w.autos.values(), out, back, here)
    for (const a of fleet.stolen) {
      const {stolen} = a
      if (!stolen || (stolen.by !== m.from.id && stolen.by !== m.to.id)) continue
      if (a.owner !== m.to.id) change(m, a, {stolen: {...stolen, by: m.to.id}})
      else {
        // Złodziej okazał się właścicielem
        m.undo.push(() => fleet.stolen.add(a))
        fleet.stolen.delete(a)
        change(m, a, {stolen: undefined, alarm: false})
      }
      w.touch('auto', a)
    }
  },
  przejazd(m) {
    const w = m.g.world
    for (const [key, c] of w.crossings) {
      const {[m.from.id]: placil, ...reszta} = c.wklad ?? {}
      if (placil) {
        change(m, c, {wklad: {...reszta, [m.to.id]: (reszta[m.to.id] ?? 0) + placil}})
        w.touchCrossing(c)
      }
      if (c.owner !== m.from.id) continue
      change(m, c, {owner: m.to.id})
      w.touchCrossing(c)
      note(m, 'przejazd', key, c.x, c.y)
    }
    for (const o of w.obstacles.values()) if (o.by === m.from.id) change(m, o, {by: m.to.id})
  },
  transport(m) {
    const w = m.g.world
    for (const d of w.transporty.values()) {
      if (d.player !== m.from.id) continue
      change(m, d, {player: m.to.id})
      w.touch('transport', d)
      note(m, 'transport', d.id)
    }
  },
  tragarze(m) {
    const w = m.g.world
    for (const t of w.tragarze.values()) {
      if (t.owner !== m.from.id) continue
      change(m, t, {owner: m.to.id})
      w.touch('tragarze', t)
      w.wezlyVersion++
      note(m, 'tragarze', t.id)
    }
  },
  tasma(m) {
    const w = m.g.world
    for (const t of w.tasmy.values()) {
      if (t.owner !== m.from.id) continue
      change(m, t, {owner: m.to.id})
      w.touch('tasma', t)
      w.wezlyVersion++
      note(m, 'tasma', t.id, t.x, t.y)
    }
  },
  przesylka(m) {
    const w = m.g.world
    for (const d of w.deliveries.values()) {
      if (d.player !== m.from.id) continue
      change(m, d, {player: m.to.id})
      w.touch('przesylka', d)
      note(m, 'przesylka', d.id)
    }
  },
  miasto(m) {
    const w = m.g.world
    for (const t of w.towns.values()) {
      if (t.offer?.by === m.from.id) {
        change(m, t.offer, {by: m.to.id})
        w.touch('miasto', t)
      }
      if (t.rival?.id === m.from.id) {
        change(m, t, {rival: {...t.rival, id: m.to.id}})
        w.touch('miasto', t)
        m.towns.add(t)
      }
      if (t.owner !== m.from.id) continue
      change(m, t, {owner: m.to.id})
      w.touch('miasto', t)
      note(m, 'miasto', t.id)
      m.towns.add(t)
    }
  },
  zakup(m) {
    const w = m.g.world
    for (const z of w.zakupy.values()) {
      if (z.player !== m.from.id) continue
      change(m, z, {player: m.to.id})
      w.touch('zakup', z)
      note(m, 'zakup', z.id)
    }
  },
  /** Cały wpis zostaje, jak był, razem z datą końca: zmienia się tylko numer gracza, tu, w zgłoszeniach i w `spot` */
  baner(m) {
    const {to, from, g} = m
    for (const b of g.world.banery.values()) {
      if (b.player !== from.id && !b.reports.some(r => r.player === from.id)) continue
      const player = b.player === from.id ? to.id : b.player
      // Dwa zgłoszenia od jednej osoby to jedno, a własnego banera zgłosić się nie da
      const known = new Set([player])
      const reports = b.reports
        .map(r => (r.player === from.id ? {...r, player: to.id} : r))
        .filter(r => !known.has(r.player) && known.add(r.player))
      change(m, b, {player, reports})
      // Wygasły baner pamięta całą ozdobę, na której wisiał, żeby po przedłużeniu wrócić na miejsce
      const {spot} = b as {spot?: Ozdoba}
      if (spot?.owner === from.id) change(m, spot, {owner: to.id})
      g.world.touch('baner', b)
      note(m, 'baner', b.id)
    }
    m.undo.push(passBlock(g, from.id, to.id))
  },
  /** Czas biletu, umowy ze Stripe i użyte kody idą razem, bo z dwóch biletów robi się jeden */
  bilet(m) {
    m.undo.push(polaczBilety(m.g, m.from.id, m.to.id))
    if (m.g.world.bilety.has(m.to.id)) note(m, 'bilet', m.to.id)
  },
  abonament() {},
  kod() {},
  /** Dwa konta też stają się jednym */
  konto(m) {
    const w = m.g.world
    const [a, old] = [accountWith(w, m.to), accountWith(w, m.from)]
    if (!a || !old) return
    const haslo = a.haslo ?? old.haslo
    change(m, a, {ways: [...a.ways, ...old.ways], devices: [...a.devices, ...old.devices], ...(haslo && {haslo})})
    m.undo.push(() => {
      w.konta.set(old.id, old)
      w.touch('konto', old)
      for (const d of old.devices) w.playersByKey.set(d.key, m.from.id)
    })
    w.konta.delete(old.id)
    w.forget('konto', old.id)
    for (const d of old.devices) w.playersByKey.set(d.key, m.to.id)
    w.touch('konto', a)
  },
  /** Znajomi obu postaci, a na końcu one same */
  gracz(m) {
    const {to, from, g} = m
    const made = blend(g, to, from, m.face)
    const swap = (id: number): number => (id === from.id ? to.id : id)
    for (const p of g.world.players.values()) {
      if (p === to || p === from) continue
      const knows = [...p.friends, ...p.asks, ...p.blocked, p.kompas, ...p.sms.map(s => s.with)]
      if (!knows.includes(from.id) && !(knows.includes(to.id) && made.blocked.includes(p.id))) continue
      const blocked = [...new Set(p.blocked.map(swap))]
      const cut = (id: number): boolean => id === to.id && !made.friends.includes(p.id)
      const friends = [...new Set(p.friends.map(swap))].filter(id => !cut(id))
      const asks = [...new Set(p.asks.map(swap))].filter(
        id => !friends.includes(id) && !blocked.includes(id) && !made.blocked.includes(p.id)
      )
      const sms = p.sms.map(s => (s.with === from.id ? {...s, with: to.id} : s)).filter(s => !cut(s.with))
      const kompas = p.kompas === null || cut(swap(p.kompas)) ? null : swap(p.kompas)
      const {
        money: kasa,
        pocket,
        items,
        bag
      } = zDarami(
        p,
        p.sms.filter(s => cut(swap(s.with)))
      )
      const zgody = [...new Set(p.zgody.map(swap))].filter(id => friends.includes(id))
      change(m, p, {blocked, friends, asks, sms, kompas, zgody, money: kasa, pocket, items, bag})
      change(m, p, {unread: unreadOf(p)})
      g.world.touch('gracz', p)
      m.phones.add(p)
    }
    for (const t of [...g.world.pojazdy(), ...g.world.garaz.values()]) {
      const znana = t.tory?.[from.id]
      if (!znana) continue
      const {[from.id]: _, ...reszta} = t.tory!
      change(m, t, {tory: {[to.id]: znana, ...reszta}})
      g.world.touch('pociag', t)
    }
    if (made.ksiega) made.ksiega = przepiszZKim(przepiszZKim(made.ksiega, from.id, to.id, to.id), to.id, to.id, to.id)
    for (const p of g.world.players.values()) {
      if (p === to || p === from || !p.ksiega?.zKim?.[from.id]) continue
      change(m, p, {ksiega: przepiszZKim(p.ksiega, from.id, to.id, p.id)})
      g.world.touch('gracz', p)
    }
    change(m, to, made)
    m.undo.push(() => g.world.addPlayer(from))
    g.world.removePlayer(from)
    g.world.touch('gracz', to)
    const {closed} = g.track
    const [had, hadToo] = [closed.has(to.id), closed.has(from.id)]
    m.undo.push(() => {
      if (!had) closed.delete(to.id)
      if (hadToo) closed.add(from.id)
    })
    closed.delete(from.id)
    if (to.closed) closed.add(to.id)
  },
  /** Kopie sprzed poprzednich połączeń zostają, jak były */
  kopia() {}
}

/** Obie postacie sprzed połączenia i to, co przeszło z jednej na drugą */
export interface Kopia {
  id: number
  at: number
  to: Player
  from: Player
  konta: Account[]
  moved: Partial<Record<Kind, number[]>>
}

/** Wyprowadza postać z gry: pociąg staje, czynsz się rozlicza, a karta z grą się zamyka */
export function retire(g: Game, p: Player): void {
  quitRace(g, p)
  g.out.kick?.(p.id)
  g.leave(p.id)
  comeBack(g, p)
  p.seen = g.time
}

/**
 * Wciela `from` w `to`. Albo wszystko, albo nic: błąd w połowie cofa to, co już zrobiono, a do bazy świat i tak
 * trafia w jednej transakcji.
 */
export function merge(g: Game, to: Player, from: Player, face: Player): void {
  const why = whyNot(g, to, from)
  if (why) refuse(why)
  const w = g.world
  for (const p of [to, from]) retire(g, p)
  const kopia = structuredClone({
    id: w.newId(),
    at: g.time,
    to,
    from,
    konta: [to, from].flatMap(p => accountWith(w, p) ?? [])
  }) as Kopia
  // Zmienione hasło ma zniknąć od razu, a nie za miesiąc razem z kopią
  for (const a of kopia.konta) delete a.haslo

  const m: Move = {g, to, from, face, undo: [], moved: {}, places: new Set(), towns: new Set(), phones: new Set()}
  try {
    for (const run of Object.values(MOVES)) run(m)
    const track = w.regrantTrack(from.id, to.id)
    m.undo.push(() => {
      for (const q of track) w.setTrackOwner(q.x, q.y, from.id)
    })
  } catch (error) {
    for (const back of m.undo.reverse()) back()
    throw error
  }
  w.touch('kopia', {...kopia, moved: m.moved} as Kopia)
  w.store.fotkiOsoby(from.id, to.id)
  const a = accountWith(w, to)
  if (a) {
    a.melded = g.time
    w.touch('konto', a)
  }

  for (const note of ['ryby', 'wyscigi']) {
    const records = w.noted<Record<string, {by?: number}>>(note, {})
    const old = Object.values(records).filter(r => r.by === from.id)
    for (const r of old) r.by = to.id
    if (old.length) w.note(note, records)
  }

  przepiszTydzien(w, from.id, to.id, g.time)
  przepiszRachunek(g, from.id, to.id)

  uporzadkujLinie(g, to.id)

  // Dwa majątki w jednej miejscowości to teraz jeden, więc i tam, gdzie nikt z tych dwojga nie rządził, prowadzić może ktoś inny
  const shared = new Set([...(w.estates.get(to.id) ?? [])].map(id => w.buildings.get(id)!.town))
  for (const plot of w.land.get(to.id) ?? []) shared.add(w.plots.get(plot) ?? null)
  for (const id of shared) if (id !== null) electMayor(g, w.towns.get(id)!)
  for (const t of m.towns) electMayor(g, t)
  if (m.towns.size)
    g.out.all(
      'miasta',
      [...m.towns].map(t => g.townInfo(t))
    )
  for (const p of m.phones) pushPhone(g, p)
  showAgain(g, m.places)
  polaczoneStatystyki(from.id, to.id)
}

/** Kto na to patrzy, dostaje te kawałki od nowa, już z nowym właścicielem */
function showAgain(g: Game, places: ReadonlySet<number>): void {
  const ready = new Map<number, ReturnType<Game['chunkInfo']>>()
  for (const s of g.sessions.values()) {
    for (const key of s.chunks) {
      if (!places.has(key)) continue
      if (!ready.has(key)) ready.set(key, g.chunkInfo(key))
      g.out.player(s.player.id, 'kawalek', ready.get(key)!)
    }
  }
}

/**
 * Zakupy za prawdziwe pieniądze idą za człowiekiem, także gdy wybrał tylko jedną z postaci. Idzie za nim też blokada
 * i odrzucone banery, więc założenie konta niczego nie wymazuje.
 */
export function handOverPurchases(g: Game, from: Player, to: Player): void {
  const m: Move = {g, to, from, face: to, undo: [], moved: {}, places: new Set(), towns: new Set(), phones: new Set()}
  MOVES.zakup(m)
  MOVES.baner(m)
  MOVES.bilet(m)
  const w = g.world
  for (const b of w.banery.values()) {
    const o = w.ozdoby.get(b.ozdoba ?? -1)
    if (b.player === to.id && o?.owner === from.id) w.giveOzdoba(o, to.id)
  }
  if (!from.bezReklam) return
  to.bezReklam = true
  w.touch('gracz', to)
}

let sweptAt = 0
/** Kopie sprzed miesiąca już nikomu nie pomogą, a są w nich czyjeś rozmowy */
export function sweepCopies(g: Game): void {
  if (g.time - sweptAt < 60 * 60_000) return
  sweptAt = g.time
  for (const k of g.world.store.all<Kopia>('kopia')) if (g.time - k.at > KEPT_MS) g.world.forget('kopia', k.id)
}
