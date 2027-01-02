import {type BufferGeometry, Mesh, type Scene} from 'three'
import {watch} from 'vue'
import {rogZajety} from '../../shared/drogi.ts'
import {CHUNK, countDirs, type Dir, dirsOf, DX, DY, hasDir, isDiagonal, opposite, type Point} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isBuildable, Terrain} from '../../shared/worldgen.ts'
import {uslugi} from '../uslugi.ts'
import {type ClientChunk, world} from '../world.ts'
import {SIEC} from './kit.ts'
import {lamps} from './lamps.ts'
import {BILLBOARD_IDS, BILLBOARD_LAMPS, BILLBOARDY, billboardShape} from './models/billboardy.ts'
import {wysokie} from './nature.ts'

/** Pole drogi, przy którym stoi billboard, i kierunek jazdy tego, kto ma go czytać */
interface Przy extends Point {
  d: Dir
}

interface Stoi {
  mesh: Mesh
  x: number
  y: number
  przy: Przy
  /** Drzewa, przy których wybraliśmy to miejsce; po każdej budowie wyrastają od nowa */
  drzewa: Uint8Array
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
function wolne(x: number, y: number): boolean {
  const kind = world.kind(x, y)
  if (!isBuildable(kind) || kind === Terrain.FOREST || world.road(x, y) || world.rail(x, y) || world.tram(x, y)) return false
  return !world.blocked(x, y) && !world.tasma(x, y) && !rogZajety(world, x, y)
}
/** Środek planszy: po prawej stronie jadącego, licem do niego */
const srodek = ({x, y, d}: Przy): [number, number] => [x + 0.5 - DY[d] * 1.45, y + 0.5 + DX[d] * 1.45]
/** Latarnie, ławki i banery graczy stoją w dowolnym miejscu pola, więc patrzymy na odległość */
function czysto(x: number, y: number): boolean {
  for (const o of world.ozdoby.values()) if (Math.hypot(o.x - x, o.y - y) < 1.2) return false
  return true
}

/**
 * Czy planszę będzie widać: przed nią i tuż za nią nie rośnie drzewo i nie stoi dom. Miejsce przy samej krawędzi kawałka
 * odpada, bo drzewa sąsiada mogą się jeszcze nie wczytać, a tablica ma stać u wszystkich w tym samym miejscu.
 */
function widac({x, y, d}: Przy, drzewa: Uint8Array): boolean {
  const [x0, y0] = [Math.floor(x / CHUNK) * CHUNK, Math.floor(y / CHUNK) * CHUNK]
  for (let obok = 1; obok <= 3; obok++)
    for (let wzdluz = -3; wzdluz <= 1; wzdluz++) {
      const [tx, ty] = [x - DY[d] * obok + DX[d] * wzdluz, y + DX[d] * obok + DY[d] * wzdluz]
      const [i, j] = [tx - x0, ty - y0]
      if (i < 0 || j < 0 || i >= CHUNK || j >= CHUNK || drzewa[j * CHUNK + i] || world.occupied(tx, ty)) return false
    }
  return true
}
const pasuje = (p: Przy, drzewa: Uint8Array): boolean =>
  wolne(p.x - DY[p.d], p.y + DX[p.d]) && wolne(p.x - DY[p.d] * 2, p.y + DX[p.d] * 2) && widac(p, drzewa) && czysto(...srodek(p))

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
      wysokie.delete(key)
    })
    // Kto coś buduje, ten ma pierwszeństwo: billboard schodzi mu z drogi
    const zmiana = (): void => {
      for (const [key, b] of this.#stoja) if (!pasuje(b.przy, b.drzewa)) this.#sprawdz.add(key)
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
    for (const [key, b] of this.#stoja) {
      const drzewa = wysokie.get(key)
      if (!drzewa || drzewa === b.drzewa) continue
      b.drzewa = drzewa
      if (!pasuje(b.przy, drzewa)) this.#sprawdz.add(key)
    }
    for (const key of this.#sprawdz) {
      const c = world.chunks.get(key)
      const drzewa = wysokie.get(key)
      // Najpierw muszą wyrosnąć drzewa
      if (c && !drzewa) continue
      this.#sprawdz.delete(key)
      this.#zdejmij(key)
      if (c && drzewa) this.#postaw(c, drzewa)
      return
    }
  }

  #postaw(c: ClientChunk, drzewa: Uint8Array): void {
    let best: (Przy & {tor: boolean}) | null = null
    let najmniej = Infinity
    for (let y = c.cy * CHUNK; y < (c.cy + 1) * CHUNK; y++)
      for (let x = c.cx * CHUNK; x < (c.cx + 1) * CHUNK; x++) {
        const mask = world.road(x, y)
        if (countDirs(mask) !== 2 || world.rail(x, y) || world.tram(x, y)) continue
        const d = dirsOf(mask)[hash(x, y, 71) % 2]!
        if (isDiagonal(d) || !hasDir(mask, opposite(d))) continue
        let tor = false
        for (let k = 2; k <= 5; k++) tor ||= world.rail(x + DX[d] * k, y + DY[d] * k) !== 0
        const cena = (hash(x, y, 17) % 1000) + (tor ? 0 : 1000)
        const przy = {x, y, d}
        if (cena >= najmniej || !pasuje(przy, drzewa)) continue
        najmniej = cena
        best = {...przy, tor}
      }
    if (!best) return
    const {d, tor} = best
    const [x, y] = srodek(best)
    for (const b of this.#stoja.values()) if (Math.hypot(b.x - x, b.y - y) < OSOBNO) return
    const los = hash(Math.floor(x), Math.floor(y), 29)
    const lista = tor && los % 3 ? PRZY_TORACH : uslugi.banery ? BILLBOARD_IDS : BEZ_ZAPROSZENIA
    const mesh = new Mesh(siatka(lista[(los >>> 4) % lista.length]!), SIEC)
    mesh.castShadow = mesh.receiveShadow = true
    const turn = Math.atan2(-DX[d], -DY[d])
    mesh.position.set(x, world.ground(x, y), y)
    mesh.rotation.y = turn
    this.#scene.add(mesh)
    this.#stoja.set(c.key, {mesh, x, y, przy: best, drzewa})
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
