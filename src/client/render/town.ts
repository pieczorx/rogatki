import type {Mesh} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {type BuildingType, buildingType, naWodzie} from '../../shared/catalog/buildings.ts'
import {frontOf} from '../../shared/brzeg.ts'
import {CHUNK, type Dir, DX, DY, SIDES, turn as swing, UX, UY} from '../../shared/geo.ts'
import {srodekNaSkosie, stoiNaSkos} from '../../shared/naSkosie.ts'
import {angleOf, cellsOf} from '../../shared/obrys.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable} from '../../shared/worldgen.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch, type NaRaty} from './batch.ts'
import {chwiejna} from './chwiejne.ts'
import type {Built} from './ground.ts'
import {Shape} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {buildingModel, kamienicaRog, partsOf, spotsOf} from './models/index.ts'
import {naPodlozu} from './podloza.ts'
import {podmurowkaNaSkos, podworkoNaSkos} from './models/miasto/naSkosie.ts'
import {type Ruchoma, ruchome} from './ruchome.ts'
import {chimneysOf, OGIEN} from './models/miasto/klocki.ts'

const TOWN_COLORS = ['#d8322a', '#14284b', '#1f8f5f', '#e08a1c', '#7a4fa3', '#1f7fa8', '#b0386f']
export const ownerColor = (owner: number | null): string => (owner === null ? '#8a8a86' : TOWN_COLORS[owner % TOWN_COLORS.length]!)

/** Czy wzdłuż boku `d` budynku biegnie ulica */
function street(x: number, y: number, size: number, d: Dir): boolean {
  for (let i = 0; i < size; i++) {
    const tx = DX[d] ? (DX[d] > 0 ? x + size : x - 1) : x + i
    const ty = DY[d] ? (DY[d] > 0 ? y + size : y - 1) : y + i
    if (world.road(tx, ty)) return true
  }
  return false
}

/** W którą stronę budynek zwraca front: do ulicy, a jak jej nie ma, to na południe */
function facing(x: number, y: number, size: number, seed: number): Dir {
  const found = SIDES.filter(d => street(x, y, size, d))
  return found.length ? found[seed % found.length]! : 4
}

/** Kamienica na rogu dwóch ulic ma dwa fronty: +Z w stronę wyniku i +X w stronę następnej ulicy */
function cornerOf(x: number, y: number): Dir | null {
  return SIDES.find(d => street(x, y, 1, d) && street(x, y, 1, swing(d, -2))) ?? null
}

/** Najniższy i najwyższy punkt gruntu pod ścianami: na stoku budynek stoi na podmurówce równej z najwyższym rogiem */
export function footing(type: BuildingType, x: number, y: number, turn = 0): {low: number; high: number} {
  // Pomost stoi na palach: deski są równo z brzegiem, a nie z dnem
  if (naWodzie(type)) return {low: 0, high: 0}
  const cells = cellsOf(type, turn)
  const walls = cells.filter(c => c.solid)
  let [low, high] = [Infinity, -Infinity]
  if (stoiNaSkos(turn)) {
    // Przód stoi na ściętych polach przed domem, a podwórko sięga tylnego rogu jego pola
    const c = srodekNaSkosie({x, y, turn})
    const [dx, dy] = [UX[frontOf(turn)]!, UY[frontOf(turn)]!]
    for (const [f, b] of [
      [0.47, -0.47],
      [0.47, 0.47],
      [-0.41, -0.69],
      [-0.41, 0.69],
      [-1.09, 0]
    ] as const) {
      const h = world.ground(c.x + dx * f - dy * b, c.y + dy * f + dx * b)
      low = Math.min(low, h)
      high = Math.max(high, h)
    }
    return {low, high}
  }
  // Daszek stacji nie ma ścian, więc patrzy na wszystko, co ma pod sobą
  for (const c of walls.length ? walls : cells) {
    for (const [u, v] of [
      [0.02, 0.02],
      [0.98, 0.02],
      [0.02, 0.98],
      [0.98, 0.98]
    ] as const) {
      const h = world.ground(x + c.x + u, y + c.y + v)
      low = Math.min(low, h)
      high = Math.max(high, h)
    }
  }
  return {low, high}
}

/** Model budynku i jego miejsce w świecie; `low` to najniższy grunt pod ścianami */
export function poseOf(b: BuildingInfo): {shape: Shape; x: number; y: number; z: number; turn: number; low: number} {
  const type = buildingType(b.type)
  const {size} = type
  const seed = hash(b.x, b.y, 13)
  const corner = b.type === 'kamienica' && b.turn === undefined ? cornerOf(b.x, b.y) : null
  const shape = corner === null ? buildingModel(b.type, seed) : kamienicaRog(seed)
  // Do ulicy obracają się tylko chaty z generatora. Reszta stoi dokładnie tak, jak jej pola, bo pod łukiem jedzie pociąg.
  const free = b.turn === undefined && !type.plan
  const d = corner ?? facing(b.x, b.y, size, seed)
  const {low, high} = footing(type, b.x, b.y, b.turn)
  if (stoiNaSkos(b.turn)) {
    const c = srodekNaSkosie({x: b.x, y: b.y, turn: b.turn})
    return {shape, x: c.x, y: high, z: c.y, turn: angleOf(b.turn), low}
  }
  return {shape, x: b.x + size / 2, y: high, z: b.y + size / 2, turn: free ? Math.atan2(DX[d], DY[d]) : angleOf(b.turn ?? 0), low}
}

