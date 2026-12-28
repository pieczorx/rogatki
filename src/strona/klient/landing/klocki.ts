import {CatmullRomCurve3, Matrix4, Mesh, Quaternion, type Scene, Vector3} from 'three'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {COUPLING} from '../../../shared/consist.ts'
import {hash, noise2} from '../../../shared/random.ts'
import {autoModel, wheelModel, wheelSpots} from '../../../client/render/auta/index.ts'
import {Batch, settle} from '../../../client/render/batch.ts'
import type {Actor, Doing} from '../../../client/render/chars/actor.ts'
import {seatOf} from '../../../client/render/chars/seating.ts'
import {Shape, type Vec, WORLD} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import type {Knot} from '../../../client/render/line.ts'
import type {Puffs} from '../../../client/render/puffs.ts'
import {drawBed, drawRails, drawSleepers, RAIL_LEVEL} from '../../../client/render/tracks.ts'
import {type Baked, bake} from '../../../client/render/vehicles/bryla.ts'
import {type Fleet, STATE} from '../../../client/render/vehicles/fleet.ts'
import {vehicleSections} from '../../../client/render/vehicles/index.ts'

const {sin, cos, abs, max, min, PI, hypot, floor} = Math

export const los = (a: number, b: number, c = 0): number => hash(a, b, c) / 0x100000000
/** 0 poniżej `a`, 1 powyżej `b`, gładko pomiędzy */
export const gladko = (a: number, b: number, v: number): number => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const max0 = (v: number): number => max(0, v)
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
export const mixV = (a: Vec, b: Vec, t: number): Vec => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
/** Wyskakuje ponad cel i wraca, jak zabawka postawiona na stole */
export const sprezyna = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2)

export function bryla(shape: Shape, cien = true): Mesh {
  const mesh = new Mesh(shape.build(), WORLD)
  mesh.castShadow = cien
  mesh.receiveShadow = true
  return mesh
}

