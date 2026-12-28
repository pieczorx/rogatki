import type {Garment} from '../../../shared/catalog/ubrania.ts'
import type {HumanLook} from '../../../shared/ludzie.ts'
import {shade} from '../kit.ts'
import {type Rig, waistSkin} from './anatomy.ts'
import {B} from './bones.ts'
import {bend, type P2, type P3, type Ring, ringAt, type Skin} from './clay.ts'
import type {HatMove} from './hats.ts'
import {on, shell} from './outfits.ts'

export {on, shell}

/**
 * Kawałki, które ubranie może schować. Ciało i niższe warstwy nie rysują tego, co i tak zakryte,
 * więc nic nie przebija przez kurtkę przy bieganiu i nie marnują się trójkąty.
 */
export type Piece =
  // ciało
  | 'szyja'
  | 'tors'
  | 'biodra'
  | 'ramie'
  | 'przedramie'
  | 'dlon'
  | 'udo'
  | 'lydka'
  | 'stopa'
  // głowa: oczy za ciemnym szkłem, włosy powyżej czapki, wszystkie włosy, uszy
  | 'oczy'
  | 'wlosy-gora'
  | 'wlosy'
  | 'uszy'
  // ubrania pod spodem: rękaw do łokcia i niżej, nogawka do kolana i niżej, pasek z klamrą, dół koszuli spod kurtki
  | 'rekaw'
  | 'rekaw-dol'
  | 'nogawka'
  | 'nogawka-dol'
  | 'pas'
  | 'dol'

/** Grubość w danym miejscu: wysokość i promień, od góry */
export interface Girth {
  y: number
  r: number
}

/**
 * Miary człowieka. Dla każdej warstwy `torso`, `arms` i `legs` są już pogrubione o to, co leży pod nią,
 * więc krój zawsze szyje „na wierzchu” i nie musi wiedzieć, co jest pod spodem.
 */
export interface HumanRig extends Rig {
  look: HumanLook
  /** Skóra i jej cień, włosy i ich cień */
  tone: {skin: string; dark: string; hair: string; shadow: string}
  /** Lewa ręka zwisa z `shoulder` prosto w dół, a lewa noga z `leg.at` */
  arms: readonly Girth[]
  legs: readonly Girth[]
  elbow: number
  wrist: number
  knee: number
  ankle: number
  /** Podstawa i czubek szyi oraz jej promień */
  neck: {low: number; high: number; r: number}
  /** Lewa dłoń: środek nadgarstka i rozmiar, 1 = zwykła */
  hand: {at: P3; size: number}
  /** Lewa stopa: punkt na ziemi pod kostką i pół szerokości, wysokość, pół długości. Środek stopy leży o 0.42 długości przed kostką. */
  foot: {at: P3; size: P3}
  /** Broda (dół głowy) i czubek czaszki */
  chin: number
  scalp: number
  /** Coś z wyższej warstwy zasłania ten kawałek, więc nie trzeba go rysować */
  hides: (piece: Piece) => boolean
}

export interface Cut {
  /** Co chowa się pod tym ubraniem */
  covers: readonly Piece[] | ((g: Garment) => readonly Piece[])
  /** O ile pogrubia tors, ręce i nogi dla następnej warstwy */
  adds?: {tors?: number; rece?: number; nogi?: number}
  /** Rysuje lewą stronę przez `c.pair`, a wszystko w jednostkach postaci: 100 to jedno pole */
  make: (rig: HumanRig, g: Garment) => void
  /** Ruchoma część czapki na kości SPIN */
  move?: HatMove | ((g: Garment) => HatMove | null)
  /** Coś wisi na kościach CAPE1 i CAPE2, więc łopocze */
  flaps?: boolean | ((g: Garment) => boolean)
}

