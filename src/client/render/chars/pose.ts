import {B, BONES, PARENT} from './bones.ts'

/** Na kość: obrót (x, y, z), przesunięcie w setnych pola (x, y, z), skala (x, y, z) */
export const CHANNELS = 9
export const POSE = BONES * CHANNELS

const REST = new Float32Array(POSE)
for (let b = 0; b < BONES; b++) REST.fill(1, b * CHANNELS + 6, b * CHANNELS + 9)
for (const hidden of [B.LIDS, B.GAPE]) REST.fill(0, hidden * CHANNELS + 6, hidden * CHANNELS + 9)

export type Side = 1 | -1

/** Poza: animacje ustawiają w niej kąty, a szkielet zamienia ją na macierze. Lewa strona ciała to +1. */
export class Pose {
  readonly v = new Float32Array(REST)
  /** O ile ręka odstaje w spoczynku; dodaje się do każdej zwisającej ręki */
  rest = 0.1

  reset(rest = 0.1): this {
    this.v.set(REST)
    this.rest = rest
    return this
  }

  copy(p: Pose): void {
    this.v.set(p.v)
    this.rest = p.rest
  }

  /** Miesza poprzednią pozę z tą: 0 = tamta, 1 = ta */
  from(p: Pose, t: number): void {
    const {v} = this
    for (let i = 0; i < POSE; i++) v[i] = p.v[i]! + (v[i]! - p.v[i]!) * t
  }

  /** To samo, ale tylko dla wybranych kości */
  take(p: Pose, bones: readonly number[], t: number): void {
    for (const b of bones) for (let i = b * CHANNELS; i < (b + 1) * CHANNELS; i++) this.v[i]! += (p.v[i]! - this.v[i]!) * t
  }

  turn(bone: number, x: number, y = 0, z = 0): this {
    const i = bone * CHANNELS
    this.v[i] = x
    this.v[i + 1] = y
    this.v[i + 2] = z
    return this
  }

  add(bone: number, x: number, y = 0, z = 0): this {
    const i = bone * CHANNELS
    this.v[i]! += x
    this.v[i + 1]! += y
    this.v[i + 2]! += z
    return this
  }

  shift(bone: number, x: number, y: number, z = 0): this {
    const i = bone * CHANNELS + 3
    this.v[i]! += x
    this.v[i + 1]! += y
    this.v[i + 2]! += z
    return this
  }

  size(bone: number, x: number, y = x, z = x): this {
    const i = bone * CHANNELS + 6
    this.v[i] = x
    this.v[i + 1] = y
    this.v[i + 2] = z
    return this
  }

  /** Zgniatanie z zachowaniem objętości: k > 0 rozciąga w górę */
  squash(bone: number, k: number): this {
    return this.size(bone, 1 - k * 0.5, 1 + k, 1 - k * 0.5)
  }

  /**
   * Ręka: `fwd` w przód, `out` w bok (π/2 = poziomo, π = do góry), `bend` zgięcie łokcia do przodu,
   * `lift` zgięcie w płaszczyźnie wymachu bocznego, `turn` skręt całości wokół pionu (dodatni do środka).
   */
  arm(side: Side, fwd: number, out = 0, bend = 0, lift = 0, turn = 0): this {
    const a = side > 0 ? B.ARM_L : B.ARM_R
    const away = out + this.rest * Math.max(0, 1 - Math.abs(fwd) * 0.8)
    this.turn(a, -fwd, -turn * side, away * side)
    return this.turn(a + 1, -bend, 0, lift * side)
  }

  leg(side: Side, fwd: number, out = 0, foot = 0): this {
    const l = side > 0 ? B.LEG_L : B.LEG_R
    this.turn(l, -fwd, 0, out * side)
    return this.turn(l + 1, foot)
  }
}

// --- Szkielet ---

/** Macierze kości ostatnio policzonej postaci: wiersze [r r r t] na kość, w świecie. Do doczepiania rekwizytów. */
export const joint = new Float32Array(BONES * 12)

export interface Place {
  x: number
  y: number
  z: number
  /** Kierunek patrzenia: 0 = +Z, π/2 = +X */
  yaw: number
  /** Pochylenie i przechył całości, np. na rowerze */
  pitch?: number
  roll?: number
  scale?: number
}

const root = new Float32Array(12)

/** Obrót Y·X·Z ze skalą i przesunięciem, zapisany wierszami */
export function matrix(
  out: Float32Array,
  at: number,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  sx = 1,
  sy = sx,
  sz = sx
): void {
  // Większość kości stoi w miejscu, a sinus kosztuje więcej niż porównanie
  const cx = rx ? Math.cos(rx) : 1
  const nx = rx ? Math.sin(rx) : 0
  const cy = ry ? Math.cos(ry) : 1
  const ny = ry ? Math.sin(ry) : 0
  const cz = rz ? Math.cos(rz) : 1
  const nz = rz ? Math.sin(rz) : 0
  out[at] = (cy * cz + ny * nx * nz) * sx
  out[at + 1] = (ny * nx * cz - cy * nz) * sy
  out[at + 2] = ny * cx * sz
  out[at + 3] = x
  out[at + 4] = cx * nz * sx
  out[at + 5] = cx * cz * sy
  out[at + 6] = -nx * sz
  out[at + 7] = y
  out[at + 8] = (cy * nx * nz - ny * cz) * sx
  out[at + 9] = (ny * nz + cy * nx * cz) * sy
  out[at + 10] = cy * cx * sz
  out[at + 11] = z
}