/** Skleja nieruchome rzeczy w jedną siatkę */
export function sklej(scene: Scene, things: Batch, cien = true): void {
  for (const geometry of things.pieces()) {
    const mesh = settle(new Mesh(geometry, WORLD))
    mesh.castShadow = cien
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}

// --- Tory ---

/** Łamana z punktów (x, z) jako linia toru; prostopadłe liczone z sąsiadów */
export const linia = (punkty: readonly (readonly [number, number])[], y = 0): Knot[] =>
  punkty.map(([x, z], i) => {
    const a = punkty[max(0, i - 1)]!
    const b = punkty[min(punkty.length - 1, i + 1)]!
    const l = hypot(b[0] - a[0], b[1] - a[1])
    return {x, y, z, nx: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l}
  })

export function tor(things: Batch, line: readonly Knot[], beton = true, nasyp = 0.2): void {
  const s = new Shape()
  drawBed(s, line, nasyp)
  drawSleepers({s, put: (shape, x, y, z, turn, scale) => things.add(shape, x, y, z, turn, scale)}, line, beton, 5)
  drawRails(s, line)
  things.add(s, 0, 0, 0)
}

/** Prosta droga wzdłuż X albo Z z krawężnikiem i przerywaną linią */
export function droga(
  s: Shape,
  wzdluz: 'x' | 'z',
  srodek: number,
  od: number,
  dokad: number,
  o: {pol?: number; chodnik?: number; linie?: boolean; barwa?: string; y?: number} = {}
): void {
  const {pol = 0.3, chodnik = 0.12, linie = true, barwa = '#5f616d', y = 0} = o
  const pas = (a: number, b: number, c: number, d: number, up: number, color: string): void => {
    if (wzdluz === 'z') s.quad([a, y + up, d], [b, y + up, d], [b, y + up, c], [a, y + up, c], color)
    else s.quad([c, y + up, b], [d, y + up, b], [d, y + up, a], [c, y + up, a], color)
  }
  s.look({season: 'odsniezany'})
  pas(srodek - pol, srodek + pol, od, dokad, 0.032, barwa)
  if (chodnik)
    for (const k of [-1, 1]) {
      const [a, b] = k > 0 ? [srodek + pol, srodek + pol + chodnik] : [srodek - pol - chodnik, srodek - pol]
      pas(a, b, od, dokad, 0.055, '#cdc6ba')
      // Lico krawężnika
      const x = srodek + k * pol
      const [p, q] = k > 0 === (wzdluz === 'z') ? [od, dokad] : [dokad, od]
      if (wzdluz === 'z') s.quad([x, y + 0.03, p], [x, y + 0.03, q], [x, y + 0.055, q], [x, y + 0.055, p], '#a9a398')
      else s.quad([p, y + 0.03, x], [q, y + 0.03, x], [q, y + 0.055, x], [p, y + 0.055, x], '#a9a398')
    }
  if (linie) for (let v = od + 0.2; v < dokad - 0.2; v += 0.62) pas(srodek - 0.014, srodek + 0.014, v, v + 0.22, 0.037, '#f4f0e4')
  s.look()
}

// --- Grunt ---

export interface Kolory {
  trawa: readonly string[]
  skala?: readonly string[]
  szczyt?: readonly string[]
  /** Od jakiej wysokości zaczyna się skała i śnieg */
  progi?: readonly [number, number]
  season?: 'trawa' | 'czysty'
}
export const LAKA: Kolory = {trawa: ['#83b34a', '#8aba4f', '#7cab46', '#91c057']}

/** Siatka gruntu z trójkątów o losowo przesuniętych rogach: gęsta blisko środka, rzadka na horyzoncie */
export function grunt(
  wysokosc: (x: number, z: number) => number,
  x: readonly [number, number],
  z: readonly [number, number],
  srodek: readonly [number, number],
  kolory: (x: number, z: number, h: number) => Kolory,
  oczko = 0.7
): Shape {
  const s = new Shape()
  const os = (od: number, dokad: number, c: number): number[] => {
    const out = [c]
    for (let v = c, k = oczko; v < dokad; k = oczko * (1 + (v - c) * 0.075)) out.push((v += k))
    for (let v = c, k = oczko; v > od; k = oczko * (1 + (c - v) * 0.075)) out.push((v -= k))
    return out.sort((a, b) => a - b)
  }
  const [xs, zs] = [os(x[0], x[1], srodek[0]), os(z[0], z[1], srodek[1])]
  const w = xs.length
  const punkty: Vec[] = []
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < w; i++) {
      const luz = min((xs[i + 1] ?? xs[i]! + 1) - xs[i]!, (zs[j + 1] ?? zs[j]! + 1) - zs[j]!) * 0.32
      const [px, pz] = [xs[i]! + (los(i, j, 1) - 0.5) * luz, zs[j]! + (los(i, j, 2) - 0.5) * luz]
      punkty.push([px, wysokosc(px, pz) - 0.012, pz])
    }
  const trojkat = (a: Vec, b: Vec, c: Vec, h: number): void => {
    const y = (a[1] + b[1] + c[1]) / 3
    const k = kolory((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3, y)
    const [skala, szczyt] = k.progi ?? [Infinity, Infinity]
    const lista = y > szczyt ? k.szczyt! : y > skala ? k.skala! : k.trawa
    s.look({season: lista === k.trawa ? (k.season ?? 'trawa') : 'czysty', hue: h & 31})
    s.tri(a, b, c, lista[h % lista.length]!)
  }
  for (let j = 1; j < zs.length; j++)
    for (let i = 1; i < w; i++) {
      const [a, b, c, d] = [punkty[(j - 1) * w + i - 1]!, punkty[j * w + i - 1]!, punkty[j * w + i]!, punkty[(j - 1) * w + i]!]
      const h = hash(i, j, 3)
      if (h & 1) {
        trojkat(a, b, c, h >>> 4)
        trojkat(a, c, d, h >>> 9)
      } else {
        trojkat(a, b, d, h >>> 4)
        trojkat(b, c, d, h >>> 9)
      }
    }
  return s.look()
}

const szum = noise2(11)
export {szum}

/** Kłębiasta chmura z kanciastych brył */
export function chmura(seed: number, blask = 0.14, barwy = ['#f7f9fc', '#eaf0f7', '#ffffff']): Shape {
  const s = new Shape().look({season: 'czysty', neon: blask})
  const n = 4 + (seed % 3)
  for (let k = 0; k < n; k++) {
    const r = (k ? 0.5 : 0.85) + los(seed, k, 8) * 0.32
    s.ico((k - n / 2) * 0.74 + los(seed, k, 1) * 0.3, k % 2 ? 0.05 : 0.2, (los(seed, k, 2) - 0.5) * 0.7, r, barwy, {
      detail: 1,
      jag: 0.12,
      squash: 0.7,
      seed: seed * 9 + k,
      flat: 0.32
    })
  }
  return s
}

// --- Pociąg ---

const obrot = new Quaternion()
const miejsce = new Vector3()
const JEDEN = new Vector3(1, 1, 1)
const upieczone = new Map<string, Baked>()

interface Czlon {
  model: Baked
  za: number
  dlugosc: number
  matrix: Matrix4
  stan: Float32Array
}

/** Punkt toru w odległości `s` od początku i kierunek jazdy (0 = +X, π/2 = +Z) */
export type Trasa = (s: number) => {x: number; y: number; z: number; kat: number}

/** Trasa po linii toru; poza końcami jedzie dalej prosto. `zero` to punkt linii, od którego liczy się `s`. */
export function trasa(line: readonly Knot[], zero = 0): Trasa {
  const dale = [0]
  for (let i = 1; i < line.length; i++) dale.push(dale[i - 1]! + hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z))
  return s => {
    const d = s + zero
    let i = 1
    while (i < line.length - 1 && dale[i]! < d) i++
    const [a, b] = [line[i - 1]!, line[i]!]
    const t = (d - dale[i - 1]!) / (dale[i]! - dale[i - 1]!)
    const k = max(0, min(1, t))
    return {x: mix(a.x, b.x, t), y: mix(a.y, b.y, k), z: mix(a.z, b.z, t), kat: Math.atan2(-mix(a.nx, b.nx, k), mix(a.nz, b.nz, k))}
  }
}

