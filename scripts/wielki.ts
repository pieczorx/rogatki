/**
 * Wielki świat do pomiarów: miasta po kilkaset skrzyżowań z alejami, rondami i skosami, tysiące budynków, autobusy,
 * trolejbusy i tramwaje, a obok sieci kolejowe, po których jeżdżą setki pociągów naraz. Korzysta z niego takt.ts i obciazenie.ts.
 */
import type {Player, Statek, Station, Town, Train} from '../src/server/types.ts'
import {signalId} from '../src/server/world.ts'
import {armadaOf} from '../src/server/sim/statki.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {dojazdDo} from '../src/shared/przystanki.ts'
import {BUILDINGS} from '../src/shared/catalog/buildings.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {CHUNK, countDirs, type Dir, dirTo, DX, DY, type Point, tileIndex, tileKey, toChunk, turn} from '../src/shared/geo.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import type {Action} from '../src/shared/protocol.ts'
import {sequence} from '../src/shared/random.ts'
import {szkicNaMapie, typWezla} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {type TestGame} from '../tests/pomoc.ts'

export interface Rozmiar {
  miast: number
  autobusow: number
  pociagow: number
  promow: number
}

export interface Wielki {
  /** Środek pierwszego miasta: tu stoi tłum */
  rynek: Point
  /** Gdzie ludzie bywają: przystanki i perony */
  miejsca: Point[]
  /** Pas pustej łąki przy każdym mieście, na którym w trakcie pomiaru ktoś ciągle buduje */
  budowy: Point[]
  sieci: Siec[]
  miasta: Town[]
  /** Promy z kapitanem; te z pokładem dla aut na początku */
  promy: Statek[]
}

export interface Siec {
  x: number
  y: number
  stacje: Station[]
  pociagi: Train[]
}

/** Przystanki 0.4 i to, co po nich jeździ. W starszej wersji gry ich nie ma, więc zostaje miasto z tramwajami i kolej bez wiaduktów. */
const AUTOBUSY = VEHICLE_LIST.filter(v => (v.class as string) === 'autobus').map(v => v.id)
const TROLEJBUSY = VEHICLE_LIST.filter(v => (v.class as string) === 'trolejbus').map(v => v.id)
const LINIE = AUTOBUSY.length > 0
const PRZYSTANKI = ['bus-zatoka', undefined, 'bus-zadanie', 'bus-szklana', undefined, 'bus-wezel'] as const
const STACJE = ['rail-wiata', 'rail-dlugi', 'rail-stacyjka', undefined, 'rail-zegar', 'rail-zadanie'] as const

const KWARTAL = 12
const KWARTALOW = 16
export const BOK = KWARTAL * KWARTALOW
const RZEDOW = 16
const ODSTEP = 32
const TOR = 740

const asfalt = ROADS.findIndex(r => r.key === 'asfalt')
const przekroj = (key: string): number => PRZEKROJE.find(s => s.key === key)!.id

/** Kawałki wyrównane do pomiaru. Gra zapisuje tylko to, co sama zmieniła, więc po restarcie trzeba je wyrównać jeszcze raz. */
export const rowne = new Set<number>()

/** Płasko, pusto i zielono: bez wsi, dróg i złóż z generatora */
export function rowno(g: TestGame, x0: number, y0: number, wide: number, tall: number): void {
  const w = g.world
  const {height} = w.gen
  w.gen.height = (x, y) => (x >= x0 && y >= y0 && x < x0 + wide && y < y0 + tall ? 0 : height.call(w.gen, x, y))
  for (let cx = toChunk(x0); cx <= toChunk(x0 + wide); cx++)
    for (let cy = toChunk(y0); cy <= toChunk(y0 + tall); cy++) rowne.add(w.chunk(cx, cy).key)
  for (const b of w.buildings.values())
    if (b.owner === null && b.x > x0 - 8 && b.y > y0 - 8 && b.x < x0 + wide && b.y < y0 + tall) w.removeBuilding(b)
  for (let x = x0; x < x0 + wide; x++)
    for (let y = y0; y < y0 + tall; y++) {
      const c = w.chunk(toChunk(x), toChunk(y))
      c.kind[tileIndex(x, y)] = Terrain.GRASS
      w.deposits.delete(tileKey(x, y))
      if (c.road?.[tileIndex(x, y)]) w.setTile('road', x, y, 0)
    }
}

const linia = (x0: number, y0: number, x1: number, y1: number): [number, number][] =>
  Array.from({length: Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + 1}, (_, i) => [
    x0 + Math.sign(x1 - x0) * i,
    y0 + Math.sign(y1 - y0) * i
  ])

export class Budowa {
  readonly g: TestGame
  /** Kładzie ulice i tory */
  readonly p: Player
  /** Jedna osoba nie może mieć ani tylu przystanków, ani tylu pojazdów, więc linie prowadzi kilkadziesiąt firm */
  readonly firmy: Player[]
  readonly r = sequence(99)

  constructor(g: TestGame) {
    this.g = g
    this.p = g.join('prezes')
    this.firmy = Array.from({length: 120}, (_, i) => g.join(`firma ${i}`))
  }

