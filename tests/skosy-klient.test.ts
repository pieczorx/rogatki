import {Scene} from 'three'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {planRoad, razeRoad} from '../src/client/plany/drogi.ts'
import type {Idea, PlanContext} from '../src/client/plany/plan.ts'
import {odRazu} from '../src/client/render/batch.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import {type Corner, exits, same} from '../src/client/render/chars/pavement.ts'
import {CELL, domyNa, type Krok, trasa} from '../src/client/render/chars/przechodnie.ts'
import {lookOf} from '../src/client/render/models/nawierzchnie.ts'
import {walkLook} from '../src/client/render/models/chodniki.ts'
import {glebokosc} from '../src/client/render/models/ukos.ts'
import {tablice} from '../src/client/render/signs.ts'
import {streetsLayer} from '../src/client/render/streets.ts'
import {Traffic} from '../src/client/render/traffic.ts'
import {kladzenie, nastepnySkos, turnable, ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import type {Player, Town} from '../src/server/types.ts'
import {PLOT} from '../src/shared/balance.ts'
import {carMask, drogaPod, footMask, ROADS, WALKWAYS} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, countDirs, type Dir, dirsOf, DX, DY, isDiagonal, type Point, SKOSY, tileKey} from '../src/shared/geo.ts'
import {sequence} from '../src/shared/random.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Droga na skos po stronie gracza: co proponuje planista, czy jezdnia nie ma dziur i czy auta jadą po niej bez skoków

const O = {x: 120, y: 80}
const ASFALT = 4
const CHODNIK = WALKWAYS[0]!.id
let g: TestGame
let p: Player
let town: Town

const kroki = (x: number, y: number, dirs: string): [number, number][] => {
  const out: [number, number][] = [[O.x + x, O.y + y]]
  for (const c of dirs) out.push([out.at(-1)![0] + DX[Number(c)]!, out.at(-1)![1] + DY[Number(c)]!])
  return out
}
const droga = (x: number, y: number, dirs: string, kind = ASFALT): void => {
  const path = kroki(x, y, dirs)
  const [mx, my] = path[path.length >> 1]!
  g.put(p, mx, my)
  g.do(p, {t: 'droga', path, kind})
}
/** Klient widzi to samo, co serwer */
function pokaz(ludzi = 0): void {
  town.population = ludzi
  vi.spyOn(world, 'townAt').mockReturnValue(ludzi ? g.game.townInfo(town) : undefined)
  g.world.townAt = () => (ludzi ? town : null)
  g.world.mapa.zapomnij()
  world.reset(g.world.gen.seed)
  world.putTowns([...g.world.towns.values()].map(t => g.game.townInfo(t)))
  for (let dx = -CHUNK; dx <= CHUNK * 2; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK * 2; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(O.x + dx, O.y + dy)))
}

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = O.x - 60; x < O.x + 100; x++)
    for (let y = O.y - 60; y < O.y + 100; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  town = [...w.towns.values()][0]!
  p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e9})
  kladzenie.skos = 'sam'
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  world.reset(1)
  ui.me = null
})

