import {Matrix4, Vector3} from 'three'
import {statekType} from '../../shared/catalog/statki.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import type {Resource} from '../../shared/worldgen.ts'
import {shade, Shape, type Vec} from '../render/kit.ts'
import {
  BARRIER_HEIGHT,
  BARRIERS,
  barrierArm,
  buildingShape,
  carShape,
  crossingShape,
  depositShape,
  stationShape
} from '../render/models/index.ts'
import {peg} from '../render/models/bits.ts'
import {portal} from '../render/models/portals.ts'
import {beam} from '../render/models/tools.ts'
import {fishShape} from '../render/models/rybki.ts'
import {obrazWezla} from '../render/models/wezly.ts'
import {statekShape} from '../render/statki/index.ts'
import {vehicleWhole} from '../render/vehicles/index.ts'
import {bryla, plytka} from './bryly.ts'
import {drzewo, grunt, nowy, tor} from './sceny.ts'

/**
 * Ruchome makietki do „Jak to działa?” i do planszy z aktualizacją. Każda dostaje chwilę pętli od 0 do 1 i oddaje gotowy kształt.
 * Kadr dopasowuje się do obrysu, więc ziemia jest zawsze ta sama, a `rama` pilnuje wysokości: inaczej obraz by skakał.
 */
export type Makietka = (t: number) => Shape

const CZERWONE = '#ff4a36'
const ZIELONE = '#37e08a'
const ZGASZONE = '#3a4152'

const rama = (s: Shape, y: number, x = 0, z = 0): Shape => s.tri([x, y, z], [x + 0.001, y, z], [x, y, z + 0.001], '#ffffff')

/** Płynnie od 0 do 1 między dwiema chwilami pętli */
const miedzy = (t: number, od: number, dokad: number): number => {
  const k = Math.max(0, Math.min(1, (t - od) / (dokad - od)))
  return k * k * (3 - 2 * k)
}

type Punkt = readonly [x: number, z: number]

/** Tor po łamanej; prosty kawałek wzdłuż X rysuje `tor` */
function skos(s: Shape, [ax, az]: Punkt, [bx, bz]: Punkt): void {
  const l = Math.hypot(bx - ax, bz - az)
  const [ux, uz] = [(bx - ax) / l, (bz - az) / l]
  beam(s, [ax, 0.03, az], [bx, 0.03, bz], 0.56, 0.05, '#b7ab9b', {caps: true})
  for (let k = 0.12; k < l; k += 0.24) {
    const [x, z] = [ax + ux * k, az + uz * k]
    beam(s, [x - uz * 0.23, 0.062, z + ux * 0.23], [x + uz * 0.23, 0.062, z - ux * 0.23], 0.1, 0.035, '#7c5838', {caps: true})
  }
  s.look({season: 'czysty', gloss: 0.7})
  for (const b of [-0.155, 0.155])
    beam(s, [ax - uz * b, 0.098, az + ux * b], [bx - uz * b, 0.098, bz + ux * b], 0.04, 0.045, '#c9d2de', {caps: true})
  s.look({season: 'czysty'})
}

/** Gdzie na łamanej jest punkt odległy o `d` od jej początku i w którą stronę tam się patrzy */
function naTrasie(trasa: readonly Punkt[], d: number): {x: number; z: number; kat: number} {
  let zostalo = d
  for (let i = 1; ; i++) {
    const [[ax, az], [bx, bz]] = [trasa[i - 1]!, trasa[i]!]
    const l = Math.hypot(bx - ax, bz - az)
    if (zostalo <= l || i === trasa.length - 1) {
      const k = zostalo / l
      return {x: ax + (bx - ax) * k, z: az + (bz - az) * k, kat: Math.atan2(az - bz, bx - ax)}
    }
    zostalo -= l
  }
}

const NA_SZYNACH = 0.1
const pojazdy = new Map<string, Shape>()
/** Skład w skali makiety; `s.add` tylko przepisuje punkty, więc sam model powstaje raz */
function pojazd(id: string): Shape {
  let s = pojazdy.get(id)
  if (!s) pojazdy.set(id, (s = vehicleWhole(vehicle(id))))
  return s
}
const jedzie = (s: Shape, id: string, trasa: readonly Punkt[], d: number, skala = 1): Shape => {
  const {x, z, kat} = naTrasie(trasa, d)
  return s.add(pojazd(id), x, NA_SZYNACH, z, kat, skala)
}