  firma(n: number): Player {
    return this.firmy[n % this.firmy.length]!
  }

  /** Czynność z podanego miejsca; null, gdy gra odmówiła, bo tu akurat się nie da */
  zrob(x: number, y: number, action: Action, p = this.p): number | true | null {
    Object.assign(p, {level: 60, money: 1e9})
    p.x = x + 0.5
    p.y = y + 0.5
    const out = this.g.game.act(p.id, action)
    return out.ok ? (out.id ?? true) : null
  }

  ulica(from: Point, to: Point, profil = 0): void {
    const path = linia(from.x, from.y, to.x, to.y)
    for (let i = 0; i < path.length - 1; i += 40) {
      const part = path.slice(i, i + 41)
      const [x, y] = part[part.length >> 1]!
      this.zrob(x, y, {t: 'droga', path: part, kind: asfalt, przekroj: profil})
    }
  }

  przystanek(x: number, y: number, layer: Station['layer'], axis: Dir, side: Dir, type: string | undefined, town: Town | null): Station {
    const s: Station = {
      id: this.g.world.newId(),
      name: `Przystanek ${this.g.world.stations.size + 1}`,
      layer,
      x,
      y,
      axis,
      side,
      ...(layer !== 'rail' && !['bus-zatoka', 'bus-wezel'].includes(type ?? '') && {waski: true as const}),
      ...(LINIE && type && {type}),
      level: 1,
      owner: this.firma(this.g.world.stations.size).id,
      town: town?.id ?? null,
      waiting: {},
      cargo: {}
    }
    this.g.world.addStation(s)
    return s
  }

  /** Osada razem ze swoją ziemią */
  gmina(name: string, x: number, y: number, x0: number, y0: number, wide: number, tall: number): Town {
    const w = this.g.world
    const town: Town = {
      id: w.newId(),
      site: null,
      name,
      x,
      y,
      population: 0,
      commuters: 0,
      owner: null,
      founded: this.g.now,
      plots: [],
      stock: {}
    }
    w.addTown(town)
    for (let px = x0; px < x0 + wide; px += 4) for (let py = y0; py < y0 + tall; py += 4) w.addPlot(town, plotAt(px, py))
    return town
  }

  /** Domy i zakłady na każdym wolnym miejscu 2 na 2 */
  zabuduj(town: Town | null, x0: number, y0: number, wide: number, tall: number, owners: readonly number[]): void {
    const w = this.g.world
    const domy = [...BUILDINGS.values()].filter(b => b.size === 2 && b.housing && b.housing <= 130 && !b.plan && !b.deposit)
    const inne = [...BUILDINGS.values()].filter(b => b.size === 2 && b.jobs && !b.housing && !b.plan && !b.deposit && !b.effect)
    const free = (x: number, y: number): boolean => !(w.road(x, y) || w.rail(x, y) || w.tram(x, y) || w.occupied.has(tileKey(x, y)))
    for (let x = x0; x < x0 + wide - 1; x += 2)
      for (let y = y0; y < y0 + tall - 1; y += 2) {
        // Przy skosach drogi wystają na sąsiednie pola, więc dom stoi tam o krok dalej
        if (![-1, 0, 1, 2].every(dx => [-1, 0, 1, 2].every(dy => free(x + dx, y + dy) || !(w.road(x + dx, y + dy) & 0b10101010)))) continue
        if (![0, 1].every(dx => [0, 1].every(dy => free(x + dx, y + dy)))) continue
        const list = this.r() < 0.75 ? domy : inne
        const type = list[Math.floor(this.r() * list.length)]!
        const people = Math.floor((type.housing ?? 0) * 0.8)
        const owner = owners[Math.floor(this.r() * owners.length)]!
        w.addBuilding({id: w.newId(), type: type.id, x, y, town: town?.id ?? null, owner, stock: {}, staff: type.housing ? 0 : 1, people})
        if (town) town.population += people
      }
  }
}