describe('planista', () => {
  const c = (start: Point, hover: Point): PlanContext => ({
    start: {x: O.x + start.x, y: O.y + start.y},
    hover: {x: O.x + hover.x, y: O.y + hover.y},
    exact: {x: 0, y: 0},
    near: () => true,
    fail: (draft, error, more) =>
      ({draft, plan: {cost: null, length: 0, bridges: 0, tunnels: 0, crossings: 0, started: true, ...more, error}, actions: null}) as Idea
  })
  const plan = (x0: number, y0: number, x1: number, y1: number, przekroj = 0): Idea =>
    planRoad({kind: 'droga', road: ASFALT, ...(przekroj ? {przekroj} : {})}, c({x: x0, y: y0}, {x: x1, y: y1}))
  const trasa = (i: Idea): readonly Point[] => {
    const a = i.actions?.[0]
    return a?.t === 'droga' ? a.path.map(([x, y]) => ({x, y})) : i.draft.path!.tiles
  }
  const naSkos = (i: Idea): boolean => trasa(i).some((q, k, all) => k > 0 && q.x !== all[k - 1]!.x && q.y !== all[k - 1]!.y)

  beforeEach(() => {
    ui.me = g.game.meOf(p)
  })

  it('sam idzie na skos, gdy to krócej, a krzywo postawionego kursora nie bierze za skos', () => {
    pokaz()
    expect(naSkos(plan(0, 0, 9, 7))).toBe(true)
    expect(trasa(plan(0, 0, 9, 7))).toHaveLength(10)
    expect(naSkos(plan(0, 0, 20, 2))).toBe(false)
    expect(naSkos(plan(0, 0, 20, 0))).toBe(false)
    // Serwer przyjmuje dokładnie to, co obiecał podgląd
    const {actions, plan: opis} = plan(0, 0, 9, 7)
    const pobrano = vi.spyOn(g.game, 'charge')
    g.put(p, O.x + 4, O.y + 4)
    g.do(p, actions![0]!)
    expect(pobrano).toHaveBeenCalledWith(p, opis.cost, 'tory')
  })

  it('R przełącza: zawsze, nigdy i znów sam', () => {
    pokaz()
    expect(turnable({kind: 'droga', road: ASFALT})).toBe(true)
    expect(turnable({kind: 'droga', road: ASFALT, przekroj: 4})).toBe(true)
    kladzenie.skos = nastepnySkos()
    expect(kladzenie.skos).toBe('zawsze')
    expect(naSkos(plan(0, 0, 20, 2))).toBe(true)
    kladzenie.skos = nastepnySkos()
    expect(naSkos(plan(0, 0, 9, 7))).toBe(false)
    expect(nastepnySkos()).toBe('sam')
  })

  it('poprawia drogę, która leży, zamiast kłaść skos obok', () => {
    droga(0, 0, '2'.repeat(9) + '4'.repeat(7), 0)
    droga(20, 0, '3333333', 0)
    pokaz()
    expect(naSkos(plan(0, 0, 9, 7))).toBe(false)
    expect(plan(0, 0, 9, 7).plan.error).toBeNull()
    expect(naSkos(plan(20, 0, 27, 7))).toBe(true)
  })

  it('aleję prowadzi na skos tak samo jak ulicę, a serwer kładzie dokładnie to, co widać w podglądzie', () => {
    pokaz()
    const aleja = plan(0, 0, 24, 15, 4)
    expect(naSkos(aleja)).toBe(true)
    expect(aleja.plan.error).toBeNull()
    const pobrano = vi.spyOn(g.game, 'charge')
    g.put(p, O.x + 12, O.y + 8)
    g.do(p, aleja.actions![0]!)
    expect(pobrano).toHaveBeenCalledWith(p, aleja.plan.cost, 'tory')
    kladzenie.skos = 'nigdy'
    expect(naSkos(plan(0, 30, 24, 45, 4))).toBe(false)
    // Zawsze na skos, a miejsca na zakręty brak: podgląd mówi dlaczego, zamiast po cichu pójść pod kątem prostym
    kladzenie.skos = 'zawsze'
    const ciasna = plan(0, 30, 3, 32, 14)
    expect(ciasna.plan.error ?? '').toContain('ciasno')
  })

  it('burzenie idzie po skosie od końca do końca', () => {
    droga(0, 0, '22333322')
    pokaz()
    const {actions} = razeRoad({x: O.x, y: O.y}, {x: O.x + 8, y: O.y + 4}, c({x: 0, y: 0}, {x: 0, y: 0}).fail)
    g.put(p, O.x + 4, O.y + 2)
    g.do(p, actions![0]!)
    for (const [x, y] of kroki(0, 0, '22333322')) expect(g.world.road(x, y)).toBe(0)
  })
})

/** Trójkąty leżące licem do góry, według pola, nad którym są */
function podloga(): {pola: Map<number, number[][]>; ile: number; zle: number} {
  const pola = new Map<number, number[][]>()
  let [ile, zle] = [0, 0]
  for (const c of world.chunks.values())
    for (const q of [odRazu(streetsLayer(c)).geometry ?? []].flat()) {
      const [a, index] = [q.attributes.position!.array, q.index?.array]
      const n = index ? index.length : a.length / 3
      for (let i = 0; i < n; i += 3) {
        ile++
        const t = [0, 1, 2].flatMap(k => {
          const v = (index ? index[i + k]! : i + k) * 3
          return [a[v]!, a[v + 1]!, a[v + 2]!]
        })
        if (!t.every(Number.isFinite)) zle++
        const area = (t[3]! - t[0]!) * (t[8]! - t[2]!) - (t[6]! - t[0]!) * (t[5]! - t[2]!)
        if (area > -1e-9 || Math.max(t[1]!, t[4]!, t[7]!) > 0.15) continue
        for (let x = Math.floor(Math.min(t[0]!, t[3]!, t[6]!)); x <= Math.max(t[0]!, t[3]!, t[6]!); x++)
          for (let y = Math.floor(Math.min(t[2]!, t[5]!, t[8]!)); y <= Math.max(t[2]!, t[5]!, t[8]!); y++) {
            const list = pola.get(tileKey(x, y))
            if (list) list.push(t)
            else pola.set(tileKey(x, y), [t])
          }
      }
    }
  return {pola, ile, zle}
}
/** Wierzchołki są w liczbach pojedynczej precyzji, więc punkt na samym szwie wypada raz tu, raz tam */
const SZEW = 1e-3
function przykryte(pola: Map<number, number[][]>, x: number, z: number): boolean {
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of (pola.get(tileKey(Math.floor(x), Math.floor(z))) ?? []) as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number
  ][]) {
    const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az)
    const a = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / area
    const b = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / area
    if (a >= -SZEW && b >= -SZEW && a + b <= 1 + SZEW && ay + a * (by - ay) + b * (cy - ay) > 0.004) return true
  }
  return false
}

