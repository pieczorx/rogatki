import {hash, type Random} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {reling} from '../../statki/osprzet.ts'
import {fish} from '../bits.ts'
import {letters, neon, nth, plate, slab, spin, T, wall} from '../miasto/klocki.ts'
import {stick, turned, warp} from '../tools.ts'
import {DECHY, DESKI, mewa, szyld} from './port-klocki.ts'

// Z czego składa się praca na morzu: kojce, skały, kalosze i puszki. Całe budynki stoją w morze-praca.ts.

const {PI} = Math
export const TAU = PI * 2
export const TAFLA = -0.22
export const STAL = '#8b94a1'
const PIANA = ['#f3fbfc', '#e2f2f5', '#ffffff'] as const

// --- Wspólne ---

/** Leżąca obręcz: pływak, rura albo opona */
export function obrecz(s: Shape, x: number, y: number, z: number, R: number, r: number, colors: readonly string[], n = 14, m = 4): Shape {
  const at = (i: number, k: number): Vec => {
    const [a, b] = [(i / n) * TAU, ((k + 0.5) / m) * TAU]
    const q = R + Math.cos(b) * r
    return [x + Math.cos(a) * q, y + Math.sin(b) * r, z - Math.sin(a) * q]
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), nth(colors, i))
  return s
}

/** Postrzępiona piana wokół tego, co wystaje z wody. Jest odrobinę stożkowa, więc fala wchodzi na nią miękko, a nie migocze. */
export function piana(s: Shape, x: number, z: number, r: number, seed: number, wide = 0.1, n = 16): Shape {
  const at = (i: number, out: boolean): Vec => {
    const a = ((i % n) / n) * TAU
    const k = ((hash(i % n, seed, 7) & 255) / 255) * wide
    const q = out ? r + wide * 0.35 + k : r
    return [x + Math.cos(a) * q, out ? TAFLA - 0.012 : TAFLA + 0.045, z - Math.sin(a) * q]
  }
  return s.as({season: 'czysty'}, q => {
    for (let i = 0; i < n; i++)
      if (hash(i, seed, 5) % 5) q.quad(at(i, true), at(i + 1, true), at(i + 1, false), at(i, false), nth(PIANA, hash(i, seed, 3)))
  })
}

// --- Hodowla ryb ---

const LOSOS = ['#8fa6b8', '#f0987c', '#7b8fa3'] as const

/** Pływająca kładka: deski na niebieskich beczkach */
export function kladka(s: Shape, x0: number, z0: number, x1: number, z1: number, seed: number, along: 'x' | 'z' = 'z'): void {
  const [u0, u1, v, wide] = along === 'z' ? [z0, z1, (x0 + x1) / 2, x1 - x0] : [x0, x1, (z0 + z1) / 2, z1 - z0]
  const put = (u: number, y: number, du: number, h: number, dv: number, color: string): void => {
    if (along === 'z') s.box(v, y, u, dv, h, du, color, {bottom: true})
    else s.box(u, y, v, du, h, dv, color, {bottom: true})
  }
  const n = Math.round((u1 - u0) / 0.13)
  s.as({season: 'odsniezany'}, () => {
    for (let i = 0; i < n; i++) {
      const h = hash(i, seed, 17)
      put(u0 + ((i + 0.5) * (u1 - u0)) / n, DESKI - 0.03, ((u1 - u0) / n) * 0.88, 0.03, wide - 0.015 + (h & 3) * 0.006, nth(DECHY, h >> 4))
    }
  })
  const m = Math.max(1, Math.round((u1 - u0) / 0.5))
  for (let i = 0; i < m; i++) {
    const u = u0 + ((i + 0.5) * (u1 - u0)) / m
    const o = {along: along === 'z' ? 'x' : 'z', sides: 7, cap: '#3f8fca'} as const
    if (along === 'z') s.barrel(v, -0.13, u, 0.1, wide * 0.94, '#2f78b0', o)
    else s.barrel(u, -0.13, v, 0.1, wide * 0.94, '#2f78b0', o)
  }
}

