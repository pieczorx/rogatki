import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Vector3
} from 'three'
import {ANIMAL_IDS, type AnimalId} from '../../../shared/characters.ts'
import {hash} from '../../../shared/random.ts'
import {ANIMAL_KIT} from '../chars/animals.ts'
import {env} from '../env.ts'
import {dress, rgb, Shape, type Vec} from '../kit.ts'

/**
 * Pasażerowie w oknach i na wierzchu. Każdy to osobna kopia małej bryły, więc w wagonie widać dokładnie tylu ludzi,
 * ilu wiezie, a sto pociągów z ludźmi to dalej cztery rysowania. Kształt uszu i czapki wybiera shader.
 */
export interface Perch {
  x: number
  y: number
  z: number
  /** Dokąd patrzy: 0 = w prawą burtę, π = w lewą, π/2 = do przodu */
  turn: number
  /** Promień głowy */
  r: number
}

export interface Seat {
  right: Perch
  /** To samo okno na drugiej burcie; brak = miejsce na wierzchu, widać je zewsząd */
  left?: Perch
  /** Na wierzchu: siedzi albo stoi */
  pose?: 0 | 1
}

/** Okno, w którym mogą pokazać się głowy: środek szyby, jej wymiary i co to jest */
export interface Opening {
  x: number
  y: number
  z: number
  w: number
  h: number
  door: boolean
  key: number
}

/** Tyle miejsc dostaje własne okno; reszta stoi w przejściu i przy drzwiach, więc tłok widać */
const SEATED = 0.74

/** Rozsadza `seats` osób po oknach jednego członu. Kolejność na liście to kolejność, w jakiej się zapełniają. */
export function seating(openings: readonly Opening[], open: readonly Seat[], seats: number): {seats: Seat[]; chairs: Opening[]} {
  const outside = open.slice(0, seats)
  const inside = seats - outside.length
  const panes = openings.filter(o => !o.door)
  const doors = openings.filter(o => o.door)
  const chairs: Opening[] = []
  if (!panes.length && !doors.length) return {seats: outside, chairs}
  const sitting = panes.length ? Math.max(Math.min(panes.length, inside), Math.round(inside * SEATED)) : 0
  const slots = panes.map(() => 0)
  const noise = (o: Opening, k: number): number => (hash(o.key, k, 23) & 255) / 255
  for (let i = 0; i < sitting; i++) {
    let best = 0
    let most = 0
    panes.forEach((o, k) => {
      const want = (o.w * (0.86 + noise(o, 1) * 0.28)) / (slots[k]! + 1)
      if (want <= most) return
      most = want
      best = k
    })
    slots[best]!++
  }
  const list: {seat: Seat; when: number}[] = []
  const add = (o: Opening, dx: number, up: number, r: number, when: number): void => {
    const x = o.x + dx
    const y = o.y - o.h / 2 + up
    list.push({seat: {right: {x, y, z: o.z, turn: 0, r}, left: {x, y, z: -o.z, turn: Math.PI, r}}, when})
  }
  /** Poniżej 0.028 głowa z normalnej kamery robi się kropką */
  const radius = (o: Opening, wide: number, k = 1): number => Math.max(0.028, Math.min(0.05, o.h * 0.42, wide * 0.64) * k)
  panes.forEach((o, k) => {
    const n = slots[k]!
    for (let i = 0; i < n; i++) {
      const wide = o.w / n
      const r = radius(o, wide)
      const free = n > 1 ? wide * 0.1 : Math.max(0, o.w / 2 - r) * 0.6
      const dx = ((i + 0.5) / n - 0.5) * o.w + (noise(o, 3 + i) - 0.5) * 2 * free
      add(o, dx, -r * 0.2, r, i + noise(o, 9 + i))
      chairs.push({...o, x: o.x + ((i + 0.5) / n - 0.5) * o.w, w: Math.min(wide * 0.78, r * 2.3)})
    }
  })
  // Kto nie siedzi, stoi najpierw przy drzwiach, a potem w przejściu, między głowami siedzących
  let left = inside - sitting
  // Tramwaj, który ma same drzwi, wozi wszystkich za ich szybami, rząd nad rzędem
  const queue = panes.length ? 2 : Math.ceil(left / Math.max(1, doors.length))
  const abreast = queue > 4 ? 3 : 2
  // Przy drzwiach jest więcej miejsca, ale nie stoją tam olbrzymy
  const biggest = panes.length ? 1.25 * Math.max(...panes.map((o, k) => radius(o, o.w / Math.max(1, slots[k]!)))) : 1
  for (let round = 0; left > 0 && round < queue; round++)
    for (const o of doors) {
      if (left-- <= 0) break
      const row = Math.floor(round / abreast)
      const r = Math.min(biggest, radius(o, (o.w / abreast) * 1.24))
      const dx = (((round % abreast) + 0.5) / abreast - 0.5) * 0.96 + (row % 2 ? 0.1 : 0)
      add(o, dx * o.w, o.h * (queue > 2 ? 0.08 : 0.26) + row * r * 1.5, r, 20 + round * 8 + noise(o, round) * 6)
    }
  const gaps = panes
    .flatMap((o, k) => Array.from({length: slots[k]! + 1}, (_, i) => ({o, k, i})))
    .sort((a, b) => noise(a.o, a.i + 40) - noise(b.o, b.i + 40))
  for (let i = 0; left > 0 && gaps.length; i++, left--) {
    const {o, k, i: at} = gaps[i % gaps.length]!
    const n = slots[k]!
    const r = radius(o, n > 1 ? o.w / n : o.w * 0.8, 0.94)
    add(
      o,
      Math.max(-o.w / 2 + r * 0.7, Math.min(o.w / 2 - r * 0.7, (at / Math.max(1, n) - 0.5) * o.w)),
      o.h * 0.3 + (i >= gaps.length ? r : 0),
      r,
      40 + i
    )
  }
  outside.forEach((seat, i) => list.push({seat, when: (hash(i, seats, 5) & 255) / 255}))
  return {seats: list.sort((a, b) => a.when - b.when).map(l => l.seat), chairs}
}

