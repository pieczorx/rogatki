import {canUse, REFUND} from '../../shared/balance.ts'
import {bridgeCost, bridgeType, type Carry, WIDEST} from '../../shared/catalog/mosty.ts'
import {cutOff, razeError} from '../../shared/drogi.ts'
import {type Dir, dirsOf, dirTo, DX, DY, hasDir, isDiagonal, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {wPoprzek} from '../../shared/naWiadukcie.ts'
import {bridgeError, doKoncow, kierunekSciezki, MAX_TILES, TRACK_ERRORS} from '../../shared/rail.ts'
import {czytaj, przekroj as przekrojNr} from '../../shared/pasy.ts'
import {trasaNaSkos} from '../../shared/skosy.ts'
import {calyKawalek, planujDroge, wartoscPola, zerwijDroge} from '../../shared/ukladanie.ts'
import {rzedy, srodekSkosu} from '../../shared/ukos.ts'
import {trasaSzeroka} from '../../shared/ukos-trasa.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {isWater} from '../../shared/worldgen.ts'
import {plotAt, quoteLand} from '../../shared/ziemia.ts'
import {bridgeModel} from '../render/models/mosty/index.ts'
import {centreOfBridge, turnOfBridge} from '../render/mosty.ts'
import type {Draft} from '../render/overlay.ts'
import {facing, kladzenie, type Nad, openPanel, type Span, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {tilesOfBridge, world} from '../world.ts'
import {corner, EMPTY, type Idea, landTrouble, type PlanContext, type Planner, stoiPrzystanek} from './plan.ts'
import {obrys, pasyPlanu, znikaja} from './wezly.ts'
import {dostepneWiadukty, przymierz, wybierzWiadukt} from './wiadukt.ts'

type Fail = PlanContext['fail']

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')
const square = (p: Point, color: string): Draft => ({cursor: {x: p.x, y: p.y, size: 1, color}})

// --- Woda na drodze ---

/** Przeskoki od brzegu do brzegu przez to pole wody, od najkrótszego. Szersze niż najdłuższy most mają o jedno pole za dużo. */
function spansAt(p: Point, dirs: readonly Dir[]): Span[] {
  if (!isWater(world.kind(p.x, p.y))) return []
  return dirs
    .map(dir => {
      const walk = (s: 1 | -1): number => {
        let k = 0
        while (k <= WIDEST && isWater(world.kind(p.x + DX[dir] * s * (k + 1), p.y + DY[dir] * s * (k + 1)))) k++
        return k
      }
      const back = walk(-1)
      return {x: p.x - DX[dir] * back, y: p.y - DY[dir] * back, dir, n: back + walk(1) + 1}
    })
    .toSorted((a, b) => a.n - b.n)
}

const STRAIGHT: readonly Dir[] = [0, 2]
const ANY: readonly Dir[] = [0, 1, 2, 3]

/** Trasa trafiła na wodę: zamiast samej odmowy kliknięcie otwiera panel z mostami, które sięgną drugiego brzegu */
export function wantBridge(fail: Fail, at: Point, dir: Dir | null, who: Carry, draft: Draft): Idea {
  const dirs = dir !== null ? [(dir & 3) as Dir] : who === 'auto' ? STRAIGHT : ANY
  const span = spansAt(at, dirs)[0]
  if (!span || span.n > WIDEST) return fail(draft, tr('Za szeroka woda na jakikolwiek most'))
  const back = ui.tool ? {...ui.tool} : undefined
  const text = tr('Potrzebny most na {n} {n|pole|pola|pól}', {n: span.n})
  return {
    ...fail(
      {...draft, text: {x: at.x, y: at.y, text, bad: true}},
      // Samo „potrzebny most” nie mówiło, że most stawia się najpierw, a dopiero po nim prowadzi się dalej
      who === 'auto'
        ? tr('Droga nie pójdzie po wodzie. Kliknij i postaw najpierw most na {n} {n|pole|pola|pól}.', {n: span.n})
        : tr('Tor nie pójdzie po wodzie. Kliknij i postaw najpierw most na {n} {n|pole|pola|pól}.', {n: span.n})
    ),
    label: tr('Wybierz most'),
    open: () => openPanel({kind: 'mosty', span, who, back})
  }
}

// --- Drogi ---

/** Na ukos, dopóki się da, a reszta na wprost: tak narysowałby to palcem każdy */
function naUkos(from: Point, to: Point): Point[] {
  const out = [from]
  let {x, y} = from
  while (x !== to.x || y !== to.y) out.push({x: (x += Math.sign(to.x - x)), y: (y += Math.sign(to.y - y))})
  return out
}

/** Czy między tymi polami skos wygląda naturalnie, a nie jak pomyłka o jedno pole */
function bliskoUkosu(a: Point, b: Point): boolean {
  const [m, n] = [Math.abs(a.x - b.x), Math.abs(a.y - b.y)].toSorted((p, q) => p - q) as [number, number]
  return (m >= 3 && m / n >= 0.41) || (m === n && m > 1)
}

/** Czy ta trasa to głównie droga, która już leży: kto ją poprawia, ten nie chce nowej obok */
const poStarej = (path: readonly Point[]): boolean => {
  let n = 0
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1]!, path[i]!]
    if (hasDir(world.road(p.x, p.y), dirTo(p.x, p.y, q.x, q.y)!)) n++
  }
  return n * 2 >= path.length - 1
}

