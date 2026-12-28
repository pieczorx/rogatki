import {canUse, STATION_SPACING, stationCost, trackLimits} from '../../shared/balance.ts'
import {DX, DY, type Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {slepyKoniec} from '../../shared/pierwszenstwo.ts'
import {checkTrack, MAX_TILES, TRACK_ERRORS} from '../../shared/rail.ts'
import {blizniak, BRAK_KONCA, miejsceNaPrzystanek, planujPetle, planujTramwaj} from '../../shared/tramwaj.ts'
import {isWater} from '../../shared/worldgen.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {stationShape} from '../render/models/index.ts'
import type {Draft} from '../render/overlay.ts'
import {levelOf} from '../render/line.ts'
import {ulica, ZANURZENIE} from '../render/torowisko.ts'
import {type BuildPlan, torowisko, ui, useTool} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {wantBridge} from './drogi.ts'
import {EMPTY, type Idea, notForSale, type PlanContext} from './plan.ts'

/** Tory tramwajowe, pętle i przystanki. Gracz ciągnie palcem po ulicy, a tor sam się jej trzyma. */

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')

const square = (p: Point, color: string): Draft => ({cursor: {x: p.x, y: p.y, size: 1, color}})
const flat = (path: readonly Point[]): [number, number][] => path.map(p => [p.x, p.y])

/** Najbliższe pole, które spełnia warunek: palcem trudno trafić w jedno pole */
export function najblizej(at: Point, reach: number, fits: (x: number, y: number) => boolean): Point | null {
  let best: Point | null = null
  let near = Infinity
  for (let dx = -reach; dx <= reach; dx++)
    for (let dy = -reach; dy <= reach; dy++) {
      const far = Math.hypot(dx, dy)
      if (far >= near || far > reach + 0.5 || !fits(at.x + dx, at.y + dy)) continue
      near = far
      best = {x: at.x + dx, y: at.y + dy}
    }
  return best
}

/** Tor chwyta się istniejącego toru, a jak go nie ma, to środka ulicy obok */
export const chwyc = (p: Point): Point =>
  world.tram(p.x, p.y)
    ? p
    : (najblizej(p, 1, (x, y) => slepyKoniec(world.tram(x, y)) !== null) ??
      (world.road(p.x, p.y) ? p : (najblizej(p, 1, (x, y) => world.road(x, y) !== 0 && !world.blocked(x, y)) ?? p)))

const plan = (more: Partial<BuildPlan>): BuildPlan => ({...EMPTY, ...more})

/** Nad mapą mieści się jedno zdanie, a rada z drugiego jest w panelu */
const krotko = (c: PlanContext): PlanContext => ({
  ...c,
  fail: (draft, error, more) => {
    const text = error.split('. ')[0]!.replace(/\.$/, '')
    return c.fail({text: {x: c.hover.x, y: c.hover.y, text, bad: true}, ...draft}, error, more)
  }
})

function petla({hover, near, fail}: PlanContext): Idea {
  const at = najblizej(hover, 3, (x, y) => slepyKoniec(world.tram(x, y)) !== null)
  if (!at) return fail(square(hover, YELLOW), say(BRAK_KONCA))
  const found = planujPetle(world, at, trackLimits(ui.me?.level ?? 1))
  if ('error' in found) return fail(square(at, RED), say(found.error))
  const {path} = found
  if (!near(at)) return fail({path: {tiles: path, bad: true}}, FAR)
  const check = checkTrack(world, 'tram', path, trackLimits(ui.me?.level ?? 1))
  const land = quoteLand(world, ui.me?.id ?? 0, path)
  if (land.blocked !== null) return fail({path: {tiles: path, bad: true, badAt: land.at}}, notForSale(land.blocked))
  const cost = check.cost + land.cost
  return {
    draft: {path: {tiles: path, bad: false}, text: {x: at.x, y: at.y, text: `${tr('Pętla')} · ${zl(cost)}`, bad: false}},
    plan: plan({cost, length: check.added, land: {cost: land.cost, plots: land.buy.length}, started: true}),
    actions: [{t: 'tor', layer: 'tram', path: flat(path), bed: torowisko.podklad}]
  }
}

export function planTram(context: PlanContext): Idea {
  const c = krotko(context)
  if (torowisko.petla) return petla(c)
  const {start, near, fail} = c
  const to = chwyc(c.hover)
  if (!start || (start.x === to.x && start.y === to.y)) {
    const blocked = world.blocked(to.x, to.y)
    if (!near(to)) return fail(square(to, RED), FAR)
    if (!start && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'pociag', square(to, RED))
    return {
      draft: start ? {path: {tiles: [start], bad: false}} : square(to, blocked ? RED : YELLOW),
      plan: plan({started: start !== null, error: blocked ? 'zajete' : null}),
      actions: null
    }
  }
  const limits = trackLimits(ui.me?.level ?? 1)
  const found = planujTramwaj(world, start, to, limits, torowisko.para)
  if (!found) return fail({path: {tiles: [start, to], bad: true, badAt: 1}}, tr('Tędy tramwaj nie przejedzie. Ulicą zawsze się da.'))
  const {tory, ciasno} = found
  // Podgląd pokazuje oba tory, a przejazdy między nimi dorysują się same po zbudowaniu
  const [path, twin] = tory as [Point[], Point[] | undefined]
  const shown = twin ? [...path, ...twin.toReversed()] : path
  const check = checkTrack(world, 'tram', path, limits)
  if (check.error) return fail({path: {tiles: path, bad: true, badAt: check.at}}, say(TRACK_ERRORS[check.error]))
  const other = twin && checkTrack(world, 'tram', twin, limits)
  const land = quoteLand(world, ui.me?.id ?? 0, shown)
  const added = check.added + (other?.added ?? 0)
  const cost = check.cost + (other?.cost ?? 0) + land.cost
  const bad = (text: string): Idea => fail({path: {tiles: path, bad: true}, tiles: twin && {at: twin, color: RED}}, text, {length: added})
  if (!near(to) || !near(start)) return bad(FAR)
  if (land.blocked !== null) return bad(notForSale(land.blocked))
  if (path.length > MAX_TILES) return bad(tr('Za długi odcinek naraz'))
  const price = added ? tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: added, cena: cost}) : tr('Połącz')
  const text = ciasno && torowisko.para ? `${price} · ${tr('na drugi tor za wąsko')}` : price
  return {
    draft: {path: {tiles: path, bad: false}, ...(twin && {tiles: {at: twin, color: YELLOW}}), text: {x: to.x, y: to.y, text, bad: false}},
    plan: plan({
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      length: added,
      bridges: check.bridges + (other?.bridges ?? 0),
      tunnels: check.tunnels + (other?.tunnels ?? 0),
      started: true
    }),
    actions: tory.map(t => ({t: 'tor' as const, layer: 'tram' as const, path: flat(t), bed: torowisko.podklad})),
    next: to
  }
}

