import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {Scene} from 'three'
import {odRazu} from '../src/client/render/batch.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import {streetsLayer} from '../src/client/render/streets.ts'
import {Traffic, V} from '../src/client/render/traffic.ts'
import {sizeOf} from '../src/client/render/auta/flota.ts'
import {type ParkedAuto, world} from '../src/client/world.ts'
import {naPeronie} from '../src/server/sim/tramwaje.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {consistOf} from '../src/shared/consist.ts'
import {ROADS, roadType} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, DX, DY, type Point, tileKey, turn} from '../src/shared/geo.ts'
import {headTile, posesBehind} from '../src/shared/motion.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {ukladAt, zeSwiatlami} from '../src/shared/pierwszenstwo.ts'
import {sequence} from '../src/shared/random.ts'
import {trackLimits} from '../src/shared/balance.ts'
import {planujTramwaj} from '../src/shared/tramwaj.ts'
import {type PlytaWezla, szkicNaMapie, typWezla, WEZLY} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Tramwaj środkiem ulicy, przez skrzyżowanie ze światłami i przez rondo, a dookoła auta z tła, które mają mu ustąpić */

const X = 112
const Y = 60
const TOR = Y + 20
const ASFALT = 4
const id = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id

let g: TestGame
let p: Player

const droga = (x0: number, y0: number, x1: number, y1: number, przekroj = 0): void => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  const path = Array.from({length: n + 1}, (_, i): [number, number] => [X + x0 + Math.sign(x1 - x0) * i, Y + y0 + Math.sign(y1 - y0) * i])
  g.put(p, path[n >> 1]![0], path[n >> 1]![1])
  g.do(p, {t: 'droga', path, kind: ASFALT, przekroj})
}
const tor = (y: number, from: number, to: number): [number, number][] =>
  Array.from({length: to - from + 1}, (_, i): [number, number] => [X + from + i, Y + y])

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = X - 40; x < X + 90; x++)
    for (let y = Y - 40; y < Y + 80; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  // Klient zapamiętuje swoje przystanki w przeglądarce, której tu nie ma
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  p = g.join('motorniczy')
  Object.assign(p, {level: 30, money: 1e9})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
})

interface Linia {
  t: Train
  stops: Station[]
}

/** Ulica z torem, przecznica ze światłami na polu 12 i rondo ze środkiem na polu 32 */
function linia(szeroka: boolean, dwa = false): Linia {
  droga(0, 20, 44, 20, dwa ? id('2+tt+2') : szeroka ? id('2+t+2') : 0)
  droga(12, 4, 12, 36, id('2+2'))
  if (dwa) return kursuje([3, 41], planujTramwaj(g.world, {x: X + 1, y: TOR}, {x: X + 43, y: TOR}, trackLimits(30), true)!.tory)
  const rondo = szeroka ? 'rondo-tramwajowe' : 'rondo'
  const half = szeroka ? 3 : 1
  // Tor leży pierwszy, więc rondo staje na nim, a nie on na rondzie
  g.do(p, {t: 'tor', layer: 'tram', path: tor(20, 1, 43)})
  g.put(p, X + 32, Y + 20)
  g.do(p, {t: 'wezel', type: rondo, x: X + 32 - half, y: TOR - half, turn: 0, kind: ASFALT})
  droga(32, 20 - half - 9, 32, 20 - half)
  droga(32, 20 + half, 32, 20 + half + 9)
  return kursuje([3, 41])
}

/** Tory, przystanki na dwóch polach i tramwaj, który między nimi jeździ */
function kursuje(gdzie: number[], tory: readonly {path: Point[]}[] = []): Linia {
  for (const {path} of tory) g.do(p, {t: 'tor', layer: 'tram', path: path.map(q => [q.x, q.y])})
  const stops = gdzie.map(x => {
    g.put(p, X + x, TOR)
    return g.world.stations.get(g.do(p, {t: 'stacja', layer: 'tram', x: X + x, y: TOR}).id!)!
  })
  g.put(p, stops[0]!.x, stops[0]!.y + 3)
  const t = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: 'lodz-5n', station: stops[0]!.id}).id!)!
  g.do(p, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id)})
  // Światła stoją tam, gdzie jest komu na nich czekać
  const town = [...g.world.towns.values()][0]!
  town.population = 3000
  g.world.townAt = () => town
  g.world.mapa.zapomnij()
  return {t, stops}
}

