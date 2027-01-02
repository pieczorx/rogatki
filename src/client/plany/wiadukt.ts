import {nazwaZawady, dopasujWiadukt, planujWiadukt, type PlanBudowy, wPoprzek} from '../../shared/naWiadukcie.ts'
import {cenaWiaduktu, WIADUKT_LIST, type WiaduktType, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {REFUND} from '../../shared/balance.ts'
import {type Dir, DX, DY, type Point, SIDES} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {filary, polaWiaduktu, type Wiadukt} from '../../shared/wiadukty.ts'
import {isWater} from '../../shared/worldgen.ts'
import {gruntPodTor, plotAt, quoteLand} from '../../shared/ziemia.ts'
import type {Draft} from '../render/overlay.ts'
import {modelWiaduktu, srodekWiaduktu} from '../render/wiadukty.ts'
import {facing, type Nad, openPanel, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, landTrouble, type PlanContext, type Planner, stoiPrzystanek, urwanyKoniec} from './plan.ts'

/** Wiadukt z menu mostów: staje pusty nad przeszkodą, a tor, drogę albo chodnik prowadzi się po nim potem */

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')

/** Rodzaje wiaduktów, które wolno już stawiać, od najtańszego */
export const dostepneWiadukty = (): readonly WiaduktType[] => WIADUKT_LIST.filter(w => w.level <= (ui.me?.level ?? 1))

/** Menu wiaduktów dla przeszkody, na którą trafiła trasa. Po budowie do ręki wraca to, czym się ją prowadziło. */
export function wybierzWiadukt(nad?: Nad): void {
  openPanel({kind: 'mosty', karta: 'wiadukt', nad, back: ui.tool ? {...ui.tool} : undefined})
}

type Ksztalt = Omit<Wiadukt, 'id' | 'owner' | 'layer'>

const zawada = (q: Point): ReturnType<typeof nazwaZawady> => nazwaZawady(world.buildingsOn(plotAt(q.x, q.y)), world.stations.values(), q)

/** Co wyjdzie z wiaduktu tego rodzaju nad tą przeszkodą */
export function przymierz(type: WiaduktType, {at, dir}: Nad): PlanBudowy {
  return planujWiadukt(world, dopasujWiadukt(world, type, at, dir), ui.me?.id ?? 0, zawada)
}

const jestCoOminac = ({x, y}: Point): boolean =>
  world.rail(x, y) !== 0 || world.tram(x, y) !== 0 || world.road(x, y) !== 0 || (isWater(world.kind(x, y)) && !world.bridge(x, y))

/** Nad czym stanie, gdy gracz tylko wskazuje: pod wskaźnikiem, tam gdzie utknęła trasa albo na polu obok */
function wskazane(nad: Nad | undefined, hover: Point): Nad {
  const obok = SIDES.map(d => ({x: hover.x + DX[d], y: hover.y + DY[d]}))
  const at = jestCoOminac(hover) ? hover : nad ? null : obok.find(jestCoOminac)
  const base = at ? {at, dir: wPoprzek(world, at)} : (nad ?? {at: hover, dir: 2 as Dir})
  return {at: base.at, dir: (((base.dir & 2) + (facing.turn & 1) * 2) & 2) as Dir}
}

/** Od pola do pola. Krótszy, niż się da, rozciąga się w obie strony, bo przeciągnięto nim samo przęsło. */
function przeciagniety(type: WiaduktType, from: Point, to: Point): Ksztalt {
  const [dx, dy] = [to.x - from.x, to.y - from.y]
  const dir: Dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 6 : 2) : dy < 0 ? 0 : 4
  const len = Math.max(Math.abs(dx), Math.abs(dy)) + 1
  const n = Math.max(len, 2 * type.rampa + 1)
  const back = (n - len) >> 1
  return {type: type.id, x: from.x - DX[dir] * back, y: from.y - DY[dir] * back, dir, n}
}

export const planWiadukt: Planner<'wiadukt'> = (tool, {start, hover, near, fail}: PlanContext): Idea => {
  const type = wiaduktType(tool.type)
  const me = ui.me?.id ?? 0
  const ciagnie = start !== null && (start.x !== hover.x || start.y !== hover.y)
  const nad = wskazane(tool.nad, hover)
  const p = planujWiadukt(world, ciagnie ? przeciagniety(type, start, hover) : dopasujWiadukt(world, type, nad.at, nad.dir), me, zawada)
  const pola = polaWiaduktu(p.w)
  const {x, y, turn} = srodekWiaduktu(p.w)
  const ghost: NonNullable<Draft['ghost']> = {
    key: `wiadukt ${type.id} ${p.w.n} ${filary(world, p.w).join()} ${p.w.z ?? ''}`,
    shape: () => modelWiaduktu(p.w),
    x,
    y,
    z: 0,
    turn,
    bad: false,
    ring: 0,
    still: ciagnie
  }
  const rampa = (i: number): boolean => i < type.rampa || i >= p.w.n - type.rampa
  const area = (color: string): Draft['area'] => ({cells: pola.map((q, i) => ({...q, solid: rampa(i)})), color})
  const more = {started: start !== null, length: p.w.n}
  const zle = (error: string, at: readonly Point[] = []): Idea =>
    fail({ghost: {...ghost, bad: true}, area: area('#ffffff'), tiles: {at, color: RED}}, error, more)
  if (p.error) return zle(say(p.error), p.zle)
  if (!near(pola[0]!) || !near(pola.at(-1)!)) return zle(FAR)
  const stoi = stoiPrzystanek(p.zmiany)
  if (stoi) return zle(say(stoi.error), [stoi.at])
  const land = quoteLand(world, me, gruntPodTor(world, pola, [{...p.w, id: 0, owner: me}]))
  const obca = landTrouble(land)
  if (obca) return zle(obca)
  const cost = p.cost + land.cost
  const urwany = urwanyKoniec(p.urwane)
  return {
    draft: {
      ghost,
      area: area(YELLOW),
      ...(urwany && {uwagi: urwany.uwagi}),
      text: {x: Math.floor(x), y: Math.floor(y), text: `${tr(type.name)} · ${zl(cost)}`, bad: false}
    },
    plan: {
      ...EMPTY,
      ...more,
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      say: urwany?.say ?? {
        text: p.w.layer
          ? p.w.layer === 'droga'
            ? tr('Droga, która tu leży, wjedzie na górę.')
            : tr('Tor, który tu leży, wjedzie na górę.')
          : tr('Stanie pusty. Potem poprowadź po nim tor, tramwaj, drogę albo chodnik.'),
        good: true
      }
    },
    actions: [{t: 'wiadukt', type: type.id, x: p.w.x, y: p.w.y, dir: p.w.dir, n: p.w.n}]
  }
}

export function razeWiadukt(w: Wiadukt, at: Point, fail: PlanContext['fail']): Idea {
  const type = wiaduktType(w.type)
  const draft: Draft = {tiles: {at: polaWiaduktu(w), color: RED}}
  if (!world.moge(w.owner)) return fail(draft, tr('To cudzy wiadukt'))
  const text = tr('{co} · zwrot {ile:zl}', {co: tr(type.name), ile: cenaWiaduktu(type, w.n) * REFUND})
  return {
    draft: {...draft, text: {x: at.x, y: at.y, text, bad: false}},
    plan: {...EMPTY, length: w.n},
    actions: [{t: 'zburz-wiadukt', id: w.id}]
  }
}
