import {
  bit,
  CHUNK,
  CHUNK_TILES,
  clamp,
  type Dir,
  DX,
  DY,
  inWorld,
  LIMIT,
  opposite,
  type Point,
  SIDES,
  smooth,
  tileIndex,
  tileKey,
  toChunk
} from './geo.ts'
import {BIOME, BIOME_IDS, type BiomeId, type Relief} from './biomy.ts'
import {VILLAGE_HOMES} from './catalog/budynki/chaty.ts'
import {type Sight, type SightKind, SIGHTS_OF, sightType} from './cudanatury.ts'
import {COBBLES} from './drogi.ts'
import {MinHeap} from './heap.ts'
import {chance, fbm, hash, type Noise, noise2, type Random, sequence} from './random.ts'

export const Terrain = {
  OCEAN: 0,
  SEA: 1,
  LAKE: 2,
  RIVER: 3,
  BEACH: 4,
  GRASS: 5,
  FIELD: 6,
  FOREST: 7,
  HILL: 8,
  MOUNTAIN: 9,
  PEAK: 10
} as const
export type Terrain = (typeof Terrain)[keyof typeof Terrain]

export const isWater = (t: Terrain): boolean => t <= Terrain.RIVER
/** Słona woda: morze i ocean, bez jezior i rzek */
export const isMorze = (t: Terrain): boolean => t === Terrain.OCEAN || t === Terrain.SEA
export const isRock = (t: Terrain): boolean => t >= Terrain.MOUNTAIN
/** Można tu postawić dom */
export const isBuildable = (t: Terrain): boolean => t >= Terrain.BEACH && t <= Terrain.HILL

export type Resource = 'drewno' | 'wegiel' | 'ruda' | 'zboze' | 'bursztyn' | 'ropa'

export interface Village extends Point {
  /** Klucz komórki, z której pochodzi wieś. Po nim serwer poznaje, że już ją założył. Nazwę też nadaje serwer, przy zakładaniu. */
  site: number
}
/** Budynek, który wieś ma od początku */
export type Hut = Point & {type: string}

export interface Deposit extends Point {
  site: number
  resource: Resource
}

export interface ChunkTerrain {
  kind: Uint8Array
  /** Wysokości narożników, (CHUNK + 1)² */
  height: Float32Array
  /** Numer krainy na każdym polu, z BIOME_IDS */
  biome: Uint8Array
}

export const VILLAGE_CELL = 56
/** Jak daleko od środka sięga świeża wieś */
export const VILLAGE_REACH = 7
/**
 * Gminne sklepy, po jednym rodzaju na komórkę kwadratu 2 na 2. Bez nich pierwszego auta i telefonu nie dałoby się kupić,
 * dopóki ktoś nie zbuduje salonu za tysiące. Pierwsza pozycja to wieś, w której zaczyna się grę: na hulajnogę i spodnie
 * ma być stać każdego, a po auto idzie się już do sąsiadów. Gminne ładowarki stoją tam, gdzie nie ma dystrybutora, i tylko
 * przy nich ładują się obcy z tła. Rodzaj, którego gra jeszcze nie zna, serwer pomija.
 */
const VILLAGE_SHOPS: readonly (readonly (readonly [type: string, size: number])[])[] = [
  [
    ['kram', 1],
    ['szopa', 1],
    ['ciucholand', 1]
  ],
  [
    ['komis', 2],
    ['dystrybutor-prl', 1]
  ],
  [
    ['elektronika', 2],
    ['slupek-miejski', 1]
  ],
  [
    ['kram', 1],
    ['superladowajka', 1]
  ]
]
export const VILLAGE_SHOP_TYPES: readonly string[] = [...new Set(VILLAGE_SHOPS.flat().map(([type]) => type))]
/** Bez tych nie da się zrobić pierwszych celów, więc stoją w każdej wsi, w której ktoś zaczyna. Każdy na jednym polu. */
export const START_SHOPS: readonly string[] = VILLAGE_SHOPS[0]!.map(([type]) => type)
const DEPOSIT_CELL = 34
/** Ropa ma własną, rzadszą siatkę: złoża z lądu nie mogą od niej drgnąć ani o pole */
const ROPA_CELL = 72
const ROPA_SALT = 0x6b1d
/** Tyle pól od brzegu leży najbliższe pole ropy: platforma ma stać na pełnym morzu, a statki mają ją z której opłynąć */
export const ROPA_OD_BRZEGU = 10
const ROAD_PAD = 14
/** Do których sąsiadów wieś prowadzi szosę; pozostali prowadzą do niej */
const LINKS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [-1, 1]
] as const

const SEA_LEVEL = -0.1
const OCEAN_LEVEL = -0.3
const HILL = 0.4
const ROCK = 0.53
const PEAK = 0.9
/** Ile pól od brzegu dno schodzi poniżej tafli */
const SHORE = 0.3
/** Jeden szczyt na tyle pól */
const SUMMIT_CELL = 11

/** Średni bok krainy w polach */
const REGION = 240
/** Tak daleko od środka świata sięgają łąki, zanim granicę poszarpie szum */
const HOME = 160
/** Na tylu polach miesza się rzeźba dwóch krain, a na tylu ich barwy */
const RELIEF_BLEND = 44
const COLOR_BLEND = 26
/** O ile pól szum strzępi granice krain */
const RAGGED = 24
/** W tym promieniu od startu krainy się nie powtarzają, dopóki starcza rodzajów */
const VARIED = 620
/** Zmienia tylko to, która kraina gdzie wypadnie. Dobrana tak, żeby pokazowe miasto z scripts/makieta.ts leżało na łąkach. */
const REGION_SALT = 1170
/** Wulkany i cuda natury: jeden na kwadrat o takim boku */
const CONE_CELL = 54
const SIGHT_CELL = 250
/** Dobrana tak, żeby żaden cud nie stanął na pokazowym mieście */
const SIGHT_SALT = 0x4e32
/** Odstęp cudu od krawędzi jego kwadratu: większy niż połowa największego, więc dwa nigdy na siebie nie wejdą */
const SIGHT_PAD = 12
/** Najszersza rzeka ma dziewięć pól */
const WIDEST = 4.5

interface Sample {
  /** Ile pól w głąb wody; ujemne na lądzie */
  wet: number
  water: Terrain
  mount: number
  mesa: number
  /** Jak wysoko na stożku wulkanu, 0-1; poniżej zera poza nim */
  cone: number
  wood: number
  field: number
  beach: number
}

interface Region extends Point {
  /** Numer krainy */
  id: number
}

/** Dwie najbliższe krainy i udział drugiej, 0-0.5 */
export interface Blend {
  a: number
  b: number
  t: number
}

