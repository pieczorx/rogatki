import {Mesh, type Object3D} from 'three'
import {townRank} from '../../shared/balance.ts'
import {koniecSzybkiej, szybka} from '../../shared/bariery.ts'
import {type Nabrzeze, nabrzezeZa} from '../../shared/konce.ts'
import {
  CHUNK,
  countDirs,
  type Dir,
  DIRS,
  dirsOf,
  DX,
  DY,
  hasDir,
  isDiagonal,
  opposite,
  SIDES,
  SKOSY,
  stepLength,
  tileKey,
  turn,
  turnBetween,
  UX,
  UY
} from '../../shared/geo.ts'
import type {BridgeInfo} from '../../shared/protocol.ts'
import {hash} from '../../shared/random.ts'
import {carMask, footAt, footMask, plazaAt, type RoadType, roadType} from '../../shared/drogi.ts'
import {zeSwiatlami} from '../../shared/pierwszenstwo.ts'
import {isCrossing} from '../../shared/rail.ts'
import {czytaj, toSkrzyzowanie} from '../../shared/pasy.ts'
import {rzedy} from '../../shared/ukos.ts'
import {szerokaRura} from '../../shared/tunele.ts'
import {isRock, isWater} from '../../shared/worldgen.ts'
import {opens} from '../../shared/zwodzone.ts'
import {type ClientChunk, tilesOfBridge, world} from '../world.ts'
import {Batch, type NaRaty} from './batch.ts'
import type {Built} from './ground.ts'
import {otwarte, tabliceNa} from './bariery.ts'
import {drzewko, type Kartka, rysujLuk, rysujPlaster, rysujSkrzyzowanie, rysujZakret, rysujZalom, widok} from './jezdnie.ts'
import {Shape, shade, type Vec, WORLD} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {type Knot, levelOf} from './line.ts'
import {centreOfBridge, hingeOf, turnOfBridge} from './mosty.ts'
import {slice, wytnij} from './przetnij.ts'
import {ASPHALTS, stykiPola} from './styki.ts'
import {naSzynach, odslonSzyny, szynyPrzez} from './szynyWChodniku.ts'
import {kanalNa} from './tasmy.ts'
import {rysujWezly} from './wezly.ts'
import {zebra} from './models/chodniki.ts'
import {parkedShape} from './models/cars.ts'
import {nth} from './models/miasto/klocki.ts'
import {tablica} from './models/miasto/autostrada.ts'
import * as U from './models/miasto/ulica.ts'
import {
  ASPHALT,
  dashes,
  face,
  type Field,
  flat,
  HALF,
  heightAt,
  hemOf,
  lay,
  lookOf,
  type P2,
  pave,
  plate,
  scal,
  sideAt,
  sideRect
} from './models/nawierzchnie.ts'
import {obnizKraweznik} from './models/styk.ts'
import {brzeg, glebokosc, kliny, naprzeciw, os, prostoNaSkos, ramie} from './models/ukos.ts'
import {chodnikiPrzystankow} from './torowisko.ts'
import {stoi, streetsKey} from './tracks.ts'

export {ASPHALT, HALF} from './models/nawierzchnie.ts'

const WALK = 0.055
const CURB = 0.026
/** Wysokość żwirowego pobocza */
const GRAVEL = 0.018
/** Wierzch płyt i kostki na osobnym chodniku */
const PAVED = 0.034

const SLABS = '#d0c9bc'
const PAINT = '#f6f3ea'
const STONE = '#e2dccf'

/** Jakość ustawia ruch uliczny, bo to on dostaje co klatkę ustawienia sceny */
export const detail = {high: true}
/** Ozdoby, które widać tylko przy śniegu */
export const festive = new Set<Object3D>()

/** Ramiona dla aut; chodnik, który tu dochodzi, dostaje pasy, a nie skrzyżowanie */
const roads = (x: number, y: number): number => carMask(world, x, y)
const people = (x: number, y: number): number => world.townAt(x, y)?.population ?? 0
const plain = (x: number, y: number): boolean => !world.naZiemi('rail', x, y) && !world.naZiemi('tram', x, y)
const typeAt = (x: number, y: number): RoadType => roadType(world.surface(x, y))
/** Chodniki, pasy i latarnie: tylko w miasteczku i tylko przy porządnej nawierzchni. Kocie łby zostają wsią. */
const isStreet = (x: number, y: number): boolean => typeAt(x, y).city === true && townRank(people(x, y)) >= 2
/** Na czym stoi przechodzień: na chodniku albo na poboczu */
export const footing = (x: number, y: number): number => (typeAt(x, y).foot ? PAVED : isStreet(x, y) ? WALK : GRAVEL)
/** Czy z pola ulicy wychodzi w tę stronę osobny chodnik */
const pathOn = (x: number, y: number, d: Dir): boolean => hasDir(world.road(x, y), d) && footAt(world, x + DX[d], y + DY[d])

/** Skrzyżowanie ze światłami: cztery ramiona w mieście, w którym jest komu na nich stać */
export const signalled = (x: number, y: number): boolean => zeSwiatlami(world.mapa, x, y) !== null

/** Gdzie stoją sygnalizatory i znaki: `d` to kierunek jazdy tych, którzy na nie patrzą */
const signalSpot = (d: Dir): {x: number; z: number} => {
  const r = turn(d, 2)
  const far = ramie(d) - 0.09
  return {x: 0.5 - UX[d]! * far + UX[r]! * 0.37, z: 0.5 - UY[d]! * far + UY[r]! * 0.37}
}

const straight = (mask: number): boolean => mask === 0b00010001 || mask === 0b01000100
/** Numer pola wzdłuż drogi: na skos w jedną stronę suma x i y stoi w miejscu */
const kolejne = (t: Pick<Tile, 'x' | 'y' | 'mask'>): number => (t.mask & SKOSY ? t.x : t.x + t.y)
const junction = (x: number, y: number): boolean => toSkrzyzowanie(world, x, y)
/** Dokąd wolno skręcić, wyjeżdżając z tego pola w stronę `d` */
const waysOn = (x: number, y: number, d: Dir): Dir[] =>
  (world.mapa.ziemia(x, y)?.odcinki ?? []).filter(o => o.wyjazd === d).flatMap(o => world.mapa.dalej(o).map(k => k.wyjazd))

/** Przy przystanku autobusowym oba chodniki są zajęte: po jednej stronie wiata, po drugiej słupek */
const przystanek = (x: number, y: number): boolean => world.stationOn(x, y)?.layer === 'bus'

/** Czy pas przy krawężniku po stronie `d` jest zatoką do parkowania */
function bayAt(x: number, y: number, d: Dir): boolean {
  const mask = roads(x, y)
  if (
    !straight(mask) ||
    world.pasy(x, y) ||
    hasDir(mask, d) ||
    !plain(x, y) ||
    people(x, y) < 300 ||
    !isStreet(x, y) ||
    isWater(world.kind(x, y))
  )
    return false
  if (przystanek(x, y) || !world.occupied(x + DX[d], y + DY[d]) || SIDES.some(k => pathOn(x, y, k))) return false
  for (const k of dirsOf(mask)) if (junction(x + DX[k], y + DY[k]) || world.naZiemi('rail', x + DX[k], y + DY[k])) return false
  const run = mask & 1 ? y : x
  return hash(Math.floor(run / 3), (mask & 1 ? x : y) * 4 + (d >> 1), 53) % 5 < 2
}