/** Gładka krzywa przez punkty (x, z), pocięta co `krok` */
export function krzywa(punkty: readonly (readonly [number, number])[], krok = 0.4): [number, number][] {
  const c = new CatmullRomCurve3(
    punkty.map(([x, z]) => new Vector3(x, 0, z)),
    false,
    'centripetal'
  )
  return c.getSpacedPoints(Math.ceil(c.getLength() / krok)).map(p => [p.x, p.z])
}

/** Skład z prawdziwych modeli gry: koła się kręcą, wiązary chodzą, lampy świecą */
export class Pociag {
  readonly #czlony: Czlon[] = []
  readonly #sklad: readonly {type: string}[]
  readonly dlugosc: number
  readonly dym: boolean
  #dymi = 0
  #numer: number

  constructor(sklad: readonly string[], numer = 1) {
    this.#sklad = sklad.map(type => ({type}))
    let za = 0
    for (const [n, id] of sklad.entries()) {
      const v = vehicle(id)
      if (n) za += COUPLING
      for (let i = 0; i < v.look.sections; i++) {
        const klucz = `${id}|${i}`
        let model = upieczone.get(klucz)
        if (!model) upieczone.set(klucz, (model = bake(vehicleSections(v)[i]!)))
        this.#czlony.push({model, za: za + v.look.length / 2, dlugosc: v.look.length, matrix: new Matrix4(), stan: new Float32Array(STATE)})
        za += v.look.length
      }
    }
    this.dlugosc = za
    this.#numer = numer
    this.dym = vehicle(sklad[0]!).traction === 'para'
  }

