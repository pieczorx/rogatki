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
import {autoType} from '../../../shared/catalog/auta.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import {drogaPod} from '../../../shared/drogi.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import type {AutoInfo} from '../../../shared/protocol.ts'
import {footing} from '../../../shared/jazda.ts'
import {isWater} from '../../../shared/worldgen.ts'
import {wBaku} from '../../ladowanie.ts'
import {ui, wheel} from '../../state.ts'
import {type ParkedAuto, world} from '../../world.ts'
import {jezdnia} from '../autobusy.ts'
import type {Frame} from '../diorama.ts'
import {env} from '../env.ts'
import {Shape, type Vec, WORLD} from '../kit.ts'
import {label, setLabel, sizeLabel} from '../labels.ts'
import {type Lamp, lamps} from '../lamps.ts'
import {levelAt} from '../line.ts'
import type {Puffs} from '../puffs.ts'
import {scena} from '../sekrety/podpowiedzi.ts'
import {ASPHALT} from '../streets.ts'
import {autoModel, autoModelFar, autoOff, headroom, isOpen, lampyStop, maSkrzydla, seatSpot, wheelModel, type WheelSpot, wheelSpots} from './index.ts'

const FAR = 62
const LIT = 34
/** Dotąd widać klamki i kręcące się koła, dalej wystarcza sylwetka */
const DETAIL = 20
/** Nowy model to kilka milisekund pracy, więc parking pełen różnych aut wchodzi po kilka na klatkę */
const BUILDS = 3
/** Rozstaw osi, z którego widać, jak mocno skręcone są koła cudzego auta */
const AXLES = 0.34
const NAMES = 10
const NAME_REACH = 8

export interface Size {
  front: number
  back: number
  half: number
  tall: number
}

/** Wszystkie auta jednego rodzaju i koloru to jedno rysowanie */
interface Batch {
  mesh: InstancedMesh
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
  /** Miejsce, w którym zmierzono wysokość */
  sx: number
  sy: number
  pitch: number
  roll: number
  v: number
  dust: number
  angle: number
  /** O ile obróciły się koła i jak są skręcone */
  spin: number
  steer: number
  beam: Lamp
  glow: Lamp
}

interface Hose {
  mesh: Mesh
  meter: Sprite
  stand: number
  /** Gdzie stało auto, gdy wąż powstał */
  x: number
  y: number
  /** Kiedy było ostatnio potrzebne; zegar klatki */
  seen: number
}
/** Kolor węża przy każdym paliwie; benzyna ma czarny */
export const KABEL = {prad: '#f08a1c', wodor: '#3f9fc7'} as const

const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const LONG = new Vector3(1, 0, 0)
const RED = new Color('#ff3b28')
const BLUE = new Color('#3f7dff')
const AMBER = new Color('#ffa31f')
const COFA = new Color('#fff6e2')
/** Tak blisko trzeba podejść, żeby auto z drzwiami do góry otworzyło się na powitanie */
const WITA = 1.15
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

const sizes = new Map<string, Size>()
export function sizeOf(type: string): Size {
  let size = sizes.get(type)
  if (!size) sizes.set(type, (size = measure(autoModelFar(type, autoType(type).colors[0]!))))
  return size
}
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

/** Czy zderzak ma tam na czym stać */
const mozeStac = (a: ParkedAuto, x: number, y: number): boolean => a.z > 0.03 || footing(world, x, y) !== 'stop'

/** Teslunia po spotkaniu z pociągiem: czarna, dopóki ktoś jej nie naprawi */
const SADZA = '#211d1c'
const okopcone = ({plonie, szkoda}: AutoInfo): boolean => plonie !== undefined || szkoda?.przez === 'teslunia'

export const shortTurn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Wysokość jezdni albo trawy pod kołem */
export const podKolem = (x: number, y: number, angle: number, z: number): number => {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  if (z > 0.03) return (world.spis.stopy(x, y, z, 0.4, 0.2) ?? z) + ASPHALT
  // Skośny most zahacza o rogi pól, na których samego mostu nie ma, więc na wodzie liczy się pomost, a nie pole
  if (isWater(world.kind(tx, ty))) return world.ground(x, y)
  const q = drogaPod(world, x, y)
  return q ? levelAt(x, y, angle, q.x, q.y) + jezdnia.rise(x, y) + ASPHALT : world.ground(x, y)
}