/** Okrągły kojec: dwa pływaki, poręcz, siatka i namiot z siatki, bo mewy też mają młode */
export function kojec(
  s: Shape,
  x: number,
  z: number,
  R: number,
  o: {rura: readonly string[]; porecz: string; siec: string; seed: number}
): void {
  const n = R > 0.5 ? 12 : 9
  obrecz(s, x, TAFLA + 0.035, z, R, 0.038, o.rura, n + 2)
  obrecz(s, x, TAFLA + 0.035, z, R - 0.1, 0.032, [o.rura[0]!], n + 2)
  const at = (i: number, r: number, y: number): Vec => [x + Math.cos((i / n) * TAU) * r, y, z - Math.sin((i / n) * TAU) * r]
  const [low, high, top] = [TAFLA + 0.06, 0.1, 0.34 + R * 0.32]
  for (let i = 0; i < n; i++) {
    stick(s, at(i, R, low), at(i, R - 0.07, high), 0.011, o.porecz)
    stick(s, at(i, R - 0.07, high), at(i + 1, R - 0.07, high), 0.014, o.porecz)
    stick(s, at(i, R - 0.1, low), at(i + 1, R - 0.07, high), 0.004, o.siec)
    stick(s, at(i + 1, R - 0.1, low), at(i, R - 0.07, high), 0.004, o.siec)
    // Siatka wisi na środkowym słupku i lekko się ugina
    const [a, b] = [at(i, R * 0.62, high + (top - high) * 0.28), at(i, R * 0.28, high + (top - high) * 0.64)]
    stick(s, at(i, R - 0.07, high), a, 0.005, o.siec)
    stick(s, a, b, 0.005, o.siec)
    stick(s, b, [x, top, z], 0.005, o.siec)
    stick(s, a, at(i + 1, R * 0.62, high + (top - high) * 0.28), 0.004, o.siec)
    stick(s, b, at(i + 1, R * 0.28, high + (top - high) * 0.64), 0.004, o.siec)
  }
  s.box(x, TAFLA - 0.05, z, 0.028, top - TAFLA + 0.06, 0.028, o.porecz)
  neon(s, q => q.ico(x, top + 0.03, z, 0.032, '#f0882c'), 0.7)
  s.cylinder(x, TAFLA - 0.05, z, 0.07, 0.09, '#e5822c', {sides: 7, r2: 0.05})
}

/** Ławica krąży w kojcu, a co parę sekund ktoś sprawdza, co jest nad wodą */
export function lawica(s: Shape, x: number, z: number, R: number, seed: number): void {
  const krag = new Shape().look({season: 'czysty', gloss: 0.6})
  const n = R > 0.5 ? 6 : 4
  for (let i = 0; i < n; i++) {
    const h = hash(i, seed, 11)
    const a = ((i + (h & 7) / 14) / n) * TAU
    const r = R * (0.4 + ((h >> 4) & 7) * 0.045)
    krag.add(fish(0.1 + ((h >> 8) & 3) * 0.008, LOSOS), Math.cos(a) * r, 0, -Math.sin(a) * r, a - PI / 2)
  }
  spin(s, {shape: krag, x, y: TAFLA + 0.012, z, axis: 'y', spins: seed % 2 ? 46 : 38})
  const skok = new Shape().look({season: 'czysty', gloss: 0.6})
  const k = R * 0.82
  skok.add(fish(0.13, LOSOS), 0, k, 0)
  for (let i = 0; i < 3; i++) {
    const a = 0.36 + i * 0.13
    skok.ico(Math.sin(a) * k, Math.cos(a) * k + (i % 2) * 0.03, 0.02 - i * 0.02, 0.018 - i * 0.003, '#eefafc')
  }
  // Oś pod wodą: nad taflą widać sam łuk skoku
  spin(s, {shape: skok, x, y: TAFLA - k * 0.5, z, axis: 'z', spins: 210 + (seed % 5) * 14, turn: seed * 1.7})
}

/** Wąż z paszą ułożony na wodzie */
export const waz = (s: Shape, points: readonly Vec[], color: string): Shape => s.tube(points, 0.016, color, {sides: 4})