/** Kratka ulic: co czwarta to aleja, poziome mają tramwaj środkiem, na części skrzyżowań są ronda, a przez kwartały biegną skosy */
function miasto(b: Budowa, nr: number, x0: number, y0: number, wlasciciele: readonly number[]): {town: Town; przystanki: Station[]} {
  const {g, r} = b
  const w = g.world
  rowno(g, x0 - CHUNK, y0 - CHUNK, BOK + 2 * CHUNK, BOK + 4 * CHUNK)
  const town = b.gmina(`Wielkie ${nr + 1}`, x0 + BOK / 2, y0 + BOK / 2, x0 - 4, y0 - 4, BOK + 8, BOK + 8)
  town.population = 3000
  const aleja = (i: number): boolean => i % 4 === 2
  const ronda = new Set<string>()
  const rondo = typWezla('rondo')!
  const szkic = szkicNaMapie({type: rondo.id, turn: 0, n: 0, przekroj: 0})
  for (let i = 1; i < KWARTALOW; i++)
    for (let k = 1; k < KWARTALOW; k++) {
      if (aleja(i) || aleja(k) || r() > 0.2) continue
      const [x, y] = [x0 + i * KWARTAL, y0 + k * KWARTAL]
      const at = {x: x - Math.floor(szkic.w / 2), y: y - Math.floor(szkic.h / 2)}
      if (b.zrob(x, y, {t: 'wezel', type: rondo.id, ...at, turn: 0, n: 0, przekroj: 0, kind: asfalt}) !== null) ronda.add(`${i} ${k}`)
    }
  const blisko = (i: number, k: number): number => (ronda.has(`${i} ${k}`) ? 2 : 0)
  for (let i = 0; i <= KWARTALOW; i++)
    for (let k = 0; k < KWARTALOW; k++) {
      const [x, y] = [x0 + i * KWARTAL, y0 + k * KWARTAL]
      b.ulica({x, y: y + blisko(i, k)}, {x, y: y + KWARTAL - blisko(i, k + 1)}, aleja(i) ? przekroj('2+2') : 0)
      const [u, v] = [x0 + k * KWARTAL, y0 + i * KWARTAL]
      b.ulica({x: u + blisko(k, i), y: v}, {x: u + KWARTAL - blisko(k + 1, i), y: v}, aleja(i) ? przekroj('2+t+2') : 0)
    }
  // Skos przez kwartał, którego żaden bok nie jest aleją
  for (let i = 0; i < KWARTALOW; i++)
    for (let k = 0; k < KWARTALOW; k++) {
      if (r() > 0.25 || [i, i + 1, k, k + 1].some(aleja)) continue
      const [x, y] = [x0 + i * KWARTAL, y0 + k * KWARTAL]
      const pola = [
        {x: x + 4, y},
        {x: x + 4, y: y + 3},
        {x: x + 8, y: y + 7},
        {x: x + 8, y: y + KWARTAL}
      ] as const
      for (let n = 1; n < pola.length; n++) b.ulica(pola[n - 1]!, pola[n]!)
    }

  const przystanki: Station[] = []
  const prosto = (x: number, y: number, d: Dir): boolean =>
    [-2, -1, 0, 1, 2].every(n => w.road(x + DX[d] * n, y + DY[d] * n) && countDirs(w.road(x + DX[d] * n, y + DY[d] * n)) <= 2)
  for (let i = 0; i <= KWARTALOW && LINIE; i++)
    for (let k = 0; k < KWARTALOW; k++) {
      if (aleja(i)) continue
      const type = PRZYSTANKI[(i * 5 + k) % PRZYSTANKI.length]
      const [x, y] = [x0 + i * KWARTAL, y0 + k * KWARTAL + 6]
      if (r() < 0.45 && prosto(x, y, 4)) przystanki.push(b.przystanek(x, y, 'bus', 4, turn(4, 2), type, town))
      const [u, v] = [x0 + k * KWARTAL + 6, y0 + i * KWARTAL]
      if (r() < 0.45 && prosto(u, v, 2)) przystanki.push(b.przystanek(u, v, 'bus', 2, turn(2, 2), type, town))
    }
  for (let i = 0; i <= KWARTALOW; i++) {
    if (!aleja(i)) continue
    const y = y0 + i * KWARTAL
    for (let k = 0; k < 4; k++) {
      const x = x0 + k * 4 * KWARTAL
      if (b.zrob(x + 22, y, {t: 'tor', layer: 'tram', path: linia(x + 1, y, x + 46, y)}) === null) continue
      const p = b.firma(nr * 20 + i + k)
      const stops = [x + 5, x + 41].flatMap(sx => b.zrob(sx, y, {t: 'stacja', layer: 'tram', x: sx, y}, p) ?? []) as number[]
      if (stops.length < 2) continue
      const train = b.zrob(x + 5, y + 3, {t: 'kup-pociag', vehicle: 'lodz-5n', station: stops[0]!}, p) as number | null
      if (train !== null) b.zrob(x + 5, y + 3, {t: 'zatrudnij', train, stops}, p)
    }
  }
  b.zabuduj(town, x0 + 1, y0 + 1, BOK - 1, BOK - 1, wlasciciele)
  return {town, przystanki}
}

/** Autobusy, co czwarty to trolejbus. Kurs ma cztery przystanki z okolicy, a co piąty układa się sam. */
function autobusy(b: Budowa, przystanki: readonly Station[], ile: number): number {
  const {g, r} = b
  const w = g.world
  if (!LINIE || !ile) return 0
  let jest = 0
  for (let n = 0; n < ile * 2 && jest < ile; n++) {
    const at = przystanki[(n * 7) % przystanki.length]!
    const trolejbus = n % 4 === 3
    const list = trolejbus ? TROLEJBUSY : AUTOBUSY
    const p = b.firma(n)
    const id = b.zrob(at.x, at.y, {t: 'kup-pociag', vehicle: list[n % list.length]!, station: at.id}, p)
    if (typeof id !== 'number') continue
    const near = przystanki
      .filter(s => s !== at && Math.hypot(s.x - at.x, s.y - at.y) < 70)
      .sort(() => r() - 0.5)
      .slice(0, 3)
    const auto = n % 5 === 0 && {auto: true}
    b.zrob(at.x, at.y, {t: 'zatrudnij', train: id, stops: [at, ...near].map(s => s.id), ...auto}, p)
    if (w.trains.get(id)!.driver) jest++
  }
  return jest
}

