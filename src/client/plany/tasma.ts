import {dirsOf, DX, DY, opposite, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {type PlanTasmy, planujTasme, podlozeTasmy, przySciane, ulozTasme, zleMiejsce, zwrotTasmy} from '../../shared/tasmy.ts'
import {MAX_TASMY} from '../../shared/transport.ts'
import {moze, quoteLand} from '../../shared/ziemia.ts'
import type {Draft} from '../render/overlay.ts'
import {ui} from '../state.ts'
import {polaMiejsca} from '../transport.ts'
import {ile as zLiczba} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, landTrouble, type PlanContext, type Planner} from './plan.ts'

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')
const square = (p: Point, color: string): Draft => ({cursor: {x: p.x, y: p.y, size: 1, color}})
const ja = (): number => ui.me?.id ?? 0
const sameTile = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y

/** Gdzie taśma może się zacząć albo skończyć: pola przy ścianie budynku albo samo pole leżącej taśmy */
interface Koniec {
  /** Budynek albo przystanek z rampą; null = taśma, która już leży */
  id: number | null
  pola: Point[]
}

/** Koniec taśmy w tym miejscu. Trafia się w budynek, w leżącą taśmę albo w pole przy ścianie; `bez` to budynek z drugiego końca. */
function koniecTu(p: Point, bez: number | null = null): Koniec | null {
  const id = world.koniecNa(p.x, p.y)
  if (id !== null) return przyBudynku(id)
  if (world.tasma(p.x, p.y)) return {id: null, pola: [p]}
  const sciana = SIDES.map(d => world.koniecNa(p.x + DX[d], p.y + DY[d])).find(o => o !== null && o !== bez)
  return sciana == null ? null : {id: sciana, pola: [p]}
}
const przyBudynku = (id: number): Koniec => ({id, pola: przySciane(world, ja(), polaMiejsca(id))})

/** Czy trasę można zacząć od tego pola */
export const poczatekTasmy = (p: Point): boolean => koniecTu(p) !== null

/** Strzałki przez ścianę: z budynku na taśmę i z taśmy do budynku */
const strzalki = (plan: PlanTasmy): Draft['ways'] =>
  plan.bramki.map(b => {
    if (b.rola === 'we') return {x: b.x, y: b.y, options: [b.dir], chosen: b.dir}
    const d = opposite(b.dir)
    return {x: b.x + DX[b.dir], y: b.y + DY[b.dir], options: [d], chosen: d}
  })

const sciany = (k: Koniec | null, color: string): Draft['tiles'] =>
  k ? {at: k.id === null ? k.pola : polaMiejsca(k.id), color} : undefined