interface Trasa {
  path: Point[]
  plan: ReturnType<typeof planujDroge>
}

/** Którędy pójdzie droga: jednym rogiem, drugim albo na skos, zależnie od tego, co gracz wybrał i co się tu mieści */
function wybierzTrase(start: Point, to: Point, kind: number, przekroj: number, me: number): Trasa {
  const plan = (path: Point[]): Trasa => ({path, plan: planujDroge(world, path, kind, przekroj, me)})
  const straight = start.x === to.x || start.y === to.y
  const p = przekrojNr(przekroj)
  const skos = (): Trasa | null => {
    const path = p && p.wide > 1 ? trasaSzeroka(world, start, to, p, me) : trasaNaSkos(world, start, to, me)
    return path && path.length <= MAX_TILES ? plan(path) : null
  }
  const dobra = (t: Trasa | null): boolean =>
    t !== null && t.plan.error === null && t.plan.mokro === null && (!t.plan.tunele || canUse('tunel', ui.me?.level ?? 1))
  // Wymuszony skos, który nie przejdzie, ma pokazać dlaczego, a nie po cichu skręcić pod kątem prostym
  if (kladzenie.skos === 'zawsze' && !straight) {
    const t = skos()
    // Szerokiej drodze brakuje czasem miejsca na zakręt, a pętla dookoła to nie jest to, co gracz wskazał
    const petla = !!t && !!p && p.wide > 1 && t.path.length > corner(start, to, true).length
    return t && !petla && (dobra(t) || poStarej(t.path)) ? t : plan(naUkos(start, to))
  }
  const best = [corner(start, to, true), ...(straight ? [] : [corner(start, to, false)])]
    .map(plan)
    .toSorted(
      (a, b) =>
        Number(a.plan.error !== null) - Number(b.plan.error !== null) ||
        Number(b.plan.mokro !== null) - Number(a.plan.mokro !== null) ||
        a.plan.cost - b.plan.cost
    )[0]!
  if (kladzenie.skos === 'nigdy' || straight) return best
  if (dobra(best) && (!bliskoUkosu(start, to) || poStarej(best.path))) return best
  const other = skos()
  // Objazd dookoła jeziora to już nie jest to, co gracz wskazał, a na drodze, która już leży, ma być widać, że leży
  if (!other || other.path.length > best.path.length) return best
  if (dobra(other)) return dobra(best) && other.plan.cost > best.plan.cost ? best : other
  return !dobra(best) && poStarej(other.path) ? other : best
}