/**
 * Sieć kolejowa: szesnaście dwutorowych linii w poziomie, każdy tor w jedną stronę, z pętlami na końcach, semaforami co 20 pól
 * i łącznikami między sąsiednimi liniami. W poprzek, wiaduktami nad nimi wszystkimi, biegnie jeszcze jedna.
 */
function siec(b: Budowa, x0: number, y0: number, ile: number): Siec {
  const {g, r} = b
  const w = g.world
  const p = b.firma(x0 + y0 + 20_000)
  const wysoko = RZEDOW * ODSTEP
  rowno(g, x0 - 16, y0 - 16, TOR + 32, wysoko + 32)
  const poziom: Station[][] = []
  const pion: Station[] = []
  const tor = (...punkty: (readonly [number, number])[]): void => {
    const pola: Point[] = [{x: punkty[0]![0], y: punkty[0]![1]}]
    for (const [x, y] of punkty.slice(1))
      for (let at = pola.at(-1)!; at.x !== x || at.y !== y; at = pola.at(-1)!)
        pola.push({x: at.x + Math.sign(x - at.x), y: at.y + Math.sign(y - at.y)})
    for (let i = 1; i < pola.length; i++) {
      const [a, c] = [pola[i - 1]!, pola[i]!]
      w.link('rail', a.x, a.y, dirTo(a.x, a.y, c.x, c.y)!)
    }
    for (const q of pola) if (!w.trackOwner(q.x, q.y)) w.setTrackOwner(q.x, q.y, p.id)
    g.game.network.joined('rail', pola)
  }
  const semafor = (x: number, y: number, dir: Dir): void => w.addSignal({id: signalId(x, y, dir), x, y, dir, owner: p.id, red: false})
  const stacja = (x: number, y: number, axis: Dir, side: Dir, n: number): Station => {
    const s = b.przystanek(x, y, 'rail', axis, side, STACJE[n % STACJE.length], null)
    for (const [dx, dy] of [
      [-8, 5],
      [-4, 5],
      [2, 5],
      [6, 5]
    ] as const) {
      const [along, across] = [DX[axis] ? dx : dy * DX[side], DX[axis] ? dy * DY[side] : dx]
      b.zabuduj(null, x + along, y + across, 3, 3, [p.id])
    }
    return s
  }

  for (let i = 0; i < RZEDOW; i++) {
    const y = y0 + i * ODSTEP
    tor([x0, y], [x0 + TOR, y], [x0 + TOR + 1, y + 1], [x0 + TOR, y + 2], [x0, y + 2], [x0 - 1, y + 1], [x0, y])
    for (let x = x0 + 8; x < x0 + TOR; x += 20) semafor(x, y, 2)
    for (let x = x0 + 12; x < x0 + TOR; x += 20) semafor(x, y + 2, 6)
  }
  for (let i = 0; i < RZEDOW - 1; i++) {
    const y = y0 + i * ODSTEP
    for (const far of [0, 360]) {
      const [c, e] = [x0 + far + 50 + (i % 3) * 40, x0 + far + 250 + (i % 3) * 40]
      tor([c, y + 2], [c - 1, y + 3], [c - 1, y + ODSTEP - 1], [c, y + ODSTEP])
      semafor(c - 1, y + ODSTEP - 4, 4)
      tor([e, y + ODSTEP], [e + 1, y + ODSTEP - 1], [e + 1, y + 3], [e, y + 2])
      semafor(e + 1, y + 6, 0)
    }
  }
  const v = x0 + 154
  if (LINIE) {
    const [top, end] = [y0 - 9, y0 + wysoko - ODSTEP + 11]
    tor([v, top], [v + 1, top - 1], [v + 2, top])
    tor([v, end], [v + 1, end + 1], [v + 2, end])
    for (let i = 0; i < RZEDOW; i++) {
      const y = y0 + i * ODSTEP
      for (const x of [v, v + 2]) {
        const path = linia(x, y - 9, x, y + 11)
        if (b.zrob(x, y, {t: 'tor', layer: 'rail', path, wiadukty: [{type: 'krata', at: 3, n: 15}]}, p) === null)
          throw new Error(`Wiadukt nie stanął: ${x} ${y}`)
        if (i < RZEDOW - 1) tor([x, y + 11], [x, y + ODSTEP - 9])
      }
      if (i === RZEDOW - 1) continue
      semafor(v, y + 12, 4)
      semafor(v + 2, y + 21, 0)
      if (i % 2 === 0) pion.push(stacja(v, y + 17, 4, 6, i), stacja(v + 2, y + 17, 4, 2, i + 1))
    }
  }
  for (let i = 0; i < RZEDOW; i++) {
    const y = y0 + i * ODSTEP
    poziom.push([])
    for (let x = x0 + 38; x < x0 + TOR - 12; x += 80) {
      const k = (x - x0) >> 5
      poziom[i]!.push(stacja(x, y, 2, 0, i + k), stacja(x, y + 2, 2, 4, i + k + 1))
    }
  }

  const szybkie = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction !== 'elektryczny' && v.traction !== 'reczny')
  const pociagi: Train[] = []
  const postaw = (x: number, y: number, d: Dir, stops: Station[]): void => {
    const [bx, by] = [x - DX[d] * 6, y - DY[d] * 6]
    const t: Train = {
      id: w.newId(),
      name: `Skład ${pociagi.length + 1}`,
      owner: b.firma(pociagi.length + y0 + x0 + 20_000).id,
      layer: 'rail',
      cars: [{type: szybkie[pociagi.length % szybkie.length]!.id}],
      motion: {x: bx, y: by, dirs: Array<Dir>(6).fill(d), seg: 6, d: 0.5, v: 0, target: 0, acc: 1, brake: 3},
      groups: [],
      driver: {kind: 'maszynista', name: 'Zdzisław'},
      throttle: 1,
      steer: 0,
      stops: stops.map(s => s.id),
      next: 0,
      route: [],
      status: 'postoj',
      waitUntil: 0,
      earned: 0,
      ...(LINIE && pociagi.length % 10 === 0 && {auto: true as const})
    }
    w.addTrain(t)
    pociagi.push(t)
  }
  const naPionie = pion.length ? Math.min(2 * (RZEDOW - 1), Math.floor(ile * 0.06)) : 0
  for (let i = 0; i < naPionie; i++) {
    const down = i % 2 === 0
    postaw(down ? v : v + 2, y0 + (down ? 20 : 14) + (i >> 1) * ODSTEP, down ? 4 : 0, losowe(pion, 3, r))
  }
  const naPoziomie = ile - naPionie
  const co = (2 * RZEDOW * (TOR - 30)) / naPoziomie
  for (let i = 0; i < naPoziomie; i++) {
    const at = i * co
    const row = Math.floor(at / (TOR - 30))
    const [line, back] = [row >> 1, row % 2 === 1]
    const x = x0 + 15 + Math.floor(at % (TOR - 30))
    const obok = [line - 1, line, line + 1].flatMap(n => poziom[n] ?? [])
    postaw(x, y0 + line * ODSTEP + (back ? 2 : 0), back ? 6 : 2, losowe(obok, 4, r))
  }
  return {x: x0, y: y0, stacje: [...poziom.flat(), ...pion], pociagi}
}