describe('rysunek', () => {
  /** Fala, krzyż, widełki, ślepy koniec i dojście do prostej: wszystkie kształty, jakie dopuszcza układanie */
  const siec = (kind: number): void => {
    droga(0, 0, '2233221122', kind)
    droga(0, 6, '33333333', kind)
    droga(8, 6, '55555555', kind)
    droga(14, 6, '3333', kind)
    droga(16, 8, '111', kind)
    droga(0, 18, '2222222222', kind)
    droga(5, 18, '4433', kind)
    droga(14, 18, '42', kind)
    droga(24, 0, '0077', kind)
    droga(24, 0, '4455', kind)
    droga(24, 0, '22', kind)
  }

  it.each(ROADS.map(r => [r.key, r] as const))('%s po skosie nie ma ani jednej dziury', (_, r) => {
    siec(r.id)
    for (const ludzi of r.city ? [0, 4000] : [0]) {
      pokaz(ludzi)
      const {pola, zle} = podloga()
      expect(zle).toBe(0)
      // Miękkie nawierzchnie mają postrzępiony brzeg, więc liczy się to, po czym się jeździ
      const half = ludzi ? 0.49 : (r.foot ? walkLook(r.key).half : lookOf(r.id).half) - 0.07
      const dziury: string[] = []
      for (let x = O.x - 1; x < O.x + 32; x++)
        for (let y = O.y - 6; y < O.y + 26; y++) {
          const mask = r.foot ? footMask(world, x, y) : carMask(world, x, y)
          if (!(mask & SKOSY)) continue
          // Ślepy koniec z bali to parę luźnych bali na zawrócenie, więc między nimi widać ziemię
          if (r.key === 'bale' && [mask, ...dirsOf(mask).map(d => carMask(world, x + DX[d], y + DY[d]))].some(m => countDirs(m) === 1))
            continue
          for (let u = -0.95; u < 1; u += 0.1)
            for (let v = -0.95; v < 1; v += 0.1)
              if (glebokosc(mask, half, u, v) > 0 && !przykryte(pola, x + 0.5 + u, y + 0.5 + v))
                dziury.push(`${x - O.x},${y - O.y} ${u.toFixed(2)},${v.toFixed(2)}`)
        }
      expect(dziury).toEqual([])
    }
  })

  it('pole skosu kosztuje niewiele więcej trójkątów niż pole prostej', () => {
    for (const ludzi of [0, 4000]) {
      const ile = ['2'.repeat(30), '3'.repeat(30)].map(dirs => {
        droga(0, 0, dirs)
        pokaz(ludzi)
        const n = podloga().ile / 31
        g.do(p, {t: 'cofnij-droge'})
        return n
      }) as [number, number]
      expect(ile[1], `${ludzi}: ${ile.join()}`).toBeLessThan(ile[0] * 1.35)
    }
  })

  it('tablica miejscowości stoi także przy skosie, jedna na wjazd', () => {
    droga(-20, -20, '3'.repeat(50))
    pokaz(900)
    const [px, py] = [Math.floor(O.x / PLOT), Math.floor(O.y / PLOT)]
    world.plots.clear()
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) world.plots.set(tileKey(px + x, py + y), town.id)
    const list = tablice(g.game.townInfo(town))
    expect(list.map(s => s.d).toSorted((a, b) => a - b)).toEqual([3, 7])
    for (const s of list) {
      const [x, y] = [s.x + DY[s.d] * s.strona, s.y - DX[s.d] * s.strona]
      expect(world.road(x, y), `${x},${y}`).toBe(0)
    }
  })
})

