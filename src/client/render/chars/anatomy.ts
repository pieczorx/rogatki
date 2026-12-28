import {B, BONES, MIRROR} from './bones.ts'
import {add3, bend, Clay, type P2, type P3, type Ring, ringAt, type Skin} from './clay.ts'

export interface Fur {
  /** Główne futro */
  main: string
  /** Łaty, uszy, łapy */
  dark: string
  /** Brzuch i pysk */
  light: string
  /** Nos, dziób, skóra: to, co nie jest futrem */
  skin: string
}

/** Co ubranie robi z łapami i nogami; zwierzę rysuje je samo, bo tylko ono zna swoje proporcje */
export interface Dress {
  sleeve?: {color: string; cuff?: string; stripe?: string} | undefined
  trousers?: {color: string; cuff?: string; stripe?: string} | undefined
  gloves?: string | undefined
  shoes?: {color: string; sole: string} | undefined
  /** 0 = głowa goła, 1 = czapka siedzi między uszami, 2 = szeroka czapka rozkłada uszy na boki, 3 = uszy schowane pod czapką */
  ears: 0 | 1 | 2 | 3
}

/** Charakter ruchu gatunku */
export interface Gait {
  /** Kołysanie na boki: chomik i bóbr toczą się jak kaczki */
  waddle: number
  /** Wysokość podskoku; żaba skacze zamiast chodzić */
  hop: number
  /** Wymach nóg */
  swing: number
  /** Kiwanie głową w przód; bocian robi to jak gołąb */
  nod: number
  /** Pochylenie w biegu */
  lean: number
  /** Sprężystość ogona */
  tail: number
  /** Ile kroków na sekundę względem zwykłego */
  pace: number
}

/** Miary gotowego zwierzęcia, na które przymierza się czapki, okulary i ubrania */
export interface Rig {
  c: Clay
  pivot: P3[]
  /** Pierścienie tułowia od dołu */
  torso: readonly Ring[]
  /** Od której do której wysokości sięga ubranie */
  wear: {low: number; waist: number; high: number}
  shoulder: P3
  /** Długość ręki od barku do dłoni i jej grubość */
  arm: {length: number; r: number}
  leg: {at: P3; r: number}
  /** Miejsce w prawej łapie, w którym trzyma się rzeczy */
  hold: P3
  /** Środek drążka zaciśniętego w lewej dłoni; bez tego środek łapy */
  grip?: P3
  /** Czapka: środek jej dolnej krawędzi, promień głowy w tym miejscu, pochylenie do tyłu */
  crown: {at: P3; r: number; tilt: number}
  /** Oczy dla okularów: rozstaw, środek, promień szkła i pół szerokości głowy na tej wysokości */
  eye: {x: number; y: number; z: number; r: number; side: number; back: number}
  gait: Gait
}

export const CALM: Gait = {waddle: 1, hop: 1, swing: 1, nod: 0.4, lean: 1, tail: 1, pace: 1}

export const oval = (x: number, y: number, rx: number, ry: number, n = 8, turn = 0): P2[] =>
  Array.from({length: n}, (_, i): P2 => {
    const a = ((i + 0.5) / n) * Math.PI * 2 + turn
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
  })

type Part = ReturnType<Clay['part']>

/** Stawy po prawej stronie to odbicie lewych */
export function mirrorPivots(pivot: P3[]): void {
  for (let i = 0; i < BONES; i++) {
    const m = MIRROR[i]!
    if (m > i) pivot[m] = [-pivot[i]![0], pivot[i]![1], pivot[i]![2]]
  }
}

export const joints = (o: Partial<Record<keyof typeof B, P3>>): P3[] => {
  const pivot = Array.from({length: BONES}, (): P3 => [0, 0, 0])
  for (const [name, at] of Object.entries(o)) pivot[B[name as keyof typeof B]] = at
  return pivot
}

/** Tułów zginający się w pasie */
export function trunk(c: Clay, rings: readonly Ring[], waist: number, color: string | readonly string[], sides = 10): Part {
  c.fold = waist
  return c.part(() => c.bone(waistSkin(c)).stack(rings, sides, color))
}

export const waistSkin = (c: Clay): Skin => bend(B.ROOT, B.CHEST, 1, c.fold - 2.5, c.fold + 3)

export interface ArmPlan {
  at: P3
  r: number
  length: number
  fur: string
  hand: string
  /** Rozmiar dłoni */
  paw?: P3
  claws?: {color: string; length: number; n: number}
  dress: Dress
}