/** Klient, który widzi to samo co serwer */
function podglad(): Traffic {
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  const town = g.world.townAt(X, Y)
  vi.spyOn(world, 'townAt').mockReturnValue(town ? g.game.townInfo(town) : undefined)
  world.reset(g.world.gen.seed)
  for (const w of g.world.spis.all.values()) world.putWezel(w)
  for (let dx = -CHUNK; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(X + 22 + dx, TOR + dy)))
  for (const s of g.world.stations.values()) world.putStation(g.game.stationInfo(s))
  world.putTrains([...g.world.trains.values()].map(t => g.game.trainInfo(t)))
  return new Traffic(new Scene())
}

// Drugie ziarno to ruch, w którym auto stawało kiedyś na torach w połowie skrzyżowania
describe.each([
  ['środkiem alei 2+t+2 przez rondo tramwajowe', true, 7, false],
  ['środkiem alei 2+t+2 przez rondo tramwajowe', true, 4, false],
  ['w jezdni zwykłej ulicy przez małe rondo', false, 7, false],
  ['w jezdni zwykłej ulicy przez małe rondo', false, 20, false],
  ['po swoim torze alei 2+tt+2', true, 7, true],
  ['po swoim torze alei 2+tt+2', true, 4, true]
])('tramwaj %s', (_, szeroka, ziarno, dwa) => {
  it('jedzie kurs w obie strony, wzywa zielone i nikt z tła nie wjeżdża mu przed czoło', () => {
    const {t, stops} = linia(szeroka, dwa)
    const w = g.world
    expect(zeSwiatlami(w.mapa, X + 12, TOR)).not.toBeNull()
    expect(ukladAt(w, X + 5, TOR)).toBe(szeroka ? 'wydzielone' : 'jezdnia')
    if (!dwa) {
      expect(ukladAt(w, X + 32, TOR)).toBe('jezdnia')
      // Rondo zostawiło tor w całości
      for (let x = 2; x < 43; x++) expect(w.tram(X + x, TOR), `tor ${x}`).toBe(0b01000100)
    }

    const random = sequence(ziarno)
    vi.spyOn(Math, 'random').mockImplementation(() => random())
    const ruch = podglad()
    const {length} = consistOf(t.cars, t.layer)
    const frame = {dt: 0.05, now: 0, time: 0, x: X + 22, y: TOR, grow: 1, riding: null, stage: {high: true}} as Frame
    const visits = [0, 0]
    let last = -1
    let naRondzie = 0
    let naSwiatlach = 0
    let aut = 0
    const tory = new Set<number>()
    const zderzenia: string[] = []
    g.run(240, () => {
      expect(['wykolejony', 'brak-trasy', 'brak-pradu']).not.toContain(t.status)
      const head = headTile(t.motion)
      const stop = t.status === 'stacja' ? stops.findIndex(s => naPeronie(g.game, s, head)) : -1
      if (stop >= 0 && stop !== last) visits[(last = stop)]!++
      if (head.x === X + 32) naRondzie++
      if (head.x === X + 12) naSwiatlach++
      if (head.x === X + 24) tory.add(head.y)
      world.moving.set(t.id, {id: t.id, motion: structuredClone(t.motion), lag: 0})
      for (let i = 0; i < 2; i++) {
        frame.now += 50
        frame.time = g.now - 50 + i * 50
        ruch.update(frame)
      }
      aut = Math.max(aut, ruch.count)
      if (t.motion.v < 0.3) return
      const front = posesBehind(t.motion, Math.min(length, 0.3), 0.1)
      for (const c of ruch.cars)
        for (const q of front) {
          // Środek auta w obrysie tramwaju: pół wagonu i pół auta to 0.23
          const [dx, dy] = [c.px - q.x, c.pz - q.y]
          const bok = Math.abs(dy * Math.cos(q.angle) - dx * Math.sin(q.angle))
          const przod = dx * Math.cos(q.angle) + dy * Math.sin(q.angle)
          if (Math.abs(przod) < 0.12 && bok < 0.2) zderzenia.push(`${(c.px - X).toFixed(2)},${(c.pz - Y).toFixed(2)}`)
        }
    })
    expect(aut).toBeGreaterThan(8)
    expect(Math.min(...visits), 'kursy').toBeGreaterThan(1)
    expect(naRondzie).toBeGreaterThan(3)
    expect(naSwiatlach).toBeGreaterThan(3)
    expect(zderzenia).toEqual([])
    // W jedną stronę jednym torem, a z powrotem drugim
    expect(tory.size).toBe(dwa ? 2 : 1)
  }, 60_000)
})