/** Kto traci więcej prędkości na sekundę, ten hamuje, a nie tylko toczy się bez gazu */
const HAMUJE = 2.8
/** Co świeci z tyłu: stop tylko przy hamowaniu, także na wstecznym, a białe światło przy cofaniu */
export const tylne = (v: number, zwalnia: number): 'stop' | 'cofa' | null =>
  Math.abs(v) > 0.05 && zwalnia * Math.sign(v) > HAMUJE ? 'stop' : v < -0.05 ? 'cofa' : null

/** Wąż od dystrybutora albo ładowarki do wlewu; `h` to wysokość podwozia */
export function kabel(
  from: {x: number; y: number; z: number},
  a: {x: number; y: number; angle: number},
  h: number,
  size: Size,
  color: string
): Mesh {
  const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
  // Wlew jest z tyłu, po stronie bliższej dystrybutorowi
  const m = (from.x - a.x) * -s + (from.z - a.y) * c > 0 ? 1 : -1
  const to = {
    x: a.x + c * size.back * 0.55 - s * m * size.half,
    y: h + size.tall * 0.5,
    z: a.y + s * size.back * 0.55 + c * m * size.half
  }
  const points: Vec[] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    points.push([from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 0.12, from.z + (to.z - from.z) * t])
  }
  const shape = new Shape().look({season: 'czysty', gloss: 0.3})
  shape.tube(points, 0.014, color, {sides: 6})
  const mesh = new Mesh(shape.build(), WORLD)
  mesh.castShadow = true
  return mesh
}

/** Prawdziwe auta: zaparkowane, prowadzone przez graczy, radiowozy i kurierzy. Ruch uliczny z tła rysuje traffic.ts. */
export class Flota {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #batches = new Map<string, Batch>()
  readonly #wheels = new Map<string, Batch & {spots: readonly WheelSpot[]}>()
  #builds = 0
  readonly #looks = new Map<number, Look>()
  readonly #dots: InstancedMesh
  readonly #names: Sprite[] = []
  readonly #traces: readonly Mesh[]
  #dot = 0
  /** Węże i liczniki przy dystrybutorach, według numeru auta */
  readonly #hoses = new Map<number, Hose>()
  /** Auto, w którym siedzi gracz: prowadzi je kierowca z cechy/auta.ts, więc tutaj nikt go nie wygładza */
  mine: number | null = null
  /** Jak mocno skręcone są jego koła, -1..1 */
  steer = 0
  /** Czy trzyma nogę na hamulcu: o własnym aucie wie to kierowca, a o cudzym mówi tylko prędkość */
  hamulec = false
  /** Gdzie stoi gracz; podaje to ten, kto prowadzi postać */
  self: {readonly x: number; readonly y: number} | null = null
  /** Rozkołysany pokład promu; podaje go ten, kto rysuje statki */
  poklad: (statek: number) => Matrix4 | null = () => null
  readonly #m = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #q = new Quaternion()
  readonly #tilt = new Quaternion()
  readonly #part = new Matrix4()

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

