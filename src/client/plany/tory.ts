import {canUse, trackLimits} from '../../shared/balance.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import {cenaWiaduktu, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {type Dir, DIRS, dirsOf, dirTo, opposite, type Point, tileKey} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {TEMPO_LUKU, tempoLuku} from '../../shared/luki.ts'
import {
  type PlanPary,
  planujPare,
  ROZJAZD_KOLEI,
  type Semafor,
  semaforyPary,
  type Wycena,
  wycen,
  type Zasady,
  znakiPary
} from '../../shared/pary.ts'
import {wPoprzek} from '../../shared/przejazdy.ts'
import {type Klopot, naPrzeciw, polaToru, psujePeron, stronaWyspy} from '../../shared/przystanki.ts'
import {
  checkTrack,
  doKoncow,
  kierunekSciezki,
  MAX_TILES,
  polaczenia,
  przeciecia,
  type Szyny,
  type TorGora,
  TRACK_ERRORS,
  WIRE_COST
} from '../../shared/rail.ts'
import {SIGNAL_COST, signalKey} from '../../shared/semafory.ts'
import {ZNAK_COST} from '../../shared/strzalki.ts'
import {isWater} from '../../shared/worldgen.ts'
import {gruntDla, gruntPodTor, type LandQuote, quoteLand} from '../../shared/ziemia.ts'
import {Shape} from '../render/kit.ts'
import type {Draft} from '../render/overlay.ts'
import {directionSign} from '../render/models/signals.ts'
import {signalSpot} from '../render/signals.ts'
import {type BuildPlan, type Nad, tory, ui} from '../state.ts'
import {world} from '../world.ts'
import {wantBridge} from './drogi.ts'
import {post} from './kolej.ts'
import {EMPTY, type Idea, landTrouble, type PlanContext} from './plan.ts'
import {dostepneWiadukty, wybierzWiadukt} from './wiadukt.ts'

/** Tory kolejowe: jeden albo dwa naraz, od razu z drutem i semaforami. Górą idą po wiadukcie, który już stoi. */

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y
const flat = (path: readonly Point[]): [number, number][] => path.map(p => [p.x, p.y])

// --- Trasa i jej cena ---

export interface Wariant {
  plan: PlanPary
  wycena: Wycena
  ziemia: LandQuote
  /** Pola, za które liczy się ziemia; `ziemia.at` to numer jednego z nich */
  pola: Point[]
  semafory: Semafor[]
  /** Znaki kierunku, po jednym na odcinek każdego z dwóch torów */
  znaki: Semafor[]
  cena: number
  /** Ile razy przecina inne tory i drogi w poziomie */
  przeciec: number
  /** Pola, na których zrośnie się z torem, który już leży */
  zlacza: Point[]
  /** Peron, przy którym ten tor zakręciłby stary */
  peron: Klopot | null
}

export interface Wybor {
  /** Trasa po tym, co już stoi; null, gdy planista żadnej nie znalazł */
  wariant: Wariant | null
  /** Przeszkoda, nad którą warto postawić wiadukt */
  nad: Nad | null
}

/** Skąd biorą się plany: podaje je narzędzie, a stąd wiadomo, ile kosztują i gdzie przydałby się wiadukt */
export interface Skad {
  layer: Szyny
  /** Plan po tym, co stoi, albo, z `nad`, z nowymi wiaduktami tego rodzaju */
  plan(nad: Zasady['nad']): PlanPary | null
  /** Ile przeszkód ten tor mija w poziomie, chociaż mógłby górą */
  przeciec(tor: TorGora): number
  drut?: boolean
  semafory?: boolean
  znaki?: boolean
}

const maZnak = (p: Point): boolean => DIRS.some(d => world.signals.get(signalKey(p.x, p.y, d))?.strzalka === true)

