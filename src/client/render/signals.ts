import {Color, Euler, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {countDirs, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, opposite, tileKey} from '../../shared/geo.ts'
import {distanceToTile} from '../../shared/motion.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {type RailTrain, world} from '../world.ts'
import {WORLD} from './kit.ts'
import {levelOf} from './line.ts'
import {ARM_AT, glowDot, LENS_AT, lightSignal, LIGHTS, semaphoreArm, semaphoreMast} from './models/signals.ts'

/** Sygnalizatory widać z bliska, więc stawiamy je tylko w okolicy */
const REACH = 26
const MOST = 40
/** Światło zmienia się, gdy pociąg jest tyle pól przed nim */
const CLEAR_AT = 9
const GO = new Color('#4dff9a')
const STOP = new Color('#ff3d2e')

interface Signal {
  x: number
  y: number
  /** Dokąd jedzie pociąg, dla którego świeci */
  d: Dir
  wire: boolean
  spot: Vector3
  turn: number
  go: boolean
  /** 0 = ramię poziomo, 1 = podniesione */
  arm: number
}

/** Semafory przy stacjach i rozjazdach. Istnieją tylko na ekranie: pociągi prowadzi serwer. */
export class Signals {
  readonly #masts: InstancedMesh
  readonly #lights: InstancedMesh
  readonly #arms: InstancedMesh
  readonly #dots: InstancedMesh
  #list: Signal[] = []
  #at = {x: Infinity, y: Infinity}
  #stale = true
  #wait = 0
  readonly #matrix = new Matrix4()
  readonly #spin = new Quaternion()
  readonly #lean = new Euler()
  readonly #one = new Vector3(1, 1, 1)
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
    this.#dots = make(glowDot().build())
    this.#dots.castShadow = false
    const stale = (): void => void (this.#stale = true)
    for (const event of ['tiles', 'chunk', 'station', 'station-gone'] as const) world.on(event, stale)
  }

  update(dt: number, focusX: number, focusY: number): void {
    this.#wait -= dt
    const look = this.#wait <= 0
    if (look) {
      this.#wait = 0.25
      if (this.#stale || Math.hypot(focusX - this.#at.x, focusY - this.#at.y) > 8) this.#survey(Math.round(focusX), Math.round(focusY))
      for (const s of this.#list) s.go = coming(s)
    }
    let moving = look
    for (const s of this.#list) {
      const target = s.go ? 1 : 0
      if (s.arm === target) continue
      moving = true
      s.arm += Math.max(-dt * 3.2, Math.min(dt * 1.6, target - s.arm))
      if (Math.abs(s.arm - target) < 0.004) s.arm = target
    }
    if (moving) this.#draw()
  }

  /** Szuka rozjazdów i stacji i stawia przed nimi sygnalizatory po prawej stronie toru */
  #survey(cx: number, cy: number): void {
    this.#at = {x: cx, y: cy}
    this.#stale = false
    const old = new Map(this.#list.map(s => [tileKey(s.x, s.y) * 8 + s.d, s]))
    const list: Signal[] = []
    const guard = (x: number, y: number, steps: number): void => {
      for (const d of dirsOf(world.rail(x, y))) {
        // Idziemy od chronionego miejsca na zewnątrz, aż trafi się prosty kawałek toru
        let [px, py, out] = [x, y, d]
        for (let i = 1; i <= steps + 2; i++) {
          px += DX[out]
          py += DY[out]
          const mask = world.rail(px, py)
          if (countDirs(mask) !== 2 || !hasDir(mask, opposite(out))) break
          const next = dirsOf(mask).find(o => o !== opposite(out))!
          if (i >= steps && next === out && free(px, py, opposite(out))) {
            const way = opposite(out)
            if (!list.some(s => s.d === way && Math.hypot(s.x - px, s.y - py) < 5)) {
              const s = old.get(tileKey(px, py) * 8 + way) ?? signal(px, py, way)
              // Po elektryfikacji semafor ustępuje miejsca światłom, ale zachowuje swoje wskazanie
              s.wire = world.wire(px, py) !== 0
              list.push(s)
            }
            break
          }
          out = next
        }
      }
    }
    for (let y = cy - REACH; y <= cy + REACH; y++)
      for (let x = cx - REACH; x <= cx + REACH; x++) if (countDirs(world.rail(x, y)) > 2 && list.length < MOST) guard(x, y, 2)
    for (const s of world.stations.values())
      if (s.layer === 'rail' && s.level > 1 && Math.abs(s.x - cx) < REACH && Math.abs(s.y - cy) < REACH && list.length < MOST)
        guard(s.x, s.y, 3)
    this.#list = list.slice(0, MOST)
  }

  #draw(): void {
    let [lights, masts, dots] = [0, 0, 0]
    for (const s of this.#list) {
      const [cos, sin] = [Math.cos(s.turn), Math.sin(s.turn)]
      const at = ([x, y, z]: readonly [number, number, number]): Vector3 =>
        this.#point.set(s.spot.x + x * cos + z * sin, s.spot.y + y, s.spot.z - x * sin + z * cos)
      const plain = (): Quaternion => this.#spin.setFromEuler(this.#lean.set(0, s.turn, 0, 'YXZ'))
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
      this.#dots.setMatrixAt(dots, this.#matrix.compose(at(s.wire ? (go ? LIGHTS.go : LIGHTS.stop) : LENS_AT), plain(), this.#one))
      this.#dots.setColorAt(dots++, go ? GO : STOP)
    }
    for (const [mesh, n] of [
      [this.#lights, lights],
      [this.#masts, masts],
      [this.#arms, masts],
      [this.#dots, dots]
    ] as const) {
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    }
    if (this.#dots.instanceColor) this.#dots.instanceColor.needsUpdate = true
  }
}

/** Czy obok toru zmieści się słup: bez drogi, wody, skały i peronu */
function free(x: number, y: number, way: Dir): boolean {
  if (!isBuildable(world.kind(x, y)) || world.road(x, y) || world.tram(x, y)) return false
  const [sx, sy] = [x - Math.sign(DY[way]), y + Math.sign(DX[way])]
  for (const s of world.stations.values()) if (Math.abs(s.x - x) < 3 && Math.abs(s.y - y) < 3) return false
  return !world.rail(sx, sy) && !world.road(sx, sy)
}

function signal(x: number, y: number, d: Dir): Signal {
  const l = Math.hypot(DX[d], DY[d])
  const [ux, uy] = [DX[d] / l, DY[d] / l]
  const side = isDiagonal(d) ? 0.44 : 0.46
  // Trochę przed środkiem pola, bo na środku stoi słup trakcji
  return {
    x,
    y,
    d,
    wire: world.wire(x, y) !== 0,
    spot: new Vector3(x + 0.5 - ux * 0.27 - uy * side, levelOf(x, y), y + 0.5 - uy * 0.27 + ux * side),
    turn: Math.atan2(-ux, -uy),
    go: false,
    arm: 0
  }
}

/** Czy nadjeżdża pociąg, który minie sygnalizator we właściwą stronę */
function coming(s: Signal): boolean {
  for (const t of world.moving.values()) if (heads(t, s)) return true
  return false
}

function heads({motion: m}: RailTrain, s: Signal): boolean {
  if (Math.abs(m.x - s.x) > 60 || Math.abs(m.y - s.y) > 60 || (m.v <= 0 && m.target <= 0)) return false
  let {x, y} = m
  for (let i = 0; i < m.dirs.length; i++) {
    if (x === s.x && y === s.y && m.dirs[i] === s.d) return i >= m.seg && distanceToTile(m, i) < CLEAR_AT
    x += DX[m.dirs[i]!]
    y += DY[m.dirs[i]!]
  }
  return false
}
