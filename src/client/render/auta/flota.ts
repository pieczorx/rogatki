import {
  type BufferGeometry,
  Color,
  EqualDepth,
  GreaterDepth,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  type Scene,
  ShaderMaterial,
  type Sprite,
  Vector3
} from 'three'
import {isWater} from '../../../shared/worldgen.ts'
import {ui} from '../../state.ts'
import {type ParkedAuto, world} from '../../world.ts'
import type {Frame} from '../diorama.ts'
import {env} from '../env.ts'
import {Shape, type Vec, WORLD} from '../kit.ts'
import {label, setLabel, sizeLabel} from '../labels.ts'
import {type Lamp, lamps} from '../lamps.ts'
import {levelAt} from '../line.ts'
import type {Puffs} from '../puffs.ts'
import {ASPHALT} from '../streets.ts'
import {autoModel} from './index.ts'

const FAR = 62
const LIT = 34
const NAMES = 10
const NAME_REACH = 8

interface Size {
  front: number
  back: number
  half: number
  tall: number
}

/** Wszystkie auta jednego rodzaju i koloru to jedno rysowanie */
interface Batch {
  mesh: InstancedMesh
  size: Size
  count: number
  room: number
}

/** To, czego nie ma w wiadomościach: skąd auto jedzie na ekranie i jak się buja */
interface Look {
  tx: number
  ty: number
  /** Ile sekund temu przyszła ostatnia wieść */
  quiet: number
  y: number | null
  pitch: number
  roll: number
  v: number
  dust: number
  beam: Lamp
  glow: Lamp
}

const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const LONG = new Vector3(1, 0, 0)
const RED = new Color('#ff3b28')
const BLUE = new Color('#3f7dff')
const AMBER = new Color('#ffa31f')
const MOST_DOTS = 400

/**
 * Własne auto za domem świeci żółtą sylwetką, tak samo jak postać (chars/cast.ts): najpierw głębokość, potem kolor,
 * a całość liczona pół pola bliżej, żeby dach nie prześwitywał przez własną maskę.
 */
