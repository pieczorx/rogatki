import {Color, Mesh, type Scene} from 'three'
import {type Point, tileKey} from '../../../shared/geo.ts'
import {isWater} from '../../../shared/worldgen.ts'
import {ochronaNad, type ZywiolTeraz} from '../../../shared/zywioly.ts'
import {world} from '../../world.ts'
import type {Frame} from '../diorama.ts'
import {Shape, type Vec, worldMaterial} from '../kit.ts'
import {faunaShape} from '../models/fauna.ts'
import {floraShape} from '../models/krainy.ts'
import type {Puffs} from '../puffs.ts'
import {WATER_LEVEL} from '../water.ts'
import {Kopie, lagodnie, los, miedzy, rekwizyt} from './kopie.ts'

/** To, co idzie po ziemi: powódź i lawina */

const KAFLI = 900
const DALEKO_OD_WODY = 4
const KACZEK = 4
const ROGI = [
  [0, 0],
  [0, 1],
  [1, 1],
  [0, 0],
  [1, 1],
  [1, 0]
] as const

interface Zalane extends Point {
  h: number
  /** Ile pól od rzeki: dalej woda jest płytsza i przychodzi później */
  far: number
}

/** Jedna tafla na całą powódź. Kafle mają wspólne rogi, więc nie widać między nimi szwów ani schodków. */
export class Powodz {
  readonly #scene: Scene
  readonly #material = worldMaterial({transparent: true, opacity: 0.78})
  readonly #kaczki: Mesh[]
  readonly #puffs: Puffs
  #tafla: Mesh | null = null
  /** Po jednym na każdy wierzchołek tafli */
  #rogi: Zalane[] = []
  /** Suche zwykle pola, na których pływają kaczki i pryska piana */
  #pola: Zalane[] = []
  #dla = 0
  #oslon = -1
  #piana = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.#kaczki = Array.from({length: KACZEK}, () => rekwizyt(scene, faunaShape('kaczka')))
  }

  /** Które pola zaleje: rzekę, jej brzegi, a za wałem nic */
  #policz(z: ZywiolTeraz, r: number): void {
    const woda: Point[] = []
    const R = Math.ceil(r) + 1
    const [cx, cy] = [Math.floor(z.x), Math.floor(z.y)]
    for (let i = -R - 4; i <= R + 4; i++)
      for (let k = -R - 4; k <= R + 4; k++) if (isWater(world.kind(cx + i, cy + k))) woda.push({x: cx + i + 0.5, y: cy + k + 0.5})
    const daleko = (x: number, y: number): number => {
      let far = Infinity
      for (const w of woda) far = Math.min(far, Math.hypot(w.x - x, w.y - y))
      // Przed workami woda opada, zamiast urywać się jak nożem uciął
      for (const o of z.oslony) far = Math.max(far, DALEKO_OD_WODY - Math.max(0, Math.hypot(o.x - x, o.y - y) - o.r) * 1.6)
      return far
    }
    const znane = new Map<number, Zalane>()
    const rog = (x: number, y: number): Zalane => {
      const key = tileKey(x, y)
      let q = znane.get(key)
      if (!q) {
        // Średnia z okolicy: woda nie kładzie się na każdej kępce, tylko zalewa dołki
        let h = 0
        for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) h += Math.max(WATER_LEVEL, world.ground(x + i * 0.8, y + k * 0.8))
        znane.set(key, (q = {x, y, h: h / 9, far: daleko(x, y)}))
      }
      return q
    }
    const kafle: {far: number; rogi: Zalane[]}[] = []
    this.#pola = []
    for (let i = -R; i <= R; i++)
      for (let k = -R; k <= R; k++) {
        const [x, y] = [cx + i, cy + k]
        if (i * i + k * k > r * r || ochronaNad(z, x + 0.5, y + 0.5)) continue
        const far = daleko(x + 0.5, y + 0.5)
        if (far > DALEKO_OD_WODY + 0.5) continue
        kafle.push({far, rogi: ROGI.map(([u, v]) => rog(x + u, y + v))})
        if (far > 0) this.#pola.push({x: x + 0.5, y: y + 0.5, h: world.ground(x + 0.5, y + 0.5), far})
      }
    kafle.sort((a, b) => a.far - b.far)
    kafle.length = Math.min(kafle.length, KAFLI)
    this.#pola.sort((a, b) => a.far - b.far)
    this.#rogi = kafle.flatMap(one => one.rogi)
    const s = new Shape().look({season: 'czysty', gloss: 0.85})
    // Nierówne wierzchołki tylko do policzenia światła: dzięki nim tafla mieni się jak prawdziwa rzeka
    const punkt = (q: Zalane): Vec => [q.x, los(q.x, q.y) * 0.16, q.y]
    for (let i = 0; i < this.#rogi.length; i += 3)
      s.tri(punkt(this.#rogi[i]!), punkt(this.#rogi[i + 1]!), punkt(this.#rogi[i + 2]!), los(i, 2) < 0.5 ? '#5a9bb0' : '#62a2b6')
    this.#wylej()
    this.#tafla = new Mesh(s.build(), this.#material)
    this.#tafla.frustumCulled = false
    this.#tafla.receiveShadow = true
    this.#scene.add(this.#tafla)
  }

  #wylej(): void {
    if (!this.#tafla) return
    this.#scene.remove(this.#tafla)
    this.#tafla.geometry.dispose()
    this.#tafla = null
  }

  update(f: Frame, z: ZywiolTeraz, r: number, sila: number): void {
    if (this.#dla !== z.id || this.#oslon !== z.oslony.length) {
      this.#dla = z.id
      this.#oslon = z.oslony.length
      this.#policz(z, r)
    }
    const s = f.now / 1000
    const at = this.#tafla!.geometry.getAttribute('position')
    for (let i = 0; i < this.#rogi.length; i++) {
      const q = this.#rogi[i]!
      // Poza zasięgiem wody tafla chowa się pod ziemię, więc brzeg wychodzi sam
      at.setY(i, q.h + Math.max(-0.3, this.#gleboko(q, sila)) + Math.sin(s * 1.9 + q.x * 0.7 + q.y * 0.5) * 0.03)
    }
    at.needsUpdate = true
    for (const [i, kaczka] of this.#kaczki.entries()) {
      const q = this.#pola[Math.floor(los(z.id, i) * Math.min(this.#pola.length, 60))]
      const gleboko = q ? this.#gleboko(q, sila) : 0
      kaczka.visible = gleboko > 0.1
      if (!q || !kaczka.visible) continue
      const a = s * 0.5 + i * 2
      kaczka.position.set(q.x + Math.cos(a) * 0.5, q.h + gleboko + Math.sin(s * 2.2 + i) * 0.02, q.y + Math.sin(a) * 0.5)
      kaczka.rotation.y = -a - Math.PI / 2
    }
    this.#piana += f.dt * 22 * sila
    for (; this.#piana > 1; this.#piana--) {
      const q = this.#pola[Math.floor(Math.random() * this.#pola.length)]
      const gleboko = q ? this.#gleboko(q, sila) : 0
      if (!q || gleboko <= 0) continue
      this.#puffs.add(q.x + Math.random() - 0.5, q.h + gleboko, q.y + Math.random() - 0.5, {
        color: Math.random() < 0.6 ? '#ffffff' : '#cfeaf5',
        size: 0.07,
        grow: 2,
        life: 0.9,
        vy: 0.35,
        fall: 0.8,
        drift: 0.1
      })
    }
    // O worki fala rozbija się na biało
    for (const o of z.oslony)
      if (sila > 0.4 && Math.random() < f.dt * 7)
        this.#puffs.burst(o.x, world.ground(o.x, o.y) + 0.15, o.y, 5, 0.9, ['#ffffff', '#cfeaf5'], {
          size: 0.09,
          grow: 1.4,
          vy: 1.8,
          fall: 5,
          life: 0.7
        })
  }
  #gleboko = (q: Zalane, sila: number): number => sila * 0.34 - (q.far / DALEKO_OD_WODY) * 0.44 - (1 - sila) * 0.1

  schowaj(): void {
    if (!this.#dla) return
    this.#dla = 0
    this.#pola = []
    this.#rogi = []
    this.#wylej()
    for (const k of this.#kaczki) k.visible = false
  }
}

const BRYL = 150
/** Skąd rusza śnieg i gdzie się zatrzymuje, w polach wzdłuż stoku, licząc od toru */
const OD = -8
const DO = 0.8
const SNIEG = new Color('#ffffff')
const SZARY = new Color('#dbe7f4')

export class Lawina {
  readonly #bryly: Kopie
  readonly #balwan: Mesh
  readonly #puffs: Puffs
  #chmura = 0
  #widac = false

  constructor(scene: Scene, puffs: Puffs) {
    this.#puffs = puffs
    this.#bryly = new Kopie(
      scene,
      new Shape().look({season: 'czysty'}).ico(0, 0, 0, 1, ['#ffffff', '#eef4fb', '#dce8f5'], {jag: 0.18}),
      BRYL,
      {cien: true}
    )
    this.#balwan = rekwizyt(scene, floraShape('balwan', 0))
  }

  update(f: Frame, z: ZywiolTeraz, ms: number): void {
    this.#widac = true
    const s = (f.time - z.start) / 1000
    const [c, n] = [Math.cos(z.kat), Math.sin(z.kat)]
    // Zjeżdża coraz szybciej i staje, a potem tylko leży i udaje krajobraz
    const t = Math.min(1, Math.max(0, s / 9.5))
    const plot = z.oslony.find(o => Math.hypot(o.x - z.x, o.y - z.y) <= o.r)
    const stoi = plot ? Math.min(-0.8, (plot.x - z.x) * c + (plot.y - z.y) * n - 0.5) : DO
    const czolo = miedzy(OD, stoi, t * t * (2 - t))
    const topi = 1 - lagodnie(ms / 1000 - 8, ms / 1000, s)
    this.#bryly.zacznij()
    for (let i = 0; i < BRYL; i++) {
      const [a, b] = [los(i, 1), los(i, 2)]
      const wzdluz = czolo - a * a * (t < 1 ? 5 : 2.6)
      const bok = (b - 0.5) * (3 + t * 3.4)
      const [x, y] = [z.x + c * wzdluz - n * bok, z.y + n * wzdluz + c * bok]
      const size = (0.14 + los(i, 3) * 0.26) * topi * Math.min(1, s * 1.5)
      if (size < 0.02) continue
      const skok = t < 1 ? Math.abs(Math.sin(s * 5 + i)) * 0.35 * t : 0
      this.#bryly.rzuc(x, world.ground(x, y) + size * 0.5 + skok, y, -n, 0.1, c, t < 1 ? s * 6 + i : i, size, i % 3 ? SNIEG : SZARY)
    }
    this.#bryly.koniec()
    // Bałwan jedzie na czele, bo nikt inny nie chciał
    const [bx, by] = [z.x + c * (czolo + 0.3), z.y + n * (czolo + 0.3)]
    this.#balwan.visible = topi > 0.1
    this.#balwan.position.set(bx, world.ground(bx, by) + (t < 1 ? 0.25 + Math.abs(Math.sin(s * 4)) * 0.2 : 0.16), by)
    this.#balwan.rotation.set(0, Math.PI / 2 - z.kat, t < 1 ? Math.sin(s * 5) * 0.25 : 0.12)
    if (t >= 1) return
    this.#chmura += f.dt * 55
    for (; this.#chmura > 1; this.#chmura--) {
      const bok = (Math.random() - 0.5) * (3 + t * 3.4)
      const [x, y] = [z.x + c * (czolo - Math.random() * 1.6) - n * bok, z.y + n * (czolo - Math.random() * 1.6) + c * bok]
      this.#puffs.add(x, world.ground(x, y) + 0.3, y, {
        color: Math.random() < 0.7 ? '#ffffff' : '#e3edf7',
        size: 0.3 + Math.random() * 0.25,
        grow: 2.6,
        life: 1.3,
        vx: c * 1.6,
        vz: n * 1.6,
        vy: 1.1,
        drift: 0.1
      })
    }
  }

  schowaj(): void {
    if (!this.#widac) return
    this.#widac = false
    this.#bryly.schowaj()
    this.#balwan.visible = false
  }
}