/** Pole drogi w trakcie rysowania */
interface Tile extends Field {
  batch: Batch
  lamps: Lamp[]
  party: Shape
  type: RoadType
  /** Słupy dla tych, którzy schodzą z torów obok ulicy */
  posts: number[]
  /** Tory, które przechodzą przez chodnik tego pola */
  szyny: readonly (readonly Knot[])[]
  /** Jezdnia rozchyla się tu na boki, więc przy krawężniku nic nie stoi */
  goly?: true
}

/** Krawężnik wzdłuż łamanej: `inner` leży od strony chodnika */
function curb(t: Tile, edge: readonly P2[], inner: readonly P2[]): void {
  for (let i = 1; i < edge.length; i++) {
    const [a, b, c, d] = [edge[i - 1]!, edge[i]!, inner[i]!, inner[i - 1]!]
    flat(t, [a, b, c, d], WALK + 0.004, STONE)
    face(t, a, b, ASPHALT - 0.01, WALK + 0.004, shade(STONE, 0.82), a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1])
  }
}

/** Płyty chodnikowe w prostokącie; każda trochę inna, a czasem jedna zapadnięta */
function slabs(t: Tile, d: Dir, a0: number, a1: number, o0: number, o1: number, color: string): void {
  if (!detail.high) {
    flat(t, sideRect(d, a0, a1, o0, o1), WALK, color)
    return
  }
  flat(t, sideRect(d, a0, a1, o0, o1), WALK - 0.005, shade(color, 0.72))
  const [na, no] = [Math.max(1, Math.round((a1 - a0) / 0.115)), Math.max(1, Math.round((o1 - o0) / 0.1))]
  const g = 0.0035
  for (let i = 0; i < na; i++)
    for (let j = 0; j < no; j++) {
      const h = hash(t.x * 16 + i, t.y * 16 + j, d + 91)
      const [p, q] = [a0 + ((a1 - a0) * i) / na + g, a0 + ((a1 - a0) * (i + 1)) / na - g]
      const [m, n] = [o0 + ((o1 - o0) * j) / no + g, o0 + ((o1 - o0) * (j + 1)) / no - g]
      flat(t, sideRect(d, p, q, m, n), h % 53 ? WALK : WALK - 0.004, shade(color, 0.93 + (h % 7) * 0.02))
    }
}

/** Chodniki zajęte przez przystanki tramwajowe */
let perony: ReadonlySet<number> = new Set()

/** Kształt na polu: (u, v) od środka, lokalne +Z w stronę (fu, fv) */
function put(t: Tile, shape: Shape, u: number, v: number, fu: number, fv: number, up = WALK, scale = 1): void {
  t.batch.add(shape, t.x + 0.5 + u, heightAt(t, u, v) + up, t.y + 0.5 + v, Math.atan2(fu, fv), scale)
}

/** Czy na sąsiednim polu zaczyna się wiadukt, a jego podjazd zajmuje i to */
const podWiaduktem = ({x, y, mask}: Tile): boolean =>
  (mask & SKOSY ? dirsOf(mask) : SIDES).some(d => world.crossings.get(tileKey(x + DX[d], y + DY[d]))?.category === 'W')

// --- Oznaczenia ---

const PAINT_UP = ASPHALT + 0.005
const line = (t: Tile, d: Dir, a0: number, a1: number, o0: number, o1: number, color = PAINT, up = PAINT_UP): void =>
  flat(t, sideRect(d, a0, a1, o0, o1), up, color)

/** Strzałka na pasie dla jadących w stronę `d` */
function arrow(t: Tile, d: Dir, options: readonly Dir[]): void {
  // W układzie strony `d` prawy pas ma dodatnie `a`
  const [m, o] = [0.145, ramie(d) - 0.7]
  const head = (p: P2, q: P2, r: P2): void =>
    flat(
      t,
      [p, q, r].map(([a, b]) => sideAt(d, a, b)),
      PAINT_UP,
      PAINT
    )
  line(t, d, m - 0.011, m + 0.011, o, o + 0.17)
  if (options.includes(d)) head([m - 0.034, o + 0.17], [m + 0.034, o + 0.17], [m, o + 0.25])
  for (const k of [1, -1] as const) {
    if (!options.some(side => Math.sign(turnBetween(d, side)) === k)) continue
    line(t, d, Math.min(m, m + k * 0.05), Math.max(m, m + k * 0.05), o + 0.08, o + 0.102)
    head([m + k * 0.05, o + 0.057], [m + k * 0.05, o + 0.125], [m + k * 0.1, o + 0.091])
  }
}