export interface Komin {
  x: number
  y: number
  h: number
}
/** Skąd z tego budynku leci dym */
export function kominyOf(b: BuildingInfo): Komin[] {
  const {shape, x, y, z, turn} = poseOf(b)
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  return chimneysOf(shape).map(([cx, h, cz]) => ({x: x + cx * cos + cz * sin, y: z - cx * sin + cz * cos, h: y + h}))
}

/** Budynki kawałka razem ze światłem witryn i ruchomymi częściami */
export function* townLayer(c: ClientChunk): NaRaty<Built> {
  const batch = new Batch()
  const base = new Shape()
  const lamps: Lamp[] = []
  const kreca: Ruchoma[] = []
  const osobno: Mesh[] = []
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (const b of world.buildings.values()) {
    // To, co się buduje albo przebudowuje, rośnie na oczach, więc rysuje to `budowy.ts`
    if (b.budowa || b.x < x0 || b.y < y0 || b.x >= x0 + CHUNK || b.y >= y0 + CHUNK) continue
    yield
    const type = buildingType(b.type)
    const {size} = type
    const {shape, x, y, z, turn, low} = poseOf(b)
    const high = y
    if (stoiNaSkos(b.turn)) {
      batch.add(podworkoNaSkos(type, hash(b.x, b.y, 29)), x, y, z, turn)
      if (high - low > 0.03) batch.add(podmurowkaNaSkos(high - low), x, y, z, turn)
    } else if (high - low > 0.03) {
      if (!type.plan) base.box(x, low - 0.08, z, size - 0.01, high - low + 0.082, size - 0.01, '#a39c90')
      else
        for (const q of cellsOf(type, b.turn))
          if (q.solid) base.box(b.x + q.x + 0.5, low - 0.08, b.y + q.y + 0.5, 1, high - low + 0.082, 1, '#a39c90')
    }
    // Po pożarze ściany są czarne, a po reszcie żywiołów tylko przybrudzone
    batch.add(naPodlozu(shape, b.type, x, z), x, y, z, turn, 1, b.szkoda ? (b.szkoda.przez === 'pozar' ? 0.34 : 0.78) : 1)
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    for (const p of spotsOf(shape))
      lamps.push({
        x: x + p.x * cos + p.z * sin,
        z: z - p.x * sin + p.z * cos,
        r: p.r,
        color: p.color,
        power: p.power,
        own: p.color === OGIEN
      })
    for (const p of partsOf(shape)) {
      const r: Ruchoma = {part: p, x: x + p.x * cos + p.z * sin, y: y + p.y, z: z - p.x * sin + p.z * cos, turn: turn + p.turn}
      if (p.chwieje) osobno.push(chwiejna(b.id, r))
      else kreca.push(r)
    }
  }
  batch.add(base, 0, 0, 0)
  return {geometry: yield* batch.naRaty(), lamps, extra: [...(yield* ruchome(kreca)), ...osobno]}
}

/** Granica miejscowości: zielono-białe słupki na zakrętach. Czyja jest ziemia, mówią krawężniki działek. */
export function* borderLayer(c: ClientChunk): NaRaty<Built> {
  const s = new Shape().look({season: 'odsniezany'})
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  for (let x = x0; x < x0 + CHUNK; x += PLOT) {
    yield
    for (let y = y0; y < y0 + CHUNK; y += PLOT) {
      const id = world.townAt(x, y)?.id
      const west = world.townAt(x - PLOT, y)?.id
      const north = world.townAt(x, y - PLOT)?.id
      const across = world.townAt(x - PLOT, y - PLOT)?.id
      // Narożnik czterech działek stoi na granicy tylko tam, gdzie ona skręca
      if ((id === west && north === across) || (id === north && west === across)) continue
      if (world.road(x, y) || world.rail(x, y) || world.tram(x, y) || !isBuildable(world.kind(x, y))) continue
      const h = world.ground(x, y)
      for (let k = 0; k < 4; k++) s.box(x, h + k * 0.09, y, 0.07, 0.09, 0.07, k % 2 ? '#1c7f55' : '#f7f5ee')
      s.box(x, h + 0.36, y, 0.09, 0.025, 0.09, '#1c7f55', {taper: 0.5, bottom: true})
    }
  }
  return {geometry: s.vertices ? s.build() : null}
}
