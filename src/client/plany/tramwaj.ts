import {canUse, trackLimits} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {carAt} from '../../shared/drogi.ts'
import type {Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {angleOf, cellsOf} from '../../shared/obrys.ts'
import {czytaj} from '../../shared/pasy.ts'
import {slepyKoniec} from '../../shared/pierwszenstwo.ts'
import {checkTrack, MAX_TILES, TRACK_ERRORS} from '../../shared/rail.ts'
import {BRAK_KONCA, naSrodek, planujPetle, planujTramwaj, planujZajezdnie, ZAJEZDNIA} from '../../shared/tramwaj.ts'
import {isWater} from '../../shared/worldgen.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {buildingShape} from '../render/models/index.ts'
import type {Draft} from '../render/overlay.ts'
import {type BuildPlan, torowisko, ui, useTool} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {wantBridge} from './drogi.ts'
import {EMPTY, type Idea, notForSale, type PlanContext} from './plan.ts'

/** Tory tramwajowe, pętle i zajezdnie. Przystanki są w przystanek.ts, razem z kolejowymi. Gracz ciągnie palcem po ulicy, a tor sam się jej trzyma. */

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
/** Podkład w zajezdni: po trawie nikt by nie dopchał wózka z klockami */
const BETON = 1
const FAR = tr('Za daleko, trzeba podejść bliżej')

const square = (p: Point, color: string): Draft => ({cursor: {x: p.x, y: p.y, size: 1, color}})
const flat = (path: readonly Point[]): [number, number][] => path.map(p => [p.x, p.y])

/** Pas szerokiej drogi, która nie ma na środku miejsca na szyny */
const bezTorowiska = (p: Point): boolean => {
  const z = czytaj(world.pasy(p.x, p.y))
  return z?.rola === 'prosta' && z.przekroj.wide > 1 && z.przekroj.srodek !== 'torowisko'
}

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
      (carAt(world, p.x, p.y) ? naSrodek(world, p) : (najblizej(p, 1, (x, y) => carAt(world, x, y) && !world.blocked(x, y)) ?? p)))

/** Osobne torowisko zaczyna się na wolnym polu przy jezdni, choćby ktoś wskazał samą jezdnię */
const naPobocze = (p: Point): Point =>
  world.tram(p.x, p.y)
    ? p
    : (najblizej(p, 1, (x, y) => slepyKoniec(world.tram(x, y)) !== null) ??
      (carAt(world, p.x, p.y) ? (najblizej(p, 1, (x, y) => !world.road(x, y) && !world.blocked(x, y)) ?? p) : p))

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

function zajezdnia({hover, near, fail}: PlanContext): Idea {
  const at = najblizej(hover, 3, (x, y) => slepyKoniec(world.tram(x, y)) !== null)
  if (!at) return fail(square(hover, YELLOW), tr('Wskaż ślepy koniec toru: tam stanie zajezdnia'))
  const type = buildingType(ZAJEZDNIA)
  const me = ui.me?.level ?? 1
  const limits = trackLimits(me)
  const found = planujZajezdnie(world, at, limits)
  if ('error' in found) return fail(square(at, RED), say(found.error))
  const {tory, x, y, turn} = found
  const tiles = tory.flat()
  const draft = (bad: boolean): Draft => ({
    path: {tiles: tory[0]!, bad},
    tiles: {at: tiles, color: bad ? RED : YELLOW},
    ghost: {
      key: `${ZAJEZDNIA}${turn}`,
      shape: () => buildingShape(ZAJEZDNIA, 0),
      x: x + type.size / 2,
      y: y + type.size / 2,
      z: 0,
      turn: angleOf(turn),
      bad
    }
  })
  if (me < type.level) return fail(draft(true), tr('Zajezdnia od poziomu {n}', {n: type.level}))
  if (!near(at) || !near({x: x + type.size / 2, y: y + type.size / 2})) return fail(draft(true), FAR)
  const land = quoteLand(world, ui.me?.id ?? 0, [...tiles, ...cellsOf(type, turn).map(c => ({x: x + c.x, y: y + c.y}))])
  if (land.blocked !== null) return fail(draft(true), notForSale(land.blocked))
  const cost = type.price! + land.cost + found.cost
  return {
    draft: {...draft(false), text: {x: at.x, y: at.y, text: `${tr('Zajezdnia')} · ${zl(cost)}`, bad: false}},
    plan: plan({cost, land: {cost: land.cost, plots: land.buy.length}, started: true}),
    actions: [
      // Najpierw dach: tory pod nim od razu wiedzą, że nie potrzebują słupów
      {t: 'budynek', type: ZAJEZDNIA, x, y, turn},
      ...tory.map(t => ({t: 'tor' as const, layer: 'tram' as const, path: flat(t), bed: BETON}))
    ]
  }
}

