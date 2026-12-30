import {Matrix4} from 'three'
import {townRank} from '../../shared/balance.ts'
import {BUILDINGS} from '../../shared/catalog/buildings.ts'
import type {StopType} from '../../shared/catalog/przystanki.ts'
import {hash} from '../../shared/random.ts'
import type {CrossingCategory} from '../../shared/protocol.ts'
import type {Layer} from '../../shared/rail.ts'
import {Shape, shade} from '../render/kit.ts'
import {
  barrierArm,
  BARRIER_HEIGHT,
  BARRIERS,
  buildingShape,
  carShape,
  crossingShape,
  stationShape,
  treeShape
} from '../render/models/index.ts'
import {peg} from '../render/models/bits.ts'
import {nameBoards} from '../render/models/stations.ts'
import {PERON, TOP} from '../render/models/stations-czesci.ts'
import {NA_ZDJECIU, zapasNaZdjeciu} from '../render/models/zapas.ts'
import {NABRZEZE} from '../render/models/stations-woda.ts'

/**
 * Makietki do nagłówków paneli: prawdziwe modele ze świata, ustawione na kawałku dywanu jak na wystawie sklepowej.
 * Układ zależy tylko od podanych liczb, więc obrazek powstaje raz i czeka w pamięci zdjęć.
 */

const TRAWA = '#8fb552'
const ZIEMIA = '#a9835a'
export const nowy = (): Shape => new Shape().look({season: 'czysty'})

const STOPIEN: Record<Layer, number> = {rail: TOP, tram: PERON, bus: PERON, woda: NABRZEZE}

/** Ile miejsca zajmuje model w planie */
function obrys(s: Shape): {x0: number; x1: number; y1: number; z0: number; z1: number} {
  const o = {x0: Infinity, x1: -Infinity, y1: 0, z0: Infinity, z1: -Infinity}
  for (let i = 0; i < s.position.length; i += 3) {
    o.x0 = Math.min(o.x0, s.position[i]!)
    o.x1 = Math.max(o.x1, s.position[i]!)
    o.y1 = Math.max(o.y1, s.position[i + 1]!)
    o.z0 = Math.min(o.z0, s.position[i + 2]!)
    o.z1 = Math.max(o.z1, s.position[i + 2]!)
  }
  return o
}

/** Kawałek ziemi pod makietą; wierzch na y = 0 */
export function grunt(s: Shape, x: number, z: number, w: number, d: number, kolor = TRAWA): Shape {
  s.box(x, -0.34, z, w, 0.24, d, ZIEMIA, {bottom: true})
  return s.box(x, -0.1, z, w, 0.1, d, shade(kolor, 0.86), {top: kolor})
}

/** Tor wzdłuż X o środku w osi z */
export function tor(s: Shape, z: number, od: number, ile: number): Shape {
  s.box(od + ile / 2, 0, z, ile, 0.05, 0.62, '#b7ab9b', {taperZ: 0.8})
  for (let x = od + 0.12; x < od + ile - 0.05; x += 0.24) s.box(x, 0.045, z, 0.1, 0.035, 0.46, '#7c5838')
  s.look({season: 'czysty', gloss: 0.7})
  for (const strona of [-0.155, 0.155]) s.box(od + ile / 2, 0.075, z + strona, ile, 0.045, 0.04, '#c9d2de')
  return s.look({season: 'czysty'})
}

export const drzewo = (s: Shape, x: number, z: number, n: number, skala = 1): Shape =>
  s.add(treeShape(n % 3 ? 'lisciaste' : 'swierk', n), x, 0, z, n, skala)

const UBRANIA = ['#e2543c', '#2f78b7', '#45a772', '#8c6bb8', '#e9a52b', '#3a4152', '#d9789a', '#f4f1e8'] as const

const los = (seed: number, i: number, ile: number): number => (hash(seed, i, 3) >>> 0) % ile

/** Ziemia ma sięgać od brzegu do brzegu obrazka, a puste boki obsadzają drzewa. Zwraca połowę szerokości. */
function rozciagnij(s: Shape, szer: number, z: number, seed: number, kadr: number): number {
  const pol = Math.max(szer / 2 + 0.4, ((Math.max(1.3, obrys(s).y1) + 0.34) * kadr * 1.06) / 2)
  for (let i = 0; i < (pol - szer / 2) * 2.2; i++) {
    const daleko = szer / 2 + 0.35 + (i >> 1) * 0.85
    if (daleko < pol - 0.3) drzewo(s, i % 2 ? daleko : -daleko, z - los(seed, i, 5) * 0.2, los(seed, i, 9), 0.85)
  }
  return Math.max(pol, ((obrys(s).y1 + 0.34) * kadr * 1.06) / 2)
}

