import {Group, Mesh, type Scene, type Sprite} from 'three'
import {DX, DY, tileKey} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import type {StationInfo} from '../../shared/protocol.ts'
import {world} from '../world.ts'
import {WORLD} from './kit.ts'
import {label, setLabel, sizeLabel} from './labels.ts'
import {stationShape} from './models/index.ts'
import {levelOf} from './tracks.ts'

interface Station {
  root: Group
  name: Sprite
  queue: Sprite
  info: StationInfo
  key: string
}

/** Perony i nazwy: stacji oraz miast */
export class Signs {
  readonly #scene: Scene
  readonly #stations = new Map<number, Station>()
  readonly #towns = new Map<number, Sprite>()

  constructor(scene: Scene) {
    this.#scene = scene
    world.on('station', s => this.#put(s))
    world.on('station-gone', s => this.#remove(s.id))
    // Tor pod peronem mógł dojść później niż sama stacja, a z nim zmienia się wysokość
    world.on('tiles', tiles => {
      const keys = new Set(tiles.map(t => tileKey(t.x, t.y)))
      for (const s of this.#stations.values()) if (keys.has(tileKey(s.info.x, s.info.y))) s.root.position.y = levelOf(s.info.x, s.info.y)
    })
  }

  #remove(id: number): void {
    const s = this.#stations.get(id)
    if (!s) return
    this.#scene.remove(s.root)
    this.#stations.delete(id)
  }

  #put(info: StationInfo): void {
    const key = `${info.level}${info.side}${info.layer}`
    const old = this.#stations.get(info.id)
    if (old?.key === key) {
      old.info = info
      return
    }
    this.#remove(info.id)
    const root = new Group()
    root.position.set(info.x + 0.5, levelOf(info.x, info.y), info.y + 0.5)
    const body = new Mesh(stationShape(info.level, info.layer, hash(info.x, info.y, 3)).build(), WORLD)
    body.castShadow = body.receiveShadow = true
    body.rotation.y = Math.atan2(DX[info.side], DY[info.side])
    const name = label(info.name, 'tablica')
    const queue = label('0', 'gracz')
    root.add(body, name, queue)
    this.#scene.add(root)
    this.#stations.set(info.id, {root, name, queue, info, key})
  }

  update(focusX: number, focusY: number, grow: number): void {
    for (const s of this.#stations.values()) {
      const {info} = s
      setLabel(s.name, info.name, 'tablica')
      sizeLabel(s.name, grow)
      const y = 1.2 + info.level * 0.22
      const dx = DX[info.side] * 0.6
      const dz = DY[info.side] * 0.6
      s.name.position.set(dx, y + 0.3 * grow, dz)
      let count = 0
      for (const [, n] of info.waiting) count += n
      s.queue.visible = count > 0
      if (!count) continue
      setLabel(s.queue, `czeka ${count}`, 'gracz')
      sizeLabel(s.queue, grow * 1.05)
      s.queue.position.set(dx, y + 0.78 * grow, dz)
    }
    const seen = new Set<number>()
    for (const t of world.towns.values()) {
      const far = Math.hypot(t.x - focusX, t.y - focusY)
      if (far > 95) continue
      seen.add(t.id)
      let sprite = this.#towns.get(t.id)
      const text = `${t.name}  ${t.population}`
      if (!sprite) {
        sprite = label(text, 'miasto')
        this.#scene.add(sprite)
        this.#towns.set(t.id, sprite)
      }
      setLabel(sprite, text, 'miasto')
      sizeLabel(sprite, grow * 1.1)
      sprite.position.set(t.x + 0.5, world.ground(t.x + 0.5, t.y + 0.5) + 3 + grow * 1.6, t.y + 0.5)
    }
    for (const [id, sprite] of this.#towns) {
      if (seen.has(id)) continue
      this.#scene.remove(sprite)
      this.#towns.delete(id)
    }
  }
}
