import {BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Object3D} from 'three'
import {BIOME_IDS} from '../../shared/biomy.ts'
import {footAt, rogZajety} from '../../shared/drogi.ts'
import {CHUNK, chunkAt, clamp, dirsOf, DX, DY, smooth} from '../../shared/geo.ts'
import {hash, noise2} from '../../shared/random.ts'
import {type Blend, isRock, isWater, Terrain} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import type {NaRaty} from './batch.ts'
import {obokJezdni} from './jezdnie.ts'
import {dress, rgb} from './kit.ts'
import {blendAt, blended, mixTone, PAINTS, type Tone} from './paleta.ts'
import {parcel} from './parcels.ts'
import {sunkenLight, WATER_LEVEL, waterMesh, type WaterSheet} from './water.ts'

export {WATER_LEVEL}

const tones = (...colors: string[]): readonly Tone[] => colors.map(rgb)
const SCREE = tones('#9f978b', '#b0a694')
const TURF = tones('#7f8f49', '#93954f')
const SNOW = tones('#e9eef6', '#f6f8fb')
const DIRT = tones('#a08358', '#8e7049')
const GRIT = tones('#9b8f80', '#877b6e')
const BANK = tones('#cdb685', '#a99467')
const MUD = tones('#8d7f55')
const LAVA = tones('#ff5a14', '#ffa02a', '#e23a10')
/** Kolory dna i kamieni rzecznych są wszędzie te same */
const {land: BED, rock: PEBBLES} = PAINTS[0]!
const HOT = BIOME_IDS.indexOf('wulkan')
const DUNES = BIOME_IDS.indexOf('pustynia')
const ICE = BIOME_IDS.indexOf('lodowiec')
const DEEP = tones('#5d6d58', '#465a52')

const vary = noise2(4177)
const patch = noise2(911)

const SPAN = CHUNK * 2 + 1
const RING = CHUNK + 4

/** Odległość od osi najbliższego toru albo drogi, najwyżej dwa pola */
function toLine(px: number, pz: number, mask: (x: number, y: number) => number): number {
  const tx = Math.floor(px)
  const ty = Math.floor(pz)
  let best = 2
  for (let y = ty - 1; y <= ty + 1; y++) {
    for (let x = tx - 1; x <= tx + 1; x++) {
      const m = mask(x, y)
      if (!m) continue
      const ox = px - x - 0.5
      const oz = pz - y - 0.5
      for (const d of dirsOf(m)) {
        const ex = DX[d] / 2
        const ez = DY[d] / 2
        const k = clamp((ox * ex + oz * ez) / (ex * ex + ez * ez), 0, 1)
        best = Math.min(best, Math.hypot(ox - ex * k, oz - ez * k))
      }
    }
  }
  return best
}

const rails = (x: number, y: number): number => world.rail(x, y) || world.tram(x, y)
const roads = (x: number, y: number): number => world.road(x, y)
/** Przy chodniku nikt nie rozjeżdża trawnika */
const lanes = (x: number, y: number): number => (footAt(world, x, y) || obokJezdni(x, y) > 0.2 ? 0 : world.road(x, y))
const built = (x: number, y: number): number => (rails(x, y) ? 1 : 0) | (roads(x, y) ? 2 : 0) | (world.occupied(x, y) ? 4 : 0)

/** Rodzaj gruntu na polu: pod miastem, na miedzy, w sadzie i na łące rośnie trawa, choć mapa mówi „pole” */
const surface = (x: number, y: number): Terrain => {
  const kind = world.kind(x, y)
  if (kind !== Terrain.FIELD) return kind
  if (world.townAt(x, y)) return Terrain.GRASS
  const p = parcel(x, y)
  return p.balk || p.crop === 'laka' || p.crop === 'sad' ? Terrain.GRASS : kind
}

/** Rozchwiana siatka kawałka z połówkami pól: miejsce i wysokość wierzchołków oraz pola podzielone na osiem trójkątów */
interface Net {
  px: Float32Array
  pz: Float32Array
  ph: Float32Array
  fine: Uint8Array
}