/** Pierwszy tor, który droga przecina w poziomie na wprost: nad nim da się postawić wiadukt */
function gdzieNad(path: readonly Point[], przejazdy: readonly Point[]): Nad | null {
  const at = przejazdy[0]
  if (!at || !dostepneWiadukty().length) return null
  const dir = kierunekSciezki(
    path,
    path.findIndex(q => q.x === at.x && q.y === at.y)
  )
  if (dir === null || isDiagonal(dir)) return null
  const tani = dostepneWiadukty()
    .map(w => przymierz(w, {at, dir}))
    .find(w => !w.error)
  return {at, dir, ...(tani && {cena: tani.cost})}
}

/** Tor, którego droga nie przetnie w poziomie, bo skręca albo się rozwidla. Null, gdy żaden wiadukt tu nie stanie. */
function nadTorem(path: readonly Point[], at: Point | undefined): Nad | null {
  if (!at || !(world.naZiemi('rail', at.x, at.y) || world.naZiemi('tram', at.x, at.y))) return null
  const d = kierunekSciezki(
    path,
    path.findIndex(q => q.x === at.x && q.y === at.y)
  )
  const nad = {at, dir: d === null || isDiagonal(d) ? wPoprzek(world, at) : d}
  return dostepneWiadukty().some(w => !przymierz(w, nad).error) ? nad : null
}

/** Szeroką drogę na skos chwyta się za oś, choćby gracz wskazał jej skraj */
function naOs(q: Point, id: number): Point {
  const z = czytaj(world.pasy(q.x, q.y))
  return z?.rola === 'skos' && z.przekroj.id === id ? srodekSkosu(q.x, q.y, z.dir, z.kol - rzedy(z.przekroj.wide)) : q
}

export const planRoad: Planner<'droga'> = (tool, {start: skad, hover, near, fail}) => {
  const naSrodku = (q: Point): Point => naOs(q, tool.przekroj ?? 0)
  // Kto wskazał wiadukt gdziekolwiek, ten chce przejść nim cały
  const [start, to] = skad ? doKoncow(world, 'droga', naSrodku(skad), naSrodku(hover)) : [null, naSrodku(hover)]
  if (!start || (start.x === to.x && start.y === to.y)) {
    if (!near(to)) return fail(square(to, RED), FAR)
    if (!start && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'auto', square(to, RED))
    return {draft: square(to, YELLOW), plan: {...EMPTY, started: start !== null}, actions: null}
  }
  const me = ui.me?.id ?? 0
  const id = tool.przekroj ?? 0
  const l = corner(start, to, true)
  if (l.length > MAX_TILES) return fail({path: {tiles: l, bad: true}}, tr('Za długi odcinek naraz'))
  const {path, plan: p} = wybierzTrase(start, to, tool.road, id, me)
  const zle = new Set(p.zle.map(q => tileKey(q.x, q.y)))
  const badAt = path.findIndex(q => zle.has(tileKey(q.x, q.y)))
  const line = (bad: boolean): Draft => ({path: {tiles: path, bad, ...(badAt < 0 ? {} : {badAt})}})
  if (p.mokro) return wantBridge(fail, p.mokro.at, p.mokro.dir, 'auto', line(true))
  const gora = p.error && !id ? nadTorem(path, p.zle[0]) : null
  if (gora)
    return {...fail(line(true), say(p.error!), {length: path.length}), label: tr('Wybierz wiadukt'), open: () => wybierzWiadukt(gora)}
  // Szeroka droga pokazuje każde pole, na którym się nie mieści, a nie tylko to na osi
  if (p.error) return fail({...line(true), ...(id ? {tiles: {at: p.zle, color: RED}} : {})}, say(p.error), {length: path.length})
  if (p.tunele && !canUse('tunel', ui.me?.level ?? 1)) return fail(line(true), say(TRACK_ERRORS['brak-tuneli']), {length: path.length})
  if (!near(to) || !near(start)) return fail(line(true), FAR, {length: path.length})
  const stoi = stoiPrzystanek(p.zmiany)
  if (stoi) return fail({...line(true), tiles: {at: [stoi.at], color: RED}}, say(stoi.error), {length: path.length})
  const land = quoteLand(world, me, p.pola)
  const obca = landTrouble(land)
  if (obca) return fail(line(true), obca, {length: path.length})
  const cost = p.cost + land.cost
  const gone = znikaja(p.zmiany, p.pola)
  const text = !cost
    ? tr('Połącz')
    : p.nowych
      ? tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: path.length, cena: cost})
      : `${tr('Ulepszenie')} · ${zl(cost)}`
  const [ox, oy] = [path[0]!.x, path[0]!.y]
  const ghost: Draft['ghost'] = {
    key: `droga ${id} ${tool.road} ${ox} ${oy} ${to.x} ${to.y} ${path[1]!.x} ${world.mapa.wersja}`,
    shape: () => pasyPlanu(p.zmiany, ox, oy),
    x: ox,
    y: oy,
    z: 0,
    turn: 0,
    bad: false,
    still: true
  }
  return {
    draft: {
      ...(id ? {ghost, area: obrys(p.pola)} : line(false)),
      ...(gone.at.length ? {tiles: {at: gone.at, color: RED}} : {}),
      text: {x: to.x, y: to.y, text, bad: false}
    },
    plan: {
      ...EMPTY,
      cost,
      length: path.length,
      crossings: p.przejazdy.length,
      tunnels: p.tunele,
      land: {cost: land.cost, plots: land.buy.length},
      started: true,
      znika: gone.ile,
      nad: id ? null : gdzieNad(path, p.przejazdy)
    },
    actions: [{t: 'droga', path: path.map(q => [q.x, q.y]), kind: tool.road, ...(id ? {przekroj: id} : {})}],
    next: to
  }
}