// --- Jak kto wygląda ---

const EARS: Record<AnimalId, number> = {
  lis: 1,
  rys: 1,
  dzik: 1,
  szop: 2,
  bobr: 2,
  chomik: 2,
  borsuk: 2,
  zubr: 3,
  jez: 4,
  zaba: 5,
  bocian: 6,
  kret: 7
}
const COATS = ['#c2414a', '#3f73b0', '#4f9a64', '#e0a83a', '#8a66b8', '#4a5672', '#e8824a', '#e9dfca', '#2f8f8a', '#d86a94']
const HATS = ['#d0342a', '#2f5190', '#f6c915', '#3a8f5c', '#7a4aa0', '#e8e2d2', '#2b2e3a', '#e8824a']

const WARM_HATS = [0, 0, 0, 1, 2, 2, 3, 3, 4, 0] as const
const COLD_HATS = [1, 1, 1, 5, 5, 2, 0, 1] as const

export interface Face {
  ears: number
  hat: number
  fur: string
  muzzle: string
  coat: string
  cap: string
}

/** Ten sam pasażer wygląda tak samo z obu stron pociągu i po każdym wczytaniu mapy */
export function faceOf(seed: number, cold: boolean): Face {
  const h = hash(seed, 17, 3)
  const animal = ANIMAL_IDS[h % ANIMAL_IDS.length]!
  const fur = ANIMAL_KIT[animal].furs[(h >>> 5) % 9 < 4 ? 0 : (h >>> 5) % 6]!
  const hats: readonly number[] = cold ? COLD_HATS : WARM_HATS
  return {
    ears: EARS[animal],
    hat: hats[(h >>> 9) % hats.length]!,
    fur: fur.main,
    muzzle: animal === 'bocian' ? fur.skin : fur.light,
    coat: COATS[(h >>> 13) % COATS.length]!,
    cap: HATS[(h >>> 18) % HATS.length]!
  }
}

const packs = new Map<string, number>()
const probe = new Color()
/** Kolor w jednej liczbie, w liniowej przestrzeni, jak cała reszta świata */
function pack(color: string): number {
  let n = packs.get(color)
  if (n === undefined) {
    probe.set(color)
    const c = (v: number): number => Math.round(Math.sqrt(v) * 255)
    packs.set(color, (n = c(probe.r) * 65536 + c(probe.g) * 256 + c(probe.b)))
  }
  return n
}

// --- Bryła: środek układu na parapecie, twarz w stronę +Z, promień głowy = 1 ---

const ROLE = {stale: 0, futro: 1, ciemne: 2, pyszczek: 3, palto: 4, czapka: 5, otok: 6} as const
type Role = keyof typeof ROLE
/** 0 zawsze, 1-7 uszy, 8-15 czapki, 16 siedzi, 17 stoi */
const hatPart = (kind: number): number => 8 + kind

class Doll extends Shape {
  readonly parts: number[] = []
  #code = 0

  /** Wszystko, co narysuje `draw`, należy do tej części ciała i do tej odmiany */
  part(role: Role, variant: number, draw: (s: this) => void): this {
    const before = this.#code
    this.#code = ROLE[role] + variant * 8
    draw(this)
    this.#code = before
    return this
  }