/** Węzeł z drogami, które dochodzą do każdego portu, bez miasta i bez tramwaju */
function wezel(type: string): Traffic {
  const typ = typWezla(type)!
  const kind = roadType(ROADS.filter(r => typ.roads.includes(r.key)).at(-1)!.id).id
  const [x, y] = [X + 22 - (typ.w >> 1), TOR - (typ.h >> 1)]
  g.put(p, X + 22, TOR)
  const w = g.world.spis.all.get(g.do(p, {t: 'wezel', type, x, y, turn: 0, kind}).id!)!
  for (const port of szkicNaMapie(w).porty) {
    const r = turn(port.d, 2)
    const wzdluz = DX[port.d] !== 0
    const start = Array.from({length: port.wide}, (_, i) => ({x: x + port.x + (wzdluz ? 0 : i), y: y + port.y + (wzdluz ? i : 0)}))
      .toSorted((a, b) => a.x * DX[r] + a.y * DY[r] - b.x * DX[r] - b.y * DY[r])
      .at((port.wide - 1) >> 1)!
    g.put(p, start.x, start.y)
    const path = Array.from({length: 11}, (_, i): [number, number] => [start.x + DX[port.d] * i, start.y + DY[port.d] * i])
    g.do(p, {
      t: 'droga',
      path,
      kind,
      przekroj: port.wide > 1 ? PRZEKROJE.find(q => q.wide === port.wide && q.roads.includes(roadType(kind).key))!.id : 0
    })
  }
  g.world.mapa.zapomnij()
  // Auta czekają na pieszego, a ten układał drogi, więc stoi na środku ostatniej
  g.put(p, X - 30, TOR - 30)
  return podglad()
}

it.each([
  ...WEZLY.filter(t => t.grupa === 'wezel' || t.id === 'rondo-turbo').map(t => [t.id, 5] as const),
  // W tych ziarnach auta się muskały: przy włączaniu się i tam, gdzie łącznica długo biegnie tuż obok jezdni
  ['bez-wyjscia', 9],
  ['bez-wyjscia', 3],
  ['trabka', 12],
  ['trabka', 13]
] as const)(
  '%s, ziarno %i: ruch płynie i nikt w nikogo nie wjeżdża',
  (type, ziarno) => {
    const random = sequence(ziarno)
    vi.spyOn(Math, 'random').mockImplementation(() => random())
    const ruch = wezel(type)
    const frame = {dt: 0.05, now: 0, time: 0, x: X + 22, y: TOR, grow: 1, riding: null, stage: {high: true}} as Frame
    let [stoi, razem, aut] = [0, 0, 0]
    const stluczki = new Set<string>()
    for (let i = 0; i < 20 * 150; i++) {
      frame.now += 50
      frame.time += 50
      ruch.update(frame)
      if (i < 600 || i % 10) continue
      aut = Math.max(aut, ruch.count)
      for (const a of ruch.cars) {
        razem++
        if (a.v < 0.05) stoi++
        for (const b of ruch.cars) {
          if (a === b || Math.abs(a.z - b.z) > 0.3) continue
          const [dx, dy] = [b.px - a.px, b.pz - a.pz]
          const przod = Math.abs(dx * Math.cos(a.angle) + dy * Math.sin(a.angle))
          if (przod < 0.26 && Math.abs(dy * Math.cos(a.angle) - dx * Math.sin(a.angle)) < 0.13)
            stluczki.add(`${(a.px - X).toFixed(1)},${(a.pz - TOR).toFixed(1)}`)
        }
      }
    }
    expect(aut).toBeGreaterThan(0)
    expect([...stluczki]).toEqual([])
    // Korek bywa, ale węzeł, na którym stoi co trzeci, to parking
    expect(stoi / razem).toBeLessThan(0.3)
  },
  60_000
)