function markings(t: Tile, kind: 'miasto' | 'szosa' | 'wies'): void {
  const {x, y, mask} = t
  const h = hash(x, y, 31)
  const town = kind === 'miasto'
  const z = czytaj(world.pasy(x, y))
  if (kind === 'wies' || (z?.rola === 'prosta' && z.przekroj.pasy.length < 2)) {
    // Linii nikt tu nie malował, a łaty są tak samo
  } else if (straight(mask) || prostoNaSkos(mask)) {
    for (const d of dirsOf(mask)) {
      // Na skos do krawędzi pola jest dalej, a znaki trzymają się skrzyżowania
      const e = ramie(d) - 0.5
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const cross = town && junction(nx, ny) && plain(nx, ny)
      const rails = world.naZiemi('rail', nx, ny) !== 0 && world.crossings.get(tileKey(nx, ny))?.category !== 'W'
      if (cross) {
        // Zebra, linia zatrzymania, ciągła między pasami i strzałka
        for (let i = 0; i < 5; i++) line(t, d, -0.253 + i * 0.112, -0.195 + i * 0.112, 0.29 + e, 0.45 + e)
        line(t, d, 0.015, 0.28, 0.205 + e, 0.235 + e)
        line(t, d, -0.011, 0.011, 0, 0.235 + e)
        arrow(t, d, waysOn(x, y, d))
      } else if (rails && e) {
        // Linię zatrzymania ma już sam przejazd, a przy torze na wprost rogatki stoją dalej
        line(t, d, -0.011, 0.011, 0, world.rail(nx, ny) & SKOSY ? ramie(d) : 0.25)
      } else if (rails) {
        line(t, d, 0.015, 0.28, 0.36, 0.4)
        line(t, d, -0.011, 0.011, 0, 0.4)
      } else if (e) {
        // Trzy kreski na dłuższe pole, w tym środkowa z dwóch połówek
        line(t, d, -0.011, 0.011, 0, 0.125)
        line(t, d, -0.011, 0.011, 0.346, 0.596)
      } else line(t, d, -0.011, 0.011, 0.11, 0.37)
    }
  } else if (countDirs(mask) === 2 && mask & SKOSY) dashes(t, 0, 0.011, false)
  else if (countDirs(mask) === 2) {
    const [a, b] = dirsOf(mask) as [Dir, Dir]
    // Zakręt: linia biegnie po łuku wokół narożnika
    const [cu, cv] = [(DX[a] + DX[b]) / 2, (DY[a] + DY[b]) / 2]
    const from = Math.atan2(DY[a] / 2 - cv, DX[a] / 2 - cu)
    let sweep = Math.atan2(DY[b] / 2 - cv, DX[b] / 2 - cu) - from
    if (sweep > Math.PI) sweep -= Math.PI * 2
    if (sweep < -Math.PI) sweep += Math.PI * 2
    for (const [k0, k1] of [
      [0.08, 0.24],
      [0.26, 0.42],
      [0.58, 0.74],
      [0.76, 0.92]
    ] as const) {
      const at = (k: number, r: number): P2 => [cu + Math.cos(from + sweep * k) * r, cv + Math.sin(from + sweep * k) * r]
      flat(t, [at(k0, 0.489), at(k1, 0.489), at(k1, 0.511), at(k0, 0.511)], PAINT_UP, PAINT)
    }
  }
  if (!detail.high) return
  // Łaty: każda kolejna ekipa miała inny odcień asfaltu
  const n = h % 7 === 0 ? 3 : h % 3 === 0 ? 1 : 0
  // Załamanie na skos mija środek pola, a łata w trawie wyglądałaby jak pomyłka nawet u nas
  const luk = mask & SKOSY && countDirs(mask) === 2 && !prostoNaSkos(mask) ? os(mask) : null
  const [mu, mv] = luk ? luk[luk.length >> 1]! : [0, 0]
  for (let i = 0; i < n; i++) {
    const q = hash(x * 5 + i, y, 37)
    const [u, v] = [mu + ((q % 100) / 100 - 0.5) * 0.36, mv + (((q >>> 7) % 100) / 100 - 0.5) * 0.36]
    const [w, l, a] = [0.05 + ((q >>> 14) % 10) * 0.008, 0.04 + ((q >>> 18) % 10) * 0.007, ((q >>> 22) % 10) * 0.05 - 0.2]
    const [c, k] = [Math.cos(a), Math.sin(a)]
    const spot = (p: number, r: number): P2 => [u + p * w * c - r * l * k, v + p * w * k + r * l * c]
    flat(t, [spot(-1.1, -1.15), spot(1.1, -1.15), spot(1.1, 1.15), spot(-1.1, 1.15)], ASPHALT + 0.0015 + i * 0.001, '#3a3c46')
    flat(
      t,
      [spot(-1, -1), spot(1, -1), spot(1, 1), spot(-1, 1)],
      ASPHALT + 0.002 + i * 0.001,
      nth(['#4a4d58', '#656874', '#50525c'], q >>> 9)
    )
  }
  if (h % 5 === 2 && plain(x, y)) {
    // Studzienka
    const [u, v] = [mu + ((h >>> 5) & 1 ? 1 : -1) * 0.13, mv + ((h >>> 6) & 1 ? 1 : -1) * 0.13]
    const ring = (r: number): P2[] =>
      Array.from({length: 8}, (_, i) => [u + Math.cos((i / 8) * Math.PI * 2) * r, v + Math.sin((i / 8) * Math.PI * 2) * r] as const)
    flat(t, ring(0.056), ASPHALT + 0.0045, '#80818a')
    flat(t, ring(0.045), ASPHALT + 0.0055, '#33353f')
    flat(t, ring(0.02), ASPHALT + 0.0065, '#5a5d69')
  }
  if (h % 61 === 7 && plain(x, y) && straight(mask)) {
    const side = turn(dirsOf(mask)[0]!, 2)
    put(t, U.pothole(h >>> 9), DX[side] * 0.14, DY[side] * 0.14, DX[side], DY[side], ASPHALT)
    if (h & 256) put(t, U.cone(0), DX[side] * 0.14 + DY[side] * 0.19, DY[side] * 0.14 + DX[side] * 0.19, 0, 1, ASPHALT)
  }
}

/** Pasy tam, gdzie do prostej ulicy dochodzi chodnik. Na polnej nikt by ich nie namalował, bo nie ma na czym. */
function crosswalk(t: Tile): void {
  if (
    t.type.level < 2 ||
    !(straight(t.mask) || prostoNaSkos(t.mask)) ||
    world.naZiemi('tram', t.x, t.y) ||
    !DIRS.some(d => pathOn(t.x, t.y, d))
  )
    return
  zebra(t, dirsOf(t.mask)[0]!, PAINT_UP)
}

// --- Ulica w mieście ---

const ARC = 4

function corner(t: Tile, su: number, sv: number, color: string): number {
  const [hasU, hasV] = [hasDir(t.mask, su > 0 ? 2 : 6), hasDir(t.mask, sv > 0 ? 4 : 0)]
  const at = (u: number, v: number): P2 => [su * u, sv * v]
  if (hasU && hasV) {
    const r = 0.15
    const c = HALF + r
    const arc = (k: number): P2[] =>
      Array.from({length: ARC + 1}, (_, i) => at(c - k * Math.sin((i / ARC) * (Math.PI / 2)), c - k * Math.cos((i / ARC) * (Math.PI / 2))))
    const edge = [at(0.5, HALF), ...arc(r), at(HALF, 0.5)]
    const inner = [at(0.5, HALF + CURB), ...arc(r - CURB), at(HALF + CURB, 0.5)]
    flat(t, [at(0.5, 0.5), ...inner], WALK, color)
    // Żółte płyty z wypustkami przed pasami
    if (detail.high)
      for (const [a, b] of [
        [0.45, 0.34],
        [0.34, 0.45]
      ] as const)
        flat(
          t,
          [at(a - 0.035, b - 0.02), at(a + 0.035, b - 0.02), at(a + 0.035, b + 0.02), at(a - 0.035, b + 0.02)],
          WALK + 0.003,
          '#d9b45a'
        )
    curb(t, edge, inner)
    return 0
  }
  if (hasU || hasV) {
    // Ramię biegnie wzdłuż jednej osi, a krawężnik po jego boku
    const d: Dir = hasU ? (sv > 0 ? 4 : 0) : su > 0 ? 2 : 6
    if (bayAt(t.x, t.y, d)) return 0
    const sign = hasU ? su * (DX[d] - DY[d]) : sv * (DX[d] - DY[d])
    const [a0, a1] = sign > 0 ? [HALF, 0.5] : [-0.5, -HALF]
    slabs(t, d, a0, a1, HALF + CURB, 0.5, color)
    const [o, i] = [HALF, HALF + CURB]
    curb(t, [sideAt(d, a0, o), sideAt(d, a1, o)], [sideAt(d, a0, i), sideAt(d, a1, i)])
    return 0
  }
  flat(t, [at(HALF, HALF), at(0.5, HALF), at(0.5, 0.5), at(HALF, 0.5)], WALK, color)
  // Zewnętrzny łuk zakrętu albo zatoczka na końcu ślepej ulicy
  const R = countDirs(t.mask) === 2 ? 0.3 : 0.12
  const c = HALF - R
  const arc = (k: number): P2[] =>
    Array.from({length: ARC + 1}, (_, i) => at(c + k * Math.sin((i / ARC) * (Math.PI / 2)), c + k * Math.cos((i / ARC) * (Math.PI / 2))))
  const [edge, inner] = [arc(R), arc(R + CURB)]
  for (let i = 1; i <= ARC; i++) flat(t, [at(HALF + CURB, HALF + CURB), inner[i - 1]!, inner[i]!], WALK, color)
  curb(t, edge, inner)
  return R
}