/** Sygnalizator przy torze: większy niż w grze, bo na obrazku liczy się tylko światło */
function sygnal(s: Shape, x: number, z: number, wolne: boolean, obrot = 0): void {
  const m = nowy()
  m.cylinder(0, 0, 0, 0.045, 0.62, '#e8e2d2', {sides: 6})
  m.bevel(0, 0.6, 0, 0.12, 0.56, 0.3, '#232836', {r: 0.04, bottom: true})
  for (const [y, kolor, swieci] of [
    [1.0, ZIELONE, wolne],
    [0.74, CZERWONE, !wolne]
  ] as const)
    m.as({neon: swieci ? 1 : 0}, q => q.barrel(0.07, y, 0, 0.1, 0.05, swieci ? kolor : ZGASZONE, {along: 'x', sides: 9}))
  s.add(m, x, 0, z, obrot)
}

/** Moneta, która wyskakuje i leci do góry */
function moneta(s: Shape, x: number, z: number, wysoko: number): void {
  s.add(bryla('moneta')!, x, wysoko, z, 0.5, 0.42)
}

// --- Kolej ---

function mijanka(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 7.6, 2.9), 1.1)
  tor(s, 0.5, -3.8, 7.6)
  skos(s, [-2.6, 0.5], [-1.7, -0.45])
  skos(s, [1.7, -0.45], [2.6, 0.5])
  tor(s, -0.45, -1.7, 3.4)
  // Jeden zjeżdża na bok i czeka, drugi mija go głównym torem
  const bokiem: Punkt[] = [
    [-4.5, 0.5],
    [-2.6, 0.5],
    [-1.7, -0.45],
    [1.7, -0.45],
    [2.6, 0.5],
    [4.5, 0.5]
  ]
  const prosto: Punkt[] = [
    [4.5, 0.5],
    [-4.5, 0.5]
  ]
  jedzie(s, 'sa105', bokiem, 1.4 + miedzy(t, 0, 0.32) * 3.3 + miedzy(t, 0.62, 1) * 3.4)
  jedzie(s, 'sm42', prosto, 1.4 + miedzy(t, 0.2, 0.78) * 6.2)
  return drzewo(drzewo(s, -3.3, -0.95, 4, 0.8), 3.3, -0.95, 3, 0.8)
}

/** Górny tor ze strzałkami: w tamtą stronę jedzie się nim, a z powrotem dolnym */
function znakKierunku(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 7.6, 2.9), 1.1)
  tor(s, 0.5, -3.8, 7.6)
  skos(s, [-2.6, 0.5], [-1.7, -0.45])
  skos(s, [1.7, -0.45], [2.6, 0.5])
  tor(s, -0.45, -1.7, 3.4)
  for (const x of [-1, 0, 1]) {
    beam(s, [x - 0.2, 0.15, -0.45], [x + 0.1, 0.15, -0.45], 0.1, 0.02, '#ffc83d', {caps: true})
    for (const k of [-1, 1]) beam(s, [x + 0.02, 0.15, -0.45 + k * 0.17], [x + 0.2, 0.15, -0.45], 0.1, 0.02, '#ffc83d', {caps: true})
  }
  s.add(bryla('znak')!, -1.55, 0, -1.05, 0, 0.5)
  const tam: Punkt[] = [
    [-4.5, 0.5],
    [-2.6, 0.5],
    [-1.7, -0.45],
    [1.7, -0.45],
    [2.6, 0.5],
    [4.5, 0.5]
  ]
  const zPowrotem: Punkt[] = [
    [4.5, 0.5],
    [-4.5, 0.5]
  ]
  if (t < 0.5) jedzie(s, 'sa105', tam, 1.4 + miedzy(t, 0, 0.5) * 7)
  else jedzie(s, 'sa105', zPowrotem, 1.4 + miedzy(t, 0.5, 1) * 6.2)
  return drzewo(drzewo(s, -3.3, -0.95, 4, 0.8), 3.3, -0.95, 3, 0.8)
}

