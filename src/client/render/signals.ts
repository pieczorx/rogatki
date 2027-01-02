import {Color, Euler, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {type Dir, DX, DY, isDiagonal} from '../../shared/geo.ts'
import type {SignalInfo} from '../../shared/protocol.ts'
import {jest} from '../../shared/sekrety/daty.ts'
import {signalKey} from '../../shared/semafory.ts'
import {world} from '../world.ts'
import {env} from './env.ts'
import {WORLD} from './kit.ts'
import {type Lamp, lamps} from './lamps.ts'
import {levelOf} from './line.ts'
import {scena} from './sekrety/podpowiedzi.ts'
import {ARM_AT, directionSign, glowDot, LENS_AT, lightSignal, LIGHTS, semaphoreArm, semaphoreMast} from './models/signals.ts'

/** Semafory widać z bliska, więc rysujemy je tylko w okolicy */
const REACH = 38
const MOST = 120
const GO = new Color('#4dff9a')
const STOP = new Color('#ff3d2e')
const DISCO = ['#ff3d2e', '#ffc83d', '#4dff9a', '#45a7ff', '#ff5ad0'].map(c => new Color(c))
/** Pierwszego kwietnia maszty są różowe; światła i ramiona zostają, jakie były, bo sygnał musi być czytelny */
const ROZ = new Color('#ff6fb5')
const ZWYKLE = new Color('#ffffff')

interface Signal {
  key: number
  x: number
  y: number
  /** Pod drutem stoi sygnalizator świetlny, na zwykłym torze stary semafor z ramieniem */
  wire: boolean
  /** Znak kierunku: nie ma ani świateł, ani ramienia */
  strzalka: boolean
  spot: Vector3
  turn: number
  go: boolean
  /** 0 = ramię poziomo, 1 = podniesione */
  arm: number
  lamp: Lamp
}

/** Gdzie przy polu stoi semafor i w którą stronę świeci: zawsze po prawej ręce nadjeżdżającego maszynisty */
export function signalSpot(x: number, y: number, d: Dir): {x: number; y: number; z: number; turn: number} {
  const l = Math.hypot(DX[d], DY[d])
  const [ux, uy] = [DX[d] / l, DY[d] / l]
  const side = isDiagonal(d) ? 0.44 : 0.46
  // Trochę przed środkiem pola, bo na środku stoi słup trakcji
  return {x: x + 0.5 - ux * 0.27 - uy * side, y: levelOf(x, y), z: y + 0.5 - uy * 0.27 + ux * side, turn: Math.atan2(-ux, -uy)}
}

/** Prawdziwe semafory z serwera: ramiona chodzą, a światła zmieniają się na żywo */
export class Signals {
  readonly #masts: InstancedMesh
  readonly #lights: InstancedMesh
  readonly #arms: InstancedMesh
  readonly #dots: InstancedMesh
  readonly #arrows: InstancedMesh
  readonly #known = new Map<number, Signal>()
  #list: Signal[] = []
  #at = {x: Infinity, y: Infinity}
  #stale = true
  #mrugal = false
  #rozowe = false
  readonly #matrix = new Matrix4()
  readonly #spin = new Quaternion()
  readonly #lean = new Euler()
  readonly #one = new Vector3(1, 1, 1)
  readonly #big = new Vector3(1.5, 1.5, 1.5)
  readonly #point = new Vector3()

  constructor(scene: Scene) {
    const make = (g: ReturnType<ReturnType<typeof lightSignal>['build']>): InstancedMesh => {
      const mesh = new InstancedMesh(g, WORLD, MOST)
      mesh.count = 0
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    }
    this.#lights = make(lightSignal().build())
    this.#masts = make(semaphoreMast().build())
    this.#arms = make(semaphoreArm().build())
    this.#arrows = make(directionSign().build())
    this.#dots = make(glowDot().build())
    this.#dots.castShadow = false
    world.on('signal', s => this.#put(s))
    world.on('signal-gone', s => {
      this.#stale = this.#known.delete(signalKey(s.x, s.y, s.dir)) || this.#stale
    })
    // Pod nowym drutem staje nowszy model
    world.on('tiles', tiles => {
      for (const p of tiles) for (let d: Dir = 0; d < 8; d++) this.#rewire(p.x, p.y, d as Dir)
    })
  }

  #put(info: SignalInfo): void {
    const key = signalKey(info.x, info.y, info.dir)
    const old = this.#known.get(key)
    if (old && old.strzalka === (info.strzalka === true)) {
      old.go = !info.red
      return
    }
    const {x, y, z, turn} = signalSpot(info.x, info.y, info.dir)
    this.#known.set(key, {
      key,
      x: info.x,
      y: info.y,
      wire: world.wire(info.x, info.y) !== 0,
      strzalka: info.strzalka === true,
      spot: new Vector3(x, y, z),
      turn,
      go: !info.red,
      arm: info.red ? 0 : 1,
      lamp: {x: x + Math.sin(turn) * 0.45, z: z + Math.cos(turn) * 0.45, r: 1.15, color: '#ff3d2e', power: 1.5}
    })
    this.#stale = true
  }

  #rewire(x: number, y: number, d: Dir): void {
    const s = this.#known.get(signalKey(x, y, d))
    if (!s) return
    s.wire = world.wire(x, y) !== 0
    this.#stale = true
  }

  update(dt: number, focusX: number, focusY: number): void {
    // Po piorunie światła mrugają, więc rysuje się je co klatkę i jeszcze raz na koniec
    let moving = this.#stale || scena.dyskoteka.size > 0 || this.#mrugal
    this.#mrugal = scena.dyskoteka.size > 0
    if (jest('prima', world.now) !== this.#rozowe) this.#maluj()
    if (this.#stale || Math.hypot(focusX - this.#at.x, focusY - this.#at.y) > 6) {
      this.#at = {x: focusX, y: focusY}
      this.#stale = false
      moving = true
      const far = (s: Signal): number => Math.hypot(s.x - focusX, s.y - focusY)
      this.#list = [...this.#known.values()]
        .filter(s => far(s) < REACH)
        .toSorted((a, b) => far(a) - far(b))
        .slice(0, MOST)
    }
    const night = env.night.value > 0.02
    for (const s of this.#list) {
      const target = s.go ? 1 : 0
      if (s.arm !== target) {
        moving = true
        s.arm += Math.max(-dt * 3.2, Math.min(dt * 1.6, target - s.arm))
        if (Math.abs(s.arm - target) < 0.004) s.arm = target
      }
      if (!night || s.strzalka) continue
      s.lamp.color = s.arm > 0.5 ? '#3dff90' : '#ff3d2e'
      lamps.flash(s.lamp)
    }
    if (moving) this.#draw()
  }

  #maluj(): void {
    this.#rozowe = !this.#rozowe
    for (const mesh of [this.#lights, this.#masts, this.#arrows]) {
      for (let i = 0; i < MOST; i++) mesh.setColorAt(i, this.#rozowe ? ROZ : ZWYKLE)
      mesh.instanceColor!.needsUpdate = true
    }
  }

  #draw(): void {
    let [lights, masts, dots, arrows] = [0, 0, 0, 0]
    for (const s of this.#list) {
      const [cos, sin] = [Math.cos(s.turn), Math.sin(s.turn)]
      const at = ([x, y, z]: readonly [number, number, number]): Vector3 =>
        this.#point.set(s.spot.x + x * cos + z * sin, s.spot.y + y, s.spot.z - x * sin + z * cos)
      const plain = (): Quaternion => this.#spin.setFromEuler(this.#lean.set(0, s.turn, 0, 'YXZ'))
      if (s.strzalka) {
        this.#arrows.setMatrixAt(arrows++, this.#matrix.compose(s.spot, plain(), this.#one))
        continue
      }
      if (s.wire) this.#lights.setMatrixAt(lights++, this.#matrix.compose(s.spot, plain(), this.#one))
      else {
        this.#masts.setMatrixAt(masts, this.#matrix.compose(s.spot, plain(), this.#one))
        // Ramię przeskakuje ponad cel i odbija, jak prawdziwe na sprężynie
        const swing = s.arm * 0.8 + Math.sin(s.arm * Math.PI) * 0.12
        this.#arms.setMatrixAt(
          masts++,
          this.#matrix.compose(at(ARM_AT), this.#spin.setFromEuler(this.#lean.set(0, s.turn, swing, 'YXZ')), this.#one)
        )
      }
      const go = s.arm > 0.5
      this.#dots.setMatrixAt(dots, this.#matrix.compose(at(s.wire ? (go ? LIGHTS.go : LIGHTS.stop) : LENS_AT), plain(), this.#big))
      // Maszynista słucha serwera, a nie żarówki, więc mrugać może tylko kolor
      const disco = scena.dyskoteka.has(s.key)
      this.#dots.setColorAt(dots++, disco ? DISCO[Math.floor(performance.now() / 180) % DISCO.length]! : go ? GO : STOP)
    }
    for (const [mesh, n] of [
      [this.#lights, lights],
      [this.#masts, masts],
      [this.#arms, masts],
      [this.#arrows, arrows],
      [this.#dots, dots]
    ] as const) {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    }
    if (this.#dots.instanceColor) this.#dots.instanceColor.needsUpdate = true
  }
}