/** Czy przy tym polu stoi peron tylko z jednej strony: pociąg, który na nim zawraca, wjeżdża na niego z obu stron */
function jedenPeron(): (p: Point) => boolean {
  const pola = new Set<number>()
  for (const s of world.stations.values())
    if (s.layer === 'rail' && !naPrzeciw(world, s)) for (const q of polaToru(s)) pola.add(tileKey(q.x, q.y))
  return p => pola.has(tileKey(p.x, p.y))
}

function wycenWariant(s: Skad, plan: PlanPary): Wariant {
  const wycena = wycen(world, s.layer, plan.tory, trackLimits(ui.me?.level ?? 1), s.drut)
  const pola = plan.tory.flatMap(t => gruntPodTor(world, t.path, wycena.wiadukty))
  const ziemia = quoteLand(world, ui.me?.id ?? 0, pola)
  const semafory = s.semafory ? semaforyPary(world, s.layer, plan).filter(q => !world.signals.has(signalKey(q.x, q.y, q.dir))) : []
  const znaki = s.znaki ? znakiPary(world, s.layer, plan, maZnak, jedenPeron()) : []
  const cena = wycena.cost + wycena.drut * WIRE_COST + ziemia.cost + semafory.length * SIGNAL_COST + znaki.length * ZNAK_COST
  const zlacza = new Map(plan.tory.flatMap(t => polaczenia(world, s.layer, t.path)).map(p => [signalKey(p.x, p.y, 0), p]))
  const sciezki = plan.tory.map(t => t.path)
  const peron = psujePeron(world, s.layer, sciezki, world.stations.values())
  return {plan, wycena, ziemia, pola, semafory, znaki, cena, przeciec: s.przeciec(plan.tory[0]!), zlacza: [...zlacza.values()], peron}
}

/** Pierwsza przeszkoda, którą przeskoczy któryś z dostępnych wiaduktów, począwszy od najtańszego */
function gdzieNad(s: Skad): Nad | null {
  const grunt = gruntDla(world, ui.me?.id ?? 0)
  for (const type of dostepneWiadukty()) {
    const plan = s.plan({type, grunt})
    const tor = plan?.tory[0]
    const w = tor?.wiadukty[0]
    if (!w || !stoi(wycenWariant(s, plan!))) continue
    const [p, q] = [tor.path[w.at - 1]!, tor.path[w.at]!]
    // Planista zaczyna przęsło dokładnie nad pierwszą przeszkodą
    return {at: tor.path[w.at + type.rampa]!, dir: dirTo(p.x, p.y, q.x, q.y)!, cena: cenaWiaduktu(type, w.n)}
  }
  return null
}

const stoi = (w: Wariant | null): boolean => w !== null && !w.wycena.error && landTrouble(w.ziemia) === null

/** Trasa po tym, co już stoi, a gdy przecina coś w poziomie albo się nie da, także miejsce na wiadukt */
export function wybierz(s: Skad): Wybor {
  const plan = s.plan(null)
  const wariant = plan && wycenWariant(s, plan)
  const nad = !stoi(wariant) || wariant!.przeciec ? gdzieNad(s) : null
  if (nad && s.layer === 'rail' && plan?.tory.some(przezSzeroka)) nad.szeroka = true
  return {wariant, nad}
}

/** Czy ten tor przecina gdzieś szeroką drogę w poziomie: stoją tam rogatki, których nie da się zamienić na wiadukt */
const przezSzeroka = ({path}: TorGora): boolean =>
  path.some(
    ({x, y}, i) =>
      wPoprzek(world, x, y) !== null && world.wiadukt(x, y) === undefined && world.road(x, y) !== 0 && i > 0 && i < path.length - 1
  )

const SZEROKA = tr('Szerokiej drogi nie podniesiesz potem nad tor. Lepiej od razu postaw wiadukt dla toru.')

/** Bez wiaduktu ta trasa nie powstanie: zamiast samej odmowy kliknięcie otwiera menu, z miejscem już wybranym */
export function tylkoWiaduktem({wariant, nad}: Wybor, draft: Draft, fail: PlanContext['fail']): Idea | null {
  if (!nad || stoi(wariant)) return null
  return {
    ...fail(draft, tr('W poziomie się tu nie da. Kliknij i wybierz wiadukt.')),
    label: tr('Wybierz wiadukt'),
    open: () => wybierzWiadukt(nad)
  }
}