/** Kolor ubrania: 0 główny, 1 drugi, 2 ozdobny. Gdy marka go nie podała, wychodzi z głównego. */
export const dye = (g: Garment, i: 0 | 1 | 2 = 0): string => {
  const main = g.colors[0] ?? '#c9c2b4'
  return g.colors[i] ?? (i === 1 ? shade(main, 0.78) : shade(main, 1.25))
}

export function radiusAt(list: readonly Girth[], y: number): number {
  const last = list.at(-1)!
  if (y >= list[0]!.y) return list[0]!.r
  if (y <= last.y) return last.r
  const i = list.findIndex(g => g.y <= y)
  const [a, b] = [list[i - 1]!, list[i]!]
  return a.r + ((b.r - a.r) * (a.y - y)) / (a.y - b.y)
}

export const armSkin = (rig: HumanRig): Skin => bend(B.ARM_L, B.HAND_L, 1, rig.elbow + 1, rig.elbow - 1)

type Along<T> = T | ((k: number, a: number) => T)
const along = <T extends number | string>(v: Along<T>, k: number, a: number): T => (typeof v === 'function' ? v(k, a) : v)

export interface WrapPlan {
  /** Dolny i górny brzeg; mogą zależeć od kąta (0 = przód, π/2 = lewy bok) */
  low: number | ((a: number) => number)
  high: number | ((a: number) => number)
  /** Wycinek zamiast pełnego koła, np. rozpięta kurtka: od 0.5 do 2π - 0.5 */
  from?: number
  to?: number
  /** Ile poza ciałem; pierwszy argument biegnie od 0 na dole do 1 na górze */
  grow: Along<number>
  /** Kolor płata: `k` numer rzędu od dołu, `i` numer kolumny */
  color: string | ((k: number, i: number) => string)
  edge?: string
  cols?: number
  rows?: number
  thick?: number
  /** Domyślnie zgina się w pasie razem z tułowiem */
  skin?: Skin
}

