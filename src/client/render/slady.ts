import {Color, InstancedMesh, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {drogaPod} from '../../shared/drogi.ts'
import {dirsOf, SKOSY, UX, UY} from '../../shared/geo.ts'
import {odsniezone} from '../../shared/jazda.ts'
import {czytaj, odOsiDrogi, pasW, plaster, punktPlastra, type Zapis} from '../../shared/pasy.ts'
import {hash} from '../../shared/random.ts'
import {type Podloze, silaOf} from '../../shared/skutki.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {Shape, type Vec, WORLD} from './kit.ts'
import {levelAt, levelOf} from './line.ts'
import {ramie, glebokosc} from './models/ukos.ts'
import {ASPHALT, HALF} from './streets.ts'

const {cos, sin, hypot, floor, PI} = Math
const UP = new Vector3(0, 1, 0)

// Robocze, żeby klatka niczego nie tworzyła
const at = new Vector3()
const size = new Vector3()
const slope = new Vector3()
const spin = new Quaternion()
const tilt = new Quaternion()
const m = new Matrix4()
const tone = new Color()

/** Odcisk wraca do ziemi po tylu sekundach; w śnieżycy szybciej, bo zasypuje */
const STAYS = 75
const MARKS = 1100
/** Ślad na drodze gruntowej leży na śniegu, a nie pod nim */
const GRUBOSC = 0.022

const pool = (scene: Scene, shape: Shape, most: number): InstancedMesh => {
  const mesh = new InstancedMesh(shape.build(), WORLD, most)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.count = 0
  mesh.visible = false
  scene.add(mesh)
  return mesh
}

/** Pochylenie gruntu pod plamą */
function lean(x: number, y: number): Quaternion {
  const e = 0.12
  slope.set(world.ground(x - e, y) - world.ground(x + e, y), e * 2, world.ground(x, y - e) - world.ground(x, y + e)).normalize()
  return tilt.setFromUnitVectors(UP, slope)
}

/** Co zostaje pod kołem i butem: ubity śnieg, błoto albo nic */
export function podKolem(x: number, y: number): 'snieg' | 'bloto' | null {
  const [tx, ty] = [floor(x), floor(y)]
  if (isWater(world.kind(tx, ty)) || world.naZiemi('rail', tx, ty) || world.naZiemi('tram', tx, ty)) return null
  const land = world.biome(tx, ty)
  const q = drogaPod(world, x, y)
  if (q) return zaspaAt(q.x, q.y) > 0.25 ? 'snieg' : null
  if (silaOf('bialo', land, world.now) > 0.3 || silaOf('zaspy', land, world.now) > 0.3) return 'snieg'
  return silaOf('bloto', land, world.now) > 0.35 ? 'bloto' : null
}

const GRUNTOWE: ReadonlySet<number> = new Set([0, 2, 7])
const podlozeOf = (x: number, y: number): Podloze => (GRUNTOWE.has(world.surface(x, y)) ? 1 : 0)

const glowna = (x: number, y: number): boolean => {
  const q = drogaPod(world, x, y)
  return q !== null && podlozeOf(q.x, q.y) === 0
}

/** Ile śniegu leży na tym polu drogi, 0-1; ta sama reguła, z której auto liczy swoją prędkość */
export function zaspaAt(x: number, y: number): number {
  if (odsniezone(world, x, y)) return 0
  return silaOf('zaspy', world.biome(x, y), world.now) * (podlozeOf(x, y) ? 1 : 0.45)
}

/** Kałuża na tym polu drogi: gdzie i jak duża. Zawsze w tym samym miejscu, jak to kałuża. */
export function kaluzaAt(x: number, y: number): {x: number; y: number; r: number} | null {
  const h = hash(x, y, 61)
  if (h % 100 >= (podlozeOf(x, y) ? 46 : 20)) return null
  const wet = silaOf('mokro', world.biome(x, y), world.now)
  if (wet < 0.1 || isWater(world.kind(x, y))) return null
  const p = {x: x + 0.32 + ((h >>> 7) % 37) / 100, y: y + 0.32 + ((h >>> 13) % 37) / 100, r: (0.17 + ((h >>> 19) % 17) / 100) * wet}
  const [u, v] = [p.x - x - 0.5, p.y - y - 0.5]
  // Załamanie na skos mija środek pola
  if (world.road(x, y) & SKOSY && glebokosc(world.road(x, y), HALF, u, v) < p.r * 0.6) return null
  return naAsfalcie(czytaj(world.pasy(x, y)), u, v, p.r) ? p : null
}

/** Czy plama zmieści się na jezdni; na szerokiej drodze środek pola bywa trawnikiem, a węzeł potrafi wisieć wyżej */
function naAsfalcie(z: Zapis | null, dx: number, dy: number, r: number): boolean {
  if (!z || z.rola === 'skrzyzowanie') return true
  const o = odOsiDrogi(z, dx, dy)
  if (o === null || !('przekroj' in z)) return false
  const {half, przerwa} = z.przekroj
  const far = Math.abs(o)
  return far + r * 0.6 < half && (z.przekroj.srodek === 'linia' || far - r * 0.6 > przerwa)
}

/** Nierówna plama leżąca na ziemi: brzeg ma `rim` wysokości, a środek `top` */
function blob(sides: number, rough: number, color: string, edge: string, top: number, gloss: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss})
  const ring = (k: number, h: number): Vec[] =>
    Array.from({length: sides}, (_, i): Vec => {
      const a = (i / sides) * PI * 2
      const r = k * (1 + ((hash(i, sides, 3) % 100) / 50 - 1) * rough)
      return [cos(a) * r, h, -sin(a) * r]
    })
  const [low, high] = [ring(1, 0), ring(0.8, top)]
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    s.quad(low[i]!, low[j]!, high[j]!, high[i]!, edge)
    s.tri(high[i]!, high[j]!, [0, top * 1.15, 0], color)
  }
  return s
}

