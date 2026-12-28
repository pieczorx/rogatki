import {Color, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, type Scene, Vector3} from 'three'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import {type EventKind, ghostAt, type WorldEvent} from '../../shared/events.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {hash} from '../../shared/random.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {myRace, party} from '../party.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import type {Floats} from './floats.ts'
import {Shape, WORLD} from './kit.ts'
import {type Lamp, lamps} from './lamps.ts'
import {findShape} from './models/skarby.ts'
import * as M from './models/zabawy.ts'
import type {Puffs} from './puffs.ts'
import {vehicleWhole} from './vehicles/index.ts'

const UP = new Vector3(0, 1, 0)
const FRONT = new Vector3(1, 0, 0)
const GRUCHA = [tr('Gruu!'), tr('Okruszki!'), tr('Gru gru.'), tr('Strajk!'), tr('Gdzie wójt?')]
const SPLASH = {sniezka: ['#ffffff', '#e4effa'], pomidor: ['#e23a2a', '#f0644a', '#ffd0a0']} as const

/** Od uniesienia łapy do wypuszczenia śnieżki; tyle trwa zamach w animacji postaci */
const RELEASE = 0.36

export type Heard = (name: 'fajerwerk' | 'gwizd-parowy' | 'sniezka' | 'pomidor' | 'plusk', x: number, y: number) => void

interface Flying {
  what: 'sniezka' | 'pomidor' | 'prezent'
  from: Vector3
  to: () => Vector3
  hit: boolean
  start: number
  time: number
  high: number
}

interface Splat {
  x: number
  y: number
  z: number
  at: number
  snow: boolean
  turn: number
}

/** Instancje jednego kształtu, układane od nowa w każdej klatce */
class Crowd {
  readonly mesh: InstancedMesh
  readonly #most: number
  #n = 0

  constructor(scene: Scene, shape: Shape, most: number, shadow = true) {
    this.mesh = new InstancedMesh(shape.build(), WORLD, most)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = shadow
    this.mesh.count = 0
    this.#most = most
    scene.add(this.mesh)
  }