/** Ręka zwisa prosto w dół, a pozę nadają kości. Zwraca punkt, w którym trzyma się rzeczy. */
export function arms(c: Clay, pivot: P3[], o: ArmPlan): P3 {
  const {at, r, length, dress} = o
  const [x, y, z] = at
  const elbow = y - length * 0.46
  const {sleeve} = dress
  const wrist = y - length * 0.88
  const paw = o.paw ?? [r * 1.12, r * 1.12, r * 1.2]
  c.pair(() => {
    c.bone(bend(B.ARM_L, B.HAND_L, 1, elbow + 1, elbow - 1))
    const wide = sleeve ? 1.16 : 1
    const colors = sleeve ? [sleeve.color, sleeve.color, sleeve.color, sleeve.color, sleeve.cuff ?? sleeve.color] : o.fur
    c.limb(
      [
        {p: [x - 0.3, y + r * 0.7, z], r: r * 0.62 * wide},
        {p: [x, y - r * 0.15, z], r: r * wide},
        {p: [x, elbow, z], r: r * 0.9 * wide},
        {p: [x, wrist + 1.1, z], r: r * 0.86 * wide},
        {p: [x, wrist, z], r: r * 0.92 * wide}
      ],
      colors,
      {sides: 6, up: [0, 0, 1]}
    )
    if (sleeve?.stripe) {
      const s = sleeve.stripe
      for (const dz of [-0.75, 0.75]) {
        c.limb(
          [
            {p: [x + r * wide * 0.86, y - 0.6, z + dz], r: [0.34, 0.3]},
            {p: [x + r * wide * 0.8, elbow, z + dz], r: [0.34, 0.3]},
            {p: [x + r * wide * 0.76, wrist + 1, z + dz], r: [0.34, 0.3]}
          ],
          s,
          {sides: 4}
        )
      }
    }
    c.bone(B.HAND_L)
    const hand = dress.gloves ?? o.hand
    const hy = y - length - paw[1] * 0.25
    c.ball([x, hy, z + 0.2], paw, hand, {sides: 7, rings: 4, pow: 2.4})
    c.ball([x - paw[0] * 0.75, hy + 0.5, z + paw[2] * 0.75], [paw[0] * 0.42, paw[1] * 0.5, paw[2] * 0.42], hand, {sides: 5, rings: 3})
    if (o.claws && !dress.gloves) {
      const {n, color, length: l} = o.claws
      for (let i = 0; i < n; i++) {
        const k = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2)
        c.spike(
          [x + 0.4, hy - paw[1] * 0.55, z + 0.3 + k * paw[2] * 0.66],
          [x + 0.6, hy - paw[1] * 0.8 - l, z + 0.5 + k * paw[2] * 0.95],
          0.55,
          color
        )
      }
    }
  })
  pivot[B.ARM_L] = [x, y, z]
  pivot[B.HAND_L] = [x, elbow, z]
  return [x, y - length - 0.6, z + 1.4]
}

export interface LegPlan {
  at: P3
  r: number
  fur: string
  foot: string
  /** Rozmiar stopy: pół szerokości, wysokość, pół długości */
  size: P3
  toes?: {color: string; n: number}
  dress: Dress
}

export function legs(c: Clay, pivot: P3[], o: LegPlan): void {
  const {at, r, dress, size} = o
  const [x, y, z] = at
  const {trousers, shoes} = dress
  const ankle = size[1] * 0.95
  c.pair(() => {
    const wide = trousers ? 1.14 : 1
    c.bone(B.LEG_L).limb(
      [
        {p: [x, y + 1.5, z], r: r * 0.95 * wide},
        {p: [x, y - 2, z], r: r * wide},
        {p: [x, ankle + 1.1, z], r: r * 0.84 * wide},
        {p: [x, ankle - 0.2, z], r: r * 0.86 * wide}
      ],
      trousers ? [trousers.color, trousers.color, trousers.cuff ?? trousers.color] : o.fur,
      {sides: 6, up: [0, 0, 1]}
    )
    if (trousers?.stripe) {
      for (const dz of [-0.8, 0.8]) {
        c.limb(
          [
            {p: [x + r * wide * 0.86, y, z + dz], r: [0.36, 0.3]},
            {p: [x + r * wide * 0.76, ankle + 1, z + dz], r: [0.36, 0.3]}
          ],
          trousers.stripe,
          {sides: 4}
        )
      }
    }
    c.bone(B.FOOT_L)
    const floor = (list: Part): void => void c.warp(list, p => [p[0], Math.max(0, p[1]), p[2]])
    const color = shoes?.color ?? o.foot
    const [w, h, l] = size
    floor(c.part(() => c.ball([x, h * 0.42, z + l * 0.42], [w, h * 0.66, l], color, {sides: 8, rings: 4, pow: 2.6})))
    if (shoes) c.slab([x, 0.35, z + l * 0.42], [w * 1.94, 0.8, l * 1.9], shoes.sole, {r: 1.1})
    else if (o.toes) {
      const {n} = o.toes
      for (let i = 0; i < n; i++) {
        const k = (i - (n - 1) / 2) / Math.max(1, (n - 1) / 2)
        floor(
          c.part(() =>
            c.ball([x + k * w * 0.62, h * 0.34, z + l * (1.32 - Math.abs(k) * 0.12)], [w * 0.36, h * 0.42, l * 0.24], o.toes!.color, {
              sides: 5,
              rings: 3
            })
          )
        )
      }
    }
  })
  pivot[B.LEG_L] = [x, y, z]
  pivot[B.FOOT_L] = [x, ankle, z]
}