const WYSPA = 30
const CO_WYSPE = 92
const PRZYSTANIE = ['woda-rampa', 'woda-pomost', 'woda-przeprawa', 'woda-wiata'] as const
const PROMY = ['przeprawa', 'tramwaj-wodny', 'prom', 'vaporetto', 'flisak', 'fiord', 'star-ferry', 'poducha']

/** Morze z wyspami, na każdej osiem przystani, a między sąsiednimi wyspami kursują promy; co drugi wozi auta */
function morze(b: Budowa, x0: number, y0: number, ile: number): {promy: Statek[]; przystanie: Station[]} {
  const {g, r} = b
  const w = g.world
  const wszerz = 10
  const wzdluz = Math.max(2, Math.ceil(ile / 50))
  const [wide, tall] = [wszerz * CO_WYSPE + 60, wzdluz * CO_WYSPE + 60]
  const morze = (x: number, y: number): boolean => x >= x0 && y >= y0 && x < x0 + wide && y < y0 + tall
  const lad = (x: number, y: number): boolean => {
    const [i, k] = [(x - x0 - 60) % CO_WYSPE, (y - y0 - 60) % CO_WYSPE]
    return i >= 0 && k >= 0 && i < WYSPA && k < WYSPA
  }
  const {kind, height} = w.gen
  w.gen.kind = (x, y) => (morze(x, y) ? (lad(x, y) ? Terrain.GRASS : Terrain.SEA) : kind.call(w.gen, x, y))
  w.gen.height = (x, y) => (morze(Math.floor(x), Math.floor(y)) ? (lad(Math.floor(x), Math.floor(y)) ? 0 : -2) : height.call(w.gen, x, y))
  for (let cx = toChunk(x0); cx <= toChunk(x0 + wide); cx++)
    for (let cy = toChunk(y0); cy <= toChunk(y0 + tall); cy++) rowne.add(w.chunk(cx, cy).key)
  for (const o of w.buildings.values()) if (morze(o.x, o.y)) w.removeBuilding(o)
  for (let x = x0; x < x0 + wide; x++)
    for (let y = y0; y < y0 + tall; y++) {
      w.deposits.delete(tileKey(x, y))
      if (w.road(x, y)) w.setTile('road', x, y, 0)
    }

  const przystanie: Station[] = []
  const brzegi: Station[][] = []
  for (let n = 0; n < wszerz * wzdluz; n++) {
    const [ix, iy] = [x0 + 60 + (n % wszerz) * CO_WYSPE, y0 + 60 + Math.floor(n / wszerz) * CO_WYSPE]
    const tu: Station[] = []
    for (const [k, at] of [8, 21].entries())
      for (const [x, y, side] of [
        [ix + at, iy - 1, 4],
        [ix + at, iy + WYSPA, 0],
        [ix - 1, iy + at, 2],
        [ix + WYSPA, iy + at, 6]
      ] as const) {
        const type = PRZYSTANIE[(n + k + side / 2) % PRZYSTANIE.length]
        const id = b.zrob(x + DX[side], y + DY[side], {t: 'stacja', layer: 'woda', x, y, type}, b.firma(n + side))
        const s = typeof id === 'number' ? w.stations.get(id) : undefined
        if (!s) continue
        const d = dojazdDo(s)
        b.ulica(d, {x: d.x + DX[side] * 5, y: d.y + DY[side] * 5})
        tu.push(s)
      }
    b.zabuduj(null, ix + 6, iy + 6, WYSPA - 12, WYSPA - 12, [b.p.id])
    przystanie.push(...tu)
    brzegi.push(tu)
  }

  const promy: Statek[] = []
  for (let n = 0; n < ile * 2 && promy.length < ile; n++) {
    const wyspa = n % brzegi.length
    const obok = [wyspa + 1, wyspa + wszerz, wyspa - 1].flatMap(i => brzegi[i] ?? [])
    const start = brzegi[wyspa]![Math.floor(n / brzegi.length) % 8]
    if (!start || !obok.length) continue
    const type = statekType(PROMY[n % PROMY.length]!)
    const p = b.firma(n)
    const s: Statek = {
      id: w.newId(),
      type: type.id,
      name: `Prom ${n + 1}`,
      color: type.colors[0]!,
      owner: p.id,
      x: start.x + 0.5,
      y: start.y + 0.5,
      angle: 0,
      v: 0,
      fuel: 1,
      sail: 0,
      helm: null
    }
    w.addStatek(s)
    const mam = armadaOf(g.game).owned.get(p.id)
    if (mam) mam.add(s)
    else armadaOf(g.game).owned.set(p.id, new Set([s]))
    const train = b.zrob(start.x + DX[start.side], start.y + DY[start.side], {t: 'kapitan', statek: s.id}, p) as number | null
    if (train !== null) b.zrob(s.x, s.y, {t: 'zatrudnij', train, stops: [start, ...losowe(obok, 2, r)].map(o => o.id), tryb: 'wahadlo'}, p)
    // Przy małym pomoście wielki prom się nie zmieści
    if (s.kurs?.driver) promy.push(s)
    else w.removeStatek(s)
  }
  return {promy: promy.sort((a, c) => Number(!!statekType(c.type).auta) - Number(!!statekType(a.type).auta)), przystanie}
}

