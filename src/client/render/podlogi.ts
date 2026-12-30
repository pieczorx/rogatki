import {hash} from '../../shared/random.ts'
import {type StopType, stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {DX, DY, isDiagonal, type Point, SIDES, stepLength, tileKey} from '../../shared/geo.ts'
import type {StationInfo} from '../../shared/protocol.ts'
import {naPrzeciw, obrys, polaDrugiego, polaToru} from '../../shared/przystanki.ts'
import {naPasie} from '../../shared/wsiadanie.ts'
import {type Podloga, world} from '../world.ts'
import type {Shape} from './kit.ts'
import {PERON, TOP} from './models/stations-czesci.ts'
import {NABRZEZE} from './models/stations-woda.ts'
import {stationModel} from './models/stations.ts'
import {modelNa, type Ustawiony} from './torowisko.ts'

/**
 * Peron pod nogami: jak wysoko się na nim stoi i co na nim zawadza. Liczy się to z modelu, a nie z osobnej tabelki,
 * więc każdy przystanek z katalogu, także dopisany jutro, ma ściany dokładnie tam, gdzie je widać.
 */

/** Bok oczka siatki; drobniej niż połowa słupa, żeby nikt nie przeszedł między słupem a ścianą */
const OCZKO = 0.05
/** Co jest niżej, przez to się przestępuje, a co wyżej, pod tym się przechodzi; licząc od wierzchu peronu */
const [NISKO, WYSOKO] = [0.07, 0.3]
/** Kafelek i wypustka to dalej podłoga, a ławka już nie */
const ROWNO = 0.045
/** Mniejszy drobiazg, na przykład gołąb, nikogo nie zatrzyma */
const DROBIAZG = 3

interface Siatka {
  x0: number
  z0: number
  w: number
  h: number
  /** Wysokość podłogi nad poziomem modelu; NaN, gdy jej tu nie ma */
  pod: Float32Array
  mur: Uint8Array
}

type Punkt = readonly [number, number, number]

/** Część trójkąta między dwiema wysokościami */
function plaster(p: readonly Punkt[], low: number, high: number): Punkt[] {
  let out = [...p]
  for (const [y, znak] of [
    [low, 1],
    [high, -1]
  ] as const) {
    const next: Punkt[] = []
    for (const [i, a] of out.entries()) {
      const b = out[(i + 1) % out.length]!
      const [da, db] = [(a[1] - y) * znak, (b[1] - y) * znak]
      if (da >= 0) next.push(a)
      if (da >= 0 !== db >= 0) {
        const t = da / (da - db)
        next.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t])
      }
    }
    out = next
    if (!out.length) break
  }
  return out
}

/** Oczka, na które wielokąt rzuca cień; ściana widziana z góry jest kreską, więc liczą się też same krawędzie */
function cien(g: Siatka, p: readonly Punkt[], brzegi: boolean, co: (i: number) => void): void {
  const at = (x: number, z: number): number => {
    const [u, v] = [Math.floor((x - g.x0) / OCZKO), Math.floor((z - g.z0) / OCZKO)]
    return u < 0 || v < 0 || u >= g.w || v >= g.h ? -1 : v * g.w + u
  }
  let [ax, bx, az, bz] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const [x, , z] of p) {
    ax = Math.min(ax, x)
    bx = Math.max(bx, x)
    az = Math.min(az, z)
    bz = Math.max(bz, z)
  }
  const [u0, u1] = [Math.max(0, Math.floor((ax - g.x0) / OCZKO)), Math.min(g.w - 1, Math.floor((bx - g.x0) / OCZKO))]
  const [v0, v1] = [Math.max(0, Math.floor((az - g.z0) / OCZKO)), Math.min(g.h - 1, Math.floor((bz - g.z0) / OCZKO))]
  for (let v = v0; v <= v1; v++)
    for (let u = u0; u <= u1; u++) {
      const [x, z] = [g.x0 + (u + 0.5) * OCZKO, g.z0 + (v + 0.5) * OCZKO]
      let znak = 0
      let w = true
      for (let i = 0; i < p.length && w; i++) {
        const [a, b] = [p[i]!, p[(i + 1) % p.length]!]
        const k = (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])
        if (Math.abs(k) < 1e-9) continue
        if (znak && k > 0 !== znak > 0) w = false
        znak ||= k
      }
      if (w && znak) co(v * g.w + u)
    }
  if (!brzegi) return
  for (const [i, a] of p.entries()) {
    const b = p[(i + 1) % p.length]!
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (OCZKO * 0.7)))
    for (let k = 0; k <= n; k++) {
      const o = at(a[0] + ((b[0] - a[0]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n)
      if (o >= 0) co(o)
    }
  }
}

/** Kawałek modelu przesunięty w głąb i w górę, a z `tylem` obrócony tyłem do przodu */
interface Czesci {
  s: Shape
  z: number
  y: number
  tylem: boolean
}