export function planTram(context: PlanContext): Idea {
  const c = krotko(context)
  if (torowisko.gotowe) return torowisko.gotowe === 'petla' ? petla(c) : zajezdnia(c)
  const {start, near, fail} = c
  const to = torowisko.obok ? naPobocze(c.hover) : chwyc(c.hover)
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
  const found = planujTramwaj(world, start, to, limits, torowisko.para, torowisko.obok)
  if (!found)
    return fail(
      {path: {tiles: [start, to], bad: true, badAt: 1}},
      torowisko.obok
        ? tr('Obok ulicy nie ma tu miejsca. Szyny w jezdni zmieszczą się zawsze.')
        : tr('Tędy tramwaj nie przejedzie. Ulicą zawsze się da.')
    )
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
  // Bez tego gracz ciągnie tor aleją, a on ucieka łukiem na trawnik i nie wiadomo czemu
  const zjechal = !torowisko.obok && (bezTorowiska(start) || bezTorowiska(to)) && path.some(p => !carAt(world, p.x, p.y))
  const text = ciasno && torowisko.para ? `${price} · ${tr('na drugi tor za wąsko')}` : price
  return {
    draft: {path: {tiles: path, bad: false}, ...(twin && {tiles: {at: twin, color: YELLOW}}), text: {x: to.x, y: to.y, text, bad: false}},
    plan: plan({
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      length: added,
      bridges: check.bridges + (other?.bridges ?? 0),
      tunnels: check.tunnels + (other?.tunnels ?? 0),
      say: zjechal
        ? {text: tr('Tą drogą tramwaj nie pojedzie, więc tor idzie obok. Środkiem jeździ w alei z torowiskiem.'), good: false}
        : null,
      started: true
    }),
    actions: tory.map(t => ({t: 'tor' as const, layer: 'tram' as const, path: flat(t), bed: torowisko.podklad})),
    next: to
  }
}

/** Ktoś ciągnie kolej wzdłuż ulicy. Pociągu tam nie wpuszczą, za to tramwaj jak najbardziej. */
export function zamiastKolei(idea: Idea, from: Point | null, to: Point): Idea {
  if (!from || !idea.plan.error || !canUse('tramwaj', ui.me?.level ?? 1)) return idea
  if (!carAt(world, from.x, from.y) && !carAt(world, to.x, to.y)) return idea
  const street = planujTramwaj(world, from, to, trackLimits(ui.me?.level ?? 1), false)?.tory[0]
  if (!street || street.length < 3 || street.filter(p => carAt(world, p.x, p.y)).length < street.length * 0.7) return idea
  return {
    ...idea,
    plan: {...idea.plan, error: tr('Kolej ulicą nie pojedzie, ale tramwaj tak. Kliknij, a weźmiesz tory tramwajowe.')},
    draft: {path: {tiles: street, bad: true}, text: {x: to.x, y: to.y, text: tr('Tu pojedzie tylko tramwaj'), bad: true}},
    label: tr('Weź tory tramwajowe'),
    open: () => {
      torowisko.gotowe = null
      torowisko.obok = false
      useTool({kind: 'tor', layer: 'tram'})
    }
  }
}