/** Silos z paszą na nogach, z lejem od spodu */
export function silos(s: Shape, x: number, y: number, z: number, r: number, h: number, color: string, text: string): void {
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * TAU
    s.box(x + Math.cos(a) * r * 0.85, y, z + Math.sin(a) * r * 0.85, 0.02, 0.2, 0.02, STAL)
  }
  s.as({gloss: 0.35}, q =>
    q.lathe(
      x,
      y,
      z,
      [
        [0.03, 0.05],
        [r, 0.18],
        [r, 0.18 + h * 0.5],
        [r * 1.03, 0.18 + h * 0.5],
        [r * 1.03, 0.2 + h * 0.5],
        [r, 0.2 + h * 0.5],
        [r, 0.18 + h],
        [r * 0.3, 0.18 + h * 1.22],
        [0, 0.18 + h * 1.24]
      ],
      ['#9aa3ad', color, STAL, STAL, STAL, color, shade(color, 0.9), STAL],
      10
    )
  )
  // Każda litera leży na swojej ściance, bo silos jest okrągły
  for (const [i, c] of [...text].entries()) {
    const a = (i - (text.length - 1) / 2) * 0.78
    letters(s, wall(x + Math.sin(a) * r, z + Math.cos(a) * r, a, y), c, 0, 0.18 + h * 0.76, r * 0.78, '#cf3a2e', {out: 0.008, bold: 1.5})
  }
  for (let i = 0; i < 6; i++) s.box(x + r + 0.012, y + 0.2 + (i * h) / 6, z, 0.012, 0.01, 0.06, STAL, {bottom: true})
}

/** „NIE DLA MEW”, a na tabliczce sami zainteresowani */
export function tabliczka(s: Shape, x: number, z: number, random: Random, y = DESKI, h = 0.33): void {
  for (const k of [-0.2, 0.2]) s.box(x + k, y, z, 0.02, h + 0.01, 0.02, T.drewnoC)
  szyld(s, x, z + 0.01, 'NIE DLA MEW', 0, y + h, 0.052, T.biel, '#cf3a2e', {deep: 0.014, pad: 0.03, neon: 0.1})
  for (const k of [-0.18, 0.01, 0.19]) mewa(s, x + k, y + h + 0.056, z + 0.016, -PI / 2 + (random() - 0.5) * 0.9)
}

// --- Latarnia na skale ---

/** Skała z kilku pierścieni: każdy narożnik ma swój kaprys, a od tafli w dół wszystko jest zielone i śliskie */
export function skala(
  s: Shape,
  x: number,
  z: number,
  rings: readonly (readonly [r: number, y: number])[],
  seed: number,
  tony: readonly string[],
  n = 11
): void {
  const at = (i: number, k: number): Vec => {
    const j = i % n
    const a = ((j + ((hash(j, seed, 1) & 15) / 15 - 0.5) * 0.5) / n) * TAU
    const wide = 1 + ((hash(j, seed, 2) & 255) / 255 - 0.5) * 0.26 + ((hash(j, k, seed) & 255) / 255 - 0.5) * 0.14
    const [r, y] = rings[k]!
    const up = k === 0 || k === rings.length - 1 ? 0 : ((hash(j, k, seed + 9) & 255) / 255 - 0.5) * 0.07
    return [x + Math.cos(a) * r * wide, y + up, z - Math.sin(a) * r * wide]
  }
  const ton = (i: number, k: number, half: number): string => {
    const y = (rings[k]![1] + rings[k + 1]![1]) / 2
    const g = 0.9 + ((hash(i * 2 + half, k, seed + 4) & 15) / 15) * 0.2
    return shade(y < TAFLA ? '#35453a' : y < -0.08 ? nth(['#4b5b43', '#55604c', '#465248'], i + half) : nth(tony, hash(i, k, seed + 5)), g)
  }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < n; i++) {
      s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), ton(i, k, 0))
      s.tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), ton(i, k, 1))
    }
  const top = rings.length - 1
  for (let i = 0; i < n; i++) s.tri(at(i, top), at(i + 1, top), [x, rings[top]![1], z], shade(tony[0]!, 1.06 + (i % 3) * 0.03))
}

/** Najwyższy róg bryły: tam siadają mewy i wszyscy, którzy mają dość wody */
export function szczyt(s: Shape): Vec {
  let k = 1
  for (let i = 4; i < s.position.length; i += 3) if (s.position[i]! > s.position[k]!) k = i
  return [s.position[k - 1]!, s.position[k]!, s.position[k + 1]!]
}