it('w miejscowości auta jadą aleją do pięćdziesiątki, a poza nią szybciej', () => {
  droga(0, 20, 44, 20, id('2+2'))
  g.world.mapa.zapomnij()
  g.put(p, X - 30, TOR - 30)
  const town = [...g.world.towns.values()][0]!
  town.population = 3000
  const naLiczniku = (inside: boolean): number[] => {
    g.world.townAt = () => (inside ? town : null)
    const random = sequence(3)
    vi.spyOn(Math, 'random').mockImplementation(() => random())
    const ruch = podglad()
    const frame = {dt: 0.05, now: 0, time: 0, x: X + 22, y: TOR, grow: 1, riding: null, stage: {high: true}} as Frame
    const v: number[] = []
    for (let i = 0; i < 20 * 90; i++) {
      frame.now += 50
      frame.time += 50
      ruch.update(frame)
      // Z dala od ślepych końców, na których się zawraca
      if (i > 200 && i % 10 === 0) for (const c of ruch.cars) if (Math.abs(c.px - X - 22) < 14) v.push((c.v * 110) / 7)
    }
    return v.toSorted((a, b) => a - b)
  }
  const [wies, pole] = [naLiczniku(true), naLiczniku(false)]
  expect(wies.length).toBeGreaterThan(100)
  expect(wies.at(-1)).toBeLessThanOrEqual(50.01)
  expect(wies[wies.length >> 1]).toBeGreaterThan(38)
  expect(pole.at(-1)).toBeGreaterThan(51)
})

it.each(['koniczyna', 'spaghetti'])(
  '%s: łącznicą auta jadą do sześćdziesiątki, a na wprost szybciej',
  type => {
    const random = sequence(5)
    vi.spyOn(Math, 'random').mockImplementation(() => random())
    const ruch = wezel(type)
    const frame = {dt: 0.05, now: 0, time: 0, x: X + 22, y: TOR, grow: 1, riding: null, stage: {high: true}} as Frame
    const [lacznica, wprost]: [number[], number[]] = [[], []]
    for (let i = 0; i < 20 * 120; i++) {
      frame.now += 50
      frame.time += 50
      ruch.update(frame)
      // Radiowóz na sygnale nie czyta znaków, a na początku łącznicy jeszcze się hamuje
      if (i > 200 && i % 10 === 0)
        for (const c of ruch.cars)
          if (c.plyta.rodzaj === 'wezel' && c.variant !== V.siren) {
            const {trasa} = c.odc as PlytaWezla['pasy'][number]
            if (trasa) wprost.push((c.v * 110) / 7)
            else if (c.s > 1.5) lacznica.push((c.v * 110) / 7)
          }
    }
    expect(lacznica.length).toBeGreaterThan(30)
    expect(Math.max(...lacznica)).toBeLessThanOrEqual(60.01)
    expect(Math.max(...wprost)).toBeGreaterThan(65)
    expect(Math.max(...wprost)).toBeLessThanOrEqual(110)
  },
  60_000
)

/** Obrys auta: środek, kąt, przód, tył i pół szerokości */
type Obrys = readonly [x: number, y: number, angle: number, front: number, back: number, half: number]
/** O ile obrysy zachodzą na siebie; ujemne, gdy jest między nimi luz */
function zachodza(a: Obrys, b: Obrys): number {
  const rogi = ([x, y, angle, front, back, half]: Obrys): [number, number][] =>
    (
      [
        [front, half],
        [front, -half],
        [back, half],
        [back, -half]
      ] as const
    ).map(([l, o]) => [x + Math.cos(angle) * l - Math.sin(angle) * o, y + Math.sin(angle) * l + Math.cos(angle) * o])
  const [ra, rb] = [rogi(a), rogi(b)]
  return Math.min(
    ...[a[2], a[2] + Math.PI / 2, b[2], b[2] + Math.PI / 2].map(angle => {
      const na = (list: [number, number][]): number[] => list.map(([x, y]) => x * Math.cos(angle) + y * Math.sin(angle))
      const [p, q] = [na(ra), na(rb)]
      return Math.min(Math.max(...p) - Math.min(...q), Math.max(...q) - Math.min(...p))
    })
  )
}