const naTorze = (t: Tile, u: number, v: number): boolean => t.szyny.length > 0 && naSzynach(t.szyny, t.x + 0.5 + u, t.y + 0.5 + v)

const furniture = (t: Tile, d: Dir, shape: Shape, a: number, o = 0.42, scale = 1): void => {
  const [u, v] = sideAt(d, a, o)
  if (naTorze(t, u, v)) return
  put(t, shape, u, v, -DX[d], -DY[d], WALK, scale)
}

function lamp(t: Tile, u: number, v: number, fu: number, fv: number, grand: boolean, up = WALK): void {
  if (naTorze(t, u, v)) return
  const l = Math.hypot(fu, fv)
  put(t, U.streetLamp(grand ? 1 : 0), u, v, fu, fv, up)
  t.posts.push(t.x + 0.5 + u, t.y + 0.5 + v, 0.06)
  const reach = grand ? 0.05 : U.LAMP_REACH
  t.lamps.push({
    x: t.x + 0.5 + u + (fu / l) * reach,
    y: heightAt(t, u, v) + up + (grand ? 0.8 : U.LAMP_HIGH - 0.02),
    z: t.y + 0.5 + v + (fv / l) * reach,
    r: 2.1,
    color: '#ffb260',
    power: 1.35,
    halo: grand ? 1.25 : 1
  })
  const h = hash(t.x, t.y, 19)
  t.party.add(U.lampStar(h), t.x + 0.5 + u, heightAt(t, u, v) + WALK, t.y + 0.5 + v, Math.atan2(fu, fv))
}

/** Wszystko, co stoi na chodniku po stronie `d` */
function dress(t: Tile, d: Dir, side: number, pop: number, central: boolean): void {
  const {x, y} = t
  const h = hash(x * 2 + side, y * 2, 67)
  const n = kolejne(t)
  if ((n & 1) === 0 && ((n >> 1) & 1) === side) {
    // Tam, gdzie tramwaj ścina róg, latarnia staje na drugim końcu pola
    const at = [0.42, -0.42].map(a => sideAt(d, a, world.naZiemi('tram', x, y) ? 0.47 : 0.335)).find(([u, v]) => !naTorze(t, u, v))
    if (at) lamp(t, ...at, -DX[d], -DY[d], central)
  }
  // Przed tramwajem auta uciekają na chodnik, więc na ulicy z torami nic na nim nie rośnie
  if (world.naZiemi('tram', x, y)) return
  if (!detail.high) return
  const k = (h >>> 4) % 100
  const v = h >>> 11
  // Drzwi domów wypadają w środku pola, więc meble stoją bliżej jego krawędzi
  const a = h & 1 ? 0.3 : -0.3
  if (pop < 500 || !world.occupied(x + DX[d], y + DY[d])) {
    if (k < 9) furniture(t, d, drzewko(v, t), a)
    else if (k < 15) furniture(t, d, U.benchAndBin(v), a * 0.6, 0.44)
    else if (k < 20) furniture(t, d, U.hydrant(v), a, 0.36)
    else if (k < 24) furniture(t, d, U.mailbox(v), a, 0.44)
    else if (k < 27) furniture(t, d, U.planter(v), a)
    return
  }
  if (k < 24) furniture(t, d, drzewko(v, t), a, 0.4)
  else if (k < 36) furniture(t, d, U.benchAndBin(v), a * 0.6, 0.44)
  else if (k < 46) furniture(t, d, U.planter(v), a, 0.4)
  else if (k < 50) furniture(t, d, U.hydrant(v), a, 0.35)
  else if (k < 54) furniture(t, d, U.mailbox(v), a, 0.44)
  else if (k < 59) furniture(t, d, U.adPillar(v), a, 0.4)
  else if (k < 65) furniture(t, d, U.bikeRack(v), a, 0.41)
  else if (k < 68) furniture(t, d, U.newsstand(v), a, 0.42)
  else if (k < 72) {
    const [p, q] = sideAt(d, a, 0.33)
    put(t, U.roadSign(v & 1 ? 'postoj' : 'trzydziesci'), p, q, -DY[d] * Math.sign(DX[d] - DY[d] || 1), DX[d], WALK)
  }
}

/** Jezdnia między krawężnikami; w miejskim skrzyżowaniu rogi są ciaśniejsze niż na szosie */
function paveStreet(t: Tile): void {
  lay(t, t.type, detail.high)
  t.s.look({season: 'odsniezany'})
}

/** Chodnik wzdłuż brzegu, który nie trzyma się siatki pól: rzędy płyt w poprzek, a krawężnik jednym ciągiem */
function chodnikNaSkos(t: Tile, color: string): void {
  if (detail.high) for (const k of kliny(t.mask)) pasek(t, brzeg(k, HALF + CURB), brzeg(k, 0.5), WALK - 0.005, shade(color, 0.72), 1, 0)
  for (const k of kliny(t.mask)) {
    const [jezdnia, brzegu, koniec] = [brzeg(k, HALF), brzeg(k, HALF + CURB), brzeg(k, 0.5)]
    pasek(t, brzegu, koniec, WALK, color, detail.high ? 2 : 1, detail.high ? 0.0035 : 0)
    curb(t, jezdnia, brzegu)
    for (let i = 1; i < koniec.length; i++) {
      const [a, b, c, d] = [koniec[i - 1]!, koniec[i]!, brzegu[i]!, brzegu[i - 1]!]
      face(t, a, b, -0.3, WALK, '#8f887c', a[0] + b[0] - c[0] - d[0], a[1] + b[1] - c[1] - d[1])
    }
  }
}

/** Pas między dwiema łamanymi o tej samej liczbie punktów. Z `rzedy` większym od jednego dzieli się na płyty. */
function pasek(t: Tile, m: readonly P2[], n: readonly P2[], up: number, color: string, rzedy: number, g: number): void {
  const na = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
  for (let i = 1; i < m.length; i++) {
    const [a, b, c, d] = [m[i - 1]!, m[i]!, n[i]!, n[i - 1]!]
    if (rzedy === 1 && !g) {
      flat(t, [a, b, c, d], up, color)
      continue
    }
    const long = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - d[0], c[1] - d[1])) / 2
    const ile = rzedy > 1 ? Math.max(1, Math.round(long / 0.115)) : 1
    const [gx, gy] = [g / long, g / 0.18]
    for (let j = 0; j < ile; j++)
      for (let r = 0; r < rzedy; r++) {
        const [x0, x1, y0, y1] = [j / ile + gx, (j + 1) / ile - gx, r / rzedy + gy, (r + 1) / rzedy - gy]
        const at = (x: number, y: number): P2 => na(na(a, b, x), na(d, c, x), y)
        const h = hash(Math.round((t.x + at(x0, y0)[0]) * 32), Math.round((t.y + at(x0, y0)[1]) * 32), 91)
        const plyta = rzedy > 1 ? shade(color, 0.93 + (h % 7) * 0.02) : color
        flat(t, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], rzedy > 1 && h % 53 === 0 ? up - 0.004 : up, plyta)
      }
  }
}