function siatkaZ(czesci: readonly Czesci[], long: number, top: number): Siatka {
  let [near, far] = [Infinity, -Infinity]
  for (const {s, z, tylem} of czesci)
    for (let i = 2; i < s.position.length; i += 3) {
      const at = z + (tylem ? -s.position[i]! : s.position[i]!)
      near = Math.min(near, at)
      far = Math.max(far, at)
    }
  const g: Siatka = {
    x0: -long / 2,
    z0: near,
    w: Math.ceil(long / OCZKO),
    h: Math.max(1, Math.ceil((far - near) / OCZKO)),
    pod: new Float32Array(0),
    mur: new Uint8Array(0)
  }
  g.pod = new Float32Array(g.w * g.h).fill(Number.NaN)
  g.mur = new Uint8Array(g.w * g.h)
  for (const {s, z, y, tylem} of czesci) {
    const {position: p, normal: n} = s
    const k = tylem ? -1 : 1
    const punkt = (i: number): Punkt => [p[i]! * k, p[i + 1]! + y, z + p[i + 2]! * k]
    for (let i = 0; i < p.length; i += 9) {
      const t = [punkt(i), punkt(i + 3), punkt(i + 6)]
      const [low, high] = [Math.min(t[0]![1], t[1]![1], t[2]![1]), Math.max(t[0]![1], t[1]![1], t[2]![1])]
      if (n[i + 1]! > 0.7 && low > 0.015 && high < top + ROWNO)
        cien(g, t, false, o => {
          if (!(g.pod[o]! > high)) g.pod[o] = high
        })
      if (high <= top + NISKO || low >= top + WYSOKO) continue
      const cut = plaster(t, top + NISKO, top + WYSOKO)
      if (cut.length) cien(g, cut, true, o => (g.mur[o] = 1))
    }
  }
  bezDrobiazgow(g)
  return g
}

/** Gołębie i kępki trawy też są w modelu, a nikt się o nie nie potyka */
function bezDrobiazgow(g: Siatka): void {
  const byl = new Uint8Array(g.mur.length)
  for (let i = 0; i < g.mur.length; i++) {
    if (!g.mur[i] || byl[i]) continue
    const razem = [i]
    byl[i] = 1
    for (const o of razem)
      for (const d of [-1, 1, -g.w, g.w]) {
        const q = o + d
        if (g.mur[q] && !byl[q]) {
          byl[q] = 1
          razem.push(q)
        }
      }
    if (razem.length <= DROBIAZG) for (const o of razem) g.mur[o] = 0
  }
}

/** Null: ten rodzaj nie ma jeszcze modelu, więc nie wiadomo, którędy się po nim chodzi */
const siatki = new Map<string, Siatka | null>()

function siatkaStacji(info: StationInfo, kind: StopType, {part, bok, drugi}: Ustawiony): Siatka | null {
  const seed = hash(info.x, info.y, 3)
  const obok = drugi ? `${drugi.part} ${drugi.bok.toFixed(2)} ${drugi.up.toFixed(2)}` : ''
  const key = `${kind.id} ${hash(seed, 41) % 4} ${part ?? ''} ${bok.toFixed(2)} ${obok}`
  let g = siatki.get(key)
  if (g !== undefined) return g
  g = null
  try {
    const czesci: Czesci[] = [{s: stationModel(kind.id, seed, part).shape, z: bok, y: 0, tylem: false}]
    if (drugi) czesci.push({s: stationModel(kind.id, seed, drugi.part).shape, z: drugi.bok, y: drugi.up, tylem: drugi.obrot})
    // Kładka na skos to dalej wysoki peron kolejowy, tylko z osobną bryłą
    const ulica = info.layer === 'bus' || (info.layer === 'tram' && part !== undefined && part !== 'naprzeciw')
    g = siatkaZ(czesci, kind.long, info.layer === 'woda' ? NABRZEZE : ulica ? PERON : TOP)
  } catch (error) {
    console.error(`[świat] peron ${kind.id}`, error)
  }
  siatki.set(key, g)
  return g
}

interface Ustawiona {
  info: StationInfo
  g: Siatka | null
  up: number
  cos: number
  sin: number
}
/** Ta sama stacja przychodzi z serwera co sekundę jako nowy opis, więc odpowiedź jest ważna tylko dla niego */
const ustawione = new Map<number, Ustawiona>()

function naMiejscu(info: StationInfo): Ustawiona {
  const old = ustawione.get(info.id)
  if (old?.info === info) return old
  const place = modelNa(info)
  const turn = Math.atan2(DX[info.side], DY[info.side])
  const out = {info, g: siatkaStacji(info, stopTypeOf(info), place), up: place.up, cos: Math.cos(turn), sin: Math.sin(turn)}
  ustawione.set(info.id, out)
  return out
}

/**
 * Pola, które świat przypisuje komu innemu albo nikomu, a wystaje na nie peron: drugi tor, drugi krawężnik i te, na które na skos
 * wchodzi sam róg peronu
 */