/** Tkanina dookoła tułowia z dowolnym brzegiem: dekolt, jedno ramię, rozpięte poły, postrzępiony dół */
export function wrap(rig: HumanRig, o: WrapPlan): ReturnType<typeof shell> {
  const {c} = rig
  const cut = o.from !== undefined || o.to !== undefined
  const [from, to] = [o.from ?? 0, o.to ?? Math.PI * 2]
  const cols = o.cols ?? 10
  const rows = o.rows ?? 4
  const thick = o.thick ?? 0.7
  const angle = (i: number): number => from + ((to - from) * (cut ? i : i + 0.5)) / cols
  const edge = (v: WrapPlan['low'], a: number): number =>
    typeof v === 'number' ? v : v(((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))
  const spot = (i: number, k: number, out: number): P3 => {
    const a = angle(i)
    const [y0, y1] = [edge(o.low, a), edge(o.high, a)]
    return on(rig, y0 + ((y1 - y0) * k) / rows, a, along(o.grow, k / rows, a) + out)
  }
  const paint = (k: number, i: number): string => (typeof o.color === 'string' ? o.color : o.color(k, i))
  return c.part(() => {
    c.bone(o.skin ?? waistSkin(c))
    for (let i = 0; i < cols; i++) {
      const j = cut ? i + 1 : (i + 1) % cols
      for (let k = 0; k < rows; k++) c.quad(spot(i, k, 0), spot(j, k, 0), spot(j, k + 1, 0), spot(i, k + 1, 0), paint(k, i))
      if (!thick) continue
      c.quad(spot(i, rows, 0), spot(j, rows, 0), spot(j, rows, -thick), spot(i, rows, -thick), o.edge ?? paint(rows - 1, i))
      c.quad(spot(i, 0, -thick), spot(j, 0, -thick), spot(j, 0, 0), spot(i, 0, 0), o.edge ?? paint(0, i))
    }
    if (!cut || !thick) return
    for (let k = 0; k < rows; k++) {
      c.quad(spot(cols, k, 0), spot(cols, k, -thick), spot(cols, k + 1, -thick), spot(cols, k + 1, 0), o.edge ?? paint(k, cols - 1))
      c.quad(spot(0, k, -thick), spot(0, k, 0), spot(0, k + 1, 0), spot(0, k + 1, -thick), o.edge ?? paint(k, 0))
    }
  })
}

/** Przód spódnicy idzie za nogami: lewa połowa za lewą, prawa za prawą, a środek pomiędzy. Tył ma własną kość. */
export function skirtSkin(rig: HumanRig): Skin {
  const [out, hip, middle] = rig.leg.at
  const mid = out * 0.75
  return p => {
    const side = p[0] >= 0 ? B.LEG_L : B.LEG_R
    const back = middle - p[2]
    const down = Math.min(1, Math.max(0, (hip + 1.6 - p[1]) / 3.4))
    if (down < 1) return [B.ROOT, back > 0 ? B.HEM : side, down * 0.9]
    if (back > 0) return [side, B.HEM, Math.min(1, (back * 1.6) / (Math.abs(p[0]) + back))]
    const t = Math.min(1, Math.max(0, (p[0] + mid) / (mid * 2)))
    return [B.LEG_R, B.LEG_L, t]
  }
}

export interface SkirtPlan {
  top: number
  hem: number | ((a: number) => number)
  grow?: number
  /** O ile szerszy jest dół od góry */
  flare?: number
  color: string | ((k: number, i: number) => string)
  inside?: string
  edge?: string
  cols?: number
  rows?: number
  /** Zakładki: co druga krawędź wystaje o tyle */
  pleat?: number
  /** Wycinek, np. poły płaszcza rozpiętego z przodu */
  from?: number
  to?: number
}

/** Wszystko, co wisi z bioder i okrywa obie nogi naraz: spódnica, poły płaszcza, skóra mamuta */
export function skirt(rig: HumanRig, o: SkirtPlan): ReturnType<typeof shell> {
  const {c} = rig
  const {top, grow = 0.7, flare = 0} = o
  const cut = o.from !== undefined || o.to !== undefined
  const [from, to] = [o.from ?? 0, o.to ?? Math.PI * 2]
  const cols = o.cols ?? 12
  const rows = o.rows ?? 3
  const hip = rig.leg.at[1] - 1.5
  const angle = (i: number): number => from + ((to - from) * (cut ? i : i + 0.5)) / cols
  const hem = (a: number): number => (typeof o.hem === 'number' ? o.hem : o.hem(a))
  const spot = (i: number, k: number, out: number): P3 => {
    const a = angle(i)
    const y = top + ((hem(a) - top) * k) / rows
    const t = k / rows
    const body = ringAt(rig.torso, Math.max(y, rig.torso[0]!.y))
    const r = radiusAt(rig.legs, y)
    const m = Math.min(1, Math.max(0, (top - y) / Math.max(1, top - hip)))
    // Brzuch bywa szerszy od obu nóg, a wtedy to on wypycha materiał
    const mix = (u: number, v: number): number => Math.max(u, u + (v - u) * m)
    const g = grow + flare * t + (o.pleat ? (i % 2 ? o.pleat : 0) * t : 0) + out
    // Dwie nogi obok siebie to owal, a nie koło
    const pow = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / ((body.pow ?? 2.3) * (1 - m) + 2.7 * m))
    const s = pow(Math.cos(a))
    const z = body.z ?? 0
    return [
      pow(Math.sin(a)) * (mix(body.x, Math.max(body.x * 0.9, rig.leg.at[0] + r)) + g),
      y,
      z * (1 - m) + rig.leg.at[2] * m + s * (mix(s > 0 ? body.f : body.b, r + 0.6) + g)
    ]
  }
  const paint = (k: number, i: number): string => (typeof o.color === 'string' ? o.color : o.color(k, i))
  const inside = o.inside ?? shade(paint(rows - 1, 0), 0.62)
  return c.part(() => {
    c.bone(skirtSkin(rig))
    for (let i = 0; i < cols; i++) {
      const j = cut ? i + 1 : (i + 1) % cols
      for (let k = 0; k < rows; k++) {
        c.quad(spot(i, k + 1, 0), spot(j, k + 1, 0), spot(j, k, 0), spot(i, k, 0), paint(k, i))
        if (k) c.quad(spot(j, k + 1, -0.6), spot(i, k + 1, -0.6), spot(i, k, -0.6), spot(j, k, -0.6), inside)
      }
      c.quad(spot(i, rows, -0.6), spot(j, rows, -0.6), spot(j, rows, 0), spot(i, rows, 0), o.edge ?? paint(rows - 1, i))
    }
    if (!cut) return
    for (let k = 0; k < rows; k++) {
      c.quad(spot(cols, k + 1, 0), spot(cols, k + 1, -0.6), spot(cols, k, -0.6), spot(cols, k, 0), o.edge ?? paint(k, cols - 1))
      c.quad(spot(0, k + 1, -0.6), spot(0, k + 1, 0), spot(0, k, 0), spot(0, k, -0.6), o.edge ?? paint(k, 0))
    }
  })
}

