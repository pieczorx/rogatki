import {alongBridge, type BridgeType, bridgeType, DECK, deckAt, type Placed} from './catalog/mosty.ts'
import {clamp, DIRS, DX, DY, type Point, stepLength} from './geo.ts'

/** Most zwodzony: przęsło podnosi się przed statkiem, a rogatki na obu brzegach pilnują, żeby nikt na nim nie został. */
export interface Lift {
  /** `dzwoni`: rogatki już opadają, ale przęsło czeka, aż wszyscy zejdą */
  to: 'dzwoni' | 'gora' | 'dol'
  /** Od kiedy, w zegarze serwera: z tego każdy liczy to samo położenie przęsła */
  at: number
}

/** Pół przejścia dla statków w polach i to, jak głęboko sięga przęsło, licząc od wierzchu pomostu */
const LEAVES: Readonly<Record<string, {half: (n: number) => number; thick: number}>> = {
  zwodzony: {half: n => Math.min(n / 2, 1), thick: 0.045},
  // Wieże stoją w ćwiartkach mostu, a ich filary są szersze niż one same
  taler: {half: n => n / 4 - 0.31, thick: 0.09}
}

export const opens = (type: string): boolean => Object.hasOwn(LEAVES, type)

/** Przejście dla statków: pół jego szerokości i spód opuszczonego przęsła w najniższym miejscu */
export function leafOf(type: BridgeType, n: number): {half: number; low: number} {
  const {half, thick} = LEAVES[type.id]!
  return {half: half(n), low: deckAt(type, n, (n - 1) / 2 - half(n), DECK, DECK) - thick}
}

/** Czy punkt leży pod przęsłem albo na nim, a nie przy filarze */
export const underLeaf = (b: Placed, px: number, py: number): boolean =>
  opens(b.type) && Math.abs(alongBridge(b, px, py).at - (b.n - 1) / 2) * stepLength(b.dir) < leafOf(bridgeType(b.type), b.n).half

/** Tyle podnosi się przęsło */
export const LIFT_MS = 2600
/** Tyle dzwoni, zanim ruszy: na długi most trzeba więcej czasu, żeby zejść */
export const ringMs = (n: number): number => 2500 + n * 300
/** Tyle opada rogatka. Kto w tym czasie wbiegnie, ten jeszcze zdąży. */
const CLOSING = 600
/** O tyle serwer spóźnia się z zamknięciem, bo wieść o rogatce dopiero leci do przeglądarki */
export const LAG = 400

/** 0 = przęsło leży, 1 = stoi i statek może płynąć */
export function raised(b: Placed, time: number): number {
  if (!b.lift || b.lift.to === 'dzwoni') return 0
  const k = clamp((time - b.lift.at) / LIFT_MS, 0, 1)
  return b.lift.to === 'gora' ? k : 1 - k
}

// --- Rogatki ---

interface Bridges {
  bridgeInfo(x: number, y: number): Placed | undefined
}

/** Rogatki stoją tyle za końcem mostu, już na brzegu */
export const GATE = 0.24

/** Jak daleko za rogatkę sięga punkt; ujemne = przed nią albo obok mostu. `pad` to miejsce na zderzak. */
export function pastGate(b: Placed, px: number, py: number, pad = 0): number {
  const {at, side} = alongBridge(b, px, py)
  if (Math.abs(side) > 0.5) return -1
  return Math.min(at + 0.5, b.n - 0.5 - at) * stepLength(b.dir) + GATE + pad
}

/** Zamknięty most pod punktem albo tuż obok niego */
function shutNear(view: Bridges, px: number, py: number, time: number): Placed | undefined {
  const [x, y] = [Math.floor(px), Math.floor(py)]
  const shut = (b: Placed | undefined): boolean => !!b?.lift && (b.lift.to !== 'dzwoni' || time - b.lift.at > CLOSING)
  const here = view.bridgeInfo(x, y)
  if (here) return shut(here) ? here : undefined
  for (const d of DIRS) {
    const b = view.bridgeInfo(x + DX[d], y + DY[d])
    if (shut(b)) return b
  }
  return undefined
}

/** Czy krok prowadzi za opuszczoną rogatkę. Kto już jest na moście, ten może z niego zejść. */
export function barred(view: Bridges, from: Point, to: Point, time: number, pad = 0): boolean {
  const b = shutNear(view, to.x, to.y, time)
  if (!b || pastGate(b, from.x, from.y) > 0) return false
  return pastGate(b, to.x, to.y, pad) > Math.max(0, pastGate(b, from.x, from.y, pad))
}