  put(m: Matrix4, color?: Color): void {
    if (this.#n >= this.#most) return
    this.mesh.setMatrixAt(this.#n, m)
    if (color) this.mesh.setColorAt(this.#n, color)
    this.#n++
  }

  flush(): void {
    const {mesh} = this
    mesh.count = this.#n
    mesh.visible = this.#n > 0
    if (this.#n) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    this.#n = 0
  }
}

const free = (x: number, y: number): boolean => {
  const kind = world.kind(x, y)
  return kind >= Terrain.BEACH && kind < Terrain.HILL && !world.blocked(x, y) && !world.road(x, y) && !world.rail(x, y) && !world.tram(x, y)
}

/** Wolny prostokąt jak najbliżej środka */
function place(cx: number, cy: number, w: number, h: number, taken: Set<string>, from = 2, to = 14): {x: number; y: number} | null {
  let best: {x: number; y: number} | null = null
  let near = Infinity
  for (let x = cx - to; x <= cx + to; x++) {
    for (let y = cy - to; y <= cy + to; y++) {
      const far = Math.hypot(x + w / 2 - cx - 0.5, y + h / 2 - cy - 0.5)
      if (far < from || far > to || far >= near) continue
      let ok = true
      for (let i = 0; ok && i < w; i++) for (let j = 0; ok && j < h; j++) ok = free(x + i, y + j) && !taken.has(`${x + i},${y + j}`)
      if (!ok) continue
      near = far
      best = {x, y}
    }
  }
  if (best) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) taken.add(`${best.x + i},${best.y + j}`)
  return best
}

/** Wydarzenia świata i zabawy graczy na obrazie: festyn, widmo, gołębie, kometa, śnieżki, prezenty, wyścigi */
export class Shows {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #floats: Floats
  readonly #heard: Heard
  readonly #flying: Flying[] = []
  readonly #splats: Splat[] = []
  readonly #balls: Record<'sniezka' | 'pomidor' | 'prezent', Crowd>
  readonly #marks: Crowd
  readonly #rings: Crowd
  readonly #embers: Crowd
  readonly #birds: Crowd
  readonly #pins: Crowd
  readonly #arrows: Crowd
  readonly #hole: Mesh
  readonly #alarm: Mesh
  readonly #start: Mesh
  readonly #finish: Mesh
  #props: Group | null = null
  #propsKey = ''
  #wheel: Mesh | null = null
  #chimneys: Vector3[] = []
  #ghost: Mesh | null = null
  #comet: Mesh | null = null
  #left = -1
  #next = 0
  #splashAt = 0
  #shell = -1
  #whistled = 0

  constructor(scene: Scene, puffs: Puffs, floats: Floats, heard: Heard) {
    this.#scene = scene
    this.#puffs = puffs
    this.#floats = floats
    this.#heard = heard
    this.#balls = {
      sniezka: new Crowd(scene, M.snowball(), 24),
      pomidor: new Crowd(scene, M.tomato(), 24),
      prezent: new Crowd(scene, findShape('prezent'), 8)
    }
    this.#marks = new Crowd(scene, M.splat(), 40, false)
    this.#rings = new Crowd(scene, M.ripple(), 12, false)
    this.#embers = new Crowd(scene, M.ember(), 340, false)
    this.#birds = new Crowd(scene, M.pigeon(), 32)
    this.#pins = new Crowd(scene, M.pin(), 6)
    this.#arrows = new Crowd(scene, M.arrow(), 6, false)
    this.#hole = this.#mesh(M.iceHole())
    this.#alarm = this.#mesh(M.alarm())
    this.#start = this.#mesh(M.gate(false))
    this.#finish = this.#mesh(M.gate(true))
  }

  #mesh(shape: Shape): Mesh {
    const mesh = new Mesh(shape.build(), WORLD)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.visible = false
    this.#scene.add(mesh)
    return mesh
  }

  // --- Rzuty i prezenty ---

  /** Rzut z zamachem. `to` jest funkcją, bo cel potrafi w tym czasie zrobić krok. */
  toss(what: Flying['what'], from: {x: number; y: number}, to: () => {x: number; y: number}, hit: boolean, now: number): void {
    const goal = to()
    const far = Math.hypot(goal.x - from.x, goal.y - from.y)
    this.#flying.push({
      what,
      from: new Vector3(from.x, world.ground(from.x, from.y) + 0.95, from.y),
      to: () => {
        const p = to()
        return new Vector3(p.x, world.ground(p.x, p.y) + (hit ? 0.62 : 0.04), p.y)
      },
      hit,
      start: now + (what === 'prezent' ? 0 : RELEASE * 1000),
      time: 260 + far * (what === 'prezent' ? 160 : 62),
      high: what === 'prezent' ? 1.3 : 0.35 + far * 0.13
    })
  }

  #fly(now: number): void {
    const m = new Matrix4()
    const at = new Vector3()
    const turn = new Quaternion()
    const size = new Vector3(1, 1, 1)
    for (let i = this.#flying.length - 1; i >= 0; i--) {
      const f = this.#flying[i]!
      const t = (now - f.start) / f.time
      if (t < 0) continue
      const goal = f.to()
      if (t >= 1) {
        this.#flying.splice(i, 1)
        this.#land(f, goal, now)
        continue
      }
      at.lerpVectors(f.from, goal, t)
      at.y += Math.sin(t * Math.PI) * f.high
      turn.setFromAxisAngle(f.what === 'prezent' ? UP : FRONT, t * 9)
      this.#balls[f.what].put(m.compose(at, turn, size))
    }
    for (let i = this.#splats.length - 1; i >= 0; i--) {
      const s = this.#splats[i]!
      const age = (now - s.at) / 9000
      if (age >= 1) {
        this.#splats.splice(i, 1)
        continue
      }
      const k = Math.min(1, age * 60) * Math.min(1, (1 - age) * 5)
      m.compose(at.set(s.x, s.y, s.z), turn.setFromAxisAngle(UP, s.turn), new Vector3(k, 1, k))
      this.#marks.put(m, s.snow ? SNOW : TOMATO)
    }
  }

  #land(f: Flying, at: Vector3, now: number): void {
    if (f.what === 'prezent') {
      this.#puffs.burst(at.x, at.y + 0.6, at.z, 16, 1.2, ['#ffd24a', '#e2543c', '#fff6dc'], {size: 0.1, grow: 0.8, vy: 3, fall: 7, life: 1})
      return
    }
    this.#heard(f.what, at.x, at.z)
    this.#puffs.burst(at.x, at.y, at.z, f.hit ? 16 : 9, f.hit ? 1.5 : 0.9, SPLASH[f.what], {
      size: 0.12,
      grow: 0.7,
      vy: 1.9,
      fall: 7,
      life: 0.6
    })
    if (f.hit) this.#floats.add(at.x, at.y + 0.7, at.z, f.what === 'sniezka' ? tr('PAC!') : tr('PLASK!'), 'krzyk', {life: 0.9, rise: 0.6})
    else if (this.#splats.length < 40)
      this.#splats.push({x: at.x, y: at.y - 0.01, z: at.z, at: now, snow: f.what === 'sniezka', turn: at.x * 7})
  }

  // --- Wędka ---

  #fishing(f: Frame): void {
    const {rod} = party
    this.#hole.visible = this.#alarm.visible = false
    if (!rod || !ui.me) return
    const {x: px, y: py} = ui.me
    const far = Math.hypot(rod.x - px, rod.y - py) || 1
    // Postać trzyma spławik na długość wędki, więc kółka na wodzie rozchodzą się dokładnie stamtąd
    const reach = Math.min(far, 1.15)
    const x = px + ((rod.x - px) / far) * reach
    const z = py + ((rod.y - py) / far) * reach
    const y = rod.ice ? world.ground(x, z) + 0.02 : -0.2
    const age = (f.now - rod.since) / 1000
    if (rod.ice) {
      this.#hole.visible = true
      this.#hole.position.set(x, y, z)
    }
    const busy = rod.state === 'bierze' || rod.state === 'hol'
    if (rod.state === 'bierze') {
      this.#alarm.visible = true
      this.#alarm.position.set(x, y + 0.45 + Math.abs(Math.sin(age * 9)) * 0.16, z)
      this.#alarm.rotation.y = this.#yaw(f)
      this.#alarm.scale.setScalar(Math.min(1, age * 9) * Math.max(1, f.grow))
    }
    if (busy && f.now > this.#splashAt) {
      this.#splashAt = f.now + (rod.state === 'hol' ? 170 : 110)
      this.#puffs.burst(x, y + 0.05, z, 3, 0.7, ['#ffffff', '#bfe3f2'], {size: 0.08, grow: 0.8, vy: 1.8, fall: 7, life: 0.5})
    }
    const m = new Matrix4()
    const speed = busy ? 1.6 : 0.45
    const count = busy ? 3 : 2
    for (let i = 0; i < count; i++) {
      const t = (age * speed + i / count) % 1
      const r = (0.12 + t * (busy ? 0.75 : 0.45)) * (rod.ice ? 0.4 : 1)
      m.makeScale(r, 1, r).setPosition(x, y + 0.02 + (1 - t) * 0.006, z)
      this.#rings.put(m)
    }
  }

  #yaw(f: Frame): number {
    return f.stage.turned
  }

  // --- Wyścig i cele zleceń ---

  #goals(f: Frame): void {
    const race = myRace() ?? party.race
    for (const [mesh, at, other] of [
      [this.#start, race?.from, race?.to],
      [this.#finish, race?.to, race?.from]
    ] as const) {
      mesh.visible = !!at && Math.hypot(at.x - f.x, at.y - f.y) < 90
      if (!at || !other || !mesh.visible) continue
      mesh.position.set(at.x + 0.5, world.ground(at.x + 0.5, at.y + 0.5), at.y + 0.5)
      mesh.rotation.y = -Math.atan2(other.y - at.y, other.x - at.x)
      mesh.scale.setScalar(1.15)
    }
    const goals: {x: number; y: number}[] = []
    const mine = myRace()
    if (mine) goals.push(mine.to)
    for (const o of ui.me?.orders ?? []) if (o.place && o.until > f.time) goals.push(o.place)
    const m = new Matrix4()
    const turn = new Quaternion()
    const at = new Vector3()
    const size = new Vector3()
    const t = f.now / 1000
    const walking = ui.me && ui.me.riding === null
    for (const [i, g] of goals.entries()) {
      const x = g.x + 0.5
      const y = g.y + 0.5
      const grow = Math.max(1, f.grow)
      if (Math.hypot(x - f.x, y - f.y) < 90)
        this.#pins.put(
          m.compose(
            at.set(x, world.ground(x, y) + 1.7 + Math.abs(Math.sin(t * 2.6 + i)) * 0.35, y),
            turn.setFromAxisAngle(UP, t * 1.4),
            size.setScalar(0.85 * grow)
          )
        )
      if (!walking) continue
      const {x: px, y: py} = ui.me!
      const far = Math.hypot(x - px, y - py)
      if (far < 4) continue
      const a = Math.atan2(y - py, x - px)
      const r = 1.05 + Math.sin(t * 5) * 0.06 + i * 0.5
      const ax = px + Math.cos(a) * r
      const ay = py + Math.sin(a) * r
      this.#arrows.put(m.compose(at.set(ax, world.ground(ax, ay) + 0.08, ay), turn.setFromAxisAngle(UP, -a), size.set(1, 1, 1)))
    }
  }

  // --- Wydarzenia ---

  /** Stoiska i parowozy stawiamy raz, gdy okolica jest już wczytana */
  #build(e: WorldEvent | null, f: Frame): void {
    const here = e && Math.hypot(e.x - f.x, e.y - f.y) < 60 && (e.kind === 'festyn' || e.kind === 'zlot' || e.kind === 'golebie')
    const key = here ? `${e.id},${world.chunks.size},${world.buildings.size}` : ''
    if (key === this.#propsKey) return
    this.#propsKey = key
    if (this.#props) {
      this.#props.traverse(o => o instanceof Mesh && o.geometry.dispose())
      this.#scene.remove(this.#props)
      lamps.drop('festyn')
    }
    this.#props = this.#wheel = null
    this.#chimneys = []
    if (!here) return
    const group = new Group()
    const all = new Shape()
    const taken = new Set<string>()
    if (e.kind === 'festyn') this.#fair(e, all, group, taken)
    else if (e.kind === 'zlot') this.#rally(e, all, taken)
    else {
      const p = place(e.x, e.y, 1, 1, taken, 1.2, 8)
      if (p) all.add(M.placard(), p.x + 0.5, world.ground(p.x + 0.5, p.y + 0.5), p.y + 0.5, 0.6)
    }
    if (all.vertices) {
      const mesh = new Mesh(all.build(), WORLD)
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    this.#scene.add(group)
    this.#props = group
  }

  #fair(e: WorldEvent, all: Shape, group: Group, taken: Set<string>): void {
    // Festyn ma agregat, więc burza mu niestraszna
    const lights: Lamp[] = []
    const c = place(e.x, e.y, 2, 2, taken)
    if (c) {
      const x = c.x + 1
      const z = c.y + 1
      const y = world.ground(x, z)
      all.add(M.carouselBase(), x, y, z)
      const wheel = new Mesh(M.carouselTop().build(), WORLD)
      wheel.castShadow = wheel.receiveShadow = true
      wheel.position.set(x, y, z)
      group.add(wheel)
      this.#wheel = wheel
      lights.push({x, z, r: 4, color: '#ffcf7a', power: 1.3, own: true})
    }
    const around = c ?? e
    const spots: {x: number; z: number}[] = []
    for (let i = 0; i < 6; i++) {
      const p = place(around.x, around.y, 1, 1, taken, 1.4, 9)
      if (!p) break
      const x = p.x + 0.5
      const z = p.y + 0.5
      // Ladą do karuzeli, bo stamtąd idą klienci
      const turn = Math.atan2(around.x + 1 - x, around.y + 1 - z)
      if (i < 4) all.add(M.stall(i), x, world.ground(x, z), z, turn)
      spots.push({x, z})
      lights.push({x, z, r: 2.4, color: i % 2 ? '#ffb35a' : '#ffe08a', power: 1, own: true})
    }
    for (const [i, a] of spots.entries()) {
      const b = spots[(i + 1) % spots.length]!
      const far = Math.hypot(b.x - a.x, b.z - a.z)
      if (far < 1.2 || far > 7) continue
      all.add(M.garland(b.x - a.x, b.z - a.z, i), a.x - 0.46, world.ground(a.x, a.z), a.z - 0.46)
    }
    lamps.put('festyn', lights)
  }

  #rally(e: WorldEvent, all: Shape, taken: Set<string>): void {
    const steam = VEHICLE_LIST.filter(v => v.traction === 'para').toSorted((a, b) => a.price - b.price)
    for (let i = 0; i < 4; i++) {
      const v = steam[(i * 2 + 1) % steam.length]!
      const long = Math.ceil(v.look.length * v.look.sections + 0.6)
      const p = place(e.x, e.y, long, 1, taken) ?? place(e.x, e.y, 1, long, taken)
      if (!p) continue
      const flat = taken.has(`${p.x + 1},${p.y}`) && long > 1 && !taken.has(`${p.x},${p.y + 1}`)
      const x = p.x + (flat ? long / 2 : 0.5)
      const z = p.y + (flat ? 0.5 : long / 2)
      const y = world.ground(x, z)
      const turn = flat ? 0 : Math.PI / 2
      all.add(M.showTrack(long - 0.2), x, y, z, turn)
      all.add(vehicleWhole(v), x, y + 0.115, z, turn)
      const nose = v.look.length * 0.34
      this.#chimneys.push(new Vector3(x + Math.cos(turn) * nose, y + 0.95, z - Math.sin(turn) * nose))
    }
  }

  #event(f: Frame): void {
    const e = party.event
    const on = e && f.time >= e.from && f.time < e.until ? e : null
    this.#build(on, f)
    const t = f.now / 1000
    if (this.#wheel) this.#wheel.rotation.y = t * 0.9
    if (this.#chimneys.length && f.now > this.#next) {
      this.#next = f.now + 150
      for (const c of this.#chimneys) {
        if (Math.random() < 0.55)
          this.#puffs.add(c.x, c.y, c.z, {
            color: Math.random() < 0.4 ? '#c9ccd6' : '#f4f4f8',
            size: 0.2,
            grow: 3,
            life: 2.2,
            vy: 1,
            vx: 0.25
          })
      }
    }
    const is = (kind: EventKind): WorldEvent | null => (on?.kind === kind ? on : null)
    this.#ghosts(is('widmo'), f)
    this.#flock(is('golebie'), f)
    this.#sky(is('kometa'), f)
    const fair = is('festyn')
    if (fair && env.night.value > 0.35) this.#fireworks(fair, f)
  }

  /** Wystrzały wynikają z zegara serwera, więc całe miasteczko widzi te same */
  #fireworks(e: WorldEvent, f: Frame): void {
    if (Math.hypot(e.x - f.x, e.y - f.y) > 70) return
    const EVERY = 1500
    const m = new Matrix4()
    const out = new Vector3()
    const at = new Vector3()
    const size = new Vector3()
    const turn = new Quaternion()
    const color = new Color()
    const first = Math.floor(f.time / EVERY)
    for (let k = first - 2; k <= first; k++) {
      const h = hash(k, e.id, 71)
      if (h % 5 === 0) continue
      const age = (f.time - k * EVERY) / 1000
      const x = e.x + 0.5 + ((h & 255) / 255 - 0.5) * 13
      const z = e.y + 0.5 + (((h >> 8) & 255) / 255 - 0.5) * 13
      const top = 6 + ((h >> 16) & 7) * 0.45
      const paint = M.FAJERWERKI[(h >> 5) % 6]!
      if (age < 0.8) {
        const u = age / 0.8
        const y = top * (1 - (1 - u) ** 2)
        for (let i = 0; i < 4; i++)
          this.#embers.put(m.makeScale(0.16 - i * 0.03, 0.3, 0.16 - i * 0.03).setPosition(x, y - i * 0.3, z), color.set('#ffe9b0'))
        continue
      }
      const u = age - 0.8
      if (this.#shell < k) {
        this.#shell = k
        this.#heard('fajerwerk', x, z)
      }
      if (u > 1.9) continue
      const spread = 3.1 * (1 - Math.exp(-u * 2.6))
      const fade = Math.max(0, 1 - u / 1.9)
      const n = f.stage.high ? 76 : 34
      const two = (h >> 11) % 2 ? M.FAJERWERKI[(h >> 7) % 6]! : paint
      // Iskry ciągną za sobą smugę, najdłuższą tuż po wybuchu
      const tail = 0.12 + 1.1 * Math.exp(-u * 2.4)
      for (let i = 0; i < n; i++) {
        // Równe rozłożenie punktów na kuli
        const v = 1 - (2 * (i + 0.5)) / n
        const w = Math.sqrt(1 - v * v)
        const a = i * 2.39996
        const r = spread * (i % 3 ? 1 : 0.6)
        const s = 0.11 * fade * (0.7 + ((i * 7) % 5) * 0.15)
        out.set(Math.cos(a) * w, v, Math.sin(a) * w)
        at.set(x, top - u * u * 0.9, z).addScaledVector(out, r)
        this.#embers.put(
          m.compose(at, turn.setFromUnitVectors(FRONT, out), size.set(tail * (i % 3 ? 1 : 0.6), s, s)),
          color.set(i % 3 ? paint : two)
        )
      }
      lamps.flash({x, z, r: 15, color: paint, power: 2.2 * fade * fade})
    }
  }

  #ghosts(e: WorldEvent | null, f: Frame): void {
    if (!e) {
      if (this.#ghost) this.#ghost.visible = false
      return
    }
    if (!this.#ghost) {
      const all = new Shape()
      const [engine, wagon] = ['pm36', 'wagon-ci28'].map(id => VEHICLE_LIST.find(v => v.id === id) ?? VEHICLE_LIST[1]!)
      all.add(vehicleWhole(engine!))
      const step = engine!.look.length / 2 + wagon!.look.length / 2 + 0.12
      for (let i = 0; i < 2; i++) all.add(vehicleWhole(wagon!), -step - i * (wagon!.look.length + 0.1))
      const geometry = all.build()
      const body = {color: '#a8ffe6', emissive: '#1fae92', emissiveIntensity: 0.42, transparent: true, flatShading: true}
      this.#ghost = new Mesh(geometry, new MeshLambertMaterial(body))
      this.#ghost.renderOrder = 2
      // Sama głębia przed kolorem: bez niej widać na wylot wszystkie śrubki i pociąg zlewa się w plamę
      const depth = new Mesh(geometry, new MeshLambertMaterial({colorWrite: false, transparent: true}))
      depth.renderOrder = 1
      this.#ghost.add(depth)
      this.#scene.add(this.#ghost)
    }
    const g = ghostAt(e, f.time)
    const y = world.ground(g.x, g.y) + 0.28 + Math.sin(f.now / 700) * 0.08
    this.#ghost.visible = true
    this.#ghost.position.set(g.x, y, g.y)
    this.#ghost.rotation.set(Math.sin(f.now / 900) * 0.03, -g.angle, Math.sin(f.now / 800) * 0.02)
    // Wjeżdża i wyjeżdża, blaknąc, zamiast pojawiać się w środku łąki
    const edge = Math.min(1, (f.time - e.from) / 5000, (e.until - f.time) / 5000)
    ;(this.#ghost.material as MeshLambertMaterial).opacity = 0.66 * edge
    const nose = {x: g.x + Math.cos(g.angle) * 0.95, z: g.y + Math.sin(g.angle) * 0.95}
    lamps.flash({x: g.x, z: g.y, r: 5, color: '#5affd0', power: 1.5 * edge})
    lamps.flash({x: nose.x, z: nose.z, r: 9, color: '#c9fff0', power: 1.7 * edge, angle: g.angle, cone: 0.45})
    if (f.now > this.#next) {
      this.#next = f.now + 120
      this.#puffs.add(nose.x, y + 0.8, nose.z, {color: '#a9f5dc', size: 0.24, grow: 3, life: 2, vy: 0.7})
    }
    if (f.now - this.#whistled > 21_000) {
      this.#whistled = f.now
      this.#heard('gwizd-parowy', g.x, g.y)
    }
  }

  #flock(e: WorldEvent | null, f: Frame): void {
    if (!e) {
      this.#left = -1
      return
    }
    const left = e.left ?? 0
    const m = new Matrix4()
    const at = new Vector3()
    const turn = new Quaternion()
    const size = new Vector3(1.15, 1.15, 1.15)
    const t = f.now / 1000
    const spot = (i: number): {x: number; y: number} => {
      // Siadają na torach przy stacji, a gdy torów mało, to obok
      const h = hash(i, e.id, 19)
      for (let k = 0; k < 12; k++) {
        const x = e.x + ((hash(h, k, 1) % 1000) / 1000 - 0.5) * 9
        const y = e.y + ((hash(h, k, 2) % 1000) / 1000 - 0.5) * 9
        if (world.rail(Math.floor(x), Math.floor(y))) return {x, y}
      }
      return {x: e.x + 0.5 + Math.cos(i * 2.4) * 1.6, y: e.y + 0.5 + Math.sin(i * 2.4) * 1.6}
    }
    if (this.#left >= 0 && left < this.#left) {
      for (let i = left; i < this.#left; i++) {
        const p = spot(i)
        this.#puffs.burst(p.x, world.ground(p.x, p.y) + 0.3, p.y, 7, 1.4, ['#8f9bb0', '#fbf3df', '#a9b4c6'], {
          size: 0.12,
          grow: 0.7,
          vy: 3.4,
          fall: 2,
          life: 1.4
        })
      }
    }
    this.#left = left
    for (let i = 0; i < left; i++) {
      const p = spot(i)
      const phase = i * 1.7
      const hop = Math.max(0, Math.sin(t * 3 + phase * 5) - 0.8) * 0.5
      const peck = Math.sin(t * 6 + phase * 3) > 0.55 ? -0.35 : 0
      const rail = world.rail(Math.floor(p.x), Math.floor(p.y)) ? 0.12 : 0
      turn
        .setFromAxisAngle(UP, phase * 2 + Math.sin(t * 0.6 + phase) * 0.7)
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), peck))
      this.#birds.put(m.compose(at.set(p.x, world.ground(p.x, p.y) + rail + hop, p.y), turn, size))
    }
    if (left && f.now > this.#next && Math.hypot(e.x - f.x, e.y - f.y) < 26) {
      this.#next = f.now + 2600 + Math.random() * 2500
      const p = spot(Math.floor(Math.random() * left))
      this.#floats.say(p.x, world.ground(p.x, p.y) + 0.8, p.y, GRUCHA[Math.floor(Math.random() * GRUCHA.length)]!, 1.6)
    }
  }

  /** Kometa przelatuje nisko, bo z góry nieba nie widać */
  #sky(e: WorldEvent | null, f: Frame): void {
    if (this.#comet) this.#comet.visible = false
    if (!e) return
    this.#comet ??= this.#mesh(M.comet())
    this.#comet.castShadow = false
    const LAP = 26_000
    const lap = Math.floor(f.time / LAP)
    const u = ((f.time % LAP) / LAP) * 2.6 - 0.8
    if (u < -0.1 || u > 1.1) return
    const a = (hash(lap, e.id, 5) % 628) / 100
    const far = (u - 0.5) * 95
    // Leci nad okolicą środka widoku, zaokrąglonego, żeby nie ślizgała się razem z kamerą
    const cx = Math.round(f.x / 40) * 40
    const cy = Math.round(f.y / 40) * 40
    const x = cx + Math.cos(a) * far
    const z = cy + Math.sin(a) * far
    const y = 7.5 - Math.sin(u * Math.PI) * 1.2
    this.#comet.visible = true
    this.#comet.position.set(x, y, z)
    this.#comet.rotation.set(f.now / 300, -a, 0, 'YXZ')
    const m = new Matrix4()
    const color = new Color()
    for (let i = 0; i < 26; i++) {
      const k = i / 26
      const s = 0.3 * (1 - k) * (0.6 + Math.sin(f.now / 90 + i * 2) * 0.4)
      const back = 1.5 + i * 0.46
      const w = Math.sin(i * 2.4 + f.now / 400) * k * 0.9
      m.makeScale(s, s, s).setPosition(
        x - Math.cos(a) * back - Math.sin(a) * w,
        y + Math.cos(i * 1.9) * k * 0.6,
        z - Math.sin(a) * back + Math.cos(a) * w
      )
      this.#embers.put(m, color.set(i % 4 ? '#8fdcff' : '#fff3c0'))
    }
    lamps.flash({x, z, r: 14, color: '#8fdcff', power: 1.8})
    lamps.flash({x: x - Math.cos(a) * 6, z: z - Math.sin(a) * 6, r: 10, color: '#5a9cff', power: 1})
  }

  update(f: Frame): void {
    this.#fly(f.now)
    this.#fishing(f)
    this.#goals(f)
    this.#event(f)
    for (const c of [...Object.values(this.#balls), this.#marks, this.#rings, this.#embers, this.#birds, this.#pins, this.#arrows])
      c.flush()
  }
}

const SNOW = new Color('#ffffff')
const TOMATO = new Color('#e0402c')
