import {type BufferGeometry, type InstancedMesh, Mesh, type Object3D, type PerspectiveCamera, type Scene} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {UPRZEDZA} from '../../shared/bariery.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {CHUNK, chunkAt, chunkKey, chunkOf, DX, DY, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import type {BridgeInfo} from '../../shared/protocol.ts'
import {dojazdDo, obrys, polaToru} from '../../shared/przystanki.ts'
import {plotCorner} from '../../shared/ziemia.ts'
import {type ClientChunk, tilesOfBridge, world} from '../world.ts'
import {type NaRaty, settle} from './batch.ts'
import {SIEC, WORLD} from './kit.ts'
import {type Lamp, lamps} from './lamps.ts'
import {bridgesLayer} from './mosty.ts'
import {natureLayer} from './nature.ts'
import {Plat, przytnij} from './plat.ts'
import {siecLayer} from './siec.ts'
import {streetsLayer} from './streets.ts'
import {tasmyLayer} from './tasmy.ts'
import {terrainMeshes} from './terrain.ts'
import {borderLayer, townLayer} from './town.ts'
import {stoi, streetsKey, tracksKey, tracksLayer} from './tracks.ts'
import {landLayer} from './ziemia.ts'

/**
 * Co warstwa kawałka dokłada do sceny. Buduje się na raty, a to, co zmienia poza sobą, robi dopiero po ostatnim `yield`,
 * bo kawałek może w trakcie zniknąć.
 */
export interface Built {
  /** Siatki z materiałem `WORLD` albo `SIEC`, we współrzędnych świata */
  geometry: BufferGeometry | readonly BufferGeometry[] | null
  /** Latarnie, okna wystaw, reflektory: światło na ziemi */
  lamps?: Lamp[]
  /**
   * Rzeczy z własnym materiałem albo ruchem (woda w basenie, trawa). Geometria zostanie zwolniona razem z kawałkiem,
   * chyba że jest wspólna dla wielu kawałków: wtedy ustaw `userData.shared = true`.
   */
  extra?: Object3D[]
}

const LAYERS = {
  tracks: tracksLayer,
  bridges: bridgesLayer,
  streets: streetsLayer,
  nature: natureLayer,
  town: townLayer,
  border: borderLayer,
  land: landLayer,
  siec: siecLayer,
  tasmy: tasmyLayer
} as const
type Layer = keyof typeof LAYERS
const LAYER_NAMES = Object.keys(LAYERS) as Layer[]

interface Tile {
  chunk: ClientChunk
  plat: Plat
  terrain: Object3D[]
  layers: Partial<Record<Layer, Object3D[]>>
}

/** Na to, co leży tak blisko, gracz patrzy, więc staje parę razy szybciej, nawet kosztem płynności. Tak samo cała okolica zaraz po wejściu do gry. */
const BLISKO = 40
const PILNE = 3
/** Na wolnym komputerze klatka jest długa, więc budowa dostaje jej część. Stała liczba milisekund to by tam było prawie nic i miasto nigdy by nie stanęło. */
const CZESC = 0.25
/** Karta wraca z tła po minucie, a to nie znaczy, że wolno budować minutę */
const NAJDLUZSZA = 300

/** Zwalnia pamięć karty graficznej razem z rzeczami w środku */
function discard(things: readonly Object3D[]): void {
  for (const thing of things) {
    thing.removeFromParent()
    thing.traverse(o => {
      if (!o.userData.shared) (o as Mesh).geometry?.dispose()
      ;(o as InstancedMesh).dispose?.()
    })
  }
}

/** Kawałki mapy na scenie. Budowanie siatek rozkłada na klatki, żeby wejście w nowy teren nie szarpało obrazem. */
export class Ground {
  readonly #scene: Scene
  readonly #tiles = new Map<number, Tile>()
  /** Co jest do zrobienia: warstwa danego kawałka albo cały kawałek */
  readonly #todo = new Map<string, {key: number; layer: Layer | 'all'}>()
  /** Zaczęta budowa: warstwa miasta to kilkadziesiąt milisekund, czyli parę klatek */
  #praca: {key: number; pilna: boolean; kroki: NaRaty<void>} | null = null

  /** Czy okolica stanęła już choć raz */
  #stoi = false