/** Wysokość gruntu pod punktem: skała jest krzywa, a skrzynka na listy i tak ma na niej stać */
export function grunt(s: Shape, x: number, z: number): number {
  const p = s.position
  let y = TAFLA
  for (let i = 0; i < p.length; i += 9) {
    const [ax, ay, az] = [p[i]!, p[i + 1]!, p[i + 2]!]
    const [bx, by, bz] = [p[i + 3]!, p[i + 4]!, p[i + 5]!]
    const [cx, cy, cz] = [p[i + 6]!, p[i + 7]!, p[i + 8]!]
    const pole = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
    if (Math.abs(pole) < 1e-9) continue
    const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / pole
    const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / pole
    if (a >= 0 && b >= 0 && a + b <= 1) y = Math.max(y, a * ay + b * by + (1 - a - b) * cy)
  }
  return y
}

/** Foka na swoim kamieniu: wygięta jak banan, bo tak jej wygodnie */
export function foka(s: Shape, x: number, y: number, z: number, turn: number): void {
  const one = new Shape().look({season: 'czysty', gloss: 0.5})
  const futro = ['#8b919b', '#7d838e', '#989ea7'] as const
  const wygiecie = (p: number): number => (p > 0 ? p * p * 3.4 : p * p * 1.6)
  const kula = new Shape().look({season: 'czysty', gloss: 0.5}).ico(0, 0, 0, 0.095, futro, {detail: 1})
  one.add(
    warp(kula, ([a, b, c]) => {
      const k = Math.abs(a)
      return [a * 1.9, b * (1 - k * 3.2) + wygiecie(a) + 0.08, c * (1.05 - k * 3)]
    })
  )
  const szyja: readonly Vec[] = [
    [0.06, 0.075, 0],
    [0.125, 0.125, 0],
    [0.165, 0.19, 0]
  ]
  one.tube(szyja, 0.055, futro[1], {sides: 7})
  one.ico(0.175, 0.2, 0, 0.058, futro, {detail: 1})
  one.box(0.222, 0.172, 0, 0.036, 0.034, 0.05, '#b9bec5', {taper: 0.8, bottom: true}).box(0.243, 0.197, 0, 0.014, 0.014, 0.018, '#26262e')
  for (const m of [1, -1]) {
    one.box(0.212, 0.212, 0.03 * m, 0.016, 0.018, 0.012, '#1d1d22')
    one.box(0.05, 0.012, 0.1 * m, 0.06, 0.014, 0.08, '#6b717c', {bottom: true, taper: 0.7})
    one.box(-0.2, 0.1, 0.03 * m, 0.08, 0.014, 0.045, '#6b717c', {bottom: true})
    stick(one, [0.232, 0.18, 0.02 * m], [0.24, 0.17, 0.07 * m], 0.002, T.biel)
  }
  s.add(one, x, y, z, turn)
}

// --- Wiatraki w gumiakach ---