describe('auto gracza na drodze', () => {
  /** [w bok od osi drogi, obrót, prędkość] każdego stojącego auta */
  const przypadki: [string, string, [number, number, number][], boolean][] = [
    ['na środku pasa zwykłej ulicy', '', [[0.138, 0, 0]], true],
    ['przy krawężniku', '', [[0.21, 0.05, 0]], true],
    ['krzywo, tyłem na jezdni', '', [[0.2, 0.7, 0]], true],
    ['na prawym pasie alei', '2+2', [[0.45, 0, 0]], true],
    ['na lewym pasie alei', '2+2', [[0.2, 0.1, 0]], true],
    ['w poprzek całej ulicy', '', [[0, Math.PI / 2, 0]], false],
    [
      'po jednym na każdym pasie',
      '',
      [
        [0.138, 0, 0],
        [-0.138, Math.PI, 0]
      ],
      false
    ],
    ['na jednokierunkowej, której nie da się ominąć', 'jedno', [[0, 0, 0]], false],
    ['toczy się powoli po pasie', '', [[0.138, 0, 0.6]], true]
  ]
  it.each(przypadki)(
    '%s: nikt w nie nie wjeżdża',
    (_, przekroj, stoja, przejedzie) => {
      droga(0, 20, 44, 20, przekroj ? id(przekroj) : 0)
      g.world.mapa.zapomnij()
      g.put(p, X - 30, TOR - 30)
      // W mieście jest ciaśniej
      const town = [...g.world.towns.values()][0]!
      town.population = 3000
      g.world.townAt = () => town
      for (const ziarno of [1, 2, 3]) {
        const random = sequence(ziarno)
        vi.spyOn(Math, 'random').mockImplementation(() => random())
        const ruch = podglad()
        const os = TOR + (przekroj === '2+2' ? 1 : 0.5)
        const auta = stoja.map(([bok, angle, v], i) => {
          const a = {
            info: {id: i + 1, type: 'maluch', siren: false},
            x: X + (v ? 6 : 22),
            y: os + bok,
            z: 0,
            angle,
            v
          } as unknown as ParkedAuto
          world.autos.set(i + 1, a)
          return a
        })
        const frame = {dt: 0.05, now: 0, time: 0, x: X + 22, y: TOR, grow: 1, riding: null, stage: {high: true}} as Frame
        const przed = new Set<object>()
        const minely = new Set<object>()
        let najgorzej = -1
        let miedzySoba = -1
        for (let i = 0; i < 20 * 120; i++) {
          frame.now += 50
          frame.time += 50
          for (const a of auta) if ((a.x += a.v * 0.05) > X + 42) world.autos.clear()
          ruch.update(frame)
          for (const c of ruch.cars as unknown as (Obrazek & object)[]) {
            if (c.px < X + 19) przed.add(c)
            else if (c.px > X + 25 && przed.has(c)) minely.add(c)
            if (c.show < 0.9 || i < 40) continue
            for (const k of ruch.cars as unknown as (Obrazek & object)[]) {
              // Na ślepym końcu alei oba pasy zawracają w tym samym miejscu
              if (k === c || k.show < 0.9 || Math.abs(c.px - X - 22) > 20) continue
              miedzySoba = Math.max(
                miedzySoba,
                zachodza(
                  [c.px, c.pz, c.angle, c.size.front, c.size.back, c.size.half],
                  [k.px, k.pz, k.angle, k.size.front, k.size.back, k.size.half]
                )
              )
            }
            for (const a of world.autos.values()) {
              const s = sizeOf(a.info.type)
              const by = zachodza(
                [c.px, c.pz, c.angle, c.size.front, c.size.back, c.size.half],
                [a.x, a.y, a.angle, s.front, s.back, s.half]
              )
              najgorzej = Math.max(najgorzej, by)
            }
          }
        }
        expect(najgorzej, `ziarno ${ziarno}`).toBeLessThan(0.012)
        // Śmieciarka i autobus są szersze od pasa, więc na wąskiej ulicy zawsze ocierają się lusterkami: na 90 przebiegów najwyżej o 0,114
        expect(miedzySoba, `ziarno ${ziarno}`).toBeLessThan(0.12)
        if (przejedzie) expect(minely.size, `ziarno ${ziarno}`).toBeGreaterThan(1)
        else expect(minely.size, `ziarno ${ziarno}`).toBe(0)
        world.autos.clear()
      }
    },
    60_000
  )
})
interface Obrazek {
  px: number
  pz: number
  angle: number
  show: number
  size: {front: number; back: number; half: number}
}