/** Jezdnia zamiast toru: autobus podjeżdża prawym krawężnikiem */
function jezdnia(s: Shape, pol: number, zatoka: boolean): void {
  s.box(0, 0, 0.12, pol * 2, 0.03, 0.82, '#5a6072')
  // Zatoka jest wcięta w chodnik, więc asfalt dochodzi do samej wiaty
  if (zatoka) s.box(0, 0, -0.5, Math.min(pol * 2, 5), 0.03, 0.44, '#646a7c')
  for (let x = -pol + 0.3; x < pol - 0.2; x += 0.7) s.box(x, 0.028, 0.02, 0.34, 0.008, 0.045, '#f4f1e8')
}

/** Woda aż do brzegu i trawa dopiero za nim */
function brzeg(s: Shape, pol: number, z0: number): void {
  const przed = Math.max(0.8, obrys(s).z1 + 0.06)
  s.box(0, -0.34, (przed - 0.5) / 2, pol * 2, 0.12, przed + 0.5, '#2f7f9f', {top: '#4fa6cb', bottom: true})
  for (let i = 0; i < 9; i++) s.box((i / 8 - 0.5) * pol * 1.9, -0.22, 0.05 + ((i * 7) % 5) * 0.15, 0.22, 0.006, 0.03, '#a9dcec')
  grunt(s, 0, (z0 - 0.62) / 2, pol * 2, -0.38 - z0)
}

/** Przystanek od strony, z której się wsiada, razem z torem albo jezdnią */
function zPeronem(kind: StopType, seed: number, nazwa?: string): Shape {
  const part = kind.layers[0] === 'tram' && !kind.deep ? 'jeden' : undefined
  const model = new Shape().add(stationShape(kind.id, seed, part))
  if (nazwa !== undefined) model.add(nameBoards(kind.id, seed, nazwa, part))
  // Pale i pływaki przystani sięgają dna, a makieta ma tylko wierzch wody
  for (let i = 1; i < model.position.length; i += 3) model.position[i] = Math.max(model.position[i]!, -0.32)
  return nowy().add(model, 0, 0, 0, Math.PI)
}

/** Przystanek z panelu: prawdziwa nazwa na tablicach i ludzie, którzy naprawdę czekają */
export function dworzec(kind: StopType, seed: number, nazwa: string, ludzi: number, kadr: number): Shape {
  const layer = kind.layers[0]!
  const s = zPeronem(kind, seed, nazwa)
  const {x0, x1, z0} = obrys(s)
  const pol = rozciagnij(s, Math.max(-x0, x1) * 2, Math.min(z0 + 0.3, -0.8), seed, kadr)
  if (layer === 'woda') brzeg(s, pol, z0 - 0.3)
  else grunt(s, 0, (z0 + 0.15) / 2, pol * 2, 0.95 - z0)
  if (layer === 'bus') jezdnia(s, pol, !!kind.zatoka)
  else if (layer !== 'woda') tor(s, 0, -pol, pol * 2)
  const krawedz = kind.zatoka ? -0.8 : layer === 'woda' ? -0.62 : -0.42
  for (let i = 0; i < ludzi; i++) {
    const h = hash(i, seed, 11) >>> 0
    // Złoty podział rozstawia ich wzdłuż krawędzi tak, że nikt nie stoi nikomu na głowie
    const x = (((i * 0.618 + 0.21) % 1) - 0.5) * (kind.long - 0.24)
    peg(s, x, STOPIEN[layer], krawedz - ((h >>> 4) % 5) * 0.02, 0.2 + (h % 4) * 0.014, UBRANIA[(h >>> 8) % UBRANIA.length]!)
  }
  return s
}

/** Przystanek z katalogu, na kawałku ziemi */
export function przystanek(kind: StopType, seed: number): Shape {
  const s = zPeronem(kind, seed)
  // Rampa bez towaru wygląda jak pusty peron
  const co = NA_ZDJECIU[kind.id]
  if (co) s.add(zapasNaZdjeciu(kind.id, co, 0.75, STOPIEN[kind.layers[0]!]), 0, 0, 0, Math.PI)
  const {z0} = obrys(s)
  const pol = kind.long / 2 + 0.25
  if (kind.layers[0] === 'woda') {
    brzeg(s, pol, z0 - 0.25)
    return s
  }
  grunt(s, 0, (Math.min(z0, -0.6) + 0.3) / 2, pol * 2, 0.8 - Math.min(z0, -0.6))
  if (kind.layers[0] === 'bus') jezdnia(s, pol, !!kind.zatoka)
  else tor(s, 0, -pol, pol * 2)
  return s
}

