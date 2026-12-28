import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {Scene} from 'three'
import type {Frame} from '../src/client/render/diorama.ts'
import {Traffic} from '../src/client/render/traffic.ts'
import {world} from '../src/client/world.ts'
import {naPeronie} from '../src/server/sim/tramwaje.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {consistOf} from '../src/shared/consist.ts'
import {ROADS, roadType} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, DX, DY, tileKey, turn} from '../src/shared/geo.ts'
import {headTile, posesBehind} from '../src/shared/motion.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {ukladAt, zeSwiatlami} from '../src/shared/pierwszenstwo.ts'
import {sequence} from '../src/shared/random.ts'
import {szkicNaMapie, typWezla, WEZLY} from '../src/shared/wezly.ts'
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
function linia(szeroka: boolean): Linia {
  droga(0, 20, 44, 20, szeroka ? id('2+t+2') : 0)
  droga(12, 4, 12, 36, id('2+2'))
  const rondo = szeroka ? 'rondo-tramwajowe' : 'rondo'
  const half = szeroka ? 3 : 1
  // Tor leży pierwszy, więc rondo staje na nim, a nie on na rondzie
  g.do(p, {t: 'tor', layer: 'tram', path: tor(20, 1, 43)})
  g.put(p, X + 32, Y + 20)
  g.do(p, {t: 'wezel', type: rondo, x: X + 32 - half, y: TOR - half, turn: 0, kind: ASFALT})
  droga(32, 20 - half - 9, 32, 20 - half)
  droga(32, 20 + half, 32, 20 + half + 9)
  const stops = [3, 41].map(x => {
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
  ['środkiem alei 2+t+2 przez rondo tramwajowe', true, 7],
  ['środkiem alei 2+t+2 przez rondo tramwajowe', true, 4],
  ['w jezdni zwykłej ulicy przez małe rondo', false, 7],
  ['w jezdni zwykłej ulicy przez małe rondo', false, 20]
])('tramwaj %s', (_, szeroka, ziarno) => {
  it('jedzie kurs w obie strony, wzywa zielone i nikt z tła nie wjeżdża mu przed czoło', () => {
    const {t, stops} = linia(szeroka)
    const w = g.world
    expect(zeSwiatlami(w.mapa, X + 12, TOR)).not.toBeNull()
    expect(ukladAt(w, X + 5, TOR)).toBe(szeroka ? 'wydzielone' : 'jezdnia')
    expect(ukladAt(w, X + 32, TOR)).toBe('jezdnia')
    // Rondo zostawiło tor w całości
    for (let x = 2; x < 43; x++) expect(w.tram(X + x, TOR), `tor ${x}`).toBe(0b01000100)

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
    const zderzenia: string[] = []
    g.run(240, () => {
      expect(['wykolejony', 'brak-trasy', 'brak-pradu']).not.toContain(t.status)
      const head = headTile(t.motion)
      const stop = t.status === 'stacja' ? stops.findIndex(s => naPeronie(g.game, s, head)) : -1
      if (stop >= 0 && stop !== last) visits[(last = stop)]!++
      if (head.x === X + 32) naRondzie++
      if (head.x === X + 12) naSwiatlach++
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

it.each(WEZLY.filter(t => t.grupa === 'wezel' || t.id === 'rondo-turbo').map(t => t.id))(
  '%s: ruch płynie i nikt w nikogo nie wjeżdża',
  type => {
    const random = sequence(5)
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
