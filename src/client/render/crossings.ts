import {type BufferGeometry, Group, Mesh, type Scene, type Sprite} from 'three'
import {scina} from '../../shared/drogi.ts'
import {countDirs, type Dir, dirsOf, DX, DY, hasDir, opposite, type Point, tileKey} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {advance, type Motion, poseAt, segmentLength, tileAt, trimTail} from '../../shared/motion.ts'
import type {CrossingCategory, CrossingInfo, Effect, ObstacleInfo} from '../../shared/protocol.ts'
import {exits} from '../../shared/rail.ts'
import {coPrzecina, dalejTor, polaPrzejazdu, type WPoprzek, wPoprzek} from '../../shared/przejazdy.ts'
import {hash} from '../../shared/random.ts'
import {specjalne} from '../../shared/sekrety/scenki.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {trainNear} from '../net.ts'
import {world} from '../world.ts'
import {Cutaway} from './cutaway.ts'
import type {Floats} from './floats.ts'
import {Shape, WORLD} from './kit.ts'
import {label} from './labels.ts'
import {barrierArm, BARRIER_HEIGHT, BARRIERS, carShape, CROSSING_LIGHTS, crossingShape, propShape} from './models/index.ts'
import {
  approachSign,
  bell,
  BELLS,
  crossingHut,
  crossingPosts,
  debris,
  type Debris,
  driver,
  DZWON_KRAWEDZI,
  LAMPY_KRAWEDZI,
  paw,
  przyKrawedzi,
  rampHeight,
  samNaped,
  SKEW
} from './models/track.ts'
import type {Puffs} from './puffs.ts'
import {Signals} from './signals.ts'
import {levelOf, stoi} from './tracks.ts'

/** Rogatki zamykają się, gdy pociąg jest tyle pól przed przejazdem */
const CLOSE_AT = 9
const RAISED = 1.42
const LANE = 0.17
/** O tyle płyty przejazdu leżą wyżej niż podtorze */
const SLAB = 0.1
/** Tyle od krawędzi szerokiej jezdni stoi słupek rogatki */
const PRZY_JEZDNI = 0.12

const STUCK = [
  tr('Szlabanu nie wyłamię!'),
  tr('A kto za to zapłaci?'),
  tr('Dzwonię do szwagra!'),
  tr('Zaraz się podniesie…'),
  tr('Mam zielone!'),
  tr('Spokojnie, zdążę'),
  tr('To nowy lakier!'),
  tr('Nawigacja kazała!')
]
const FREED = [tr('Wyłamało się samo!'), tr('A jednak się dało'), tr('Szwagier miał rację'), tr('Ufff…')]
const CRASHED = [tr('Mój maluszek!'), tr('Tylko lusterko…'), tr('Sprzedam, stan idealny'), tr('Z ubezpieczenia!'), tr('Kierunek działał!')]
const COW_FREED = [tr('Muuu!'), tr('Mu.'), tr('No muuu już idę')]

const from = <T>(list: readonly T[], n: number): T => list[n % list.length]!

const geometries = new Map<Shape, BufferGeometry>()
const built = (s: Shape): BufferGeometry => {
  let g = geometries.get(s)
  if (!g) geometries.set(s, (g = s.build()))
  return g
}