  /** Null, gdy w tej klatce powstało już dość nowych modeli */
  #batch(type: string, color: string, close: boolean, lit: boolean, otwarte: boolean): Batch | null {
    const key = `${type}|${color}|${close}|${lit}|${otwarte}`
    const old = this.#batches.get(key)
    if (old || this.#builds >= BUILDS) return old ?? null
    this.#builds++
    const shape = close ? autoModel(type, color, false, otwarte) : autoModelFar(type, color)
    const b = {mesh: this.#mesh((lit ? shape : autoOff(shape)).build(), 8), count: 0, room: 8}
    this.#batches.set(key, b)
    return b
  }

  /** Koła tego auta; `#m` to już jego miejsce w świecie */
  #roll(type: string, l: Look): void {
    let b = this.#wheels.get(type)
    if (!b) this.#wheels.set(type, (b = {mesh: this.#mesh(wheelModel(type).build(), 16), spots: wheelSpots(type), count: 0, room: 16}))
    for (const w of b.spots) {
      if (b.count >= b.room) this.#grow(b)
      const flip = w.z < 0
      this.#q.setFromAxisAngle(UP, (w.x > 0 ? -l.steer : 0) + (flip ? Math.PI : 0))
      this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, (flip ? l.spin : -l.spin) / w.r))
      const k = w.r / b.spots[0]!.r
      this.#part.compose(this.#at.set(w.x, w.y, w.z), this.#q, this.#size.set(k, k, k)).premultiply(this.#m)
      b.mesh.setMatrixAt(b.count++, this.#part)
    }
  }

  #mesh(geometry: BufferGeometry, room: number): InstancedMesh {
    const mesh = new InstancedMesh(geometry, WORLD, room)
    mesh.castShadow = mesh.receiveShadow = true
    // Kopie leżą w całej okolicy, a pudełko do odrzucania liczyłoby się tylko z pierwszej
    mesh.frustumCulled = false
    this.#scene.add(mesh)
    return mesh
  }

  /** Wysokość podwozia, do kamery i efektów */
  heightOf(id: number): number {
    return this.#looks.get(id)?.y ?? 0
  }

  /** Głowa kierowcy (`n` = 0) i osoby obok w aucie bez dachu; null, gdy z zewnątrz i tak nikogo nie widać */
  head(id: number, n: number): {x: number; y: number; z: number; angle: number; roof: number} | null {
    const a = world.autos.get(id)
    const y = this.#looks.get(id)?.y
    if (!a || y == null || n > 1 || !isOpen(a.info.type)) return null
    const [along, up, side] = seatSpot(a.info.type)
    const [c, s, z] = [Math.cos(a.angle), Math.sin(a.angle), n ? -side : side]
    return {x: a.x + c * along - s * z, y: a.y + s * along + c * z, z: y + up, angle: a.angle, roof: y + headroom(a.info.type)}
  }

  #look(a: ParkedAuto): Look {
    let l = this.#looks.get(a.info.id)
    if (l) return l
    l = {
      tx: a.tx,
      ty: a.ty,
      quiet: 9,
      y: null,
      sx: a.x,
      sy: a.y,
      pitch: 0,
      roll: 0,
      v: 0,
      dust: 0,
      angle: a.angle,
      spin: 0,
      steer: 0,
      beam: {x: 0, z: 0, r: 4.6, color: '#ffe8bd', power: 1.15, angle: 0, cone: 0.4},
      glow: {x: 0, z: 0, r: 4.2, color: '#3f7dff', power: 1.7}
    }
    this.#looks.set(a.info.id, l)
    return l
  }

  /** Auto, które w tej klatce już się przesunęło */
  #podwiezione: number | null = null

  /**
   * Przesuwa auto, zanim ustawi się kamera pasażera. Inaczej kamera stałaby tam, gdzie auto było klatkę temu, a przy dużej
   * prędkości to ćwierć jego długości, więc z fotela widać byłoby dach od środka.
   */
  podwiez(a: ParkedAuto, dt: number): void {
    if (a.info.prom) return
    this.#follow(a, this.#look(a), dt)
    this.#podwiezione = a.info.id
  }

  update(f: Frame): void {
    const {dt} = f
    this.#builds = 0
    for (const all of [this.#batches, this.#wheels]) for (const b of all.values()) b.count = 0
    for (const mesh of this.#traces) mesh.visible = false
    this.#dot = 0
    const near: {a: ParkedAuto; far: number; top: number}[] = []
    for (const a of world.autos.values()) {
      const l = this.#look(a)
      if (a.info.id === this.#podwiezione) this.#podwiezione = null
      else if (a.info.id !== this.mine && !a.info.prom) this.#follow(a, l, dt)
      // Kto jedzie, tego ludzik jedzie z nim, choć go nie widać
      if (a.info.driver?.kind === 'gracz') {
        const w = world.players.get(a.info.driver.id)
        if (w) [w.x, w.y, w.z, w.tx, w.ty] = [a.x, a.y, a.z, a.x, a.y]
      }
      const far = Math.hypot(a.x - f.x, a.y - f.y)
      if (far > FAR) continue
      if (scena.ukryte.has(a.info.id)) continue
      const size = this.#draw(a, l, far, f)
      // Na kablu auto wisi także puste i pełne, bo dopóki stoi, dopóty nikt inny się tu nie podłączy
      const stand = a.info.lad?.stand ?? (a.info.fuel < 1 ? (a.info.id === this.mine ? wheel.pump : a.info.tank) : null)
      if (stand && far < LIT && Math.abs(a.v) < 0.3) this.#fill(a, stand, f)
      if (far < NAME_REACH && a.info.owner && (a.info.id !== ui.me?.auto || !ui.eyes)) near.push({a, far, top: l.y! + size.tall})
    }
    for (const all of [this.#batches, this.#wheels])
      for (const b of all.values()) {
        b.mesh.count = b.count
        b.mesh.visible = b.count > 0
        b.mesh.instanceMatrix.needsUpdate = true
      }
    this.#dots.count = this.#dot
    this.#dots.visible = this.#dot > 0
    this.#dots.instanceMatrix.needsUpdate = true
    if (this.#dots.instanceColor) this.#dots.instanceColor.needsUpdate = true
    this.#tags(near, f)
    for (const [id, h] of this.#hoses) if (h.seen !== f.now) this.#unhook(id, h)
  }

  /** Między wieściami auto jedzie dalej tam, dokąd jechało, a różnica rozchodzi się po trochu */
  #follow(a: ParkedAuto, l: Look, dt: number): void {
    if (a.tx !== l.tx || a.ty !== l.ty) l.quiet = 0
    else l.quiet += dt
    if (l.quiet > 0.35) a.v = 0
    if (a.v) {
      const [c, s] = [Math.cos(a.tangle), Math.sin(a.tangle)]
      const {front, back} = sizeOf(a.info.type)
      const nos = a.v > 0 ? front : back
      const [x, y] = [a.tx + c * a.v * dt, a.ty + s * a.v * dt]
      // Kierowca już uderzył w ścianę, tylko wieść o tym jeszcze leci: do niej auto czeka przed domem, a nie w środku
      if (mozeStac(a, x + c * nos, y + s * nos)) [a.tx, a.ty] = [x, y]
      else a.v = 0
    }
    l.tx = a.tx
    l.ty = a.ty
    const ease = 1 - Math.exp(-dt * 9)
    const {x, y} = a
    a.x += (a.tx - a.x) * ease
    a.y += (a.ty - a.y) * ease
    a.z = world.spis.krok(x, y, a.z, a.x, a.y, 0.4, 0.3) ?? world.spis.osiadz(a.x, a.y, a.z)
    a.angle += shortTurn(a.angle, a.tangle) * (1 - Math.exp(-dt * 8))
  }

  #draw(a: ParkedAuto, l: Look, far: number, f: Frame): Size {
    const {type, driver} = a.info
    const color = okopcone(a.info) ? SADZA : a.info.color
    const size = sizeOf(type)
    const {self} = this
    const wita = !driver && maSkrzydla(type) && self !== null && ui.me?.auto == null && Math.hypot(a.x - self.x, a.y - self.y) < WITA
    const b = this.#batch(type, color, far < DETAIL, driver !== null, wita)
    const [c, s] = [Math.cos(a.angle), Math.sin(a.angle)]
    const {dt} = f
    const {prom} = a.info
    const statek = prom && world.statki.get(prom.statek)
    const poklad = statek && this.poklad(prom.statek)
    if (poklad) {
      this.#m.makeRotationY(-prom.a).setPosition(prom.u, statekType(statek.info.type).poklad!.h, prom.v).premultiply(poklad)
      l.y = this.#m.elements[13]!
      l.pitch = l.roll = 0
    } else if (l.y === null || a.v || a.info.driver || a.x !== l.sx || a.y !== l.sy) {
      // Puste auto też zmienia miejsce, gdy ktoś je przestawi, a ze starą wysokością schowałoby się pod ziemię
      const [front, back] = [podKolem(a.x + c * 0.18, a.y + s * 0.18, a.angle, a.z), podKolem(a.x - c * 0.18, a.y - s * 0.18, a.angle, a.z)]
      const [right, left] = [podKolem(a.x - s * 0.1, a.y + c * 0.1, a.angle, a.z), podKolem(a.x + s * 0.1, a.y - c * 0.1, a.angle, a.z)]
      const y = (front + back) / 2
      const pitch = Math.atan2(front - back, 0.36)
      const roll = Math.atan2(left - right, 0.2) * 0.7
      // Krawężnik i nasyp to dla resorów łagodny skłon, a nie schodek
      const k = l.y === null || Math.hypot(a.x - l.sx, a.y - l.sy) > 1.5 ? 1 : Math.min(1, dt * 14)
      l.sx = a.x
      l.sy = a.y
      const bump = a.v && !drogaPod(world, a.x, a.y) ? Math.sin(f.now / 38) * Math.min(0.012, Math.abs(a.v) * 0.004) : 0
      l.y = (l.y ?? y) + (y + bump - (l.y ?? y)) * k
      // Przy ruszaniu maska idzie w górę, a przy hamowaniu nurkuje
      const nose = dt ? Math.max(-0.05, Math.min(0.05, ((a.v - l.v) / dt) * 0.006)) : 0
      l.pitch += (pitch + nose - l.pitch) * Math.min(1, dt * 9)
      l.roll += (roll - l.roll) * Math.min(1, dt * 9)
    }
    if (dt) {
      const turn = Math.atan((shortTurn(l.angle, a.angle) / dt / Math.max(0.6, Math.abs(a.v))) * AXLES) * Math.sign(a.v || 1)
      const want = a.info.id === this.mine ? this.steer * 0.5 : Math.max(-0.5, Math.min(0.5, turn))
      l.steer += (want - l.steer) * Math.min(1, dt * 10)
      l.angle = a.angle
      l.spin += a.v * dt
    }
    const moje = a.info.id === this.mine
    const swieci = moje && this.hamulec && Math.abs(a.v) > 0.05 ? 'stop' : tylne(a.v, moje ? 0 : (l.v - a.v) * 12)
    l.v += (a.v - l.v) * Math.min(1, dt * 12)
    if (!poklad) {
      this.#q.setFromAxisAngle(UP, -a.angle - (scena.obrot.get(a.info.id) ?? 0))
      this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, l.pitch)).multiply(this.#tilt.setFromAxisAngle(LONG, l.roll))
      this.#m.compose(this.#at.set(a.x, l.y!, a.y), this.#q, this.#size.set(1, 1, 1))
    }
    if (b) {
      if (b.count >= b.room) this.#grow(b)
      b.mesh.setMatrixAt(b.count++, this.#m)
      if (a.info.id === ui.me?.auto && ui.view !== 'oczy')
        for (const mesh of this.#traces) {
          mesh.geometry = b.mesh.geometry
          mesh.matrix.copy(this.#m)
          mesh.matrixWorldNeedsUpdate = mesh.visible = true
        }
      if (far < DETAIL) this.#roll(type, l)
    }

    const put = (along: number, up: number, side: number, w: number, h: number, d: number, color: Color): void =>
      this.#light(a, l.y! + up + along * Math.sin(l.pitch), along, side, w, h, d, color)
    const {siren, alarm} = a.info
    if (siren) {
      const left = Math.floor(f.now / 130) % 2 === 0
      for (const m of [-1, 1])
        if (left === m > 0) put(-0.02, size.tall + 0.012, m * size.half * 0.45, 0.06, 0.045, size.half * 0.62, m > 0 ? BLUE : RED)
      l.glow.x = a.x
      l.glow.z = a.y
      l.glow.color = left ? '#3f7dff' : '#ff3b28'
      // Czerwień na ścianach widać dużo mocniej niż niebieski, a noc ma zostać nocą
      l.glow.power = left ? 1.5 : 0.7
      if (far < 44) lamps.flash(l.glow)
    }
    if (far > LIT) return size
    if (alarm && Math.floor(f.now / 260) % 2 === 0)
      for (const m of [-1, 1])
        for (const at of [size.front - 0.02, size.back + 0.02]) put(at, 0.13, m * size.half * 0.9, 0.04, 0.03, 0.02, AMBER)
    if (!driver) return size
    if (swieci === 'stop')
      for (const {x, y, z, w, h} of lampyStop(type)) for (const m of z ? [-1, 1] : [1]) put(x, y, m * z, 0.012, h + 0.008, w + 0.008, RED)
    if (swieci === 'cofa') for (const m of [-1, 1]) put(size.back - 0.004, 0.115, m * size.half * 0.42, 0.012, 0.024, 0.036, COFA)
    if (env.night.value > 0.12) {
      l.beam.x = a.x + c * size.front * 0.9
      l.beam.z = a.y + s * size.front * 0.9
      l.beam.angle = a.angle
      lamps.flash(l.beam)
    }
    l.dust += Math.abs(a.v) * dt
    if (l.dust > 0.42 && far < 26) {
      l.dust = 0
      const q = drogaPod(world, a.x, a.y)
      // Kurzy się tylko to, co nie jest porządną drogą
      if (Math.abs(a.v) > 1.6 && env.wet.value < 0.3 && (!q || world.surface(q.x, q.y) === 0 || world.surface(q.x, q.y) === 2))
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
      const inside = driver?.kind === 'gracz' ? world.players.get(driver.id)?.info : undefined
      const text = driver && !inside ? plate : `${inside?.name ?? ownerName}  ${plate}`
      let tag = this.#names[i]
      if (!tag) {
        tag = label(text, 'pojazd')
        this.#names.push(tag)
        this.#scene.add(tag)
      }
      setLabel(tag, text, 'pojazd', undefined, inside?.country)
      sizeLabel(tag, f.grow * 0.8)
      tag.position.set(a.x, top + 0.2 * f.grow, a.y)
      tag.visible = true
    }
    for (let i = shown; i < this.#names.length; i++) this.#names[i]!.visible = false
  }

  #unhook(id: number, {mesh, meter}: Hose): void {
    this.#scene.remove(mesh, meter)
    mesh.geometry.dispose()
    meter.material.dispose()
    this.#hoses.delete(id)
  }

  /** Tankowanie widzą wszyscy w okolicy: wąż do wlewu, a nad dystrybutorem licznik */
  #fill(a: ParkedAuto, stand: number, f: Frame): void {
    const b = world.buildings.get(stand)
    if (!b) return
    const {size, fuel} = buildingType(b.type)
    const [x, z] = [b.x + size / 2, b.y + size / 2]
    const h = world.ground(x, z)
    const text = `${a.info.lad ? Math.floor(wBaku(a.info) * 100) : Math.round(a.info.fuel * 100)}%`
    let one = this.#hoses.get(a.info.id)
    // Kto wysiada, ten zostawia auto kawałek dalej, a kabel idzie za nim
    if (one && (one.stand !== stand || Math.hypot(one.x - a.x, one.y - a.y) > 0.03)) {
      this.#unhook(a.info.id, one)
      one = undefined
    }
    if (!one) {
      const mesh = kabel(
        {x, y: h + 0.36, z},
        a,
        this.heightOf(a.info.id),
        sizeOf(a.info.type),
        KABEL[fuel as keyof typeof KABEL] ?? '#23262e'
      )
      one = {mesh, meter: label(text, 'cena'), stand, x: a.x, y: a.y, seen: 0}
      this.#scene.add(mesh, one.meter)
      this.#hoses.set(a.info.id, one)
    }
    one.seen = f.now
    setLabel(one.meter, text, 'cena')
    sizeLabel(one.meter, f.grow * 0.62)
    one.meter.position.set(x, h + 1.05 + 0.3 * f.grow, z)
  }
}
