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
import {BIOME_IDS, type BiomeId, biomeIndex} from './biomy.ts'
import {VILLAGE_HOMES} from './catalog/budynki/chaty.ts'
import {COBBLES} from './drogi.ts'
import {MinHeap} from './heap.ts'
import {villageName} from './names.ts'
import {chance, fbm, hash, type Noise, noise2, sequence} from './random.ts'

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
export const isRock = (t: Terrain): boolean => t >= Terrain.MOUNTAIN
/** Można tu postawić dom */
export const isBuildable = (t: Terrain): boolean => t >= Terrain.BEACH && t <= Terrain.HILL

export type Resource = 'drewno' | 'wegiel' | 'ruda' | 'zboze' | 'bursztyn'

export interface Village extends Point {
  /** Klucz komórki, z której pochodzi wieś. Po nim serwer poznaje, że już ją założył. */
  site: number
  name: string
  /** Pola domów na start i ich rodzaj */
  houses: (Point & {type: string})[]
}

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
const DEPOSIT_CELL = 34
const ROAD_PAD = 14

const SEA_LEVEL = -0.1
const OCEAN_LEVEL = -0.3
const HILL = 0.4
const ROCK = 0.53
const PEAK = 0.9
/** Ile pól od brzegu dno schodzi poniżej tafli */
const SHORE = 0.3
/** Jeden szczyt na tyle pól */
const SUMMIT_CELL = 11