/** Kalosz: cholewka, przyszwa i podeszwa. Nosek patrzy na +Z, `y` to spód podeszwy. */
function kalosz(s: Shape, x: number, y: number, z: number, h: number, c: {guma: string; rant: string; spod: string}): void {
  // Przekroje od pięty do noska: z, połowa szerokości, wysokość
  const buty = [
    [-0.235, 0.1, 0.13],
    [-0.205, 0.15, 0.22],
    [-0.12, 0.17, 0.36],
    [0.05, 0.17, 0.38],
    [0.15, 0.178, 0.27],
    [0.31, 0.18, 0.2],
    [0.405, 0.14, 0.14],
    [0.44, 0.07, 0.08]
  ] as const
  const ring = ([dz, w, t]: readonly [number, number, number]): Vec[] => [
    [x - w, y + 0.03, z + dz],
    [x + w, y + 0.03, z + dz],
    [x + w, y + 0.03 + t * 0.55, z + dz],
    [x + w * 0.55, y + 0.03 + t, z + dz],
    [x - w * 0.55, y + 0.03 + t, z + dz],
    [x - w, y + 0.03 + t * 0.55, z + dz]
  ]
  s.as({gloss: 0.6, season: 'odsniezany'}, q => {
    for (let i = 1; i < buty.length; i++) {
      const [a, b] = [ring(buty[i - 1]!), ring(buty[i]!)]
      for (let k = 1; k < 6; k++) {
        const j = (k + 1) % 6
        q.quad(b[k]!, a[k]!, a[j]!, b[j]!, shade(c.guma, k === 3 ? 1.06 : 0.98))
      }
    }
    for (const [list, turn] of [
      [ring(buty[0]), 1],
      [ring(buty.at(-1)!), 0]
    ] as const)
      for (let k = 1; k < 5; k++) q.tri(list[0]!, list[turn ? k + 1 : k]!, list[turn ? k : k + 1]!, c.guma)
    q.lathe(
      x,
      y,
      z,
      [
        [0.18, 0.22],
        [0.168, h * 0.5],
        [0.2, h * 0.86],
        [0.222, h * 0.86],
        [0.228, h],
        [0.1, h]
      ],
      [c.guma, shade(c.guma, 1.03), c.rant, c.rant, shade(c.rant, 0.8)],
      10
    )
  })
  const brzeg =
    (m: number) =>
    ([dz, w]: (typeof buty)[number]) =>
      [x + m * (w + 0.012), z + dz + (dz > 0.3 ? 0.012 : 0)] as const
  const obrys = [...buty.map(brzeg(1)), ...buty.toReversed().map(brzeg(-1))]
  s.prism(obrys.toReversed(), y - 0.02, 0.06, c.spod, {bottom: true})
  s.box(x, y - 0.045, z - 0.12, 0.28, 0.04, 0.2, c.spod)
  // Ucho z tyłu cholewki, za które wciąga się but. Ten wciągał dźwig.
  for (const k of [-0.03, 0.03]) s.box(x + k, y + h - 0.02, z - 0.215, 0.014, 0.1, 0.02, c.rant)
  s.box(x, y + h + 0.07, z - 0.215, 0.074, 0.016, 0.02, c.rant, {bottom: true})
}

/** Mewa z przepisami BHP w małym palcu */
export function mewaWKasku(s: Shape, x: number, y: number, z: number, turn: number): void {
  const one = new Shape()
  mewa(one, 0, 0, 0)
  one.as({season: 'czysty', gloss: 0.5}, q => {
    q.box(0.045, 0.088, 0, 0.06, 0.008, 0.052, '#f0bf2a', {bottom: true})
    q.box(0.042, 0.096, 0, 0.044, 0.024, 0.042, '#f0bf2a', {taper: 0.66})
  })
  s.add(one, x, y, z, turn, 1.5)
}