const losowe = <T>(list: readonly T[], n: number, r: () => number): T[] => {
  const all = [...list]
  return Array.from({length: Math.min(n, all.length)}, () => all.splice(Math.floor(r() * all.length), 1)[0]!)
}

/** Drut nad wszystkimi ulicami jednego miasta */
function druty(g: TestGame, owner: number, x0: number, y0: number): void {
  for (let x = x0; x <= x0 + BOK; x++) for (let y = y0; y <= y0 + BOK; y++) if (g.world.road(x, y)) g.world.setSiec(x, y, owner)
}

export function wielkiSwiat(g: TestGame, {miast, autobusow, pociagow, promow}: Rozmiar): Wielki {
  const b = new Budowa(g)
  // Właściciele domów wyszli z gry przed chwilą: mają majątki, które serwer dalej liczy
  const wlasciciele = Array.from({length: 400}, (_, i) => g.join(`wlasciciel ${i}`).id)
  for (const id of wlasciciele) g.game.leave(id)
  const out: Wielki = {rynek: {x: 0, y: 0}, miejsca: [], budowy: [], sieci: [], miasta: [], promy: []}
  for (let i = 0; i < miast; i++) {
    const [x, y] = [2000 + (i % 3) * 320, 2000 + Math.floor(i / 3) * 384]
    const {town, przystanki} = miasto(b, i, x, y, wlasciciele)
    if (LINIE) druty(g, b.p.id, x, y)
    autobusy(b, przystanki, Math.floor(((i + 1) * autobusow) / miast) - Math.floor((i * autobusow) / miast))
    out.miasta.push(town)
    out.miejsca.push(...(przystanki.length ? przystanki.map(s => ({x: s.x, y: s.y})) : skrzyzowania(x, y)))
    out.budowy.push({x: x - 16, y: y + BOK + 12})
  }
  out.rynek = {x: 2000 + BOK / 2, y: 2000 + BOK / 2}
  const NA_SIEC = 200
  const n = Math.ceil(pociagow / NA_SIEC)
  for (let i = 0; i < n; i++) {
    const one = siec(b, -6500 + (i % 4) * 860, 1000 + Math.floor(i / 4) * 620, Math.min(NA_SIEC, pociagow - i * NA_SIEC))
    out.sieci.push(one)
    out.miejsca.push(...one.stacje.map(s => ({x: s.x, y: s.y - 1})))
  }
  if (LINIE && promow) {
    const {promy, przystanie} = morze(b, 2000, 3400, promow)
    out.promy = promy
    out.miejsca.push(...przystanie.map(s => ({x: s.x + DX[s.side], y: s.y + DY[s.side]})))
  }
  g.world.mapa.zapomnij()
  for (const p of [b.p, ...b.firmy]) g.game.leave(p.id)
  return out
}