function dwaTory(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 7.6, 2.9), 1.1)
  for (const z of [0.5, -0.5]) tor(s, z, -3.8, 7.6)
  // Przejazdy między torami przy obu końcach, tak jak stawia je gra
  skos(s, [-3, 0.5], [-2, -0.5])
  skos(s, [2, -0.5], [3, 0.5])
  // Każdy ma swój tor po prawej ręce, więc nikt na nikogo nie czeka
  for (const [id, strona] of [
    ['sa105', 1],
    ['sm42', -1]
  ] as const) {
    const os: Punkt[] = [
      [-4.5 * strona, 0.5 * strona],
      [4.5 * strona, 0.5 * strona]
    ]
    jedzie(s, id, os, 1.4 + t * 6.2)
  }
  return drzewo(drzewo(s, -0.9, -1.15, 4, 0.8), 1.2, -1.1, 3, 0.8)
}

/** Wysokość jezdni wiaduktu na makietce */
const NA_GORZE = 1.26

function ceglanyWiadukt(): Shape {
  const s = nowy()
  const cegla = '#c4694a'
  const wierzch = NA_GORZE - 0.06
  for (const [x, w] of [
    [-3.16, 0.68],
    [-1, 0.36],
    [1, 0.36],
    [3.16, 0.68]
  ] as const) {
    s.box(x, 0, 0, w, wierzch, 0.6, cegla)
    s.box(x, 0, 0, w + 0.08, 0.1, 0.68, '#c2b9ad')
  }
  for (const srodek of [-2, 0, 2]) {
    const luk = Array.from({length: 9}, (_, i): [number, number] => {
      const kat = Math.PI * (1 - i / 8)
      return [srodek + Math.cos(kat) * 0.82, 0.5 + Math.sin(kat) * 0.55]
    })
    for (let i = 1; i < luk.length; i++) {
      const [a, b] = [luk[i - 1]!, luk[i]!]
      s.add(plytka([a, b, [b[0], wierzch], [a[0], wierzch]], 0.6, shade(cegla, 0.7), cegla))
      for (const z of [-0.3, 0.3]) beam(s, [a[0], a[1] + 0.03, z], [b[0], b[1] + 0.03, z], 0.06, 0.03, '#e2c6a4', {caps: true})
    }
  }
  s.box(0, wierzch, 0, 7, 0.06, 0.78, '#e2c6a4', {bottom: true})
  return s.add(tor(nowy(), 0, -3.5, 7), 0, NA_GORZE, 0)
}

function wiadukt(t: number): Shape {
  const s = grunt(nowy(), 0, 0, 7, 4)
  s.box(-2, 0.005, 0, 0.72, 0.03, 4, '#5a6072')
  skos(s, [0, -2], [0, 2])
  s.add(ceglanyWiadukt())
  // Dwa pociągi i auto mijają się w jednym miejscu, a żadne nie zwalnia
  s.add(pojazd('sa105'), -2.9 + t * 5.8, NA_GORZE + NA_SZYNACH, 0)
  const dolem: Punkt[] = [
    [0, -2.9],
    [0, 2.9]
  ]
  jedzie(s, 'sm42', dolem, 1.6 + t * 2.6)
  s.add(carShape(2), -1.83, 0.035, 1.6 - t * 3.2, Math.PI / 2, 1.1)
  return drzewo(drzewo(s, 2.2, -1.3, 4), 2.7, 1.2, 2, 0.8)
}

function semafor(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 7.6, 2.6), 1.25)
  tor(s, 0, -3.8, 7.6)
  // Pociągi jadą od widza, bo światło patrzy na maszynistę, a oglądający też chce je widzieć
  const os: Punkt[] = [
    [4.5, 0],
    [-4.5, 0]
  ]
  // Pierwszy zjeżdża z odcinka, światło robi się zielone i dopiero wtedy rusza drugi
  jedzie(s, 'sa105', os, 1.4 + miedzy(t, 0, 0.18) * 1.5 + miedzy(t, 0.48, 0.94) * 4.7)
  if (t < 0.42) jedzie(s, 'sm42', os, 6 + miedzy(t, 0.02, 0.4) * 1.6)
  sygnal(s, 0.3, 0.72, t > 0.42 && t < 0.74)
  return drzewo(drzewo(s, -2.4, -0.9, 2, 0.8), 2.3, -0.9, 6, 0.85)
}