interface Sample {
  /** Ile pól w głąb wody; ujemne na lądzie */
  wet: number
  water: Terrain
  mount: number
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
  readonly #summits = new Map<number, Summit | null>()
  readonly #villages = new Map<number, Village | null>()
  readonly #deposits = new Map<number, Deposit | null>()
  readonly #roads = new Map<string, Point[] | null>()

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
  }

  // --- Teren ---

  #sample(x: number, y: number): Sample {
    const far = Math.hypot(x, y)
    // Na środku świata zawsze jest ląd, bo tam startuje pierwsza osoba. Przy krawędzi zawsze ocean.
    const home = 0.42 * (1 - smooth(120, 620, far))
    const rim = smooth(LIMIT - 500, LIMIT - 60, Math.max(Math.abs(x), Math.abs(y)))
    const cont = this.#cont(x / 620, y / 620) + this.#basin(x / 2300, y / 2300) * 0.45 + 0.1 + home - rim * 2
    const sea = (SEA_LEVEL - cont) * 190

    const wx = x + this.#warpX(x / 90, y / 90) * 26
    const wy = y + this.#warpY(x / 90, y / 90) * 26
    const lake = (this.#lake(wx / 150, wy / 150) - 0.44) * 100
    const river = this.#riverDepth(wx, wy, x, y)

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
    if (wet < 0) {
      const mask = smooth(-0.04, 0.28, this.#range(x / 420, y / 420)) * smooth(0.02, 0.2, cont) * smooth(1, 9, -wet) * smooth(40, 130, far)
      if (mask > 0) mount = mask * (1 - Math.abs(this.#ridge(wx / 170, wy / 170)) * 2.6)
    }
    return {wet, water, mount}
  }

  /** Rzeka płynie tam, gdzie szum przechodzi przez zero. Dzielenie przez nachylenie daje równą szerokość. */
  #riverDepth(wx: number, wy: number, x: number, y: number): number {
    const flow = smooth(-0.12, 0.1, this.#wetness(x / 330, y / 330))
    if (flow <= 0) return -99
    // Węższa niż pole chowałaby się między narożnikami i nie byłoby jej widać
    const width = 0.9 + 0.7 * flow
    const scale = 240
    const n = this.#river(wx / scale, wy / scale)
    if (Math.abs(n) > 0.12) return -Math.abs(n) * 140
    const e = 2
    const gx = (this.#river((wx + e) / scale, wy / scale) - n) / e
    const gy = (this.#river(wx / scale, (wy + e) / scale) - n) / e
    return width - Math.abs(n) / Math.max(0.0022, Math.hypot(gx, gy))
  }

  /** Kraina, w której leży pole */
  biome(_x: number, _y: number): BiomeId {
    return BIOME_IDS[0]!
  }

  kind(x: number, y: number): Terrain {
    if (!inWorld(x, y)) return Terrain.OCEAN
    const s = this.#sample(x + 0.5, y + 0.5)
    if (s.wet > 0) return s.water
    if (s.mount > PEAK) return Terrain.PEAK
    if (s.mount > ROCK) return Terrain.MOUNTAIN
    if (s.mount > HILL) return Terrain.HILL
    if (s.wet > -1.8 && s.water !== Terrain.RIVER) return Terrain.BEACH
    if (this.#forest(x / 52, y / 52) > 0.16) return Terrain.FOREST
    return this.#field(x / 38, y / 38) > 0.24 ? Terrain.FIELD : Terrain.GRASS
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
    return this.#crag(x, y, clamp((m - ROCK) / (1 - ROCK), 0, 1))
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
        biome[y * CHUNK + x] = biomeIndex(this.biome(x0 + x, y0 + y))
      }
    }
    return {kind, height, biome}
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
      if (!inWorld(x, y) || !this.#flatAround(x, y)) continue
      const name = villageName(random)
      return {x, y, site, name, houses: this.#houses(x, y, 6 + Math.floor(random() * 7), random)}
    }
    return null
  }

  #houses(x: number, y: number, count: number, random: () => number): Village['houses'] {
    const streets = new Set(this.#streets(x, y).map(p => tileKey(p.x, p.y)))
    const taken = new Set<number>()
    const houses: Village['houses'] = []
    for (let i = 0; i < 90 && houses.length < count; i++) {
      const hx = x + Math.floor(random() * 11) - 5
      const hy = y + Math.floor(random() * 11) - 5
      const key = tileKey(hx, hy)
      if (streets.has(key) || taken.has(key) || !isBuildable(this.kind(hx, hy))) continue
      if (!SIDES.some(d => streets.has(tileKey(hx + DX[d], hy + DY[d])))) continue
      taken.add(key)
      houses.push({x: hx, y: hy, type: VILLAGE_HOMES[Math.floor(random() * VILLAGE_HOMES.length)]!})
    }
    return houses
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

  /** Maski dróg w kawałku: ulice wsi i szosy między nimi. Null, gdy nie ma żadnej. */
  roads(cx: number, cy: number): Uint8Array | null {
    const out = new Uint8Array(CHUNK_TILES)
    let any = false
    const link = (a: Point, d: Dir): void => {
      const put = (x: number, y: number, dir: Dir): void => {
        if (toChunk(x) !== cx || toChunk(y) !== cy) return
        out[tileIndex(x, y)]! |= bit(dir)
        any = true
      }
      put(a.x, a.y, d)
      put(a.x + DX[d], a.y + DY[d], opposite(d))
    }
    const reach = VILLAGE_CELL + ROAD_PAD
    const cell = (v: number): number => Math.floor(v / VILLAGE_CELL)
    for (let x = cell(cx * CHUNK - reach); x <= cell(cx * CHUNK + CHUNK + reach); x++) {
      for (let y = cell(cy * CHUNK - reach); y <= cell(cy * CHUNK + CHUNK + reach); y++) {
        const v = this.village(x, y)
        if (!v) continue
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [1, 1],
          [-1, 1]
        ] as const) {
          const path = this.#road(x, y, x + dx, y + dy)
          if (!path) continue
          for (let i = 1; i < path.length; i++) {
            const a = path[i - 1]!
            const b = path[i]!
            if (isWater(this.kind(a.x, a.y)) || isWater(this.kind(b.x, b.y))) continue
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
      if (resource && !this.villagesIn(x - reach, y - reach, x + reach, y + reach).length) made = {x, y, site, resource}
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
}

/** Poziom toru na polu: most i tunel są na równym, a na wzgórzu tor leży na nasypie */
export function trackHeight(kind: Terrain, highestCorner: number): number {
  if (isWater(kind)) return 0.12
  return isRock(kind) ? 0.7 : clamp(highestCorner, 0, 0.7)
}
