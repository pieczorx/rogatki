import {REFUND} from '../../shared/balance.ts'
import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {roadType} from '../../shared/drogi.ts'
import {type Point, tileKey} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {toMyto} from '../../shared/myto.ts'
import {onLane} from '../../shared/ozdoby.ts'
import {MapaPasow, type Odcinek} from '../../shared/pasy.ts'
import {Arkusz, kolumna, type PlanWezla, planujWezel, przymierzWezel, type Zmiana} from '../../shared/ukladanie.ts'
import {
  cenaWezla,
  ESTAKADA,
  naWiadukcie,
  plytaWezla,
  przekrojWezla,
  szkicNaMapie,
  typWezla,
  type Wezel,
  zasieg
} from '../../shared/wezly.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {poziom} from '../render/jezdnie.ts'
import {Shape} from '../render/kit.ts'
import {modelWezla, wstega} from '../render/models/wezly.ts'
import type {Draft} from '../render/overlay.ts'
import {type BuildPlan, facing, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, landTrouble, type PlanContext, type Planner, stoiPrzystanek} from './plan.ts'

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')

// --- Co zniknie ---

/** Mapa po tych zmianach */
export function poZmianach(zmiany: readonly Zmiana[]): Arkusz {
  const a = new Arkusz(world)
  for (const z of zmiany) a.set(z.x, z.y, z)
  return a
}

/** Stare drogi i drobiazgi, po których zostanie wspomnienie */
export function znikaja(zmiany: readonly Zmiana[], pola: readonly Point[]): {at: Point[]; ile: NonNullable<BuildPlan['znika']>} {
  const drogi = zmiany.filter(z => !z.road && world.road(z.x, z.y)).map(({x, y}) => ({x, y}))
  const a = poZmianach(zmiany)
  const keys = new Set(pola.map(q => tileKey(q.x, q.y)))
  const ozdoby: Point[] = []
  for (const o of world.ozdoby.values()) {
    const [x, y] = [Math.floor(o.x), Math.floor(o.y)]
    if (keys.has(tileKey(x, y)) && !ozdobaType(o.type).mount && onLane(a, o.x, o.y)) ozdoby.push({x, y})
  }
  return {at: [...drogi, ...ozdoby], ile: {drogi: drogi.length, ozdoby: ozdoby.length}}
}

/** Obrys pól pod budową: widać go nawet wtedy, gdy sam model chowa się za świerkami */
export const obrys = (pola: readonly Point[], bad = false): NonNullable<Draft['area']> => ({
  cells: pola.map(({x, y}) => ({x, y, solid: false})),
  color: bad ? RED : YELLOW
})

// --- Podgląd pasów ---

/** Pasy, które powstaną po tych zmianach, w układzie świata przesuniętym o (ox, oy) */
export function pasyPlanu(zmiany: readonly Zmiana[], ox: number, oy: number): Shape {
  const mapa = new MapaPasow(poZmianach(zmiany))
  const seen = new Set<Odcinek>()
  for (const z of zmiany) if (z.road) for (const o of mapa.ziemia(z.x, z.y)?.odcinki ?? []) seen.add(o)
  const s = new Shape()
  for (const o of seen) wstega(s, o.linia, ox, oy, !o.krzyz, poziom)
  return s
}

// --- Narzędzie ---

/** Estakada od pola do pola: wzdłuż dłuższego boku i nie krócej, niż wymagają oba najazdy. `bok` przesuwa ją w poprzek. */
function przeciagnij(start: Point, to: Point, w: Wezel, bok: number): Wezel {
  const [dx, dy] = [to.x - start.x, to.y - start.y]
  const wzdluz = Math.abs(dx) >= Math.abs(dy)
  const by = wzdluz ? dx : dy
  const n = Math.min(ESTAKADA.max, Math.max(ESTAKADA.min, Math.abs(by) + 1))
  const from = by < 0 ? 1 - n : 0
  const p = przekrojWezla(w.przekroj)!
  const lewo = kolumna(p)
  const prawo = p.wide - 1 - lewo
  return wzdluz
    ? {...w, n, turn: by < 0 ? 2 : 0, x: start.x + from, y: start.y + bok - (by < 0 ? prawo : lewo)}
    : {...w, n, turn: by < 0 ? 3 : 1, x: start.x + bok - (by < 0 ? lewo : prawo), y: start.y + from}
}

/** Gracz klika gdziekolwiek na końcu szerokiej drogi, a estakada sama ustawia się w jej osi */
function dosun(start: Point, to: Point, base: Wezel, me: number): {wezel: Wezel; plan: PlanWezla} {
  const {wide} = przekrojWezla(base.przekroj)!
  let best: {wezel: Wezel; plan: PlanWezla; ile: number} | null = null
  for (let i = 0; i < 2 * wide - 1; i++) {
    const wezel = przeciagnij(start, to, base, i % 2 ? (i + 1) / 2 : -i / 2)
    const plan = planujWezel(world, wezel, me)
    const ile = plan.error ? -1 : plan.dojazdy
    if (!best || ile > best.ile) best = {wezel, plan, ile}
    if (ile >= 2) break
  }
  return best!
}