function tunel(t: number): Shape {
  const s = grunt(nowy(), 0, 0, 7, 3.4)
  tor(s, 0.35, -3.5, 7)
  const os: Punkt[] = [
    [-4.2, 0.35],
    [4.2, 0.35]
  ]
  const x = 1.3 + t * 5.8
  // W środku góry nic nie widać
  if (x < 3.2 || x > 5.7) jedzie(s, 'sa105', os, x)
  const gora: [number, number][] = [
    [-1.2, 1.4],
    [1.6, 1.4],
    [1.6, -1.4],
    [-1.2, -1.4]
  ]
  const pietro = (k: number, y: number, h: number, bok: string, wierzch: string): Shape =>
    s.prism(
      gora.map(([px, pz]) => [0.2 + (px - 0.2) * k, pz * k - (1 - k) * 0.3]),
      y,
      h,
      bok,
      {top: wierzch}
    )
  pietro(1, 0, 1.05, '#8f8a80', '#7f9a4c')
  pietro(0.7, 1.05, 0.5, '#9b958a', '#86a350')
  pietro(0.38, 1.55, 0.4, '#a7a196', '#eef3f7')
  const wjazd = portal('ceglany', 0, true)
  s.add(wjazd, -1.22, 0, 0.35, 0, 0.92).add(wjazd, 1.62, 0, 0.35, Math.PI, 0.92)
  return drzewo(drzewo(s, -2.7, -0.9, 4), 2.9, -1, 1, 0.8)
}

function maszynista(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 7.6, 3), 1.5)
  tor(s, 0.35, -3.8, 7.6)
  for (const x of [-2.6, 2.6]) s.add(stationShape('rail-1', 3), x, 0, 0.35, Math.PI)
  const os: Punkt[] = [
    [-4.4, 0.35],
    [4.4, 0.35]
  ]
  jedzie(s, 'sa105', os, 1.8 + (miedzy(t, 0.08, 0.42) - miedzy(t, 0.58, 0.92)) * 5.2)
  if (t > 0.4 && t < 0.58) moneta(s, 2.6, 0.2, 0.7 + (t - 0.4) * 3)
  if (t > 0.9) moneta(s, -2.6, 0.2, 0.7 + (t - 0.9) * 3)
  // Właściciel siedzi obok i niczego nie prowadzi
  s.bevel(0, 0, 1.12, 0.9, 0.14, 0.32, '#8a5f3c', {r: 0.02})
  peg(s, -0.18, 0.14, 1.12, 0.5, '#e2543c')
  return drzewo(drzewo(s, -0.9, -0.9, 5, 0.9), 0.9, -1, 7, 0.8)
}

function dwaPrzystanki(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 8.2, 3.4), 1.6)
  tor(s, 0.7, -4.1, 8.2)
  for (const [i, x] of [-2.9, 2.9].entries()) {
    s.add(stationShape('rail-1', 3), x, 0, 0.7, Math.PI)
    s.add(buildingShape('dom', 3 + i), x - 0.65, 0, -1.1, 0, 0.9)
    s.add(buildingShape('dom', 8 + i), x + 0.55, 0, -1.15, 0, 0.9)
  }
  const os: Punkt[] = [
    [-4.7, 0.7],
    [4.7, 0.7]
  ]
  jedzie(s, 'drezyna', os, 1.8 + miedzy(t, 0.08, 0.9) * 5.8, 1.15)
  return drzewo(drzewo(drzewo(s, -0.8, -0.9, 4), 0.3, -1.2, 2), 0.9, -0.5, 8, 0.8)
}

const RODZAJE = ['rail-wiata', 'rail-mozaika', 'rail-stacyjka'] as const

