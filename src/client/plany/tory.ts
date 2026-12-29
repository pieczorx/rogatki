import {canUse, trackLimits} from '../../shared/balance.ts'
import {WIADUKT_LIST, type WiaduktType, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {dirTo, type Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {type PlanPary, planujPare, type Semafor, semaforyPary, type Wycena, wycen, type Zasady} from '../../shared/pary.ts'
import {checkTrack, MAX_TILES, przeciecia, type Szyny, type TorGora, TRACK_ERRORS, WIRE_COST} from '../../shared/rail.ts'
import {SIGNAL_COST, signalKey} from '../../shared/semafory.ts'
import {isWater} from '../../shared/worldgen.ts'
import {filary} from '../../shared/wiadukty.ts'
import {gruntDla, gruntPodTor, type LandQuote, quoteLand} from '../../shared/ziemia.ts'
import {Shape} from '../render/kit.ts'
import type {Draft} from '../render/overlay.ts'
import {signalSpot} from '../render/signals.ts'
import {modelWiaduktu, srodekWiaduktu} from '../render/wiadukty.ts'
import {type BuildPlan, gora, tory, ui} from '../state.ts'
import {world} from '../world.ts'
import {wantBridge} from './drogi.ts'
import {post} from './kolej.ts'
import {EMPTY, type Idea, notForSale, type PlanContext} from './plan.ts'

/** Tory kolejowe: jeden albo dwa naraz, od razu z drutem i semaforami, po ziemi albo wiaduktem */

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y
const flat = (path: readonly Point[]): [number, number][] => path.map(p => [p.x, p.y])

/** Rodzaje wiaduktów, które wolno już stawiać, od najtańszego */
export const dostepneWiadukty = (): readonly WiaduktType[] => WIADUKT_LIST.filter(w => w.level <= (ui.me?.level ?? 1))

// --- W poziomie albo górą ---

export interface Wariant {
  plan: PlanPary
  wycena: Wycena
  ziemia: LandQuote
  /** Pola, za które liczy się ziemia; `ziemia.at` to numer jednego z nich */
  pola: Point[]
  semafory: Semafor[]
  cena: number
  /** Ile razy przecina inne tory i drogi w poziomie */
  przeciec: number
}

export interface Wybor {
  /** Ten, który powstanie po kliknięciu */
  wariant: Wariant
  gora: WiaduktType | null
  przejscie: NonNullable<BuildPlan['przejscie']>
}

/** Skąd biorą się plany: podaje je narzędzie, a stąd wiadomo, ile kosztują i który wybrać */
export interface Skad {
  layer: Szyny
  /** Plan w poziomie albo, z `nad`, wiaduktami tego rodzaju */
  plan(nad: Zasady['nad']): PlanPary | null
  /** Ile przeszkód ten tor mija w poziomie, chociaż mógłby górą */
  przeciec(tor: TorGora): number
  drut?: boolean
  semafory?: boolean
}

function wycenWariant(s: Skad, plan: PlanPary): Wariant {
  const wycena = wycen(world, s.layer, plan.tory, trackLimits(ui.me?.level ?? 1), s.drut)
  const pola = plan.tory.flatMap(t => gruntPodTor(world, t.path, wycena.wiadukty))
  const ziemia = quoteLand(world, ui.me?.id ?? 0, pola)
  const semafory = s.semafory ? semaforyPary(world, s.layer, plan).filter(q => !world.signals.has(signalKey(q.x, q.y, q.dir))) : []
  const cena = wycena.cost + wycena.drut * WIRE_COST + ziemia.cost + semafory.length * SIGNAL_COST
  return {plan, wycena, ziemia, pola, semafory, cena, przeciec: s.przeciec(plan.tory[0]!)}
}

/** Najtańszy wiadukt, który omija wszystko; gdy żaden nie umie, ten, który omija najwięcej */
function gorny(s: Skad): {wariant: Wariant; typ: WiaduktType} | null {
  const wolno = dostepneWiadukty()
  const grunt = gruntDla(world, ui.me?.id ?? 0)
  let best: {wariant: Wariant; typ: WiaduktType} | null = null
  for (const type of wolno.some(w => w.id === tory.wiadukt) ? [wiaduktType(tory.wiadukt!)] : wolno) {
    const plan = s.plan({type, grunt})
    if (!plan?.tory[0]!.wiadukty.length) continue
    const wariant = wycenWariant(s, plan)
    if (wariant.wycena.error || wariant.ziemia.blocked !== null) continue
    if (!best || wariant.przeciec < best.wariant.przeciec) best = {wariant, typ: type}
    if (!wariant.przeciec) break
  }
  return best
}

const stoi = (w: Wariant | null): boolean => w !== null && !w.wycena.error && w.ziemia.blocked === null

/** Liczy obie możliwości i wybiera tę, o którą gracz prosił, a gdy się nie da, tę drugą */
export function wybierz(s: Skad): Wybor | null {
  const plan = s.plan(null)
  const poziom = plan && wycenWariant(s, plan)
  const chce = gora[s.layer]
  const nad = dostepneWiadukty().length && (chce || !stoi(poziom) || poziom!.przeciec) ? gorny(s) : null
  const wariant = nad && (chce || !stoi(poziom)) ? nad.wariant : (poziom ?? nad?.wariant)
  if (!wariant) return null
  return {
    wariant,
    gora: wariant === nad?.wariant ? nad.typ : null,
    przejscie: {poziom: stoi(poziom) ? poziom!.cena : null, gora: nad?.wariant.cena ?? null, typ: nad?.typ.id ?? null}
  }
}

/** Jedno zdanie o wiadukcie: co to za jeden, a gdy się nie mieści, czego brakuje */
export function oWiadukcie(w: Wybor, layer: Szyny): BuildPlan['say'] {
  if (w.gora) {
    const text =
      w.gora.speed < 1
        ? tr('Na górze jedzie się najwyżej {n}% prędkości.', {n: Math.round(w.gora.speed * 100)})
        : tr('Na górze jedzie się pełną prędkością.')
    return {text: w.przejscie.poziom === null ? `${tr('W poziomie się tu nie da.')} ${text}` : text, good: true}
  }
  if (!gora[layer] || !w.wariant.przeciec) return null
  const n = Math.min(...dostepneWiadukty().map(t => t.rampa)) + 1
  return {text: tr('Na wiadukt trzeba po {n} {n|proste pole|proste pola|prostych pól} z obu stron przeszkody.', {n}), good: false}
}

// --- Podgląd ---

/** Wiadukty i semafory, które staną razem z torem, jako jeden duch */
export function widmo({wycena: {wiadukty}, semafory, wycena}: Wariant): Draft['ghost'] {
  const o = wiadukty[0] ?? semafory[0]
  if (!o) return undefined
  const drut = wycena.drut > 0
  const spots = semafory.map(s => signalSpot(s.x, s.y, s.dir))
  return {
    key: `tory ${JSON.stringify([
      wiadukty.map(w => [w.type, w.x - o.x, w.y - o.y, w.dir, w.n, filary(world, w)]),
      spots.map(p => [p.x - o.x, p.y, p.z - o.y, p.turn]),
      drut
    ])}`,
    shape: () => {
      const all = new Shape()
      for (const w of wiadukty) {
        const at = srodekWiaduktu(w)
        all.add(modelWiaduktu(w), at.x - o.x, 0, at.y - o.y, at.turn)
      }
      for (const p of spots) all.add(post(drut), p.x - o.x, p.y, p.z - o.y, p.turn)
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

/** Tor na podglądzie; drugi z pary jest zaznaczony polami */
export function rysunek({plan: {tory: wszystkie}, wycena}: Wariant, bad: boolean, badAt?: number): Draft {
  const [first, twin] = wszystkie
  // Nad ziemią drugi tor widać po samym wiadukcie, a ramki leżałyby pod nim na trawie
  const naZiemi = twin?.path.filter((_, i) => !twin.wiadukty.some(w => i >= w.at && i < w.at + w.n))
  return {
    path: {tiles: first!.path, bad, badAt, wiadukty: wycena.wiadukty, drut: wycena.drut > 0},
    ...(naZiemi && {tiles: {at: naZiemi, color: bad ? RED : YELLOW}})
  }
}

/** To, co panel mówi o torze, w liczbach */
export const wLiczbach = ({wycena, ziemia, cena}: Wariant): BuildPlan => ({
  ...EMPTY,
  cost: cena,
  land: {cost: ziemia.cost, plots: ziemia.buy.length},
  length: wycena.added,
  bridges: wycena.bridges,
  tunnels: wycena.tunnels,
  crossings: wycena.crossings,
  wiadukty: wycena.wiadukty.length,
  started: true
})

/** Dlaczego ten wariant nie powstanie, razem z podglądem miejsca; null, gdy powstanie */
export function odmowa(w: Wariant, {start, near, fail}: PlanContext, to: Point): Idea | null {
  const {plan, wycena, ziemia, pola} = w
  const path = plan.tory[0]!.path
  const more = {length: wycena.added}
  if (wycena.error) return fail(rysunek(w, true, wycena.tor ? undefined : wycena.at), say(TRACK_ERRORS[wycena.error]), more)
  if (!near(to) || !near(start!)) return fail(rysunek(w, true), FAR, more)
  if (ziemia.blocked !== null) {
    const at = path.findIndex(p => same(p, pola[ziemia.at]!))
    return fail(rysunek(w, true, at < 0 ? undefined : at), notForSale(ziemia.blocked), more)
  }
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

/** Tak daleko od ślepego końca leży przejazd między torami: ma się za nim zmieścić cały skład */
const ROZJAZD = {od: 14, daleko: [10, 11, 9, 12, 8, 7, 6, 5, 4]} as const

const kolej = (nad: Zasady['nad']): Zasady => ({layer: 'rail', limits: trackLimits(ui.me?.level ?? 1), nad, laczy: true, rozjazd: ROZJAZD})

export function planTory(c: PlanContext, to: Point): Idea {
  const {start: from, near, fail} = c
  const cursor = (color: string): Draft => ({cursor: {x: to.x, y: to.y, size: 1, color}})
  if (!from || same(from, to)) {
    const blocked = world.blocked(to.x, to.y)
    if (!near(to)) return fail(cursor(RED), FAR)
    if (!from && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'pociag', cursor(RED))
    return {
      draft: from ? {path: {tiles: [from], bad: false}} : cursor(blocked ? RED : YELLOW),
      plan: {...EMPTY, started: from !== null, error: blocked ? 'zajete' : null},
      actions: null
    }
  }
  const drut = tory.drut && canUse('trakcja', ui.me?.level ?? 1)
  const w = wybierz({
    layer: 'rail',
    plan: nad => planujPare(world, from, to, kolej(nad), tory.para),
    przeciec: tor => przeciecia(world, 'rail', tor),
    drut,
    semafory: tory.semafory
  })
  // Wiadukt przejdzie i nad wodą, ale most jest zwykle tańszy, więc górą prowadzi dopiero ten, kto o to poprosił
  const mokro = !w || (w.gora && w.przejscie.poziom === null && !gora.rail) ? naWodzie(c, from, to, w) : null
  if (mokro) return mokro
  if (!w) {
    const line = straight(from, to)
    const check = checkTrack(world, 'rail', line, trackLimits(ui.me?.level ?? 1))
    return fail({path: {tiles: line, bad: true, badAt: check.at}}, check.error ?? tr('Tędy tor nie przejdzie'))
  }
  const {wariant} = w
  const nie = odmowa(wariant, c, to)
  if (nie) return {...nie, plan: {...nie.plan, przejscie: w.przejscie}}
  return {
    draft: {...rysunek(wariant, false), ghost: widmo(wariant), text: {x: to.x, y: to.y, text: cenaToru(wariant), bad: false}},
    plan: {...wLiczbach(wariant), przejscie: w.przejscie, say: oWiadukcie(w, 'rail')},
    actions: [
      ...wariant.wycena.nowe.map(t => ({t: 'tor' as const, layer: 'rail' as const, path: flat(t.path), drut, wiadukty: t.wiadukty})),
      ...wariant.semafory.map(s => ({t: 'semafor' as const, x: s.x, y: s.y, dir: s.dir}))
    ],
    next: to
  }
}

/** Trasa utknęła na wodzie: najpierw propozycja mostu, a wiadukt czeka obok jako drugi przycisk */
function naWodzie({fail}: PlanContext, from: Point, to: Point, w: Wybor | null): Idea | null {
  const line = straight(from, to)
  const check = checkTrack(world, 'rail', line, trackLimits(ui.me?.level ?? 1))
  const wet = line.findIndex(p => isWater(world.kind(p.x, p.y)) && !world.bridge(p.x, p.y))
  if (check.error !== 'potrzebny-most' || wet < 0) return null
  const [p, q] = wet ? [line[wet - 1]!, line[wet]!] : [line[0]!, line[1]!]
  const idea = wantBridge(fail, line[wet]!, dirTo(p.x, p.y, q.x, q.y), 'pociag', {path: {tiles: line, bad: true, badAt: wet}})
  return w ? {...idea, plan: {...idea.plan, przejscie: w.przejscie}} : idea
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