const solid = (s: Shape): Mesh => {
  const mesh = new Mesh(built(s), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Przy podwójnym torze tramwaju rogatki stoją tylko z zewnątrz: od +Z (1) albo od -Z (-1). Null to tor w środku, bez niczego. */
type Strona = 1 | 0 | -1 | null
const stoiTu = (z: number, strona: Strona): boolean => strona === 0 || (strona !== null && Math.sign(z) === strona)

const glows = new Map<string, Shape>()
/** Zapalone lampy: co druga należy do jednej fazy migania */
function litLamps(category: CrossingCategory, phase: number, away: number, strona: Strona): Shape {
  const key = `${category}${phase}${away}${strona}`
  let s = glows.get(key)
  if (s) return s
  s = new Shape().look({neon: 1, season: 'czysty'})
  CROSSING_LIGHTS[category].forEach(([x, y, z], i) => {
    if (i % 2 !== phase || !stoiTu(z, strona)) return
    const side = Math.sign(z)
    s!.barrel(x, y, z + side * (away + 0.004), 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
  })
  glows.set(key, s)
  return s
}

const hazards = new Map<Shape, {lights: Shape; roof: number; back: number}>()
/** Światła awaryjne i miejsce na kierowcę, wymierzone na modelu auta */
function measure(car: Shape): {lights: Shape; roof: number; back: number} {
  let m = hazards.get(car)
  if (m) return m
  const g = built(car)
  g.computeBoundingBox()
  const {min, max} = g.boundingBox!
  let roof = 0.2
  for (let i = 0; i < car.position.length; i += 3)
    if (Math.abs(car.position[i]!) < 0.13 && Math.abs(car.position[i + 2]!) < 0.12) roof = Math.max(roof, car.position[i + 1]!)
  const lights = new Shape().look({neon: 1, season: 'czysty'})
  for (const x of [min.x + 0.012, max.x - 0.012])
    for (const z of [min.z * 0.78, max.z * 0.78]) lights.box(x, 0.13, z, 0.035, 0.035, 0.04, '#ffa22e', {bottom: true})
  hazards.set(car, (m = {lights, roof, back: min.x}))
  return m
}

/** Zapalone lampy przy krawędzi szerokiej drogi */
function litEdge(phase: number): Shape {
  const key = `brzeg${phase}`
  let s = glows.get(key)
  if (s) return s
  const [x, y, z] = LAMPY_KRAWEDZI[phase]!
  s = new Shape().look({neon: 1, season: 'czysty'}).barrel(x, y, z + 0.004, 0.05, 0.026, '#ff4030', {along: 'z', sides: 9, cap: '#ff5a48'})
  glows.set(key, s)
  return s
}

interface Arm {
  pivot: Group
  whole: Mesh
  broken: Mesh | null
  length: number
}

interface Post {
  info: CrossingInfo
  /** Pola całego przejazdu: przez szeroką drogę tor idzie kilkoma naraz, a rogatki zamykają się razem */
  pola: readonly Point[]
  root: Group
  arms: Arm[]
  bells: Mesh[]
  glow: Mesh[]
  hut: {mesh: Mesh; x: number; y: number} | null
  /** Tor biegnie na ukos i przez to rogatki stoją dalej */
  skew: boolean
  /** Tramwaj ma szyny w jezdni, więc nie ma tu płyt, na które auto podskakuje */
  tram: boolean
  /** 0 = podniesione, 1 = opuszczone */
  down: number
  closed: boolean
  /** Od kiedy leżą: przez chwilę po uderzeniu jeszcze drżą */
  landed: number
  brokenAt: number
  brokenUntil: number
  key: string
}

interface Stuck {
  info: ObstacleInfo
  root: Group
  bubble: Sprite
  lights: Mesh | null
  driver: {root: Group; paws: Mesh[]; roof: number} | null
  back: number
  level: number
  turn: number
  since: number
  smoke: number
}

interface Car {
  motion: Motion
  mesh: Mesh
  age: number
  dust: number
}

interface Flyer {
  mesh: Mesh
  vx: number
  vy: number
  vz: number
  spin: number
  age: number
  life: number
  landed: boolean
  floor: number
  /** Duże rzeczy lądują z hukiem, małe odbijają się, a parasol opada powoli */
  kind: 'duze' | 'male' | 'parasol'
}

export type Cue = (name: 'szlaban' | 'klakson' | 'krowa' | 'pisk' | 'mlotek' | 'ladunek' | 'odbior', x: number, y: number) => void

/** Przejazdy kolejowe i wszystko, co się na nich dzieje */
export class Crossings {
  readonly #scene: Scene
  readonly #floats: Floats
  readonly #puffs: Puffs
  readonly #cue: Cue
  readonly #signals: Signals
  readonly #cutaway: Cutaway
  readonly #posts = new Map<number, Post>()
  readonly #stuck = new Map<number, Stuck>()
  readonly #cars: Car[] = []
  readonly #flyers: Flyer[] = []
  readonly #lost = new Map<number, ObstacleInfo>()
  #clock = 0
  #checkAt = 0
  /** Przejazdy, na których teraz dzwoni dzwonek */
  ringing: {x: number; y: number}[] = []
  /** Tak samo dzwonią mosty zwodzone */
  bridges: readonly {x: number; y: number}[] = []

  constructor(scene: Scene, floats: Floats, puffs: Puffs, cue: Cue) {
    this.#scene = scene
    this.#floats = floats
    this.#puffs = puffs
    this.#cue = cue
    this.#signals = new Signals(scene)
    this.#cutaway = new Cutaway(scene, puffs)
    world.on('crossing', c => this.#put(c))
    world.on('crossing-gone', (x, y) => this.#remove(tileKey(x, y)))
    world.on('obstacle', o => this.#block(o))
    world.on('obstacle-gone', (x, y) => this.#unblock(x, y))
    world.on('effect', e => this.#effect(e))
    // Nowa droga albo tor obok przejazdu zmienia jego wysokość i to, gdzie jest miejsce na budkę
    world.on('tiles', tiles => {
      for (const p of this.#posts.values()) {
        const {x, y} = p.info
        if (tiles.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.y - y) < 3)) this.#put(p.info)
      }
    })
  }

  // --- Dla innych części świata ---

  /** Czy auto musi się zatrzymać przed tym polem: jedzie pociąg albo ktoś już tam utknął */
  closed(x: number, y: number): boolean {
    const id = tileKey(x, y)
    const post = this.#posts.get(id)
    return (post !== undefined && post.closed && post.info.category !== 'W') || this.#stuck.has(id)
  }

  /** Czy na tym przejeździe właśnie dzwoni: pieszy czeka tylko na pociąg, a zepsute auto obejdzie */
  dzwoni(x: number, y: number): boolean {
    const post = this.#posts.get(tileKey(x, y))
    return post !== undefined && post.closed && post.info.category !== 'W'
  }

  /** O ile jezdnia jest w tym punkcie wyżej niż grunt: na wiadukcie i na płytach między szynami */
  rise(x: number, z: number): number {
    const tx = Math.floor(x)
    const tz = Math.floor(z)
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const p = this.#posts.get(tileKey(tx + dx, tz + dy))
        if (!p) continue
        const a = p.root.rotation.y
        const [ox, oz] = [x - p.root.position.x, z - p.root.position.z]
        const along = ox * Math.sin(a) + oz * Math.cos(a)
        const across = ox * Math.cos(a) - oz * Math.sin(a)
        if (Math.abs(across) > 0.5) continue
        if (p.info.category === 'W') {
          const up = rampHeight(along, p.skew)
          if (up) return up
        } else if (!p.tram && Math.abs(along) < 0.5) return SLAB * Math.min(1, (0.5 - Math.abs(along)) * 6)
      }
    return 0
  }

  // --- Budka, światła i rogatki ---

  #remove(key: number): void {
    const p = this.#posts.get(key)
    if (!p) return
    this.#scene.remove(p.root)
    if (p.hut) this.#scene.remove(p.hut.mesh)
    stoi.delete(`przejazd${key}`)
    this.#posts.delete(key)
  }

  /** Oś Z modelu biegnie wzdłuż drogi */
  #turn(x: number, y: number): number {
    const d = dirsOf(world.road(x, y))[0]
    if (d !== undefined) return Math.atan2(DX[d], DY[d])
    const r = this.#tor(x, y) ?? 2
    return -Math.atan2(DY[r], DX[r])
  }

  /** Dokąd biegnie tor, który tu przecina drogę */
  #tor(x: number, y: number): Dir | undefined {
    return dirsOf(coPrzecina(world, x, y)?.mask || world.naZiemi('rail', x, y) || world.naZiemi('tram', x, y))[0]
  }

  /** Od której strony drogi tor ma obok siebie następny, należący do tego samego przejazdu */
  #strona(x: number, y: number, turn: number, kierunki: readonly Dir[]): Strona {
    const pola = polaPrzejazdu(world, x, y)
    const zajete = kierunki.filter(d => dalejTor(pola, x, y, d)).map(d => (DX[d] * Math.sin(turn) + DY[d] * Math.cos(turn) > 0 ? 1 : -1))
    return zajete.length > 1 ? null : zajete[0] === 1 ? -1 : zajete[0] === -1 ? 1 : 0
  }

  /** Czy tor przecina drogę tak, że wchodzi w miejsce rogatek po prawej stronie kierowcy */
  #skew(x: number, y: number, turn: number): boolean {
    return dirsOf(coPrzecina(world, x, y)?.mask ?? world.naZiemi('rail', x, y)).some(r => {
      const across = DX[r] * Math.cos(turn) - DY[r] * Math.sin(turn)
      const along = DX[r] * Math.sin(turn) + DY[r] * Math.cos(turn)
      return across * along > 0.1
    })
  }

  #put(info: CrossingInfo): void {
    const id = tileKey(info.x, info.y)
    const old = this.#posts.get(id)
    const bok = info.category === 'W' ? null : wPoprzek(world, info.x, info.y)
    const turn = bok ? Math.atan2(DX[bok.dir], DY[bok.dir]) : this.#turn(info.x, info.y)
    const skew = !bok && this.#skew(info.x, info.y, turn)
    const tram = !world.naZiemi('rail', info.x, info.y)
    const strona = tram ? this.#strona(info.x, info.y, turn, bok ? [bok.dir, opposite(bok.dir)] : dirsOf(world.road(info.x, info.y))) : 0
    const level = levelOf(info.x, info.y)
    const near = dirsOf(world.road(info.x, info.y)).map(d => this.#straightRoad(info.x + DX[d], info.y + DY[d], d))
    // Szeroka droga ma jednego dróżnika, a nie po jednym na każdy pas
    const budka = strona !== null && strona >= 0 && (!bok || bok.skraj < 0)
    const corner = info.category === 'A' && budka ? this.#corner(info.x, info.y) : null
    const kto = [tram, strona, ...(bok ? [bok.przekroj.id, bok.dir, bok.os, this.#tor(info.x, info.y)] : [])]
    const zapis = world.pasy(info.x, info.y)
    const key = [info.category, info.sign, turn.toFixed(2), skew, level.toFixed(2), near, corner?.x, corner?.y, kto, zapis].join()
    if (old?.key === key) {
      old.info = info
      return
    }
    this.#remove(id)
    const root = new Group()
    root.position.set(info.x + 0.5, level, info.y + 0.5)
    root.rotation.y = turn
    if (bok) {
      this.#putSzeroki(info, root, bok, near, corner, key, old, tram, strona)
      return
    }
    // Droga z własnymi pasami sama maluje linie, każdą na swoim pasie i tylko dla tych, którzy tu dojeżdżają
    if (strona !== null) root.add(solid(crossingShape(info.category, info.sign, skew, !zapis, strona)))
    const away = skew ? SKEW.gates : 0
    const posts: number[] = []
    const stand = (x: number, z: number, r: number): void => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      posts.push(info.x + 0.5 + x * c + z * s, info.y + 0.5 + z * c - x * s, r)
    }
    for (const [x, z, r] of crossingPosts(info.category)) for (const m of [1, -1]) if (stoiTu(m, strona)) stand(m * x, m * (z + away), r)
    const rogatki = BARRIERS[info.category].filter(b => stoiTu(b.z, strona))
    const arms = rogatki.map((b): Arm => {
      const pivot = new Group()
      pivot.position.set(b.x, BARRIER_HEIGHT, b.z + Math.sign(b.z) * away)
      pivot.rotation.set(0, b.turn, RAISED, 'YZX')
      const whole = solid(barrierArm(b.length))
      pivot.add(whole)
      root.add(pivot)
      return {pivot, whole, broken: null, length: b.length}
    })
    const dzwony = BELLS[info.category].filter(([, , z]) => stoiTu(z, strona))
    const bells = dzwony.map(([x, y, z]) => {
      const mesh = solid(bell())
      mesh.position.set(x, y, z + Math.sign(z) * away)
      root.add(mesh)
      return mesh
    })
    const swieci = strona !== null && CROSSING_LIGHTS[info.category].length > 0
    const glow = swieci
      ? [0, 1].map(phase => {
          const mesh = new Mesh(built(litLamps(info.category, phase, away, strona)), WORLD)
          mesh.visible = false
          root.add(mesh)
          return mesh
        })
      : []
    // Znaki ostrzegawcze stoją pole wcześniej, o ile droga biegnie tam prosto
    if (info.category !== 'W')
      dirsOf(world.road(info.x, info.y)).forEach((d, i) => {
        if (!near[i]) return
        const side = DX[d] * Math.sin(turn) + DY[d] * Math.cos(turn) > 0 ? 1 : -1
        const sign = solid(approachSign(BARRIERS[info.category].length > 0))
        sign.position.set(side * 0.47, 0, side * (1.36 + away * 0.4) * Math.hypot(DX[d], DY[d]))
        sign.position.y = world.ground(info.x + 0.5 + DX[d], info.y + 0.5 + DY[d]) - level
        sign.rotation.y = side > 0 ? 0 : Math.PI
        // Pełnowymiarowy zasłaniał z góry sygnalizator, przed którym ostrzega
        sign.scale.setScalar(0.85)
        root.add(sign)
        stand(sign.position.x, sign.position.z, 0.12)
      })
    this.#gotowy({info, root, arms, bells, glow, skew, tram, key}, corner, posts, old)
  }

  #gotowy(
    p: Pick<Post, 'info' | 'root' | 'arms' | 'bells' | 'glow' | 'skew' | 'tram' | 'key'>,
    corner: {x: number; y: number; turn: number} | null,
    posts: number[],
    old: Post | undefined
  ): void {
    const {info, root} = p
    const id = tileKey(info.x, info.y)
    let hut: Post['hut'] = null
    if (corner) {
      const mesh = solid(crossingHut(hash(info.x, info.y, 6)))
      mesh.position.set(corner.x + 0.5, world.ground(corner.x + 0.5, corner.y + 0.5), corner.y + 0.5)
      mesh.rotation.y = corner.turn
      this.#scene.add(mesh)
      hut = {mesh, x: corner.x, y: corner.y}
      posts.push(corner.x + 0.5, corner.y + 0.5, 0.45)
    }
    stoi.set(`przejazd${id}`, posts)
    this.#scene.add(root)
    this.#posts.set(id, {
      ...p,
      pola: polaPrzejazdu(world, info.x, info.y),
      hut,
      down: old?.down ?? 0,
      closed: old?.closed ?? false,
      landed: 0,
      brokenAt: -9,
      brokenUntil: 0
    })
  }

  /**
   * Kawałek przejazdu przez szeroką drogę. Na pasach nie stoi nic: słupki są przy krawędziach jezdni, a rogatki leżą
   * równolegle do toru i sięgają do jej osi. Oś X modelu biegnie w lewo od drogi, a Z zgodnie z nią.
   */
  #putSzeroki(
    info: CrossingInfo,
    root: Group,
    bok: WPoprzek,
    near: readonly boolean[],
    corner: {x: number; y: number; turn: number} | null,
    key: string,
    old: Post | undefined,
    tram: boolean,
    strona: Strona
  ): void {
    const {category} = info
    const turn = root.rotation.y
    const posts: number[] = []
    const arms: Arm[] = []
    const bells: Mesh[] = []
    const glow: Mesh[] = []
    const r = this.#tor(info.x, info.y) ?? 2
    const across = DX[r] * Math.cos(turn) - DY[r] * Math.sin(turn)
    const skos = Math.abs(across) < 0.01 ? 0 : (DX[r] * Math.sin(turn) + DY[r] * Math.cos(turn)) / across
    const reach = bok.przekroj.half + PRZY_JEZDNI
    // `k` 1 to lewa krawędź, a komplet na niej patrzy na jadących od +Z
    const k = bok.skraj < 0 ? 1 : bok.skraj > 0 ? -1 : 0
    if (k) {
      const x = bok.os + k * reach
      const stand = (px: number, pz: number, radius: number): void => {
        const [c, s] = [Math.cos(turn), Math.sin(turn)]
        posts.push(info.x + 0.5 + px * c + pz * s, info.y + 0.5 + pz * c - px * s, radius)
      }
      const add = (shape: Shape, z: number, side: number): Mesh => {
        const mesh = solid(shape)
        mesh.position.set(x, 0, z)
        mesh.rotation.y = side > 0 ? 0 : Math.PI
        root.add(mesh)
        return mesh
      }
      const linia = (side: 1 | -1): {z: number; slope: number} =>
        tram ? this.#przyTorach(info.x, info.y, turn, bok, k, side) : {z: skos * x + side * (skos ? 0.72 : 0.43), slope: skos}
      const {z: przod} = linia(k)
      const [zPrzodu, zTylu] = [stoiTu(k, strona), stoiTu(-k, strona)]
      if (zPrzodu) {
        add(przyKrawedzi(category, info.sign), przod, k)
        stand(x + k * 0.05, przod + k * 0.1, category === 'D' ? 0.06 : 0.17)
      }
      if (zPrzodu && category !== 'D')
        for (const phase of [0, 1]) {
          const mesh = new Mesh(built(litEdge(phase)), WORLD)
          mesh.position.set(x, 0, przod)
          mesh.rotation.y = k > 0 ? 0 : Math.PI
          mesh.visible = false
          root.add(mesh)
          glow.push(mesh)
        }
      if (zPrzodu && (category === 'A' || (category === 'B' && k > 0))) {
        const mesh = solid(bell())
        mesh.position.set(x + k * DZWON_KRAWEDZI[0], DZWON_KRAWEDZI[1], przod + k * DZWON_KRAWEDZI[2])
        root.add(mesh)
        bells.push(mesh)
      }
      const rogatka = ({z, slope}: {z: number; slope: number}): void => {
        const pivot = new Group()
        pivot.position.set(x, BARRIER_HEIGHT, z)
        pivot.rotation.set(0, Math.atan2(k * slope, -k), RAISED, 'YZX')
        const length = (reach - 0.04) * Math.hypot(1, slope)
        const whole = solid(barrierArm(length))
        pivot.add(whole)
        root.add(pivot)
        arms.push({pivot, whole, broken: null, length})
        stand(x, z, 0.1)
      }
      if (zPrzodu && BARRIERS[category].length) rogatka(linia(k))
      if (zTylu && category === 'A') {
        const tyl = linia(k > 0 ? -1 : 1)
        add(samNaped(), tyl.z, -k)
        rogatka(tyl)
      }
      dirsOf(world.road(info.x, info.y)).forEach((d, i) => {
        const side = DX[d] * Math.sin(turn) + DY[d] * Math.cos(turn) > 0 ? 1 : -1
        if (!near[i] || side !== k) return
        const sign = add(approachSign(BARRIERS[category].length > 0), przod + k * 0.95, k)
        sign.position.y = world.ground(info.x + 0.5 + DX[d], info.y + 0.5 + DY[d]) - root.position.y
        sign.scale.setScalar(0.85)
        stand(sign.position.x, sign.position.z, 0.12)
      })
    }
    this.#gotowy({info, root, arms, bells, glow, skew: false, tram, key}, corner, posts, old)
  }

  /**
   * Gdzie leży rogatka przy torach tramwaju, które na szerokiej drodze potrafią skręcić: prosto od krawędzi jezdni do jej osi,
   * tak żeby żaden tor po tej stronie `side` nie wystawał. `z` to miejsce słupka, licząc od środka pola.
   */
  #przyTorach(x: number, y: number, turn: number, bok: WPoprzek, k: 1 | -1, side: 1 | -1): {z: number; slope: number} {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    // Punkty torów: `u` od osi drogi do krawędzi, `z` wzdłuż drogi na zewnątrz
    const tory = polaPrzejazdu(world, x, y).flatMap(q =>
      [[0, 0], ...dirsOf(coPrzecina(world, q.x, q.y)?.mask ?? 0).map(d => [DX[d] / 2, DY[d] / 2])].map(([ox, oy]) => {
        const [dx, dy] = [q.x - x + ox!, q.y - y + oy!]
        return {u: k * (dx * c - dy * s - bok.os), z: side * (dx * s + dy * c)}
      })
    )
    const {half} = bok.przekroj
    const nad = tory.filter(p => p.u > -0.01 && p.u < half + 0.5)
    const naj = (u: number): number => Math.max(...nad.filter(p => Math.abs(p.u - u) < 0.51).map(p => p.z), -9)
    const [os, brzeg] = [naj(0), naj(half)]
    const slope = os > -9 && brzeg > -9 ? Math.max(-1, Math.min(1, (brzeg - os) / half)) : 0
    const poza = Math.max(0, ...nad.map(p => p.z - slope * p.u))
    const reach = half + PRZY_JEZDNI
    return {z: side * (poza + slope * reach + 0.43 + Math.abs(slope) * 0.29), slope: k * side * slope}
  }

  #straightRoad(x: number, y: number, d: Dir): boolean {
    const mask = world.road(x, y)
    return (
      countDirs(mask) === 2 && hasDir(mask, d) && hasDir(mask, opposite(d)) && !world.naZiemi('rail', x, y) && !world.naZiemi('tram', x, y)
    )
  }

  /** Wolny narożnik przy przejeździe, na którym dróżnik ma budkę i pelargonie */
  #corner(x: number, y: number): {x: number; y: number; turn: number} | null {
    const r = this.#tor(x, y)
    const spots = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1]
    ] as const
    const first = hash(x, y, 12) & 3
    for (let i = 0; i < 4; i++) {
      const [dx, dy] = spots[(first + i) & 3]!
      const [cx, cy] = [x + dx, y + dy]
      if (!isBuildable(world.kind(cx, cy)) || world.blocked(cx, cy)) continue
      if (world.road(cx, cy) || world.naZiemi('rail', cx, cy) || world.naZiemi('tram', cx, cy) || scina(world, cx, cy)) continue
      // Okno ma być zwrócone do toru
      if (r === undefined) return {x: cx, y: cy, turn: 0}
      const l = Math.hypot(DX[r], DY[r])
      const side = (dx * -DY[r] + dy * DX[r]) / l
      if (Math.abs(side) < 0.5) continue
      const k = Math.sign(side)
      return {x: cx, y: cy, turn: Math.atan2((-DY[r] / l) * k, (DX[r] / l) * k)}
    }
    return null
  }

  #breakArms(p: Post): void {
    p.brokenAt = this.#clock
    p.brokenUntil = this.#clock + 7
    for (const a of p.arms) {
      if (!a.broken) a.pivot.add((a.broken = solid(barrierArm(a.length, true))))
      a.broken.visible = true
      a.whole.visible = false
    }
  }

  // --- Ten, co wjechał ---

  #block(info: ObstacleInfo): void {
    const id = tileKey(info.x, info.y)
    const known = this.#stuck.get(id)
    if (known) {
      if (info.nerve < known.info.nerve) known.since = this.#clock
      known.info = info
      return
    }
    const cow = info.kind === 'krowa'
    const shape = cow ? propShape('krowa', info.variant) : carShape(info.variant)
    const root = new Group()
    root.rotation.order = 'YXZ'
    root.add(solid(shape))
    const turn = this.#turn(info.x, info.y) - Math.PI / 2 + (cow ? 0 : info.variant % 2 ? Math.PI : 0)
    const level = levelOf(info.x, info.y) + SLAB
    root.position.set(info.x + 0.5, level, info.y + 0.5)
    root.rotation.y = turn
    let lights: Mesh | null = null
    let sitting: Stuck['driver'] = null
    let back = 0
    if (!cow) {
      const m = measure(shape)
      back = m.back
      lights = new Mesh(built(m.lights), WORLD)
      const who = new Group()
      who.add(solid(driver(info.variant)))
      const paws = [-1, 1].map(k => {
        const mesh = solid(paw())
        mesh.position.set(0.01, 0.03, k * 0.062)
        who.add(mesh)
        return mesh
      })
      who.position.set(-0.02, m.roof - 0.02, 0)
      root.add(lights, who)
      sitting = {root: who, paws, roof: m.roof}
    }
    const bubble = label(cow ? tr('Mu?') : from(STUCK, info.variant), 'krzyk')
    bubble.position.set(info.x + 0.5, level + 1, info.y + 0.5)
    this.#scene.add(root, bubble)
    this.#stuck.set(id, {info, root, bubble, lights, driver: sitting, back, level, turn, since: this.#clock, smoke: 0})
    this.#cue(cow ? 'krowa' : 'klakson', info.x + 0.5, info.y + 0.5)
  }

  #unblock(x: number, y: number): void {
    const id = tileKey(x, y)
    const s = this.#stuck.get(id)
    if (!s) return
    this.#scene.remove(s.root, s.bubble)
    this.#stuck.delete(id)
    // Co się z nim stało, mówi efekt, który przychodzi zaraz po tej wiadomości
    this.#lost.set(id, s.info)
  }

  #throw(shape: Shape, x: number, y: number, z: number, o: Pick<Flyer, 'vx' | 'vy' | 'vz' | 'spin' | 'kind' | 'floor' | 'life'>): Mesh {
    const mesh = solid(shape)
    mesh.position.set(x, y, z)
    this.#scene.add(mesh)
    this.#flyers.push({mesh, ...o, age: 0, landed: false})
    return mesh
  }

  /** Części, które odpadły, każda leci w swoją stronę */
  #scatter(kinds: readonly Debris[], x: number, y: number, z: number, floor: number, force: number): void {
    for (const kind of kinds) {
      const a = Math.random() * Math.PI * 2
      const v = force * (0.5 + Math.random() * 0.7)
      this.#throw(debris(kind), x, y + 0.2, z, {
        vx: Math.cos(a) * v,
        vy: kind === 'parasol' ? 5.2 : 2.6 + Math.random() * 3,
        vz: Math.sin(a) * v,
        spin: kind === 'parasol' ? 0 : (Math.random() - 0.5) * 26,
        kind: kind === 'parasol' ? 'parasol' : 'male',
        floor,
        life: kind === 'parasol' ? 8 : 5 + Math.random() * 2
      })
    }
  }

  #effect(e: Effect): void {
    if (e.t !== 'wylamany' && e.t !== 'bum') return
    const id = tileKey(e.x, e.y)
    const info = this.#lost.get(id)
    this.#lost.delete(id)
    const x = e.x + 0.5
    const y = e.y + 0.5
    const level = levelOf(e.x, e.y)
    if (e.t === 'bum') {
      const cow = e.kind === 'krowa'
      const push = world.moving.get(e.train)
      const a = push ? poseAt(push.motion).angle + (e.variant % 2 ? 0.7 : -0.7) : 0
      // Te auta mają po zderzeniu własny numer, więc nie wylatują w powietrze (render/sekrety/pociagi.ts)
      if (!cow && specjalne(e.variant)) {
        this.#puffs.burst(x, level + 0.3, y, 10, 2, ['#ffffff', '#f6c915'], {size: 0.22, vy: 1.4, life: 0.6})
        return
      }
      this.#throw(cow ? propShape('krowa', e.variant) : carShape(e.variant), x, level + 0.2, y, {
        vx: Math.cos(a) * 2.6,
        vy: 6.4,
        vz: Math.sin(a) * 2.6,
        spin: 7,
        kind: 'duze',
        floor: level,
        life: 6
      })
      this.#puffs.burst(x, level + 0.3, y, 16, 2.4, ['#ffffff', '#f6c915', '#ff8a3c'], {size: 0.3, vy: 2, life: 0.7})
      if (cow) this.#puffs.burst(x, level + 0.4, y, 10, 1.8, ['#e8d27a', '#f3e6b0'], {size: 0.09, grow: 1, vy: 3, fall: 5, life: 1.5})
      else {
        this.#puffs.burst(x, level + 0.3, y, 10, 2.6, ['#aab0bd', '#6f7480'], {size: 0.1, grow: 1, vy: 4, fall: 9, life: 1.3})
        this.#scatter(['kolo', 'kolo', 'zderzak', 'kolpak', 'lusterko', 'kapelusz', 'parasol'], x, level, y, level, 2)
      }
      this.#floats.say(x, level + 1.5, y, cow ? tr('MUUUUUU!') : from(CRASHED, e.variant), 2.8)
      return
    }
    if (e.how === 'zeszla') {
      this.#floats.say(x, level + 0.9, y, from(COW_FREED, info?.variant ?? 0), 2)
      this.#cue('krowa', x, y)
      return
    }
    if (e.how === 'wylamal') {
      for (const q of this.#posts.get(id)?.pola ?? []) {
        const post = this.#posts.get(tileKey(q.x, q.y))
        if (!post?.arms.length) continue
        this.#breakArms(post)
        this.#scatter(
          post.arms.map(() => 'rogatka'),
          x,
          level + 0.2,
          y,
          level,
          1.8
        )
      }
      this.#puffs.burst(x, level + 0.5, y, 14, 2.4, ['#d8322a', '#ffffff', '#d5a765'], {size: 0.12, grow: 1, vy: 3.4, fall: 9, life: 1.2})
      this.#cue('szlaban', x, y)
    }
    this.#floats.say(x, level + 1.2, y, e.how === 'wylamal' ? tr('TRZASK!') : from(FREED, info?.variant ?? 0), 2)
    this.#flee(e.x, e.y, info?.variant ?? 0)
  }

  /** Uratowany kierowca odjeżdża z piskiem i znika w obłoku kurzu */
  #flee(x: number, y: number, variant: number): void {
    const dirs = dirsOf(world.road(x, y))
    const out = dirs[variant % 2 ? 0 : dirs.length - 1]
    if (out === undefined) return
    const mesh = solid(carShape(variant))
    this.#scene.add(mesh)
    this.#cars.push({motion: {x, y, dirs: [out], seg: 0, d: 0, v: 3.4, target: 4.2, acc: 3, brake: 6}, mesh, age: 0, dust: 0})
    this.#cue('pisk', x + 0.5, y + 0.5)
  }

  #drive(car: Car, dt: number): boolean {
    const m = car.motion
    const here = tileAt(m, m.seg)
    const next = m.dirs[m.seg]
    const road = world.road(here.x, here.y)
    if (!road || (next !== undefined && !hasDir(road, next))) return false
    while (m.dirs.length - m.seg < 3) {
      const end = tileAt(m, m.dirs.length)
      const options = exits(world.road(end.x, end.y), m.dirs.at(-1)!)
      if (!options.length) break
      m.dirs.push(options[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * options.length)]!)
    }
    advance(m, dt)
    if (m.seg > 3) trimTail(m, 1)
    const p = poseAt(m)
    const x = p.x - Math.sin(p.angle) * LANE
    const z = p.y + Math.cos(p.angle) * LANE
    const level = world.naZiemi('rail', Math.floor(p.x), Math.floor(p.y)) ? levelOf(Math.floor(p.x), Math.floor(p.y)) : 0
    const y = Math.max(world.ground(x, z), level) + 0.045 + this.rise(x, z)
    car.age += dt
    car.mesh.position.set(x, y, z)
    // Na zakrętach auto przechyla się tak, że prawie jedzie na dwóch kołach
    car.mesh.rotation.set(Math.sin(car.age * 9) * 0.05, -p.angle, Math.exp(-car.age * 1.6) * 0.22)
    car.dust -= dt
    if (car.dust <= 0) {
      car.dust = 0.07
      this.#puffs.add(x - Math.cos(p.angle) * 0.3, y + 0.05, z - Math.sin(p.angle) * 0.3, {
        color: car.age < 1 ? '#e9e4da' : '#cbbfa8',
        size: 0.13,
        grow: 2.6,
        life: 0.8,
        vy: 0.35
      })
    }
    return car.age < 6 && (m.seg < m.dirs.length || m.d < segmentLength(m, m.seg) - 0.02)
  }

  // --- Klatka ---

  update(dt: number, focusX: number, focusY: number, self: {x: number; y: number; z: number}, grow: number): void {
    this.#clock += dt
    this.#signals.update(dt, focusX, focusY)
    this.#cutaway.update(dt, focusX, focusY, self)
    const check = this.#clock >= this.#checkAt
    if (check) {
      this.#checkAt = this.#clock + 0.15
      this.ringing = [...this.bridges]
    }
    const blink = Math.floor(this.#clock * 2.6) % 2
    for (const p of this.#posts.values()) this.#animate(p, dt, check, blink)
    for (const s of this.#stuck.values()) this.#panic(s, dt, grow)
    for (let i = this.#cars.length - 1; i >= 0; i--) {
      const car = this.#cars[i]!
      if (this.#drive(car, dt)) continue
      const {x, y, z} = car.mesh.position
      this.#puffs.burst(x, y + 0.15, z, 12, 0.9, ['#e9e4da', '#cbbfa8'], {size: 0.32, vy: 0.6, life: 0.9})
      this.#scene.remove(car.mesh)
      this.#cars.splice(i, 1)
    }
    for (let i = this.#flyers.length - 1; i >= 0; i--) if (!this.#fly(this.#flyers[i]!, dt)) this.#flyers.splice(i, 1)
    if (this.#lost.size > 20) for (const id of this.#lost.keys()) if (this.#lost.size > 20) this.#lost.delete(id)
  }

  #animate(p: Post, dt: number, check: boolean, blink: number): void {
    const {x, y, category} = p.info
    if (check) {
      p.closed = p.pola.some(q => this.#stuck.get(tileKey(q.x, q.y))?.info.kind === 'auto' || trainNear(q.x, q.y) < CLOSE_AT)
      // Przy podwójnym torze pól jest dużo, a dzwoni się tylko tam, gdzie coś stoi
      if (p.closed && category !== 'D' && category !== 'W' && (!p.tram || p.glow.length)) this.ringing.push({x: x + 0.5, y: y + 0.5})
    }
    const before = p.down
    p.down += Math.max(-dt * 0.8, Math.min(dt * 0.9, (p.closed ? 1 : 0) - p.down))
    if (p.down === 1 && before < 1) p.landed = this.#clock
    // Opada coraz szybciej, a na dole jeszcze chwilę sprężynuje
    const smooth = p.down * p.down * (3 - 2 * p.down)
    const moving = p.down > 0 && p.down < 1
    const still = p.down === 1 ? Math.exp(-(this.#clock - p.landed) * 3.4) * Math.cos((this.#clock - p.landed) * 17) * 0.07 : 0
    const hit = Math.exp(-(this.#clock - p.brokenAt) * 1.8)
    const mended = p.brokenUntil < this.#clock
    for (const [i, a] of p.arms.entries()) {
      const shake = moving ? Math.sin(this.#clock * 31 + i) * 0.007 : 0
      a.pivot.rotation.z = RAISED * (1 - smooth) + Math.abs(still) + shake + hit * Math.sin(this.#clock * 38 + i * 2) * 0.12
      if (mended && a.broken?.visible) {
        a.broken.visible = false
        a.whole.visible = true
        a.whole.scale.setScalar(1)
        const {x: px, z: pz} = p.root.position
        this.#puffs.burst(px, p.root.position.y + BARRIER_HEIGHT, pz, 6, 0.8, ['#ffffff'], {size: 0.16, vy: 0.8, life: 0.6})
      }
    }
    const alarm = p.closed && category !== 'D' && category !== 'W'
    for (const [i, bellMesh] of p.bells.entries())
      bellMesh.rotation.z = alarm ? Math.sin(this.#clock * 21 + i) * 0.5 : bellMesh.rotation.z * (1 - Math.min(1, dt * 4))
    p.glow.forEach((mesh, i) => (mesh.visible = alarm && i === blink))
  }

  /** Auto miota się między rogatkami: metr w przód, metr w tył */
  #panic(s: Stuck, dt: number, grow: number): void {
    const t = this.#clock
    const {x, y, kind, variant} = s.info
    const cow = kind === 'krowa'
    const go = Math.sin(t * 5.2 + variant) * (cow ? 0.02 : 0.1)
    const scared = Math.max(0, 1 - (t - s.since) * 2.2)
    const jump = scared * Math.abs(Math.sin(scared * Math.PI)) * 0.22
    s.root.position.set(
      x + 0.5 + Math.cos(s.turn) * go,
      s.level + jump + (cow ? 0 : Math.abs(Math.sin(t * 17)) * 0.012),
      y + 0.5 - Math.sin(s.turn) * go
    )
    // Krowa żuje i kołysze się, auto nurkuje na resorach
    s.root.rotation.z = cow ? Math.sin(t * 1.7) * 0.03 : Math.cos(t * 5.2 + variant) * 0.05
    s.root.rotation.x = cow ? Math.sin(t * 2.3) * 0.03 : 0
    s.root.scale.set(1, 1 + scared * 0.3, 1)
    if (s.lights) s.lights.visible = Math.floor(t * 3.2) % 2 === 0
    if (s.driver) {
      const {root, paws, roof} = s.driver
      root.position.y = roof - 0.02 + scared * 0.16 + Math.abs(Math.sin(t * 7)) * 0.015
      // Rozgląda się w obie strony, bo skądś ten pociąg przyjedzie
      root.rotation.y = Math.sin(t * 2.1) * 1.3
      for (const [i, p] of paws.entries()) p.rotation.x = (i ? 1 : -1) * (0.5 + Math.sin(t * 13 + i * 1.6) * 0.45)
      s.smoke -= dt
      if (s.smoke <= 0) {
        s.smoke = 0.16
        const [cos, sin] = [Math.cos(s.turn), Math.sin(s.turn)]
        this.#puffs.add(s.root.position.x + cos * s.back, s.level + 0.07, s.root.position.z - sin * s.back, {
          color: '#8d929d',
          size: 0.05,
          grow: 2.6,
          life: 1.1,
          vx: -cos * 0.4,
          vz: sin * 0.4,
          vy: 0.35
        })
      }
    }
    const {ratio} = s.bubble.userData as {ratio: number}
    const tall = 0.5 * grow * (1 + scared * 0.4) * (1 + Math.sin(t * 8) * 0.03)
    s.bubble.scale.set(tall * ratio, tall, 1)
    s.bubble.position.y = s.level + (cow ? 0.7 : 0.85) + tall / 2
  }

  /** Zwraca false, gdy rzecz już zniknęła */
  #fly(f: Flyer, dt: number): boolean {
    f.age += dt
    const {mesh} = f
    const at = mesh.position
    if (!f.landed) {
      f.vy -= 13 * dt
      if (f.kind === 'parasol' && f.vy < -0.75) {
        f.vy = -0.75
        f.vx *= 1 - dt
        f.vz *= 1 - dt
        mesh.rotation.z = Math.sin(f.age * 2.4) * 0.22
        mesh.rotation.y += dt * 0.7
      }
      at.x += f.vx * dt
      at.y += f.vy * dt
      at.z += f.vz * dt
      mesh.rotation.z += f.spin * dt
      mesh.rotation.y += f.spin * 0.4 * dt
      const ground = world.ground(at.x, at.z)
      const floor = Math.hypot(f.vx, f.vz) < 0.01 ? Math.max(f.floor, ground) : ground
      if (at.y <= floor && f.vy < 0) {
        at.y = floor
        if (f.kind === 'male' && f.vy < -1.6) {
          f.vy *= -0.42
          f.vx *= 0.6
          f.vz *= 0.6
          f.spin *= 0.6
        } else {
          f.landed = true
          mesh.rotation.x = mesh.rotation.z = 0
          at.y = floor + (f.kind === 'male' ? 0.02 : 0.03)
          if (f.kind === 'duze') {
            this.#puffs.burst(at.x, floor + 0.1, at.z, 12, 1.5, ['#d9c9a8', '#efe5cf'], {size: 0.26, vy: 0.7})
            f.age = 100
            f.life += 98
          }
        }
      }
    } else if (f.kind === 'duze') {
      // Zgnieciony jak puszka, po czym powoli wraca do siebie, a nad nim krążą gwiazdki
      const t = f.age - 100
      const k = Math.exp(-t * 1.1) * Math.cos(t * 7) ** 2
      mesh.scale.set(1 + k * 0.5, 1 - k * 0.8, 1 + k * 0.4)
      if (Math.floor(t * 9) !== Math.floor((t - dt) * 9))
        this.#puffs.add(at.x + Math.cos(t * 5) * 0.24, at.y + 0.62, at.z + Math.sin(t * 5) * 0.24, {
          color: '#f6d84a',
          size: 0.07,
          grow: 0.6,
          life: 0.5,
          vy: 0.05
        })
    }
    if (f.age < f.life) return true
    this.#puffs.burst(at.x, at.y + 0.12, at.z, f.kind === 'male' ? 3 : 7, 0.7, ['#ffffff'], {size: f.kind === 'male' ? 0.1 : 0.26, vy: 0.8})
    this.#scene.remove(mesh)
    return false
  }

  /** Najbliższe auto albo krowa na torach w zasięgu głosu */
  stuckNear(x: number, y: number, reach: number): ObstacleInfo | null {
    let best: ObstacleInfo | null = null
    let near = reach
    for (const {info} of this.#stuck.values()) {
      const far = Math.hypot(info.x + 0.5 - x, info.y + 0.5 - y)
      if (far >= near) continue
      near = far
      best = info
    }
    return best
  }
}
