import {type BufferGeometry, Group, Mesh, type Scene} from 'three'
import {stepLength} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {BridgeInfo} from '../../shared/protocol.ts'
import {bridgeType, DECK, deckAt} from '../../shared/catalog/mosty.ts'
import {opens, raised, uchwytOf} from '../../shared/zwodzone.ts'
import {serverNow} from '../state.ts'
import {tilesOfBridge, world} from '../world.ts'
import type {Krawedz} from './chars/wisi.ts'
import type {Cue} from './crossings.ts'
import type {Floats} from './floats.ts'
import {type Shape, WORLD} from './kit.ts'
import {bridgeModel, type Part} from './models/mosty/index.ts'
import {ARM, armTurn, glowOf, RAISED} from './models/mosty/rogatki.ts'
import {barrierArm, BARRIER_HEIGHT} from './models/track.ts'
import {centreOfBridge, loadOf, turnOfBridge} from './mosty.ts'
import {cutRoad} from './streets.ts'
import {stoi} from './tracks.ts'

/** Prawie pion: przęsło pochyla się jeszcze odrobinę w stronę rzeki */
const STEEP = 1.4

const JOKES = [
  tr('Statki przodem. Kanapki teraz.'),
  tr('Rogatka bez pociągu? Nowość.'),
  tr('Most wstaje. Też nie lubi poniedziałków.'),
  tr('Zaraz opadnie. Podatki nie.'),
  tr('Kapitan pozdrawia kolejkę!')
]

/** Kąt przęsła: rusza i staje łagodnie */
const katPrzesla = (k: number): number => k * k * (3 - 2 * k) * STEEP
/** Tyle nad pomostem jest jezdnia, za którą ktoś się trzyma, i tyle krawędzi brakuje do samego środka mostu */
const NAWIERZCHNIA = 0.02
const CZUBEK = 0.02