/** Ślady kół i butów. Najnowszy zajmuje miejsce najstarszego, więc ich liczba nigdy nie rośnie. */
export class Slady {
  readonly #mesh: InstancedMesh
  readonly #age = new Float32Array(MARKS).fill(Infinity)
  #next = 0
  #clock = 0
  /** Kto gdzie zostawił ostatni ślad */
  readonly #last = new WeakMap<object, {x: number; y: number; left: boolean}>()

  constructor(scene: Scene) {
    // Ścięte końce: z bliska but jest butem, a nie deską, a ślady kół i tak zachodzą na siebie
    const s = new Shape().look({season: 'czysty'})
    s.quad([-0.3, 0, 0.5], [0.3, 0, 0.5], [0.3, 0, -0.5], [-0.3, 0, -0.5], '#ffffff')
    for (const k of [-1, 1]) s.quad([k * 0.3, 0, k * 0.5], [k * 0.5, 0, k * 0.2], [k * 0.5, 0, k * -0.2], [k * 0.3, 0, k * -0.5], '#ffffff')
    this.#mesh = pool(scene, s, MARKS)
    this.#mesh.setColorAt(0, tone.set('#ffffff'))
    this.#mesh.count = MARKS
    m.makeScale(0, 0, 0)
    for (let i = 0; i < MARKS; i++) this.#mesh.setMatrixAt(i, m)
  }

