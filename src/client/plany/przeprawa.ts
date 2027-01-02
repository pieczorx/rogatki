import {BRIDGE_LIST, bridgeCost, type BridgeType, reaches} from '../../shared/catalog/mosty.ts'
import {roadType} from '../../shared/drogi.ts'
import {isDiagonal, type Point, tileKey} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {przekroj} from '../../shared/pasy.ts'
import {doBrzegu, estakadaNaTrasie, type NowyMost, planujZMostami, type Przeskok, zeZmianami} from '../../shared/przeprawa.ts'
import {planujDroge, planujWezel, Z_MOSTU, type Zmiana} from '../../shared/ukladanie.ts'
import {szkicNaMapie, typWezla} from '../../shared/wezly.ts'
import {quoteLand} from '../../shared/ziemia.ts'
import {bezBiletu} from '../bilet.ts'
import {Shape} from '../render/kit.ts'
import {bridgeModel} from '../render/models/mosty/index.ts'
import {modelWezla} from '../render/models/wezly.ts'
import {centreOfBridge, turnOfBridge} from '../render/mosty.ts'
import type {Draft} from '../render/overlay.ts'
import {type BuildPlan, type BuildTool, kladzenie, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, landTrouble, type PlanContext, stoiPrzystanek} from './plan.ts'
import {obrys, pasyPlanu, znikaja} from './wezly.ts'

/** Droga, która trafia na wodę: staje razem z mostem, a za szeroka na most razem z estakadą. Jedno kliknięcie i jedna cena. */

const RED = '#ff4b3e'
const FAR = tr('Za daleko, trzeba podejść bliżej')

// --- Mosty ---

/** Mosty dla aut, które gracz może tu postawić, od najtańszego */
function jakieMosty(gdzie: Przeskok, stanie: (type: BridgeType) => boolean = () => true): BridgeType[] {
  const level = ui.me?.level ?? 1
  return BRIDGE_LIST.filter(
    b => b.carries.includes('auto') && b.level <= level && reaches(b, gdzie.n) && !bezBiletu('most', b.id) && stanie(b)
  ).toSorted((a, b) => bridgeCost(a, gdzie.n) - bridgeCost(b, gdzie.n))
}
const wybrany = (gdzie: Przeskok, stanie: (type: BridgeType) => boolean): BridgeType | null => {
  const jakie = jakieMosty(gdzie, stanie)
  return jakie.find(b => b.id === kladzenie.most) ?? jakie[0] ?? null
}

export interface ZMostem {
  path: Point[]
  plan: ReturnType<typeof planujDroge>
  mosty: NowyMost[]
}

export const cenaMostow = (mosty: readonly NowyMost[]): number => mosty.reduce((sum, m) => sum + bridgeCost(m.type, m.n), 0)

/**
 * Najtańsza z tych tras, po której droga przejdzie razem z nowymi mostami. Trasy są w grupach: dopiero gdy nie da się żadnej
 * z pierwszej, liczy się druga. Null, gdy mostu dla tej wody nie ma.
 */
export function trasaZMostem(grupy: readonly (readonly Point[][])[], kind: number, id: number, me: number): ZMostem | null {
  let odmowa: ZMostem | null = null
  for (const grupa of grupy) {
    const dobre: ZMostem[] = []
    for (const trasa of grupa) {
      const path = doBrzegu(world, trasa)
      const proba = {path, ...planujZMostami(world, path, kind, id, me, wybrany)}
      if (!proba.plan.error) dobre.push(proba)
      // Most już by stanął, a przeszkadza coś innego, więc to o tym trzeba powiedzieć
      else if (proba.mosty.length && proba.plan.error !== Z_MOSTU) odmowa ??= proba
    }
    if (dobre.length)
      return dobre.toSorted((a, b) => a.plan.cost + cenaMostow(a.mosty) - b.plan.cost - cenaMostow(b.mosty))[0]!
  }
  return odmowa
}

/** Bryły mostów w układzie przesuniętym o (ox, oy) */
export function dodajMosty(s: Shape, mosty: readonly NowyMost[], ox: number, oy: number): Shape {
  for (const m of mosty) {
    const {x, y} = centreOfBridge(m)
    s.add(bridgeModel(m.type.id, m.n, isDiagonal(m.dir)).shape, x - ox, 0, y - oy, turnOfBridge(m))
  }
  return s
}

export function oPrzeprawie(mosty: readonly NowyMost[]): BuildPlan['przeprawa'] {
  const [pierwszy] = mosty
  if (!pierwszy) return null
  return {
    cena: cenaMostow(mosty),
    n: pierwszy.n,
    ile: mosty.length,
    typ: pierwszy.type.id,
    typy: jakieMosty(pierwszy).map(b => b.id)
  }
}

// --- Estakada ---