function rodzajePrzystankow(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 5.4, 3), 2)
  tor(s, 0.75, -2.7, 5.4)
  // To samo miejsce, a za każdym razem staje na nim co innego
  const ktory = Math.min(RODZAJE.length - 1, Math.floor(t * RODZAJE.length))
  const k = t * RODZAJE.length - ktory
  const stoi = new Shape().add(stationShape(RODZAJE[ktory]!, 3), 0, 0, 0, Math.PI)
  rosnie(s, stoi, 0, 0.75, miedzy(k, 0, 0.16) - miedzy(k, 0.9, 1))
  return drzewo(drzewo(s, -2.3, -0.9, 4, 0.9), 2.35, -0.8, 6, 0.8)
}

/** Przejazd ze szlabanami: 0 to otwarte, a 1 zamknięte */
function rogatki(zamkniete: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 4.8, 3.4), 1.2)
  s.box(0, 0.005, 0, 0.72, 0.03, 3.4, '#5a6072')
  tor(s, 0, -2.4, 4.8)
  s.box(0, 0.05, 0, 0.66, 0.06, 0.52, '#8b8790')
  s.add(crossingShape('A', false))
  for (const b of BARRIERS.A)
    s.place(
      barrierArm(b.length),
      new Matrix4()
        .makeRotationY(b.turn)
        .multiply(new Matrix4().makeRotationZ((1 - zamkniete) * 1.25))
        .setPosition(b.x, BARRIER_HEIGHT, b.z)
    )
  return drzewo(drzewo(s, -1.7, -1.1, 3), 1.8, -1.1, 5, 0.9)
}

/** Ten sam przejazd jest przy kolei i przy tramwaju, zmienia się tylko to, co jedzie */
const przejazd =
  (id: string) =>
  (t: number): Shape => {
    const s = rogatki(Math.min(miedzy(t, 0.02, 0.16), 1 - miedzy(t, 0.74, 0.88)))
    const os: Punkt[] = [
      [-3.6, 0],
      [3.6, 0]
    ]
    const x = 0.4 + miedzy(t, 0.18, 0.78) * 6.4
    if (x > 1.9 && x < 5.3) jedzie(s, id, os, x)
    // Auto staje przed szlabanem, a nie na torach
    return s.add(carShape(2), 0.17, 0.035, 1.35 - miedzy(t, 0, 0.12) * 0.3 - miedzy(t, 0.88, 1) * 0.15, Math.PI / 2, 1.1)
  }

/** Szlabany w górze i nikt na nic nie czeka */
function wolnaDroga(t: number): Shape {
  const s = rogatki(0)
  s.add(carShape(2), 0.17, 0.035, 1.35 - t * 2.7, Math.PI / 2, 1.1)
  return s.add(carShape(0), -0.17, 0.035, ((t + 0.45) % 1) * 2.7 - 1.35, -Math.PI / 2, 1.1)
}

/** Rzecz rośnie z ziemi, bo spadająca z góry zmieniałaby kadr */
const rosnie = (s: Shape, co: Shape, x: number, z: number, k: number): Shape =>
  k > 0.02 ? s.place(co, new Matrix4().makeScale(1, k, 1).setPosition(x, 0.02, z)) : s

function zajezdnia(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0.9, 6.4, 8.2), 1.9, 0, -0.5)
  skos(s, [0, 5], [0, 2.6])
  s.box(0, 0.02, 2.5, 0.62, 0.26, 0.12, '#e2543c')
  // Plac pięć na pięć najpierw da się policzyć, a potem staje na nim zajezdnia
  for (let x = 0; x < 5; x++)
    for (let z = 0; z < 5; z++) s.box(x - 2, 0.004, z - 2.6, 0.92, 0.014, 0.92, (x + z) % 2 ? '#ffe07a' : '#ffc83d')
  rosnie(s, buildingShape('zajezdnia', 1), 0, -0.6, miedzy(t, 0.4, 0.56) - miedzy(t, 0.95, 1))
  return s.add(pojazd('lodz-5n'), 0, NA_SZYNACH, 3.9, Math.PI / 2, 0.9)
}

// --- Ulica ---

const JEZDNIA = 0.03
/** Jezdnia wzdłuż X, a na niej autobus prawym pasem; `d` liczy się od lewego brzegu */
function ulica(s: Shape, szer: number): Shape {
  s.box(0, 0.005, 0.3, szer, JEZDNIA - 0.005, 0.86, '#5a6072')
  for (let x = -szer / 2 + 0.35; x < szer / 2 - 0.1; x += 0.7) s.box(x, JEZDNIA, 0.3, 0.34, 0.008, 0.045, '#f4f1e8')
  return s
}
const PRZYSTANKI = [-1.95, 1.75] as const