  override tri(a: Vec, b: Vec, c: Vec, color: string, glow = 0): this {
    super.tri(a, b, c, color, glow)
    this.parts.push(this.#code, this.#code, this.#code)
    return this
  }
}

const HEAD = 1.72
const DARK = '#1d1a20'
const PALE = '#ffffff'

/** Kopuła zwrócona do patrzącego: połowa kuli, bo druga połowa i tak jest w środku wagonu */
function dome(s: Doll, y: number, w: number, h: number, d: number, sides: number, rings: number, back = 0): void {
  const at = (i: number, k: number): Vec => {
    const a = (i / sides) * Math.PI * 2 + Math.PI / 2 - Math.PI / sides
    const t = (k / rings) * (Math.PI / 2)
    return [Math.cos(a) * w * Math.cos(t), y + Math.sin(a) * h * Math.cos(t), Math.sin(t) * d - back]
  }
  for (let k = 0; k < rings; k++)
    for (let i = 0; i < sides; i++) {
      if (k === rings - 1) s.tri(at(i, k), at(i + 1, k), at(i, rings), PALE)
      else s.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), PALE)
    }
}

/** Uszy, rogi, kolce i czapki: te same dla popiersia i dla całej postaci */
function details(s: Doll, near: boolean): void {
  const y = HEAD
  const pair = (draw: (e: number) => void): void => {
    draw(1)
    draw(-1)
  }
  /** Trójkąt, który widać z obu stron */
  const leaf = (a: Vec, b: Vec, c: Vec): void => void s.tri(a, b, c, PALE).tri(a, c, b, PALE)
  /** Stożek o trzech ścianach: ucho, róg, kolec */
  const horn = (x: number, py: number, z: number, r: number, tip: Vec): void => {
    const ring: Vec[] = [
      [x + r, py, z + r * 0.5],
      [x - r, py, z + r * 0.5],
      [x, py, z - r * 0.8]
    ]
    for (let i = 0; i < 3; i++) s.tri(ring[(i + 1) % 3]!, ring[i]!, tip, PALE).tri(ring[i]!, ring[(i + 1) % 3]!, tip, PALE)
  }
  s.part('ciemne', 1, () => pair(e => horn(e * 0.55, y + 0.62, 0.2, 0.34, [e * 0.82, y + 1.62, 0.12])))
  s.part('ciemne', 2, () =>
    pair(e => {
      const [x, q, z] = [e * 0.72, y + 0.78, 0.28]
      const n = near ? 6 : 4
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        const b = ((i + 1) / n) * Math.PI * 2
        s.tri(
          [x, q, z + 0.16],
          [x + Math.cos(a) * 0.36, q + Math.sin(a) * 0.36, z - 0.1],
          [x + Math.cos(b) * 0.36, q + Math.sin(b) * 0.36, z - 0.1],
          PALE
        )
      }
    })
  )
  s.part('stale', 3, () =>
    pair(e => {
      s.tri([e * 0.7, y + 0.42, 0.4], [e * 1.35, y + 0.62, 0.2], [e * 1.42, y + 1.18, 0.25], '#e9dcc0')
      s.tri([e * 1.35, y + 0.62, 0.2], [e * 0.7, y + 0.42, 0.4], [e * 1.42, y + 1.18, 0.25], '#e9dcc0')
      s.tri([e * 0.7, y + 0.42, 0.4], [e * 1.42, y + 1.18, 0.25], [e * 0.78, y + 0.74, 0.3], '#e9dcc0')
      s.tri([e * 1.42, y + 1.18, 0.25], [e * 0.7, y + 0.42, 0.4], [e * 0.78, y + 0.74, 0.3], '#e9dcc0')
    })
  )
  s.part('ciemne', 4, () => {
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.12 + i * 0.19)
      horn(Math.cos(a) * 0.82, y + Math.sin(a) * 0.72, 0.12, 0.26, [Math.cos(a) * 1.5, y + Math.sin(a) * 1.42, -0.05])
    }
  })
  s.part('futro', 5, () => pair(e => leaf([e * 0.2, y + 0.7, 0.3], [e * 0.95, y + 0.6, 0.3], [e * 0.6, y + 1.36, 0.3])))
  s.part('stale', 5, () => pair(e => s.box(e * 0.58, y + 0.82, 0.38, 0.32, 0.32, 0.12, DARK)))
  s.part('pyszczek', 6, () => {
    s.tri([-0.24, y - 0.18, 0.7], [0.24, y - 0.18, 0.7], [0, y - 0.42, 2.1], PALE)
    s.tri([0.24, y - 0.18, 0.7], [0, y + 0.06, 0.8], [0, y - 0.42, 2.1], PALE)
    s.tri([0, y + 0.06, 0.8], [-0.24, y - 0.18, 0.7], [0, y - 0.42, 2.1], PALE)
  })
  s.part('ciemne', 7, () => horn(0, y + 0.78, 0.25, 0.24, [0.12, y + 1.4, 0.1]))

  // Czapki
  const top = y + 0.42
  const ring = (r0: number, y0: number, r1: number, y1: number, z = 0.12): void => {
    const n = near ? 8 : 5
    const at = (i: number, r: number, h: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return [Math.cos(a) * r, h, Math.sin(a) * r * 0.86 + z]
    }
    for (let i = 0; i < n; i++) {
      s.tri(at(i + 1, r0, y0), at(i, r0, y0), at(i, r1, y1), PALE)
      if (r1 > 0.01) s.tri(at(i + 1, r0, y0), at(i, r1, y1), at(i + 1, r1, y1), PALE)
    }
  }
  s.part('czapka', hatPart(1), () => {
    ring(0.98, top, 0.72, top + 0.5)
    ring(0.72, top + 0.5, 0, top + 0.68)
  })
  s.part('otok', hatPart(1), () => {
    ring(1.03, top - 0.08, 1.0, top + 0.18)
    if (near) s.ico(0, top + 0.78, 0.12, 0.24, PALE)
  })
  s.part('czapka', hatPart(2), () => {
    ring(0.98, top, 0.84, top + 0.42)
    ring(0.84, top + 0.42, 0, top + 0.52)
    s.quad([-0.7, top, 0.7], [0.7, top, 0.7], [0.52, top - 0.04, 1.5], [-0.52, top - 0.04, 1.5], PALE)
    s.quad([-0.52, top - 0.04, 1.5], [0.52, top - 0.04, 1.5], [0.7, top, 0.7], [-0.7, top, 0.7], PALE)
  })
  s.part('stale', hatPart(3), () => {
    const straw = '#e8c56a'
    const n = near ? 8 : 6
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      const p = (t: number, r: number, h: number): Vec => [Math.cos(t) * r, h, Math.sin(t) * r * 0.9 + 0.1]
      s.quad(p(b, 1.65, top - 0.02), p(a, 1.65, top - 0.02), p(a, 0.85, top + 0.14), p(b, 0.85, top + 0.14), straw)
      s.quad(p(a, 1.65, top - 0.04), p(b, 1.65, top - 0.04), p(b, 0.6, top - 0.02), p(a, 0.6, top - 0.02), '#b08d3e')
      s.tri(p(b, 0.8, top + 0.52), p(a, 0.8, top + 0.52), [0, top + 0.62, 0.1], straw)
    }
  })
  s.part('otok', hatPart(3), () => ring(0.87, top + 0.1, 0.8, top + 0.53, 0.1))
  s.part('stale', hatPart(4), () => {
    const felt = '#2b2a33'
    const n = near ? 8 : 5
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      const p = (t: number, r: number, h: number): Vec => [Math.cos(t) * r, h, Math.sin(t) * r * 0.9 + 0.1]
      s.quad(p(b, 1.25, top + 0.02), p(a, 1.25, top + 0.02), p(a, 0.7, top + 0.1), p(b, 0.7, top + 0.1), felt)
      s.quad(p(b, 0.72, top + 0.34), p(a, 0.72, top + 0.34), p(a, 0.78, top + 1.15), p(b, 0.78, top + 1.15), felt)
      s.tri(p(b, 0.78, top + 1.15), p(a, 0.78, top + 1.15), [0, top + 1.15, 0.1], '#4a4854')
    }
  })
  s.part('czapka', hatPart(4), () => ring(0.75, top + 0.06, 0.74, top + 0.36, 0.1))
  s.part('czapka', hatPart(5), () => {
    ring(0.98, top + 0.1, 0.82, top + 0.6)
    ring(0.82, top + 0.6, 0, top + 0.68)
    pair(e => s.box(e * 0.95, y - 0.55, 0.25, 0.26, 1.05, 0.5, PALE))
  })
  s.part('otok', hatPart(5), () => ring(1.06, top - 0.06, 1.06, top + 0.3))
}