const mozna = (x: number, y: number): boolean => typeof miejsceNaPrzystanek(world, x, y) !== 'string'

/** `town` podaje nazwę miejscowości, której mieszkańcy będą tu czekać */
export function planTramStop(context: PlanContext, town: (x: number, y: number) => string | null): Idea {
  const {hover, near, fail} = krotko(context)
  const at = najblizej(hover, 3, mozna) ?? hover
  const spot = miejsceNaPrzystanek(world, at.x, at.y)
  if (typeof spot === 'string') return fail(square(at, RED), say(spot))
  const twin = blizniak(world, {...at, axis: spot.axis})
  const ghost: NonNullable<Draft['ghost']> = {
    key: `przystanek${spot.waski}`,
    shape: () => stationShape(1, 'tram', 1, spot.waski ? 'jeden' : undefined),
    x: at.x + 0.5,
    y: at.y + 0.5,
    z: levelOf(at.x, at.y) + (spot.waski && ulica(at.x, at.y) === 'wydzielone' ? ZANURZENIE : 0),
    turn: Math.atan2(DX[spot.side], DY[spot.side]),
    bad: false
  }
  const bad = (text: string): Idea => fail({ghost: {...ghost, bad: true}}, text)
  for (const s of world.stations.values()) {
    if (s.layer !== 'tram') continue
    if (twin && s.x === twin.x && s.y === twin.y) return bad(tr('Ten przystanek obsługuje już oba tory'))
    if (Math.max(Math.abs(s.x - at.x), Math.abs(s.y - at.y)) < STATION_SPACING) return bad(tr('Za blisko innej stacji'))
  }
  if (!near(at)) return bad(FAR)
  const land = quoteLand(world, ui.me?.id ?? 0, [spot.waski ? at : {x: at.x + DX[spot.side], y: at.y + DY[spot.side]}])
  if (land.blocked !== null) return bad(notForSale(land.blocked))
  const cost = stationCost(1) + land.cost
  const name = town(at.x, at.y)
  return {
    draft: {ghost, text: {x: at.x, y: at.y, text: name ? `${name} · ${zl(cost)}` : tr('Nikt tu nie mieszka'), bad: !name}},
    plan: plan({cost, land: {cost: land.cost, plots: land.buy.length}}),
    actions: [{t: 'stacja', layer: 'tram', x: at.x, y: at.y}]
  }
}

/** Ktoś ciągnie kolej wzdłuż ulicy. Pociągu tam nie wpuszczą, za to tramwaj jak najbardziej. */
export function zamiastKolei(idea: Idea, from: Point | null, to: Point): Idea {
  if (!from || !idea.plan.error || !canUse('tramwaj', ui.me?.level ?? 1)) return idea
  if (!world.road(from.x, from.y) && !world.road(to.x, to.y)) return idea
  const street = planujTramwaj(world, from, to, trackLimits(ui.me?.level ?? 1), false)?.tory[0]
  if (!street || street.length < 3 || street.filter(p => world.road(p.x, p.y)).length < street.length * 0.7) return idea
  return {
    ...idea,
    plan: {...idea.plan, error: tr('Kolej ulicą nie pojedzie, ale tramwaj tak. Kliknij, a weźmiesz tory tramwajowe.')},
    draft: {path: {tiles: street, bad: true}, text: {x: to.x, y: to.y, text: tr('Tu pojedzie tylko tramwaj'), bad: true}},
    label: tr('Weź tory tramwajowe'),
    open: () => {
      torowisko.petla = false
      useTool({kind: 'tor', layer: 'tram'})
    }
  }
}