/** Ulica w mieście, która choć jednym ramieniem idzie na skos */
function skosnaUlica(t: Tile, pop: number, central: boolean, color: string): void {
  const {x, y, mask} = t
  chodnikNaSkos(t, color)
  if (t.type.key === 'asfalt') markings(t, 'miasto')
  crosswalk(t)
  if (podWiaduktem(t)) return
  const dirs = dirsOf(mask)
  const main = naprzeciw(mask)
  if (dirs.length === 2 && main !== undefined) {
    for (const [side, d] of [turn(main, -2), turn(main, 2)].entries()) if (!pathOn(x, y, d)) dress(t, d, side, pop, central)
    return
  }
  if (dirs.length < 3) {
    const [u, v] = [-dirs.reduce<number>((a, d) => a + UX[d]!, 0), -dirs.reduce<number>((a, d) => a + UY[d]!, 0)]
    // Oś łuku mija środek pola, więc latarnia staje tyle samo za krawężnikiem, a nie za środkiem
    const far = (dirs.length === 1 ? 0.41 : 0.41 - (turnBetween(opposite(dirs[0]!), dirs[1]!) & 1 ? 0.099 : 0.293)) / Math.hypot(u, v)
    return lamp(t, u * far, v * far, -u, -v, central && dirs.length === 2)
  }
  const swiatla = signalled(x, y)
  const ramiona = world.mapa.ziemia(x, y)?.ramiona ?? []
  for (const r of ramiona) {
    if (!swiatla && r.znak !== 'ustap') continue
    const go = opposite(r.d)
    const p = signalSpot(go)
    put(t, swiatla ? U.trafficLight(0) : U.roadSign(hash(x, y, 23) & 1 ? 'stop' : 'ustap'), p.x - 0.5, p.z - 0.5, -UX[go]!, -UY[go]!)
  }
  if (swiatla) return
  // Latarnia staje w klinie, w którym jest na nią najwięcej miejsca
  const k = kliny(mask).toSorted((a, b) => b.kat - a.kat)[0]!
  const [a, b] = [brzeg(k, 0.42), brzeg(k, 0.52)]
  const m = a.length >> 1
  lamp(t, a[m]![0], a[m]![1], a[m]![0] - b[m]![0], a[m]![1] - b[m]![1], central)
}

function townRoad(t: Tile): void {
  const {x, y, mask} = t
  const town = world.townAt(x, y)!
  const pop = town.population
  const central = pop >= 1500 && Math.hypot(x - town.x, y - town.y) < 9
  const color = central ? '#bcae98' : SLABS
  const h = hash(x, y, 23)
  t.s.look({season: 'odsniezany'})
  paveStreet(t)
  if (mask & SKOSY) return skosnaUlica(t, pop, central, color)
  const trims = new Map<string, number>()
  for (const su of [-1, 1]) for (const sv of [-1, 1]) trims.set(`${su},${sv}`, corner(t, su, sv, color))
  const near = podWiaduktem(t)
  for (const [side, d] of SIDES.filter(k => !hasDir(mask, k)).entries()) {
    face(t, sideAt(d, -0.5, 0.5), sideAt(d, 0.5, 0.5), -0.3, WALK, '#8f887c', DX[d], DY[d])
    if (bayAt(x, y, d)) {
      flat(t, sideRect(d, -0.5, 0.5, HALF, 0.49), ASPHALT + 0.001, '#74727c')
      for (const a of [-0.48, 0.48]) line(t, d, a - 0.009, a + 0.009, HALF, 0.48)
      line(t, d, -0.5, 0.5, HALF - 0.004, HALF + 0.008)
      flat(t, sideRect(d, -0.5, 0.5, 0.48, 0.5), WALK, STONE)
      face(t, sideAt(d, -0.5, 0.48), sideAt(d, 0.5, 0.48), ASPHALT, WALK, shade(STONE, 0.82), -DX[d], -DY[d])
      for (const k of dirsOf(mask)) {
        if (bayAt(x + DX[k], y + DY[k], d)) continue
        const end = (o: number): P2 => [DX[d] * o + DX[k] * 0.5, DY[d] * o + DY[k] * 0.5]
        face(t, end(HALF), end(0.5), ASPHALT, WALK, shade(STONE, 0.8), -DX[k], -DY[k])
      }
      const q = hash(x, y, d + 5)
      if (q % 10 < 8) {
        const [u, v] = sideAt(d, 0, 0.392)
        // Prawa strona jezdni: auto stoi przodem w stronę jazdy
        const go = turn(d, -2)
        t.batch.add(
          parkedShape(nth([0, 1, 2, 3, 8, 9, 10, 11, 13, 19, 4, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 33], q >>> 5)),
          x + 0.5 + u,
          heightAt(t, u, v) + ASPHALT,
          y + 0.5 + v,
          Math.atan2(-DY[go], DX[go])
        )
      }
      if (q % 10 > 7) furniture(t, d, U.parkMeter(0), 0.4, 0.485)
      continue
    }
    // Ile krawężnika zabiera łuk na każdym końcu
    const trim = (a: number): number => {
      const [u, v] = sideAt(d, a, HALF)
      return trims.get(`${Math.sign(u) || 1},${Math.sign(v) || 1}`) ?? 0
    }
    slabs(t, d, -HALF, HALF, HALF + CURB, 0.5, color)
    // Przed szynami, które idą przez chodnik na wprost, leżą żółte płyty z wypustkami
    if (detail.high && t.szyny.length && hasDir(world.naZiemi('tram', x, y), d) && hasDir(world.naZiemi('tram', x, y), opposite(d)))
      for (const a of [-0.285, 0.25]) flat(t, sideRect(d, a, a + 0.035, 0.335, 0.485), WALK + 0.003, '#d9b45a')
    const [a0, a1] = [-HALF + trim(-HALF), HALF - trim(HALF)]
    if (a1 > a0) curb(t, [sideAt(d, a0, HALF), sideAt(d, a1, HALF)], [sideAt(d, a0, HALF + CURB), sideAt(d, a1, HALF + CURB)])
    if (straight(mask) && !near && !t.goly && !perony.has(tileKey(x, y)) && !pathOn(x, y, d)) dress(t, d, side, pop, central)
  }
  if (t.type.key === 'asfalt') markings(t, 'miasto')
  crosswalk(t)
  if (near) return
  const n = countDirs(mask)
  if (signalled(x, y)) {
    for (const d of SIDES) {
      const p = signalSpot(d)
      put(t, U.trafficLight(0), p.x - 0.5, p.z - 0.5, -DX[d], -DY[d])
    }
  } else if (n > 2) {
    for (const d of dirsOf(mask)) {
      // Podporządkowani są ci, którzy dojeżdżają z boku
      if (n === 3 && hasDir(mask, opposite(d))) continue
      if (n === 4 && (d === 0 || d === 4)) continue
      const go = opposite(d)
      const p = signalSpot(go)
      put(t, U.roadSign(h & 1 ? 'stop' : 'ustap'), p.x - 0.5, p.z - 0.5, -DX[go], -DY[go])
    }
    const [u, v] = [h & 2 ? 0.42 : -0.42, h & 4 ? 0.42 : -0.42]
    lamp(t, u, v, -u, -v, central)
  } else if (n < 2 || !straight(mask)) {
    const list = dirsOf(mask)
    const [u, v] = [-list.reduce<number>((a, d) => a + DX[d], 0), -list.reduce<number>((a, d) => a + DY[d], 0)]
    if (n === 2) lamp(t, u * 0.41, v * 0.41, -u, -v, central)
    else if (n === 1) lamp(t, u * 0.4, v * 0.4, -u, -v, false)
  }
  // Brama ze świateł co cztery pola śródmieścia
  if (central && straight(mask) && plain(x, y) && ((x + y) & 3) === 1 && !przystanek(x, y))
    t.party.add(U.lightGate(h), x + 0.5, t.level + WALK, y + 0.5, mask & 1 ? 0 : Math.PI / 2)
}