const trace = (paint: boolean): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: {tone: {value: new Color('#ffcf33').multiplyScalar(1.1)}},
    vertexShader: /* glsl */ `
void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * seen;
  vec4 closer = projectionMatrix * (seen + vec4(0.0, 0.0, 0.55, 0.0));
  gl_Position.z = closer.z / closer.w * gl_Position.w;
}
`,
    fragmentShader: /* glsl */ `
uniform vec3 tone;
void main() {
  gl_FragColor = vec4(tone, 0.72);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
    transparent: true,
    colorWrite: paint,
    depthWrite: !paint,
    depthFunc: paint ? EqualDepth : GreaterDepth
  })

const measure = (s: Shape): Size => {
  const out = {front: 0.1, back: -0.1, half: 0.05, tall: 0.1}
  for (let i = 0; i < s.position.length; i += 3) {
    out.front = Math.max(out.front, s.position[i]!)
    out.back = Math.min(out.back, s.position[i]!)
    out.tall = Math.max(out.tall, s.position[i + 1]!)
    out.half = Math.max(out.half, Math.abs(s.position[i + 2]!))
  }
  return out
}

const dot = (): BufferGeometry =>
  new Shape().as({neon: 1, season: 'czysty'}, q => q.box(0, -0.5, 0, 1, 1, 1, '#ffffff', {bottom: true})).build()

export const shortTurn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Wysokość jezdni albo trawy pod kołem */
const under = (x: number, y: number, angle: number): number => {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  if (world.road(tx, ty) || isWater(world.kind(tx, ty))) return levelAt(x, y, angle) + ASPHALT
  return world.ground(x, y)
}

/** Prawdziwe auta: zaparkowane, prowadzone przez graczy, radiowozy i kurierzy. Ruch uliczny z tła rysuje traffic.ts. */
export class Flota {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #batches = new Map<string, Batch>()
  readonly #looks = new Map<number, Look>()
  readonly #dots: InstancedMesh
  readonly #names: Sprite[] = []
  readonly #traces: readonly Mesh[]
  #dot = 0
  #hose: Mesh | null = null
  /** Auto, w którym siedzi gracz: prowadzi je kierowca z cechy/auta.ts, więc tutaj nikt go nie wygładza */
  mine: number | null = null
  /** Z oczu kierowcy maska zostaje, ale reflektor świeci zza szyby */
  inside = false
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #q = new Quaternion()
  readonly #tilt = new Quaternion()

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.#dots = new InstancedMesh(dot(), WORLD, MOST_DOTS)
    this.#dots.frustumCulled = false
    this.#dots.setColorAt(0, RED)
    this.#dots.count = 0
    scene.add(this.#dots)
    this.#traces = [false, true].map((paint, i) => {
      const mesh = new Mesh(this.#dots.geometry, trace(paint))
      mesh.renderOrder = 90 + i
      mesh.matrixAutoUpdate = mesh.frustumCulled = mesh.visible = false
      scene.add(mesh)
      return mesh
    })
    world.on('auto-gone', id => this.#looks.delete(id))
  }

  /** Ile rodzajów aut jest teraz na scenie; do zdjęć i testów */
  get count(): {auta: number; rysowania: number} {
    let shown = 0
    for (const b of this.#batches.values()) shown += b.count
    return {auta: shown, rysowania: this.#batches.size}
  }

  #batch(type: string, color: string): Batch {
    const key = `${type}|${color}`
    let b = this.#batches.get(key)
    if (b) return b
    const shape = autoModel(type, color)
    b = {mesh: this.#mesh(shape.build(), 8), size: measure(shape), count: 0, room: 8}
    this.#batches.set(key, b)
    return b
  }

  #mesh(geometry: BufferGeometry, room: number): InstancedMesh {
    const mesh = new InstancedMesh(geometry, WORLD, room)
    mesh.castShadow = mesh.receiveShadow = true
    // Kopie leżą w całej okolicy, a pudełko do odrzucania liczyłoby się tylko z pierwszej
    mesh.frustumCulled = false
    this.#scene.add(mesh)
    return mesh
  }

  sizeOf(type: string, color: string): Size {
    return this.#batch(type, color).size
  }

  /** Wysokość podwozia, do kamery i efektów */
  heightOf(id: number): number {
    return this.#looks.get(id)?.y ?? 0
  }

  #look(a: ParkedAuto): Look {
    let l = this.#looks.get(a.info.id)
    if (l) return l
    l = {
      tx: a.tx,
      ty: a.ty,
      quiet: 9,
      y: null,
      pitch: 0,
      roll: 0,
      v: 0,
      dust: 0,
      beam: {x: 0, z: 0, r: 4.6, color: '#ffe8bd', power: 1.15, angle: 0, cone: 0.4},
      glow: {x: 0, z: 0, r: 4.2, color: '#3f7dff', power: 1.7}
    }
    this.#looks.set(a.info.id, l)
    return l
  }

  update(f: Frame): void {
    const {dt} = f
    for (const b of this.#batches.values()) b.count = 0
    for (const mesh of this.#traces) mesh.visible = false
    this.#dot = 0
    const near: {a: ParkedAuto; far: number; top: number}[] = []
    for (const a of world.autos.values()) {
      const l = this.#look(a)
      if (a.info.id !== this.mine) this.#follow(a, l, dt)
      // Kto jedzie, tego ludzik jedzie z nim, choć go nie widać
      if (a.info.driver?.kind === 'gracz') {
        const w = world.players.get(a.info.driver.id)
        if (w) [w.x, w.y, w.tx, w.ty] = [a.x, a.y, a.x, a.y]
      }
      const far = Math.hypot(a.x - f.x, a.y - f.y)
      if (far > FAR) continue
      const size = this.#draw(a, l, far, f)
      if (far < NAME_REACH && a.info.owner && (a.info.id !== ui.me?.auto || !ui.eyes)) near.push({a, far, top: l.y! + size.tall})
    }
    for (const b of this.#batches.values()) {
      b.mesh.count = b.count
      b.mesh.visible = b.count > 0
      b.mesh.instanceMatrix.needsUpdate = true
    }
    this.#dots.count = this.#dot
    this.#dots.visible = this.#dot > 0
    this.#dots.instanceMatrix.needsUpdate = true
    if (this.#dots.instanceColor) this.#dots.instanceColor.needsUpdate = true
    this.#tags(near, f)
  }

  /** Między wieściami auto jedzie dalej tam, dokąd jechało, a różnica rozchodzi się po trochu */
  #follow(a: ParkedAuto, l: Look, dt: number): void {
    if (a.tx !== l.tx || a.ty !== l.ty) l.quiet = 0
    else l.quiet += dt
    if (l.quiet > 0.35) a.v = 0
    if (a.v) {
      a.tx += Math.cos(a.tangle) * a.v * dt
      a.ty += Math.sin(a.tangle) * a.v * dt
    }
    l.tx = a.tx
    l.ty = a.ty
    const ease = 1 - Math.exp(-dt * 9)
    a.x += (a.tx - a.x) * ease
    a.y += (a.ty - a.y) * ease
    a.angle += shortTurn(a.angle, a.tangle) * (1 - Math.exp(-dt * 8))
  }

  #draw(a: ParkedAuto, l: Look, far: number, f: Frame): Size {
    const b = this.#batch(a.info.type, a.info.color)
    const {size} = b
    const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
    const {dt} = f
    if (l.y === null || a.v || a.info.driver || Math.abs(l.pitch) > 9) {
      const [front, back] = [under(a.x + c * 0.18, a.y + s * 0.18, a.angle), under(a.x - c * 0.18, a.y - s * 0.18, a.angle)]
      const [right, left] = [under(a.x - s * 0.1, a.y + c * 0.1, a.angle), under(a.x + s * 0.1, a.y - c * 0.1, a.angle)]
      const y = (front + back) / 2
      const pitch = Math.atan2(front - back, 0.36)
      const roll = Math.atan2(left - right, 0.2) * 0.7
      // Krawężnik i nasyp to dla resorów łagodny skłon, a nie schodek
      const k = l.y === null ? 1 : Math.min(1, dt * 14)
      const bump = a.v && !world.road(Math.floor(a.x), Math.floor(a.y)) ? Math.sin(f.now / 38) * Math.min(0.012, Math.abs(a.v) * 0.004) : 0
      l.y = (l.y ?? y) + (y + bump - (l.y ?? y)) * k
      // Przy ruszaniu maska idzie w górę, a przy hamowaniu nurkuje
      const nose = dt ? Math.max(-0.05, Math.min(0.05, ((a.v - l.v) / dt) * 0.006)) : 0
      l.pitch += (pitch + nose - l.pitch) * Math.min(1, dt * 9)
      l.roll += (roll - l.roll) * Math.min(1, dt * 9)
    }
    const braking = a.v < l.v - dt * 2.5
    l.v += (a.v - l.v) * Math.min(1, dt * 12)
    if (b.count >= b.room) this.#grow(b)
    this.#q.setFromAxisAngle(UP, -a.angle)
    this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, l.pitch)).multiply(this.#tilt.setFromAxisAngle(LONG, l.roll))
    this.#m.compose(this.#at.set(a.x, l.y!, a.y), this.#q, this.#size.set(1, 1, 1))
    b.mesh.setMatrixAt(b.count++, this.#m)
    if (a.info.id === ui.me?.auto && ui.view !== 'oczy')
      for (const mesh of this.#traces) {
        mesh.geometry = b.mesh.geometry
        mesh.matrix.copy(this.#m)
        mesh.matrixWorldNeedsUpdate = mesh.visible = true
      }

    const put = (along: number, up: number, side: number, w: number, h: number, d: number, color: Color): void =>
      this.#light(a, l.y! + up + along * Math.sin(l.pitch), along, side, w, h, d, color)
    const {siren, alarm, driver} = a.info
    if (siren) {
      const left = Math.floor(f.now / 130) % 2 === 0
      for (const m of [-1, 1])
        if (left === m > 0) put(-0.02, size.tall + 0.012, m * size.half * 0.45, 0.06, 0.045, size.half * 0.62, m > 0 ? BLUE : RED)
      l.glow.x = a.x
      l.glow.z = a.y
      l.glow.color = left ? '#3f7dff' : '#ff3b28'
      if (far < 44) lamps.flash(l.glow)
    }
    if (far > LIT) return size
    if (alarm && Math.floor(f.now / 260) % 2 === 0)
      for (const m of [-1, 1])
        for (const at of [size.front - 0.02, size.back + 0.02]) put(at, 0.13, m * size.half * 0.9, 0.04, 0.03, 0.02, AMBER)
    if (!driver) return size
    if (braking || (Math.abs(a.v) < 0.1 && env.night.value > 0.12))
      for (const m of [-1, 1]) put(size.back - 0.002, 0.13, m * size.half * 0.72, 0.012, 0.034, 0.05, RED)
    if (env.night.value > 0.12) {
      l.beam.x = a.x + c * size.front * 0.9
      l.beam.z = a.y + s * size.front * 0.9
      l.beam.angle = a.angle
      lamps.flash(l.beam)
    }
    l.dust += Math.abs(a.v) * dt
    if (l.dust > 0.42 && far < 26) {
      l.dust = 0
      const [tx, ty] = [Math.floor(a.x), Math.floor(a.y)]
      // Kurzy się tylko to, co nie jest porządną drogą
      if (Math.abs(a.v) > 1.6 && (!world.road(tx, ty) || world.surface(tx, ty) === 0 || world.surface(tx, ty) === 2))
        this.#puffs.add(a.x + c * size.back, l.y! + 0.05, a.y + s * size.back, {
          color: env.snow.value > 0.4 ? '#f2f5f8' : '#cdb994',
          size: 0.09,
          grow: 1.8,
          life: 0.7,
          vy: 0.3,
          vx: -c * 0.4,
          vz: -s * 0.4
        })
    }
    return size
  }

  #light(a: ParkedAuto, y: number, along: number, side: number, w: number, h: number, d: number, color: Color): void {
    if (this.#dot >= MOST_DOTS) return
    const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
    this.#q.setFromAxisAngle(UP, -a.angle)
    this.#m.compose(this.#at.set(a.x + c * along - s * side, y, a.y + s * along + c * side), this.#q, this.#size.set(w, h, d))
    this.#dots.setMatrixAt(this.#dot, this.#m)
    this.#dots.setColorAt(this.#dot++, color)
  }

  #grow(b: Batch): void {
    const {mesh} = b
    b.room *= 2
    b.mesh = this.#mesh(mesh.geometry, b.room)
    for (let i = 0; i < b.count; i++) {
      mesh.getMatrixAt(i, this.#m)
      b.mesh.setMatrixAt(i, this.#m)
    }
    this.#scene.remove(mesh)
    mesh.dispose()
  }

  /** Czyje to auto: tylko nad najbliższymi, bo parking pełen nazwisk to książka telefoniczna */
  #tags(near: {a: ParkedAuto; far: number; top: number}[], f: Frame): void {
    near.sort((m, n) => m.far - n.far)
    const shown = ui.tool ? 0 : Math.min(NAMES, near.length)
    for (let i = 0; i < shown; i++) {
      const {a, top} = near[i]!
      const {driver, ownerName, plate} = a.info
      const inside = driver?.kind === 'gracz' ? world.players.get(driver.id)?.info.name : undefined
      const text = driver && !inside ? plate : `${inside ?? ownerName}  ${plate}`
      let tag = this.#names[i]
      if (!tag) {
        tag = label(text, 'gracz')
        this.#names.push(tag)
        this.#scene.add(tag)
      }
      setLabel(tag, text, 'gracz')
      sizeLabel(tag, f.grow * 0.8)
      tag.position.set(a.x, top + 0.2 * f.grow, a.y)
      tag.visible = true
    }
    for (let i = shown; i < this.#names.length; i++) this.#names[i]!.visible = false
  }

  /** Wąż od dystrybutora do wlewu; null = odwieszony */
  hose(from: {x: number; y: number; z: number} | null, a: ParkedAuto | undefined, color = '#23262e'): void {
    if (this.#hose) {
      this.#scene.remove(this.#hose)
      this.#hose.geometry.dispose()
      this.#hose = null
    }
    if (!from || !a) return
    const size = this.sizeOf(a.info.type, a.info.color)
    const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
    // Wlew jest z tyłu, po stronie bliższej dystrybutorowi
    const m = (from.x - a.x) * -s + (from.z - a.y) * c > 0 ? 1 : -1
    const to = {
      x: a.x + c * size.back * 0.55 - s * m * size.half,
      y: this.heightOf(a.info.id) + size.tall * 0.5,
      z: a.y + s * size.back * 0.55 + c * m * size.half
    }
    const points: Vec[] = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      points.push([from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 0.12, from.z + (to.z - from.z) * t])
    }
    const shape = new Shape().look({season: 'czysty', gloss: 0.3})
    shape.tube(points, 0.014, color, {sides: 6})
    this.#hose = new Mesh(shape.build(), WORLD)
    this.#hose.castShadow = true
    this.#scene.add(this.#hose)
  }
}