export interface SleevePlan {
  color: string
  /** Wysokość, na której rękaw się kończy; domyślnie nadgarstek */
  to?: number
  grow?: number
  /** O ile szerszy jest koniec rękawa */
  flare?: number
  /** Bufka albo puch: o ile grubszy jest środek */
  puff?: number
  cuff?: string
  stripe?: string
}

/** Oba rękawy. Pod kurtką znikają same. */
export function sleeves(rig: HumanRig, o: SleevePlan): void {
  if (rig.hides('rekaw')) return
  const {c, shoulder} = rig
  const [x, y, z] = shoulder
  const {grow = 0.55, flare = 0, puff = 0} = o
  const end = Math.max(o.to ?? rig.wrist + 0.2, rig.hides('rekaw-dol') ? rig.elbow : -Infinity)
  const long = y - end
  const heights = [y - 0.6, y - long * 0.45, rig.elbow, end + Math.min(1.2, long * 0.2), end].filter(
    (h, i, all) => i === 0 || (h < all[i - 1]! - 0.3 && h >= end)
  )
  const at = (h: number): {p: P3; r: number} => {
    const t = (y - h) / long
    return {p: [x, h, z], r: radiusAt(rig.arms, h) + grow + flare * t ** 2 + puff * Math.sin(Math.min(1, t) * Math.PI)}
  }
  const r0 = radiusAt(rig.arms, y) + grow
  const points = [{p: [x - 0.9, y + r0 * 0.72, z] as P3, r: r0 * 0.6}, ...heights.map(at)]
  c.pair(() => {
    c.bone(armSkin(rig)).limb(points, [...points.slice(2).map(() => o.color), o.cuff ?? o.color], {sides: 6, up: [0, 0, 1]})
    if (o.stripe)
      for (const dz of [-0.75, 0.75])
        c.limb(
          [y - 0.4, (y + end) / 2, end + 1].map(h => ({
            p: [x + at(Math.min(h, y - 0.6)).r * 0.9, h, z + dz] as P3,
            r: [0.32, 0.3] as const
          })),
          o.stripe,
          {sides: 4}
        )
  })
}

export interface TrouserPlan {
  color: string
  /** Wysokość pasa i dołu nogawek; domyślnie talia i kostka */
  top?: number
  to?: number
  grow?: number
  /** O ile szerszy jest dół nogawki */
  flare?: number
  /** O ile luźniejsze są uda i kolana */
  loose?: number
  cuff?: string
  stripe?: string
  belt?: string
}

