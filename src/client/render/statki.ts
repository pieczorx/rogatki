import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  type Scene,
  type Sprite,
  Vector3
} from 'three'
import {ludziNa, statekType} from '../../shared/catalog/statki.ts'
import {clamp, smooth} from '../../shared/geo.ts'
import {type NaPokladzie, zeSwiata} from '../../shared/poklady.ts'
import {airOf, clearance, folds, type Gora, goryNear, guestRoom, naLadzie, offWind, rows, seaAt, SINK_MS} from '../../shared/zegluga.ts'
import {hash} from '../../shared/random.ts'
import {type Wiatr, windAt} from '../../shared/wiatr.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {morze} from '../morze.ts'
import {serverNow, ui} from '../state.ts'
import {type Boat, world} from '../world.ts'
import type {Frame} from './diorama.ts'
import type {Punkt, Zaloga} from './chars/zaloga.ts'
import {env} from './env.ts'
import {Shape} from './kit.ts'
import {Kopie} from './kopie.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {type Lamp, lamps} from './lamps.ts'
import {peg} from './models/bits.ts'
import type {Puffs} from './puffs.ts'
import {klapaNa, statekModel, statekLights, statekModelFar, type StatekPart, statekParts, statekSeats} from './statki/index.ts'
import {crewAt, strokeOf} from './statki/chwyty.ts'
import {TowarNaPokladzie} from './statki/towar.ts'
import {Wozy} from './statki/wozy.ts'
import {miejscaTlumu, NAJWIECEJ} from './statki/tlum.ts'
import {TabliceKursu} from './statki/tablice.ts'
import {naTablice} from './tablica.ts'
import {WATER_LEVEL} from './water.ts'

const {abs, atan2, cos, exp, hypot, max, min, PI, sin} = Math

const FAR = 90
const LIT = 44
/** Tyle statków naraz ma pełny model: na słabym sprzęcie i na dobrym */
const CLOSE = [8, 20] as const
/** O tyle pól bliżej musi być sąsiad, żeby odebrać komuś pełny model; bez tego w porcie by migało */
const STICKY = 3
/** Sylwetki powstają po kilka na klatkę, a na nie pełny model (10-30 ms) czeka, aż gra odetchnie */
const SKETCH_MS = 3
/** Śruba jest pod wodą, więc widać ją tylko z bliska */
const SCREW = 8
/** Za małe albo za nisko, żeby ich cień cokolwiek zmieniał */
const SHADELESS: ReadonlySet<string> = new Set(['radar', 'sruba', 'bandera'])
const NAMES = 8
const FOAM = 1400
const UP = new Vector3(0, 1, 0)
const SIDE = new Vector3(0, 0, 1)
const LONG = new Vector3(1, 0, 0)

/** Ktoś trzyma ster: gracz albo najęty kapitan */
export const prowadzony = (b: Boat): boolean => b.info.helm !== null || b.info.kurs?.driver?.kind === 'maszynista'

/** Statek, który w panice omija lód: odbija w bok i przechyla się tylko na obrazie, a kurs trzyma ten sam */
export const uniki = new Map<number, {bok: number; kat: number}>()

export const turnTo = (from: number, to: number): number => atan2(sin(to - from), cos(to - from))

// --- Woda pod kadłubem ---

/** Ta sama fala, którą rysuje water.ts, więc statek unosi się razem z taflą, a nie obok niej */
function waveAt(x: number, z: number): number {
  const wind = env.wind.value
  const t = env.time.value
  const l = hypot(wind.x, wind.z) || 1
  const [wx, wz] = [wind.x / l, wind.z / l]
  const a = x * wx + z * wz
  const b = z * wx - x * wz
  return (
    sin(a * 2.6 - t * 1.9 + sin(b * 1.7 + t * 0.6) * 1.3) * 0.5 +
    sin(a * 1.3 + b * 2.9 - t * 1.25) * 0.32 +
    sin(b * 4.1 - a * 3.3 + t * 2.1) * 0.18
  )
}
const swell = (kind: Terrain): number => (kind === Terrain.RIVER ? 0.012 : kind === Terrain.LAKE ? 0.026 : 0.036)

// --- Kształt statku ---

export interface Miara {
  front: number
  back: number
  half: number
  /** Najwyższy punkt kadłuba z nadbudówką */
  tall: number
}

const miary = new Map<string, Miara>()

/** Na początku z katalogu: szkoda budować cały statek tylko po to, żeby wiedzieć, jaki jest długi. Dokładne przychodzą razem z modelem. */
export function miaraOf(type: string): Miara {
  let m = miary.get(type)
  if (m) return m
  const t = statekType(type)
  m = {front: t.length / 2, back: -t.length / 2, half: t.width / 2, tall: airOf(t)}
  miary.set(type, m)
  return m
}

function measure(type: string, {position: p}: Shape): void {
  const m = miaraOf(type)
  for (let i = 0; i < p.length; i += 3) {
    m.front = max(m.front, p[i]!)
    m.back = min(m.back, p[i]!)
    m.tall = max(m.tall, p[i + 1]!)
    m.half = max(m.half, abs(p[i + 2]!))
  }
}

/** Odbicie przez oś statku. Sama skala -1 odwróciłaby też ścianki, a z nimi światło na żaglu. */
function mirrored(src: Shape): Shape {
  const s = new Shape()
  const flip = (from: readonly number[], to: number[], n: number, sign: number): void => {
    for (let t = 0; t < from.length; t += n * 3)
      for (const v of [0, 2, 1]) for (let k = 0; k < n; k++) to.push(from[t + v * n + k]! * (k === 2 ? sign : 1))
  }
  flip(src.position, s.position, 3, -1)
  flip(src.normal, s.normal, 3, -1)
  flip(src.color, s.color, 3, 1)
  flip(src.fx, s.fx, 4, 1)
  return s
}

// --- Maszt do położenia ---

/** Mała łódź przed mostem kładzie maszt na rufę. Kadłub stoi, maszt obraca się wokół stopy, a liny wtedy wiszą luzem, czyli ich nie ma. */
interface Maszt {
  hull: Shape
  mast: Shape
  ropes: Shape
  x: number
  y: number
}

const maszty = new Map<string, Maszt | null>()

function masztOf(type: string, color: string): Maszt | null {
  const key = `${type}|${color}`
  let m = maszty.get(key)
  if (m !== undefined) return m
  m = null
  const kind = statekType(type)
  const s = statekModel(type, color)
  const {position: p} = s
  const air = airOf(kind) + 0.02
  const top = {x: 0, y: 0, z: 0}
  for (let i = 0; i < p.length; i += 3) if (p[i + 1]! > top.y) Object.assign(top, {x: p[i]!, y: p[i + 1]!, z: p[i + 2]!})
  if (folds(kind) && top.y > air) {
    const at = {x: top.x, y: top.y}
    const [hull, mast, ropes] = [new Shape(), new Shape(), new Shape()]
    for (let t = 0; t < p.length; t += 9) {
      const corners = [t, t + 3, t + 6]
      const high = corners.some(i => p[i + 1]! > air)
      const loose = high && corners.some(i => p[i + 1]! < air && hypot(p[i]! - top.x, p[i + 2]! - top.z) > 0.08)
      if (high && !loose) for (const i of corners) at.y = min(at.y, p[i + 1]!)
      const to = high ? (loose ? ropes : mast) : hull
      for (const what of ['position', 'normal', 'color'] as const) for (let i = t; i < t + 9; i++) to[what].push(s[what][i]!)
      for (let i = (t / 9) * 12; i < (t / 9 + 1) * 12; i++) to.fx.push(s.fx[i]!)
    }
    m = {hull, mast, ropes, ...at}
  }
  maszty.set(key, m)
  return m
}