export function wiatrak(
  s: Shape,
  x: number,
  z: number,
  i: number,
  h: number,
  c: {guma: string; rant: string; spod: string; pas: string}
): void {
  // Betonowa stopa na dnie, a na niej but
  s.cylinder(x, -0.95, z, 0.32, 0.72, '#55605a', {sides: 12, r2: 0.36})
  s.cylinder(x, -0.3, z, 0.43, 0.17, '#a7a59c', {sides: 12, top: '#bdbab0'})
  s.cylinder(x, -0.3, z, 0.437, 0.09, '#4f6b3f', {sides: 12})
  piana(s, x, z, 0.432, i, 0.035, 12)
  const y = -0.1
  kalosz(s, x, y, z - 0.07, 0.7, c)
  const P = y + 0.86
  // Pomost serwisowy na cholewce
  s.cylinder(x, y + 0.69, z - 0.07, 0.125, 0.15, '#f4f6f6', {sides: 10})
  s.cylinder(x, P - 0.03, z - 0.07, 0.24, 0.03, '#6d7684', {sides: 10, top: '#8b94a1'})
  s.lathe(
    x,
    P - 0.03,
    z - 0.07,
    [
      [0.13, -0.07],
      [0.24, 0]
    ],
    '#4d5566',
    10
  )
  const ring = Array.from({length: 10}, (_, k): Vec => {
    const a = ((k + 0.5) / 10) * TAU - PI / 2
    return [x + Math.cos(a) * 0.228, P, z - 0.07 + Math.sin(a) * 0.228]
  })
  reling(s, ring, 0.15, '#f0bf2a', {step: 0.5, r: 0.008})
  // Drabinka z tyłu, przy pięcie
  for (const k of [-0.05, 0.05]) stick(s, [x + k, P + 0.15, z - 0.33], [x + k, -0.12, z - 0.42], 0.011, '#f4f6f6')
  for (let k = 0; k < 9; k++) {
    const [y, oz] = [P - k * 0.1, z - 0.3435 - k * 0.0087]
    stick(s, [x - 0.05, y, oz], [x + 0.05, y, oz], 0.008, '#f4f6f6')
  }
  // Wieża
  const r = (t: number): number => 0.112 - 0.055 * t
  const H = h - P
  s.as({season: 'odsniezany', gloss: 0.25}, q =>
    q.lathe(
      x,
      P,
      z - 0.07,
      [
        [r(0), 0],
        [r(0.07), H * 0.07],
        [r(0.11), H * 0.11],
        [r(0.15), H * 0.15],
        [r(0.55), H * 0.55],
        [r(1), H]
      ],
      ['#eef0f0', c.pas, '#eef0f0', '#f4f6f6', '#e6eaeb'],
      10
    )
  )
  const q = wall(x, z - 0.07 + r(0.02) * 0.96, 0, P)
  slab(s, q, 0, 0.005, 0.075, 0.17, 0.012, c.pas, {bottom: false})
  letters(s, wall(x, z - 0.07 + r(0.3) * 0.97, 0, P), String(i + 1), 0, H * 0.21, 0.1, '#33506b', {out: 0.006, bold: 1.5})
  // Gondola
  s.bevel(x, h - 0.03, z - 0.12, 0.17, 0.17, 0.46, '#f4f6f6', {r: 0.04, bottom: true})
  s.box(x, h + 0.04, z - 0.1, 0.174, 0.035, 0.36, c.pas, {bottom: true})
  for (const k of [1, -1])
    for (let j = 0; j < 3; j++) {
      plate(s, wall(x + 0.085 * k, z - 0.22 + j * 0.05, (k * PI) / 2, h), 0, -0.005, 0.03, 0.03, '#8b94a1', 0.003)
    }
  s.box(x, h + 0.14, z - 0.28, 0.012, 0.09, 0.012, STAL).box(x, h + 0.22, z - 0.28, 0.09, 0.01, 0.01, STAL, {bottom: true})
  s.box(x, h + 0.13, z - 0.2, 0.03, 0.05, 0.03, STAL)
  neon(s, e => {
    e.ico(x, h + 0.2, z - 0.2, 0.042, '#ff4a35')
    // Pomarańczowe lampki na barierce: statek ma wiedzieć, gdzie stoi but
    for (const k of [-1, 1]) e.box(x + 0.2 * k, P + 0.15, z + 0.04, 0.035, 0.04, 0.035, '#ffb03a', {bottom: true})
  })
  // Śmigło
  const rotor = new Shape().look({season: 'czysty', gloss: 0.3})
  const piasta = [
    [0.07, -0.05],
    [0.075, 0.04],
    [0.045, 0.11],
    [0, 0.13]
  ] as const
  rotor.add(turned(new Shape().lathe(0, 0, 0, piasta, ['#dfe4e6', '#f4f6f6', c.pas], 8), PI / 2))
  const R = 1.55
  // Łopata: promień, natarcie, spływ i skręcenie w głąb
  const lopata = [
    [0.05, -0.024, 0.024, 0.02],
    [0.2, -0.032, 0.05, 0.022],
    [0.42, -0.03, 0.1, 0.022],
    [1.18, -0.018, 0.052, 0.01],
    [1.36, -0.016, 0.044, 0.008],
    [R, -0.008, 0.012, 0.002]
  ] as const
  for (let k = 0; k < 3; k++) {
    const t = (k / 3) * TAU + PI / 2
    const [cs, sn] = [Math.cos(t), Math.sin(t)]
    const p = (rad: number, a: number, dz: number): Vec => [cs * rad - sn * a, sn * rad + cs * a, dz]
    for (let j = 1; j < lopata.length; j++) {
      const [[r0, a0, b0, d0], [r1, a1, b1, d1]] = [lopata[j - 1]!, lopata[j]!]
      const color = j === 4 ? c.pas : '#f7f9f9'
      // Grzbiet jest grubszy niż krawędzie, więc łopata łapie światło
      const [m0, m1] = [a0 + (b0 - a0) * 0.35, a1 + (b1 - a1) * 0.35]
      rotor.quad(p(r0, a0, d0), p(r1, a1, d1), p(r1, m1, d1 + 0.016), p(r0, m0, d0 + 0.022), shade(color, 1.0))
      rotor.quad(p(r0, m0, d0 + 0.022), p(r1, m1, d1 + 0.016), p(r1, b1, -d1), p(r0, b0, -d0), shade(color, 0.95))
      rotor.quad(p(r1, a1, d1), p(r0, a0, d0), p(r0, b0, -d0), p(r1, b1, -d1), shade(color, 0.84))
    }
  }
  spin(s, {shape: rotor, x, y: h + 0.055, z: z + 0.2, axis: 'z', spins: -(96 + i * 5)})
}