interface Sheet {
  ground: BufferGeometry
  water: WaterSheet | null
  net: Net
}

/** Trójkąty pola (x, y) liczonego od rogu kawałka. `vertex` zamienia miejsce w siatce połówek na numer wierzchołka. */
function facets(
  {ph, fine}: Net,
  c: ClientChunk,
  x: number,
  y: number,
  vertex: (i: number, j: number) => number,
  use: (a: number, b: number, c: number) => void
): void {
  const isFine = (tx: number, ty: number): boolean => fine[(ty + 2) * RING + tx + 2] === 1
  const [i, j] = [x * 2, y * 2]
  const a = vertex(i, j)
  const b = vertex(i + 2, j)
  const d = vertex(i, j + 2)
  const e = vertex(i + 2, j + 2)
  const self = isFine(x, y)
  const n = self || isFine(x, y - 1)
  const w = self || isFine(x - 1, y)
  const s = self || isFine(x, y + 1)
  const o = self || isFine(x + 1, y)
  if (!n && !w && !s && !o) {
    // Przekątna łączy narożniki bliższe wysokością, więc grzbiety nie robią się ząbkowane; na równym losuje ją ziarno
    const slope = Math.abs(ph[a]! - ph[e]!) - Math.abs(ph[b]! - ph[d]!)
    if (slope < -0.001 || (slope < 0.001 && hash(c.cx * CHUNK + x, c.cy * CHUNK + y, 8) & 1)) {
      use(a, d, e)
      use(a, e, b)
    } else {
      use(a, d, b)
      use(b, d, e)
    }
    return
  }
  const rim = [a]
  if (w) rim.push(vertex(i, j + 1))
  rim.push(d)
  if (s) rim.push(vertex(i + 1, j + 2))
  rim.push(e)
  if (o) rim.push(vertex(i + 2, j + 1))
  rim.push(b)
  if (n) rim.push(vertex(i + 1, j))
  const m = vertex(i + 1, j + 1)
  for (let k = 0; k < rim.length; k++) use(m, rim[k]!, rim[(k + 1) % rim.length]!)
}

/**
 * Siatka kawałka. Bez szachownicy, bo narożniki pól są przesunięte, a kolor idzie z szumu.
 * Pole przy brzegu, torze, domu i na skraju lasu dzieli się na osiem trójkątów, zwykłe ma dwa.
 */
