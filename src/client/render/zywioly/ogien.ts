import {Mesh, type Scene} from 'three'
import type {BuildingInfo} from '../../../shared/protocol.ts'
import {DX, DY, type Point, SIDES} from '../../../shared/geo.ts'
import {WOZ} from '../../../shared/zywioly.ts'
import {world} from '../../world.ts'
import {autoModel} from '../auta/index.ts'
import type {Frame} from '../diorama.ts'
import {Shape, WORLD} from '../kit.ts'
import {type Lamp, lamps} from '../lamps.ts'
import {carShape} from '../models/cars.ts'
import type {Puffs} from '../puffs.ts'
import {type Dach, dach, Kopie, lagodnie, los, rekwizyt} from './kopie.ts'

const MOST = 190
const WODA = ['#e8f6fd', '#a9d9ef', '#7cc4e0'] as const
const CZARNY = ['#2a2829', '#3b3839', '#1e1c1d'] as const
const JASNY = ['#d9dbdf', '#b9bcc2'] as const

/** Trójkątny płomień z jasnym sercem, wysoki na jeden */
const plomien = (): Shape => {
  const s = new Shape().look({season: 'czysty', neon: 1, hue: 31})
  s.lathe(
    0,
    0,
    0,
    [
      [0.14, 0],
      [0.33, 0.26],
      [0.2, 0.6],
      [0, 1]
    ],
    ['#f2541b', '#ff7a1f', '#ff9d2e'],
    6
  )
  return s.lathe(
    0,
    0.02,
    0.1,
    [
      [0.1, 0],
      [0.24, 0.2],
      [0, 0.66]
    ],
    ['#ffc93f', '#ffe88a'],
    5
  )
}

/** Z ilu do skąd leci woda */
interface Sikawka {
  x: number
  y: number
  z: number
}

const randomOf = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!

