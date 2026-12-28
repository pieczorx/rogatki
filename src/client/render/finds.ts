import {type BufferGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, RingGeometry, type Scene, Vector3} from 'three'
import {type FindId, findEpoch, findOf, type FindSpot, findsIn, type FindGroup} from '../../shared/finds.ts'
import {chunkAt, tileKey} from '../../shared/geo.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import type {Frame} from './diorama.ts'
import {env} from './env.ts'
import {WORLD} from './kit.ts'
import {lamps} from './lamps.ts'
import {findShape, sparkShape} from './models/skarby.ts'

/** Najwyżej tyle sztuk jednego rodzaju naraz */
const MAX = 64
const UP = new Vector3(0, 1, 0)

/** Kolor poświaty na ziemi po zmroku */
const LIGHT: Record<FindGroup, string> = {
  grzyby: '#ffcf8a',
  owoce: '#ff9aa0',
  kwiaty: '#c9b0ff',
  las: '#ffe0a8',
  plaza: '#ffc95a',
  swieta: '#ffe07a',
  zguby: '#a8dcff'
}

interface Popped {
  x: number
  y: number
  find: FindId
  at: number
}

/** Rzeczy do znalezienia: grzyby, bursztyny i zguby. Kołyszą się i świecą, żeby było widać je z daleka. */
export class Finds {
  readonly #scene: Scene
  readonly #meshes = new Map<FindId, InstancedMesh>()
  readonly #sparks: InstancedMesh
  readonly #halo: InstancedMesh
  #list: FindSpot[] = []
  #key = ''
  /** Właśnie podniesione: podskakują i znikają */
  readonly #popped: Popped[] = []

  constructor(scene: Scene) {
    this.#scene = scene
    this.#sparks = this.#instanced(sparkShape().build(), MAX * 4)
    this.#sparks.castShadow = false
    // Obrączka, bo pełna plama na śniegu wygląda jak zgubiona kartka
    const halo = new RingGeometry(0.33, 0.39, 8).rotateX(-Math.PI / 2)
    this.#halo = new InstancedMesh(
      halo,
      new MeshBasicMaterial({color: '#ffd45c', transparent: true, opacity: 0.7, depthWrite: false, fog: true}),
      MAX * 4
    )
    this.#halo.frustumCulled = false
    this.#halo.count = 0
    scene.add(this.#halo)
  }