describe('ruch', () => {
  it('po skosach idzie się chodnikiem w obie strony, a z każdego rogu jest dokąd pójść', () => {
    droga(0, 6, '33333333')
    droga(8, 6, '55555555')
    droga(0, 0, '2233221122')
    pokaz(4000)
    const streets = (x: number, y: number): number => world.road(x, y)
    const start: Corner = {x: O.x + 2, y: O.y + 8, cx: 1, cy: -1}
    const znane: Corner[] = []
    const kolejka = exits(start, streets)
    expect(kolejka.length).toBeGreaterThan(0)
    for (const c of kolejka) {
      if (znane.some(q => same(q, c))) continue
      znane.push(c)
      const dalej = exits(c, streets)
      expect(dalej.length, JSON.stringify(c)).toBeGreaterThan(0)
      for (const q of dalej)
        expect(
          exits(q, streets).some(b => same(b, c)),
          `${JSON.stringify(c)} i ${JSON.stringify(q)}`
        ).toBe(true)
      kolejka.push(...dalej)
    }
    expect(znane.length).toBeGreaterThan(20)
  })

  it('przechodnie na skosach chodzą u każdego tak samo, w jakiejkolwiek kolejności wczytała się okolica', () => {
    droga(0, 6, '33333333')
    droga(8, 6, '55555555')
    droga(0, 0, '2233221122')
    droga(2, 8, '55', CHODNIK)
    pokaz(4000)
    const wszyscy = (): Krok[][] => {
      const out: Krok[][] = []
      for (let cx = Math.floor((O.x - 8) / CELL); cx <= (O.x + 24) / CELL; cx++)
        for (let cy = Math.floor((O.y - 8) / CELL); cy <= (O.y + 24) / CELL; cy++)
          for (const dom of domyNa(cx, cy)) for (const tura of [3, 4]) out.push(trasa(dom, tura))
      return out
    }
    const tu = wszyscy()
    expect(tu.length).toBeGreaterThan(40)
    const kawalki = [...world.chunks.keys()].toReversed()
    world.reset(g.world.gen.seed)
    world.putTowns([g.game.townInfo(town)])
    for (const key of kawalki) world.addChunk(g.game.chunkInfo(key))
    expect(wszyscy()).toEqual(tu)
    // I nikt nie schodzi z chodnika na trawę dalej niż pół buta
    const blisko = [0, 0.05, -0.05]
    for (const kroki of tu)
      for (const k of kroki) {
        const [mx, my] = [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2]
        const naDrodze = blisko.some(a => blisko.some(b => drogaPod(world, mx + a, my + b)))
        expect(naDrodze, `${mx - O.x},${my - O.y}`).toBe(true)
      }
  })

  it('auta z tła jadą po skosach środkiem pasa, bez skoków i bez nagłych obrotów', () => {
    // Pętla z samych załamań, w środku krzyż
    droga(8, 0, '22' + '3333' + '44' + '5555' + '66' + '7777' + '00' + '1111')
    droga(4, 5, '2'.repeat(10))
    droga(9, 0, '4'.repeat(10))
    droga(17, 1, '33333333')
    droga(25, 1, '55555555')
    pokaz(3000)
    g.put(p, O.x - 40, O.y - 40)
    const random = sequence(5)
    vi.spyOn(Math, 'random').mockImplementation(() => random())
    const ruch = new Traffic(new Scene())
    const frame = {dt: 0.04, now: 0, time: g.now, x: O.x + 10, y: O.y + 5, grow: 1, riding: null, stage: {high: true}} as Frame
    const byly = new Map<object, {x: number; y: number; angle: number}>()
    let [aut, skosem, stoi] = [0, 0, 0]
    for (let i = 0; i < 3000; i++) {
      frame.now += 40
      frame.time += 40
      ruch.update(frame)
      aut = Math.max(aut, ruch.count)
      for (const c of ruch.cars) {
        const last = byly.get(c)
        if (last) {
          const far = Math.hypot(c.px - last.x, c.pz - last.y)
          expect(far, 'skok').toBeLessThan(0.3)
          const obrot = Math.abs(Math.atan2(Math.sin(c.angle - last.angle), Math.cos(c.angle - last.angle)))
          expect(obrot, `obrót ${c.px - O.x},${c.pz - O.y}`).toBeLessThan(0.6)
          if (isDiagonal(c.odc.wjazd as Dir) && isDiagonal(c.odc.wyjazd as Dir)) skosem++
          if (far < 1e-4) stoi++
        }
        byly.set(c, {x: c.px, y: c.pz, angle: c.angle})
      }
    }
    expect(aut).toBeGreaterThan(4)
    expect(skosem).toBeGreaterThan(500)
    expect(stoi).toBeLessThan(aut * 3000 * 0.6)
  }, 30_000)
})

it('na każdym kawałku mapy maska skosu zgadza się po obu stronach', () => {
  droga(0, 0, '2233221122')
  pokaz()
  for (const [x, y] of kroki(0, 0, '2233221122'))
    for (const d of dirsOf(world.road(x, y))) expect(world.road(x + DX[d], y + DY[d])).not.toBe(0)
})