/** Jedno zdanie o wiadukcie, którym biegnie ta trasa, gdy trzeba na nim zwolnić */
export function oWiadukcie({plan}: Wariant): BuildPlan['say'] {
  const speed = Math.min(
    1,
    ...plan.tory[0]!.path.flatMap(({x, y}) => {
      const p = world.wiadukt(x, y)
      return p?.rampa ? [wiaduktType(p.w.type).speed] : []
    })
  )
  return speed < 1 ? {text: tr('Na górze jedzie się najwyżej {n}% prędkości.', {n: Math.round(speed * 100)}), good: true} : null
}

/** Od tego poziomu można mieć pociąg, który w rogu musi zwolnić; wcześniej nie ma o czym mówić */
const SZYBKI = Math.min(
  ...VEHICLE_LIST.filter(v => (v.class === 'lokomotywa' || v.class === 'zespol') && v.speed > TEMPO_LUKU[2]).map(v => v.level)
)

/** Ostry łuk kosztuje szybkie pociągi najwięcej, a tu można go jeszcze rozciągnąć */
export function oLuku({plan}: Wariant): BuildPlan['say'] {
  if ((ui.me?.level ?? 1) < SZYBKI) return null
  const {path} = plan.tory[0]!
  // Łuk zaczyna się często na starym torze, od którego ta trasa odchodzi
  const [a, b] = [path[0]!, path.at(-1)!]
  const przed = dirsOf(world.naZiemi('rail', a.x, a.y)).map(opposite)
  const za = dirsOf(world.naZiemi('rail', b.x, b.y))
  const nowe = path.slice(1).flatMap((_, i) => kierunekSciezki(path, i + 1) ?? [])
  const dirs = [...(przed.length === 1 ? przed : []), ...nowe, ...(za.length === 1 ? za : [])]
  const tempo = Math.min(...dirs.map((_, i) => tempoLuku(dirs, i)))
  return tempo > TEMPO_LUKU[2]
    ? null
    : {text: tr('Ostry łuk: szybkie pociągi zwolnią tu do {n} km/h. Zacznij skręcać wcześniej.', {n: Math.round(tempo * 10)}), good: false}
}

// --- Podgląd ---

/** Semafory, które staną razem z torem, jako jeden duch */
export function widmo({semafory, znaki, wycena}: Wariant): Draft['ghost'] {
  const o = semafory[0] ?? znaki[0]
  if (!o) return undefined
  const drut = wycena.drut > 0
  const spots = [...semafory, ...znaki].map(s => signalSpot(s.x, s.y, s.dir))
  return {
    key: `tory ${JSON.stringify([spots.map(p => [p.x - o.x, p.y, p.z - o.y, p.turn]), semafory.length, drut])}`,
    shape: () => {
      const all = new Shape()
      for (const [i, p] of spots.entries()) all.add(i < semafory.length ? post(drut) : directionSign(), p.x - o.x, p.y, p.z - o.y, p.turn)
      return all
    },
    x: o.x,
    y: o.y,
    z: 0,
    turn: 0,
    bad: false,
    ring: 0,
    still: true
  }
}

/** Tor na podglądzie, razem z drugim z pary */
export function rysunek({plan: {tory: wszystkie}, wycena, zlacza}: Wariant, bad: boolean, badAt?: number): Draft {
  const [first, twin] = wszystkie
  return {
    path: {tiles: first!.path, bad, badAt, drut: wycena.drut > 0},
    ...(!bad && {zlacza}),
    ...(twin && {obok: {tiles: twin.path, bad, drut: wycena.drut > 0}})
  }
}