function* sheet(c: ClientChunk): NaRaty<Sheet> {
  const x0 = c.cx * CHUNK
  const z0 = c.cy * CHUNK
  const kinds = new Uint8Array(RING * RING)
  for (let y = -2; y < CHUNK + 2; y++) {
    for (let x = -2; x < CHUNK + 2; x++) {
      const inside = x >= 0 && y >= 0 && x < CHUNK && y < CHUNK
      kinds[(y + 2) * RING + x + 2] = inside ? c.kind[y * CHUNK + x]! : world.kind(x0 + x, z0 + y)
    }
  }
  const kindAt = (x: number, y: number): Terrain => kinds[(y + 2) * RING + x + 2] as Terrain
  const corner = (x: number, y: number): number => c.height[y * (CHUNK + 1) + x]!

  // Które pola są drobne. Na brzegu kawałka decyduje sam teren, bo sąsiad może jeszcze nie znać torów.
  const fine = new Uint8Array(RING * RING)
  for (let y = -1; y <= CHUNK; y++) {
    for (let x = -1; x <= CHUNK; x++) {
      const k = kindAt(x, y)
      let split = k === Terrain.RIVER
      for (let dy = -1; dy <= 1 && !split; dy++) {
        for (let dx = -1; dx <= 1 && !split; dx++) {
          const n = kindAt(x + dx, y + dy)
          split = isWater(n) !== isWater(k) || isRock(n) !== isRock(k) || (n !== k && (dx === 0 || dy === 0) && !isWater(k))
          if (!split && x >= 0 && y >= 0 && x < CHUNK && y < CHUNK) split = built(x0 + x + dx, z0 + y + dy) !== 0
        }
      }
      fine[(y + 2) * RING + x + 2] = split ? 1 : 0
    }
  }

  const px = new Float32Array(SPAN * SPAN)
  const pz = new Float32Array(SPAN * SPAN)
  const ph = new Float32Array(SPAN * SPAN)
  /** Pozorne nierówności: przechylają tylko normalną, więc ludzie stoją równo, a ścianki łapią światło */
  const sway = new Float32Array(SPAN * SPAN)
  const ready = new Uint8Array(SPAN * SPAN)
  const vertex = (i: number, j: number): number => {
    const at = j * SPAN + i
    if (ready[at]) return at
    ready[at] = 1
    const gx = x0 * 2 + i
    const gz = z0 * 2 + j
    const h = hash(gx, gz, 53)
    const mid = (i & 1) + (j & 1)
    const tiles: Terrain[] = []
    for (const tx of i & 1 ? [i >> 1] : [(i >> 1) - 1, i >> 1]) {
      for (const ty of j & 1 ? [j >> 1] : [(j >> 1) - 1, j >> 1]) tiles.push(kindAt(tx, ty))
    }
    const rock = tiles.every(isRock)
    const reach = mid ? 0.13 : rock ? 0.3 : 0.21
    // Na krawędzi kawałka punkt może się przesunąć tylko wzdłuż niej, inaczej między kawałkami byłaby szpara
    const lx = i / 2 + (i % (CHUNK * 2) ? ((h & 1023) / 511.5 - 1) * reach : 0)
    const lz = j / 2 + (j % (CHUNK * 2) ? (((h >>> 10) & 1023) / 511.5 - 1) * reach : 0)
    px[at] = lx
    pz[at] = lz
    if (rock) ph[at] = mid ? world.gen.height(x0 + i / 2, z0 + j / 2) : corner(i >> 1, j >> 1)
    else if (tiles.some(isWater)) ph[at] = world.gen.height(x0 + lx, z0 + lz)
    else {
      const tx = Math.min(CHUNK - 1, Math.floor(lx))
      const ty = Math.min(CHUNK - 1, Math.floor(lz))
      if (isRock(kindAt(tx, ty))) ph[at] = mid ? 0.7 : corner(i >> 1, j >> 1)
      else {
        const u = lx - tx
        const v = lz - ty
        const top = corner(tx, ty) * (1 - u) + corner(tx + 1, ty) * u
        const low = corner(tx, ty + 1) * (1 - u) + corner(tx + 1, ty + 1) * u
        ph[at] = Math.max(0, top * (1 - v) + low * v)
      }
    }
    const wx = x0 + lx
    const wz = z0 + lz
    sway[at] = rock ? 0 : vary(wx / 2.7, wz / 2.7) * 0.13 + vary(wx / 0.9 + 40, wz / 0.9) * 0.035
    // Wydmy: długie grzbiety w poprzek wiatru
    if (!rock && blendAt(Math.floor(wx), Math.floor(wz)).a === DUNES)
      sway[at]! += Math.sin(wx * 0.62 + wz * 0.34 + vary(wx / 9, wz / 9) * 5) * 0.24
    return at
  }

  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  const fx: number[] = []
  const water: WaterSheet = {position: [], depth: [], kind: []}

  const triangle = (a: number, b: number, d: number, tile: Terrain, near: number): void => {
    const [ax, ay, az] = [px[a]!, ph[a]!, pz[a]!]
    const [bx, by, bz] = [px[b]!, ph[b]!, pz[b]!]
    const [dx, dy, dz] = [px[d]!, ph[d]!, pz[d]!]
    const cross = (h1: number, h2: number, h3: number): Tone => {
      const nx = (h2 - h1) * (dz - az) - (bz - az) * (h3 - h1)
      const ny = (bz - az) * (dx - ax) - (bx - ax) * (dz - az)
      const nz = (bx - ax) * (h3 - h1) - (h2 - h1) * (dx - ax)
      const l = Math.hypot(nx, ny, nz) || 1
      return [nx / l, ny / l, nz / l]
    }
    const real = cross(ay, by, dy)
    // Przy torze, na ulicy i pod domem ma być naprawdę równo, więc i światło kładzie się równo
    const calm = near ? 0.35 : 1
    const n = cross(ay + sway[a]! * calm, by + sway[b]! * calm, dy + sway[d]! * calm)
    const cx = x0 + (ax + bx + dx) / 3
    const cz = z0 + (az + bz + dz) / 3
    const high = (ay + by + dy) / 3
    const [tone, code, neon = 0] = paint(cx, cz, high, real[1], tile, near)
    position.push(ax, ay, az, bx, by, bz, dx, dy, dz)
    for (let i = 0; i < 3; i++) {
      normal.push(n[0], n[1], n[2])
      color.push(tone[0], tone[1], tone[2])
      fx.push(neon, 0, 0, code)
    }
    if (ay < WATER_LEVEL || by < WATER_LEVEL || dy < WATER_LEVEL) {
      water.position.push(ax, 0, az, bx, 0, bz, dx, 0, dz)
      water.depth.push(WATER_LEVEL - ay, WATER_LEVEL - by, WATER_LEVEL - dy)
      water.kind.push(tile)
    }
  }

  const net: Net = {px, pz, ph, fine}
  for (let y = 0; y < CHUNK; y++) {
    yield
    for (let x = 0; x < CHUNK; x++) {
      const tile = kindAt(x, y)
      const near = built(x0 + x, z0 + y) || (rogZajety(world, x0 + x, z0 + y) ? 2 : 0)
      facets(net, c, x, y, vertex, (a, b, d) => triangle(a, b, d, tile, near))
    }
  }

  yield
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  const bend = new Int8Array(normal.length)
  for (let i = 0; i < bend.length; i++) bend[i] = Math.round(normal[i]! * 127)
  g.setAttribute('normal', new BufferAttribute(bend, 3, true))
  yield
  const tint = new Uint8Array(color.length)
  for (let i = 0; i < tint.length; i++) tint[i] = clamp(Math.round(color[i]! * 255), 0, 255)
  g.setAttribute('color', new BufferAttribute(tint, 3, true))
  yield
  g.setAttribute('fx', new BufferAttribute(new Uint8Array(fx), 4, true))
  g.computeBoundingSphere()
  return {ground: g, water: water.depth.length ? water : null, net}
}