export const planTasma: Planner<'tasma'> = (tool, {start, hover, near, fail}) => {
  const me = ja()
  const od = tool.z !== undefined && !start ? przyBudynku(tool.z) : start && koniecTu(start)
  if (!od) {
    const tu = koniecTu(hover)
    if (!tu) return fail(square(hover, RED), tr('Zacznij od kopalni, fabryki, magazynu, rampy albo taśmy'))
    if (!tu.pola.length) return fail({tiles: sciany(tu, RED)}, tr('Przy tej ścianie nie ma miejsca na taśmę'))
    if (!near(hover)) return fail({tiles: sciany(tu, RED)}, FAR)
    return {draft: {...square(hover, YELLOW), tiles: sciany(tu, YELLOW)}, plan: EMPTY, actions: null}
  }
  const more = {started: true}
  if (!od.pola.length) return fail({tiles: sciany(od, RED)}, tr('Przy tej ścianie nie ma miejsca na taśmę'), more)
  const cel = koniecTu(hover, od.id)
  // Wskaźnik stoi jeszcze tam, skąd ruszył: to nie błąd, tylko początek
  if (
    (cel && cel.id !== null && cel.id === od.id) ||
    (start && sameTile(start, hover)) ||
    (!cel && world.koniecNa(hover.x, hover.y) === od.id)
  )
    return {draft: {tiles: sciany(od, YELLOW)}, plan: {...EMPTY, ...more}, actions: null}
  if (cel && !cel.pola.length) return fail({tiles: sciany(cel, RED)}, tr('Przy tej ścianie nie ma miejsca na taśmę'), more)

  const dokad = cel?.pola ?? [hover]
  const najblizej = Math.min(...od.pola.flatMap(p => dokad.map(q => Math.abs(p.x - q.x) + Math.abs(p.y - q.y))))
  if (najblizej >= MAX_TASMY)
    return fail(square(hover, RED), say(msg('Taśma sięga najdalej na {n} {n|pole|pola|pól}. Dalej wożą pociągi.', {n: MAX_TASMY})), more)
  const path = ulozTasme(world, me, od.pola, dokad)
  if (!path) {
    const stoi = cel ? null : zleMiejsce(world, me, hover.x, hover.y)
    return fail(
      {...square(hover, RED), tiles: sciany(od, YELLOW)},
      stoi ? say(stoi) : tr('Taśma tędy nie przejdzie. Pociągnij ją z innej strony albo zrób miejsce.'),
      more
    )
  }
  const line = (bad: boolean, badAt?: number): Draft => ({
    path: {tiles: path, bad, ...(badAt === undefined || badAt < 0 ? {} : {badAt})},
    // Na jednym polu trasa nie ma jeszcze kierunku, więc zostaje sama ramka
    ...(path.length === 1 && square(path[0]!, bad ? RED : YELLOW))
  })
  const ile = {...more, length: path.length}
  // W połowie drogi nic złego się jeszcze nie stało: na mapie rośnie długość, a rada czeka w karcie
  if (!cel)
    return fail(
      {
        ...line(false),
        tiles: sciany(od, YELLOW),
        text: {x: hover.x, y: hover.y, text: zLiczba(path.length, 'pole', 'pola', 'pól'), bad: false}
      },
      tr('Doprowadź taśmę do budynku, rampy albo innej taśmy'),
      ile
    )
  const plan = planujTasme(world, me, path, od.id, cel.id)
  if (plan.error) {
    const at = plan.at
    return fail(line(true, at && path.findIndex(p => sameTile(p, at))), say(plan.error), ile)
  }
  if (!near(path[0]!) || !near(path.at(-1)!)) return fail(line(true), FAR, ile)
  // Ulica gminy jest dla wszystkich, a pod nowe pole na trawie ziemię trzeba mieć, tak samo jak pod drogę
  const land = quoteLand(
    world,
    me,
    plan.pola.filter(p => p.nowe && !world.road(p.x, p.y))
  )
  const obca = landTrouble(land)
  if (obca) return fail(line(true), obca, ile)
  const cost = plan.cost + land.cost
  const last = path.at(-1)!
  return {
    draft: {
      ...line(false),
      ways: strzalki(plan),
      text: {x: last.x, y: last.y, text: tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: path.length, cena: cost}), bad: false}
    },
    plan: {
      ...EMPTY,
      cost,
      length: path.length,
      land: {cost: land.cost, plots: land.buy.length},
      started: true,
      say: {text: tr('Jeździ sama i za darmo. Co ma wozić, ustawisz potem, klikając strzałkę przy ścianie.'), good: true}
    },
    actions: [{t: 'tasma', path: path.map(p => [p.x, p.y]), z: od.id, do: cel.id}]
  }
}

// --- Burzenie ---

/** Taśma, którą widać: w przepuście leży pod ulicą albo torem, więc tam burzy się najpierw to, co na wierzchu */
export const tasmaNaWierzchu = (p: Point): boolean => !!world.tasma(p.x, p.y) && podlozeTasmy(world, p.x, p.y) !== 'przepust'

/** Najkrótsza droga po taśmie, która już leży */
function poTasmie(from: Point, to: Point): Point[] | null {
  const skad = new Map<number, Point | null>([[tileKey(from.x, from.y), null]])
  const kolejka = [from]
  for (let i = 0; i < kolejka.length && i < 4000; i++) {
    const p = kolejka[i]!
    if (sameTile(p, to)) {
      const out: Point[] = []
      for (let q: Point | null = p; q; q = skad.get(tileKey(q.x, q.y))!) out.push(q)
      return out.reverse()
    }
    for (const d of dirsOf(world.tasma(p.x, p.y)?.m ?? 0)) {
      const q = {x: p.x + DX[d], y: p.y + DY[d]}
      const key = tileKey(q.x, q.y)
      if (skad.has(key) || !world.tasma(q.x, q.y)) continue
      skad.set(key, p)
      kolejka.push(q)
    }
  }
  return null
}

export function razeTasme(from: Point, to: Point, fail: PlanContext['fail']): Idea {
  const path = world.tasma(to.x, to.y) ? poTasmie(from, to) : null
  if (!path) return fail({tiles: {at: [from, to], color: RED}}, tr('Przeciągnij po jednej taśmie'), {started: true})
  const cudza = path.find(p => !moze(world, ja(), world.tasma(p.x, p.y)!.owner))
  if (cudza) return fail({tiles: {at: path, color: '#ffffff'}}, say('To cudza taśma'), {started: true})
  const tiles = path.slice(0, MAX_TASMY)
  const zwrot = tiles.reduce((sum, p) => sum + zwrotTasmy(world.tasma(p.x, p.y)!), 0)
  const text = tr('{n} {n|pole|pola|pól} · zwrot {ile:zl}', {n: tiles.length, ile: zwrot})
  return {
    draft: {tiles: {at: tiles, color: RED}, text: {x: to.x, y: to.y, text, bad: false}},
    plan: {...EMPTY, length: tiles.length, started: true},
    actions: [{t: 'zburz-tasme', tiles: tiles.map(p => [p.x, p.y])}]
  }
}