// --- Kilwater ---

/** Piana na wodzie: płaskie płatki, które rosną i gasną. Miejsca są stałe, a nowy płatek zajmuje najstarsze. */
class Kilwater {
  readonly #mesh: InstancedMesh
  readonly #all = Array.from({length: FOAM}, () => ({x: 0, z: 0, vx: 0, vz: 0, turn: 0, long: 0, wide: 0, life: 1, age: 9, tone: 1}))
  #next = 0
  readonly #m = new Matrix4()
  readonly #q = new Quaternion()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #tone = new Color()

  constructor(scene: Scene) {
    const p: number[] = []
    // Kanciasty, bo świat jest z płaskich ścianek
    const rim = [0, 1, 2, 3, 4, 5, 6].map(i => [cos((i / 7) * PI * 2) * (i % 2 ? 0.42 : 0.5), sin((i / 7) * PI * 2) * 0.5] as const)
    rim.forEach(([x, z], i) => {
      const [nx, nz] = rim[(i + 1) % 7]!
      p.push(0, 0, 0, nx, 0, nz, x, 0, z)
    })
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
    // Gasną do czerni, a przy dodawaniu światła czerń to nic
    const material = new MeshBasicMaterial({transparent: true, depthWrite: false, blending: AdditiveBlending})
    this.#mesh = new InstancedMesh(geometry, material, FOAM)
    this.#mesh.setColorAt(0, this.#tone)
    this.#mesh.frustumCulled = false
    this.#mesh.renderOrder = 2
    this.#mesh.count = 0
    scene.add(this.#mesh)
  }

  add(x: number, z: number, vx: number, vz: number, turn: number, long: number, wide: number, life: number, tone = 1): void {
    Object.assign(this.#all[this.#next]!, {x, z, vx, vz, turn, long, wide, life, age: 0, tone})
    this.#next = (this.#next + 1) % FOAM
  }

  update(dt: number): void {
    let n = 0
    const light = 0.4 * (1 - env.night.value * 0.72)
    const high = 0.03 * (0.6 + env.wind.value.y * 1.3)
    const slow = exp(-dt * 0.9)
    for (const f of this.#all) {
      const u = (f.age += dt) / f.life
      if (u >= 1) continue
      f.x += f.vx * dt
      f.z += f.vz * dt
      f.vx *= slow
      f.vz *= slow
      const k = 0.55 + 1.15 * (1 - (1 - u) ** 2)
      this.#at.set(f.x, WATER_LEVEL + 0.024 + max(0, waveAt(f.x, f.z)) * high, f.z)
      this.#m.compose(this.#at, this.#q.setFromAxisAngle(UP, -f.turn), this.#size.set(f.long * k, 1, f.wide * k))
      this.#mesh.setMatrixAt(n, this.#m)
      this.#mesh.setColorAt(n++, this.#tone.setScalar(light * f.tone * min(1, u * 9) * (1 - u) ** 1.4))
    }
    this.#mesh.count = n
    this.#mesh.visible = n > 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.#mesh.instanceColor!.needsUpdate = true
  }
}

/** Biały wąs pod dziobem: skręcona płetwa wody po prawej burcie */
function was(): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  const steps = 5
  const up = (t: number): number => sin(min(1, t * 1.25) * PI) * 0.9 + 0.1
  const at = (t: number, h: number, far: number): [number, number, number] => [-t, up(t) * h, (0.1 + t * 0.9) * far]
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i / steps, (i + 1) / steps]
    const wall = [at(a, 0, 1), at(b, 0, 1), at(b, 1, 0.72), at(a, 1, 0.72)] as const
    const lip = [at(a, 1, 0.72), at(b, 1, 0.72), at(b, 0.72, 1.18), at(a, 0.72, 1.18)] as const
    for (const [q, c] of [
      [wall, '#ffffff'],
      [lip, '#e6f5fb']
    ] as const)
      s.quad(q[0], q[1], q[2], q[3], c).quad(q[3], q[2], q[1], q[0], '#d5edf6')
  }
  return s
}

/** Góra lodowa; dziewięć dziesiątych jest pod wodą i tylko czeka */
function gora(seed: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.7})
  const ice = ['#e4f5fb', '#c6e6f3', '#f4fcff', '#a9d6e9']
  s.ico(0, 0.1, 0, 0.8, ice, {jag: 0.3, seed: seed + 1, detail: 1})
  s.ico(0.28, 0.45, -0.16, 0.52, ice, {jag: 0.34, seed: seed + 5, detail: 1})
  s.ico(-0.42, 0.2, 0.3, 0.4, ice, {jag: 0.3, seed: seed + 9})
  return s.ico(0.34, 0.95, -0.14, 0.3, ice, {jag: 0.4, seed: seed + 13})
}

// --- Statki ---

/** To, czego nie ma w wiadomościach: skąd statek płynie na ekranie i jak się kołysze */
interface Wyglad {
  tx: number
  ty: number
  quiet: number
  y: number
  pitch: number
  roll: number
  v: number
  angle: number
  turn: number
  /** Żagiel, zanim wciągnie go załoga, i jego wychył: -1 lewa burta, 1 prawa */
  sail: number
  boom: number
  /** Faza wiosła i to, czy ktoś teraz wiosłuje */
  oar: number
  pull: number
  /** Położony maszt i schylona załoga pod mostem, 0-1 */
  fold: number
  duck: number
  /** Klapy na dziobie i na rufie: 1 = podniesiona. `przod` to koniec, którym prom ostatnio płynął. */
  klapy: [number, number]
  przod: 1 | -1
  spin: number
  /** Dokąd patrzą działa względem dziobu, do kiedy i jak bardzo już się obróciły, 0-1 */
  turret: number
  aimed: number
  ready: number
  foam: number
  smoke: number
  far: number
  /** Czy ma pełny model i jak pilnie go potrzebuje: im mniej, tym pilniej */
  close: boolean
  rank: number
  boat: Boat
  /** Pod czym leży pełny model i sylwetka */
  key: string
  farKey: string
  color: string
  sails: boolean
  matrix: Matrix4
  deck: Lamp
  beam: Lamp
  left: Lamp
  right: Lamp
  lantern: Lamp
}

interface Czesc {
  part: StatekPart
  copies: Kopie
  /** Żagiel wybrzuszony w drugą stronę */
  other: Kopie | null
}

interface Szkutnia {
  near: Kopie
  parts: Czesc[]
  /** Osobno tylko tam, gdzie da się go położyć */
  mast: (Pick<Maszt, 'x' | 'y'> & {pole: Kopie; ropes: Kopie}) | null
}

export interface Miejscowka {
  x: number
  y: number
  z: number
  yaw: number
  sits: boolean
  crew: Zaloga
}
/** Stoi na swoim miejscu z rękami na czymś albo chodzi po pokładzie */
export type NaStatku = Omit<Miejscowka, 'crew'> & {crew: Zaloga | null; krok?: Spacer}