const PLAIN = 0
const GRASSY = 2 * 32
const BARE = 6 * 32
const NEON = 230

/** Kolor, cecha i, dla lawy, własny blask */
type Painted = readonly [Tone, number, number?]

/** Kolor ścianki i jej cecha: łąka zmienia się z porą roku, dno nigdy nie ma śniegu */
function paint(x: number, z: number, high: number, flat: number, tile: Terrain, near: number): Painted {
  const h = hash(Math.round(x * 16), Math.round(z * 16), 12)
  const grain = 0.965 + ((h & 255) / 255) * 0.07
  const lit = (t: Tone, k = 1): Tone => [t[0] * grain * k, t[1] * grain * k, t[2] * grain * k]
  const broad = vary(x / 11, z / 11)
  const small = vary(x / 3.1 + 9, z / 3.1)
  const mix = blendAt(Math.floor(x), Math.floor(z))
  // Cecha nie da się pomieszać jak barwa, więc na granicy śnieg leży w łatach
  const {seasonal} = PAINTS[small * 0.5 + 0.5 < mix.t ? mix.b : mix.a]!

  if (isRock(tile) || high > 0.95) return stone(x, z, high, flat, lit, broad, small, h, mix, seasonal)

  if (high < WATER_LEVEL + 0.13) {
    const depth = WATER_LEVEL - high
    const kind = isWater(tile) ? tile : Terrain.LAKE
    const [light, dark, spots] = BED[kind]
    if (depth < 0.02) {
      const rim = mix.a || mix.b ? blended(mix, p => p.shore[1]) : BANK[1]!
      return [lit(mixTone(mix.a ? rim : BANK[0]!, rim, clamp(0.5 + small, 0, 1))), seasonal ? PLAIN : BARE]
    }
    let t = mixTone(light, dark, clamp(depth / 0.9 + small * 0.4, 0, 1))
    if (patch(x / 1.7, z / 1.7) > 0.25) t = mixTone(t, spots, 0.7)
    // Kamyki na dnie rzeki: co któraś ścianka jest po prostu otoczakiem
    if (kind === Terrain.RIVER && h % 7 === 0) t = mixTone(t, PEBBLES[h % 5]!, 0.75)
    if (depth > 0.8) t = mixTone(t, DEEP[h & 1]!, smooth(0.8, 2.1, depth))
    return [lit(t), BARE]
  }

  // Granice lasu, pola i łąki strzępi szum, inaczej szłyby po kratce
  const wander = tile === Terrain.FIELD ? 0.22 : tile === Terrain.BEACH ? 0.34 : 0.46
  const kx = x + vary(x / 1.3, z / 1.3 + 50) * wander * 2
  const kz = z + vary(x / 1.3 + 70, z / 1.3) * wander * 2
  let kind = surface(Math.floor(kx), Math.floor(kz))
  if (isWater(kind) || isRock(kind)) kind = surface(Math.floor(x), Math.floor(z))
  if (isWater(kind) || isRock(kind)) kind = Terrain.GRASS

  const tone = (k: 0 | 1 | 2): Tone => blended(mix, p => p.land[kind][k])
  let t = mixTone(tone(0), tone(1), clamp(0.5 + broad * 0.95, 0, 1))
  t = mixTone(t, tone(2), smooth(0.05, 0.6, small) * 0.6)
  const worndown = seasonal ? PLAIN : BARE
  let code = !seasonal ? BARE : kind === Terrain.GRASS || kind === Terrain.HILL || kind === Terrain.FOREST ? GRASSY : PLAIN
  const dirt = blended(mix, p => p.dirt)

  if (kind === Terrain.GRASS || kind === Terrain.HILL) {
    // Kępy suchej trawy i ścieżki, którymi chodzą krowy
    const path = Math.abs(vary(x / 15 + 31, z / 15 - 17))
    if (path < 0.012 && broad > -0.1) {
      t = mixTone(t, mix.a ? dirt : DIRT[h & 1]!, 0.75)
      code = worndown
    } else if (!mix.a && patch(x / 6, z / 6) > 0.38) t = mixTone(t, TURF[1]!, 0.55)
    // Pod stopami zdarzają się szczeliny, w których jeszcze się żarzy
    if (mix.a === HOT && mix.t < 0.3 && !near && Math.abs(patch(x / 5.2, z / 5.2)) < 0.026 && broad > 0.12)
      return [lit(LAVA[h % 3]!), BARE, NEON]
  }
  if (kind === Terrain.FOREST) t = mixTone(t, dirt, smooth(0.1, 0.55, patch(x / 1.9, z / 1.9)) * 0.55)
  if (high < -0.004) {
    const rim = h % 5 ? (mix.a ? blended(mix, p => p.shore[1]) : BANK[1]!) : mix.a ? blended(mix, p => p.shore[0]) : MUD[0]!
    return [lit(mixTone(t, rim, smooth(0, 0.14, -high) * 0.9 + 0.1)), worndown]
  }

  const shore = nearWater(x, z)
  if (shore > 0 && kind !== Terrain.BEACH) {
    const edge = smooth(0.25, 0.8, shore + small * 0.5)
    if (edge > 0.3) {
      t = mixTone(
        t,
        blended(mix, p => p.shore[h % 4 ? 0 : 1]),
        edge * 0.8
      )
      if (edge > 0.7) code = worndown
    }
  }

  // Ziemia wydeptana przy torach, drogach i domach
  const rail = toLine(x, z, rails)
  if (rail < 1.1) {
    const worn = 1 - smooth(0.36, 0.78, rail + small * 0.3)
    if (worn > 0.12) {
      t = mixTone(t, rail < 0.5 ? GRIT[h & 1]! : DIRT[0]!, Math.min(1, worn * 1.15))
      if (worn > 0.5) code = worndown
    }
  }
  const road = toLine(x, z, lanes)
  if (road < 1) {
    const worn = 1 - smooth(0.4, 0.74, road + small * 0.3)
    if (worn > 0.15) {
      t = mixTone(t, DIRT[0]!, worn * 0.8)
      if (worn > 0.6) code = worndown
    }
  }
  if (near & 4) {
    const worn = smooth(-0.15, 0.5, small + patch(x / 1.1, z / 1.1) * 0.7)
    t = mixTone(t, DIRT[0]!, worn * 0.65)
  }
  return [lit(t), code]
}

