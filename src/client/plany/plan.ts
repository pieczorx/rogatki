import type {Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import type {Action} from '../../shared/protocol.ts'
import type {Draft} from '../render/overlay.ts'
import {przystanekNaDrodze} from '../../shared/przystanki.ts'
import type {Urwany, Zmiana} from '../../shared/ukladanie.ts'
import {type LandQuote, plotLimit, tooManyBuilt} from '../../shared/ziemia.ts'
import {type BuildPlan, type BuildTool, phone, ui} from '../state.ts'
import {world} from '../world.ts'

/** Wynik namysłu nad tym, co stanie się po kliknięciu */
export interface Idea {
  draft: Draft
  plan: BuildPlan
  /** Null, gdy nie ma czego zrobić: brakuje końca trasy albo coś przeszkadza */
  actions: Action[] | null
  /** Zamiast wysyłać czynność, otwiera panel */
  open?: () => void
  /** Podpis głównego przycisku, gdy samo „Buduj” wprowadza w błąd */
  label?: string
  /** Ceny materiałów w tym miejscu jeszcze nie ma: kliknięcie najpierw o nią pyta */
  dopytaj?: () => Promise<void>
  /** Gdzie stanie się początek następnego odcinka */
  next?: Point
}

export const EMPTY: BuildPlan = {cost: null, length: 0, bridges: 0, tunnels: 0, crossings: 0, error: null, started: false}

export interface PlanContext {
  /** Początek przeciąganej trasy albo null */
  start: Point | null
  /** Pole pod wskaźnikiem i dokładne miejsce */
  hover: Point
  exact: {x: number; y: number}
  /** Czy gracz jest dość blisko, żeby tu budować */
  near(p: Point, range?: number): boolean
  fail(draft: Draft, error: string, more?: Partial<BuildPlan>): Idea
}

/** Podgląd jednego narzędzia. Dopisany w plany/index.ts zastępuje ten z build.ts. */
export type Planner<K extends BuildTool['kind']> = (tool: Extract<BuildTool, {kind: K}>, c: PlanContext) => Idea
export type Planners = {[K in BuildTool['kind']]?: Planner<K>}

export function notForSale(plot: number): string {
  const p = world.parcel(plot)
  const kto = p?.ownerName ?? tr('ktoś')
  return phone.state?.friends.some(f => f.id === p?.owner)
    ? tr('{kto} nie sprzedaje, ale może pozwolić ci tu budować. W telefonie, w znajomych.', {kto})
    : tr('Nie na sprzedaż. Właściciel: {kto}', {kto})
}

/** Przystanek autobusowy, który nie przeżyłby takich zmian na drodze */
export const stoiPrzystanek = (zmiany: readonly Zmiana[]): ReturnType<typeof przystanekNaDrodze> =>
  przystanekNaDrodze(world, p => world.stationOn(p.x, p.y), zmiany)

/** Koniec wiaduktu, który stoi tuż przy drodze, a się z nią nie połączy: które pole pokazać i co o nim powiedzieć */
export function urwanyKoniec([pierwszy, ...reszta]: readonly Urwany[]): {uwagi: Point[]; say: NonNullable<BuildPlan['say']>} | null {
  if (!pierwszy) return null
  return {
    uwagi: [pierwszy, ...reszta].map(u => u.at),
    say: {text: tr('Ten koniec wiaduktu nie połączy się z drogą. {powod}', {powod: say(pierwszy.text)}), good: false}
  }
}

/** Powód odmowy, gdy działek byłoby więcej, niż wolno mieć na tym poziomie */
export function noRoom(more: number): string | null {
  const {plots = 0, level = 1} = ui.me ?? {}
  if (more <= 0 || plots + more <= plotLimit(level)) return null
  return tr('Masz {ile} z {limit} działek. Kolejne z wyższym poziomem.', {ile: plots, limit: plotLimit(level)})
}

/** Dlaczego ziemi pod tor, drogę albo przystanek nie da się dokupić; null, gdy się da */
export function landTrouble(land: LandQuote): string | null {
  if (land.blocked !== null) return notForSale(land.blocked)
  const why = tooManyBuilt(world, land, ui.me?.level ?? 1, () => ui.me?.plots ?? 0)
  return why && say(why)
}

/** Łamana po polach z jednym zakrętem */
export function corner(from: Point, to: Point, xFirst: boolean): Point[] {
  const out = [from]
  let {x, y} = from
  const goX = (): void => {
    while (x !== to.x) out.push({x: (x += Math.sign(to.x - x)), y})
  }
  const goY = (): void => {
    while (y !== to.y) out.push({x, y: (y += Math.sign(to.y - y))})
  }
  if (xFirst) {
    goX()
    goY()
  } else {
    goY()
    goX()
  }
  return out
}