/** Droga za szeroka na most, która trafiła na wodę: od razu z estakadą, a gdy się nie da, z powodem */
export function drogaZEstakada(tool: Extract<BuildTool, {kind: 'droga'}>, path: readonly Point[], {near, fail}: PlanContext): Idea {
  const me = ui.me?.id ?? 0
  const p = przekroj(tool.przekroj ?? 0)!
  const typ = typWezla('estakada')!
  const droga: Draft = {path: {tiles: [...path], bad: true}}
  const more = {length: path.length}
  if (!typ.roads.includes(roadType(tool.road).key))
    return fail(droga, tr('Nad wodą szeroka droga idzie estakadą, a tę stawia się z asfaltu, ekspresówki albo autostrady.'), more)
  if (typ.level > (ui.me?.level ?? 1))
    return fail(droga, tr('Nad wodą taka droga idzie estakadą, od {n}. poziomu. Węższa przejdzie po moście.', {n: typ.level}), more)
  // Serwer odmówiłby dopiero estakadzie, czyli po zapłaceniu za drogę po obu stronach
  if (p.srodek === 'torowisko') return fail(droga, tr('Nad wodą taka droga idzie estakadą, a tramwaj na nią nie wjedzie. Weź drogę bez torowiska.'), more)
  const trasa = estakadaNaTrasie(world, path, p, {kind: tool.road, przekroj: p.id, owner: me})
  if ('error' in trasa) return fail(droga, say(trasa.error), more)
  const {wezel} = trasa
  // Serwer robi to po kolei, więc każda następna rzecz liczy się na świecie z poprzednimi
  const ziemia: Zmiana[] = []
  const drogi = trasa.drogi.map(q => {
    const plan = planujDroge(zeZmianami(world, ziemia), q, tool.road, p.id, me)
    if (!plan.error) ziemia.push(...plan.zmiany)
    return {path: q, plan}
  })
  const sama = planujWezel(world, wezel, me)
  const gora = planujWezel(zeZmianami(world, ziemia), wezel, me)
  // Kawałek, który już taki leży, nie jest przeszkodą
  const nowe = drogi.filter(d => d.plan.error === null)
  const zla = drogi.find(d => d.plan.error !== null && d.plan.zle.length > 0)
  const s = szkicNaMapie(wezel)
  const [cx, cy] = [wezel.x + s.w / 2, wezel.y + s.h / 2]
  const zmiany = [...new Map([...ziemia, ...gora.zmiany].map(z => [tileKey(z.x, z.y), z])).values()]
  const pola = [...nowe.flatMap(d => d.plan.pola), ...gora.pola]
  const [ox, oy] = [path[0]!.x, path[0]!.y]
  const ghost: NonNullable<Draft['ghost']> = {
    key: `przeprawa ${p.id} ${tool.road} ${ox} ${oy} ${wezel.x} ${wezel.y} ${wezel.turn} ${wezel.n} ${world.mapa.wersja}`,
    shape: () => {
      const out = new Shape()
      for (const d of nowe) out.add(pasyPlanu(d.plan.zmiany, ox, oy), 0, 0, 0)
      return out.add(modelWezla(typ, wezel.turn, wezel.n, wezel.przekroj), cx - ox, 0, cy - oy)
    },
    x: ox,
    y: oy,
    z: 0,
    turn: 0,
    bad: false,
    still: true,
    ring: 0
  }
  const bad = (error: string, zle: readonly Point[] = []): Idea =>
    fail({ghost: {...ghost, bad: true}, area: obrys(pola, true), tiles: {at: zle, color: RED}}, error, more)
  if (sama.error) return bad(say(sama.error), sama.zle)
  if (zla) return bad(say(zla.plan.error!), zla.plan.zle)
  if (gora.error) return bad(tr('Zakręt jest za blisko wody. Zostaw między nimi dłuższą prostą.'), gora.zle)
  if (![path[0]!, path.at(-1)!, {x: Math.floor(cx), y: Math.floor(cy)}].every(q => near(q))) return bad(FAR)
  const stoi = stoiPrzystanek(zmiany)
  if (stoi) return bad(say(stoi.error), [stoi.at])
  const land = quoteLand(world, me, pola)
  const obca = landTrouble(land)
  if (obca) return bad(obca)
  const cost = gora.cost + land.cost + nowe.reduce((sum, d) => sum + d.plan.cost, 0)
  const gone = znikaja(zmiany, pola)
  return {
    draft: {
      ghost,
      area: obrys(pola),
      ...(gone.at.length ? {tiles: {at: gone.at, color: RED}} : {}),
      text: {x: path.at(-1)!.x, y: path.at(-1)!.y, text: `${tr('Z estakadą')} · ${zl(cost)}`, bad: false}
    },
    plan: {
      ...EMPTY,
      cost,
      length: nowe.reduce((sum, d) => sum + d.path.length, 0) + wezel.n,
      crossings: nowe.reduce((sum, d) => sum + d.plan.przejazdy.length, 0),
      land: {cost: land.cost, plots: land.buy.length},
      started: true,
      znika: gone.ile,
      say: {text: tr('Nad wodą stanie estakada na {n} {n|pole|pola|pól}, razem z drogą.', {n: wezel.n}), good: true}
    },
    actions: [
      ...nowe.map(d => ({t: 'droga' as const, path: d.path.map((q): [number, number] => [q.x, q.y]), kind: tool.road, przekroj: p.id})),
      {t: 'wezel', type: wezel.type, x: wezel.x, y: wezel.y, turn: wezel.turn, kind: wezel.kind, n: wezel.n, przekroj: wezel.przekroj}
    ],
    label: `${tr('Postaw estakadę')} · ${zl(cost)}`,
    next: path.at(-1)!
  }
}
