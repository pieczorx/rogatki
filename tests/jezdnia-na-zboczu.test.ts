import {afterEach, beforeEach, expect, it, vi} from 'vitest'
import {odRazu} from '../src/client/render/batch.ts'
import {streetsLayer} from '../src/client/render/streets.ts'
import {world} from '../src/client/world.ts'
import type {Player} from '../src/server/types.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, DX, DY, tileKey} from '../src/shared/geo.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Szeroka droga na zboczu, które w poprzek niej się załamuje: farba ma zostać na wierzchu, a trawa pod spodem

const O = {x: 120, y: 80}
/** Od górki do płaskiego w cztery pola, a wzdłuż drogi jeszcze fala, jak na prawdziwym brzegu jeziora */
const zbocze = (x: number, y: number): number =>
  Math.max(0, [0.57, 0.54, 0.36, 0.12, 0][Math.max(0, Math.min(4, y - O.y + 1))]! + Math.sin(x / 3) * 0.12)
/** Zagłębienie z drugiej strony: droga leży na dnie rowu */
const row = (x: number, y: number): number => Math.min(0.6, Math.abs(y - O.y - 1.5) * 0.28) + Math.sin(x / 4) * 0.05 + 0.05

let g: TestGame
let p: Player

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  w.townAt = () => null
  for (let x = O.x - 40; x < O.x + 60; x++)
    for (let y = O.y - 40; y < O.y + 60; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'townAt').mockReturnValue(undefined)
  p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e9})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
})

function pokaz(): void {
  g.world.mapa.zapomnij()
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK * 2; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
}

type Trojkat = readonly [number, number, number, number, number, number, number, number, number]
/** Trójkąty licem do góry: osobno biała farba, osobno ciemny asfalt. Latarnie i słupki też bywają białe, ale składają się z okruchów. */
function nawierzchnia(): {farba: Trojkat[]; asfalt: Trojkat[]} {
  const [farba, asfalt]: [Trojkat[], Trojkat[]] = [[], []]
  for (const c of world.chunks.values())
    for (const q of [odRazu(streetsLayer(c)).geometry ?? []].flat()) {
      const [a, kolor, index] = [q.attributes.position!.array, q.attributes.color!, q.index?.array]
      for (let i = 0; i < (index ? index.length : a.length / 3); i += 3) {
        const nr = [0, 1, 2].map(k => (index ? index[i + k]! : i + k))
        const t = nr.flatMap(n => [a[n * 3]!, a[n * 3 + 1]!, a[n * 3 + 2]!]) as unknown as Trojkat
        if ((t[3] - t[0]) * (t[8] - t[2]) - (t[6] - t[0]) * (t[5] - t[2]) > -2e-4) continue
        const jasny = kolor.getX(nr[0]!) + kolor.getY(nr[0]!) + kolor.getZ(nr[0]!)
        if (jasny > 2.4) farba.push(t)
        else if (jasny < 0.7 && Math.abs(kolor.getX(nr[0]!) - kolor.getZ(nr[0]!)) < 0.08) asfalt.push(t)
      }
    }
  return {farba, asfalt}
}

/** Wysokość trójkąta w punkcie albo null, gdy punkt leży obok */
function wysokosc(t: Trojkat, x: number, z: number): number | null {
  const d = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8])
  const u = ((t[5] - t[8]) * (x - t[6]) + (t[6] - t[3]) * (z - t[8])) / d
  const v = ((t[8] - t[2]) * (x - t[6]) + (t[0] - t[6]) * (z - t[8])) / d
  return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? null : u * t[1] + v * t[4] + (1 - u - v) * t[7]
}

const szerokie = PRZEKROJE.filter(k => k.wide > 1).flatMap(k => [
  [k.key, 'prosto na zboczu', k, 2, zbocze] as const,
  [k.key, 'na skos przez zbocze', k, 3, zbocze] as const,
  [k.key, 'prosto w rowie', k, 2, row] as const
])
it.each(szerokie)('%s %s: farba leży nad asfaltem, a trawa pod nim', (_, __, k, d, grunt) => {
  vi.spyOn(world, 'corner').mockImplementation(grunt)
  const nazwa = k.roads.includes('asfalt') ? 'asfalt' : k.roads.at(-1)!
  const kind = ROADS.find(r => r.key === nazwa)!.id
  const path = Array.from({length: 12}, (___, i): [number, number] => [O.x + DX[d] * i, O.y + DY[d] * i - (d === 3 ? 4 : 0)])
  g.put(p, ...path[5]!)
  g.do(p, {t: 'droga', path, kind, przekroj: k.id})
  pokaz()
  const {farba, asfalt} = nawierzchnia()
  expect(farba.length).toBeGreaterThan(20)
  const pola = new Map<number, Trojkat[]>()
  for (const t of asfalt)
    for (let x = Math.floor(Math.min(t[0], t[3], t[6])); x <= Math.max(t[0], t[3], t[6]); x++)
      for (let z = Math.floor(Math.min(t[2], t[5], t[8])); z <= Math.max(t[2], t[5], t[8]); z++)
        pola.set(tileKey(x, z), [...(pola.get(tileKey(x, z)) ?? []), t])
  let [schowane, sprawdzone, podTrawa] = [0, 0, 0]
  for (const t of farba) {
    const [x, y, z] = [(t[0] + t[3] + t[6]) / 3, (t[1] + t[4] + t[7]) / 3, (t[2] + t[5] + t[8]) / 3]
    for (const a of pola.get(tileKey(Math.floor(x), Math.floor(z))) ?? []) {
      const h = wysokosc(a, x, z)
      if (h === null) continue
      sprawdzone++
      if (h > y - 0.0005) schowane++
      if (h < world.ground(x, z)) podTrawa++
    }
  }
  expect(sprawdzone).toBeGreaterThan(20)
  expect({schowane, podTrawa}).toEqual({schowane: 0, podTrawa: 0})
})