function autobus(t: number): Shape {
  const s = ulica(rama(grunt(nowy(), 0, 0, 7.6, 3), 1.3), 7.6)
  for (const x of PRZYSTANKI) s.add(stationShape('bus-1', 3), x, 0, 0.95)
  s.add(buildingShape('dom', 5), -1.6, 0, -0.85).add(buildingShape('dom', 11), 2.1, 0, -0.85)
  // Staje przy pierwszym, potem przy drugim i odjeżdża
  const x =
    -4.4 + miedzy(t, 0, 0.24) * (PRZYSTANKI[0] + 4.4) + miedzy(t, 0.38, 0.66) * (PRZYSTANKI[1] - PRZYSTANKI[0]) + miedzy(t, 0.8, 1) * 3
  if (Math.abs(x) < 3.25) s.add(pojazd('ikarus-260'), x, JEZDNIA, 0.5, 0, 1)
  return drzewo(drzewo(s, 0.2, -0.9, 4), -3.2, -1, 2)
}

const SIEC_Y = 0.84
function siec(t: number): Shape {
  const s = ulica(rama(grunt(nowy(), 0, 0, 7.6, 3), 1.15), 7.6)
  // Druty idą od słupa do słupa, a trolejbus rusza dopiero pod gotowymi
  const koniec = -3.7 + miedzy(t, 0.02, 0.42) * 7.4
  for (const x of [-3, -1, 1, 3]) {
    if (x > koniec + 0.3) continue
    s.cylinder(x, 0, 0.92, 0.035, 1.05, '#8d949e', {sides: 6})
    beam(s, [x, 1, 0.92], [x, 0.93, 0.3], 0.03, 0.03, '#8d949e', {caps: true})
  }
  if (koniec > -3.6) for (const z of [0.44, 0.56]) beam(s, [-3.7, SIEC_Y, z], [koniec, SIEC_Y, z], 0.022, 0.022, '#2b3040', {caps: true})
  s.add(pojazd('trollino-12'), -2.85 + miedzy(t, 0.5, 0.92) * 5.6, JEZDNIA, 0.5)
  return drzewo(drzewo(s, -2, -0.8, 4), 1.9, -0.9, 6, 0.9)
}

// --- Woda ---

const TAFLA = -0.16
const SKALA_PROMU = 0.8
/** Prom przy lewym i przy prawym brzegu */
const PRZY_BRZEGU = [-1.02, 1.02] as const

function prom(t: number): Shape {
  const s = rama(nowy(), 1.3)
  for (const x of [-3, 3]) grunt(s, x, 0, 1.6, 3)
  s.box(0, -0.34, 0, 4.4, 0.34 + TAFLA, 3, '#2f7f9f', {top: '#4fa6cb', bottom: true})
  for (let i = 0; i < 10; i++) s.box(((i * 0.618) % 1) * 4 - 2, TAFLA, ((i * 0.37) % 1) * 2.6 - 1.3, 0.28, 0.006, 0.03, '#a9dcec')
  for (const x of [-3, 3]) {
    s.box(x, 0.005, 0.3, 1.6, 0.03, 0.5, '#5a6072')
    // Rampa schodzi z drogi do samej wody
    beam(s, [Math.sign(x) * 2.22, 0.02, 0.3], [Math.sign(x) * 1.98, -0.05, 0.3], 0.5, 0.04, '#8d949e', {caps: true})
    s.add(buildingShape('dom', x < 0 ? 5 : 11), x * 1.02, 0, -0.85, 0, 0.85)
  }
  const plynie = miedzy(t, 0.2, 0.5) - miedzy(t, 0.7, 0.98)
  const x = PRZY_BRZEGU[0] + (PRZY_BRZEGU[1] - PRZY_BRZEGU[0]) * plynie
  s.add(statekShape('przeprawa', '#e2543c'), x, TAFLA, 0.3, 0, SKALA_PROMU)
  // Auto wjeżdża z lewej, przepływa na pokładzie i zjeżdża po prawej
  const poziom = TAFLA + statekType('przeprawa').poklad!.h * SKALA_PROMU
  const wjechalo = miedzy(t, 0.02, 0.18)
  const zjechalo = miedzy(t, 0.52, 0.68)
  if (zjechalo < 1) {
    const auto =
      -3.5 + (3.5 + PRZY_BRZEGU[0]) * wjechalo + (t < 0.6 ? x - PRZY_BRZEGU[0] : PRZY_BRZEGU[1] - PRZY_BRZEGU[0]) + zjechalo * 2.5
    const naLadzie = Math.min(1, Math.max(0, (Math.abs(auto) - 1.75) / 0.4))
    s.add(carShape(2), auto, poziom + (0.035 - poziom) * naLadzie, 0.3, 0, 0.95)
  }
  return drzewo(drzewo(s, -3.55, -0.2, 4, 0.7), 3.55, -0.2, 6, 0.7)
}