export interface EyePlan {
  x: number
  y: number
  r: readonly [number, number]
  /** Białko; bez niego całe oko to jeden błyszczący koralik */
  white?: string
  iris?: string
  pupil?: string
  /** Jasna obwódka koralika, gdy futro jest ciemne */
  rim?: string
  /** Rozmiar źrenicy względem oka */
  look?: number
  /** Kocia szparka albo pozioma u żaby */
  slit?: 'pion' | 'poziom'
  lid: string
  brow: string | null
  browAt?: number
  /** Ile oko odwraca się na bok razem z głową, 0-1 */
  wrap?: number
}

const INK = '#241c2c'

/** Oczy z powiekami i brwiami na gotowej głowie; `head` to jej ścianki. Zwraca głębokość oczu dla okularów. */
export function eyes(c: Clay, pivot: P3[], head: Part, o: EyePlan): number {
  const [rx, ry] = o.r
  const hit = c.front(head, o.x, o.y)
  const w = o.wrap ?? 0.55
  const n: P3 = [hit.n[0] * w, hit.n[1] * w * 0.5, 1]
  const at: P3 = [o.x, o.y, hit.z + 0.1]
  const out = (k: number): P3 => add3(at, n, k)
  c.pair(() => {
    if (o.white) {
      c.bone(B.EYES).as({gloss: 0.5}, () => c.disc(at, n, [rx, ry], 0.5, o.white!, {sides: 8, bevel: 0.5}))
      const k = o.look ?? 0.62
      c.bone(B.PUPILS)
      if (o.iris) c.disc(out(0.5), n, [rx * k, Math.min(ry, rx * 1.15) * k], 0.22, o.iris, {sides: 8, bevel: 0.2})
      const p: readonly [number, number] =
        o.slit === 'pion'
          ? [rx * k * 0.42, ry * k * 0.92]
          : o.slit === 'poziom'
            ? [rx * k * 0.95, ry * k * 0.42]
            : o.iris
              ? [rx * k * 0.62, rx * k * 0.7]
              : [rx * k, rx * k * 1.12]
      c.as({gloss: 0.9}, () => c.disc(out(o.iris ? 0.74 : 0.52), n, p, 0.24, o.pupil ?? INK, {sides: 8, bevel: 0.25}))
      c.as({neon: 0.12}, () =>
        c.disc(add3(out(o.iris ? 1 : 0.8), [rx * 0.2, ry * 0.26, 0]), n, [rx * 0.21, rx * 0.21], 0.12, '#ffffff', {sides: 4, bevel: 0})
      )
    } else {
      if (o.rim) c.bone(B.EYES).disc(at, n, [rx + 0.75, ry + 0.75], 0.45, o.rim, {sides: 8, bevel: 0.4})
      c.bone(B.EYES).as({gloss: 0.9}, () => c.disc(at, n, [rx, ry], 0.75, o.pupil ?? INK, {sides: 8, bevel: rx * 0.35, dome: 0.25}))
      c.bone(B.PUPILS).as({neon: 0.12}, () => {
        c.disc(add3(out(0.9), [rx * 0.3, ry * 0.34, 0]), n, [rx * 0.3, rx * 0.3], 0.16, '#ffffff', {sides: 4, bevel: 0})
        c.disc(add3(out(0.86), [-rx * 0.34, -ry * 0.34, 0]), n, [rx * 0.14, rx * 0.14], 0.14, '#ffffff', {sides: 4, bevel: 0})
      })
    }
    // Zamknięte oko: łuk, który obrócony o pół obrotu zamienia uśmiech w sen
    c.bone(B.LIDS).stripe(
      [-1, -0.55, 0, 0.55, 1].map((k): P3 =>
        add3(add3(at, [k * rx * 1.02 * Math.cos(Math.atan(n[0])), (0.55 - k * k) * ry * 0.66, -k * rx * n[0]]), n, 0.35)
      ),
      0.5,
      o.lid
    )
    if (o.brow) {
      const by = o.y + ry + (o.browAt ?? 1.1)
      const bz = (bx: number): number => Math.max(c.front(head, bx, Math.min(by, o.y + ry + 0.4)).z, at[2] - 1.6) + 0.35
      c.bone(B.BROW_L).stripe(
        [
          [o.x - rx * 0.85, by - 0.2, bz(o.x - rx * 0.85)],
          [o.x, by + 0.35, bz(o.x)],
          [o.x + rx * 0.95, by - 0.15, bz(o.x + rx * 0.95)]
        ],
        0.62,
        o.brow
      )
      pivot[B.BROW_L] = [o.x, by, bz(o.x)]
    }
  })
  for (const b of [B.EYES, B.PUPILS, B.LIDS]) pivot[b] = [0, o.y, at[2]]
  return at[2]
}