const geometries = new Map<Shape, BufferGeometry>()
const built = (s: Shape): BufferGeometry => {
  let g = geometries.get(s)
  if (!g) geometries.set(s, (g = s.build()))
  return g
}
const solid = (g: BufferGeometry): Mesh => {
  const mesh = new Mesh(g, WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

interface Moving {
  part: Part
  node: Group
}

interface Stand {
  key: string
  root: Group
  moving: Moving[]
  arms: Group[]
  glow: Mesh[]
  /** Kawałki jezdni ucięte tylko dla tego mostu; reszta brył jest wspólna */
  own: BufferGeometry[]
  /** 0 = rogatki w górze, 1 = na dole */
  down: number
  /** Położenie przęsła, które już widać; -1 = jeszcze żadne */
  open: number
  /** O którym podniesieniu już było powiedziane */
  said: number
}

/** Przęsła, rogatki i lampy mostów zwodzonych. Wszystko liczy się z zegara serwera, więc każdy widzi to samo. */
export class Zwodzone {
  readonly #scene: Scene
  readonly #floats: Floats
  readonly #cue: Cue
  readonly #stands = new Map<number, Stand>()
  readonly #glow = new Map<string, Shape>()
  #clock = 0
  #checkAt = 0
  /** Mosty, przy których teraz dzwoni */
  readonly ringing: {x: number; y: number}[] = []

  constructor(scene: Scene, floats: Floats, cue: Cue) {
    this.#scene = scene
    this.#floats = floats
    this.#cue = cue
  }

  update(dt: number): void {
    this.#clock += dt
    if (this.#clock >= this.#checkAt) {
      this.#checkAt = this.#clock + 0.4
      this.#survey()
    }
    this.ringing.length = 0
    for (const [id, s] of this.#stands) {
      const b = world.bridges.get(id)
      if (b) this.#animate(s, b, dt)
    }
  }

  /** Gdzie jest teraz krawędź, której trzyma się ktoś na miejscu `m`; null, gdy tego mostu jeszcze nie widać */
  krawedz(most: number, m: number): Krawedz | null {
    const s = this.#stands.get(most)
    const b = world.bridges.get(most)
    const {strona, bok} = uchwytOf(m)
    const part = s?.moving.find(q => q.part.road && q.part.side === strona)?.part
    if (!s || !b || !part) return null
    const kat = katPrzesla(Math.max(0, s.open))
    const a = -strona * kat
    const [u, v] = [strona * CZUBEK - part.x, deckAt(bridgeType(b.type), b.n, (b.n - 1) / 2, DECK, DECK) + NAWIERZCHNIA - part.y]
    const x = part.x + u * Math.cos(a) - v * Math.sin(a)
    const {position, rotation} = s.root
    const [c, n] = [Math.cos(rotation.y), Math.sin(rotation.y)]
    return {
      x: position.x + x * c + bok * n,
      y: part.y + u * Math.sin(a) + v * Math.cos(a),
      z: position.z - x * n + bok * c,
      yaw: Math.atan2(-strona * c, strona * n),
      kat
    }
  }

  /** Nowe mosty, zburzone i te, na których ktoś położył inną drogę */
  #survey(): void {
    for (const b of world.bridges.values()) {
      if (!opens(b.type)) continue
      const road = tilesOfBridge(b).map(q => `${world.road(q.x, q.y)}/${world.surface(q.x, q.y)}/${world.pasy(q.x, q.y)}`)
      const key = [b.type, b.x, b.y, b.dir, b.n, world.banks(b), ...road].join()
      const old = this.#stands.get(b.id)
      if (old?.key === key) continue
      if (old) this.#remove(b.id, old)
      this.#stands.set(b.id, this.#build(b, key, old))
    }
    for (const [id, s] of this.#stands) if (!world.bridges.has(id)) this.#remove(id, s)
  }

  #remove(id: number, s: Stand): void {
    this.#scene.remove(s.root)
    for (const g of s.own) g.dispose()
    stoi.delete(`most${id}`)
    this.#stands.delete(id)
  }

  #build(b: BridgeInfo, key: string, old?: Stand): Stand {
    const {parts, gates} = bridgeModel(b.type, b.n, stepLength(b.dir) > 1, loadOf(b), true)
    const root = new Group()
    const at = centreOfBridge(b)
    root.position.set(at.x, 0, at.y)
    root.rotation.y = turnOfBridge(b)
    const own: BufferGeometry[] = []
    const moving = parts.map((part): Moving => {
      const node = new Group()
      node.position.set(part.x, part.y, 0)
      const bodies = [solid(built(part.s))]
      if (part.road) {
        const road = cutRoad(b, part.side > 0 ? 0 : -Math.abs(part.x), part.side > 0 ? Math.abs(part.x) : 0)
        if (road.vertices) {
          own.push(road.build())
          bodies.push(solid(own.at(-1)!))
        }
      }
      for (const mesh of bodies) {
        mesh.position.set(-part.x, -part.y, 0)
        node.add(mesh)
      }
      root.add(node)
      return {part, node}
    })
    const arms = gates.map(g => {
      const pivot = new Group()
      pivot.position.set(g.x, g.y + BARRIER_HEIGHT, g.z)
      pivot.rotation.set(0, armTurn(g), RAISED, 'YZX')
      pivot.add(solid(built(barrierArm(ARM))))
      root.add(pivot)
      return pivot
    })
    const glow = [0, 1].map(phase => {
      const kind = `${b.type} ${b.n} ${b.dir & 1} ${phase}`
      if (!this.#glow.has(kind)) this.#glow.set(kind, glowOf(gates, phase))
      const mesh = new Mesh(built(this.#glow.get(kind)!), WORLD)
      mesh.visible = false
      root.add(mesh)
      return mesh
    })
    const [c, s] = [Math.cos(root.rotation.y), Math.sin(root.rotation.y)]
    stoi.set(
      `most${b.id}`,
      gates.flatMap(g => [at.x + g.x * c + g.z * s, at.y + g.z * c - g.x * s, 0.09])
    )
    this.#scene.add(root)
    return {key, root, moving, arms, glow, own, down: old?.down ?? (b.lift ? 1 : 0), open: -1, said: old?.said ?? b.lift?.at ?? 0}
  }

  #animate(s: Stand, b: BridgeInfo, dt: number): void {
    const {lift} = b
    const time = serverNow()
    const k = raised(b, time)
    const shut = lift !== undefined && !(lift.to === 'dol' && k === 0)
    const was = s.down
    s.down = Math.max(0, Math.min(1, s.down + (shut ? dt * 0.95 : -dt * 0.8)))
    if (s.down !== was || s.open < 0) {
      const smooth = s.down * s.down * (3 - 2 * s.down)
      for (const arm of s.arms) arm.rotation.z = RAISED * (1 - smooth)
    }
    const blink = Math.floor(this.#clock * 2.6) % 2
    s.glow.forEach((mesh, i) => (mesh.visible = shut && i === blink))
    const {x, z} = s.root.position
    if (lift && lift.to !== 'gora' && shut) this.ringing.push({x, y: z})
    if (lift?.to === 'dzwoni' && lift.at !== s.said) {
      s.said = lift.at
      this.#floats.say(x, world.banks(b)[0] + 1.7, z, JOKES[lift.at % JOKES.length]!, 4.5)
    }
    if (k === s.open) return
    if (k === 0 && s.open > 0) this.#cue('szlaban', x, z)
    s.open = k
    const turn = katPrzesla(k)
    for (const {part, node} of s.moving) {
      const a = -part.side * turn
      if (!part.at) {
        node.rotation.z = a
        continue
      }
      const [u, v] = part.at
      node.position.set(part.x + u * Math.cos(a) - v * Math.sin(a) - u, part.y + u * Math.sin(a) + v * Math.cos(a) - v, 0)
    }
  }
}