function face(s: Doll, near: boolean): void {
  const y = HEAD
  s.part('pyszczek', 0, () => {
    if (near) s.box(0, y - 0.62, 0.86, 0.86, 0.52, 0.5, PALE, {taper: 0.72, taperZ: 0.6})
    else {
      s.tri([-0.46, y - 0.12, 0.78], [-0.4, y - 0.62, 0.7], [0, y - 0.4, 1.14], PALE)
      s.tri([-0.4, y - 0.62, 0.7], [0.4, y - 0.62, 0.7], [0, y - 0.4, 1.14], PALE)
      s.tri([0.4, y - 0.62, 0.7], [0.46, y - 0.12, 0.78], [0, y - 0.4, 1.14], PALE)
      s.tri([0.46, y - 0.12, 0.78], [-0.46, y - 0.12, 0.78], [0, y - 0.4, 1.14], PALE)
    }
  })
  s.part('stale', 0, () => {
    if (near) s.box(0, y - 0.28, 1.02, 0.34, 0.2, 0.2, DARK, {taper: 0.8})
    for (const e of [-1, 1]) {
      const [x, z] = [e * 0.4, 0.9]
      s.quad([x - 0.15, y + 0.02, z], [x + 0.15, y + 0.02, z], [x + 0.14, y + 0.4, z - 0.1], [x - 0.14, y + 0.4, z - 0.1], DARK)
      if (near)
        s.quad(
          [x + 0.01, y + 0.24, z + 0.02],
          [x + 0.11, y + 0.24, z + 0.02],
          [x + 0.11, y + 0.36, z - 0.02],
          [x + 0.01, y + 0.36, z - 0.02],
          PALE
        )
    }
  })
}