/** Strzałki na obu torach pary: od razu widać, którym pojedzie się tam, a którym z powrotem */
const CO_ILE = 4
export const kierunkiRuchu = ({plan, znaki}: Wariant): Draft['ways'] =>
  znaki.length
    ? plan.strony!.flatMap(path =>
        path.flatMap(({x, y}, i) => {
          const d = i % CO_ILE === 2 ? kierunekSciezki(path, i + 1) : null
          return d === null || i + 1 >= path.length ? [] : [{x, y, options: [d], chosen: d}]
        })
      )
    : undefined

/** To, co panel mówi o torze, w liczbach */
export const wLiczbach = ({wycena, ziemia, cena, zlacza}: Wariant): BuildPlan => ({
  ...EMPTY,
  cost: cena,
  land: {cost: ziemia.cost, plots: ziemia.buy.length},
  length: wycena.added,
  bridges: wycena.bridges,
  tunnels: wycena.tunnels,
  crossings: wycena.crossings,
  zlacza: zlacza.length,
  started: true
})

/** Łączenie wyłączone, a wskazano pole ze starym torem: bez rozjazdu nie da się tu ani zacząć, ani skończyć */
export const bezLaczenia = (layer: Szyny, p: Point): string | null =>
  tory.laczy || !world.naZiemi(layer, p.x, p.y) ? null : tr('Leży tu już tor, a łączenie jest wyłączone. Włączysz je klawiszem N.')

/** Dlaczego ten wariant nie powstanie, razem z podglądem miejsca; null, gdy powstanie */
export function odmowa(w: Wariant, {start, near, fail}: PlanContext, to: Point): Idea | null {
  const {plan, wycena, ziemia, pola} = w
  const path = plan.tory[0]!.path
  const more = {length: wycena.added}
  if (wycena.error) return fail(rysunek(w, true, wycena.tor ? undefined : wycena.at), say(TRACK_ERRORS[wycena.error]), more)
  if (!near(to) || !near(start!)) return fail(rysunek(w, true), FAR, more)
  const obca = landTrouble(ziemia)
  if (obca) {
    const at = ziemia.blocked === null ? -1 : path.findIndex(p => same(p, pola[ziemia.at]!))
    return fail(rysunek(w, true, at < 0 ? undefined : at), obca, more)
  }
  if (w.peron) return fail({...rysunek(w, false), zlacza: [], tiles: {at: [w.peron.at], color: RED}}, say(w.peron.error), more)
  return path.length > MAX_TILES ? fail(rysunek(w, true), tr('Za długi odcinek naraz'), more) : null
}

export const cenaToru = ({wycena, cena, plan, semafory}: Wariant): string => {
  const napis = wycena.added || cena ? tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: wycena.added, cena}) : tr('Połącz')
  return plan.ciasno
    ? `${napis} · ${tr('na drugi tor za wąsko')}`
    : semafory.length
      ? `${napis} · ${tr('{n} {n|semafor|semafory|semaforów}', {n: semafory.length})}`
      : napis
}

// --- Kolej ---

/** W poprzek czyjegoś peronu tor nie przejdzie, więc planista szuka drogi dookoła */
const omijajPerony = (x: number, y: number, d: Dir): number => {
  const s = world.stationOn(x, y)
  return s?.layer === 'rail' && world.rail(x, y) && (s.axis & 3) !== (d & 3) ? 400 : 0
}

const kolej = (nad: Zasady['nad']): Zasady => ({
  layer: 'rail',
  limits: trackLimits(ui.me?.level ?? 1),
  nad,
  laczy: true,
  osobno: () => true,
  gust: () => ({cost: omijajPerony}),
  rozjazd: ROZJAZD_KOLEI,
  wyspa: (x, y) => stronaWyspy(world.stationOn(x, y))
})