// --- Mosty ---

const sameSpan = (a: Span, b: Span | undefined): boolean => b !== undefined && a.x === b.x && a.y === b.y && a.dir === b.dir

export const planBridge: Planner<'most'> = (tool, {hover, near, fail}): Idea => {
  const type = bridgeType(tool.type)
  // Palcem łatwiej trafić w brzeg niż w wodę
  const wet = [hover, ...SIDES.map(d => ({x: hover.x + DX[d], y: hover.y + DY[d]}))].find(q => isWater(world.kind(q.x, q.y)))
  // Droga najczęściej idzie na wprost, więc skośny most dla aut wychodzi dopiero po obróceniu
  const spans = wet
    ? spansAt(wet, ANY).toSorted((a, b) => (type.carries.includes('auto') ? Number(isDiagonal(a.dir)) - Number(isDiagonal(b.dir)) : 0))
    : tool.span
      ? [tool.span]
      : []
  const good = spans
    .filter(s => bridgeError(world, type, s) === null)
    .toSorted((a, b) => Number(sameSpan(b, tool.span)) - Number(sameSpan(a, tool.span)))
  const span = good.length ? good[((facing.turn % good.length) + good.length) % good.length]! : spans[0]
  if (!span) return fail(square(hover, YELLOW), tr('Wskaż wodę między dwoma brzegami'))
  const error = bridgeError(world, type, span)
  if (span.n < type.min || span.n > type.max) {
    const idea = fail({path: {tiles: tilesOfBridge(span), bad: true}}, say(error!))
    if (span.n > WIDEST) return idea
    const open = (): void => openPanel({kind: 'mosty', span, who: type.carries.at(-1), back: tool.back})
    return {...idea, label: tr('Inny most'), open}
  }
  const ghost: NonNullable<Draft['ghost']> = {
    key: `most ${type.id} ${span.n} ${isDiagonal(span.dir)}`,
    shape: () => bridgeModel(type.id, span.n, isDiagonal(span.dir)).shape,
    ...centreOfBridge(span),
    z: 0,
    turn: turnOfBridge(span),
    bad: false
  }
  if (error) return fail({ghost: {...ghost, bad: true}}, say(error))
  if (!near(span)) return fail({ghost: {...ghost, bad: true}}, FAR)
  const cost = bridgeCost(type, span.n)
  return {
    draft: {ghost, text: {x: Math.floor(ghost.x), y: Math.floor(ghost.y), text: `${tr(type.name)} · ${zl(cost)}`, bad: false}},
    plan: {...EMPTY, cost, bridges: span.n},
    actions: [{t: 'most', type: type.id, ...span}]
  }
}

// --- Burzenie ---

