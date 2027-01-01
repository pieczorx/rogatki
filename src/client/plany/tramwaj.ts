import {canUse, trackLimits} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {carAt} from '../../shared/drogi.ts'
import type {Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {angleOf, cellsOf} from '../../shared/obrys.ts'
import {czytaj} from '../../shared/pasy.ts'
import {slepyKoniec} from '../../shared/pierwszenstwo.ts'
import {checkTrack, doKoncow, type TorGora} from '../../shared/rail.ts'
import {BRAK_KONCA, chwycKoniec, naSrodek, planujPetle, planujTramwaj, planujZajezdnie, ZAJEZDNIA} from '../../shared/tramwaj.ts'
import {isWater} from '../../shared/worldgen.ts'
import {plotsUnder, quoteLand} from '../../shared/ziemia.ts'
import {buildingShape} from '../render/models/index.ts'
import type {Draft} from '../render/overlay.ts'
import {type BuildPlan, tory, torowisko, ui, useTool} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {dopytaj, wycenaTu} from '../wyceny.ts'
import {wantBridge} from './drogi.ts'
import {EMPTY, type Idea, landTrouble, noRoom, type PlanContext} from './plan.ts'
import {bezLaczenia, cenaToru, odmowa, oWiadukcie, rysunek, tylkoWiaduktem, widmo, wLiczbach, wybierz} from './tory.ts'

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

const koniecToru = (p: Point): Point | null => (tory.laczy ? chwycKoniec((x, y) => world.tram(x, y), p) : null)
/** Ulica, w której nie ma jeszcze szyn: kto celuje obok toru, ten nie chce trafić w tor */
const pustaUlica = (x: number, y: number): boolean => carAt(world, x, y) && !world.blocked(x, y) && !world.tram(x, y)

/** Tor chwyta się końca istniejącego toru, a jak go nie ma, to środka ulicy obok */
export const chwyc = (p: Point): Point =>
  koniecToru(p) ?? (carAt(world, p.x, p.y) ? naSrodek(world, p) : (najblizej(p, 1, pustaUlica) ?? p))

/** Osobne torowisko zaczyna się na wolnym polu przy jezdni, choćby ktoś wskazał samą jezdnię */
const naPobocze = (p: Point): Point =>
  koniecToru(p) ??
  (carAt(world, p.x, p.y) ? (najblizej(p, 1, (x, y) => !world.road(x, y) && !world.blocked(x, y) && !world.tram(x, y)) ?? p) : p)

const plan = (more: Partial<BuildPlan>): BuildPlan => ({...EMPTY, ...more})

function petla({hover, near, fail}: PlanContext): Idea {
  const at = najblizej(hover, 3, (x, y) => slepyKoniec(world.tram(x, y)) !== null)
  if (!at) return fail(square(hover, YELLOW), say(BRAK_KONCA))
  const found = planujPetle(world, at, trackLimits(ui.me?.level ?? 1))
  if ('error' in found) return fail(square(at, RED), say(found.error))
  const {path} = found
  if (!near(at)) return fail({path: {tiles: path, bad: true}}, FAR)
  const check = checkTrack(world, 'tram', path, trackLimits(ui.me?.level ?? 1))
  const land = quoteLand(world, ui.me?.id ?? 0, path)
  const obca = landTrouble(land)
  if (obca) return fail({path: {tiles: path, bad: true, ...(land.blocked !== null && {badAt: land.at})}}, obca)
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
  // Ziemia pod samą zajezdnią liczy się do limitu jak pod każdym budynkiem
  const podDachem = plotsUnder({type: ZAJEZDNIA, x, y, turn})
  const obca = landTrouble(land) ?? noRoom(land.buy.filter(b => podDachem.includes(b.plot)).length)
  if (obca) return fail(draft(true), obca)
  const {w: wycena, pewna} = wycenaTu(type, x, y)
  const cost = type.price! + land.cost + found.cost + (wycena?.koszt ?? 0)
  const zajezdnia = plan({cost, land: {cost: land.cost, plots: land.buy.length}, started: true, materialy: {wycena, liczy: !pewna}})
  if (wycena?.brak) return fail(draft(true), tr('Brakuje materiałów'), zajezdnia)
  return {
    draft: {...draft(false), text: {x: at.x, y: at.y, text: `${tr('Zajezdnia')} · ${zl(cost)}`, bad: false}},
    plan: zajezdnia,
    ...(!pewna && {dopytaj: () => dopytaj(type, x, y)}),
    actions: [
      // Najpierw dach: tory pod nim od razu wiedzą, że nie potrzebują słupów
      {t: 'budynek', type: ZAJEZDNIA, x, y, turn, ...(wycena && {dostawa: wycena.koszt})},
      ...tory.map(t => ({t: 'tor' as const, layer: 'tram' as const, path: flat(t), bed: BETON}))
    ]
  }
}

export function planTram(c: PlanContext): Idea {
  if (torowisko.gotowe) return torowisko.gotowe === 'petla' ? petla(c) : zajezdnia(c)
  const {near, fail} = c
  const wskazane = torowisko.obok ? naPobocze(c.hover) : chwyc(c.hover)
  const [start, to] = c.start ? doKoncow(world, 'tram', c.start, wskazane) : [null, wskazane]
  if (!start || (start.x === to.x && start.y === to.y)) {
    const blocked = world.blocked(to.x, to.y)
    if (!near(to)) return fail(square(to, RED), FAR)
    const zajete = bezLaczenia('tram', to)
    if (zajete) return fail(square(to, RED), zajete)
    if (!start && isWater(world.kind(to.x, to.y)) && !world.bridge(to.x, to.y)) return wantBridge(fail, to, null, 'pociag', square(to, RED))
    return {
      draft: start ? {path: {tiles: [start], bad: false}} : square(to, blocked ? RED : YELLOW),
      plan: plan({started: start !== null, error: blocked ? 'zajete' : null}),
      actions: null
    }
  }
  const zajete = bezLaczenia('tram', to)
  if (zajete) return fail(square(to, RED), zajete)
  const limits = trackLimits(ui.me?.level ?? 1)
  const found = wybierz({
    layer: 'tram',
    plan: nad => planujTramwaj(world, start, to, limits, torowisko.para, torowisko.obok, nad),
    przeciec: tor => przezKolej(tor)
  })
  const gora = tylkoWiaduktem(found, {path: {tiles: found.wariant?.plan.tory[0]!.path ?? [start, to], bad: true}}, fail)
  if (gora) return gora
  if (!found.wariant)
    return fail(
      {path: {tiles: [start, to], bad: true, badAt: 1}},
      torowisko.obok
        ? tr('Obok ulicy nie ma tu miejsca. Szyny w jezdni zmieszczą się zawsze.')
        : tr('Tędy tramwaj nie przejedzie. Ulicą zawsze się da.')
    )
  const {wariant, nad} = found
  const nie = odmowa(wariant, {...c, start}, to)
  if (nie) return nie
  const path = wariant.plan.tory[0]!.path
  // Bez tego gracz ciągnie tor aleją, a on ucieka łukiem na trawnik i nie wiadomo czemu
  const zjechal = !torowisko.obok && (bezTorowiska(start) || bezTorowiska(to)) && path.some(p => !carAt(world, p.x, p.y))
  return {
    draft: {...rysunek(wariant, false), ghost: widmo(wariant), text: {x: to.x, y: to.y, text: cenaToru(wariant), bad: false}},
    plan: {
      ...wLiczbach(wariant),
      nad,
      say:
        oWiadukcie(wariant) ??
        (zjechal
          ? {text: tr('Tą drogą tramwaj nie pojedzie, więc tor idzie obok. Środkiem jeździ w alei z torowiskiem.'), good: false}
          : null)
    },
    actions: wariant.wycena.nowe.map(t => ({
      t: 'tor' as const,
      layer: 'tram' as const,
      path: flat(t.path),
      bed: torowisko.podklad
    })),
    next: to
  }
}

/** Ile razy tramwaj przecina kolej w poziomie. Boczne ulice się nie liczą: przez nie tramwaj po prostu przejeżdża. */
const przezKolej = ({path, wiadukty}: TorGora): number =>
  path.filter((p, i) => world.naZiemi('rail', p.x, p.y) && !wiadukty.some(w => i >= w.at && i < w.at + w.n)).length

/** Ktoś ciągnie kolej wzdłuż ulicy. Pociągu tam nie wpuszczą, za to tramwaj jak najbardziej. */
export function zamiastKolei(idea: Idea, from: Point | null, to: Point): Idea {
  if (!from || !idea.plan.error || !canUse('tramwaj', ui.me?.level ?? 1)) return idea
  if (!carAt(world, from.x, from.y) && !carAt(world, to.x, to.y)) return idea
  const street = planujTramwaj(world, from, to, trackLimits(ui.me?.level ?? 1), false)?.tory[0]!.path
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