/** Dokąd sięga nogawka: w kozakach chowa się od kolana, a nad trampkami za kostkę kończy się tuż nad cholewką */
export const legEnd = (rig: HumanRig): number =>
  !rig.hides('nogawka-dol') ? rig.ankle + 0.2 : rig.hides('lydka') ? rig.knee : rig.ankle + 1.9

/** Majtki, szorty i spodnie: biodra jednym kawałkiem i dwie nogawki, które chowają się w kozakach */
export function trousers(rig: HumanRig, o: TrouserPlan): ReturnType<typeof shell> {
  const {c, torso} = rig
  const {grow = 0.55, flare = 0, loose = 0} = o
  const top = o.top ?? rig.wear.waist + 0.6
  const [x, y, z] = rig.leg.at
  const end = o.to ?? rig.ankle + 0.2
  const rings: Ring[] = [...torso.filter(r => r.y < top - 0.5), ringAt(torso, top)].map(r => ({
    ...r,
    x: r.x + grow,
    f: r.f + grow,
    b: r.b + grow
  }))
  const made = c.part(() => {
    // W kroku musi być zamknięte, bo w biegu widać tam wszystko
    c.bone(waistSkin(c)).stack(rings, 10, o.color, {base: rings[0]!.y - 0.8})
    if (o.belt && !rig.hides('pas')) shell(rig, top - 1.7, top + 0.1, grow + 0.25, o.belt, {steps: 1})
    if (rig.hides('nogawka')) return
    const low = Math.max(end, rig.hides('nogawka-dol') ? legEnd(rig) : -Infinity)
    const long = y - low
    const heights = [y - 1.6, rig.knee + 1.2, (rig.knee + rig.ankle) / 2, low + Math.min(1.3, long * 0.25), low].filter(
      (h, i, all) => i === 0 || (h < all[i - 1]! - 0.3 && h >= low)
    )
    const at = (h: number): {p: P3; r: number} => {
      const t = Math.min(1, Math.max(0, (y - h) / long))
      return {p: [x, h, z], r: radiusAt(rig.legs, h) + grow + loose * Math.sin(t * Math.PI * 0.8) + flare * t ** 2}
    }
    c.pair(() => {
      const points = [{p: [x - 0.3, y + 0.9, z] as P3, r: at(y).r * 0.86}, ...heights.map(at)]
      c.bone(B.LEG_L).limb(points, [...points.slice(2).map(() => o.color), o.cuff ?? o.color], {sides: 7, up: [0, 0, 1]})
      if (o.stripe)
        for (const dz of [-0.8, 0.8])
          c.limb(
            [y - 1, (y + low) / 2, low + 0.8].map(h => ({p: [x + at(h).r * 0.94, h, z + dz] as P3, r: [0.34, 0.3] as const})),
            o.stripe,
            {sides: 4}
          )
    })
  })
  return made
}

/** Kołnierz: pierścień pod szyją */
export const collar = (rig: HumanRig, color: string, h = 1.8, grow = 0.5, flare = 0.7): ReturnType<typeof shell> =>
  shell(rig, rig.wear.high - h, rig.wear.high + 0.5, t => grow + (1 - t) * flare, color, {steps: 1})

/** Miejsce na nadruk z przodu: środek i połowy boków prostokąta na piersi */
export interface Chest {
  x: number
  y: number
  w: number
  h: number
}
export const chestOf = (rig: HumanRig): Chest => {
  const {waist, high} = rig.wear
  const y = waist + (high - waist) * 0.46
  return {x: 0, y, w: ringAt(rig.torso, y).x * 0.62, h: (high - waist) * 0.3}
}

/** Łata na piersi w układzie `Chest`: punkty od -1 do 1 */
export const patch = (rig: HumanRig, cloth: ReturnType<typeof shell>, outline: readonly P2[], color: string, at = chestOf(rig)): void =>
  rig.c.stain(
    cloth,
    outline.map(([x, y]): P2 => [at.x + x * at.w, at.y + y * at.h]),
    color
  )