const skrzyzowania = (x0: number, y0: number): Point[] =>
  Array.from({length: KWARTALOW * KWARTALOW}, (_, i) => ({
    x: x0 + (i % KWARTALOW) * KWARTAL + 6,
    y: y0 + Math.floor(i / KWARTALOW) * KWARTAL
  }))

/** Co klikają ludzie: pytania z paneli, a co dziesiąty buduje na łące za miastem */
export class Klikanie {
  readonly #g: TestGame
  readonly #swiat: Wielki
  readonly #ludzie: readonly Player[]
  readonly #r = sequence(31)
  /** Kto buduje, na którym jest wierszu łąki i co zrobi teraz */
  readonly #budowlancy: {p: Player; x: number; y: number; n: number}[]

  constructor(g: TestGame, swiat: Wielki, ludzie: readonly Player[]) {
    this.#g = g
    this.#swiat = swiat
    this.#ludzie = ludzie
    this.#budowlancy = ludzie
      .filter((p, i) => i % 10 === 7 && p.riding === null && p.auto === null)
      .map((p, i) => {
        const at = swiat.budowy[i % swiat.budowy.length]!
        const nr = Math.floor(i / swiat.budowy.length)
        // Każdy ma swój wiersz, więc nikt nikomu nie wchodzi w drogę
        return {p, x: at.x + (nr % 16) * 14, y: at.y + (Math.floor(nr / 16) % 24) * 3, n: i}
      })
  }