// --- Szosa i most ---

/** Co stoi przy drodze przez wieś: ławka albo skrzynka, a latarnie dopiero wtedy, gdy ktoś dociągnie tu porządną drogę */
function villageSide(t: Tile, h: number): void {
  const {x, y, mask} = t
  if (przystanek(x, y)) return
  const main = mask & SKOSY ? naprzeciw(mask) : undefined
  // Przy skosie wolne są tylko boki, bo rogami pola biegnie sama droga
  const free = mask & SKOSY ? (main === undefined ? [] : [turn(main, 2), turn(main, -2)]) : SIDES.filter(d => !hasDir(mask, d))
  const lit = t.type.city === true
  if (countDirs(mask) > 2) {
    if (!lit || mask & SKOSY) return
    const [u, v] = [h & 2 ? 0.42 : -0.42, h & 4 ? 0.42 : -0.42]
    lamp(t, u, v, -u, -v, false, GRAVEL)
    return
  }
  const d = free[h % free.length]
  if (d === undefined || (countDirs(mask) === 2 && !straight(mask) && main === undefined)) return
  if (lit && (countDirs(mask) === 1 || kolejne(t) % 8 === 0)) {
    const [u, v] = sideAt(d, 0, 0.42)
    lamp(t, u, v, -DX[d], -DY[d], false, GRAVEL)
  } else if (detail.high && h % 11 < 2) {
    const [u, v] = sideAt(d, h & 1 ? 0.3 : -0.3, 0.42)
    put(t, h % 11 ? U.mailbox(h >>> 9) : U.benchAndBin(h >>> 9), u, v, -DX[d], -DY[d], GRAVEL)
  }
}

/** Ile trawy zostaje między krawędzią pola a jezdnią, która przez nie biegnie; tyle dokłada chodnik, który do niej dochodzi */
function gapTo(x: number, y: number, d: Dir): number {
  if (footAt(world, x, y) || world.naZiemi('rail', x, y) || isWater(world.kind(x, y))) return 0
  const mask = carMask(world, x, y)
  const ulica = isStreet(x, y)
  if (mask & SKOSY && countDirs(mask) === 2 && !prostoNaSkos(mask)) {
    // Załamanie na skos odsuwa się od brzegu pola, więc jezdni trzeba poszukać
    const {half, soft} = lookOf(world.surface(x, y))
    const w = ulica ? 0.5 : half - (soft ? 0.05 : 0)
    let far = ramie(d)
    while (far > 0 && glebokosc(mask, w - 0.03, -UX[d]! * far, -UY[d]! * far) < 0) far -= 0.02
    return 0.5 - far
  }
  if (ulica) return 0
  const z = czytaj(world.pasy(x, y))
  if (z) return z.rola === 'prosta' ? z.przekroj.wide / 2 - z.przekroj.half : 0
  const {half, soft} = lookOf(world.surface(x, y))
  return 0.5 - half + (soft ? 0.05 : 0)
}

/** O ile chodnik wychodzi za krawędź pola po stronie `d`, żeby dojść do samej jezdni */
const siega = (x: number, y: number, d: Dir): number =>
  gapTo(x + DX[d], y + DY[d], d) + (footAt(world, x + DX[d], y + DY[d]) ? 0 : ramie(d) - 0.5)

/** Droga za miastem, przez wieś albo po moście: rysuje ją sama nawierzchnia, a tu stoi to, co obok niej */
function openRoad(t: Tile): void {
  const {x, y, mask, type} = t
  const deck = isWater(world.kind(x, y))
  const village = world.townAt(x, y) !== undefined
  const n = countDirs(mask)
  const near = podWiaduktem(t)
  if (!deck && !(mask & SKOSY))
    // Skarpa zasłania szparę, gdy droga idzie po zboczu
    for (const d of SIDES) if (!hasDir(mask, d)) face(t, sideAt(d, -0.5, 0.42), sideAt(d, 0.5, 0.42), -0.3, 0.012, '#8f8a62', DX[d], DY[d])
  if (szybka(type.id) && !deck) {
    t.otwarte = SIDES.filter(d => !hasDir(mask, d) && otwarte(x, y, d))
    if (!near) tabliceSzybkiej(t)
  }
  pave(t, type, {
    high: detail.high,
    deck,
    around: {plaza: d => plazaAt(world, x, y, d), reach: d => siega(x, y, d)}
  })
  if (type.key === 'asfalt') markings(t, village ? 'wies' : 'szosa')
  if (type.foot) return
  crosswalk(t)
  if (deck || near) return
  if (village) villageSide(t, hash(x, y, 23))
  if (n === 1 && quay(t)) return
  if (village) return
  if (n === 3 && type.key !== 'polna' && type.key !== 'bale')
    for (const d of dirsOf(mask)) {
      if (hasDir(mask, opposite(d))) continue
      const go = opposite(d)
      const p = signalSpot(go)
      put(t, U.roadSign('ustap'), p.x - 0.5, p.z - 0.5, -DX[go], -DY[go], 0)
    }
  if (type.key === 'asfalt') {
    const skos = prostoNaSkos(mask)
    if (n === 2 && !straight(mask) && !skos) {
      // Tablice na zewnątrz zakrętu, bo ktoś już kiedyś pojechał prosto. Załamanie o 45 stopni widać bez nich.
      const [p, q] = dirsOf(mask) as [Dir, Dir]
      if (Math.abs(turnBetween(opposite(p), q)) < 2) return
      const [u, v] = [-(UX[p]! + UX[q]!) * 0.33, -(UY[p]! + UY[q]!) * 0.33]
      put(t, U.chevron(0), u, v, -u, -v, 0)
    } else if ((straight(mask) || skos) && kolejne(t) % 2 === 0 && !przystanek(x, y)) {
      const d = dirsOf(mask)[0]!
      for (const m of [-0.4, 0.4]) {
        const [u, v] = sideAt(d, m, 0.5)
        t.batch.add(U.roadPost(0), x + 0.5 + u, heightAt(t, u, v) + 0.02, y + 0.5 + v, Math.atan2(DX[d], DY[d]))
        t.posts.push(x + 0.5 + u, y + 0.5 + v, 0.04)
      }
    }
  }
}

/** Tablice na początku i na końcu autostrady albo ekspresówki szerokiej na jedno pole */
function tabliceSzybkiej(t: Tile): void {
  const {x, y, mask, type} = t
  if (!straight(mask)) return
  const konce = dirsOf(mask).map(d => ({d, koniec: koniecSzybkiej(widok, {x, y}, {wide: 1}, turn(d, 2), d)}))
  const ile = konce.reduce((n, {koniec}) => n + (koniec?.far ?? 9), 1)
  for (const {d, koniec} of konce)
    for (const {kind, wjazd} of tabliceNa(type.key, koniec, ile, koniec?.za ? szybka(koniec.za.surface) : false)) {
      // Zawsze po prawej ręce tego, kto ją czyta: wjeżdżający jedzie od granicy, a zjeżdżający do niej
      const bok = turn(d, wjazd ? -2 : 2)
      const k = wjazd ? 1 : -1
      put(t, tablica(kind), DX[d] * 0.22 + DX[bok] * 0.53, DY[d] * 0.22 + DY[bok] * 0.53, DX[d] * k, DY[d] * k, 0)
    }
}

