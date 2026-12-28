import {Color, Euler, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {world} from '../world.ts'
import {Shape, WORLD} from './kit.ts'

const MOST = 60
/** Szczątki leżą mniej więcej tyle, ile trwa sprzątanie */
const LIFE = 26

interface Bit {
  pool: InstancedMesh
  at: Vector3
  way: Vector3
  turn: Euler
  spin: number
  age: number
  size: number
  color: Color
}

/** Blacha, zestaw kołowy i zderzak: z tego składa się każdy pociąg, a po kraksie widać to najlepiej */
const plate = (): Shape =>
  new Shape()
    .look({season: 'czysty', gloss: 0.4})
    .box(-0.05, 0, 0, 0.16, 0.012, 0.13, '#ffffff', {bottom: true, taper: 0.8})
    .box(0.06, 0.004, 0.03, 0.1, 0.012, 0.09, '#d8dbe2', {bottom: true})
const wheels = (): Shape => {
  const s = new Shape().look({season: 'czysty', gloss: 0.3})
  s.barrel(0, 0, 0, 0.014, 0.32, '#8d97a5', {along: 'z', sides: 6})
  for (const z of [-0.13, 0.13]) s.barrel(0, 0, z, 0.075, 0.025, '#4d5566', {along: 'z', sides: 10, cap: '#8d97a5'})
  return s
}
const buffer = (): Shape =>
  new Shape()
    .look({season: 'czysty', gloss: 0.3})
    .barrel(0, 0, 0, 0.022, 0.12, '#33363f', {sides: 7})
    .barrel(0.065, 0, 0, 0.05, 0.014, '#c3c9d2', {sides: 9})

/** Szczątki po kraksie: lecą, odbijają się i leżą, aż ktoś posprząta */
export class Scrap {
  readonly #pools: InstancedMesh[]
  readonly #bits: Bit[] = []
  readonly #matrix = new Matrix4()
  readonly #spin = new Quaternion()
  readonly #size = new Vector3()

  constructor(scene: Scene) {
    this.#pools = [plate(), wheels(), buffer()].map(s => {
      const mesh = new InstancedMesh(s.build(), WORLD, MOST)
      mesh.setColorAt(0, new Color('#fff'))
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
      return mesh
    })
  }

  /** `tones` to kolory rozbitych pociągów */
  throw(x: number, y: number, z: number, force: number, tones: readonly string[]): void {
    const count = Math.round(10 + force * 1.6)
    for (let i = 0; i < count; i++) {
      const pool = this.#pools[i % 5 === 0 ? 1 : i % 7 === 0 ? 2 : 0]!
      const a = Math.random() * Math.PI * 2
      const v = (0.6 + Math.random()) * (1 + force * 0.09)
      if (this.#bits.length >= MOST) this.#bits.shift()
      this.#bits.push({
        pool,
        at: new Vector3(x, y, z),
        way: new Vector3(Math.cos(a) * v, 2 + Math.random() * (1.6 + force * 0.12), Math.sin(a) * v),
        turn: new Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        spin: (Math.random() - 0.5) * 18,
        age: 0,
        size: 0.8 + Math.random() * 0.6,
        color: new Color(pool === this.#pools[0] ? tones[i % tones.length]! : '#ffffff')
      })
    }
  }

  update(dt: number): void {
    // Po ostatnim szczątku jeszcze jedna klatka, żeby zniknął też z ekranu
    if (!this.#bits.length && this.#pools.every(p => p.count === 0)) return
    for (const p of this.#pools) p.count = 0
    for (let i = this.#bits.length - 1; i >= 0; i--) {
      const b = this.#bits[i]!
      b.age += dt
      if (b.age > LIFE) {
        this.#bits.splice(i, 1)
        continue
      }
      if (b.spin) this.#fly(b, dt)
      const n = b.pool.count++
      this.#size.setScalar(b.size * Math.min(1, (LIFE - b.age) * 1.5))
      b.pool.setMatrixAt(n, this.#matrix.compose(b.at, this.#spin.setFromEuler(b.turn), this.#size))
      b.pool.setColorAt(n, b.color)
    }
    for (const p of this.#pools) {
      p.instanceMatrix.needsUpdate = true
      p.instanceColor!.needsUpdate = true
    }
  }

  #fly(b: Bit, dt: number): void {
    b.way.y -= 9 * dt
    b.at.addScaledVector(b.way, dt)
    b.turn.x += b.spin * dt
    b.turn.z += b.spin * 0.6 * dt
    const floor = world.ground(b.at.x, b.at.z) + 0.03
    if (b.at.y >= floor) return
    b.at.y = floor
    b.way.multiplyScalar(0.5)
    b.way.y *= -0.6
    b.spin *= 0.5
    if (b.way.y > 0.35) return
    // Koniec podskoków: blacha kładzie się płasko, a koła stają na obręczach
    const round = b.pool === this.#pools[1]
    b.spin = 0
    b.turn.set(0, b.turn.y, round ? 0 : (Math.random() - 0.5) * 0.3)
    if (round) b.at.y += 0.04
  }
}