/** Skała: warstwy, piargi pod ścianą, murawa na niskich półkach i śnieg na wierzchołkach */
function stone(
  x: number,
  z: number,
  high: number,
  flat: number,
  lit: (t: Tone, k?: number) => Tone,
  broad: number,
  small: number,
  h: number,
  mix: Blend,
  seasonal: boolean
): Painted {
  const {rock, layer: thick, capped} = PAINTS[small * 0.5 + 0.5 < mix.t ? mix.b : mix.a]!
  const plain = seasonal ? PLAIN : BARE
  if (mix.a === HOT && world.gen.lava(x, z)) return [lit(LAVA[h % 3]!), BARE, NEON]
  // Równe warstwy kanionu mniej faluje szum niż zwykłą skałę
  const tilt = high + broad * (thick < 0.5 ? 0.35 : 1.1) + small * 0.25
  const line = mix.a === ICE ? 2.4 : 5.7
  const snow = smooth(line, line + 1.5, high + small * 0.9 + broad * 0.7) * smooth(0.36, 0.56, flat)
  if (capped && snow > 0.5) return [lit(SNOW[h & 1]!), plain]
  const layer = Math.floor(tilt / thick)
  let t = rock[((layer % rock.length) + rock.length) % rock.length]!
  t = mixTone(t, rock[(h >>> 4) % rock.length]!, 0.14)
  if (flat > 0.7) {
    // Na płaskim leżą piargi, a nisko trzyma się murawa
    const green = smooth(4.9, 2.4, high + small * 1.4) * smooth(0.7, 0.86, flat)
    const turf = mix.a ? blended(mix, p => p.land[Terrain.HILL][h & 1 ? 0 : 1]) : TURF[h & 1]!
    if (green > 0.42) return [lit(mixTone(turf, mix.a ? rock[1]! : SCREE[0]!, 0.1 + (1 - green) * 0.5)), seasonal ? GRASSY : BARE]
    t = mixTone(t, mix.a ? rock[(h & 1) + 2]! : SCREE[h & 1]!, 0.45)
  }
  return [lit(t, flat < 0.45 ? 0.93 : 1), plain]
}
/** 0-1: jak blisko jest woda, liczone po polach dookoła */
function nearWater(x: number, z: number): number {
  const tx = Math.floor(x)
  const tz = Math.floor(z)
  let best = 1
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!isWater(world.kind(tx + dx, tz + dz))) continue
      const ox = Math.max(tx + dx - x, 0, x - tx - dx - 1)
      const oz = Math.max(tz + dz - z, 0, z - tz - dz - 1)
      best = Math.min(best, Math.hypot(ox, oz))
    }
  }
  return 1 - best
}