/** Popiersie w oknie: ramiona, głowa i to, co na niej */
function bust(near: boolean): Doll {
  const s = new Doll()
  s.look({season: 'czysty'})
  s.part('palto', 0, () => {
    const [w, d] = [1.32, 0.62]
    s.quad([-w, 0, d], [w, 0, d], [0.74, 0.98, d * 0.7], [-0.74, 0.98, d * 0.7], PALE)
    s.quad([w, 0, d], [w, 0, -0.2], [0.74, 0.98, -0.2], [0.74, 0.98, d * 0.7], PALE)
    s.quad([-w, 0, -0.2], [-w, 0, d], [-0.74, 0.98, d * 0.7], [-0.74, 0.98, -0.2], PALE)
    s.quad([-0.74, 0.98, d * 0.7], [0.74, 0.98, d * 0.7], [0.74, 0.98, -0.2], [-0.74, 0.98, -0.2], PALE)
  })
  s.part('futro', 0, () => dome(s, HEAD, 1.02, 0.94, 0.94, near ? 10 : 7, near ? 3 : 2))
  face(s, near)
  details(s, near)
  return s
}

/** Z daleka zostaje sylwetka: ramiona, głowa, oczy, uszy albo czapka. Sto pełnych pociągów to wtedy tyle, co jeden dom. */
function dot(): Doll {
  const s = new Doll()
  s.look({season: 'czysty'})
  s.part('palto', 0, () => s.quad([-1.32, 0, 0.6], [1.32, 0, 0.6], [0.74, 0.98, 0.45], [-0.74, 0.98, 0.45], PALE))
  s.part('futro', 0, () => dome(s, HEAD, 1.02, 0.94, 0.94, 6, 2))
  s.part('pyszczek', 0, () => s.tri([-0.46, HEAD - 0.12, 0.9], [0, HEAD - 0.66, 0.9], [0.46, HEAD - 0.12, 0.9], PALE))
  s.part('stale', 0, () => {
    for (const e of [-0.4, 0.4])
      s.quad([e - 0.16, HEAD + 0.02, 0.98], [e + 0.16, HEAD + 0.02, 0.98], [e + 0.14, HEAD + 0.4, 0.9], [e - 0.14, HEAD + 0.4, 0.9], DARK)
  })
  for (const ears of [1, 2, 3, 4])
    s.part('ciemne', ears, () => {
      for (const e of [-1, 1]) {
        const [a, b]: Vec[] = [
          [e * 0.2, HEAD + 0.75, 0.3],
          [e * 0.95, HEAD + 0.5, 0.3]
        ] as [Vec, Vec]
        const tip: Vec = [e * 0.85, HEAD + (ears === 1 ? 1.6 : 1.2), 0.2]
        if (e > 0) s.tri(b!, tip, a!, PALE)
        else s.tri(a!, tip, b!, PALE)
      }
    })
  const top = HEAD + 0.36
  for (const hat of [1, 2, 3, 4, 5])
    s.part(hat === 3 || hat === 4 ? 'stale' : 'czapka', hatPart(hat), () => {
      const color = hat === 3 ? '#e8c56a' : hat === 4 ? '#2b2a33' : PALE
      const [wide, high] = hat === 3 ? [1.6, 0.6] : hat === 4 ? [0.85, 1.15] : [1.02, 0.66]
      s.quad([-wide, top, 0.7], [wide, top, 0.7], [0.7, top + high, 0.35], [-0.7, top + high, 0.35], color)
      s.quad([-0.7, top + high, 0.35], [0.7, top + high, 0.35], [0.6, top + high, -0.4], [-0.6, top + high, -0.4], color)
    })
  return s
}

