import {Group, Mesh} from 'three'
import {type NaRaty, settle} from '../../../client/render/batch.ts'
import type {Built} from '../../../client/render/ground.ts'
import {WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {streetsLayer} from '../../../client/render/streets.ts'
import {tracksLayer} from '../../../client/render/tracks.ts'
import {type ClientChunk, world} from '../../../client/world.ts'
import {CHUNK, chunkAt, chunkKey, type Dir, DX, DY, tileIndex} from '../../../shared/geo.ts'
import type {TownInfo} from '../../../shared/protocol.ts'
import {planujDroge, planujWezel, type Zmiana} from '../../../shared/ukladanie.ts'
import {Terrain} from '../../../shared/worldgen.ts'
import {plotAt} from '../../../shared/ziemia.ts'

/**
 * Prawdziwe drogi z gry: planuje je `ukladanie.ts`, a rysują te same warstwy, co na mapie gracza.
 * Każdy kawałek dostaje własny, pusty i płaski kąt mapy, który znika zaraz po narysowaniu.
 */
const ASFALT = 4
const MIASTECZKO = 1
const WZDLUZ_X = 0b01000100
const WZDLUZ_Y = 0b00010001

type Pole = readonly [x: number, y: number]
type Warstwa = (c: ClientChunk) => NaRaty<Built>

let nr = 0
/** Pusta łąka `n` na `n` kawałków; pole (0, 0) to jej środek */
class Laka {
  readonly n: number
  readonly x: number
  readonly y: number
  readonly #kawalki: ClientChunk[] = []
  readonly #wezly: number[] = []

  constructor(n: number) {
    this.n = n
    const [c0, d0] = [40 + (nr++ % 20) * 8, 40]
    this.x = (c0 + n / 2) * CHUNK
    this.y = (d0 + n / 2) * CHUNK
    // Świat gry losuje pagórki i zabytki, a tu ma być równo i pusto
    world.gen.height = () => 0
    world.gen.sightAt = () => null
    const pusto = (): Uint8Array => new Uint8Array(CHUNK * CHUNK)
    for (let i = 0; i < n * n; i++) {
      const [cx, cy] = [c0 + (i % n), d0 + Math.floor(i / n)]
      const c: ClientChunk = {
        key: chunkKey(cx, cy),
        cx,
        cy,
        kind: pusto().fill(Terrain.GRASS),
        height: new Float32Array((CHUNK + 1) ** 2),
        biome: pusto(),
        rail: pusto(),
        tram: pusto(),
        road: pusto(),
        wire: pusto(),
        surface: pusto(),
        pasy: new Uint16Array(CHUNK * CHUNK),
        deposits: [],
        ropa: []
      }
      world.chunks.set(c.key, c)
      this.#kawalki.push(c)
      for (let y = 0; y < CHUNK; y++) for (let x = 0; x < CHUNK; x++) world.plots.set(plotAt(cx * CHUNK + x, cy * CHUNK + y), MIASTECZKO)
    }
    // Chodniki, zebry i latarnie dostaje tylko miejscowość, w której ma kto po nich chodzić
    world.towns.set(MIASTECZKO, {id: MIASTECZKO, population: 3000} as TownInfo)
  }

  #wpisz(zmiany: readonly Zmiana[]): void {
    for (const z of zmiany) {
      const c = world.chunks.get(chunkAt(z.x, z.y))
      if (!c) continue
      const at = tileIndex(z.x, z.y)
      c.road[at] = z.road
      c.pasy[at] = z.pasy
      c.surface[at] = z.surface
    }
    world.mapa.zapomnij()
    world.spis.zapomnij(this.x - this.n * CHUNK, this.y - this.n * CHUNK, this.x + this.n * CHUNK, this.y + this.n * CHUNK)
  }

  droga(od: Pole, d: Dir, ile: number): void {
    const path = Array.from({length: ile}, (_, i) => ({x: this.x + od[0] + DX[d] * i, y: this.y + od[1] + DY[d] * i}))
    const plan = planujDroge(world, path, ASFALT, 0, 1)
    if (plan.error) throw new Error(`Droga: ${JSON.stringify(plan.error)}`)
    this.#wpisz(plan.zmiany)
  }

  /** Pole ulicy bez porządków u sąsiadów: ten obok myśli, że droga biegnie dalej, więc urywa się równo na krawędzi */
  ulica(x: number, y: number, road: number): void {
    this.#wpisz([{x: this.x + x, y: this.y + y, road, pasy: 0, surface: road && ASFALT}])
  }

  tramwaj(od: Pole, ile: number): void {
    for (let i = 0; i < ile; i++) {
      const [x, y] = [this.x + od[0] + i, this.y + od[1]]
      world.chunks.get(chunkAt(x, y))!.tram[tileIndex(x, y)] = WZDLUZ_X
    }
    this.#wpisz([])
  }

  wezel(type: string, x: number, y: number): void {
    const w = {id: nr, type, x: this.x + x, y: this.y + y, turn: 0, n: 0, przekroj: 0, kind: ASFALT, owner: 1}
    const plan = planujWezel(world, w, 1)
    if (plan.error) throw new Error(`Węzeł: ${JSON.stringify(plan.error)}`)
    world.spis.add(w)
    this.#wezly.push(w.id)
    this.#wpisz(plan.zmiany)
  }

  /** Punkt (sx, sy) mapy trafia w początek grupy */
  *narysuj(warstwy: readonly Warstwa[], sx: number, sy: number): Generator<void, {grupa: Group; lampy: Lamp[]}> {
    const grupa = new Group()
    const lampy: Lamp[] = []
    const [ox, oy] = [this.x + sx, this.y + sy]
    for (const c of this.#kawalki)
      for (const warstwa of warstwy) {
        const {geometry, lamps} = yield* warstwa(c)
        for (const g of Array.isArray(geometry) ? geometry : geometry ? [geometry] : []) {
          const m = settle(new Mesh(g, WORLD))
          m.castShadow = m.receiveShadow = true
          m.position.set(-ox, 0, -oy)
          m.updateMatrix()
          grupa.add(m)
        }
        for (const l of lamps ?? []) lampy.push({...l, x: l.x - ox, z: l.z - oy})
        yield
      }
    return {grupa, lampy}
  }

  sprzatnij(): void {
    for (const c of this.#kawalki) world.chunks.delete(c.key)
    for (const id of this.#wezly) world.spis.remove(id)
    this.#wpisz([])
  }
}

/**
 * Rondo z tramwajem i po jednym polu każdej ulicy, która do niego dochodzi; początek układu to środek wyspy.
 * `tory` to szyny, słupy i drut na całej ulicy, po `dokad` pól w obie strony, ze skrzyżowaniem co `kwartal`.
 */
export function* rondo(dokad: number, kwartal: number): Generator<void, {grupa: Group; lampy: Lamp[]; tory: Group}> {
  const m = new Laka(2)
  const strony = [0, 2, 4, 6] as const
  for (const d of strony) m.droga([0, 0], d, 4)
  m.tramwaj([-dokad, 0], dokad * 2 + 1)
  m.wezel('rondo', -1, -1)
  for (const d of strony) m.ulica(DX[d] * 3, DY[d] * 3, 0)
  const ulice = yield* m.narysuj([streetsLayer], 0.5, 0.5)
  for (let i = 3; i <= dokad; i++) for (const k of [-i, i]) m.ulica(k, 0, i % kwartal ? WZDLUZ_X : WZDLUZ_X | WZDLUZ_Y)
  const {grupa: tory} = yield* m.narysuj([tracksLayer], 0.5, 0.5)
  m.sprzatnij()
  return {...ulice, tory}
}