  constructor(scene: Scene) {
    this.#scene = scene
    world.on('chunk', c => {
      this.#porzuc(c.key)
      this.#ask(c.key, 'all')
      // Sąsiedzi mogli narysować tor i granicę do krawędzi, zanim znali ten kawałek
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ] as const) {
        const near = chunkKey(c.cx + dx, c.cy + dy)
        if (this.#tiles.has(near))
          for (const layer of ['tracks', 'streets', 'border', 'bridges', 'siec', 'tasmy'] as const) this.#ask(near, layer)
      }
    })
    world.on('chunk-gone', key => {
      this.#porzuc(key)
      this.#drop(key)
      // Cały most rysuje pierwszy wczytany kawałek, więc gdy ten odchodzi, długa przeprawa przechodzi na następny
      for (const b of world.bridges.values()) {
        const under = new Set(tilesOfBridge(b).map(q => chunkAt(q.x, q.y)))
        if (under.has(key)) for (const near of under) this.#ask(near, 'bridges')
      }
    })
    world.on('tiles', tiles => {
      for (const {x, y} of tiles) {
        this.#regrow(x, y)
        this.#ask(chunkAt(x, y), 'town')
        // Goły most ma własne deski, a pod torem i jezdnią już nie
        const bridge = world.bridgeInfo(x, y)
        if (bridge) for (const q of tilesOfBridge(bridge)) this.#ask(chunkAt(q.x, q.y), 'bridges')
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ] as const) {
          this.#ask(chunkAt(x + dx, y + dy), 'tracks')
          this.#ask(chunkAt(x + dx, y + dy), 'streets')
          this.#ask(chunkAt(x + dx, y + dy), 'siec')
          // Obok nowej ulicy taśma dostaje kaptur, a obok chodnika schodzi pod kratę
          if (world.tasma(x + dx, y + dy)) this.#ask(chunkAt(x + dx, y + dy), 'tasmy')
          // Szeroka droga schodzi się do węższej przez kilka pól, więc jej koniec widać czasem dopiero w sąsiednim kawałku
          for (let i = 2; i <= UPRZEDZA; i++) {
            const [nx, ny] = [x + dx * i, y + dy * i]
            if (!world.pasy(nx, ny)) break
            this.#ask(chunkAt(nx, ny), 'streets')
          }
        }
      }
    })
    // Zdjętej taśmy na mapie już nie ma, więc mówi o niej tylko to zdarzenie
    world.on('tasmy', tiles => {
      for (const {x, y} of tiles) for (const d of SIDES) for (const k of [0, 1]) this.#ask(chunkAt(x + DX[d] * k, y + DY[d] * k), 'tasmy')
    })
    const place = (b: {x: number; y: number}, size = 1): void => {
      this.#regrow(b.x, b.y, size)
      for (const layer of ['town', 'streets', 'siec'] as const) this.#ask(chunkAt(b.x, b.y), layer)
    }
    // Magazyn odzywa się przy każdej dostawie, a to, co na nim leży, rysuje `zapasy.ts`
    const stoi = new Map<number, string>()
    world.on('building', b => {
      const look = `${b.type}${b.x},${b.y},${b.turn}${b.owner}${b.budowa?.od}`
      if (stoi.get(b.id) === look) return
      stoi.set(b.id, look)
      place(b, buildingType(b.type).size)
    })
    world.on('building-gone', b => {
      stoi.delete(b.id)
      place(b, buildingType(b.type).size)
    })
    // Stacja odzywa się co sekundę, gdy przybywa czekających, a jej wygląd zmienia tylko przebudowa
    const known = new Map<number, {look: string; pola: readonly Point[]}>()
    const peron = (pola: readonly Point[]): void => {
      for (const p of pola) {
        place(p)
        this.#ask(chunkAt(p.x, p.y), 'tracks')
      }
    }
    world.on('station', s => {
      const look = `${s.type}${s.level}${s.side}${s.axis}${s.x},${s.y}`
      const old = known.get(s.id)
      if (old?.look === look) return
      // Jezdnia dochodzi do samego nabrzeża, więc rysuje się od nowa razem z nim
      const pola = [...polaToru(s), ...obrys(s), ...(s.layer === 'woda' ? [dojazdDo(s)] : [])]
      known.set(s.id, {look, pola})
      peron(old ? [...old.pola, ...pola] : pola)
    })
    world.on('station-gone', s => {
      peron(known.get(s.id)?.pola ?? [s])
      known.delete(s.id)
    })
    // Przejazd odzywa się przy każdym opuszczeniu szlabanu, a jezdnię podnosi tylko wiadukt
    const raised = new Set<number>()
    const lift = (x: number, y: number, up: boolean): void => {
      const key = tileKey(x, y)
      if (raised.has(key) === up) return
      if (up) raised.add(key)
      else raised.delete(key)
      this.#ask(chunkAt(x, y), 'streets')
      this.#ask(chunkAt(x, y), 'tracks')
    }
    world.on('crossing', c => lift(c.x, c.y, c.category === 'W'))
    world.on('crossing-gone', (x, y) => lift(x, y, false))
    world.on('parcels', plots => {
      for (const plot of plots) {
        const o = plotCorner(plot)
        // Granicę rysuje się razem z sąsiadem, a sąsiad bywa w innym kawałku
        for (const [dx, dy] of [
          [0, 0],
          [-1, 0],
          [PLOT, 0],
          [0, -1],
          [0, PLOT]
        ] as const)
          this.#ask(chunkAt(o.x + dx, o.y + dy), 'land')
      }
    })
    const span = (b: BridgeInfo): void => {
      for (const q of tilesOfBridge(b)) {
        this.#regrow(q.x, q.y)
        for (const layer of ['bridges', 'tracks', 'streets'] as const) this.#ask(chunkAt(q.x, q.y), layer)
      }
    }
    world.on('bridge', span)
    world.on('bridge-gone', span)
    world.on('plots', () => {
      for (const key of this.#tiles.keys()) for (const layer of ['border', 'streets', 'nature'] as const) this.#ask(key, layer)
    })
  }

  /** Rośliny i pomosty ustępują temu, co stoi na polu obok, a pole obok bywa już w innym kawałku */
  #regrow(x: number, y: number, size = 1): void {
    for (const cx of [x - 1, x + size]) for (const cy of [y - 1, y + size]) this.#ask(chunkAt(cx, cy), 'nature')
  }

  /** Coś, czego nie ma na mapie pól, zajęło miejsce roślinom: szlak albo schronisko */
  regrow(tiles: Iterable<{x: number; y: number}>): void {
    for (const {x, y} of tiles) this.#ask(chunkAt(x, y), 'nature')
  }

  #ask(key: number, layer: Layer | 'all'): void {
    if (layer === 'all' || this.#tiles.has(key)) this.#todo.set(`${key}${layer}`, {key, layer})
  }

  #porzuc(key: number): void {
    if (this.#praca?.key === key) this.#praca = null
  }

  #drop(key: number): void {
    const tile = this.#tiles.get(key)
    if (!tile) return
    discard([...tile.terrain, ...Object.values(tile.layers).flat()])
    this.#scene.remove(tile.plat)
    for (const layer of LAYER_NAMES) lamps.drop(`${key}${layer}`)
    stoi.delete(tracksKey(key))
    stoi.delete(streetsKey(key))
    this.#tiles.delete(key)
  }

  #wczesniej = 0

  /** Zwraca false, gdy nie ma już nic do zrobienia */
  work(focusX: number, focusY: number, budgetMs: number): boolean {
    const from = performance.now()
    const klatka = Math.min(NAJDLUZSZA, from - this.#wczesniej)
    this.#wczesniej = from
    while (this.busy) {
      this.#praca ??= this.#nastepna(focusX, focusY)
      const {pilna, kroki} = this.#praca
      if (kroki.next().done) this.#praca = null
      const spieszno = pilna || !this.#stoi
      if (performance.now() - from > Math.max(budgetMs * (spieszno ? PILNE : 1), klatka * (spieszno ? CZESC * 2 : CZESC))) return true
    }
    if (this.#tiles.size) this.#stoi = true
    return false
  }

  get busy(): boolean {
    return this.#praca !== null || this.#todo.size > 0
  }

  #nastepna(focusX: number, focusY: number): {key: number; pilna: boolean; kroki: NaRaty<void>} {
    let next: {id: string; key: number; layer: Layer | 'all'; far: number} | null = null
    for (const [id, {key, layer}] of this.#todo) {
      const c = chunkOf(key)
      const far = Math.hypot((c.x + 0.5) * CHUNK - focusX, (c.y + 0.5) * CHUNK - focusY)
      if (!next || far < next.far) next = {id, key, layer, far}
    }
    const {id, key, layer, far} = next!
    this.#todo.delete(id)
    return {key, pilna: far < BLISKO, kroki: this.#build(key, layer)}
  }

  *#build(key: number, layer: Layer | 'all'): NaRaty<void> {
    const chunk = world.chunks.get(key)
    if (!chunk) return
    if (layer === 'all') {
      const terrain = yield* terrainMeshes(chunk)
      this.#drop(key)
      for (const part of terrain) part.name ||= 'teren'
      const plat = new Plat()
      plat.postaw(...terrain)
      this.#scene.add(plat)
      this.#tiles.set(key, {chunk, plat, terrain, layers: {}})
      for (const l of LAYER_NAMES) this.#ask(key, l)
      return
    }
    const tile = this.#tiles.get(key)
    if (!tile) return
    const {geometry, lamps: lit = [], extra = []} = yield* LAYERS[layer](chunk)
    discard(tile.layers[layer] ?? [])
    lamps.put(`${key}${layer}`, lit)
    const things = [...extra]
    for (const g of Array.isArray(geometry) ? geometry : geometry ? [geometry] : []) {
      const mesh = settle(new Mesh(g, layer === 'streets' || layer === 'town' ? SIEC : WORLD))
      mesh.castShadow = layer !== 'border'
      mesh.receiveShadow = true
      things.push(mesh)
    }
    for (const thing of things) thing.name = layer
    tile.layers[layer] = things
    tile.plat.postaw(...things)
  }

  kadr(camera: PerspectiveCamera | null): void {
    przytnij(
      [...this.#tiles.values()].map(t => t.plat),
      camera
    )
  }

  /** Buduje wszystko od nowa, np. po zmianie jakości obrazu */
  rebuild(): void {
    for (const key of this.#tiles.keys()) this.#ask(key, 'all')
  }
}
