import {trackLimits} from '../../shared/balance.ts'
import {czynny} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {cenaPrzebudowy, pierwszy, STOPS, type StopType, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {liniowy, NA_PRZYSTANI, STATEK_LIST, type StatekType} from '../../shared/catalog/statki.ts'
import {carAt, carMask} from '../../shared/drogi.ts'
import {type Dir, DIRS, DX, DY, hasDir, opposite, type Point, tileKey, turn} from '../../shared/geo.ts'
import {msg, say as powiedz, tr} from '../../shared/i18n/tlumacz.ts'
import {levelForMore, stopLimit} from '../../shared/limity.ts'
import {priceUnder, serves, zZasiegiem} from '../../shared/miasta.ts'
import {
  cudzaUlica,
  jako,
  type Klopot,
  nieDaSie,
  podPrzystankiem,
  polaPrzystanku,
  przeszkadza,
  type Stojacy,
  ustaw,
  type Ustawienie,
  type Warunki
} from '../../shared/przystanki.ts'
import {checkTrack, type Layer, poSzynach} from '../../shared/rail.ts'
import type {StationInfo} from '../../shared/protocol.ts'
import {miejsceDla, wodaPrzy} from '../../shared/postoj.ts'
import {rampaOf} from '../../shared/surowce.ts'
import {polaRampy} from '../../shared/transport.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {gruntPodTor, moze, plotCorner, quoteLand} from '../../shared/ziemia.ts'
import {morze} from '../morze.ts'
import type {Draft} from '../render/overlay.ts'
import {stationShape} from '../render/models/index.ts'
import {modelNa} from '../render/torowisko.ts'
import {surveyAt, verdict} from '../rozeznanie.ts'
import {type BuildTool, ui} from '../state.ts'
import {glebokoOf, zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {autaNaPrzystani} from './konce.ts'
import {zKimWymieni} from './obok.ts'
import {EMPTY, type Idea, landTrouble, type PlanContext, type Planner} from './plan.ts'

const RED = '#ff4b3e'
const YELLOW = '#ffd92e'
/** Palcem trudno trafić w jedno pole, więc przystanek sam przyciąga się do toru albo jezdni */
const BLISKO = 2
const odNajdluzszych = (list: readonly StatekType[]): StatekType[] => list.toSorted((a, b) => b.length - a.length)
const NA_PRZYSTANI_OD_NAJDLUZSZYCH = odNajdluzszych(NA_PRZYSTANI)
const Z_TOWAREM = odNajdluzszych(STATEK_LIST.filter(t => liniowy(t) && (t.hold ?? 0) >= 40))

const mask = (layer: Exclude<Layer, 'woda'>, x: number, y: number): number =>
  layer === 'rail' ? world.rail(x, y) : layer === 'tram' ? world.tram(x, y) : carMask(world, x, y)

/** Co stoi na polu, na którym miał stanąć peron */
export function coStoi({x, y}: Point): ReturnType<typeof msg> | null {
  const s = world.stationOn(x, y)
  if (s) return msg('Stoi tu już przystanek {nazwa}', {nazwa: s.name})
  const b = world.buildingsAt(x, y)[0]?.b
  return b ? msg('Stoi tu: {co}', {co: msg(buildingType(b.type).name)}) : null
}

/** Te same warunki, które sprawdzi serwer; `stoi` to przystanek w przebudowie */
export const warunki = (want?: Dir, stoi?: Stojacy & {id: number}, bok?: Dir): Warunki => ({
  want,
  bok,
  limits: trackLimits(ui.me?.level ?? 1),
  price: priceUnder(world, ui.me?.id ?? 0),
  nazwij: coStoi,
  dach: p => world.roofed(p.x, p.y),
  zajety: p => {
    const s = world.stationOn(p.x, p.y)
    return s !== undefined && s.id !== stoi?.id && !world.occupied(p.x, p.y)
  },
  naPalach: p => world.buildingsAt(p.x, p.y).some(({b}) => buildingType(b.type).naMorzu && moze(world, ui.me?.id ?? 0, b.owner)),
  ...(stoi && {stoi})
})

/** Najbliższe pole z torem albo jezdnią, na którym przystanek stanie, a gdy nie stanie na żadnym, to najbliższe z powodem */
function najblizej(kind: StopType, layer: Exclude<Layer, 'woda'>, at: Point, o: Warunki): Ustawienie | Klopot | null {
  const spots: {x: number; y: number; far: number}[] = []
  for (let dx = -BLISKO; dx <= BLISKO; dx++)
    for (let dy = -BLISKO; dy <= BLISKO; dy++) {
      const far = Math.hypot(dx, dy)
      if (far <= BLISKO + 0.5 && mask(layer, at.x + dx, at.y + dy)) spots.push({x: at.x + dx, y: at.y + dy, far})
    }
  spots.sort((a, b) => a.far - b.far)
  // Pole dalej wzdłuż wskazanego toru jest lepsze niż drugi tor pary: do jego peronu zwrotnice często nie puszczają
  const [pod] = spots
  const wzdluz = pod && DIRS.find(d => hasDir(mask(layer, pod.x, pod.y), d) && hasDir(mask(layer, pod.x, pod.y), opposite(d)))
  const zboczyl = (p: Point): boolean => wzdluz !== undefined && (p.x - pod!.x) * DY[wzdluz] !== (p.y - pod!.y) * DX[wzdluz]
  let why: Klopot | null = null
  for (const p of spots.toSorted((a, b) => Number(zboczyl(a)) - Number(zboczyl(b)))) {
    const found = ustaw(world, kind, layer, p.x, p.y, o)
    if (!nieDaSie(found)) return found
    why ??= found
  }
  return why
}

/** Model i obrys na ziemi */
function szkic(kind: StopType, at: Stojacy, bad: boolean): Draft {
  const {part, bok, up} = modelNa(at)
  return {
    ghost: {
      key: `stacja${kind.id}${part}`,
      shape: () => stationShape(kind.id, 1, part),
      x: at.x + 0.5 + DX[at.side] * bok,
      y: at.y + 0.5 + DY[at.side] * bok,
      z: up,
      turn: Math.atan2(DX[at.side], DY[at.side]),
      bad
    },
    area: {cells: polaPrzystanku(at).map(p => ({...p, solid: true})), color: bad ? RED : YELLOW}
  }
}

/** Domy i zakłady, z których ludzie przyjdą właśnie tutaj */
function servedFrom(layer: Layer, at: Point, reach: number): {x: number; y: number; size: number}[] {
  const rivals = [...world.stations.values()].filter(s => s.layer === layer && !(s.x === at.x && s.y === at.y)).map(zZasiegiem)
  const out = []
  for (const b of world.buildings.values()) {
    if (Math.abs(b.x - at.x) > reach + 6 || Math.abs(b.y - at.y) > reach + 6) continue
    const {size, housing, jobs, visitors} = czynny(b)
    if (!housing && !jobs && !visitors) continue
    if (serves({...at, reach}, rivals, b.x + size / 2, b.y + size / 2, size)) out.push({x: b.x, y: b.y, size})
  }
  return out
}

/** Jaki największy statek podpłynie pod ten pomost: na rzece decyduje jej szerokość, bo od niej zależy głębokość */
function podplynie(kind: StopType, at: Stojacy): {text: string; good: boolean} | null {
  if (world.kind(at.x, at.y) !== Terrain.RIVER) return null
  const brzeg = {x: at.x, y: at.y, lx: DX[at.side], ly: DY[at.side]}
  const ile = {a: glebokoOf(wodaPrzy(morze, brzeg))}
  const towar = !!kind.rampa?.tylko
  const statek = (towar ? Z_TOWAREM : NA_PRZYSTANI_OD_NAJDLUZSZYCH).find(t => miejsceDla(morze, t, brzeg))
  if (statek)
    return {good: true, text: tr('Woda ma tu {a}. Największy statek, który podpłynie: {statek}.', {...ile, statek: tr(statek.name)})}
  return {
    good: false,
    text: towar ? tr('Woda ma tu {a}. Nie podpłynie żaden statek z towarem.', ile) : tr('Woda ma tu {a}. Nie podpłynie żaden prom.', ile)
  }
}

/** Miejsce, które podpowiada cel; z bliska kursor sam w nie wpada */
function hinted(layer: Layer, at: Point): (Point & {axis: Dir}) | null {
  const line = layer === 'rail' ? ui.me?.trasa : null
  if (!line) return null
  return [line.a, line.b].find(m => m.stop === undefined && Math.hypot(m.x - at.x, m.y - at.y) <= 3) ?? null
}

/**
 * Przystanek dowolnego rodzaju przy torze albo ulicy, a kolejowy i tramwajowy także w szczerym polu, wtedy z kawałkiem szyn.
 * Na ziemi widać cały obrys i to, z jak daleka przyjdą ludzie, a w karcie narzędzia jedno zdanie mówi, ilu ich będzie.
 */
export const planStop: Planner<'stacja'> = ({layer, axis: want, type}, c: PlanContext): Idea => {
  const kind = STOPS.get(type ?? '') ?? pierwszy(layer)
  const spot = miejscePod(kind, layer, c.hover, want)
  const o = warunki(want)
  const turns = {turns: layer !== 'tram' || !carAt(world, c.hover.x, c.hover.y)}
  if (nieDaSie(spot))
    return c.fail({cursor: {...c.hover, size: 1, color: RED}, tiles: {at: [spot.at], color: RED}}, powiedz(spot.error), turns)
  const at = jako(kind, layer, spot)
  const {stub, drugi} = spot
  const reach = {x: at.x + 0.5, y: at.y + 0.5, r: kind.reach, homes: servedFrom(layer, at, kind.reach)}
  const draft = (bad: boolean, good = !bad): Draft => ({
    ...szkic(kind, at, bad),
    ...torPrzystanku(spot, bad),
    reach: {...reach, good}
  })
  if ((kind.level ?? 1) > (ui.me?.level ?? 1)) return c.fail(draft(true), tr('Od poziomu {n}', {n: kind.level ?? 1}), turns)
  const ma = ui.me?.przystanki ?? 0
  const poziom = levelForMore(stopLimit, ui.me?.level ?? 1, ma)
  if (poziom)
    return c.fail(
      draft(true),
      tr('Masz już {n} {n|przystanek|przystanki|przystanków}. Na więcej trzeba {poziom}. poziomu.', {n: ma, poziom}),
      turns
    )
  for (const s of world.stations.values()) {
    const error = Math.abs(s.x - at.x) + Math.abs(s.y - at.y) < 40 ? przeszkadza(world, at, s) : null
    if (error) return c.fail(draft(true), powiedz(error), turns)
  }
  if (!c.near(at)) return c.fail(draft(true), tr('Za daleko, trzeba podejść bliżej'), turns)
  if (cudzaUlica(world, ui.me?.id ?? 0, at)) return c.fail(draft(true), tr('To droga na cudzej ziemi'), turns)
  const land = quoteLand(world, ui.me?.id ?? 0, [...podPrzystankiem(at, stub), ...gruntPodTor(world, drugi?.path ?? [])])
  const obca = landTrouble(land)
  if (obca) return c.fail(draft(true), obca, turns)
  const szyny = (stub && poSzynach(layer) ? checkTrack(world, layer, stub, o.limits).cost : 0) + (drugi?.cena ?? 0)
  const cost = kind.price + szyny + land.cost
  const r = surveyAt(layer, at.x, at.y, type)
  const ludzie = r ? verdict(r, at.x, at.y) : null
  const woda = layer === 'woda' ? podplynie(kind, at) : null
  const towar = rampaOf(kind) ? zKimWymieni(polaRampy(at), null) : null
  const auta = autaNaPrzystani(at)
  const zdania = [woda, auta, ludzie, towar?.ktos ? {good: true, text: towar.text} : null].filter(z => z !== null)
  const say = zdania.length ? {good: zdania.every(z => z.good), text: zdania.map(z => z.text).join(' ')} : null
  return {
    draft: {
      ...draft(false, say?.good ?? true),
      ...(auta?.dojazd && {zlacza: [auta.dojazd]}),
      ...(towar?.ktos && towar.draft),
      text: {x: at.x, y: at.y, text: zl(cost), bad: false}
    },
    plan: {
      ...EMPTY,
      ...turns,
      cost,
      land: {cost: land.cost, plots: land.buy.length},
      ...(drugi && {drugiTor: drugi.cena}),
      say
    },
    actions: [
      {t: 'stacja', layer, x: at.x, y: at.y, axis: at.axis, ...(poSzynach(layer) && {side: at.side}), ...(at.type && {type: at.type})}
    ],
    // Można postawić i na pustkowiu, ale przycisk nie udaje, że to dobry pomysł
    ...(say && !say.good && {label: tr('Postaw mimo to · {cena:zl}', {cena: cost})})
  }
}

/** Gdzie stanie przystanek pod wskaźnikiem albo co mu przeszkadza; `want` to kierunek wybrany klawiszem R */
function miejscePod(kind: StopType, layer: Layer, hover: Point, want: Dir | undefined): Ustawienie | Klopot {
  const hint = hinted(layer, hover)
  // Przy torach R wybiera naraz kierunek i stronę: peron jest po prawej ręce patrzącego w tę stronę
  const o = warunki(want ?? hint?.axis, undefined, want === undefined || !poSzynach(layer) ? undefined : turn(want, 2))
  const pole = hint ?? hover
  // Do brzegu przystań przyciąga się sama
  return (layer === 'woda' ? null : najblizej(kind, layer, hover, o)) ?? ustaw(world, kind, layer, pole.x, pole.y, o)
}

/** Szyny, które przyjdą z przystankiem: kawałek toru w szczerym polu i drugi tor przy peronie dwustronnym */
const torPrzystanku = ({stub, drugi}: Ustawienie, bad: boolean): Pick<Draft, 'path' | 'obok'> => {
  const [path, obok] = [stub, drugi?.path].filter(tiles => tiles !== undefined).map(tiles => ({tiles, bad}))
  return {...(path && {path}), ...(obok && {obok})}
}

/**
 * Następny kierunek po naciśnięciu R. Przy torze, który już leży, da się wybrać tylko stronę peronu, więc przeskakuje na drugą,
 * a w szczerym polu obraca się o jedną ósmą.
 */
export function obrocony({layer, axis: want, type}: Extract<BuildTool, {kind: 'stacja'}>, hover: Point | null): Dir {
  if (!poSzynach(layer)) return turn(want ?? 0, 2)
  const kind = STOPS.get(type ?? '') ?? pierwszy(layer)
  const spot = hover && miejscePod(kind, layer, hover, want)
  if (!spot || nieDaSie(spot)) return turn(want ?? 1, 1)
  const teraz = turn(spot.side, -2)
  return spot.stub ? turn(want ?? teraz, 1) : opposite(teraz)
}

export interface Przebudowa {
  kind: StopType
  /** Razem z ziemią, której dziś przystanek nie zajmuje, i z drugim torem */
  cena: number
  ziemia: number
  /** Ile z tego to drugi tor przy peronie dwustronnym */
  tor: number
  /** Dlaczego się nie da i na którym polu */
  klopot: {powod: string; at: Point} | null
  /** Co pokazać na ziemi */
  rzut: Draft
}

/** Wszystko, co trzeba wiedzieć przed przebudową na ten rodzaj */
export function przebudowa(s: StationInfo, kind: StopType): Przebudowa {
  const cena = cenaPrzebudowy(stopTypeOf(s), kind)
  const spot = ustaw(world, kind, s.layer, s.x, s.y, warunki(undefined, s))
  if (nieDaSie(spot)) {
    // Nie wiadomo, jak by stanął, więc widać go tam, gdzie stoi dzisiejszy, i pole, które przeszkadza
    const at = {...jako(kind, s.layer, {...s, waski: !!s.waski})}
    const cells = [...polaPrzystanku(at), spot.at].map(p => ({x: p.x, y: p.y, solid: true}))
    const rzut: Draft = {area: {cells, color: RED}, tiles: {at: [spot.at], color: RED}}
    return {kind, cena, ziemia: 0, tor: 0, klopot: {powod: powiedz(spot.error), at: spot.at}, rzut}
  }
  const at = jako(kind, s.layer, spot)
  const mine = new Set(polaPrzystanku(s).map(p => tileKey(p.x, p.y)))
  const land = quoteLand(
    world,
    ui.me?.id ?? 0,
    [...podPrzystankiem(at), ...gruntPodTor(world, spot.drugi?.path ?? [])].filter(p => !mine.has(tileKey(p.x, p.y)))
  )
  const tor = spot.drugi?.cena ?? 0
  const ziemia = landTrouble(land)
  let klopot: Przebudowa['klopot'] = ziemia === null ? null : {powod: ziemia, at: land.blocked === null ? at : plotCorner(land.blocked)}
  const obca = cudzaUlica(world, ui.me?.id ?? 0, at, mine)
  if (obca) klopot ??= {powod: tr('To droga na cudzej ziemi'), at: obca}
  for (const o of world.stations.values()) {
    const error = o.id !== s.id && Math.abs(o.x - s.x) + Math.abs(o.y - s.y) < 40 ? przeszkadza(world, at, o) : null
    if (error) klopot ??= {powod: powiedz(error), at: o}
  }
  const zle = klopot !== null
  return {kind, cena: cena + tor + land.cost, ziemia: land.cost, tor, klopot, rzut: {...szkic(kind, at, zle), ...torPrzystanku(spot, zle)}}
}