function footprint(x: number, y: number): Point[] | null {
  for (const b of world.buildingsOn(plotAt(x, y))) {
    const {size} = buildingType(b.type)
    if (x < b.x || y < b.y || x >= b.x + size || y >= b.y + size) continue
    return Array.from({length: size * size}, (_, i) => ({x: b.x + (i % size), y: b.y + Math.floor(i / size)}))
  }
  return null
}

/** Droga ze skosami od pola do pola, po tym, co naprawdę leży; null, gdy skosów na niej nie ma albo trzeba nadłożyć */
function sladem(from: Point, to: Point): Point[] | null {
  const most = Math.min(MAX_TILES, Math.abs(from.x - to.x) + Math.abs(from.y - to.y))
  const skad = new Map<number, Point | null>([[tileKey(from.x, from.y), null]])
  let ring = [from]
  for (let i = 0; i < most && ring.length; i++) {
    const next: Point[] = []
    for (const q of ring)
      for (const d of dirsOf(world.road(q.x, q.y))) {
        const n = {x: q.x + DX[d], y: q.y + DY[d]}
        const key = tileKey(n.x, n.y)
        if (skad.has(key)) continue
        skad.set(key, q)
        next.push(n)
        if (n.x !== to.x || n.y !== to.y) continue
        const out: Point[] = []
        for (let p: Point | null = n; p; p = skad.get(tileKey(p.x, p.y))!) out.push(p)
        return out.some((p, k) => k > 0 && p.x !== out[k - 1]!.x && p.y !== out[k - 1]!.y) ? out.toReversed() : null
      }
    ring = next
  }
  return null
}

export function razeRoad(from: Point, to: Point, fail: Fail): Idea {
  const me = ui.me?.id ?? 0
  const rogi = [true, false].map(first => corner(from, to, first).filter(q => world.road(q.x, q.y)))
  const l = rogi[0]!.length >= rogi[1]!.length ? rogi[0]! : rogi[1]!
  const cale = l.length > Math.abs(from.x - to.x) + Math.abs(from.y - to.y)
  const tiles = ((cale ? null : sladem(from, to)) ?? l).slice(0, MAX_TILES)
  // Szeroka droga schodzi z mapy całymi plastrami, więc od razu widać, ile naprawdę zniknie
  const mine = calyKawalek(
    world,
    tiles.filter(q => razeError(world, me, q.x, q.y) === null && !world.spis.ziemia(q.x, q.y))
  )
  if (!mine.length) return fail({tiles: {at: tiles, color: RED}}, say(razeError(world, me, from.x, from.y) ?? msg('Tu nie ma drogi')))
  const stoi = stoiPrzystanek(zerwijDroge(world, mine))
  if (stoi) return fail({tiles: {at: mine, color: RED}}, say(stoi.error))
  const lost = cutOff(world, footprint, mine)
  const refund = mine.reduce((sum, q) => sum + wartoscPola(world, q) * REFUND, 0)
  const text = lost
    ? tr('{n} {n|dom|domy|domów} bez dojazdu!', {n: lost})
    : tr('{n} {n|pole|pola|pól} · zwrot {ile:zl}', {n: mine.length, ile: refund})
  return {
    draft: {tiles: {at: mine, color: RED}, text: {x: to.x, y: to.y, text, bad: lost > 0}},
    plan: {...EMPTY, length: mine.length, started: true},
    actions: [{t: 'zburz-droge', tiles: mine.map(q => [q.x, q.y])}]
  }
}

export function razeBridge(at: Point, fail: Fail): Idea {
  const b = world.bridgeInfo(at.x, at.y)!
  const type = bridgeType(b.type)
  const draft: Draft = {tiles: {at: tilesOfBridge(b), color: RED}}
  if (!world.moge(b.owner)) return fail(draft, tr('To nie twój most'))
  const text = tr('{co} · zwrot {ile:zl}', {co: tr(type.name), ile: bridgeCost(type, b.n) * REFUND})
  return {draft: {...draft, text: {x: at.x, y: at.y, text, bad: false}}, plan: EMPTY, actions: [{t: 'zburz-most', id: b.id}]}
}