/** Cała postać na otwartym pojeździe. Zero układu to siedzisko albo podłoga pod stopami, gdy stoi. */
function whole(near: boolean): Doll {
  const s = new Doll()
  s.look({season: 'czysty'})
  // Tułów od siedziska do szyi; głowa na tej samej wysokości co w oknie, plus długość pleców
  s.part('palto', 0, () => s.box(0, 0, -0.1, 1.9, 1.5, 1.15, PALE, {taper: 0.62, taperZ: 0.72}))
  const up = new Doll()
  up.look({season: 'czysty'})
  up.part('futro', 0, () => up.ico(0, HEAD, 0, 1, PALE, {detail: near ? 1 : 0}))
  face(up, near)
  details(up, near)
  const from = s.vertices
  s.add(up, 0, 0.62, 0)
  s.parts.length = from
  s.parts.push(...up.parts)
  s.part('palto', 0, () => {
    for (const e of [-1, 1]) s.box(e * 0.98, 0.42, 0.28, 0.42, 0.78, 0.62, PALE, {taper: 0.8})
  })
  s.part('ciemne', 16, () => {
    for (const e of [-1, 1]) {
      s.box(e * 0.42, -0.05, 0.75, 0.56, 0.5, 1.2, PALE)
      s.box(e * 0.42, -1.25, 1.16, 0.5, 1.3, 0.5, PALE, {bottom: true})
      s.box(e * 0.42, -1.45, 1.3, 0.56, 0.26, 0.8, PALE, {bottom: true})
    }
  })
  s.part('ciemne', 17, () => {
    for (const e of [-1, 1]) {
      s.box(e * 0.42, -1.6, 0, 0.6, 1.7, 0.62, PALE, {bottom: true})
      s.box(e * 0.42, -1.62, 0.18, 0.62, 0.26, 0.95, PALE, {bottom: true})
    }
  })
  return s
}

interface Dolls {
  bust: Doll
  whole: Doll
}
let still: Dolls | null = null
/** Popiersie z bliska, z daleka i sylwetka, potem cała postać z bliska i z daleka */
let baked: BufferGeometry[] | null = null

function bakeDoll(s: Doll): BufferGeometry {
  const g = s.build()
  g.setAttribute('part', new BufferAttribute(new Uint8Array(s.parts), 1))
  return g
}

/** Ile trójkątów ma popiersie z bliska i z daleka, do testów */
export const dollSize = (): number[] => [bust(true), bust(false), dot(), whole(true), whole(false)].map(s => s.vertices / 3)

const mix = (a: readonly number[], k: number): [number, number, number] => [a[0]! * k, a[1]! * k, a[2]! * k]

/** Dokłada zastygłego pasażera do zwykłej bryły: obrazki w sklepie i na stronie */
export function stillPassenger(out: Shape, p: Perch, pose: 0 | 1 | undefined, dx: number, seed: number): void {
  still ??= {bust: bust(true), whole: whole(true)}
  const s = pose === undefined ? still.bust : still.whole
  const who = faceOf(seed, false)
  const paint: Record<number, readonly [number, number, number]> = {
    1: rgb(who.fur),
    2: mix(rgb(who.fur), 0.5),
    3: rgb(who.muzzle),
    4: rgb(who.coat),
    5: rgb(who.cap),
    6: mix(rgb(who.cap), 1.7)
  }
  const [c, q] = [Math.cos(p.turn), Math.sin(p.turn)]
  for (let i = 0; i < s.vertices; i++) {
    const variant = s.parts[i]! >> 3
    if (variant && variant !== who.ears && variant !== hatPart(who.hat) && variant !== 16 + (pose ?? 0)) continue
    const [x, y, z] = [s.position[i * 3]!, s.position[i * 3 + 1]!, s.position[i * 3 + 2]!]
    const [nx, ny, nz] = [s.normal[i * 3]!, s.normal[i * 3 + 1]!, s.normal[i * 3 + 2]!]
    out.position.push(dx + p.x + (x * c + z * q) * p.r, p.y + y * p.r, p.z + (z * c - x * q) * p.r)
    out.normal.push(nx * c + nz * q, ny, nz * c - nx * q)
    out.color.push(...(paint[s.parts[i]! & 7] ?? [s.color[i * 3]!, s.color[i * 3 + 1]!, s.color[i * 3 + 2]!]))
    out.fx.push(140, 0, 0, s.fx[i * 4 + 3]!)
  }
}