const RELIEF_KEYS = [
  'hills',
  'high',
  'mesa',
  'cone',
  'lake',
  'pond',
  'river',
  'wood',
  'field',
  'beach',
  'sea'
] as const satisfies readonly (keyof Relief)[]
const RELIEFS: readonly (readonly number[])[] = BIOME_IDS.map(id => RELIEF_KEYS.map(k => BIOME[id].relief[k]))
const [HILLS, HIGH, MESA, CONE, LAKES, PONDS, RIVERS, WOODS, FIELDS, SANDS, SEAS] = RELIEF_KEYS.keys() as unknown as number[]

/**
 * Dawniej z tego samego ciągu losowała się nazwa wsi: dwa rzuty, a czasem trzeci. Dalej w tym ciągu są chaty, więc rzuty zostają,
 * bo bez nich domy w starych światach stałyby gdzie indziej.
 */
function pastNames(random: Random): void {
  random()
  if (random() >= 0.42) random()
}

interface Summit extends Point {
  top: number
  /** Ile grani od niego odchodzi i pod jakim kątem */
  arms: number
  turn: number
  steep: number
}

export class WorldGen {
  readonly seed: number
  readonly #cont: Noise
  readonly #basin: Noise
  readonly #warpX: Noise
  readonly #warpY: Noise
  readonly #river: Noise
  readonly #wetness: Noise
  readonly #lake: Noise
  readonly #ridge: Noise
  readonly #range: Noise
  readonly #forest: Noise
  readonly #field: Noise
  readonly #peaks: Noise
  readonly #warmth: Noise
  readonly #moisture: Noise
  readonly #isle: Noise
  readonly #brook: Noise
  readonly #springs: Noise
  readonly #size: Noise
  readonly #plateau: Noise
  readonly #regions = new Map<number, Region>()
  #varied = false
  /** Wspólne dla kolejnych pytań: odległości do dziesięciu krain, ich numery i pomieszana rzeźba */
  readonly #away = new Float64Array(10)
  readonly #whose = new Int32Array(10)
  readonly #mix = new Float64Array(RELIEF_KEYS.length)
  readonly #sights = new Map<number, Sight | null>()
  readonly #summits = new Map<number, Summit | null>()
  readonly #villages = new Map<number, Village | null>()
  /** Losy wsi, które zostały po wybraniu miejsca: z nich biorą się chaty */
  readonly #lots = new Map<number, () => number>()
  readonly #huts = new Map<number, Hut[]>()
  readonly #deposits = new Map<number, Deposit | null>()
  readonly #ropa = new Map<number, Deposit | null>()
  readonly #roads = new Map<string, Point[] | null>()
  /** Ostatnio pytane maski dróg, tylko do stawiania chat i gminnych sklepów */
  readonly #roadChunks = new Map<number, Uint8Array | null>()

  constructor(seed: number) {
    this.seed = seed | 0
    const layer = (n: number): Noise => noise2(hash(this.seed, n, 7))
    this.#cont = fbm(layer(1), 4)
    this.#basin = layer(11)
    this.#warpX = layer(2)
    this.#warpY = layer(3)
    this.#river = layer(4)
    this.#wetness = layer(5)
    this.#lake = fbm(layer(6), 2)
    this.#ridge = fbm(layer(7), 3)
    this.#range = layer(8)
    this.#forest = fbm(layer(9), 2)
    this.#field = layer(10)
    this.#peaks = layer(12)
    this.#warmth = layer(13)
    this.#moisture = layer(14)
    this.#isle = layer(15)
    this.#brook = layer(16)
    this.#springs = layer(17)
    this.#size = layer(18)
    this.#plateau = layer(19)
  }

  // --- Krainy ---

  /**
   * Środek krainy w komórce siatki. Klimat zmienia się powoli, a na północy jest zimniej,
   * ale każda komórka ma też własny kaprys, więc sąsiedzi rzadko bywają tacy sami.
   */
  #region(i: number, j: number): Region {
    if (!this.#varied) this.#fillVaried()
    const key = tileKey(i, j)
    let r = this.#regions.get(key)
    if (!r) this.#regions.set(key, (r = this.#makeRegion(i, j, null)))
    return r
  }