  /** Jedna czynność na osobę co dziesięć sekund */
  teraz(): (() => void)[] {
    const r = this.#r
    const {world, game} = this.#g
    const out: (() => void)[] = []
    for (let i = 0; i < this.#ludzie.length / 100; i++) {
      const p = this.#ludzie[Math.floor(r() * this.#ludzie.length)]!
      const v = r()
      const z = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)]!
      const stacja = z(z(this.#swiat.sieci).stacje)
      const t = z(z(this.#swiat.sieci).pociagi)
      const act = (action: Action, who = p.id): void => void out.push(() => game.act(who, action))
      if (v < 0.2) act({t: 'miasto', town: z(this.#swiat.miasta).id})
      else if (v < 0.35) act({t: 'zlecenia', station: stacja.id})
      else if (v < 0.5) act({t: 'pociagi'})
      else if (v < 0.55) act({t: 'ranking'})
      else if (v < 0.6) act({t: 'sklepy-obok'})
      else if (v < 0.65) act({t: 'rozeznanie', layer: 'rail', x: stacja.x + 6, y: stacja.y})
      else if (v < 0.68 && game.isOnline(t.owner)) act({t: 'zasieg', train: t.id, stops: t.stops.slice(0, 2)}, t.owner)
      else if (v < 0.7) out.push(() => game.who(p.id, [], world.trains.has(t.id) ? [t.id] : [], [], []))
      else if (this.#budowlancy.length) {
        const b = this.#budowlancy[Math.floor(r() * this.#budowlancy.length)]!
        const path = linia(b.x, b.y, b.x + 10, b.y)
        const co = b.n++ % 4
        const action: Action =
          co === 0
            ? {t: 'droga', path, kind: asfalt}
            : co === 1
              ? {t: 'zburz-droge', tiles: path}
              : co === 2
                ? {t: 'tor', layer: 'rail', path}
                : {t: 'zburz-tor', layer: 'rail', tiles: path}
        out.push(() => {
          Object.assign(b.p, {level: 30, money: 1e8, x: b.x + 5.5, y: b.y + 1.5})
          game.carry(b.p, b.p.x, b.p.y)
          game.act(b.p.id, action)
        })
      }
    }
    return out
  }
}

export interface Czynnosc {
  nazwa: string
  /** Wprowadza do gry tego, kto to zrobi: jego wejście nie jest częścią czynności */
  przed?: (raz: number) => unknown
  /** Robi to raz, za każdym razem gdzie indziej. Zwraca false, gdy gra odmówiła. */
  zrob: (raz: number) => boolean
}

/** Pojedyncze czynności, po których świat ma najwięcej do przemyślenia: każda w sieci setek pociągów albo w środku wielkiego miasta */
export function czynnosci(g: TestGame, {sieci, miasta, rynek}: Wielki): Czynnosc[] {
  const {game, world} = g
  const p = g.join('budowniczy')
  const laka = {x: 2400, y: 1300}
  rowno(g, laka.x, laka.y, 8 * 90, 90)
  const jako = (kto: Player, x: number, y: number, action: Action): boolean => {
    Object.assign(kto, {level: 60, money: 1e9})
    game.carry(kto, x + 0.5, y + 0.5)
    const out = game.act(kto.id, action)
    // Co liczy się na raty, to dopiero po kilku pytaniach
    return out.ok && !('pending' in out && out.pending)
  }
  const wlasciciel = (id: number): Player => (game.isOnline(id) ? world.players.get(id)! : g.join(world.players.get(id)!.key))
  const tor = (i: number): {path: [number, number][]; kto: Player; x: number; y: number} => {
    const s = sieci[i % sieci.length]!
    const [x, y] = [s.x + 295, s.y + (4 + Math.floor(i / sieci.length)) * ODSTEP]
    return {path: linia(x, y, x + 50, y), kto: wlasciciel(world.trackOwner(x, y) || p.id), x: x + 25, y: y + 1}
  }
  const prezes = g.join('prezes')
  const ulica = (i: number): [number, number][] => {
    const m = miasta[i % miasta.length]!
    const [x, y] = [m.x - BOK / 2 + KWARTAL * (4 + (i % 3) * 4 + 1), m.y - BOK / 2 + KWARTAL * (3 + i)]
    return linia(x, y + 2, x, y + KWARTAL - 2)
  }
  const pojazdy = (layer: string): Train[] => [...world.trains.values()].filter(t => t.layer === layer && t.driver)
  const [autobusy, pociagi] = [pojazdy('bus'), pojazdy('rail')]
  const wezel = typWezla('platanina')!
  const ekspresowka = ROADS.findIndex(r => r.key === 'ekspresowka')
  const goscie = Array.from({length: 8}, (_, i) => {
    const gosc = g.join(`gość ${i}`)
    Object.assign(gosc, {x: rynek.x + 0.5, y: rynek.y + 6.5 + i * KWARTAL})
    game.leave(gosc.id)
    return gosc
  })
  return [
    {
      nazwa: 'Burzenie 50 pól głównej linii',
      przed: i => tor(i),
      zrob: i => {
        const {path, kto, x, y} = tor(i)
        return jako(kto, x, y, {t: 'zburz-tor', layer: 'rail', tiles: path})
      }
    },
    {
      nazwa: 'Odbudowa tej linii',
      zrob: i => {
        const {path, x, y} = tor(i)
        return jako(p, x, y, {t: 'tor', layer: 'rail', path})
      }
    },
    {
      nazwa: 'Burzenie ulicy w mieście',
      zrob: i => jako(prezes, ...ulica(i)[4]!, {t: 'zburz-droge', tiles: ulica(i)})
    },
    {
      nazwa: 'Odbudowa tej ulicy',
      zrob: i => jako(prezes, ...ulica(i)[4]!, {t: 'droga', path: ulica(i), kind: asfalt})
    },
    {
      nazwa: 'Nowy przystanek autobusu',
      zrob: i => {
        const [x, y] = ulica(i + 1)[3 + (i % 3)]!
        return jako(p, x, y, {t: 'stacja', layer: 'bus', x, y})
      }
    },
    {
      nazwa: 'Nowa stacja przy głównej linii',
      zrob: i => {
        const {path, x, y} = tor(i + 1)
        return jako(p, x, y, {t: 'stacja', layer: 'rail', x: path[30]![0], y: path[30]![1]})
      }
    },
    {
      nazwa: 'Wielki węzeł drogowy',
      zrob: i => {
        const [x, y] = [laka.x + i * 90 + 4, laka.y + 4]
        return jako(p, x + 13, y + 13, {t: 'wezel', type: wezel.id, x, y, turn: 0, n: 0, przekroj: 0, kind: ekspresowka})
      }
    },
    ...(LINIE
      ? ([
          ['autobusu', autobusy],
          ['pociągu', pociagi]
        ] as const)
      : []
    ).map(([czyj, list]) => ({
      nazwa: `Automat układa kurs ${czyj}`,
      przed: (i: number) => wlasciciel(list[(i * 53) % list.length]!.owner),
      zrob: (i: number) => {
        const t = list[(i * 53) % list.length]!
        const kto = wlasciciel(t.owner)
        return game.act(kto.id, {t: 'uloz-kurs', train: t.id}).ok
      }
    })),
    {
      nazwa: 'Dokąd dojedzie autobus',
      przed: i => wlasciciel(autobusy[(i * 71) % autobusy.length]!.owner),
      zrob: i => {
        const t = autobusy[(i * 71) % autobusy.length]!
        return game.act(wlasciciel(t.owner).id, {t: 'zasieg', train: t.id, stops: []}).ok
      }
    },
    ...(['bus', 'rail'] as const).flatMap(layer => {
      const przystanki = [...world.stations.values()].filter(s => s.layer === layer)
      const pytany = (i: number): (typeof przystanki)[number] => przystanki[(i * 97) % przystanki.length]!
      const pytaj = (i: number): boolean => game.act(wlasciciel(pytany(i).owner).id, {t: 'dojada', station: pytany(i).id}).ok
      return [
        {
          nazwa: `Kto dojedzie, ${layer === 'bus' ? 'ulicami' : 'po torach'}`,
          przed: (i: number) => wlasciciel(pytany(i).owner),
          zrob: pytaj
        }
      ]
    }),
    {
      nazwa: 'Tablica wyników',
      zrob: () => game.act(p.id, {t: 'ranking'}).ok
    },
    {
      nazwa: 'Wejście do gry w środku miasta',
      zrob: i => {
        const {key} = goscie[i % goscie.length]!
        game.welcome(g.join(key))
        return true
      }
    },
    {
      nazwa: 'Skok na nieznany teren',
      zrob: i => {
        game.teleport(p, -3000 - i * 400, -3000)
        return true
      }
    }
  ]
}