// --- Rysowanie na żywo ---

const VERTEX = /* glsl */ `
attribute float part, code;
attribute vec4 spot, spin, who;
vec3 turnBy(vec3 v, vec4 q) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 unpack(float n) {
  vec3 c = vec3(floor(n / 65536.0), floor(mod(n, 65536.0) / 256.0), mod(n, 256.0)) / 255.0;
  return c * c;
}
`
const POSITION = /* glsl */ `
float variant = floor(part / 8.0);
float role = part - variant * 8.0;
float ears = mod(code, 8.0);
float hat = mod(floor(code / 8.0), 8.0);
float pose = mod(floor(code / 64.0), 2.0);
float phase = mod(floor(code / 128.0), 8.0);
float lit = mod(floor(code / 1024.0), 8.0) / 7.0;
bool here = variant < 0.5 || (variant < 8.0 && variant == ears) || (variant > 7.5 && variant < 16.0 && variant - 8.0 == hat) || variant - 16.0 == pose;
// Każdy rusza głową po swojemu: raz w lewo, raz w prawo, a czasem zerka na dłużej
float look = sin(uTime * (0.35 + phase * 0.05) + phase * 2.1);
look = sign(look) * smoothstep(0.35, 0.8, abs(look)) * 0.3;
vec3 own = transformed;
if (own.y > 1.0) own.x += look * max(0.0, own.z) * 0.8;
own.y += sin(uTime * 1.9 + phase * 1.7) * 0.045 * step(0.5, own.y);
transformed = here ? spot.xyz + turnBy(own * spot.w, spin) : spot.xyz;
`
const COLOR = /* glsl */ `
vec3 fur = unpack(who.x);
if (role == 1.0) vColor.rgb *= fur;
else if (role == 2.0) vColor.rgb *= fur * 0.5;
else if (role == 3.0) vColor.rgb *= unpack(who.w);
else if (role == 4.0) vColor.rgb *= unpack(who.y);
else if (role == 5.0) vColor.rgb *= unpack(who.z);
else if (role == 6.0) vColor.rgb *= min(vec3(1.0), unpack(who.z) * 1.7);
vFx.x = 0.505 + 0.115 * lit;
`

function material(): MeshStandardMaterial {
  const m = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.9, metalness: 0}))
  const world = m.onBeforeCompile
  m.onBeforeCompile = (shader, renderer) => {
    world.call(m, shader, renderer)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = turnBy(objectNormal, spin);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${POSITION}`)
      .replace('#include <project_vertex>', `${COLOR}\n#include <project_vertex>`)
  }
  m.customProgramCacheKey = () => 'pasazer'
  return m
}

/** Dane jednej kopii: nazwa w shaderze i ile liczb */
const FIELDS = [
  ['spot', 4],
  ['spin', 4],
  ['who', 4],
  ['code', 1]
] as const

class Bench {
  readonly mesh: Mesh<InstancedBufferGeometry>
  /** Bufor na jedną kopię, w kolejności FIELDS */
  readonly next = new Float32Array(FIELDS.reduce((sum, [, size]) => sum + size, 0))
  #lists: InstancedBufferAttribute[] = []
  n = 0

  constructor(source: BufferGeometry, look: MeshStandardMaterial) {
    const g = new InstancedBufferGeometry()
    for (const [name, a] of Object.entries(source.attributes)) g.setAttribute(name, a)
    this.mesh = new Mesh(g, look)
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.#grow(128)
  }

  #grow(room: number): void {
    const old = this.#lists
    this.#lists = FIELDS.map(([name, size], i) => {
      const a = new InstancedBufferAttribute(new Float32Array(room * size), size)
      if (old[i]) (a.array as Float32Array).set(old[i].array as Float32Array)
      a.setUsage(DynamicDrawUsage)
      this.mesh.geometry.setAttribute(name, a)
      return a
    })
    ;(this.mesh.geometry as {_maxInstanceCount?: number})._maxInstanceCount = undefined
  }

  push(): void {
    if (this.n >= this.#lists[0]!.count) this.#grow(this.#lists[0]!.count * 2)
    let at = 0
    for (const a of this.#lists) {
      const list = a.array as Float32Array
      for (let k = 0, to = this.n * a.itemSize; k < a.itemSize; k++) list[to++] = this.next[at++]!
    }
    this.n++
  }

  flush(): void {
    this.mesh.visible = this.n > 0
    this.mesh.geometry.instanceCount = this.n
    if (!this.n) return
    for (const a of this.#lists) {
      a.clearUpdateRanges()
      a.addUpdateRange(0, this.n * a.itemSize)
      a.needsUpdate = true
    }
  }
}