/** Uśmiech i otwarta paszcza; obrócony uśmiech to smutek */
export function mouth(
  c: Clay,
  pivot: P3[],
  head: Part,
  o: {y: number; w: number; curve?: number; color?: string; open?: readonly [number, number]; r?: number; teeth?: boolean}
): void {
  const {y, w, curve = 1, color = INK} = o
  const [z0, spots] = [c.front(head, 0, y).z, [-1, -0.5, 0, 0.5, 1]]
  c.bone(B.MOUTH).stripe(
    spots.map((k): P3 => {
      const px = k * w
      const py = y + (k * k - 0.35) * curve
      return [px, py, Math.max(c.front(head, px, py).z, z0 - w * 0.9) + 0.22]
    }),
    o.r ?? 0.42,
    color
  )
  const [gw, gh] = o.open ?? [w * 0.8, w * 0.75]
  const hit = c.front(head, 0, y - gh * 0.4)
  const at: P3 = [0, y - gh * 0.7, Math.max(hit.z, z0 - 1.2) + 0.15]
  const n: P3 = [0, Math.max(-0.35, Math.min(0.2, hit.n[1])), 1]
  c.bone(B.GAPE)
  c.disc(at, n, [gw, gh], 0.45, '#6d1f33', {sides: 8, bevel: 0.2, edge: color})
  c.disc(add3(at, [0, -gh * 0.42, 0.3]), n, [gw * 0.62, gh * 0.42], 0.3, '#ef7f92', {sides: 6, bevel: 0.2})
  if (o.teeth) c.slab(add3(at, [0, gh * 0.66, 0.55]), [gw * 1.1, gh * 0.34, 0.5], '#fffaf0', {r: 0.15})
  pivot[B.MOUTH] = [0, y, z0]
  pivot[B.GAPE] = [0, y + 0.2, at[2]]
}

/** Pod czapką uszy zjeżdżają na boki, żeby nie wchodziły w rondo */
export const earShift = (dress: Dress, fold = 0.75): P3 =>
  dress.ears === 2 && fold ? [2.6, -2.6, -0.4] : dress.ears === 1 && fold ? [1.7, -1.4, -0.4] : [0, 0, 0]

/** Ucho z jaśniejszym środkiem: obrys w płaszczyźnie głowy, wypukły tył */
export function ear(
  c: Clay,
  pivot: P3[],
  o: {
    at: P3
    outline: readonly P2[]
    inner: readonly P2[]
    color: string
    light: string
    thick?: number
    lean?: number
    back?: number
    dress: Dress
    fold?: number
  }
): void {
  const {at, dress} = o
  // Staw zostaje także przy schowanych uszach: wiszą na nim klapy uszanki
  pivot[B.EAR_L] = at
  if (dress.ears === 3) return
  c.pair(() => {
    const made = c.part(() => {
      c.bone(B.EAR_L).plate(o.outline, at, [1, 0, 0], [0, 1, 0], o.thick ?? 1.8, o.color)
      c.plate(o.inner, add3(at, [0, 0, (o.thick ?? 1.8) / 2]), [1, 0, 0], [0, 1, 0], 0.3, o.light)
    })
    // Przód ucha zagłębiony, tył wypukły
    c.warp(made, p => [p[0], p[1], p[2] - Math.max(0, 1 - Math.abs(p[0] - at[0] - 0.2) / 3) * (p[2] > at[2] ? 0.5 : 0.9)])
    const out = (o.lean ?? -0.25) - (dress.ears === 2 ? (o.fold ?? 0.75) : dress.ears === 1 ? (o.fold ?? 0.75) * 0.35 : 0)
    c.move(made, earShift(dress, o.fold), [o.back ?? -0.1, 0.25, out], 1, at)
  })
}

/** Ubranie musi leżeć na tułowiu, więc pyta o jego przekrój */
export const girth = (rig: Rig, y: number): Ring => ringAt(rig.torso, y)
