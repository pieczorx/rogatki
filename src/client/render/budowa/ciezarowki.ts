import {type BufferGeometry, Matrix4, Quaternion, type Scene, Vector3} from 'three'
import {jedzie} from '../../../shared/budowy.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {carAt} from '../../../shared/drogi.ts'
import {DX, DY, SIDES} from '../../../shared/geo.ts'
import {ciezarowek, type Dostawa} from '../../../shared/surowce.ts'
import {isWater} from '../../../shared/worldgen.ts'
import {world} from '../../world.ts'
import {autoModelMid} from '../auta/index.ts'
import {env} from '../env.ts'
import {Kopie} from '../kopie.ts'
import {Shape} from '../kit.ts'
import {lamps} from '../lamps.ts'
import {ASPHALT} from '../models/nawierzchnie.ts'
import {slice} from '../przetnij.ts'
import {stos} from './sprzet.ts'

/**
 * Dostawy na oczach: serwer mówi tylko, o której towar jest na placu, a całą drogę przeglądarka liczy sama z tej godziny.
 * Dlatego każdy widzi tę samą ciężarówkę w tym samym miejscu, choć nikt jej nie przesyła.
 */

// --- Model ---

/** Skrzynia ładunkowa: od końca do kabiny */
const [TYL, KABINA] = [-0.46, 0.14]
const KOLO = 0.062
const KOLORY = ['#2f7fb8', '#c8452f', '#3f8f56', '#d99a22'] as const

const gotowe = new Map<string, Shape>()
/** Tu podmienia się model: przód w +X, koła na y = 0, środek w (0, 0). Towar widać na skrzyni. */
export function ciezarowkaZ(goods: Goods | null, nr = 0): Shape {
  const kolor = KOLORY[nr % KOLORY.length]!
  const klucz = `${goods} ${kolor}`
  const known = gotowe.get(klucz)
  if (known) return known
  const s = new Shape().look({season: 'czysty'})
  const tir = autoModelMid('tirowicz', kolor)
  let przod = -Infinity
  for (let i = 0; i < tir.position.length; i += 3) przod = Math.max(przod, tir.position[i]!)
  // Z tira zostaje sama kabina z przednią osią, a za nią płaska skrzynia, na której widać, co jedzie
  s.add(
    slice(tir, x => x, przod - 0.31, 99),
    0.45 - przod,
    0,
    0
  )
  const dl = KABINA - TYL
  s.box((TYL + KABINA) / 2, 0.075, 0, dl + 0.06, 0.035, 0.12, '#33353f', {bottom: true}).box(
    (TYL + KABINA) / 2,
    0.11,
    0,
    dl,
    0.025,
    0.3,
    '#8a5f3a',
    {bottom: true, top: '#b98a55'}
  )
  s.box(KABINA - 0.01, 0.135, 0, 0.02, 0.12, 0.3, kolor)
  for (const m of [-1, 1]) s.box((TYL + KABINA) / 2, 0.135, m * 0.146, dl, 0.035, 0.012, kolor)
  for (const x of [TYL + 0.1, TYL + 0.23])
    for (const m of [-1, 1]) s.barrel(x, KOLO, m * 0.125, KOLO, 0.05, '#24252c', {along: 'z', sides: 9, cap: '#c9ced6'})
  s.as({neon: 0.8}, q => {
    for (const m of [-1, 1]) q.box(TYL - 0.004, 0.1, m * 0.11, 0.01, 0.025, 0.04, '#e2352a')
  })
  if (goods) for (const x of [TYL + 0.15, KABINA - 0.17]) s.add(stos(goods), x, 0.135, 0, Math.PI / 2, 0.88)
  gotowe.set(klucz, s)
  return s
}

// --- Droga ---

interface Punkt {
  x: number
  z: number
}
interface Trasa {
  p: Punkt[]
  /** Droga od początku do każdego punktu */
  s: number[]
  /** Jedzie jezdnią, a nie przez trawę */
  ulica: boolean
}

/** Tak daleko od placu pojawia się ciężarówka */
const DALEKO = 24
/** Prawy pas: tyle od osi ulicy */
const PAS = 0.17
/** Pól na sekundę */
const TEMPO = 2.6
const STOI_MS = 3600
/** Tyle najwyżej widać z jednej dostawy, choćby przyjechało ich trzydzieści */
const NAJWYZEJ = 3
const ODSTEP = 1.35

const zDlugoscia = (p: Punkt[], ulica: boolean): Trasa => {
  const s = [0]
  for (let i = 1; i < p.length; i++) s.push(s[i - 1]! + Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z))
  return {p, s, ulica}
}

/** Pas po prawej stronie kolejnych pól */
function pasem(pola: readonly Punkt[]): Punkt[] {
  return pola.map((q, i) => {
    const [a, b] = [pola[Math.max(0, i - 1)]!, pola[Math.min(pola.length - 1, i + 1)]!]
    const [dx, dz] = [b.x - a.x, b.z - a.z]
    const l = Math.hypot(dx, dz) || 1
    return {x: q.x + 0.5 - (dz / l) * PAS, z: q.z + 0.5 + (dx / l) * PAS}
  })
}