// --- Fabryka paprykarzu ---

export const ETYKIETY = [
  ['#cf3a2e', '#f0bf2a'],
  ['#1f5f8f', '#f0bf2a'],
  ['#2f8a5c', '#f2e2b8']
] as const

/** Puszka z etykietą dookoła. Wokół własnej osi, żeby dało się ją położyć, postawić albo zakręcić. */
export function puszka(r: number, h: number, [tlo, pas]: readonly [string, string], o: {razy?: number; otwarta?: boolean} = {}): Shape {
  const s = new Shape().look({season: 'odsniezany', gloss: 0.55})
  const n = 16
  const blacha = '#d3d9de'
  s.lathe(
    0,
    0,
    0,
    [
      [0, 0],
      [r * 0.96, 0],
      [r * 1.03, 0.02],
      [r * 1.03, 0.05],
      [r, 0.06],
      [r, h * 0.3],
      [r, h * 0.74],
      [r, h - 0.06],
      [r * 1.03, h - 0.05],
      [r * 1.03, h],
      [r * 0.94, h],
      [r * 0.94, h - 0.12]
    ],
    [blacha, blacha, blacha, '#aab2ba', tlo, pas, tlo, '#aab2ba', blacha, blacha, '#7d8690'],
    n
  )
  if (!o.otwarta) {
    s.lathe(
      0,
      0,
      0,
      [
        [r * 0.94, h - 0.03],
        [r * 0.7, h - 0.03],
        [r * 0.66, h - 0.015],
        [0, h - 0.015]
      ],
      ['#c3cad0', '#aab2ba', blacha],
      n
    )
    // Zawleczka
    const zawleczka = obrecz(new Shape().look({gloss: 0.6}), 0, 0, 0, 0.07, 0.014, ['#aab2ba'], 10)
    s.box(0.02, h - 0.015, 0, 0.1, 0.014, 0.045, '#8f98a2').add(zawleczka, 0.11, h + 0.004, 0)
  }
  s.look({season: 'odsniezany', gloss: 0.2})
  const napis = 'PAPRYKARZ'
  const wys = h * 0.21
  const krok = (wys * 0.96) / r
  for (let k = 0; k < (o.razy ?? 1); k++) {
    const srodek = (k / (o.razy ?? 1)) * TAU
    for (const [i, c] of [...napis].entries()) {
      const a = srodek + (i - (napis.length - 1) / 2) * krok
      letters(s, wall(Math.sin(a) * r, Math.cos(a) * r, a), c, 0, h * 0.52, wys, tlo, {out: 0.012, bold: 1.5})
    }
    // Ryba płynie prosto na paprykę i jeszcze nic nie wie
    const q = (a: number): readonly [number, number, number] => {
      const kat = srodek + a
      return [Math.sin(kat) * (r + 0.01), Math.cos(kat) * (r + 0.01), kat]
    }
    const [fx, fz, ft] = q(0.14)
    s.add(fish(h * 0.13, ['#dfe7ee', '#9fc0d6', '#6f9cc0']), fx, h * 0.19, fz, ft, 1)
    const [px, pz, pt] = q(-0.2)
    s.add(papryka(h * 0.085), px, h * 0.13, pz, pt)
  }
  return s
}