/** Rondo pokazuje też dojazdy, które dopiero się podłączą, więc jego model zależy od miejsca */
function duch(w: Wezel, plan: PlanWezla): NonNullable<Draft['ghost']> {
  const type = typWezla(w.type)!
  const s = szkicNaMapie(w)
  const [cx, cy] = [w.x + s.w / 2, w.y + s.h / 2]
  const base = {x: cx, y: cy, z: 0, turn: 0, bad: plan.error !== null, still: true}
  if (!type.rondo || plan.error || !plan.dojazdy) {
    const ground = type.w === 1 ? world.ground(cx, cy) : 0
    const key = `wezel ${w.type} ${w.turn} ${w.n} ${w.przekroj}`
    return {...base, z: ground, key, shape: () => modelWezla(type, w.turn, w.n, w.przekroj)}
  }
  return {
    ...base,
    key: `rondo ${w.type} ${w.x} ${w.y} ${world.mapa.wersja}`,
    shape: () => {
      const out = new Shape()
      for (const o of plytaWezla(poZmianach(plan.zmiany), w).pasy) if (!o.zmiana) wstega(out, o.linia, cx, cy, true, () => 0)
      return out
    }
  }
}

export const planWezel: Planner<'wezel'> = (tool, {start, hover, near, fail}): Idea => {
  const type = typWezla(tool.type)!
  const me = ui.me?.id ?? 0
  const base: Wezel = {
    id: 0,
    type: type.id,
    x: 0,
    y: 0,
    turn: facing.turn & 3,
    n: 0,
    przekroj: tool.przekroj ?? 0,
    kind: tool.road,
    owner: me
  }
  let w: Wezel
  let plan: PlanWezla
  if (type.id === 'estakada') {
    if (!start || (start.x === hover.x && start.y === hover.y)) {
      const cursor = {x: hover.x, y: hover.y, size: 1, color: near(hover) ? YELLOW : RED}
      return near(hover) ? {draft: {cursor}, plan: {...EMPTY, started: start !== null}, actions: null} : fail({cursor}, FAR)
    }
    ;({wezel: w, plan} = dosun(start, hover, base, me))
  } else ({wezel: w, plan} = przymierzWezel(world, base, hover, me))

  const ghost = duch(w, plan)
  const pola = zasieg(w)
  const bad = (error: string, zle: readonly Point[] = []): Idea =>
    fail({ghost: {...ghost, bad: true}, area: obrys(pola, true), tiles: {at: zle, color: RED}}, error, {started: start !== null})
  if (plan.error) return bad(say(plan.error), plan.zle)
  const s = szkicNaMapie(w)
  if (!near({x: Math.floor(w.x + s.w / 2), y: Math.floor(w.y + s.h / 2)})) return bad(FAR)
  const stoi = stoiPrzystanek(plan.zmiany)
  if (stoi) return bad(say(stoi.error), [stoi.at])
  const land = quoteLand(world, me, plan.pola)
  const obca = landTrouble(land)
  if (obca) return bad(obca)
  const cost = plan.cost + land.cost
  const gone = znikaja(plan.zmiany, plan.pola)
  const text = plan.dojazdy
    ? tr('{n} {n|dojazd|dojazdy|dojazdów} · {cena:zl}', {n: plan.dojazdy, cena: cost})
    : tr('Bez dojazdu · {cena:zl}', {cena: cost})
  return {
    draft: {ghost, area: obrys(pola), tiles: {at: gone.at, color: RED}, text: {x: hover.x, y: hover.y, text, bad: false}},
    plan: {
      ...EMPTY,
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      started: start !== null,
      znika: gone.ile,
      say: plan.dojazdy ? null : {text: tr('Nie dochodzi tu żadna droga. Postaw na skrzyżowaniu albo dociągnij ją potem.'), good: false}
    },
    actions: [{t: 'wezel', type: w.type, x: w.x, y: w.y, turn: w.turn, kind: w.kind, n: w.n, przekroj: w.przekroj}]
  }
}

export function razeWezel(w: Wezel, at: Point, fail: PlanContext['fail']): Idea {
  const draft: Draft = {tiles: {at: zasieg(w), color: RED}}
  if (!world.moge(w.owner)) return fail(draft, toMyto(w) ? tr('To nie twoje bramki') : tr('To nie twój węzeł'))
  const co = naWiadukcie(w) ? tr('{co} na wiadukcie', {co: tr(roadType(w.kind).name)}) : tr(typWezla(w.type)!.name)
  const text = `${co} · +${zl(Math.round(cenaWezla(w) * REFUND))}`
  return {draft: {...draft, text: {x: at.x, y: at.y, text, bad: false}}, plan: EMPTY, actions: [{t: 'zburz-wezel', id: w.id}]}
}