/** c = a · b dla macierzy 3×4 zapisanych wierszami */
export function multiply(out: Float32Array, o: number, a: Float32Array, i: number, b: Float32Array, j: number): void {
  for (let r = 0; r < 12; r += 4) {
    const a0 = a[i + r]!
    const a1 = a[i + r + 1]!
    const a2 = a[i + r + 2]!
    const a3 = a[i + r + 3]!
    out[o + r] = a0 * b[j]! + a1 * b[j + 4]! + a2 * b[j + 8]!
    out[o + r + 1] = a0 * b[j + 1]! + a1 * b[j + 5]! + a2 * b[j + 9]!
    out[o + r + 2] = a0 * b[j + 2]! + a1 * b[j + 6]! + a2 * b[j + 10]!
    out[o + r + 3] = a0 * b[j + 3]! + a1 * b[j + 7]! + a2 * b[j + 11]! + a3
  }
}

const local = new Float32Array(12)

/** Kości twarzy, uszu i czapki; z daleka wystarczy, że jadą razem z głową */
const DETAIL = new Set<number>([B.EAR_L, B.EAR_R, B.EYES, B.PUPILS, B.BROW_L, B.BROW_R, B.MOUTH, B.HAT, B.SPIN, B.SPIN2, B.CAPE2, B.TAIL3, B.FINGERS_L, B.FINGERS_R])

/**
 * Liczy macierze wszystkich kości i wpisuje je do tekstury teatru od miejsca `at`.
 * `far` pomija drobiazgi, których z daleka nie widać. `parents` to szkielet: u człowieka kucyk wisi na głowie.
 */
export function rig(data: Float32Array, at: number, pivot: Float32Array, pose: Pose, place: Place, far = false, parents = PARENT): void {
  const {v} = pose
  matrix(root, 0, place.x, place.y, place.z, place.pitch ?? 0, place.yaw, place.roll ?? 0, place.scale ?? 1)
  for (let b = 0; b < BONES; b++) {
    const o = b * 12
    const s = at + o
    const p = parents[b]!
    if (far && DETAIL.has(b)) {
      // Kość w spoczynku ma tę samą macierz skóry co rodzic
      data.copyWithin(s, at + p * 12, at + p * 12 + 12)
      joint.copyWithin(o, p * 12, p * 12 + 12)
      continue
    }
    const c = b * CHANNELS
    const sx = v[c + 6]!
    const sy = v[c + 7]!
    const sz = v[c + 8]!
    if (sx === 0 && sy === 0) {
      data.fill(0, s, s + 12)
      joint.fill(0, o, o + 12)
      continue
    }
    const q = b * 3
    const px = pivot[q]!
    const py = pivot[q + 1]!
    const pz = pivot[q + 2]!
    const w = p * 3
    const dx = p < 0 ? px : px - pivot[w]!
    const dy = p < 0 ? py : py - pivot[w + 1]!
    const dz = p < 0 ? pz : pz - pivot[w + 2]!
    matrix(local, 0, dx + v[c + 3]! * 0.01, dy + v[c + 4]! * 0.01, dz + v[c + 5]! * 0.01, v[c]!, v[c + 1]!, v[c + 2]!, sx, sy, sz)
    if (p < 0) multiply(joint, o, root, 0, local, 0)
    else multiply(joint, o, joint, p * 12, local, 0)
    for (let r = 0; r < 12; r += 4) {
      const m0 = joint[o + r]!
      const m1 = joint[o + r + 1]!
      const m2 = joint[o + r + 2]!
      data[s + r] = m0
      data[s + r + 1] = m1
      data[s + r + 2] = m2
      data[s + r + 3] = joint[o + r + 3]! - m0 * px - m1 * py - m2 * pz
    }
  }
}

/** Punkt świata na kości: `offset` liczony od jej stawu, w polach */
export function pointOn(bone: number, x: number, y: number, z: number): [number, number, number] {
  const o = bone * 12
  return [
    joint[o]! * x + joint[o + 1]! * y + joint[o + 2]! * z + joint[o + 3]!,
    joint[o + 4]! * x + joint[o + 5]! * y + joint[o + 6]! * z + joint[o + 7]!,
    joint[o + 8]! * x + joint[o + 9]! * y + joint[o + 10]! * z + joint[o + 11]!
  ]
}