/** Ktoś, kto chodzi po pokładzie w rejsie; miejsce i kierunek liczą się od środka statku */
export interface Spacer extends NaPokladzie {
  kat: number
  speed: number
  run: boolean
}

const TOURISTS = [
  ['#e8743b', '#f0c39a'],
  ['#3f9fc7', '#c98a5a'],
  ['#f0bf2a', '#8d5a3a'],
  ['#8f5aa8', '#f3d2b0'],
  ['#d2483c', '#e9b894'],
  ['#4f9a5b', '#a8714a'],
  ['#33507e', '#f1c8a4'],
  // Kapitan do wynajęcia
  ['#f4f1e8', '#e0b08a']
] as const
const KAPITAN = TOURISTS.length - 1
const TOURIST_TALL = 0.27
/** Od tylu pól na pokładach jest coraz mniej figurek, aż z najdalsza nie ma nikogo */
const TLUM = [12, 40] as const
/** Tylu pasażerów rysuje się naraz na wszystkich statkach: na słabym sprzęcie i na dobrym */
const PASAZEROW = [90, 300] as const
/** Garstkę widać zawsze całą, choćby reszta statku stała pusta */
const GARSTKA = 6
/** Tyle sekund opada klapa promu */
const KLAPA = 1.1
/** Tak wysoko nad plażą wisi poduszkowiec */
const LOT = 0.05
/** Wysokość latarni na rufie małej łodzi */
const LANTERN = 0.36