export const GROUND_MATERIAL = sunkenLight(dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.96})))

interface Laid {
  mesh: Mesh
  chunk: ClientChunk
  look: number
  /** Tylko tam, gdzie jest skała albo brzeg: po skale chodzi się dokładnie tak, jak jest narysowana, a kamera nie wejdzie w skarpę */
  net: Net | null
}
const laid = new Map<number, Laid>()
const keep = (c: ClientChunk, net: Net): Net | null => (c.kind.some(k => isRock(k as Terrain) || isWater(k as Terrain)) ? net : null)
const rowed = (i: number, j: number): number => j * SPAN + i

/** Wysokość narysowanego gruntu. Wierzchołki są rozchwiane, więc punkt leży czasem na trójkącie sąsiedniego pola. */
world.relief = (x, y) => {
  const known = laid.get(chunkAt(x, y))
  if (!known?.net) return null
  const {net, chunk: c} = known
  const {px, pz, ph} = net
  const [u, v] = [x - c.cx * CHUNK, y - c.cy * CHUNK]
  const [tx, ty] = [Math.floor(u), Math.floor(v)]
  let high: number | null = null
  const hit = (a: number, b: number, d: number): void => {
    if (high !== null) return
    const [ax, az] = [px[a]!, pz[a]!]
    const [bx, bz] = [px[b]! - ax, pz[b]! - az]
    const [dx, dz] = [px[d]! - ax, pz[d]! - az]
    const all = bx * dz - bz * dx
    const p = ((u - ax) * dz - (v - az) * dx) / all
    const q = (bx * (v - az) - bz * (u - ax)) / all
    if (p >= -1e-4 && q >= -1e-4 && p + q <= 1.0001) high = ph[a]! + (ph[b]! - ph[a]!) * p + (ph[d]! - ph[a]!) * q
  }
  facets(net, c, tx, ty, rowed, hit)
  for (let k = 0; k < 9 && high === null; k++) {
    const [ox, oy] = [tx + (k % 3) - 1, ty + Math.floor(k / 3) - 1]
    if (k !== 4 && ox >= 0 && oy >= 0 && ox < CHUNK && oy < CHUNK) facets(net, c, ox, oy, rowed, hit)
  }
  return high
}