/** Droga, która kończy się na brzegu: z polnej robi się bród, a na lepszej stoi zapora */
function quay(t: Tile): boolean {
  const {x, y, mask, type} = t
  const d = opposite(dirsOf(mask)[0]!)
  if (!isWater(world.kind(x + DX[d], y + DY[d])) || world.bridge(x + DX[d], y + DY[d])) return false
  const soft = lookOf(type.id).soft || type.key === 'kamienna'
  if (soft) {
    // Koleiny schodzą do wody i ktoś naprawdę tędy jeździ
    const at = (a: number, o: number, up: number): Vec => {
      const [u, v] = sideAt(d, a, o)
      return [x + 0.5 + u, t.level + up, y + 0.5 + v]
    }
    const slope = [
      [0.1, 0.024],
      [0.5, 0.008],
      [0.78, -0.2],
      [1.15, -0.42]
    ] as const
    t.s.look({season: 'zwykly'})
    for (let i = 1; i < slope.length; i++) {
      const [[o0, h0], [o1, h1]] = [slope[i - 1]!, slope[i]!]
      const w0 = 0.27 + (i - 1) * 0.05
      const w1 = 0.27 + i * 0.05
      const lay = (a0: number, a1: number, b0: number, b1: number, lift: number, c: string): void => {
        const [p, q, r, s] = [at(a0, o0, h0 + lift), at(a1, o0, h0 + lift), at(b1, o1, h1 + lift), at(b0, o1, h1 + lift)]
        t.s.quad(p, q, r, s, c)
      }
      lay(w0, -w0, w1, -w1, 0, shade('#a08a62', 1 - i * 0.05))
      for (const m of [-0.14, 0.14]) lay(m + 0.045, m - 0.045, m + 0.045, m - 0.045, 0.006, shade('#7d6442', 1 - i * 0.04))
    }
    t.s.look()
  }
  const [u, v] = sideAt(d, soft ? 0.4 : 0, soft ? 0.3 : 0.34)
  put(t, soft ? U.fordSign(0) : U.roadEnd(0), u, v, -DX[d], -DY[d], soft ? 0 : 0.02)
  return true
}

/** Pole z torem: płyty i szyny kładzie tor, więc jezdnia musi leżeć płasko pod nimi */
function railRoad(t: Tile): void {
  if (world.crossings.get(tileKey(t.x, t.y))?.category === 'W') return
  t.s.look({season: 'odsniezany'})
  const {tone} = lookOf(t.type.id)
  if (!isCrossing(world.naZiemi('rail', t.x, t.y), t.mask)) {
    // Na moście i przed nim szyny leżą w jezdni, a tor kładzie płyty sam
    t.hem = hemOf(t.rise, isWater(world.kind(t.x, t.y)))
    plate(t, HALF, 0.019, tone)
    return
  }
  const w = Math.max(0.42, lookOf(t.type.id).half)
  for (const d of dirsOf(t.mask)) flat(t, sideRect(d, -w, w, 0, ramie(d)), 0.022, tone)
}

/** Droga z własnym przekrojem albo skrzyżowanie, na którym taka się kończy. False = zwykłe pole, które rysuje się jak zawsze. */
function wideRoad(k: Kartka, x: number, y: number, mask: number, code: number): boolean {
  const z = czytaj(code)
  if (!z) {
    if (countDirs(mask) < 3 || world.naZiemi('rail', x, y) || !world.mapa.ziemia(x, y)?.ramiona?.some(a => a.przekroj)) return false
    rysujSkrzyzowanie(k, x, y)
  } else if (z.rola === 'wezel') {
    // Minirondo to zwykłe skrzyżowanie z talerzem na środku; resztę maluje wezly.ts
    if (world.spis.ziemia(x, y)?.type !== 'rondo-mini') return true
    if (!world.mapa.ziemia(x, y)?.ramiona?.some(a => a.przekroj)) return false
    rysujSkrzyzowanie(k, x, y)
  } else if (z.rola === 'luk') rysujLuk(k, x, y)
  else if (z.rola === 'zalom') rysujZalom(k, x, y)
  else if (z.rola === 'skos') {
    // Plaster rysuje pole, przez którego środek biegnie oś
    if (z.kol === rzedy(z.przekroj.wide)) rysujPlaster(k, x, y)
  } else if (z.rola === 'skrzyzowanie') {
    if (!z.dx && !z.dy) rysujSkrzyzowanie(k, x, y)
  } else if (z.rola === 'prosta') {
    if (z.przekroj.wide > 1) {
      if (!z.kol) rysujPlaster(k, x, y)
      return true
    }
    // Kostka i płyty mają własny rysunek, a na moście i na torze jezdnia jest zwykła
    if (!ASPHALTS.has(typeAt(x, y).key) || isWater(world.kind(x, y)) || world.naZiemi('rail', x, y)) return false
    const from = dirsOf(mask).find(d => d !== z.dir)
    if (from === undefined || from === opposite(z.dir)) rysujPlaster(k, x, y)
    else rysujZakret(k, z.przekroj, x, y, z.dir, from)
  }
  return true
}

type Sheet = Pick<Tile, 's' | 'batch' | 'lamps' | 'party' | 'posts'>

/** Pole drogi bez rysunku: poziom i spadki w każdą stronę, w którą droga z niego wychodzi */
export function poleUlicy(x: number, y: number, mask = world.road(x, y)): Omit<Field, 's'> {
  const level = levelOf(x, y)
  const rise = [0, 0, 0, 0, 0, 0, 0, 0]
  for (const d of dirsOf(mask)) rise[d] = (levelOf(x + DX[d], y + DY[d]) - level) / 2
  return {x, y, mask, level, rise}
}

/** Strony, po których droga z tego pola wchodzi prosto na nabrzeże. Na to bez wjazdu dla aut dochodzi tylko jej koniec. */
function naNabrzeze(x: number, y: number, mask: number): readonly (Nabrzeze | null)[] | null {
  if (isWater(world.kind(x, y)) || world.naZiemi('rail', x, y)) return null
  const koniec = countDirs(mask) === 1
  const out = DIRS.map(d => {
    if (isDiagonal(d) || hasDir(mask, d)) return null
    const co = nabrzezeZa(world, x, y, d)
    return co === 'port' && !(koniec && hasDir(mask, opposite(d))) ? null : co
  })
  return out.some(co => co) ? out : null
}