/** Statki na wodzie: własny, cudze i te na kotwicy */
export class Statki {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #yard = new Map<string, Szkutnia>()
  readonly #small = new Map<string, Kopie>()
  readonly #parts = new Map<Shape, {copies: Kopie; other: Kopie | null}>()
  readonly #looks = new Map<number, Wyglad>()
  readonly #foam: Kilwater
  readonly #bow: readonly [Kopie, Kopie]
  readonly #people: readonly Kopie[]
  readonly #ice: readonly Kopie[]
  readonly #lantern: Kopie
  readonly #wozy: Wozy
  readonly #towar: TowarNaPokladzie
  readonly #tablice: TabliceKursu
  readonly #spacery = new Map<number, Spacer>()
  /** Własny spacer po pokładzie prowadzi cechy/sternik.ts */
  moj: Spacer | null = null
  #floes: Gora[] = []
  #floesAt = 0
  readonly #names: Sprite[] = []
  readonly #queue: Wyglad[] = []
  /** Do kiedy odpocząć po budowie pełnego modelu */
  #rest = 0
  #ticked = false
  #x = 0
  #z = 0
  /** Kto stoi na którym pokładzie; sternik zawsze pierwszy */
  readonly #crews = new Map<number, number[]>()
  /** Statek pod moim sterem: prowadzi go cechy/sternik.ts, więc tutaj nikt go nie wygładza */
  mine: number | null = null
  /** Faza i siła moich wioseł, 0-1 */
  readonly oar = {phase: 0, pull: 0}
  readonly #part = new Matrix4()
  /** Położenie masztu statku, który właśnie się rysuje */
  readonly #down = new Matrix4()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  readonly #q = new Quaternion()
  readonly #tilt = new Quaternion()

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.#foam = new Kilwater(scene)
    const right = was()
    this.#bow = [new Kopie(scene, right.build(), 16, false), new Kopie(scene, mirrored(right).build(), 16, false)]
    this.#people = TOURISTS.map(([body, head]) => {
      const s = peg(new Shape().look({season: 'czysty'}), 0, 0, 0, TOURIST_TALL, body, head)
      return new Kopie(scene, s.build(), 8)
    })
    this.#ice = [0, 1, 2].map(i => new Kopie(scene, gora(i * 20).build(), 8))
    const lamp = new Shape().look({season: 'czysty'})
    lamp.box(0, 0, 0, 0.014, LANTERN - 0.02, 0.014, '#7a5230').box(0, LANTERN + 0.022, 0, 0.05, 0.014, 0.05, '#33343c')
    lamp.as({neon: 1}, s => s.box(0, LANTERN - 0.02, 0, 0.034, 0.042, 0.034, '#ffdf9a'))
    this.#lantern = new Kopie(scene, lamp.build(), 8, false)
    this.#wozy = new Wozy(scene)
    this.#towar = new TowarNaPokladzie(scene)
    this.#tablice = new TabliceKursu(scene)
    world.on('statek-gone', id => this.#looks.delete(id))
  }

  // --- Położenie ---

  #look(b: Boat): Wyglad {
    let l = this.#looks.get(b.info.id)
    if (l) return l
    l = {
      tx: b.tx,
      ty: b.ty,
      quiet: 9,
      y: WATER_LEVEL,
      pitch: 0,
      roll: 0,
      v: 0,
      angle: b.angle,
      turn: 0,
      sail: b.info.sail ?? 0,
      boom: 0.3,
      oar: 0,
      pull: 0,
      fold: 0,
      duck: 0,
      klapy: [b.info.rampa === 1 ? 0 : 1, b.info.rampa === -1 ? 0 : 1],
      przod: 1,
      spin: 0,
      turret: 0,
      aimed: 0,
      ready: 0,
      foam: 0,
      smoke: 0,
      far: Infinity,
      close: false,
      rank: 0,
      boat: b,
      key: '',
      farKey: '',
      color: '',
      sails: false,
      matrix: new Matrix4(),
      deck: {x: 0, z: 0, r: 2, color: '#ffd9a0', power: 0.7},
      beam: {x: 0, z: 0, r: 6, color: '#fff1d0', power: 1, angle: 0, cone: 0.36},
      left: {x: 0, z: 0, r: 1.3, color: '#ff3b28', power: 0.9, halo: 0.55, floor: WATER_LEVEL},
      right: {x: 0, z: 0, r: 1.3, color: '#35ff7d', power: 0.8, halo: 0.55, floor: WATER_LEVEL},
      lantern: {x: 0, z: 0, r: 1.8, color: '#ffcf87', power: 0.9, halo: 0.6, floor: WATER_LEVEL, own: true}
    }
    this.#looks.set(b.info.id, l)
    return l
  }

  /** Między wieściami statek płynie dalej tam, dokąd płynął, a różnica rozchodzi się po trochu */
  #follow(b: Boat, l: Wyglad, dt: number): void {
    // Rejs z kapitanem policzył już świat, z zegara
    if (b.info.rejs) {
      if (b.v) l.przod = b.v > 0 ? 1 : -1
      return
    }
    if (b.tx !== l.tx || b.ty !== l.ty) l.quiet = 0
    else l.quiet += dt
    if (l.quiet > 0.4) b.v *= exp(-dt * 3)
    if (abs(b.v) > 0.02) {
      b.tx += cos(b.tangle) * b.v * dt
      b.ty += sin(b.tangle) * b.v * dt
    }
    l.tx = b.tx
    l.ty = b.ty
    // Laweta i stocznia przestawiają statek o pół świata: bez przejazdu przez las
    const jump = hypot(b.tx - b.x, b.ty - b.y) > 8
    const ease = jump ? 1 : 1 - exp(-dt * 6)
    b.x += (b.tx - b.x) * ease
    b.y += (b.ty - b.y) * ease
    b.angle += turnTo(b.angle, b.tangle) * (jump ? 1 : 1 - exp(-dt * 5))
  }

  /** Położenia na tę klatkę. Trzeba je znać przed ludźmi, bo inaczej załoga jechałaby klatkę za pokładem. */
  tick(dt: number): void {
    this.#ticked = true
    this.#crews.clear()
    for (const w of world.players.values()) {
      const id = w.info.statek
      if (id == null) continue
      const crew = this.#crews.get(id)
      const b = world.statki.get(id)
      const helm = b?.info.helm === w.info.id
      // Kroków na pokładzie nikt nie wysyła, a bez nich świat uznałby załogę za zgubioną daleko za rufą
      if (b) [w.tx, w.ty] = [b.tx, b.ty]
      if (w.info.na) {
        this.#spaceruj(w.info.id, w.info.na, w.run, dt)
        continue
      }
      this.#spacery.delete(w.info.id)
      if (!crew) this.#crews.set(id, [w.info.id])
      else if (helm) crew.unshift(w.info.id)
      else crew.push(w.info.id)
    }
    const time = serverNow()
    const wind = windAt(time)
    for (const b of world.statki.values()) {
      const l = this.#look(b)
      l.far = Infinity
      if (b.info.hauled) continue
      const sunk = b.info.sunk === undefined ? 0 : clamp((time - b.info.sunk) / SINK_MS, 0, 1)
      if (sunk === 1) continue
      if (b.info.id !== this.mine) this.#follow(b, l, dt)
      const far = hypot(b.x - this.#x, b.y - this.#z)
      if (far > FAR + 7) continue
      const m = miaraOf(b.info.type)
      l.far = max(0, far - m.front)
      this.#row(b, l, dt)
      if (l.far < LIT) this.#bridge(b, l, m, dt)
      this.#rock(b, l, m, dt, wind, time)
      if (sunk) this.#sink(l, m, sunk)
    }
  }

  #spaceruj(kto: number, {u, v}: NaPokladzie, run: boolean, dt: number): void {
    if (kto === ui.me?.id && this.moj) {
      this.#spacery.set(kto, this.moj)
      return
    }
    let p = this.#spacery.get(kto)
    if (!p) this.#spacery.set(kto, (p = {u, v, kat: 0, speed: 0, run}))
    const ease = 1 - exp(-dt * 11)
    const [du, dv] = [(u - p.u) * ease, (v - p.v) * ease]
    const speed = dt ? hypot(du, dv) / dt : 0
    if (speed > 0.15) p.kat = atan2(dv, du)
    p.speed += ((speed > 0.15 ? speed : 0) - p.speed) * min(1, dt * 12)
    Object.assign(p, {u: p.u + du, v: p.v + dv, run})
  }

  /** Faza wioseł musi być znana przed ludźmi, bo to za nimi idą ręce */
  #row(b: Boat, l: Wyglad, dt: number): void {
    if (b.info.id === this.mine) {
      l.oar = this.oar.phase
      l.pull = this.oar.pull
      return
    }
    const type = statekType(b.info.type)
    l.pull += ((rows(type) && abs(l.v) > 0.25 && l.sail < 0.1 ? 1 : 0) - l.pull) * min(1, dt * 4)
    l.oar = (l.oar + dt / 1.15) % 1
  }

  /** Zanim dziób wpłynie pod most, maszt leży, a załoga się schyla */
  #bridge(b: Boat, l: Wyglad, m: Miara, dt: number): void {
    const [c, s] = [cos(b.angle), sin(b.angle)]
    let room = Infinity
    const ahead = m.front + 0.7 + max(0, b.v) * 0.8
    for (let u = m.back - max(0, -b.v) * 0.8; u <= ahead; u += 0.45) room = min(room, clearance(morze, b.x + c * u, b.y + s * u))
    const low = folds(statekType(b.info.type)) && room < m.tall + 0.1
    l.fold = clamp(l.fold + (low ? dt : -dt) / 0.8, 0, 1)
    const over = min(clearance(morze, b.x, b.y), clearance(morze, b.x + c * 0.35, b.y + s * 0.35))
    // Siedzący sięga 0,3 pola nad ławkę, a nad pokładem stojącym też brakuje mniej więcej tyle
    l.duck += (clamp((0.46 - over) / 0.1, 0, 1) - l.duck) * min(1, dt * 7)
  }

  /** Fala podnosi dziób, zakręt kładzie na burtę, a wiatr w żaglach pochyla */
  #rock(b: Boat, l: Wyglad, m: Miara, dt: number, wind: Wiatr, time: number): void {
    const type = statekType(b.info.type)
    const [c, s] = [cos(b.angle), sin(b.angle)]
    // Z rampą na pomoście prom stoi jak przymurowany, bo po jego pokładzie jeżdżą auta
    const lad = naLadzie(world, type, b)
    const amp = b.info.rampa || lad ? 0 : swell(world.kind(Math.floor(b.x), Math.floor(b.y))) * (0.6 + wind.force * 1.3)
    // Sama tafla na ekranie jest łagodna, więc sztorm widać dopiero po tym, jak rzuca statkiem
    const wild = 0.7 + seaAt(morze, type, b.x, b.y, time).waves * 1.9
    // Długi kadłub leży na kilku falach naraz, więc prawie ich nie czuje
    const light = 1 / (0.75 + type.length * 0.32)
    const reach = min(type.length * 0.45, 1.1)
    const [bow, stern] = [waveAt(b.x + c * reach, b.y + s * reach), waveAt(b.x - c * reach, b.y - s * reach)]
    const [right, left] = [waveAt(b.x - s * m.half, b.y + c * m.half), waveAt(b.x + s * m.half, b.y - c * m.half)]
    if (dt) {
      l.turn += (turnTo(l.angle, b.angle) / dt - l.turn) * min(1, dt * 5)
      l.angle = b.angle
      const gain = (b.v - l.v) / max(dt, 0.008)
      l.v += (b.v - l.v) * min(1, dt * 8)
      const up = (abs(l.v) / max(1, type.speed)) * (type.fuel ? 0.07 : 0.025)
      const pitch = ((bow - stern) * amp * wild * 1.3) / max(0.35, reach) + clamp(gain * 0.01, -0.05, 0.05) + up
      const press = sin(wind.angle - b.angle) * wind.force * l.sail * 0.34
      const roll = ((left - right) * amp * wild * 1.5) / max(0.3, m.half) + (press - l.turn * l.v * 0.045) * min(1, light * 1.5)
      const ease = min(1, dt * (2.2 + 5 * light))
      // Poduszkowiec wchodzi na brzeg najpierw dziobem, a na lądzie z włączoną dmuchawą wisi tuż nad trawą
      const grunt = (u: number): number => (type.poduszka ? max(WATER_LEVEL, world.gen.height(b.x + c * u, b.y + s * u)) : WATER_LEVEL)
      const [nos, srodek, tyl] = [grunt(reach), grunt(0), grunt(-reach)]
      const dno = max(srodek, (nos + tyl) / 2) + (lad ? (prowadzony(b) ? LOT : 0.01) : 0)
      const skos = atan2(nos - tyl, reach * 2)
      l.pitch += (clamp(pitch * light * 1.5, -0.2, 0.22) + skos - l.pitch) * ease
      l.roll += (clamp(roll, -0.42, 0.42) - l.roll) * ease
      l.y += (dno + ((bow + stern) / 2) * amp * light - l.y) * min(1, dt * 9)
    }
    const unik = uniki.get(b.info.id)
    this.#q.setFromAxisAngle(UP, -b.angle - (unik?.kat ?? 0))
    this.#q
      .multiply(this.#tilt.setFromAxisAngle(SIDE, l.pitch))
      .multiply(this.#tilt.setFromAxisAngle(LONG, l.roll + (unik?.kat ?? 0) * 0.5))
    const bok = unik?.bok ?? 0
    l.matrix.compose(this.#at.set(b.x - s * bok, l.y, b.y + c * bok), this.#q, this.#size.set(1, 1, 1))
  }

  /** Dostojnie: najpierw lekki przechył, potem dziób pod wodę, a na końcu rufa staje i znika */
  #sink(l: Wyglad, m: Miara, t: number): void {
    const nose = smooth(0.05, 0.75, t) * 0.32 + smooth(0.7, 0.95, t) * 0.6
    const down = smooth(0.1, 0.8, t) * m.tall * 0.5 + smooth(0.78, 1, t) * (m.front * 1.3 + m.tall)
    l.matrix.multiply(this.#part.makeRotationZ(-nose)).multiply(this.#part.makeRotationX(smooth(0, 0.4, t) * 0.13))
    l.matrix.elements[13]! -= down
  }

  // --- Rysowanie ---

  update(f: Frame): void {
    if (!this.#ticked) this.tick(f.dt)
    this.#ticked = false
    this.#x = f.x
    this.#z = f.y
    this.#choose(f.stage.high)
    this.#build()
    const wind = windAt(f.time)
    const near: {b: Boat; far: number; top: number}[] = []
    this.#towar.begin()
    for (const b of world.statki.values()) {
      const l = this.#look(b)
      if (l.far > FAR) continue
      const m = miaraOf(b.info.type)
      this.#draw(b, l, wind, f.dt)
      this.#towar.poloz(b.info, l.matrix, f.dt)
      this.#auta(b, l)
      this.#wake(b, l, m, f.dt)
      if (statekType(b.info.type).poduszka && prowadzony(b)) this.#dmucha(b, l, m, f.dt)
      if (l.far < LIT) this.#shine(b, l, m, f.dt)

      const napis = l.close && b.info.kurs ? naTablice(b.info.kurs) : null
      if (napis) this.#tablice.add(b.info.type, b.info.color, napis, l.matrix)
      // Własną nazwę widać na tabliczce pulpitu
      if (l.far < 7 && b.info.id !== ui.me?.statek) near.push({b, far: l.far, top: l.y + min(m.tall, 1.6)})
    }
    this.#towar.end()
    // Kolejka jest od najbliższego, więc gdy figurek zabraknie, to dla tych w oddali
    let zostalo: number = PASAZEROW[f.stage.high ? 1 : 0]
    for (const l of this.#queue) if (l.far < TLUM[1]) zostalo -= this.#guests(l.boat, l, zostalo, f.stage.high)
    for (const c of this.#small.values()) c.flush()
    for (const {near: hull, mast} of this.#yard.values()) {
      hull.flush()
      mast?.pole.flush()
      mast?.ropes.flush()
    }
    for (const p of this.#parts.values()) {
      p.copies.flush()
      p.other?.flush()
    }
    this.#kolejki(f)
    this.#wozy.flush()
    this.#tablice.flush()
    this.#floating(f)
    for (const c of [...this.#bow, ...this.#people, ...this.#ice, this.#lantern]) c.flush()
    this.#foam.update(f.dt)
    this.#tags(near, f)
  }

  /** Auta mieszkańców na pokładzie; obok aut graczy, a nie w nich */
  #auta(b: Boat, l: Wyglad): void {
    const ile = (b.info.kurs?.wozy ?? []).reduce((sum, [, n]) => sum + n, 0)
    if (!ile || l.far > LIT) return
    const type = statekType(b.info.type)
    const gracze: NaPokladzie[] = []
    for (const a of world.autos.values())
      if (a.info.prom?.statek === b.info.id) gracze.push(a.info.prom)
      else if (b.info.rampa && hypot(a.x - b.x, a.y - b.y) < type.length) gracze.push(zeSwiata(b, a.x, a.y))
    this.#wozy.naPokladzie(b.info.id, type, ile, l.przod, l.matrix, gracze)
  }

  #kolejki(f: Frame): void {
    for (const s of world.stations.values()) {
      if (s.layer !== 'woda' || !s.wozy || hypot(s.x - f.x, s.y - f.y) > LIT) continue
      const ile = Object.values(s.wozy).reduce((sum, n) => sum + n, 0)
      if (ile) this.#wozy.kolejka(s, ile, f.dt, f.now)
    }
  }

  /** Góry lodowe w okolicy. Stoją od pory roku do pory roku, więc wystarczy szukać ich co sekundę. */
  #floating(f: Frame): void {
    if (f.now > this.#floesAt) {
      this.#floesAt = f.now + 1000
      this.#floes = goryNear(morze, f.x, f.y, 70, f.time)
    }
    for (const {x, y, r, seed} of this.#floes) {
      this.#q.setFromAxisAngle(UP, seed * 6)
      this.#q.multiply(this.#tilt.setFromAxisAngle(SIDE, sin(env.time.value * 0.5 + seed * 9) * 0.035))
      this.#at.set(x, WATER_LEVEL + waveAt(x, y) * 0.02, y)
      this.#ice[Math.floor(seed * 2.99)]!.add(this.#part.compose(this.#at, this.#q, this.#size.set(r, r, r)))
      if (Math.random() < f.dt * 0.8) this.#foam.add(x, y, 0, 0, seed * 6, r * 2.1, r * 2.1, 3, 0.4)
    }
  }

  /** Pełny model dostają najbliżsi, a ci z załogą przed pustymi */
  #choose(high: boolean): void {
    const q = this.#queue
    q.length = 0
    for (const b of world.statki.values()) {
      const l = this.#look(b)
      if (l.far > FAR) {
        l.close = false
        continue
      }
      const {type, color, sail} = b.info
      const sails = statekType(type).sail !== undefined && (sail ?? 0) > 0.3
      if (l.color !== color || l.sails !== sails) {
        Object.assign(l, {color, sails})
        l.key = `${type}|${color}`
        l.farKey = `${l.key}|${sails}`
      }
      l.boat = b
      l.rank = l.far - (l.close ? STICKY : 0) - (this.#crews.has(b.info.id) ? 10 : 0) - (b.info.id === ui.me?.statek ? 1000 : 0)
      q.push(l)
    }
    q.sort((m, n) => m.rank - n.rank)
    const most = CLOSE[high ? 1 : 0]
    let n = 0
    for (const l of q) {
      l.close = n < most && l.far < 20 + statekType(l.boat.info.type).length * 1.5 + (l.close ? STICKY : 0)
      if (l.close) n++
    }
  }

  /** Najpierw każdy ma sylwetkę, a dopiero potem najbliżsi po kolei dostają pełny model, najwyżej jeden na klatkę */
  #build(): void {
    const from = performance.now()
    let sketched = false
    for (const l of this.#queue) {
      if (this.#small.has(l.farKey)) continue
      if (sketched && performance.now() - from > SKETCH_MS) return
      sketched = true
      const {type, color} = l.boat.info
      const shape = statekModelFar(type, color, l.sails)
      measure(type, shape)
      this.#small.set(l.farKey, new Kopie(this.#scene, shape.build()))
    }
    if (sketched || from < this.#rest) return
    const next = this.#queue.find(l => l.close && !this.#yard.has(l.key))
    if (!next) return
    this.#szkutnia(next.boat.info.type, next.color, next.key)
    const now = performance.now()
    this.#rest = now + (now - from) * 4
  }

  #szkutnia(type: string, color: string, key: string): void {
    measure(type, statekModel(type, color))
    const parts = statekParts(type, color).flatMap((part): Czesc[] => {
      if (!part.shape) return []
      let made = this.#parts.get(part.shape)
      if (!made) {
        made = {
          copies: new Kopie(this.#scene, part.shape.build(), 4, !SHADELESS.has(part.kind)),
          other: part.belly ? new Kopie(this.#scene, mirrored(part.shape).build()) : null
        }
        this.#parts.set(part.shape, made)
      }
      return [{part, ...made}]
    })
    const mast = masztOf(type, color)
    const made: Szkutnia = {
      near: new Kopie(this.#scene, (mast?.hull ?? statekModel(type, color)).build()),
      parts,
      mast: mast && {
        x: mast.x,
        y: mast.y,
        pole: new Kopie(this.#scene, mast.mast.build()),
        ropes: new Kopie(this.#scene, mast.ropes.build())
      }
    }
    this.#yard.set(key, made)
  }

  #draw(b: Boat, l: Wyglad, wind: Wiatr, dt: number): void {
    const made = l.close ? this.#yard.get(l.key) : undefined
    if (!made) {
      this.#small.get(l.farKey)?.add(l.matrix)
      return
    }
    made.near.add(l.matrix)
    this.#animate(b, l, wind, dt)
    const {mast} = made
    if (mast) {
      // Najpierw zjeżdża żagiel, a dopiero potem kładzie się maszt
      const down = this.#down.makeTranslation(mast.x, mast.y, 0).multiply(this.#part.makeRotationZ(smooth(0.25, 1, l.fold) * 1.53))
      down.multiply(this.#part.makeTranslation(-mast.x, -mast.y, 0)).premultiply(l.matrix)
      mast.pole.add(down)
      if (l.fold < 0.1) mast.ropes.add(l.matrix)
    }
    for (const {part, copies, other} of made.parts) {
      if (part.kind === 'rampa') {
        copies.add(klapaNa(part, l.klapy[part.x > 0 ? 0 : 1], this.#part).premultiply(l.matrix))
        continue
      }
      if ((part.kind === 'sruba' && l.far > SCREW) || (part.kind === 'zagiel' && l.fold > 0.35)) continue
      const flip = other !== null && l.boom < 0
      this.#pose(part, l, wind, b.angle)
      const up = mast && (part.kind === 'zagiel' || part.y > mast.y + 0.1)
      this.#part.compose(this.#at.set(part.x, part.y, part.z), this.#q, this.#size).premultiply(up ? this.#down : l.matrix)
      ;(flip ? other : copies).add(this.#part)
    }
  }

  #animate(b: Boat, l: Wyglad, wind: Wiatr, dt: number): void {
    const type = statekType(b.info.type)
    l.sail += clamp((b.info.sail ?? 0) - l.sail, -dt * 0.7, dt * 0.7)
    const off = offWind(b.angle, wind)
    // Bom otwiera się tym szerzej, im bardziej z tyłu wieje, a pod wiatr żagiel łopocze
    const flap = off < 0.72 ? sin(env.time.value * 17 + b.info.id) * 0.13 : sin(env.time.value * 2.1) * 0.02
    const want = (sin(wind.angle - b.angle) >= 0 ? 1 : -1) * clamp((off - 0.5) * 0.42, 0.05, 1) + flap
    l.boom += (want - l.boom) * min(1, dt * 2.6)
    l.spin += dt * (l.v / max(1, type.speed)) * PI * 2
    for (const i of [0, 1] as const) l.klapy[i] = clamp(l.klapy[i] + (b.info.rampa === (i ? -1 : 1) ? -dt : dt) / KLAPA, 0, 1)
    l.ready += clamp((performance.now() < l.aimed ? 1 : 0) - l.ready, -dt * 0.7, dt * 5)
  }

  /** Obrót i skala ruchomej części na tę klatkę; oba zostają w polach roboczych */
  #pose(part: StatekPart, l: Wyglad, wind: Wiatr, angle: number): void {
    const swing = part.swing ?? 0
    this.#size.set(1, 1, 1)
    if (part.kind === 'zagiel') {
      const sail = l.sail * (1 - smooth(0, 0.35, l.fold))
      // Bom ucieka na zawietrzną, a reja ustawia się w poprzek wiatru, czyli odwrotnie
      this.#q.setFromAxisAngle(UP, part.turn + l.boom * swing * (part.belly ? 1 : -1))
      this.#size.set(0.35 + 0.65 * sail, 0.1 + 0.9 * sail, part.belly ? 0.35 + 0.65 * sail : 1)
    } else if (part.kind === 'wioslo') {
      const [turn, tilt] = strokeOf(part, l.oar, l.pull)
      this.#q.setFromAxisAngle(UP, turn).multiply(this.#tilt.setFromAxisAngle(LONG, tilt))
    } else if (part.kind === 'wieza') {
      this.#q.setFromAxisAngle(UP, part.turn - clamp(turnTo(-part.turn, l.turret), -swing, swing) * l.ready)
    } else if (part.kind === 'bandera') {
      const [bx, bz] = [cos(wind.angle) * wind.force * 5 - cos(angle) * l.v, sin(wind.angle) * wind.force * 5 - sin(angle) * l.v]
      this.#q.setFromAxisAngle(UP, PI - turnTo(angle, atan2(bz, bx)))
    } else {
      const spin = part.kind === 'radar' ? env.time.value * PI * 2 : l.spin
      const axis = part.axis === 'x' ? LONG : part.axis === 'z' ? SIDE : UP
      this.#q.setFromAxisAngle(axis, (part.rate ?? 1) * spin * (part.axis === 'z' ? -1 : 1))
      if (part.turn) this.#q.premultiply(this.#tilt.setFromAxisAngle(UP, part.turn))
    }
  }

  #wake(b: Boat, l: Wyglad, m: Miara, dt: number): void {
    const v = abs(l.v)
    if (v < 0.3 || l.far > 50 || b.info.sunk !== undefined) return
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const long = m.front - m.back
    const {poduszka} = statekType(b.info.type)

    const put = (along: number, side: number, out: number, size: number, wide: number, life: number, tone: number): void =>
      this.#foam.add(
        b.x + c * along - s * side + (Math.random() - 0.5) * 0.06,
        b.y + s * along + c * side + (Math.random() - 0.5) * 0.06,
        -s * out + c * l.v * 0.12,
        c * out + s * l.v * 0.12,
        b.angle + (Math.random() - 0.5) * 0.5,
        size,
        wide,
        life,
        tone
      )
    l.foam += v * dt
    const step = (0.13 + long * 0.045) * (l.far > 24 ? 2 : 1)
    const force = min(1, v / 3.5)
    if (l.foam > step) {
      l.foam %= step
      const way = l.v > 0 ? 1 : -1
      const [bow, stern] = way > 0 ? [m.front, m.back] : [m.back, m.front]
      // Za rufą woda się kotłuje, a od dziobu rozchodzą się dwa wąsy
      put(
        stern - way * 0.05,
        (Math.random() - 0.5) * m.half,
        0,
        0.24 + m.half * 0.7,
        0.16 + m.half * 0.75,
        1.5 + long * 0.35,
        0.45 + force * 0.55
      )
      for (const side of [-1, 1])
        put(
          bow - way * long * 0.2,
          side * m.half * 0.85,
          side * (0.16 + v * 0.13),
          0.24 + long * 0.045,
          0.09 + long * 0.012,
          1.3 + long * 0.22,
          0.35 + force * 0.6
        )
    }
    // Poduszkowiec nie pruje wody dziobem, więc nie ma wąsów
    if (v < 0.9 || l.v < 0 || l.far > 40 || poduszka) return
    const k = min(1.25, v / max(2.2, statekType(b.info.type).speed)) * min(1, 0.32 + long * 0.11)
    this.#at.set(b.x + c * m.front * 0.93, WATER_LEVEL - 0.01, b.y + s * m.front * 0.93)
    this.#q.setFromAxisAngle(UP, -b.angle)
    this.#size.set(k * 0.95, k * 0.26, k * 0.36 + m.half * 0.22)
    this.#part.compose(this.#at, this.#q, this.#size)
    for (const side of this.#bow) side.add(this.#part)
  }

  /** Powietrze ucieka spod fartucha: na wodzie niesie bryzgi, a na plaży piach */
  #dmucha(b: Boat, l: Wyglad, m: Miara, dt: number): void {
    const v = abs(l.v)
    if (l.far > 30 || Math.random() > dt * (8 + v * 6)) return
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const side = Math.random() < 0.5 ? -1 : 1
    const along = m.back + Math.random() * (m.front - m.back) * 0.9
    const [x, z] = [b.x + c * along - s * side * m.half, b.y + s * along + c * side * m.half]
    const kind = world.kind(Math.floor(x), Math.floor(z))
    const out = side * (0.5 + v * 0.12)
    this.#puffs.add(x, l.y + 0.03, z, {
      color: isWater(kind) ? '#eef8fc' : kind === Terrain.BEACH ? '#e6d3a0' : '#c9c295',
      size: 0.05 + m.half * 0.04,
      grow: 2.4,
      life: 0.7 + m.half * 0.3,
      vy: 0.28,
      vx: -s * out,
      vz: c * out
    })
  }

  /** Nocą czerwone z lewej, zielone z prawej i reflektor na wodzie; do tego dym z kominów */
  #shine(b: Boat, l: Wyglad, m: Miara, dt: number): void {
    const type = statekType(b.info.type)
    const [c, s] = [cos(b.angle), sin(b.angle)]
    const sinking = b.info.sunk !== undefined
    if (env.night.value > 0.12 && l.far < 34 && !(sinking && l.matrix.elements[13]! < WATER_LEVEL - m.tall)) {
      const glow = (lamp: Lamp, x: number, y: number, z: number): void => {
        this.#at.set(x, y, z).applyMatrix4(l.matrix)
        lamp.x = this.#at.x
        lamp.y = this.#at.y
        lamp.z = this.#at.z
        lamps.flash(lamp)
      }
      l.deck.r = 1.6 + type.length * 0.42
      l.deck.power = 0.5 + min(0.6, type.length * 0.06)
      glow(l.deck, 0, 0.35, 0)
      const sails = prowadzony(b) && !sinking
      if (sails && this.#yard.has(l.key)) {
        const [right, left] = statekLights(b.info.type)
        if (right && left) {
          glow(l.right, right.x, right.y, right.z + 0.02)
          glow(l.left, left.x, left.y, left.z - 0.02)
        } else if (l.close) {
          // Łódka nie ma instalacji, więc na rufie świeci latarnia na kiju
          this.#lantern.add(this.#part.makeTranslation(m.back * 0.84, 0, 0).premultiply(l.matrix))
          glow(l.lantern, m.back * 0.84, LANTERN, 0)
        }
      }
      if (sails && type.fuel) {
        l.beam.angle = b.angle
        l.beam.r = 5 + type.length * 0.4
        glow(l.beam, m.front * 0.8, 0.3, 0)
      }
    }
    if ((!prowadzony(b) && !sinking) || b.info.fuel <= 0 || l.far > 38) return
    l.smoke += dt * (0.55 + min(1, abs(l.v) / type.speed)) * 2.8
    if (l.smoke < 1) return
    l.smoke = 0
    for (const {kind, x, y, z, rate = 0.5} of statekParts(b.info.type, b.info.color)) {
      if (kind !== 'dym' || Math.random() > 0.3 + rate) continue
      this.#at.set(x, y + 0.04, z).applyMatrix4(l.matrix)
      if (this.#at.y < WATER_LEVEL) continue
      this.#puffs.add(this.#at.x, this.#at.y, this.#at.z, {
        color: rate > 0.6 ? '#8b8e97' : '#c3c7ce',
        size: 0.04 + rate * 0.06 + type.length * 0.004,
        grow: 2.6,
        life: 1.5 + type.length * 0.12,
        vy: 0.55,
        vx: c * l.v * 0.3,
        vz: s * l.v * 0.3
      })
    }
  }

  /**
   * Pasażerowie zajmują miejsca, na których nie ma nikogo z graczy, potem wolny pokład, a za sterem staje najęty kapitan. Widać ich
   * tym więcej, im pełniejszy jest statek. Oddaje, ile figurek narysował.
   */
  #guests(b: Boat, l: Wyglad, zostalo: number, high: boolean): number {
    const {guests, kurs, helm, type: id} = b.info
    const n = guests?.n ?? (kurs?.passengers ?? []).reduce((sum, [, ile]) => sum + ile, 0)
    const kapitan = helm === null && kurs?.driver?.kind === 'maszynista'
    if ((!n && !kapitan) || !this.#yard.has(l.key)) return 0
    const type = statekType(id)
    const crew = max(1, this.#crews.get(b.info.id)?.length ?? 0)
    const lawki = max(0, statekSeats(id).length - crew)
    const tlum = n > lawki ? miejscaTlumu(id) : []
    const miejsc = min(high ? NAJWIECEJ : NAJWIECEJ / 2, lawki + tlum.length)
    const pelny = guests ? guestRoom(type) : ludziNa(type)
    const blisko = clamp((TLUM[1] - l.far) / (TLUM[1] - TLUM[0]), 0, 1)
    const ile = min(zostalo, Math.ceil(min(n, miejsc, max(GARSTKA, (n / max(1, pelny)) * miejsc)) * blisko))
    if (kapitan) {
      const spot = this.#spot(b.info.id, 0)
      if (spot) this.#figurka(KAPITAN, spot.x, spot.y, spot.z, spot.yaw, 1)
    }
    for (let i = 0; i < ile; i++) {
      const los = hash(b.info.id, i, 31)
      const hop = max(0, sin(env.time.value * 2.6 + i * 1.7)) ** 6 * 0.05
      // Co szósty pasażer jest dzieckiem
      const wzrost = los % 6 ? 0.93 + (los % 5) * 0.035 : 0.74
      if (i < lawki) {
        const spot = this.#spot(b.info.id, crew + i)
        if (spot) this.#figurka(los % KAPITAN, spot.x, spot.y - (spot.sits ? 0.06 : 0) + hop, spot.z, spot.yaw, wzrost)
        continue
      }
      const m = tlum[i - lawki]!
      this.#at.set(m.x, m.y - (m.sit ? 0.06 : 0), m.z).applyMatrix4(l.matrix)
      this.#figurka(los % KAPITAN, this.#at.x, this.#at.y + hop, this.#at.z, PI / 2 - b.angle - m.angle, wzrost)
    }
    return ile
  }

  #figurka(kto: number, x: number, y: number, z: number, yaw: number, wzrost: number): void {
    this.#q.setFromAxisAngle(UP, yaw)
    this.#people[kto]!.add(this.#part.compose(this.#at.set(x, y, z), this.#q, this.#size.setScalar(wzrost)))
  }

  /** Imię statku i armatora, tylko nad najbliższymi */
  #tags(near: {b: Boat; far: number; top: number}[], f: Frame): void {
    near.sort((a, b) => a.far - b.far)
    const shown = ui.tool ? 0 : min(NAMES, near.length)
    for (let i = 0; i < shown; i++) {
      const {b, top} = near[i]!
      const text = b.info.owner === ui.me?.id || !b.info.ownerName ? b.info.name : `${b.info.name}  ${b.info.ownerName}`
      let tag = this.#names[i]
      if (!tag) {
        tag = label(text, 'pojazd')
        this.#names.push(tag)
        this.#scene.add(tag)
      }
      setLabel(tag, text, 'pojazd')
      sizeLabel(tag, f.grow * 0.85)
      tag.position.set(b.x, top + 0.5 * f.grow, b.y)
      tag.visible = true
    }
    for (let i = shown; i < this.#names.length; i++) this.#names[i]!.visible = false
  }

  // --- Dla reszty gry ---

  tiltOf(id: number): {y: number; pitch: number; roll: number} {
    return this.#looks.get(id) ?? {y: WATER_LEVEL, pitch: 0, roll: 0}
  }

  /** Miejsce statku na tę klatkę razem z kołysaniem; na nim stoją auta */
  matrixOf(id: number): Matrix4 | null {
    const l = this.#looks.get(id)
    return l && l.far <= FAR ? l.matrix : null
  }

  /** Czy statek jest dość blisko, żeby było go widać i słychać */
  farOf(id: number): number {
    return this.#looks.get(id)?.far ?? Infinity
  }

  #spot(id: number, n: number, ahead = 0): Omit<Miejscowka, 'crew'> | null {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    if (!b || !l || l.far > FAR || !this.#yard.has(l.key)) return null
    const seat = statekSeats(b.info.type)[n]
    if (!seat) return null
    this.#at.set(seat.x + cos(seat.angle) * ahead, seat.y, seat.z + sin(seat.angle) * ahead).applyMatrix4(l.matrix)
    return {x: this.#at.x, y: this.#at.y, z: this.#at.z, yaw: PI / 2 - b.angle - seat.angle, sits: seat.sit}
  }

  /** Gdzie i jak szybko idzie po pokładzie ten, kto nie siedzi na swoim miejscu */
  krokOf(id: number, player: number): NaStatku | null {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    const p = this.#spacery.get(player)
    if (!b || !l || !p) return null
    this.#at.set(p.u, statekType(b.info.type).poklad?.h ?? 0, p.v).applyMatrix4(l.matrix)
    const {x, y, z} = this.#at
    return {x, y, z, yaw: PI / 2 - b.angle - p.kat, sits: false, crew: null, krok: p}
  }

  /** Miejsce gracza na pokładzie, już rozkołysane razem ze statkiem; komu zabrakło miejsca, ten siedzi pod pokładem */
  spotOf(id: number, player: number): Miejscowka | null {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    if (!b || !l || !this.#yard.has(l.key)) return null
    const seats = statekSeats(b.info.type).length
    // Miejsce sternika czeka na kapitana, choćby pasażer siedział sam
    const n = max(0, this.#crews.get(id)?.indexOf(player) ?? 0) + (b.info.helm === null && seats > 1 ? 1 : 0)
    const {ahead, left, right, ...hold} = crewAt(b.info.type, b.info.color, n, l.oar, l.pull)
    const spot = this.#spot(id, n, ahead)
    if (!spot) return null
    const hand = (at: Punkt | null): Punkt | null =>
      at &&
      this.#at
        .set(...at)
        .applyMatrix4(l.matrix)
        .toArray()
    return {...spot, crew: {...hold, left: hand(left), right: hand(right), duck: l.duck}}
  }

  /** Wieże obracają się do celu; oddaje wyloty luf w świecie */
  aim(id: number, tx: number, ty: number): Vector3[] {
    const b = world.statki.get(id)
    const l = this.#looks.get(id)
    if (!b || !l) return []
    const angle = atan2(ty - b.y, tx - b.x)
    l.aimed = performance.now() + 2600
    l.turret = turnTo(b.angle, angle)
    const out: Vector3[] = []
    for (const p of statekParts(b.info.type, b.info.color)) {
      if (p.kind !== 'wieza') continue
      const at = new Vector3(p.x, p.y + 0.1, p.z).applyMatrix4(l.matrix)
      out.push(at.add(new Vector3(cos(angle) * 0.4, 0, sin(angle) * 0.4)))
    }
    if (out.length) return out
    // Galeon nie ma wież, tylko armaty wzdłuż burty
    const m = miaraOf(b.info.type)
    const side = sin(angle - b.angle) >= 0 ? 1 : -1
    return [-0.3, 0, 0.3].map(k => new Vector3(k * (m.front - m.back), m.tall * 0.22, side * m.half).applyMatrix4(l.matrix))
  }

  /** Woda strzela w górę tam, gdzie coś wpadło */
  splash(x: number, y: number, force: number): void {
    // Poduszkowiec potrafi wjechać w krzaki: wtedy leci piach, a nie woda
    if (!isWater(world.kind(Math.floor(x), Math.floor(y)))) {
      this.#puffs.burst(x, 0, y, Math.round(6 + force * 10), 0.5 + force * 0.5, ['#e6d3a0', '#c9b98a', '#d8cfae'], {
        size: 0.08,
        grow: 1.4,
        vy: 0.9,
        fall: 4,
        life: 0.8
      })
      return
    }
    this.#puffs.burst(x, WATER_LEVEL, y, Math.round(10 + force * 18), 0.8 + force, ['#ffffff', '#bfe6f5', '#7cc4e0'], {
      size: 0.09 + force * 0.05,
      grow: 0.9,
      vy: 1.8 + force * 2,
      fall: 8,
      life: 0.9
    })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2
      this.#foam.add(x + cos(a) * 0.1, y + sin(a) * 0.1, cos(a) * 0.6 * force, sin(a) * 0.6 * force, a, 0.3, 0.2, 1.6, 0.9)
    }
  }
}