export const papryka = (r: number, color = '#e0452c'): Shape =>
  new Shape()
    .look({season: 'czysty', gloss: 0.6})
    .lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [r, r * 0.9],
        [r * 0.82, r * 1.7],
        [0, r * 1.5]
      ],
      [color, shade(color, 1.1), shade(color, 0.85)],
      5
    )
    .box(0, r * 1.55, 0, r * 0.26, r * 0.62, r * 0.26, '#4f8f45')

/** Zawartość puszki: pomidorowa masa, ryż, papryka i coś, o co się nie pyta */
export function farsz(s: Shape, x: number, y: number, z: number, r: number, seed: number): void {
  s.as({season: 'czysty', gloss: 0.35}, q => {
    q.ico(x, y, z, r, ['#d0622c', '#dd7434', '#c4552a'], {detail: 1, squash: 0.34, jag: 0.14, seed})
    for (let i = 0; i < 12; i++) {
      const [a, k] = [i * 2.4, r * (0.18 + ((i * 5) % 8) * 0.095)]
      const up = r * 0.34 * Math.sqrt(Math.max(0, 1 - (k / r) ** 2)) + 0.004
      const c = i % 3 ? '#fbf3df' : i % 2 ? '#c8281e' : '#4f8f45'
      q.box(x + Math.cos(a) * k, y + up, z + Math.sin(a) * k, i % 3 ? 0.045 : 0.05, 0.022, i % 3 ? 0.02 : 0.045, c, {taper: 0.8})
    }
  })
}

/** Masa, która postanowiła wyjść: wstęga o wypukłym grzbiecie. `wszerz` to oś jej szerokości, a punkt to x, y, z i szerokość. */
export function jezor(s: Shape, wszerz: 'x' | 'z', points: readonly (readonly [number, number, number, number])[]): void {
  const w = (k: number): Vec[] => {
    const [x, y, z, wide] = points[k]!
    const [[ax, ay, az], [bx, by, bz]] = [points[Math.max(0, k - 1)]!, points[Math.min(points.length - 1, k + 1)]!]
    // Grzbiet odsuwa się prostopadle do spływu
    const [u, v] = [wszerz === 'x' ? bz - az : ax - bx, by - ay]
    const l = Math.hypot(u, v) || 1
    const [out, up] = [(-v / l) * 0.05, (u / l) * 0.05]
    return [-0.5, -0.24, 0.24, 0.5].map((t, i): Vec => {
      const m = i === 1 || i === 2 ? 1 : -0.4
      return wszerz === 'x' ? [x + t * wide, y + up * m, z + out * m] : [x - out * m, y + up * m, z + t * wide]
    })
  }
  s.as({season: 'czysty', gloss: 0.35}, q => {
    for (let k = 1; k < points.length; k++) {
      const [a, b] = [w(k - 1), w(k)]
      for (let i = 0; i < 3; i++) q.quad(b[i]!, b[i + 1]!, a[i + 1]!, a[i]!, nth(['#c4552a', '#dd7434', '#d0622c'], i + k))
    }
  })
}

/** Paleta z puszkami do wywózki */
export function paleta(s: Shape, x: number, z: number, y: number, rows: number, kolory: readonly string[], turn = 0): void {
  const one = new Shape()
  for (const k of [-0.1, 0.1]) one.box(0, 0, k, 0.34, 0.022, 0.04, T.drewnoC)
  for (const k of [-0.13, -0.045, 0.045, 0.13]) one.box(k, 0.022, 0, 0.07, 0.012, 0.25, T.drewnoJ)
  one.look({gloss: 0.5, season: 'odsniezany'})
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        if (r === rows - 1 && r > 0 && i === 2) continue
        const c = nth(kolory, i + j + r)
        const profil = [
          [0.052, 0],
          [0.052, 0.06],
          [0.052, 0.08],
          [0, 0.08]
        ] as const
        one.lathe(-0.11 + i * 0.11, 0.034 + r * 0.084, -0.056 + j * 0.112, profil, [c, '#c3cad0', '#dfe4e8'], 6)
      }
  s.add(one, x, y, z, turn)
}
