import {type BufferGeometry, Mesh, type Scene} from 'three'
import {watch} from 'vue'
import {CHUNK, countDirs, dirsOf, DX, DY, hasDir, isDiagonal, opposite, type Point} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable, Terrain} from '../../shared/worldgen.ts'
import {uslugi} from '../uslugi.ts'
import {type ClientChunk, world} from '../world.ts'
import {SIEC} from './kit.ts'
import {lamps} from './lamps.ts'
import {BILLBOARD_IDS, BILLBOARD_LAMPS, BILLBOARDY, billboardShape} from './models/billboardy.ts'

interface Stoi {
  mesh: Mesh
  x: number
  y: number
  /** Dwa pola, nad którymi wisi plansza */
  pola: readonly Point[]
}

/** Bliżej siebie dwa billboardy wyglądałyby jak wojna o klienta */
const OSOBNO = 11
const siatki = new Map<string, BufferGeometry>()
const siatka = (id: string): BufferGeometry => {
  const klucz = `${id} ${uslugi.banery}`
  let g = siatki.get(klucz)
  if (!g) siatki.set(klucz, (g = billboardShape(id, uslugi.banery).build()))
  return g
}

const PRZY_TORACH = BILLBOARD_IDS.filter(id => BILLBOARDY[id]!.kolej)
const BEZ_ZAPROSZENIA = BILLBOARD_IDS.filter(id => id !== 'wolne')

/** Czy nad tym polem może wisieć plansza */
function wolne({x, y}: Point): boolean {
  const kind = world.kind(x, y)
  return isBuildable(kind) && kind !== Terrain.FOREST && !world.road(x, y) && !world.rail(x, y) && !world.tram(x, y) && !world.blocked(x, y)
}
/** Latarnie, ławki i banery graczy stoją w dowolnym miejscu pola, więc patrzymy na odległość */
function czysto(x: number, y: number): boolean {
  for (const o of world.ozdoby.values()) if (Math.hypot(o.x - x, o.y - y) < 1.2) return false
  return true
}

/** Najwyżej jeden na kawałek świata, przy prostej drodze, najchętniej tuż przed przejazdem. Serwer nic o nich nie wie. */
export class Billboardy {
  readonly #scene: Scene
  readonly #stoja = new Map<number, Stoi>()
  readonly #sprawdz = new Set<number>()

  constructor(scene: Scene) {
    this.#scene = scene
    for (const key of world.chunks.keys()) this.#sprawdz.add(key)
    world.on('chunk', c => this.#sprawdz.add(c.key))
    world.on('chunk-gone', key => {
      this.#sprawdz.delete(key)
      this.#zdejmij(key)
    })
    // Kto coś buduje, ten ma pierwszeństwo: billboard schodzi mu z drogi
    const zmiana = (): void => {
      for (const [key, b] of this.#stoja) if (!b.pola.every(wolne) || !czysto(b.x, b.y)) this.#sprawdz.add(key)
    }
    // Plansza nie zaprasza do sklepu, którego nie ma, a odpowiedź serwera może przyjść po pierwszych kawałkach świata
    watch(
      () => uslugi.banery,
      () => {
        for (const key of world.chunks.keys()) this.#sprawdz.add(key)
      }
    )
    world.on('tiles', zmiana)
    world.on('building', zmiana)
    world.on('ozdoba', zmiana)
  }

  #zdejmij(key: number): void {
    const b = this.#stoja.get(key)
    if (!b) return
    this.#scene.remove(b.mesh)
    lamps.drop(`billboard${key}`)
    this.#stoja.delete(key)
  }

  /** Raz na klatkę najwyżej jeden kawałek, bo przegląda się w nim każdą drogę */
  update(): void {
    const [key] = this.#sprawdz
    if (key === undefined) return
    this.#sprawdz.delete(key)
    this.#zdejmij(key)
    const c = world.chunks.get(key)
    if (c) this.#postaw(c)
  }

  #postaw(c: ClientChunk): void {
    let best: {x: number; y: number; d: number; tor: boolean; pola: Point[]} | null = null
    let najmniej = Infinity
    for (let y = c.cy * CHUNK; y < (c.cy + 1) * CHUNK; y++)
      for (let x = c.cx * CHUNK; x < (c.cx + 1) * CHUNK; x++) {
        const mask = world.road(x, y)
        if (countDirs(mask) !== 2 || world.rail(x, y) || world.tram(x, y)) continue
        const d = dirsOf(mask)[hash(x, y, 71) % 2]!
        if (isDiagonal(d) || !hasDir(mask, opposite(d))) continue
        // Po prawej stronie jadącego w kierunku d, licem do niego
        const [px, py] = [-DY[d], DX[d]]
        const pola = [1, 2].map(k => ({x: x + px * k, y: y + py * k}))
        if (!pola.every(wolne)) continue
        let tor = false
        for (let k = 2; k <= 5; k++) tor ||= world.rail(x + DX[d] * k, y + DY[d] * k) !== 0
        const cena = (hash(x, y, 17) % 1000) + (tor ? 0 : 1000)
        const [bx, by] = [x + 0.5 + px * 1.45, y + 0.5 + py * 1.45]
        if (cena >= najmniej || !czysto(bx, by)) continue
        najmniej = cena
        best = {x: bx, y: by, d, tor, pola}
      }
    if (!best) return
    const {x, y, d, tor, pola} = best
    for (const b of this.#stoja.values()) if (Math.hypot(b.x - x, b.y - y) < OSOBNO) return
    const los = hash(Math.floor(x), Math.floor(y), 29)
    const lista = tor && los % 3 ? PRZY_TORACH : uslugi.banery ? BILLBOARD_IDS : BEZ_ZAPROSZENIA
    const mesh = new Mesh(siatka(lista[(los >>> 4) % lista.length]!), SIEC)
    mesh.castShadow = mesh.receiveShadow = true
    const turn = Math.atan2(-DX[d], -DY[d])
    mesh.position.set(x, world.ground(x, y), y)
    mesh.rotation.y = turn
    this.#scene.add(mesh)
    this.#stoja.set(c.key, {mesh, x, y, pola})
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    lamps.put(
      `billboard${c.key}`,
      BILLBOARD_LAMPS.map(l => ({x: x + l.x * cos + l.z * sin, z: y - l.x * sin + l.z * cos, r: 1.1, color: '#ffe2a0', power: 0.8}))
    )
  }

  /** Najbliższy w podanym zasięgu */
  near(x: number, y: number, far: number): boolean {
    for (const b of this.#stoja.values()) if (Math.hypot(b.x - x, b.y - y) < far) return true
    return false
  }

  /** Do zdjęć i testów: gdzie stoją */
  get miejsca(): readonly {x: number; y: number}[] {
    return [...this.#stoja.values()].map(({x, y}) => ({x, y}))
  }
}