// --- Reszta świata ---

function rondo(t: number): Shape {
  const s = nowy().add(obrazWezla('rondo'))
  const kat = t * Math.PI * 2
  s.add(carShape(1), Math.cos(kat) * 1.02, 0.05, -Math.sin(kat) * 1.02, kat + Math.PI / 2)
  return rama(s, 0.6)
}

function zloze(co: Resource, budynek: string): Makietka {
  return t => {
    const s = rama(grunt(nowy(), 0, 0, 5.2, 3), 2.6, 1.2, 0)
    s.add(depositShape(co), -1.3, 0, 0.1).add(depositShape(co), 1.2, 0, 0.1)
    rosnie(s, buildingShape(budynek, 2), 1.2, 0.1, miedzy(t, 0.3, 0.45) - miedzy(t, 0.95, 1))
    return drzewo(s, -2.2, -1.1, 4)
  }
}

/** Skrzynie z materiałem jadą z magazynu na plac, a dom rośnie dopiero po ich przyjeździe */
function materialy(t: number): Shape {
  const s = ulica(rama(grunt(nowy(), 0, 0, 7.6, 3), 1.7, 2.2, -0.75), 7.6)
  s.add(buildingShape('magazyn', 1), -2.3, 0, -0.75)
  s.box(2.2, 0, -0.75, 1.3, 0.06, 1.1, '#c9c2b2')
  rosnie(s, buildingShape('dom', 5), 2.2, -0.75, miedzy(t, 0.55, 0.75) - miedzy(t, 0.95, 1))
  const x = -2.3 + miedzy(t, 0.08, 0.48) * 4.5
  if (t < 0.95) {
    s.box(x - 0.12, 0.12, 0.5, 0.72, 0.07, 0.3, '#3a4152').box(x + 0.38, 0.12, 0.5, 0.24, 0.32, 0.3, '#ee6a52')
    for (const k of [-0.32, 0.34]) for (const z of [0.36, 0.64]) s.box(x + k, 0.03, z, 0.14, 0.14, 0.05, '#232836')
    // Rozładowane skrzynie leżą już na budowie
    if (t < 0.55) for (const k of [-0.34, -0.08]) s.box(x + k, 0.19, 0.5, 0.22, 0.2, 0.24, '#d9a45c')
  }
  return drzewo(drzewo(s, 0.1, -0.9, 4), -3.4, -1.1, 2)
}