  /** True, gdy ten ktoś ujechał już `step` od ostatniego śladu */
  #moved(who: object, x: number, y: number, step: number): {x: number; y: number; left: boolean} | null {
    const l = this.#last.get(who)
    if (!l) {
      this.#last.set(who, {x, y, left: false})
      return null
    }
    const far = hypot(x - l.x, y - l.y)
    if (far < step) return null
    l.x = x
    l.y = y
    l.left = !l.left
    // Przeniesiony na drugi koniec mapy nie zostawia śladu po drodze
    return far < step * 5 ? l : null
  }

  /** Dwa koła jednej osi; zwraca, w czym jadą */
  wheels(who: object, x: number, y: number, angle: number, half: number, h: number): 'snieg' | 'bloto' | null {
    const kind = podKolem(x, y)
    if (!kind) return null
    // Na posolonym asfalcie odcisku nie widać, wyglądałby jak namalowany pas
    if (!this.#moved(who, x, y, 0.17) || glowna(x, y)) return kind
    for (const side of [-half, half]) this.#mark(x - sin(angle) * side, y + cos(angle) * side, angle, 0.2, 0.05, h, kind)
    return kind
  }

  /** Buty na zmianę lewy i prawy, płozy razem, a rower jedną kreską */
  feet(who: object, x: number, y: number, how: 'buty' | 'plozy' | 'kolo'): void {
    const last = this.#last.get(who)
    const angle = last ? Math.atan2(y - last.y, x - last.x) : 0
    const l = this.#moved(who, x, y, how === 'buty' ? 0.19 : 0.17)
    const kind = l && podKolem(x, y)
    if (!l || !kind || glowna(x, y)) return
    const q = drogaPod(world, x, y)
    const h = q ? levelOf(q.x, q.y) + ASPHALT + 0.02 : world.ground(x, y)
    const put = (side: number, long: number, wide: number): void =>
      this.#mark(x - sin(angle) * side, y + cos(angle) * side, angle, long, wide, h, kind)
    if (how === 'buty') put(l.left ? 0.034 : -0.034, 0.075, 0.036)
    else if (how === 'kolo') put(0, 0.2, 0.025)
    else for (const side of [-0.06, 0.06]) put(side, 0.2, 0.025)
  }

  #mark(x: number, y: number, angle: number, long: number, wide: number, h: number, kind: 'snieg' | 'bloto'): void {
    const i = this.#next
    this.#next = (i + 1) % MARKS
    const road = drogaPod(world, x, y) !== null
    spin.setFromAxisAngle(UP, -angle)
    if (!road) spin.premultiply(lean(x, y))
    // Każdy odcisk odrobinę wyżej od poprzedniego, żeby dwa na sobie nie migotały
    m.compose(
      at.set(x, (road ? h + (kind === 'snieg' ? GRUBOSC : 0) : world.ground(x, y)) + 0.012 + (i % 9) * 0.0008, y),
      spin,
      size.set(long, 1, wide)
    )
    this.#mesh.setMatrixAt(i, m)
    this.#mesh.setColorAt(
      i,
      tone.set(kind === 'snieg' ? '#a9b9cc' : world.kind(floor(x), floor(y)) === Terrain.BEACH ? '#a3834f' : '#5b4128')
    )
    this.#age[i] = 0
    this.#mesh.instanceMatrix.needsUpdate = true
    this.#mesh.instanceColor!.needsUpdate = true
  }

  /** `cover` przyspiesza znikanie: świeży śnieg albo deszcz zaciera ślady */
  update(dt: number, cover: number): void {
    this.#clock += dt
    if (this.#clock < 1) return
    const passed = this.#clock * (1 + cover * 2)
    this.#clock = 0
    let alive = false
    for (let i = 0; i < MARKS; i++) {
      if (this.#age[i]! > STAYS) continue
      this.#age[i]! += passed
      if (this.#age[i]! <= STAYS) {
        alive = true
        continue
      }
      this.#mesh.setMatrixAt(i, m.makeScale(0, 0, 0))
      this.#mesh.instanceMatrix.needsUpdate = true
    }
    this.#mesh.visible = alive
  }

  /** Żeby pierwszy ślad po długiej przerwie nie czekał sekundy na sprzątanie */
  wake(): void {
    this.#mesh.visible = true
  }
}

const REACH = 21
const SNOW = 1500
const WATER = 320

/** Śnieg na nieodśnieżonych drogach i kałuże: to, co auto czuje pod kołami, ma być widać przez szybę */
export class Laty {
  readonly #snow: InstancedMesh
  readonly #water: InstancedMesh
  #at = {x: Infinity, y: Infinity}
  #wait = 0

  constructor(scene: Scene) {
    this.#snow = pool(scene, blob(9, 0.16, '#f3f7fc', '#cbd8e8', 0.02, 0), SNOW)
    this.#water = pool(scene, blob(10, 0.24, '#39444c', '#4b4a44', 0.003, 1), WATER)
  }

  /** Pług przejechał: nie ma co czekać do następnej sekundy */
  refresh(): void {
    this.#wait = 0
  }

  update(dt: number, x: number, y: number, far: boolean): void {
    this.#wait -= dt
    if (far) {
      this.#snow.visible = this.#water.visible = false
      this.#at.x = Infinity
      return
    }
    if (this.#wait > 0 && hypot(x - this.#at.x, y - this.#at.y) < 2) return
    this.#wait = 1.2
    this.#at = {x, y}
    let snow = 0
    let water = 0
    for (let tx = floor(x - REACH); tx <= x + REACH; tx++) {
      for (let ty = floor(y - REACH); ty <= y + REACH; ty++) {
        const mask = world.road(tx, ty)
        if (!mask || isWater(world.kind(tx, ty))) continue
        const deep = zaspaAt(tx, ty)
        const wide = czytaj(world.pasy(tx, ty))
        if (deep > 0.08) snow = wide ? this.#brzegi(tx, ty, wide, deep, snow) : this.#drifts(tx, ty, mask, deep, snow)
        const p = kaluzaAt(tx, ty)
        if (!p || water >= WATER) continue
        const h = levelAt(p.x, p.y, 0) + ASPHALT + 0.004
        m.compose(at.set(p.x, h, p.y), spin.setFromAxisAngle(UP, hash(tx, ty, 5) % 6), size.set(p.r, 1, p.r * 0.72))
        this.#water.setMatrixAt(water++, m)
      }
    }
    for (const [mesh, n] of [
      [this.#snow, snow],
      [this.#water, water]
    ] as const) {
      mesh.count = n
      mesh.visible = n > 0
      if (n) mesh.instanceMatrix.needsUpdate = true
    }
  }

  #kopczyk(n: number, px: number, py: number, r: number, deep: number, h: number): number {
    if (n >= SNOW) return n
    m.compose(
      at.set(px, levelAt(px, py, 0) + ASPHALT - 0.004, py),
      spin.setFromAxisAngle(UP, (h % 63) / 10),
      size.set(r * (0.9 + (h % 20) / 100), 0.4 + deep, r * (0.9 + ((h >>> 6) % 20) / 100))
    )
    this.#snow.setMatrixAt(n, m)
    return n + 1
  }

  /** Na szerokiej drodze śnieg zostaje tylko przy samym brzegu, a skrzyżowania i węzły są rozjeżdżone do czysta */
  #brzegi(tx: number, ty: number, z: Zapis, deep: number, n: number): number {
    // Na skos brzeg jezdni przechodzi raz przez skrajny rząd pól, a raz przez następny, więc szuka się go na całym plastrze
    const q = z.rola === 'skos' || (z.rola === 'prosta' && (z.kol === 0 || z.kol === z.przekroj.wide - 1)) ? plaster(world, tx, ty) : null
    if (!q) return n
    const {wide, half, pasy} = q.przekroj
    for (const side of [-1, 1] as const) {
      const nr = side < 0 ? 0 : pasy.length - 1
      const brzeg = half - 0.02 - Math.abs(pasy[nr]!.at - wide / 2)
      for (const t of [0.23, 0.73]) {
        const p = punktPlastra(q, pasW(q, nr, t) + side * brzeg, t)
        if (floor(p.x) === tx && floor(p.y) === ty)
          n = this.#kopczyk(n, p.x, p.y, 0.07 + deep * 0.13, deep, hash(tx * 5 + side, ty + t * 100, 29))
      }
    }
    return n
  }

  /** Środek pola i jego ramiona, żeby śnieg szedł za drogą, a nie leżał kołami na skrzyżowaniach */
  #drifts(tx: number, ty: number, mask: number, deep: number, n: number): number {
    const put = (px: number, py: number, r: number, i: number): void => {
      n = this.#kopczyk(n, px, py, r, deep, hash(tx * 5 + i, ty, 29))
    }
    const main = podlozeOf(tx, ty) === 0
    const r = main ? 0.1 + deep * 0.22 : 0.12 + deep * 0.17
    if (!main) put(tx + 0.5, ty + 0.5, r, 0)
    let i = 1
    for (const d of dirsOf(mask)) {
      // Na głównej drodze śnieg zostaje tylko przy krawężniku, bo środkiem jeździ piaskarka
      const side = main ? (i % 2 ? 0.27 : -0.27) : 0
      const far = ramie(d) * 0.66
      put(tx + 0.5 + UX[d]! * far - UY[d]! * side, ty + 0.5 + UY[d]! * far + UX[d]! * side, r, i++)
    }
    return n
  }
}