  #instanced(geometry: BufferGeometry, count: number): InstancedMesh {
    const mesh = new InstancedMesh(geometry, WORLD, count)
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.count = 0
    this.#scene.add(mesh)
    return mesh
  }

  #meshOf(id: FindId): InstancedMesh {
    let mesh = this.#meshes.get(id)
    if (!mesh) this.#meshes.set(id, (mesh = this.#instanced(findShape(id).build(), MAX)))
    return mesh
  }

  /** Najbliższe znalezisko w zasięgu, którego jeszcze nie ma w kieszeni */
  near(x: number, y: number, reach: number): FindSpot | null {
    let best: FindSpot | null = null
    let far = reach
    for (const s of this.#list) {
      const d = Math.hypot(s.x + 0.5 - x, s.y + 0.5 - y)
      if (d >= far) continue
      far = d
      best = s
    }
    return best
  }

  /** Podniesione: znika od razu, a nie dopiero po odpowiedzi serwera */
  pop(spot: FindSpot, now: number): void {
    this.#list = this.#list.filter(s => s !== spot)
    this.#popped.push({...spot, at: now})
  }

  /** Serwer odmówił, więc rzecz wraca na miejsce */
  refresh(): void {
    this.#key = ''
  }

  #collect(f: Frame): void {
    const reach = f.stage.high ? 46 : 32
    const step = 8
    const cx = Math.round(f.x / step) * step
    const cy = Math.round(f.y / step) * step
    const epoch = findEpoch(f.time)
    const taken = ui.me?.taken
    const mine = taken?.epoch === epoch ? taken.keys : []
    const key = `${cx},${cy},${epoch},${mine.length},${world.chunks.size},${world.buildings.size}`
    if (key === this.#key) return
    this.#key = key
    const got = new Set(mine)
    const gone = new Set(this.#popped.map(p => tileKey(p.x, p.y)))
    this.#list = findsIn(world, world.gen.seed, cx - reach, cy - reach, cx + reach, cy + reach, f.time).filter(s => {
      const at = tileKey(s.x, s.y)
      return !got.has(at) && !gone.has(at) && world.chunks.has(chunkAt(s.x, s.y))
    })
  }

  update(f: Frame): void {
    this.#collect(f)
    const t = f.now / 1000
    const matrix = new Matrix4()
    const at = new Vector3()
    const turn = new Quaternion()
    const size = new Vector3()
    const counts = new Map<FindId, number>()
    const dark = env.night.value
    // W świetle latarki UV znaleziska świecą na pół ekranu
    const uv = (ui.me?.items['latarka-uv'] ?? 0) > 0
    // Z góry rzeczy są większe niż naprawdę, a z oczu walizka nie może być wielkości postaci
    const real = 1.05 - f.stage.inside * 0.42
    let n = 0
    const put = (find: FindId, x: number, y: number, z: number, spin: number, scale: number): void => {
      const mesh = this.#meshOf(find)
      const i = counts.get(find) ?? 0
      if (i >= MAX) return
      counts.set(find, i + 1)
      mesh.setMatrixAt(i, matrix.compose(at.set(x, y, z), turn.setFromAxisAngle(UP, spin), size.setScalar(scale)))
    }
    for (const s of this.#list) {
      const x = s.x + 0.5
      const y = s.y + 0.5
      const phase = s.x * 1.7 + s.y * 2.3
      const ground = world.ground(x, y)
      // Z bliska podskakuje wyżej, jakby samo pchało się do ręki
      const close = Math.max(0, 1 - Math.hypot(x - (ui.me?.x ?? 1e9), y - (ui.me?.y ?? 1e9)) / 3)
      const lift = 0.05 + Math.sin(t * 2.2 + phase) * 0.035 + close * 0.12
      put(s.find, x, ground + lift, y, Math.sin(t * 0.8 + phase) * 0.5 + phase, real + close * 0.18)
      if (n >= MAX * 4) continue
      const twinkle = 0.75 + Math.sin(t * 3.1 + phase * 2) * 0.45
      const grow = Math.min(1.9, Math.max(1, f.grow))
      this.#sparks.setMatrixAt(
        n,
        matrix.compose(
          at.set(x, ground + 0.72 * real + lift + close * 0.1, y),
          turn.setFromAxisAngle(UP, t + phase),
          size.setScalar(twinkle * grow)
        )
      )
      this.#halo.setMatrixAt(
        n++,
        matrix.compose(
          at.set(x, ground + 0.035, y),
          turn.setFromAxisAngle(UP, t * 0.4 + phase),
          size.setScalar((1 + Math.sin(t * 2.2 + phase) * 0.12) * real)
        )
      )
      if (dark > 0.15)
        lamps.flash({x, z: y, r: uv ? 3.2 : 1.7, color: uv ? '#a86bff' : LIGHT[findOf(s.find).group], power: uv ? 2.2 : 0.75})
    }
    for (let i = this.#popped.length - 1; i >= 0; i--) {
      const p = this.#popped[i]!
      const age = (f.now - p.at) / 420
      if (age >= 1) {
        this.#popped.splice(i, 1)
        continue
      }
      put(p.find, p.x + 0.5, world.ground(p.x + 0.5, p.y + 0.5) + 0.1 + age * 1.5, p.y + 0.5, age * 9, 1.2 * (1 - age * age))
    }
    for (const [id, mesh] of this.#meshes) {
      mesh.count = counts.get(id) ?? 0
      mesh.visible = mesh.count > 0
      if (mesh.count) mesh.instanceMatrix.needsUpdate = true
    }
    this.#sparks.count = this.#halo.count = n
    this.#sparks.instanceMatrix.needsUpdate = this.#halo.instanceMatrix.needsUpdate = true
  }
}