export function planTory(c: PlanContext, wskazane: Point): Idea {
  const {near, fail} = c
  // Kto wskazał pusty wiadukt gdziekolwiek, ten chce przejść nim cały
  const [from, to] = c.start ? doKoncow(world, 'rail', c.start, wskazane) : [null, wskazane]
  const cursor = (color: string): Draft => ({cursor: {x: to.x, y: to.y, size: 1, color}})
  if (!from || same(from, to)) {
    const blocked = world.blocked(to.x, to.y)
    if (!near(to)) return fail(cursor(RED), FAR)
    const zajete = bezLaczenia('rail', to)
    if (zajete) return fail(cursor(RED), zajete)
    if (!from && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'pociag', cursor(RED))
    return {
      draft: from ? {path: {tiles: [from], bad: false}} : cursor(blocked ? RED : YELLOW),
      plan: {...EMPTY, started: from !== null, error: blocked ? 'zajete' : null},
      actions: null
    }
  }
  const zajete = bezLaczenia('rail', to)
  if (zajete) return fail({path: {tiles: straight(from, to), bad: true}}, zajete)
  const drut = tory.drut && canUse('trakcja', ui.me?.level ?? 1)
  const w = wybierz({
    layer: 'rail',
    plan: nad => planujPare(world, from, to, kolej(nad), tory.para),
    przeciec: tor => przeciecia(world, 'rail', tor),
    drut,
    semafory: tory.semafory,
    znaki: tory.para && tory.znaki
  })
  const {wariant} = w
  if (!stoi(wariant)) {
    // Wiadukt przejdzie i nad wodą, ale most jest zwykle tańszy, więc on jest pierwszy
    const mokro = naWodzie(c, from, to)
    if (mokro) return {...mokro, plan: {...mokro.plan, nad: w.nad}}
    const line = wariant?.plan.tory[0]!.path ?? straight(from, to)
    const gora = tylkoWiaduktem(w, {path: {tiles: line, bad: true}}, fail)
    if (gora) return gora
  }
  if (!wariant) {
    const line = straight(from, to)
    const check = checkTrack(world, 'rail', line, trackLimits(ui.me?.level ?? 1))
    return fail({path: {tiles: line, bad: true, badAt: check.at}}, check.error ?? tr('Tędy tor nie przejdzie'))
  }
  const nie = odmowa(wariant, {...c, start: from}, to)
  if (nie) return nie
  return {
    draft: {
      ...rysunek(wariant, false),
      ghost: widmo(wariant),
      ways: kierunkiRuchu(wariant),
      text: {x: to.x, y: to.y, text: cenaToru(wariant), bad: false}
    },
    plan: {...wLiczbach(wariant), nad: w.nad, say: oWiadukcie(wariant) ?? (w.nad?.szeroka ? {text: SZEROKA, good: false} : oLuku(wariant))},
    actions: [
      ...wariant.wycena.nowe.map(t => ({t: 'tor' as const, layer: 'rail' as const, path: flat(t.path), drut})),
      ...wariant.semafory.map(s => ({t: 'semafor' as const, x: s.x, y: s.y, dir: s.dir})),
      ...wariant.znaki.map(s => ({t: 'semafor' as const, x: s.x, y: s.y, dir: s.dir, strzalka: true as const, sama: true as const}))
    ],
    next: to
  }
}

/** Trasa utknęła na wodzie: propozycja mostu */
function naWodzie({fail}: PlanContext, from: Point, to: Point): Idea | null {
  const line = straight(from, to)
  const check = checkTrack(world, 'rail', line, trackLimits(ui.me?.level ?? 1))
  const wet = line.findIndex(p => isWater(world.kind(p.x, p.y)) && !world.bridge(p.x, p.y))
  if (check.error !== 'potrzebny-most' || wet < 0) return null
  const [p, q] = wet ? [line[wet - 1]!, line[wet]!] : [line[0]!, line[1]!]
  return wantBridge(fail, line[wet]!, dirTo(p.x, p.y, q.x, q.y), 'pociag', {path: {tiles: line, bad: true, badAt: wet}})
}

/** Łamana bez ominięć, tylko do pokazania, gdzie jest przeszkoda */
function straight(from: Point, to: Point): Point[] {
  const out = [from]
  let {x, y} = from
  while ((x !== to.x || y !== to.y) && out.length < 300) {
    x += Math.sign(to.x - x)
    y += Math.sign(to.y - y)
    out.push({x, y})
  }
  return out
}