export interface Miejsce {
  x: number
  y: number
  size: number
}

/** Trasa od placu ulicą w stronę, z której jedzie towar: tam i z powrotem to te same pola, tylko drugi pas */
export function ulicaDo(plac: Miejsce, skad: {x: number; y: number}): Punkt[] | null {
  const od = new Map<string, {x: number; z: number; far: number; przed: string | null}>()
  const kolej: string[] = []
  const dodaj = (x: number, z: number, far: number, przed: string | null): void => {
    const k = `${x},${z}`
    if (od.has(k) || !carAt(world, x, z)) return
    od.set(k, {x, z, far, przed})
    kolej.push(k)
  }
  const {x, y, size} = plac
  // Najpierw środek boku, żeby stanęła przy bramie, a nie na rogu
  for (const i of Array.from({length: size}, (_, k) => k).toSorted((a, b) => Math.abs(a - (size - 1) / 2) - Math.abs(b - (size - 1) / 2)))
    for (const [px, py] of [
      [x + i, y + size],
      [x + i, y - 1],
      [x + size, y + i],
      [x - 1, y + i]
    ] as const)
      dodaj(px, py, 0, null)
  if (!kolej.length) return null
  const [mx, my] = [x + size / 2, y + size / 2]
  const l = Math.hypot(skad.x - mx, skad.y - my) || 1
  let best: string | null = null
  let most = -Infinity
  for (let i = 0; i < kolej.length; i++) {
    const q = od.get(kolej[i]!)!
    // Im dalej od placu i im bliżej kierunku, z którego jedzie, tym lepszy początek
    const score = q.far + ((q.x - mx) * (skad.x - mx) + (q.z - my) * (skad.y - my)) / l
    if (score > most) [best, most] = [kolej[i]!, score]
    if (q.far < DALEKO) for (const d of SIDES) dodaj(q.x + DX[d], q.z + DY[d], q.far + 1, kolej[i]!)
  }
  const out: Punkt[] = []
  for (let k = best; k !== null; k = od.get(k)!.przed) out.push({x: od.get(k)!.x, z: od.get(k)!.z})
  return out.length > 1 ? out : null
}

/** Bez ulicy podjeżdża kawałek przez trawę, od strony, z której jedzie */
function przezTrawe(plac: Miejsce, skad: {x: number; y: number}): Punkt[] | null {
  const {x, y, size} = plac
  const m = Math.floor(size / 2)
  const [dx, dy] = [skad.x - x, skad.y - y]
  for (const d of SIDES.toSorted((a, b) => DX[b] * dx + DY[b] * dy - (DX[a] * dx + DY[a] * dy))) {
    const out: Punkt[] = []
    const [sx, sy] = [DX[d] ? (DX[d] > 0 ? x + size : x - 1) : x + m, DY[d] ? (DY[d] > 0 ? y + size : y - 1) : y + m]
    for (let i = 0; i < 6; i++) {
      const [px, py] = [sx + DX[d] * i, sy + DY[d] * i]
      if (world.blocked(px, py) || isWater(world.kind(px, py)) || world.rail(px, py)) break
      out.unshift({x: px, z: py})
    }
    if (out.length > 2) return out
  }
  return null
}

interface Kurs {
  goods: Goods[]
  aut: number
  tam: Trasa
  zPowrotem: Trasa
  przyjazd: number
  rozladowane: boolean
}

const klucz = (d: Dostawa): string => `${'magazyn' in d.skad ? d.skad.magazyn : 'h'} ${d.przyjazd}`

/** Miejsce i kąt na trasie; kąt bierze się z kawałka drogi, więc na zakręcie auto skręca płynnie */
function naTrasie(t: Trasa, s: number): {x: number; z: number; kat: number} {
  const w = (at: number): Punkt => {
    const u = Math.max(0, Math.min(t.s.at(-1)!, at))
    let i = 1
    while (i < t.s.length - 1 && t.s[i]! < u) i++
    const [a, b] = [t.p[i - 1]!, t.p[i]!]
    const k = (u - t.s[i - 1]!) / Math.max(0.001, t.s[i]! - t.s[i - 1]!)
    return {x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k}
  }
  const [a, b] = [w(s - 0.28), w(s + 0.28)]
  return {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, kat: Math.atan2(-(b.z - a.z), b.x - a.x)}
}

const UP = new Vector3(0, 1, 0)

export interface Zrzut {
  x: number
  z: number
  y: number
  d: Dostawa
}

export class Ciezarowki {
  readonly #scene: Scene
  readonly #kopie = new Map<string, Kopie>()
  readonly #kursy = new Map<string, Kurs | null>()
  readonly #m = new Matrix4()
  readonly #q = new Quaternion()
  readonly #at = new Vector3()
  readonly #size = new Vector3()
  /** Towar właśnie zjeżdża z ciężarówki */
  zrzut: (z: Zrzut) => void = () => undefined