  #makeRegion(i: number, j: number, used: Set<number> | null): Region {
    const h = hash(i, j, this.seed ^ 0x6b1 ^ REGION_SALT)
    const x = (i + 0.2 + chance(h, 1) * 0.6) * REGION
    const y = (j + 0.2 + chance(h, 2) * 0.6) * REGION
    const warm = this.#warmth(x / 1500, y / 1500) * 1.5 + clamp(y / 2600, -1, 1) * 0.6
    const wet = this.#moisture(x / 1300, y / 1300) * 1.6
    let id = 0
    let best = Infinity
    BIOME_IDS.forEach((name, k) => {
      if (used?.has(k)) return
      const {warm: w, wet: m} = BIOME[name]
      const score = Math.hypot(w - warm, m - wet) + chance(h, k, 3) * 0.95
      if (score >= best) return
      best = score
      id = k
    })
    return {x, y, id}
  }

  /** Blisko startu krainy wybierają po kolei od środka i żadna się nie powtarza, więc od razu jest dokąd jechać */
  #fillVaried(): void {
    this.#varied = true
    const near: {i: number; j: number; far: number}[] = []
    const wide = Math.ceil(VARIED / REGION)
    for (let i = -wide - 1; i <= wide; i++) {
      for (let j = -wide - 1; j <= wide; j++) {
        const {x, y} = this.#makeRegion(i, j, null)
        const far = Math.hypot(x, y)
        if (far <= VARIED) near.push({i, j, far})
      }
    }
    near.sort((a, b) => a.far - b.far || a.i - b.i || a.j - b.j)
    let used = new Set<number>()
    for (const {i, j} of near) {
      if (used.size === BIOME_IDS.length) used = new Set()
      const r = this.#makeRegion(i, j, used)
      used.add(r.id)
      this.#regions.set(tileKey(i, j), r)
    }
  }

  /** Wypełnia odległości do krain dookoła i zwraca najmniejszą. Dziesiąta to łąki przy starcie. */
  #survey(x: number, y: number): number {
    const ci = Math.floor(x / REGION)
    const cj = Math.floor(y / REGION)
    const away = this.#away
    const whose = this.#whose
    away[9] = Math.hypot(x, y) - HOME
    whose[9] = 0
    let least = away[9]!
    for (let k = 0; k < 9; k++) {
      const r = this.#region(ci - 1 + (k % 3), cj - 1 + Math.floor(k / 3))
      const d = Math.hypot(x - r.x, y - r.y)
      away[k] = d
      whose[k] = r.id
      if (d < least) least = d
    }
    return least
  }

  /** `wx, wy` to punkt już przesunięty dużym szumem; mniejszy strzępi granicę, żeby nie biegła jak miedza */
  #reliefAt(wx: number, wy: number, x: number, y: number): Float64Array {
    const least = this.#survey(wx + this.#isle(x / 37 + 20, y / 37) * RAGGED, wy + this.#isle(x / 37, y / 37 + 20) * RAGGED)
    const mix = this.#mix.fill(0)
    let sum = 0
    for (let k = 0; k < 10; k++) {
      const w = 1 - (this.#away[k]! - least) / RELIEF_BLEND
      if (w <= 0) continue
      const share = w * w
      sum += share
      const from = RELIEFS[this.#whose[k]!]!
      for (let p = 0; p < mix.length; p++) mix[p]! += from[p]! * share
    }
    for (let p = 0; p < mix.length; p++) mix[p]! /= sum
    return mix
  }

  /** Dwie krainy mieszające się w punkcie. Z tego klient miesza barwy. */
  blend(x: number, y: number): Blend {
    const jag = 5
    const least = this.#survey(
      x + this.#warpX(x / 90, y / 90) * 26 + this.#isle(x / 37 + 20, y / 37) * RAGGED + this.#isle(x / 11, y / 11) * jag,
      y + this.#warpY(x / 90, y / 90) * 26 + this.#isle(x / 37, y / 37 + 20) * RAGGED + this.#isle(x / 11 + 40, y / 11) * jag
    )
    let a = 0
    for (let k = 0; k < 10; k++) if (this.#away[k] === least) a = k
    const own = this.#whose[a]!
    let next = Infinity
    let b = own
    for (let k = 0; k < 10; k++) {
      if (this.#whose[k] === own || this.#away[k]! >= next) continue
      next = this.#away[k]!
      b = this.#whose[k]!
    }
    return {a: own, b, t: clamp(0.5 - (next - least) / (COLOR_BLEND * 2), 0, 0.5)}
  }

  #biomeAt(x: number, y: number): number {
    return this.blend(x + 0.5, y + 0.5).a
  }

  // --- Teren ---

  #sample(x: number, y: number): Sample {
    const far = Math.hypot(x, y)
    // Na środku świata zawsze jest ląd, bo tam startuje pierwsza osoba. Przy krawędzi zawsze ocean.
    const home = 0.42 * (1 - smooth(120, 620, far))
    const rim = smooth(LIMIT - 500, LIMIT - 60, Math.max(Math.abs(x), Math.abs(y)))
    let cont = this.#cont(x / 620, y / 620) + this.#basin(x / 2300, y / 2300) * 0.45 + 0.1 + home - rim * 2

    const wx = x + this.#warpX(x / 90, y / 90) * 26
    const wy = y + this.#warpY(x / 90, y / 90) * 26
    const land = this.#reliefAt(wx, wy, x, y)
    const mesa = land[MESA!]!
    if (land[SEAS!]! > 0) {
      // Archipelag: płytkie morze między wyspami, nigdy ocean
      const isles = this.#isle(x / 52, y / 52) * 0.26 + this.#isle(x / 21 + 9, y / 21) * 0.09 - 0.05
      cont += (Math.min(cont, isles) - cont) * land[SEAS!]!
    }
    const sea = (SEA_LEVEL - cont) * 190
    let lake = (this.#lake(wx / 150, wy / 150) - 0.44 + land[LAKES!]!) * 100
    // Na środku dużego jeziora bywa wyspa
    if (lake > 4) lake = Math.min(lake, (0.34 - this.#isle(x / 17, y / 17)) * 22 + Math.max(0, 12 - lake) * 3)
    if (land[PONDS!]! > 0.02) lake = Math.max(lake, (this.#isle(x / 12 + 60, y / 12) - 0.72 + land[PONDS!]! * 0.46) * 11)
    const river = land[RIVERS!]! > 0.1 ? this.#riverAt(wx, wy, x, y, cont, land[RIVERS!]!) : -99

    let wet = sea
    let water: Terrain = cont < OCEAN_LEVEL ? Terrain.OCEAN : Terrain.SEA
    if (lake > wet) {
      wet = lake
      water = Terrain.LAKE
    }
    if (river > wet) {
      wet = river
      water = Terrain.RIVER
    }

    let mount = 0
    let cone = -1
    if (wet < 0) {
      const dry = smooth(1, 9, -wet) * smooth(40, 130, far)
      const mask =
        smooth(-0.04 - land[HIGH!]!, 0.28 - land[HIGH!]!, this.#range(x / 420, y / 420)) * smooth(0.02, 0.2, cont) * dry * land[HILLS!]!
      if (mask > 0) mount = mask * (1 - Math.abs(this.#ridge(wx / 170, wy / 170)) * 2.6)
      if (mesa > 0.02) {
        const table = (0.34 + this.#plateau(wx / 40, wy / 40) * 1.05 + this.#plateau(x / 13, y / 13) * 0.1) * dry
        mount += (table - mount) * mesa
      }
      if (land[CONE!]! > 0.02 && dry > 0) {
        cone = this.#coneAt(x, y)
        if (cone > 0) mount = Math.max(mount, (0.37 + cone * 0.63) * dry * land[CONE!]!)
      }
    }
    return {wet, water, mount, mesa, cone, wood: land[WOODS!]!, field: land[FIELDS!]!, beach: land[SANDS!]!}
  }

  /** Jak blisko środka najbliższego wulkanu jest punkt: 1 na szczycie, 0 u stóp */
  #coneAt(x: number, y: number): number {
    const cx = Math.floor(x / CONE_CELL)
    const cy = Math.floor(y / CONE_CELL)
    const h = hash(cx, cy, this.seed ^ 0x7ac)
    if (h % 7 === 0) return -1
    const r = 11 + chance(h, 3) * 8
    const ox = (cx + 0.5 + (chance(h, 1) - 0.5) * 0.4) * CONE_CELL
    const oy = (cy + 0.5 + (chance(h, 2) - 0.5) * 0.4) * CONE_CELL
    return 1 - Math.hypot(x - ox, y - oy) / r - this.#peaks(x / 7, y / 7) * 0.06
  }

  /** Żar w kraterze i języki lawy na zboczu */
  lava(x: number, y: number): boolean {
    const k = this.#coneAt(x, y)
    if (k < 0.1) return false
    if (k > 0.89) return true
    const cx = Math.floor(x / CONE_CELL)
    const cy = Math.floor(y / CONE_CELL)
    const h = hash(cx, cy, this.seed ^ 0x7ac)
    const dx = x - (cx + 0.5 + (chance(h, 1) - 0.5) * 0.4) * CONE_CELL
    const dy = y - (cy + 0.5 + (chance(h, 2) - 0.5) * 0.4) * CONE_CELL
    const bend = Math.atan2(dy, dx) + this.#peaks(x / 6, y / 6) * 0.3
    return [6, 7].some(n => Math.abs(Math.sin((bend - chance(h, n) * 6.28) / 2)) * 2 * Math.hypot(dx, dy) < 0.62)
  }

  /**
   * Rzeka płynie tam, gdzie szum przechodzi przez zero, a im bliżej morza, tym jest szersza.
   * Zwraca, ile pól w głąb nurtu leży punkt. Przy okazji liczy dopływy: strumienie istnieją osobno po każdej stronie
   * rzeki, więc kończą się na niej, a nie przecinają jej na wylot.
   */
  #riverAt(wx: number, wy: number, x: number, y: number, cont: number, wide: number): number {
    const flow = smooth(-0.12, 0.1, this.#wetness(x / 330, y / 330))
    if (flow <= 0) return -99
    const scale = 240
    const n = this.#river(wx / scale, wy / scale)
    const far = Math.hypot(x, y)
    let best = -Math.abs(n) * 140
    if (Math.abs(n) < 0.12) {
      const half = this.#riverHalf(x, y, flow, cont, wide)
      const inside = half - Math.abs(n) / Math.max(0.0022, this.#steep(n, this.#river, wx, wy, scale))
      best = inside
      // Wyspy tylko tam, gdzie po obu stronach zostaje nurt
      if (half > 2.6 && inside > 1.1) best = Math.min(inside, (0.4 - this.#isle(x / 8.5, y / 8.5)) * 10 + Math.max(0, 2.6 - inside) * 6)
    }
    // Strumienie zaczynają się dalej od startu, żeby pierwszy tor nie wymagał mostu co dwadzieścia pól
    const spring =
      smooth(0.32, 0.02, Math.abs(n)) * flow * wide * smooth(110, 190, far) * smooth(-0.12, 0.12, this.#springs(x / 260, y / 260))
    const half = 0.25 + spring * 1.35
    if (half < 0.6) return best
    const side = n > 0 ? 0 : 37
    const fine = 92
    const b = this.#brook(wx / fine + side, wy / fine)
    if (Math.abs(b) > 0.12) return best
    return Math.max(best, half - Math.abs(b) / Math.max(0.005, this.#steep(b, this.#brook, wx + side * fine, wy, fine)))
  }

  /** Połowa szerokości rzeki: u źródeł wąska, przy ujściu i na „wielkich” rzekach do czterech i pół pola */
  #riverHalf(x: number, y: number, flow: number, cont: number, wide: number): number {
    const mouth = 1 - smooth(-0.1, 0.36, cont)
    const great = smooth(-0.1, 0.42, this.#size(x / 760, y / 760))
    const grown = (mouth * 2.1 + great * 2.4) * smooth(150, 420, Math.hypot(x, y))
    // Węższa niż pole chowałaby się między narożnikami i nie byłoby jej widać
    return Math.min(WIDEST, (0.9 + 0.7 * flow + grown) * wide * smooth(-0.05, 0.22, flow))
  }

  #steep(n: number, noise: Noise, x: number, y: number, scale: number): number {
    const e = 2
    return Math.hypot(noise((x + e) / scale, y / scale) - n, noise(x / scale, (y + e) / scale) - n) / e
  }

  /** Poziom szumu, którego zero jest osią rzeki. Nurt płynie prostopadle do jego nachylenia. */
  current(x: number, y: number): number {
    return this.#river((x + this.#warpX(x / 90, y / 90) * 26) / 240, (y + this.#warpY(x / 90, y / 90) * 26) / 240)
  }

  /** Kraina, w której leży pole */
  biome(x: number, y: number): BiomeId {
    return BIOME_IDS[this.#biomeAt(x, y)]!
  }

  kind(x: number, y: number): Terrain {
    if (!inWorld(x, y)) return Terrain.OCEAN
    const s = this.#sample(x + 0.5, y + 0.5)
    if (s.wet > 0) return s.water
    if (s.mount > PEAK) return Terrain.PEAK
    if (s.mount > ROCK) return Terrain.MOUNTAIN
    if (s.mount > HILL) return Terrain.HILL
    if (s.wet > -s.beach && s.water !== Terrain.RIVER) return Terrain.BEACH
    if (this.#forest(x / 52, y / 52) > s.wood) return Terrain.FOREST
    return this.#field(x / 38, y / 38) > s.field ? Terrain.FIELD : Terrain.GRASS
  }

  /**
   * Wysokość gruntu w dowolnym punkcie. Płaski ląd ma 0, tafla wody -0.22, a dno schodzi w głąb jeziora do około -2.5.
   * Pola, po których się chodzi, nigdy nie wchodzą na ścianę: skała zaczyna się dopiero za ich krawędzią.
   */
  height(x: number, y: number): number {
    const s = this.#sample(x, y)
    if (s.wet > 0) return -this.#depth(s.wet, s.water)
    const m = s.mount
    if (m <= HILL - 0.1) return 0
    const hill = smooth(HILL - 0.1, ROCK, m) * 0.7
    if (m < ROCK - 0.08 || (m < ROCK + 0.1 && !this.#insideRock(x, y))) return hill
    const deep = clamp((m - ROCK) / (1 - ROCK), 0, 1)
    if (s.cone > 0.2) return this.#volcano(x, y, s.cone)
    const crag = s.mesa < 1 ? this.#crag(x, y, deep) : 0
    return s.mesa > 0 ? crag + (this.#table(x, y, deep) - crag) * s.mesa : crag
  }

  /** Płaskowyż: strome ściany i równe tarasy */
  #table(x: number, y: number, deep: number): number {
    const t = deep * 3.6
    const step = Math.floor(t)
    return 2.1 + (step + smooth(0.72, 1, t - step)) * 1.55 + this.#peaks(x / 5, y / 5) * 0.16
  }

  /** Stożek z kraterem na szczycie */
  #volcano(x: number, y: number, k: number): number {
    const h = hash(Math.floor(x / CONE_CELL), Math.floor(y / CONE_CELL), this.seed ^ 0x7ac)
    const top = 6.5 + chance(h, 5) * 4
    const up = clamp((k - 0.2) / 0.8, 0, 1)
    const rim = 0.8
    const slope = Math.min(up, rim) ** 1.2 * top - Math.max(0, up - rim) * top * 1.3
    return 1.95 + slope + this.#peaks(x / 3, y / 3) * 0.3 * (1 - up)
  }

  /** Łagodny brzeg, potem coraz głębiej; rzeka jest płytka, żeby było widać kamienie na dnie */
  #depth(wet: number, water: Terrain): number {
    if (wet < SHORE) return 0.22 * (wet / SHORE) ** 1.35
    const reach = water === Terrain.RIVER ? 0.62 : 2.3
    return 0.22 + reach * (1 - Math.exp((-(wet - SHORE) * 0.84) / reach))
  }

  /** Czy wszystkie pola, których dotyka ten punkt, są ze skały */
  #insideRock(x: number, y: number): boolean {
    const e = 0.02
    for (const px of new Set([Math.floor(x - e), Math.floor(x + e)])) {
      for (const py of new Set([Math.floor(y - e), Math.floor(y + e)])) if (!isRock(this.kind(px, py))) return false
    }
    return true
  }

  /** Szczyt w komórce siatki gór albo null, gdy wypada poza masywem */
  #summit(cellX: number, cellY: number): Summit | null {
    const key = tileKey(cellX, cellY)
    const known = this.#summits.get(key)
    if (known !== undefined) return known
    const h = hash(cellX, cellY, this.seed ^ 0x3a7d)
    const x = (cellX + 0.18 + chance(h, 1) * 0.64) * SUMMIT_CELL
    const y = (cellY + 0.18 + chance(h, 2) * 0.64) * SUMMIT_CELL
    const deep = (this.#sample(x, y).mount - ROCK) / (1 - ROCK)
    const made =
      deep < 0.12
        ? null
        : {
            x,
            y,
            top: 4.4 + Math.min(1, deep) * 5 + chance(h, 3) * 2,
            arms: 4 + (h % 3),
            turn: chance(h, 4) * 6.3,
            steep: 0.86 + chance(h, 5) * 0.4
          }
    if (this.#summits.size > 4000) this.#summits.clear()
    this.#summits.set(key, made)
    return made
  }

  /**
   * Góra: urwisko u stóp, a nad nim ostrosłupy szczytów z graniami rozchodzącymi się jak ramiona gwiazdy.
   * `deep` 0-1 mówi, jak głęboko w masywie jest punkt, więc im bliżej miasta, tym niżej.
   */
  #crag(x: number, y: number, deep: number): number {
    const cx = Math.floor(x / SUMMIT_CELL)
    const cy = Math.floor(y / SUMMIT_CELL)
    let high = 0
    for (let i = cx - 1; i <= cx + 1; i++) {
      for (let j = cy - 1; j <= cy + 1; j++) {
        const s = this.#summit(i, j)
        if (!s) continue
        const far = Math.hypot(x - s.x, y - s.y)
        const a = ((Math.atan2(y - s.y, x - s.x) + s.turn) * s.arms) / (Math.PI * 2)
        // 0 na grani, 1 w żlebie między graniami
        const gully = Math.abs((((a % 1) + 1) % 1) - 0.5) * 2
        high = Math.max(high, s.top - far * s.steep * (0.72 + gully * 0.42))
      }
    }
    const rough = this.#peaks(x / 6.3, y / 6.3) * 0.55 + this.#peaks(x / 2.4 + 9, y / 2.4) * 0.2
    const inside = smooth(0, 0.22, deep)
    const raw = 2.05 + Math.max(0, high - 2.05) * inside + (0.45 + rough) * inside
    // Półki: część wysokości skacze stopniami, dzięki temu widać warstwy skały i jest gdzie posadzić świerk
    const step = 1.5
    const k = raw / step
    const shelf = (Math.floor(k) + smooth(0.4, 1, k - Math.floor(k))) * step
    return clamp(raw + (shelf - raw) * 0.45 * inside, 1.9, 11.5)
  }
  chunk(cx: number, cy: number): ChunkTerrain {
    const kind = new Uint8Array(CHUNK_TILES)
    const height = new Float32Array((CHUNK + 1) * (CHUNK + 1))
    const biome = new Uint8Array(CHUNK_TILES)
    const x0 = cx * CHUNK
    const y0 = cy * CHUNK
    for (let y = 0; y <= CHUNK; y++) {
      for (let x = 0; x <= CHUNK; x++) {
        height[y * (CHUNK + 1) + x] = this.height(x0 + x, y0 + y)
        if (x >= CHUNK || y >= CHUNK) continue
        kind[y * CHUNK + x] = this.kind(x0 + x, y0 + y)
        biome[y * CHUNK + x] = this.#biomeAt(x0 + x, y0 + y)
      }
    }
    return {kind, height, biome}
  }

  /** Sam rodzaj pól: serwerowi wystarczy, a wysokości i krainy kosztują dwa razy tyle */
  kinds(cx: number, cy: number): Uint8Array {
    const out = new Uint8Array(CHUNK_TILES)
    for (let y = 0; y < CHUNK; y++) for (let x = 0; x < CHUNK; x++) out[y * CHUNK + x] = this.kind(cx * CHUNK + x, cy * CHUNK + y)
    return out
  }

  // --- Wsie ---

  #flatAround(x: number, y: number): boolean {
    const center = this.kind(x, y)
    if (!isBuildable(center) || center === Terrain.HILL) return false
    let bad = 0
    for (let dy = -6; dy <= 6; dy += 2) {
      for (let dx = -6; dx <= 6; dx += 2) {
        const k = this.kind(x + dx, y + dy)
        if (!isBuildable(k) || k === Terrain.HILL) bad++
      }
    }
    return bad <= 6
  }

  /** Wieś w komórce siatki wsi albo null */
  village(cellX: number, cellY: number): Village | null {
    const site = tileKey(cellX, cellY)
    const known = this.#villages.get(site)
    if (known !== undefined) return known
    const made = this.#makeVillage(cellX, cellY, site)
    this.#villages.set(site, made)
    return made
  }

  #makeVillage(cellX: number, cellY: number, site: number): Village | null {
    const random = sequence(hash(cellX, cellY, this.seed ^ 0x51ed))
    const nearHome = Math.abs(cellX) <= 1 && Math.abs(cellY) <= 1
    if (!nearHome && random() > 0.66) return null
    for (let tries = 0; tries < (nearHome ? 40 : 7); tries++) {
      const x = cellX * VILLAGE_CELL + 10 + Math.floor(random() * (VILLAGE_CELL - 20))
      const y = cellY * VILLAGE_CELL + 10 + Math.floor(random() * (VILLAGE_CELL - 20))
      if (!inWorld(x, y) || !this.#flatAround(x, y) || this.#sightWithin(x, y, VILLAGE_REACH + 3)) continue
      pastNames(random)
      this.#lots.set(site, random)
      return {x, y, site}
    }
    return null
  }

  /** Chaty wsi. Osobno od niej samej, bo omijają szosy, a szosa musi najpierw wiedzieć, gdzie jest wieś. */
  houses(v: Village): readonly Hut[] {
    let huts = this.#huts.get(v.site)
    if (!huts) this.#huts.set(v.site, (huts = this.#makeHouses(v, this.#lots.get(v.site)!)))
    return huts
  }

  #makeHouses({x, y}: Village, random: () => number): Hut[] {
    const count = 6 + Math.floor(random() * 7)
    const streets = new Set(this.#streets(x, y).map(p => tileKey(p.x, p.y)))
    const taken = new Set<number>()
    const houses: Hut[] = []
    for (let i = 0; i < 90 && houses.length < count; i++) {
      const hx = x + Math.floor(random() * 11) - 5
      const hy = y + Math.floor(random() * 11) - 5
      const key = tileKey(hx, hy)
      if (streets.has(key) || taken.has(key) || !isBuildable(this.kind(hx, hy))) continue
      if (!SIDES.some(d => streets.has(tileKey(hx + DX[d], hy + DY[d])))) continue
      taken.add(key)
      const type = VILLAGE_HOMES[Math.floor(random() * VILLAGE_HOMES.length)]!
      if (!this.#roadAt(hx, hy)) houses.push({x: hx, y: hy, type})
    }
    return houses
  }

  /** Jakie sklepy należą się tej wsi, razem z bokiem działki */
  shopTypes(v: Point): readonly (readonly [type: string, size: number])[] {
    const home = this.nearestVillage(0, 0)!
    const [ax, ay, bx, by] = [v.x, v.y, home.x, home.y].map(q => Math.floor(q / VILLAGE_CELL)) as [number, number, number, number]
    return VILLAGE_SHOPS[((ax - bx) & 1) + ((ay - by) & 1) * 2]!
  }

  /** Gminne sklepy wsi: przy ulicy, nie na drodze, i tam, gdzie zburzą najmniej chat. Pusto, gdy nie ma gdzie. */
  shops(v: Village): Hut[] {
    const streets = new Set(this.#streets(v.x, v.y).map(p => tileKey(p.x, p.y)))
    const huts = new Set(this.houses(v).map(h => tileKey(h.x, h.y)))
    const taken = new Set<number>()
    const out: Hut[] = []
    for (const [type, size] of this.shopTypes(v)) {
      let best: Point | null = null
      let least = Infinity
      for (let x = v.x - 6; x <= v.x + 7 - size; x++) {
        for (let y = v.y - 6; y <= v.y + 7 - size; y++) {
          let cost = Math.hypot(x + size / 2 - v.x - 0.5, y + size / 2 - v.y - 0.5) / 100
          let street = false
          for (let i = 0; i < size * size && cost < least; i++) {
            const [px, py] = [x + (i % size), y + Math.floor(i / size)]
            const key = tileKey(px, py)
            if (!isBuildable(this.kind(px, py)) || taken.has(key) || this.#roadAt(px, py)) cost = Infinity
            if (huts.has(key)) cost++
            street ||= SIDES.some(d => streets.has(tileKey(px + DX[d], py + DY[d])))
          }
          if (!street || cost >= least) continue
          least = cost
          best = {x, y}
        }
      }
      if (!best) continue
      out.push({...best, type})
      for (let i = 0; i < size * size; i++) taken.add(tileKey(best.x + (i % size), best.y + Math.floor(i / size)))
    }
    return out
  }

  #roadAt(x: number, y: number): boolean {
    const [cx, cy] = [toChunk(x), toChunk(y)]
    const key = tileKey(cx, cy)
    let roads = this.#roadChunks.get(key)
    if (roads === undefined) {
      if (this.#roadChunks.size > 200) this.#roadChunks.clear()
      this.#roadChunks.set(key, (roads = this.roads(cx, cy)))
    }
    return !!roads?.[tileIndex(x, y)]
  }

  /** Pola dwóch krzyżujących się ulic wsi */
  #streets(x: number, y: number): Point[] {
    const out: Point[] = [{x, y}]
    for (const d of SIDES) {
      const length = 3 + (hash(x, y, d) % 3)
      for (let i = 1; i <= length; i++) {
        const p = {x: x + DX[d] * i, y: y + DY[d] * i}
        if (!isBuildable(this.kind(p.x, p.y))) break
        out.push(p)
      }
    }
    return out
  }

  /** Wsie, których środek leży w prostokącie pól */
  villagesIn(x0: number, y0: number, x1: number, y1: number): Village[] {
    const out: Village[] = []
    for (let cx = Math.floor(x0 / VILLAGE_CELL); cx <= Math.floor(x1 / VILLAGE_CELL); cx++) {
      for (let cy = Math.floor(y0 / VILLAGE_CELL); cy <= Math.floor(y1 / VILLAGE_CELL); cy++) {
        const v = this.village(cx, cy)
        if (v && v.x >= x0 && v.x <= x1 && v.y >= y0 && v.y <= y1) out.push(v)
      }
    }
    return out
  }

  /** Najbliższa wieś, szukana kolejnymi pierścieniami komórek */
  nearestVillage(x: number, y: number, rings = 8): Village | null {
    const ox = Math.floor(x / VILLAGE_CELL)
    const oy = Math.floor(y / VILLAGE_CELL)
    let best: Village | null = null
    let bestDistance = Infinity
    for (let r = 0; r <= rings; r++) {
      if (best && bestDistance < (r - 1) * VILLAGE_CELL) break
      for (let cx = ox - r; cx <= ox + r; cx++) {
        for (let cy = oy - r; cy <= oy + r; cy++) {
          if (Math.max(Math.abs(cx - ox), Math.abs(cy - oy)) !== r) continue
          const v = this.village(cx, cy)
          const d = v ? Math.hypot(v.x - x, v.y - y) : Infinity
          if (d < bestDistance) {
            best = v
            bestDistance = d
          }
        }
      }
    }
    return best
  }

  // --- Drogi ---

  #road(ax: number, ay: number, bx: number, by: number): Point[] | null {
    const key = `${ax},${ay},${bx},${by}`
    const known = this.#roads.get(key)
    if (known !== undefined) return known
    const from = this.village(ax, ay)
    const to = this.village(bx, by)
    const diagonal = ax !== bx && ay !== by
    const wanted = chance(hash(ax, ay, this.seed), hash(bx, by, 5), 9) < (diagonal ? 0.22 : 0.8)
    const path = from && to && wanted ? this.#roadPath(from, to) : null
    this.#roads.set(key, path)
    return path
  }

  #roadCost(x: number, y: number): number {
    if (this.#sightWithin(x, y, 1)) return Infinity
    switch (this.kind(x, y)) {
      case Terrain.GRASS:
      case Terrain.FIELD:
        return 1
      case Terrain.BEACH:
        return 1.6
      case Terrain.FOREST:
        return 1.5
      case Terrain.HILL:
        return 3
      // Droga kończy się na brzegu i czeka, aż ktoś postawi most
      case Terrain.RIVER:
        return 9
      default:
        return Infinity
    }
  }

  #roadPath(from: Point, to: Point): Point[] | null {
    const x0 = Math.min(from.x, to.x) - ROAD_PAD
    const y0 = Math.min(from.y, to.y) - ROAD_PAD
    const w = Math.max(from.x, to.x) + ROAD_PAD - x0 + 1
    const h = Math.max(from.y, to.y) + ROAD_PAD - y0 + 1
    const cost = new Float32Array(w * h).fill(-1)
    // Stan to pole i kierunek wjazdu, dzięki temu droga woli jechać prosto
    const best = new Float32Array(w * h * 4).fill(Infinity)
    const back = new Int32Array(w * h * 4).fill(-1)
    const heap = new MinHeap()
    const goalX = to.x - x0
    const goalY = to.y - y0
    const start = (from.y - y0) * w + from.x - x0
    for (let s = 0; s < 4; s++) {
      best[start * 4 + s] = 0
      heap.push(start * 4 + s, 0)
    }
    while (heap.size) {
      const state = heap.pop()
      const tile = state >> 2
      const side = state & 3
      const g = best[state]!
      const tx = tile % w
      const ty = Math.floor(tile / w)
      if (tx === goalX && ty === goalY) {
        if (g > 260) return null
        const out: Point[] = []
        for (let s = state; s >= 0; s = back[s]!) out.push({x: x0 + ((s >> 2) % w), y: y0 + Math.floor((s >> 2) / w)})
        return out.reverse()
      }
      for (let s = 0; s < 4; s++) {
        if (s === (side + 2) % 4) continue
        const nx = tx + DX[(s * 2) as Dir]
        const ny = ty + DY[(s * 2) as Dir]
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
        const n = ny * w + nx
        if (cost[n]! < 0) cost[n] = this.#roadCost(x0 + nx, y0 + ny)
        const next = g + cost[n]! + (s === side ? 0 : 1.4)
        const key = n * 4 + s
        if (next >= best[key]!) continue
        best[key] = next
        back[key] = state
        heap.push(key, next + Math.abs(nx - goalX) + Math.abs(ny - goalY))
      }
    }
    return null
  }

  /** Komórki wsi, z których szosa może dojść do kawałka */
  #cellsBy(cx: number, cy: number): Point[] {
    const reach = VILLAGE_CELL + ROAD_PAD
    const cell = (v: number): number => Math.floor(v / VILLAGE_CELL)
    const out: Point[] = []
    for (let x = cell(cx * CHUNK - reach); x <= cell(cx * CHUNK + CHUNK + reach); x++)
      for (let y = cell(cy * CHUNK - reach); y <= cell(cy * CHUNK + CHUNK + reach); y++) out.push({x, y})
    return out
  }

  /** Wytycza po jednej szosie wszystkie, których potrzebuje `roads`: szukanie trasy trwa, a serwer woli robić przerwy */
  *pave(cx: number, cy: number): Generator<void> {
    for (const {x, y} of this.#cellsBy(cx, cy)) {
      if (!this.village(x, y)) continue
      for (const [dx, dy] of LINKS) {
        this.#road(x, y, x + dx, y + dy)
        yield
      }
    }
  }

  /** Maski dróg w kawałku: ulice wsi i szosy między nimi. Null, gdy nie ma żadnej. */
  roads(cx: number, cy: number): Uint8Array | null {
    const out = new Uint8Array(CHUNK_TILES)
    let any = false
    const inside = (p: Point): boolean => toChunk(p.x) === cx && toChunk(p.y) === cy
    const link = (a: Point, d: Dir): void => {
      const put = (x: number, y: number, dir: Dir): void => {
        if (!inside({x, y})) return
        out[tileIndex(x, y)]! |= bit(dir)
        any = true
      }
      put(a.x, a.y, d)
      put(a.x + DX[d], a.y + DY[d], opposite(d))
    }
    for (const {x, y} of this.#cellsBy(cx, cy)) {
      const v = this.village(x, y)
      if (!v) continue
      for (const [dx, dy] of LINKS) {
        const path = this.#road(x, y, x + dx, y + dy)
        if (!path) continue
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1]!
          const b = path[i]!
          if (!(inside(a) || inside(b)) || isWater(this.kind(a.x, a.y)) || isWater(this.kind(b.x, b.y))) continue
          link(
            a,
            SIDES.find(s => a.x + DX[s] === b.x && a.y + DY[s] === b.y)!
          )
        }
      }
      for (const p of this.#streets(v.x, v.y)) {
        if (p.x === v.x && p.y === v.y) continue
        link(p, p.x === v.x ? (p.y > v.y ? 0 : 4) : p.x > v.x ? 6 : 2)
      }
    }
    return any ? out : null
  }

  /** Numery nawierzchni w kawałku: we wsiach kocie łby, wszędzie indziej droga polna */
  surface(cx: number, cy: number): Uint8Array | null {
    const x0 = cx * CHUNK
    const y0 = cy * CHUNK
    const reach = VILLAGE_REACH + 1
    let out: Uint8Array | null = null
    for (const v of this.villagesIn(x0 - reach, y0 - reach, x0 + CHUNK + reach, y0 + CHUNK + reach)) {
      for (const p of this.#streets(v.x, v.y)) {
        if (toChunk(p.x) !== cx || toChunk(p.y) !== cy) continue
        out ??= new Uint8Array(CHUNK_TILES)
        out[tileIndex(p.x, p.y)] = COBBLES
      }
    }
    return out
  }

  // --- Cuda natury ---

  #sight(cx: number, cy: number): Sight | null {
    const key = tileKey(cx, cy)
    const known = this.#sights.get(key)
    if (known !== undefined) return known
    const made = this.#makeSight(cx, cy)
    this.#sights.set(key, made)
    return made
  }

  #makeSight(cx: number, cy: number): Sight | null {
    const random = sequence(hash(cx, cy, this.seed ^ SIGHT_SALT))
    if (random() > 0.94) return null
    const room = SIGHT_CELL - SIGHT_PAD * 2
    for (let tries = 0; tries < 14; tries++) {
      const x = cx * SIGHT_CELL + SIGHT_PAD + Math.floor(random() * room)
      const y = cy * SIGHT_CELL + SIGHT_PAD + Math.floor(random() * room)
      const roll = random()
      // Tuż przy starcie jest miejsce na pierwsze tory, a nie na wulkan
      if (!inWorld(x, y) || Math.hypot(x, y) < 95) continue
      const list: readonly SightKind[] = this.kind(x, y) === Terrain.SEA ? ['rafa'] : SIGHTS_OF[this.#biomeAt(x, y)]!
      const kind = list[Math.floor(roll * list.length)]!
      const {size, names} = sightType(kind)
      if (!this.#clearFor(x, y, (size >> 1) + 1, kind === 'rafa')) continue
      // Imiona idą po kolei, a nie z losowania, żeby dwa sąsiednie cuda nie nazywały się tak samo
      const n = names.length
      const name = names[(((cx + 4 * cy) % n) + n) % n]!
      return {id: `${kind}:${cx},${cy}`, kind, name, x, y, size}
    }
    return null
  }

  /** Równy, suchy kwadrat albo, dla rafy, samo płytkie morze */
  #clearFor(x: number, y: number, reach: number, sea: boolean): boolean {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const k = this.kind(x + dx, y + dy)
        if (sea ? k !== Terrain.SEA : !isBuildable(k) || k === Terrain.HILL) return false
      }
    }
    return true
  }

  /** Czy cud natury jest bliżej niż `reach` pól od tego pola */
  #sightWithin(x: number, y: number, reach: number): boolean {
    return this.#sightNear(x, y, reach) !== null
  }

  #sightNear(x: number, y: number, reach: number): Sight | null {
    const s = this.#sight(Math.floor(x / SIGHT_CELL), Math.floor(y / SIGHT_CELL))
    return s && Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) <= (s.size >> 1) + reach ? s : null
  }

  /** Cud natury, który zajmuje to pole */
  sightAt(x: number, y: number): Sight | null {
    return this.#sightNear(x, y, 0)
  }

  /** Czy na tym polu stoi coś, przez co nie da się przejść */
  sightWall(x: number, y: number): boolean {
    const s = this.sightAt(x, y)
    return s !== null && !sightType(s.kind).open && Math.hypot(s.x - x, s.y - y) <= s.size / 2
  }

  /** Cuda natury, których środek leży w prostokącie pól */
  sightsIn(x0: number, y0: number, x1: number, y1: number): Sight[] {
    const out: Sight[] = []
    for (let cx = Math.floor(x0 / SIGHT_CELL); cx <= Math.floor(x1 / SIGHT_CELL); cx++) {
      for (let cy = Math.floor(y0 / SIGHT_CELL); cy <= Math.floor(y1 / SIGHT_CELL); cy++) {
        const s = this.#sight(cx, cy)
        if (s && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) out.push(s)
      }
    }
    return out
  }

  // --- Złoża ---

  deposit(cellX: number, cellY: number): Deposit | null {
    const site = tileKey(cellX, cellY)
    const known = this.#deposits.get(site)
    if (known !== undefined) return known
    const random = sequence(hash(cellX, cellY, this.seed ^ 0x2f0b))
    let made: Deposit | null = null
    for (let tries = 0; tries < 6 && !made; tries++) {
      const x = cellX * DEPOSIT_CELL + 2 + Math.floor(random() * (DEPOSIT_CELL - 4))
      const y = cellY * DEPOSIT_CELL + 2 + Math.floor(random() * (DEPOSIT_CELL - 4))
      const resource = this.#resourceAt(x, y, random())
      const reach = VILLAGE_REACH + 4
      if (!resource || this.villagesIn(x - reach, y - reach, x + reach, y + reach).length || this.#sightWithin(x, y, 3)) continue
      made = {x, y, site, resource}
    }
    this.#deposits.set(site, made)
    return made
  }

  #resourceAt(x: number, y: number, roll: number): Resource | null {
    switch (this.kind(x, y)) {
      case Terrain.HILL:
        return roll < 0.55 ? 'wegiel' : 'ruda'
      case Terrain.FOREST:
        return roll < 0.6 ? 'drewno' : null
      case Terrain.FIELD:
        return roll < 0.6 ? 'zboze' : null
      case Terrain.BEACH:
        return this.#sample(x, y).water === Terrain.SEA ? 'bursztyn' : null
      default:
        return null
    }
  }

  depositsIn(x0: number, y0: number, x1: number, y1: number): Deposit[] {
    const out: Deposit[] = []
    for (let cx = Math.floor(x0 / DEPOSIT_CELL); cx <= Math.floor(x1 / DEPOSIT_CELL); cx++) {
      for (let cy = Math.floor(y0 / DEPOSIT_CELL); cy <= Math.floor(y1 / DEPOSIT_CELL); cy++) {
        const d = this.deposit(cx, cy)
        if (d && d.x >= x0 && d.x <= x1 && d.y >= y0 && d.y <= y1) out.push(d)
      }
    }
    return out
  }

  // --- Ropa ---

  /** Pole ropy w tej komórce. Leży pod wodą, więc statki nad nim pływają, a `site` ma ujemny, żeby nie pomylić go ze złożem z lądu. */
  #poleRopy(cellX: number, cellY: number): Deposit | null {
    const klucz = tileKey(cellX, cellY)
    const known = this.#ropa.get(klucz)
    if (known !== undefined) return known
    const random = sequence(hash(cellX, cellY, this.seed ^ ROPA_SALT))
    let made: Deposit | null = null
    for (let tries = 0; tries < 5 && !made; tries++) {
      const x = cellX * ROPA_CELL + 2 + Math.floor(random() * (ROPA_CELL - 4))
      const y = cellY * ROPA_CELL + 2 + Math.floor(random() * (ROPA_CELL - 4))
      if (this.#pelneMorze(x, y) && !this.#sightWithin(x, y, 5)) made = {x, y, site: -1 - klucz, resource: 'ropa'}
    }
    this.#ropa.set(klucz, made)
    return made
  }

  /** Czy dookoła jest tylko morze: gęsto tam, gdzie stanie platforma, a dalej co parę pól, bo mniejszych wysp i tak tu nie ma */
  #pelneMorze(x: number, y: number): boolean {
    const mokro = (dx: number, dy: number): boolean => inWorld(x + dx, y + dy) && isMorze(this.kind(x + dx, y + dy))
    for (let dx = -4; dx <= 5; dx++) for (let dy = -4; dy <= 5; dy++) if (!mokro(dx, dy)) return false
    for (const r of [7, ROPA_OD_BRZEGU])
      for (let i = 0; i < 16; i++) {
        const kat = (i * Math.PI) / 8
        if (!mokro(Math.round(Math.cos(kat) * r), Math.round(Math.sin(kat) * r))) return false
      }
    return true
  }

  /** Pola ropy w prostokącie pól. Osobno od `depositsIn`, bo nikomu nie stoją na drodze. */
  ropaIn(x0: number, y0: number, x1: number, y1: number): Deposit[] {
    const out: Deposit[] = []
    for (let cx = Math.floor(x0 / ROPA_CELL); cx <= Math.floor(x1 / ROPA_CELL); cx++) {
      for (let cy = Math.floor(y0 / ROPA_CELL); cy <= Math.floor(y1 / ROPA_CELL); cy++) {
        const d = this.#poleRopy(cx, cy)
        if (d && d.x >= x0 && d.x <= x1 && d.y >= y0 && d.y <= y1) out.push(d)
      }
    }
    return out
  }

  /** Wszystkie złoża tego towaru w prostokącie, z lądu albo z morza */
  zlozaIn(resource: Resource, x0: number, y0: number, x1: number, y1: number): Deposit[] {
    return resource === 'ropa' ? this.ropaIn(x0, y0, x1, y1) : this.depositsIn(x0, y0, x1, y1).filter(d => d.resource === resource)
  }
}

/** Poziom toru na polu: most i tunel są na równym, a na wzgórzu tor leży na nasypie */
export function trackHeight(kind: Terrain, highestCorner: number): number {
  if (isWater(kind)) return 0.12
  return isRock(kind) ? 0.7 : clamp(highestCorner, 0, 0.7)
}