it.each(PRZEKROJE.map(k => [k.key, k] as const))('%s: ulica z zakrętami rysuje się samymi liczbami', (_, k) => {
  const kind = k.roads.includes('asfalt') ? ASFALT : ROADS.find(r => k.roads.includes(r.key))!.id
  const rogi: [number, number][] = [
    [0, 0],
    [16, 0],
    [16, 16],
    [32, 16]
  ]
  const path = rogi.slice(1).flatMap(([x, y], i): [number, number][] => {
    const [px, py] = rogi[i]!
    return Array.from({length: 16}, (__, n) => [X + px + Math.sign(x - px) * (n + 1), Y + py + Math.sign(y - py) * (n + 1)])
  })
  g.put(p, X + 16, Y + 8)
  g.do(p, {t: 'droga', path: [[X, Y], ...path], kind, przekroj: k.id})
  const town = [...g.world.towns.values()][0]!
  // Chodniki są dopiero w porządnym mieście
  town.population = 5000
  g.world.townAt = () => town
  podglad()
  let punktow = 0
  for (const c of world.chunks.values())
    for (const kawalek of [odRazu(streetsLayer(c)).geometry].flat()) {
      const zle = kawalek?.attributes.position!.array.findIndex(v => !Number.isFinite(v))
      punktow += kawalek?.attributes.position!.count ?? 0
      if (kawalek) expect(zle, `${c.cx},${c.cy}`).toBe(-1)
    }
  expect(punktow).toBeGreaterThan(1000)
})

describe('gdzie tor się nie zmieści', () => {
  const odmowa = (path: [number, number][]): string => {
    g.put(p, path[0]![0], path[0]![1])
    return g.refusal(p, {t: 'tor', layer: 'tram', path})
  }

  it('wzdłuż pasów szerokiej drogi nie, w poprzek i torowiskiem tak', () => {
    droga(0, 20, 20, 20, id('2+2'))
    expect(odmowa(tor(20, 2, 10))).toContain('Aleja z torowiskiem')
    const wPoprzek = Array.from({length: 10}, (_, i): [number, number] => [X + 6, Y + 15 + i])
    g.do(p, {t: 'tor', layer: 'tram', path: wPoprzek})
    droga(0, 40, 20, 40, id('2+t+2'))
    expect(odmowa(tor(41, 2, 10))).toContain('Aleja z torowiskiem')
    g.do(p, {t: 'tor', layer: 'tram', path: tor(40, 2, 10)})
  })

  it('przez rondo tylko prosto, a rondo nie staje na zakręcie toru', () => {
    g.put(p, X + 20, Y + 18)
    g.do(p, {t: 'wezel', type: 'rondo-tramwajowe', x: X + 10, y: Y + 10, turn: 0, kind: ASFALT})
    expect(odmowa(tor(12, 8, 18))).toContain('węzeł')
    g.do(p, {t: 'tor', layer: 'tram', path: tor(13, 8, 18)})
    // Dwupasowe ma środek między polami, więc tor by je ściął
    g.put(p, X + 28, Y + 18)
    g.do(p, {t: 'wezel', type: 'rondo-2', x: X + 30, y: Y + 10, turn: 0, kind: ASFALT})
    expect(odmowa(tor(12, 28, 38))).toContain('węzeł')
    g.do(p, {t: 'tor', layer: 'tram', path: [...tor(33, 10, 13), [X + 14, Y + 34], [X + 14, Y + 35]]})
    expect(g.refusal(p, {t: 'wezel', type: 'rondo', x: X + 12, y: Y + 32, turn: 0, kind: ASFALT})).toContain('środek ronda')
  })
})