  constructor(scene: Scene) {
    this.#scene = scene
  }

  #kurs(id: number, plac: Miejsce, razem: readonly Dostawa[]): Kurs | null {
    const d = razem[0]!
    const k = `${id} ${klucz(d)}`
    const known = this.#kursy.get(k)
    if (known !== undefined) return known
    const ulica = ulicaDo(plac, d)
    const pola = ulica ?? przezTrawe(plac, d)
    const kurs = pola && {
      goods: razem.toSorted((a, b) => b.n - a.n).map(q => q.goods),
      aut: Math.min(NAJWYZEJ, ciezarowek(razem.reduce((n, q) => n + q.n, 0))),
      tam: zDlugoscia(ulica ? pasem(pola) : pola.map(q => ({x: q.x + 0.5, z: q.z + 0.5})), !!ulica),
      zPowrotem: zDlugoscia(ulica ? pasem(pola.toReversed()) : pola.toReversed().map(q => ({x: q.x + 0.5, z: q.z + 0.5})), !!ulica),
      przyjazd: d.przyjazd,
      rozladowane: false
    }
    if (this.#kursy.size > 200) this.#kursy.clear()
    this.#kursy.set(k, kurs)
    return kurs
  }

  /** Dostawy jednego placu na tę klatkę */
  plac(id: number, plac: Miejsce, dostawy: readonly Dostawa[], time: number): void {
    const grupy = new Map<string, Dostawa[]>()
    for (const d of dostawy) {
      // Wyjeżdża spoza kadru parę sekund przed czasem, a znika chwilę po rozładunku
      if (!jedzie(d) || time < d.przyjazd - 20_000 || time > d.przyjazd + STOI_MS + 20_000) continue
      const k = klucz(d)
      grupy.set(k, [...(grupy.get(k) ?? []), d])
    }
    for (const razem of grupy.values()) {
      const kurs = this.#kurs(id, plac, razem)
      if (!kurs) continue
      for (let i = 0; i < kurs.aut; i++) this.#auto(kurs, i, time)
      if (time < kurs.przyjazd || kurs.rozladowane) continue
      kurs.rozladowane = true
      if (time > kurs.przyjazd + 1500) continue
      const q = naTrasie(kurs.tam, kurs.tam.s.at(-1)!)
      for (const d of razem) this.zrzut({x: q.x, z: q.z, y: world.ground(q.x, q.z), d})
    }
  }

  #auto({goods, tam, zPowrotem, przyjazd, aut}: Kurs, i: number, time: number): void {
    const dt = (time - przyjazd) / 1000
    const far = tam.s.at(-1)!
    const odjazd = STOI_MS / 1000 + (aut - 1 - i) * 0.5
    let q
    let skala = 1
    let pelna = true
    if (dt < odjazd) {
      // Hamuje na ostatnich polach; następne stają jedna za drugą
      const zostalo = Math.max(0, -dt) * TEMPO
      const s = far - i * ODSTEP - (zostalo < 2 ? (zostalo * zostalo) / 4 : zostalo - 1)
      if (s < 0) return
      q = naTrasie(tam, s)
      skala = Math.min(1, s / 0.8)
      pelna = dt < STOI_MS / 2000
    } else {
      const t = dt - odjazd
      const s = i * ODSTEP + (t < 1.5 ? t * t * 0.87 : t * TEMPO - 1.94)
      if (s > zPowrotem.s.at(-1)!) return
      q = naTrasie(zPowrotem, s)
      // Zawraca na miejscu, w trzy czwarte sekundy
      const obrot = Math.min(1, t / 0.9)
      if (obrot < 1) q.kat += Math.PI * (1 - obrot)
      skala = Math.min(1, (zPowrotem.s.at(-1)! - s) / 0.8)
      pelna = false
    }
    const co = pelna ? goods[i % goods.length]! : null
    const y = world.ground(q.x, q.z) + (tam.ulica ? ASPHALT : 0.01)
    this.#q.setFromAxisAngle(UP, q.kat)
    this.#kopia(co, i).add(this.#m.compose(this.#at.set(q.x, y, q.z), this.#q, this.#size.setScalar(Math.max(0.01, skala))))
    if (env.night.value <= 0.3) return
    const [x, z] = [q.x + Math.cos(q.kat) * 0.5, q.z - Math.sin(q.kat) * 0.5]
    lamps.flash({x, z, r: 2.4, color: '#ffe9b8', power: 1, angle: -q.kat, cone: 0.5})
  }

  #kopia(goods: Goods | null, i: number): Kopie {
    const k = `${goods} ${i % KOLORY.length}`
    let kopie = this.#kopie.get(k)
    if (!kopie) {
      const g: BufferGeometry = ciezarowkaZ(goods, i).build()
      this.#kopie.set(k, (kopie = new Kopie(this.#scene, g, 4)))
    }
    return kopie
  }

  flush(): void {
    for (const k of this.#kopie.values()) k.flush()
  }
}