/** Skrzynia z towarem, w kolorze towaru */
export function skrzynia(kolor: string): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.8, 0.62, 0.8, kolor, {r: 0.05, top: shade(kolor, 1.16)})
  for (const x of [-0.3, 0.3]) s.box(x, 0.06, 0.4, 0.1, 0.5, 0.05, shade(kolor, 0.72))
  for (const z of [-0.3, 0.3]) s.box(0.4, 0.06, z, 0.05, 0.5, 0.1, shade(kolor, 0.72))
  s.box(0, 0.26, 0.4, 0.7, 0.1, 0.04, shade(kolor, 0.82))
  return s.box(0.4, 0.26, 0, 0.04, 0.1, 0.7, shade(kolor, 0.82))
}

/** Przejazd w stanie zamkniętym, z samochodem, który jeszcze się zastanawia */
export function przejazd(category: CrossingCategory, sign: boolean): Shape {
  const s = nowy()
  if (category !== 'W') {
    grunt(s, 0, 0, 1.9, 1.9)
    s.box(0, 0.005, 0, 0.62, 0.03, 1.9, '#5a6072')
    tor(s, 0, -0.95, 1.9)
    s.box(0, 0.05, 0, 0.62, 0.06, 0.5, '#8b8790')
  } else grunt(s, 0, 0, 1.9, 1.9)
  s.add(crossingShape(category, sign))
  for (const b of BARRIERS[category]) {
    s.place(barrierArm(b.length), new Matrix4().makeRotationY(b.turn).setPosition(b.x, BARRIER_HEIGHT, b.z))
  }
  return s
}

const PIERZEJA: readonly (readonly string[])[] = [
  ['.', 'dom', '.', 'dom', '.'],
  ['dom', 'dom', 'sklepik', 'dom', '.', 'dom'],
  ['dom', 'sklepik', 'kosciol', 'dom', 'poczta', 'dom'],
  ['kamienica', 'dom', 'ratusz', 'kamienica', 'barmleczny', 'kamienica'],
  ['kamienica', 'galeria', 'kamienica', 'ratusz', 'kamienica', 'szkola', 'kamienica'],
  ['kamienica', 'galeria', 'kamienica', 'ratusz', 'kamienica', 'muzeum', 'kamienica']
]
/** Wysokie domy stoją w głębi, więc są mniejsze i nie wychodzą z kadru */
const TLO: readonly (readonly string[])[] = [
  [],
  [],
  [],
  ['blok', 'blok'],
  ['blok', 'wiezowiec', 'blok', 'blok'],
  ['wiezowiec', 'biurowiec', 'wiezowiec', 'blok', 'wiezowiec']
]

/** Panorama miejscowości: im wyższa ranga, tym ciaśniej i wyżej */
export function panorama(ludnosc: number, seed: number, kadr: number): Shape {
  const s = nowy()
  const ranga = Math.min(townRank(ludnosc), PIERZEJA.length - 1)
  const domy = PIERZEJA[ranga]!
  const rozmiar = (id: string): number => BUILDINGS.get(id)?.size ?? 1
  const szer = domy.reduce((w, id) => w + rozmiar(id), 0)
  let x = -szer / 2
  for (const [i, id] of domy.entries()) {
    const r = rozmiar(id)
    if (id === '.') drzewo(s, x + 0.5, -0.5, los(seed, i, 9), 1.1)
    else s.add(buildingShape(id, los(seed, i, 97)), x + r / 2, 0, -r / 2)
    x += r
  }
  const tyl = TLO[ranga]!
  for (const [i, id] of tyl.entries()) {
    s.add(buildingShape(id, los(seed, i + 40, 97)), ((i + 0.5) / tyl.length - 0.5) * szer * 0.94, 0, -3, 0, 0.55)
  }

  const pol = rozciagnij(s, szer, -0.4, seed, kadr)
  grunt(s, 0, -0.55, pol * 2, 3.1)
  s.box(0, 0.005, 0.42, pol * 2, 0.02, 0.6, '#5a6072')
  for (let k = -pol + 0.2; k < pol - 0.2; k += 0.62) s.box(k, 0.026, 0.42, 0.26, 0.006, 0.04, '#f4f1e8')
  s.add(carShape(los(seed, 1, 6)), -szer * 0.2, 0.03, 0.56, Math.PI)
  if (ranga > 1) s.add(carShape(los(seed, 2, 6)), szer * 0.27, 0.03, 0.28)
  return s
}