const obok = new Map<number, number>()
let stare = true
const zapomnij = (): void => {
  ustawione.clear()
  stare = true
}
world.on('tiles', zapomnij)
world.on('chunk', zapomnij)
world.on('reset', zapomnij)
world.on('station-gone', zapomnij)
world.on('station', s => {
  const old = ustawione.get(s.id)?.info
  if (!old || old.x !== s.x || old.y !== s.y || old.side !== s.side || old.axis !== s.axis || old.type !== s.type) stare = true
})

function przystanekNa(x: number, y: number): StationInfo | undefined {
  const s = world.stationOn(x, y)
  if (s) return s
  if (stare) {
    stare = false
    obok.clear()
    for (const s of world.stations.values()) {
      const twin = naPrzeciw(world, s)
      if (twin) for (const p of polaDrugiego(s, twin)) obok.set(tileKey(p.x, p.y), s.id)
      // Żeby następny opis tej samej stacji nie kazał liczyć wszystkiego od nowa
      naMiejscu(s)
    }
    for (const s of world.stations.values()) {
      if (s.layer === 'woda' || !isDiagonal(s.axis)) continue
      const twin = naPrzeciw(world, s)
      for (const p of [...polaToru(s), ...obrys(s), ...(twin ? polaDrugiego(s, twin) : [])])
        for (const d of SIDES) {
          const key = tileKey(p.x + DX[d], p.y + DY[d])
          if (!obok.has(key)) obok.set(key, s.id)
        }
    }
  }
  const id = obok.get(tileKey(x, y))
  // Dom, który stoi zaraz za rogiem peronu, ma dalej własne ściany
  return id === undefined || world.occupied(x, y) ? undefined : world.stations.get(id)
}

const TRAWA: Podloga = {h: null, mur: false}
/** Połowa szerokości pasa, na którym czeka się przy krawężniku */
const PAS = 0.16
/** Tyle od pasa dla czekających pojazd jeszcze zabiera */
const DO_PASA = 0.4

/** Co jest pod stopami w tym punkcie; null, gdy nie ma tu przystanku albo jego modelu */
export function podloga(px: number, py: number): Podloga | null {
  const info = przystanekNa(Math.floor(px), Math.floor(py))
  if (!info) return null
  const {g, up, cos, sin} = naMiejscu(info)
  if (!g) return null
  const [dx, dz] = [px - info.x - 0.5, py - info.y - 0.5]
  const [x, z] = [dx * cos - dz * sin, dx * sin + dz * cos]
  const [u, v] = [Math.floor((x - g.x0) / OCZKO), Math.floor((z - g.z0) / OCZKO)]
  if (u < 0 || v < 0 || u >= g.w || v >= g.h) return TRAWA
  const o = v * g.w + u
  const h = g.pod[o]!
  return {h: Number.isNaN(h) ? null : up + h, mur: g.mur[o] === 1}
}

/** Przystanek, na którego peronie się tu stoi, a nie tylko obok niego */
export function naPeronie(px: number, py: number): StationInfo | null {
  const s = przystanekNa(Math.floor(px), Math.floor(py))
  const p = podloga(px, py)
  return s && ((p?.h != null && !p.mur) || naChodniku(s, px, py)) ? s : null
}

/** Na chodniku liczy się cały pas przy krawężniku, także tuż przy słupku i ławce, bo tam nic postaci nie zatrzymuje */
function naChodniku(s: StationInfo, px: number, py: number): boolean {
  if (!s.waski && s.layer !== 'bus') return false
  const wzdluz = ((px - s.x - 0.5) * DX[s.axis] + (py - s.y - 0.5) * DY[s.axis]) / stepLength(s.axis)
  return ([0, 1] as const).some(strona => {
    const pas = naPasie(world, s, strona, wzdluz)
    return pas !== null && Math.hypot(pas.x - px, pas.y - py) < PAS
  })
}

/**
 * Czy stoi się już tam, skąd pojazd zabiera, a nie w głębi hali dworca. Do pasa brakuje najwyżej tyle, żeby drzwi
 * były jeszcze w zasięgu ręki.
 */
export function naMiejscuCzekania(s: StationInfo, px: number, py: number): boolean {
  if (naPeronie(px, py)?.id !== s.id) return false
  if (s.layer === 'woda') return true
  const wzdluz = ((px - s.x - 0.5) * DX[s.axis] + (py - s.y - 0.5) * DY[s.axis]) / stepLength(s.axis)
  return ([0, 1] as const).some(strona => {
    const pas = naPasie(world, s, strona, wzdluz)
    return pas !== null && Math.hypot(pas.x - px, pas.y - py) <= DO_PASA
  })
}

/** Miejsce dla czekającego, a nie środek ławki ani słupka; gdy wszędzie coś stoi, zostaje to najbliższe */
export function wolneNaPasie(s: StationInfo, strona: 0 | 1, wzdluz: number): Point | null {
  for (const dalej of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6]) {
    const pas = naPasie(world, s, strona, wzdluz + dalej)
    if (pas && !podloga(pas.x, pas.y)?.mur) return pas
  }
  return naPasie(world, s, strona, wzdluz)
}

world.podloga = podloga