// --- Kto nie zszedł, ten wisi ---

/** Uchwyt na krawędzi przęsła, która idzie w górę: numer mostu i numer miejsca */
export interface Wisi {
  most: number
  m: number
}

/** Rozstaw osób w jednym rzędzie */
const OBOK = [-0.085, 0.085, -0.255, 0.255] as const
/** Tyle krawędzi zostaje przed palcami i tyle zajmuje człowiek z wyciągniętymi rękami; następny trzyma go za kostki */
const KRAWEDZ = 0.04
export const RZAD = 0.43
const RZEDOW = 3

export interface Uchwyt {
  /** Które przęsło: w stronę początku mostu czy jego końca */
  strona: 1 | -1
  rzad: number
  bok: number
}
export const uchwytOf = (m: number): Uchwyt => ({
  strona: m % 8 < 4 ? -1 : 1,
  rzad: Math.floor(m / 8),
  bok: OBOK[m % 4]!
})
const rzedow = (b: Placed): number =>
  Math.max(1, Math.min(RZEDOW, Math.floor((leafOf(bridgeType(b.type), b.n).half - KRAWEDZ + 0.05) / RZAD)))

/** Ile osób naraz uniesie ten most */
export const uniesie = (b: Placed): number => rzedow(b) * 8

/** Pola od środka mostu wzdłuż niego i w bok */
const odSrodka = (b: Placed, px: number, py: number): {wzdluz: number; bok: number} => {
  const {at, side} = alongBridge(b, px, py)
  return {wzdluz: (at - (b.n - 1) / 2) * stepLength(b.dir), bok: side}
}

/** Czy ten, kto tu stoi, pojedzie w górę. Przy samych zawiasach wystarczy krok, żeby zostać na brzegu. */
export const pojedzie = (b: Placed, px: number, py: number): boolean => {
  const {wzdluz, bok} = odSrodka(b, px, py)
  return Math.abs(bok) <= 0.5 && Math.abs(wzdluz) < leafOf(bridgeType(b.type), b.n).half + 0.1
}

/** Najbliższe wolne miejsce na krawędzi; null, gdy most już więcej nie uniesie */
export function chwyt(b: Placed, px: number, py: number, zajete: {has(m: number): boolean}): number | null {
  const {wzdluz, bok} = odSrodka(b, px, py)
  let best: number | null = null
  let koszt = Infinity
  for (let m = 0; m < uniesie(b); m++) {
    const u = uchwytOf(m)
    // Kostek można się złapać dopiero wtedy, gdy ktoś już wisi
    if (zajete.has(m) || (u.rzad > 0 && !zajete.has(m - 8))) continue
    const k = Math.abs(u.bok - bok) + u.rzad * 2 + (u.strona * wzdluz < 0 ? 1 : 0)
    if (k < koszt) [best, koszt] = [m, k]
  }
  return best
}

/** Gdzie ten, kto się trzyma, ma stopy na leżącym przęśle: tam kładzie się na początku i tam wstaje na końcu */
export function stopyNaKlapie(b: Placed, m: number): Point {
  const {strona, rzad, bok} = uchwytOf(m)
  const wzdluz = strona * (KRAWEDZ + RZAD * (rzad + 1))
  const long = stepLength(b.dir)
  const [ux, uy] = [DX[b.dir] / long, DY[b.dir] / long]
  return {
    x: b.x + 0.5 + (DX[b.dir] * (b.n - 1)) / 2 + ux * wzdluz - uy * bok,
    y: b.y + 0.5 + (DY[b.dir] * (b.n - 1)) / 2 + uy * wzdluz + ux * bok
  }
}

/** Ile sekund zostało do ruszenia przęsła; null, gdy nie dzwoni */
export const zostalo = (b: Placed, time: number): number | null =>
  b.lift?.to === 'dzwoni' ? Math.max(0, (b.lift.at + ringMs(b.n) - time) / 1000) : null

/** Czy pod stopami nie ma teraz pomostu, bo przęsło jest w ruchu albo w górze */
export function aloft(view: Bridges, px: number, py: number): boolean {
  const lift = view.bridgeInfo(Math.floor(px), Math.floor(py))?.lift
  return lift !== undefined && lift.to !== 'dzwoni'
}