function nazwa(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 5.6, 3), 1.9, -1.4, -0.75)
  const ile = Math.min(4, Math.floor(t * 6))
  // Cztery domy właściciela i na tablicy staje ołówek
  for (const [i, x] of [-2, -0.7, 0.7, 2].entries()) if (i < ile) s.add(buildingShape('dom', 3 + i * 5), x, 0, -0.75)
  s.cylinder(-0.55, 0, 0.75, 0.04, 0.55, '#8d949e', {sides: 6}).cylinder(0.55, 0, 0.75, 0.04, 0.55, '#8d949e', {sides: 6})
  s.box(0, 0.5, 0.78, 1.7, 0.6, 0.05, '#ffffff', {bottom: true})
  s.box(0, 0.54, 0.795, 1.6, 0.52, 0.05, '#2b8056', {bottom: true})
  const litery = t > 0.8 ? [0.5, 0.36, 0.2] : [0.3, 0.46]
  let x = -litery.reduce((a, b) => a + b + 0.07, -0.07) / 2
  for (const w of litery) {
    s.box(x + w / 2, 0.72, 0.825, w, 0.15, 0.02, '#ffffff', {bottom: true})
    x += w + 0.07
  }
  if (ile >= 4) {
    const kiwa = Math.sin(t * 40) * 0.06
    const [dol, czubek, gora]: Vec[] = [
      [0.55 + kiwa, 0.95, 0.95],
      [0.47 + kiwa, 0.84, 0.92],
      [1.15 + kiwa, 1.6, 1.1]
    ]
    beam(s, dol!, gora!, 0.16, 0.16, '#ffc83d', {caps: true})
    beam(s, czubek!, dol!, 0.03, 0.03, '#1b2338', {caps: true})
  }
  return s
}

function taniec(t: number): Shape {
  const s = rama(grunt(nowy(), 0, 0, 3.6, 2.4), 1.35)
  s.prism(
    Array.from({length: 10}, (_, i): [number, number] => [Math.cos((i / 10) * 6.283) * 1.25, -Math.sin((i / 10) * 6.283) * 0.9]),
    0,
    0.03,
    '#ffd24f'
  )
  for (const [i, kolor] of ['#e2543c', '#2f78b7'].entries()) {
    const skok = Math.abs(Math.sin(t * Math.PI * 4))
    const strona = i ? 1 : -1
    const x = strona * 0.5 + Math.sin(t * Math.PI * 4) * 0.1
    const y = 0.03 + skok * 0.24
    peg(s, x, y, 0, 0.8, kolor)
    for (const r of [-1, 1]) beam(s, [x + r * 0.13, y + 0.42, 0], [x + r * 0.42, y + 0.62 + skok * 0.2, 0], 0.07, 0.07, kolor, {caps: true})
  }
  return s
}

function ryba(t: number): Shape {
  const s = nowy()
  grunt(s, -1.35, 0, 2.1, 2.6)
  grunt(s, 1.05, 0, 2.7, 2.6, '#5fb0d6')
  s.box(-0.2, 0.02, 0.1, 1.3, 0.08, 0.6, '#a87549')
  peg(s, 0.15, 0.1, 0.1, 0.7, '#45a772')
  const bierze = t > 0.35
  const wyzej = bierze ? miedzy(t, 0.45, 0.8) : 0
  const koniec: Vec = [1.25 - wyzej * 0.25, 1.35 - (bierze && t < 0.5 ? 0.22 : 0), 0.1]
  beam(s, [0.3, 0.45, 0.1], koniec, 0.05, 0.05, '#c99a5f', {caps: true, tip: 0.4})
  const splawik: Vec = [1.75 - wyzej * 0.6, (bierze ? -0.02 : 0.04 + Math.sin(t * 40) * 0.02) + wyzej * 0.75, 0.1]
  beam(s, koniec, splawik, 0.012, 0.012, '#f4f1e8')
  s.ico(splawik[0], splawik[1], splawik[2], 0.09, '#e2543c')
  if (wyzej > 0)
    s.place(
      fishShape('karp'),
      new Matrix4()
        .makeRotationZ(1.2)
        .scale(new Vector3(0.7, 0.7, 0.7))
        .setPosition(splawik[0], splawik[1] - 0.35, 0.1)
    )
  return rama(drzewo(s, -1.9, -0.8, 4), 1.5)
}

export const MAKIETKI = {
  mijanka,
  dwaTory,
  wiadukt,
  semafor,
  znakKierunku,
  tunel,
  maszynista,
  dwaPrzystanki,
  rodzajePrzystankow,
  przejazd: przejazd('sa105'),
  rogatkiTramwaju: przejazd('lodz-5n'),
  wolnaDroga,
  zajezdnia,
  autobus,
  siec,
  prom,
  rondo,
  zloze: zloze('wegiel', 'kopalnia'),
  materialy,
  nazwa,
  taniec,
  ryba
} satisfies Record<string, Makietka>