/** Pożary domów i Tesluni: płomienie, dym, a gdy ktoś pomaga, także wóz i woda */
export class Ogien {
  readonly #puffs: Puffs
  readonly #scene: Scene
  readonly #plomienie: Kopie
  readonly #woz: Mesh
  readonly #lampy = new Map<number, Lamp>()
  /** Okopcone auta mieszkańców, według numeru pożaru */
  readonly #auta = new Map<number, Mesh>()
  readonly #zrodla = new Map<number, Sikawka & {woz: boolean; kat: number}>()
  #dom: {id: number; dach: Dach} | null = null
  #dym = 0
  #woda = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    this.#plomienie = new Kopie(scene, plomien(), MOST)
    this.#woz = rekwizyt(scene, autoModel(WOZ.type, '#c8281e'))
  }

  zacznij(f: Frame): void {
    this.#plomienie.zacznij()
    this.#woz.visible = false
    this.#dym += f.dt
    this.#woda += f.dt
  }

  koniec(): void {
    this.#plomienie.koniec()
    if (this.#dym > 0.07) this.#dym = 0
    if (this.#woda > 0.03) this.#woda = 0
  }

  #jezyk(x: number, y: number, z: number, size: number, n: number, s: number): void {
    const k = 0.72 + 0.28 * Math.sin(s * (9 + los(n) * 6) + n * 2.1) + 0.14 * Math.sin(s * 23 + n)
    this.#plomienie.daj(x, y, z, s * (los(n, 2) - 0.5) * 3 + n, size * (0.85 + 0.2 * Math.sin(s * 7 + n)), size * 1.5 * k)
  }

  #swiatlo(id: number, x: number, z: number, r: number, s: number): void {
    let lampa = this.#lampy.get(id)
    if (!lampa) this.#lampy.set(id, (lampa = {x, z, r, color: '#ff8a2e', power: 1.6, own: true}))
    lampa.x = x
    lampa.z = z
    lampa.power = 1.5 + 0.4 * Math.sin(s * 11 + id) * Math.sin(s * 6.3)
    lamps.flash(lampa)
  }

  /** `sila` 0–1: od pierwszego dymu do płomieni po dach i z powrotem */
  dom(f: Frame, b: BuildingInfo, sila: number): void {
    const {x, z, grunt, size, szczyt, nad} = this.#dach(b)
    const s = f.now / 1000
    const n = Math.min(64, Math.round(13 * size * (1 + Math.min(2, (szczyt - grunt) / 3))))
    for (let i = 0; i < n; i++) {
      const wielki = (0.42 + los(i, 7) * 0.5) * sila * Math.sqrt(size)
      if (wielki < 0.05) continue
      const [u, v] = [(los(b.id, i) - 0.5) * size * 0.84, (los(i, b.id) - 0.5) * size * 0.84]
      if (i % 2 === 0) {
        this.#jezyk(x + u, nad(u, v) - 0.06, z + v, wielki, i + b.id, s)
        continue
      }
      // Druga połowa wychodzi oknami, na wysokości, na której ta ściana naprawdę jest
      const strona = los(i, 4) < 0.5 ? -1 : 1
      const [p, q] = i % 4 === 1 ? [strona * size * 0.44, v] : [u, strona * size * 0.44]
      const h = grunt + (0.2 + los(i, 8) * 0.62) * (nad(p, q) - grunt)
      this.#jezyk(x + p * 1.08, h, z + q * 1.08, wielki * 0.6, i + b.id, s)
    }
    this.#swiatlo(b.id, x, z, 4 + size * 1.6, s)
    if (this.#dym > 0.07) this.#kopci(x, nad(0, 0), z, size * 0.5, 0.3 + sila * 0.34)
  }

  /** Pali się najwyżej jeden dom naraz, więc jego dach wystarczy zmierzyć raz */
  #dach(b: BuildingInfo): Dach {
    if (this.#dom?.id !== b.id) this.#dom = {id: b.id, dach: dach(b)}
    return this.#dom.dach
  }

  #kopci(x: number, y: number, z: number, szer: number, size: number): void {
    const [u, v] = [(Math.random() - 0.5) * szer, (Math.random() - 0.5) * szer]
    this.#puffs.add(x + u, y + 0.2, z + v, {color: randomOf(CZARNY), size, grow: 3, life: 3, vy: 1.7, drift: 0.35})
    if (Math.random() < 0.55)
      this.#puffs.add(x + u, y, z + v, {
        kind: 'iskra',
        color: '#ffb347',
        size: 0.05,
        life: 1.4,
        vx: (Math.random() - 0.5) * 1.6,
        vz: (Math.random() - 0.5) * 1.6,
        vy: 2.4 + Math.random() * 1.6
      })
  }

  /** Auto na prąd: płomienie wychodzą spod podłogi, bo tam jest bateria */
  auto(f: Frame, id: number, at: Point & {h: number; kat: number}, faza: 'pali' | 'dymi', pomoc: boolean): void {
    const s = f.now / 1000
    const [c, n] = [Math.cos(at.kat), Math.sin(at.kat)]
    if (faza === 'pali') {
      for (let i = 0; i < 11; i++) {
        const [wzdluz, bok] = [(los(i, id) - 0.5) * 0.62, (los(id, i) - 0.5) * 0.34]
        const up = i % 3 === 0 ? 0.2 : 0.04
        this.#jezyk(at.x + c * wzdluz - n * bok, at.h + up, at.y + n * wzdluz + c * bok, 0.2 + los(i, 3) * 0.24, i + id, s)
      }
      this.#swiatlo(-id, at.x, at.y, 5, s)
      if (this.#dym > 0.07) this.#kopci(at.x, at.h + 0.3, at.y, 0.3, 0.24)
    } else if (this.#dym > 0.07)
      // Wygląda na koniec. Wszyscy odchodzą. Bateria jeszcze myśli.
      this.#puffs.add(at.x, at.h + 0.25, at.y, {color: randomOf(JASNY), size: 0.15, grow: 3, life: 2.4, vy: 0.9})
    if (pomoc && faza === 'pali') this.leje(f, id, at.x, at.h + 0.2, at.y, null)
  }

  /** Auto mieszkańca, które serwer zna tylko jako pożar */
  wrak(id: number, variant: number, x: number, h: number, y: number, kat: number): void {
    let mesh = this.#auta.get(id)
    if (!mesh) {
      mesh = new Mesh(new Shape().add(carShape(variant), 0, 0, 0, 0, 1, 0.16).build(), WORLD)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.position.set(x, h, y)
      mesh.rotation.y = -kat
      this.#auta.set(id, mesh)
      this.#scene.add(mesh)
    }
  }

  /** Zostawia tylko te auta mieszkańców, które jeszcze się palą; oddaje te, które właśnie zgasły */
  sprzatnij(pali: ReadonlySet<number>): Point[] {
    const zgasly: Point[] = []
    for (const [id, mesh] of this.#auta) {
      if (pali.has(id)) continue
      zgasly.push({x: mesh.position.x, y: mesh.position.z})
      this.#scene.remove(mesh)
      mesh.geometry.dispose()
      this.#auta.delete(id)
      this.#zrodla.delete(id)
    }
    return zgasly
  }

  /** Woda leci z hydrantu albo z wozu, który stanął przy najbliższej ulicy */
  leje(f: Frame, id: number, x: number, y: number, z: number, hydrant: Point | null): void {
    let skad = this.#zrodla.get(id)
    if (!skad) this.#zrodla.set(id, (skad = this.#skad(x, z, hydrant)))
    if (skad.woz) {
      this.#woz.visible = true
      this.#woz.position.set(skad.x, skad.y, skad.z)
      this.#woz.rotation.y = -skad.kat
      const niebieska = Math.floor(f.now / 180) % 2 === 0
      lamps.flash({x: skad.x, z: skad.z, r: 3.5, color: niebieska ? '#3f7dff' : '#ff3b28', power: 1.4})
    }
    if (this.#woda < 0.03) return
    const od = skad.y + (skad.woz ? 0.46 : 0.18)
    const czas = 0.55 + Math.hypot(x - skad.x, z - skad.z) * 0.09
    for (let i = 0; i < 3; i++) {
      const [u, v] = [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5]
      const G = 9
      this.#puffs.add(skad.x, od, skad.z, {
        color: randomOf(WODA),
        size: 0.05 + Math.random() * 0.03,
        grow: 2.4,
        life: czas,
        vx: (x + u - skad.x) / czas,
        vz: (z + v - skad.z) / czas,
        vy: (y - od) / czas + (G * czas) / 2,
        fall: G,
        drift: 0
      })
    }
    if (Math.random() < 0.5)
      this.#puffs.add(x + (Math.random() - 0.5) * 0.8, y, z + (Math.random() - 0.5) * 0.8, {
        color: '#f2f6f9',
        size: 0.18,
        grow: 3,
        life: 1.3,
        vy: 1.3
      })
  }

  zapomnij(id: number): void {
    this.#zrodla.delete(id)
    this.#lampy.delete(id)
  }

  #skad(x: number, z: number, hydrant: Point | null): Sikawka & {woz: boolean; kat: number} {
    if (hydrant) return {x: hydrant.x, z: hydrant.y, y: world.ground(hydrant.x, hydrant.y), woz: false, kat: 0}
    for (const a of world.autos.values())
      if (a.info.type === WOZ.type && Math.hypot(a.x - x, a.y - z) <= WOZ.r)
        return {x: a.x, z: a.y, y: world.ground(a.x, a.y) + 0.1, woz: false, kat: 0}
    for (const o of world.ozdoby.values())
      if (o.type === 'hydrant' && Math.hypot(o.x - x, o.y - z) <= 8) return {x: o.x, z: o.y, y: world.ground(o.x, o.y), woz: false, kat: 0}
    let best: (Point & {kat: number}) | null = null
    let near = Infinity
    for (let i = -6; i <= 6; i++)
      for (let k = -6; k <= 6; k++) {
        const [tx, ty] = [Math.floor(x) + i, Math.floor(z) + k]
        const far = Math.hypot(tx + 0.5 - x, ty + 0.5 - z)
        if (far >= near || far < 1.6 || !world.road(tx, ty) || world.rail(tx, ty)) continue
        const d = SIDES.find(one => world.road(tx + DX[one], ty + DY[one])) ?? 2
        near = far
        best = {x: tx + 0.5, y: ty + 0.5, kat: Math.atan2(DY[d], DX[d])}
      }
    best ??= {x: x + 2.4, y: z + 1.6, kat: 0}
    return {x: best.x, z: best.y, y: world.ground(best.x, best.y) + 0.03, woz: true, kat: best.kat}
  }
}

/** Jak mocno pali się dom w tej chwili zjawiska; ugaszony przez straż gaśnie w pół minuty */
export function silaPozaru(s: number, ms: number, chroniony: boolean): number {
  if (chroniony) return lagodnie(0, 6, s) * (1 - lagodnie(18, 34, s)) * 0.6
  return lagodnie(0, 14, s) * (1 - lagodnie(ms / 1000 - 25, ms / 1000, s))
}