/** Droga, która kończy się przy przystani: dochodzi do samego nabrzeża, a tam, gdzie auta nie wjadą, mówią o tym słupki i znak */
function drogaNaNabrzeze(k: Sheet, x: number, y: number, mask: number, nabrzeze: readonly (Nabrzeze | null)[]): void {
  const pelna = DIRS.reduce<number>((sum, d) => (nabrzeze[d] ? sum | (1 << d) : sum), mask)
  const t: Tile = {...k, ...poleUlicy(x, y, pelna), mask: pelna, s: k.s, type: typeAt(x, y), szyny: [], goly: true}
  const od = k.s.vertices
  const street = isStreet(x, y)
  if (street) townRoad(t)
  else openRoad(t)
  const z = stykiPola(x, y, pelna, street, {
    maska: (a, b) => (typeAt(a, b).foot ? footMask(world, a, b) : roads(a, b)),
    ulica: isStreet,
    siega: d => siega(x, y, d),
    nabrzeze: d => nabrzeze[d] ?? null
  })
  if (z) scal(t, od, z.half, z.skraj, z.styki, detail.high)
  for (const d of SIDES) {
    if (nabrzeze[d] !== 'port') continue
    const r = turn(d, 2)
    put(t, U.slupki(0), DX[d] * 0.4, DY[d] * 0.4, -DX[d], -DY[d], 0.02)
    put(t, U.roadSign('zakaz'), DX[d] * 0.3 + DX[r] * 0.44, DY[d] * 0.3 + DY[r] * 0.44, -DX[d], -DY[d], street ? WALK : 0)
    for (const a of [-0.21, 0, 0.21]) t.posts.push(x + 0.5 + DX[d] * 0.4 + DX[r] * a, y + 0.5 + DY[d] * 0.4 + DY[r] * a, 0.04)
  }
}

/** Jedno pole ulicy, szosy, chodnika albo mostu */
function drawTile(k: Sheet, x: number, y: number): void {
  // Na rampie wiaduktu nawierzchnia leży na górze, a tę kładzie wezly.ts
  if (world.wiadukt(x, y)?.rampa) return
  const path = typeAt(x, y).foot
  const mask = path ? footMask(world, x, y) : roads(x, y)
  if (!path && !world.pasy(x, y)) {
    const nabrzeze = naNabrzeze(x, y, mask)
    if (nabrzeze) return drogaNaNabrzeze(k, x, y, mask, nabrzeze)
  }
  if (!path && wideRoad({...k, high: detail.high, street: isStreet}, x, y, mask, world.pasy(x, y))) return
  const t: Tile = {...k, ...poleUlicy(x, y, path ? mask : undefined), mask, s: k.s, type: typeAt(x, y), szyny: []}
  if (world.naZiemi('rail', x, y)) return railRoad(t)
  const od = k.s.vertices
  const street = !isWater(world.kind(x, y)) && isStreet(x, y)
  if (street) t.szyny = szynyPrzez(x, y)
  if (street) townRoad(t)
  else openRoad(t)
  const z = stykiPola(x, y, mask, street, {
    maska: (a, b) => (typeAt(a, b).foot ? footMask(world, a, b) : roads(a, b)),
    ulica: isStreet,
    siega: d => siega(x, y, d)
  })
  if (z) scal(t, od, z.half, z.skraj, z.styki, detail.high)
  if (street && !path) for (const d of DIRS) if (pathOn(x, y, d)) zjazd(t, od, d)
  if (t.szyny.length) odslonSzyny(k.s, od, t.szyny, (px, pz) => heightAt(t, px - x - 0.5, pz - y - 0.5), lookOf(t.type.id).tone)
  // Taśma jedzie pod chodnikiem, a widać ją przez kratę w kanale (tasmy.ts)
  if (path)
    for (const w of kanalNa(x, y) ?? [])
      wytnij(
        k.s,
        od,
        w.map(([u, v]) => [x + 0.5 + u, y + 0.5 + v] as const)
      )
}

/** Tam, gdzie do ulicy dochodzi chodnik, krawężnik schodzi do jezdni; po drugiej stronie pasów też */
function zjazd(t: Tile, od: number, d: Dir): void {
  if (hasDir(t.mask, d) || world.naZiemi('tram', t.x, t.y)) return
  const waski = countDirs(t.mask) === 1 ? 0.08 : 0.17
  const [cx, cz] = [t.x + 0.5, t.y + 0.5]
  const grunt = (x: number, z: number): number => heightAt(t, x - cx, z - cz)
  for (const k of (straight(t.mask) || prostoNaSkos(t.mask)) && !pathOn(t.x, t.y, opposite(d)) ? [d, opposite(d)] : [d])
    obnizKraweznik(t.s, od, cx, cz, k, HALF, waski, grunt)
}

/** Jak daleko od środka mostu leży punkt, licząc wzdłuż niego */
const alongOf = (b: BridgeInfo): ((x: number, z: number) => number) => {
  const c = centreOfBridge(b)
  const long = stepLength(b.dir)
  return (x, z) => ((x - c.x) * DX[b.dir] + (z - c.y) * DY[b.dir]) / long
}

/** Kartka na bryłę, której nikt nie ustawi na ziemi: doniczka na przęśle spadłaby przy pierwszym statku */
const loose = (s: Shape): Sheet => ({s, batch: new Batch(), lamps: [], party: new Shape(), posts: []})

/** Jezdnia na przęśle zwodzonego, od `from` do `to` od środka mostu, w układzie jego modelu */
export function cutRoad(b: BridgeInfo, from: number, to: number): Shape {
  const s = new Shape()
  for (const q of tilesOfBridge(b)) if (world.road(q.x, q.y)) drawTile(loose(s), q.x, q.y)
  s.look()
  const c = centreOfBridge(b)
  const a = -turnOfBridge(b)
  const part = slice(s, alongOf(b), from, to)
  return new Shape().add(new Shape().add(part, -c.x, 0, -c.y), 0, 0, 0, a)
}

/** Ulice, szosy i mosty kawałka razem z latarniami i wszystkim, co stoi na chodniku */
export function* streetsLayer(c: ClientChunk): NaRaty<Built> {
  const s = new Shape()
  const party = new Shape()
  const batch = new Batch()
  const lamps: Lamp[] = []
  const posts: number[] = []
  perony = chodnikiPrzystankow()
  const x0 = c.cx * CHUNK
  const y0 = c.cy * CHUNK
  const wide: Kartka = {s, batch, lamps, high: detail.high, street: isStreet}
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    if (!c.road[i]) continue
    yield
    const x = x0 + (i % CHUNK)
    const y = y0 + Math.floor(i / CHUNK)
    // Jezdnię w tunelu kładzie tunnel.ts razem z jego ścianami
    if (isRock(world.kind(x, y)) || szerokaRura(world, x, y)) continue
    const most = world.bridgeInfo(x, y)
    if (!most || !opens(most.type)) {
      drawTile({s, batch, lamps, party, posts}, x, y)
      continue
    }
    // Środek jezdni wstaje razem z przęsłem, więc tutaj zostają tylko dojazdy
    const whole = loose(new Shape())
    drawTile(whole, x, y)
    const leaf = hingeOf(most)
    s.add(slice(whole.s, alongOf(most), -Infinity, -leaf)).add(slice(whole.s, alongOf(most), leaf, Infinity))
  }
  s.look()
  yield* rysujWezly(wide, c)
  batch.add(s, 0, 0, 0)
  const geometry = yield* batch.naRaty()
  stoi.set(streetsKey(c.key), posts)
  const extra: Object3D[] = []
  if (party.vertices) {
    const mesh = new Mesh(party.build(), WORLD)
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    festive.add(mesh)
    extra.push(mesh)
  }
  return {geometry, lamps, extra}
}