/** Skrót wszystkiego, co gracze postawili na kawałku i co zmienia grunt */
function lookOf(c: ClientChunk): number {
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  let look = 7
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const x = x0 + (i % CHUNK)
    const y = y0 + (i >> 5)
    const code = c.rail[i]! | c.tram[i]! | (c.road[i]! << 8) | (world.occupied(x, y) ? 1 << 16 : 0)
    if (code) look = Math.imul(look ^ (code + i), 0x9e3779b1) ^ (look >>> 13)
  }
  for (let x = 2; x < CHUNK; x += 4) for (let y = 2; y < CHUNK; y += 4) look = (look * 3 + (world.townAt(x0 + x, y0 + y) ? 1 : 0)) | 0
  return look
}

/** Wydeptuje ziemię przy nowych torach i domach. Woła to warstwa przyrody, bo ona i tak liczy się po każdej budowie. */
export function* refreshGround(c: ClientChunk): NaRaty<void> {
  const known = laid.get(c.key)
  if (!known || known.chunk !== c) return
  const look = lookOf(c)
  if (look === known.look) return
  const {ground, net} = yield* sheet(c)
  known.look = look
  known.mesh.geometry.dispose()
  known.mesh.geometry = ground
  known.net = keep(c, net)
}

export function* terrainMeshes(c: ClientChunk): NaRaty<Object3D[]> {
  // Skrót sprzed budowy: gdy ktoś w trakcie położy tor, warstwa przyrody zobaczy różnicę i wydepcze ziemię od nowa
  const look = lookOf(c)
  const {ground, water, net} = yield* sheet(c)
  yield
  const lake = water && waterMesh(c, water)
  yield
  const mesh = new Mesh(ground, GROUND_MATERIAL)
  mesh.receiveShadow = true
  mesh.castShadow = c.height.some(h => h > 0.4)
  for (const key of laid.keys()) if (!world.chunks.has(key)) laid.delete(key)
  laid.set(c.key, {mesh, chunk: c, look, net: keep(c, net)})
  const out: Object3D[] = [mesh]
  if (lake) out.push(lake)
  for (const m of out) {
    m.position.x = c.cx * CHUNK
    m.position.z = c.cy * CHUNK
  }
  return out
}