/** Człon, w którym siedzą ludzie, taki jaki stoi w tej klatce */
export interface Ride {
  matrix: Matrix4
  seats: readonly Seat[]
  /** Ilu ich jest; ułamek to ktoś, kto właśnie wsiada albo wysiada */
  people: number
  seed: number
  /** 0-1: pełno, więc nosy przy szybie */
  press: number
  /** 0-1: radość z kompletu, wszyscy podskakują */
  cheer: number
  /** Prąd w oświetleniu 0-1 */
  power: number
  /** Odległość kamery */
  away: number
}

/** Od tej odległości starcza prostsza bryła */
const NEAR = 15
/** A od tej sama sylwetka */
const FAR = 27
/** Dalej głowa ma mniej niż dwa piksele */
const GONE = 78

export class Podrozni {
  readonly #benches: Bench[]
  readonly #look = material()
  readonly #spin = new Quaternion()
  readonly #turned = new Quaternion()
  readonly #up = new Vector3(0, 1, 0)
  readonly #by = new Quaternion()
  readonly #faces = new Map<number, Float32Array>()
  #cold = false
  /** Na telefonie i z daleka głowy są odrobinę większe, bo inaczej zostałyby z nich dwa piksele */
  grow = 1

  constructor(scene: Object3D) {
    baked ??= [bust(true), bust(false), dot(), whole(true), whole(false)].map(bakeDoll)
    this.#benches = baked.map(g => new Bench(g, this.#look))
    for (const b of this.#benches) scene.add(b.mesh)
  }

  begin(): void {
    for (const b of this.#benches) b.n = 0
    const cold = env.snow.value > 0.3
    if (cold !== this.#cold) this.#faces.clear()
    this.#cold = cold
  }

  #face(seed: number): Float32Array {
    let made = this.#faces.get(seed)
    if (!made) {
      if (this.#faces.size > 4000) this.#faces.clear()
      const f = faceOf(seed, this.#cold)
      const code = f.ears + 8 * f.hat + 128 * (hash(seed, 2, 9) & 7)
      this.#faces.set(seed, (made = new Float32Array([pack(f.fur), pack(f.coat), pack(f.cap), pack(f.muzzle), code])))
    }
    return made
  }

  /** `side` to burta zwrócona do kamery: pasażera z okna widać tylko z tej strony, z której się patrzy */
  put(r: Ride, side: 1 | -1): void {
    if (r.away > GONE || r.people <= 0) return
    const e = r.matrix.elements
    const lod = r.away > FAR ? 2 : r.away > NEAR ? 1 : 0
    const n = Math.min(r.seats.length, Math.ceil(r.people))
    const far = Math.min(1.34, Math.max(1, 0.86 + r.away * 0.011) * this.grow)
    const scale = Math.hypot(e[0]!, e[1]!, e[2]!)
    this.#spin.setFromRotationMatrix(r.matrix)
    let turn = Number.NaN
    for (let i = 0; i < n; i++) {
      const seat = r.seats[i]!
      const p = side < 0 && seat.left ? seat.left : seat.right
      if (p.turn !== turn) {
        turn = p.turn
        this.#turned.copy(this.#spin).multiply(this.#by.setFromAxisAngle(this.#up, turn))
      }
      const bench = this.#benches[seat.pose === undefined ? lod : 3 + Math.min(1, lod)]!
      const d = bench.next
      const seed = r.seed * 131 + i
      const face = this.#face(seed)
      const pop = Math.min(1, r.people - i)
      // Wskakuje na miejsce z małym odbiciem
      const size = p.r * far * (pop < 1 ? pop * (2.2 - 1.2 * pop) : 1) * (1 + r.press * 0.05)
      const out = seat.left ? r.press * p.r * 0.16 * (p.turn ? -1 : 1) : 0
      const hop = r.cheer > 0 ? Math.abs(Math.sin(env.time.value * 9 + i * 1.7)) * p.r * 0.55 * r.cheer : 0
      const [x, y, z] = [p.x, p.y + hop, p.z + out]
      d[0] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!
      d[1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!
      d[2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!
      d[3] = size * scale
      d[4] = this.#turned.x
      d[5] = this.#turned.y
      d[6] = this.#turned.z
      d[7] = this.#turned.w
      d[8] = face[0]!
      d[9] = face[1]!
      d[10] = face[2]!
      d[11] = face[3]!
      d[12] = face[4]! + (seat.pose ? 64 : 0) + 1024 * Math.round(r.power * 7)
      bench.push()
    }
  }

  end(): void {
    for (const b of this.#benches) b.flush()
  }
}