  /** Ustawia skład czołem w punkcie `s` trasy; `s` rośnie w stronę jazdy */
  rysuj(fleet: Fleet, trasa: Trasa, s: number, o: {pelny?: number; trzesie?: number; swiatla?: boolean; czas?: number} = {}): void {
    const {pelny = 0.7, trzesie = 0, swiatla = true, czas = 0} = o
    this.#czlony.forEach((c, i) => {
      const polowa = c.dlugosc * 0.31
      const [a, b] = [trasa(s - c.za + polowa), trasa(s - c.za - polowa)]
      const kat = Math.atan2(b.z - a.z, a.x - b.x)
      const buja = sin(czas * 5.9 + c.za * 2.2) * 0.012
      obrot.set(sin(buja / 2) * cos(kat / 2), sin(kat / 2) * cos(buja / 2), -sin(kat / 2) * sin(buja / 2), cos(kat / 2) * cos(buja / 2))
      miejsce.set((a.x + b.x) / 2, (a.y + b.y) / 2 + RAIL_LEVEL, (a.z + b.z) / 2)
      c.matrix.compose(miejsce, obrot, JEDEN)
      this.#stan(c, i, s, pelny, trzesie, swiatla)
      let luk = (a.kat - b.kat) % (PI * 2)
      if (abs(luk) > PI) luk -= Math.sign(luk) * PI * 2
      c.stan[8] = luk / (2 * polowa)
      c.stan[9] = polowa ** 2
      fleet.put(c.model, c.matrix, c.stan, 0)
    })
  }

  #stan(c: Czlon, i: number, s: number, pelny: number, trzesie: number, swiatla: boolean): void {
    const {stan} = c
    const ostatni = this.#czlony.length - 1
    stan[0] = s
    stan[1] = (swiatla && i === 0 ? 1 : 0) + (swiatla && i === ostatni ? 8 : 0) + 16 * this.#numer
    stan[2] = 0
    stan[3] = pelny + (i === 0 ? 2 : 0)
    stan[4] = 0
    stan[5] = 0
    stan[6] = 1
    stan[7] = trzesie
  }

  /** Sadza kogoś na odkrytej drezynie, tak samo jak w grze. Wołać po `rysuj`, bo bierze miejsce i drogę z tej klatki. */
  posadz(actor: Actor, d: Doing, miejsce: number, predkosc: number): void {
    const c = this.#czlony[0]!
    actor.board(d, seatOf(this.#sklad, miejsce), c.matrix, c.stan[0]!, predkosc)
  }

  /** Każdy człon tam, gdzie wskaże `gdzie`: do kraksy, w której nic już nie trzyma się szyn */
  luzem(fleet: Fleet, s: number, gdzie: (i: number, za: number, dlugosc: number, m: Matrix4) => number): void {
    this.#czlony.forEach((c, i) => {
      const sadza = gdzie(i, c.za, c.dlugosc, c.matrix)
      this.#stan(c, i, s, 0.7, 0, true)
      c.stan[4] = sadza
      c.stan[8] = c.stan[9] = 0
      fleet.put(c.model, c.matrix, c.stan, 0)
    })
  }

  /** Dym z komina i para z cylindrów */
  dymi(puffs: Puffs, dt: number, predkosc: number, co = 0.11): void {
    this.#dymi += dt
    if (!this.dym || this.#dymi < co) return
    this.#dymi = 0
    const c = this.#czlony[0]!
    const naprzod = new Vector3(1, 0, 0).applyQuaternion(obrot.setFromRotationMatrix(c.matrix))
    for (const m of c.model.marks) {
      if (m.kind !== 'komin' && m.kind !== 'cylinder') continue
      const p = miejsce.set(...m.at).applyMatrix4(c.matrix)
      if (m.kind === 'komin')
        puffs.add(p.x, p.y, p.z, {
          color: ['#f6f3ee', '#e6e2de', '#d6d2d0'][floor(Math.random() * 3)]!,
          size: 0.13 + Math.random() * 0.06,
          grow: 3.6,
          life: 2.6 + Math.random(),
          vx: naprzod.x * predkosc * 0.35,
          vy: 1.15 + Math.random() * 0.3,
          vz: naprzod.z * predkosc * 0.35
        })
      else if (Math.random() < 0.5)
        puffs.add(p.x, p.y, p.z, {
          color: '#ffffff',
          size: 0.06,
          grow: 3.2,
          life: 0.7,
          vx: naprzod.x * 0.2,
          vy: 0.12,
          vz: (Math.random() - 0.5) * 1.2
        })
    }
  }

  /** Snop reflektora przed czołem, widoczny po zmroku */
  reflektor(): Lamp {
    const c = this.#czlony[0]!
    const p = miejsce.set(c.dlugosc / 2, 0.3, 0).applyMatrix4(c.matrix)
    return {x: p.x, z: p.z, r: 7, color: '#ffe9b8', power: 2.6, angle: Math.atan2(c.matrix.elements[2]!, c.matrix.elements[0]!), cone: 0.42}
  }
}

// --- Auto ---

/** Auto gry z osobnymi kołami, żeby się kręciły */
export class Auto {
  readonly mesh: Mesh
  readonly #kola: Mesh[] = []
  readonly #r: number

  constructor(scene: Scene, id: string, kolor: string) {
    this.mesh = bryla(autoModel(id, kolor, false))
    const kolo = wheelModel(id).build()
    this.#r = wheelSpots(id)[0]!.r
    for (const w of wheelSpots(id)) {
      const m = new Mesh(kolo, WORLD)
      m.castShadow = m.receiveShadow = true
      m.position.set(w.x, w.y, w.z)
      m.rotation.order = 'YXZ'
      m.rotation.y = w.z < 0 ? PI : 0
      this.mesh.add(m)
      this.#kola.push(m)
    }
    scene.add(this.mesh)
  }

  /** `kat` 0 = w stronę +X, rośnie w lewo; `droga` obraca koła */
  ustaw(x: number, y: number, z: number, kat: number, droga: number, przechyl = 0, wahanie = 0): void {
    this.mesh.position.set(x, y, z)
    this.mesh.rotation.set(wahanie, kat, przechyl, 'YZX')
    this.#kola.forEach(k => (k.rotation.z = ((k.rotation.y ? 1 : -1) * droga) / this.#r))
  }
}
