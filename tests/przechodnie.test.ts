import {Scene} from 'three'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {Cast} from '../src/client/render/chars/cast.ts'
import {Crowd} from '../src/client/render/chars/crowd.ts'
import {domyNa, trasa} from '../src/client/render/chars/przechodnie.ts'
import {type ParkedAuto, type RailTrain, world} from '../src/client/world.ts'
import type {Player, Town} from '../src/server/types.ts'
import {CHUNK, chunkAt} from '../src/shared/geo.ts'
import {TestGame} from './pomoc.ts'

/** Miasteczko widziane z dwóch komputerów: jeden liczy 60 klatek na sekundę, drugi 25 i dołącza później */

let g: TestGame
let town: Town

beforeEach(() => {
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  g = new TestGame()
  town = g.world.towns.get(g.world.spawnTown!)!
  town.population = 3000
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(town.x + dx, town.y + dy)))
  world.putTowns([g.game.townInfo(town)])
})
afterEach(() => {
  world.moving.clear()
  world.autos.clear()
  world.reset(1)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

interface Ekran {
  crowd: Crowd
  padli: string[]
  /** Liczy klatki od chwili `od` do `ile` sekund później; `co` ustawia przedtem świat */
  graj: (od: number, ile: number, co?: (t: number) => void) => void
}
function ekran(fps: number): Ekran {
  const cast = new Cast(new Scene())
  const crowd = new Crowd(cast)
  const padli: string[] = []
  let teraz = 0
  crowd.hit = (_look, at) => void padli.push(`${Math.floor(at.x)},${Math.floor(at.z)} ${Math.round(teraz / 2000)}`)
  return {
    crowd,
    padli,
    graj(od, ile, co) {
      for (let i = 0; i < ile * fps; i++) {
        teraz = od + (i * 1000) / fps
        co?.(teraz)
        cast.begin()
        crowd.update(1 / fps, teraz, town.x, town.y, 1)
        cast.end(1 / fps)
      }
    }
  }
}
const START = 1_700_000_000_000

describe('przechodnie', () => {
  it('na dwóch ekranach stoją w tych samych miejscach, choć jeden dołączył później i liczy rzadziej', () => {
    const [a, b] = [ekran(60), ekran(25)]
    a.graj(START, 40)
    b.graj(START + 30_000, 10)
    const u = new Map(a.crowd.spacerowicze.map(p => [p.key, p]))
    const oni = b.crowd.spacerowicze
    expect(oni.length).toBeGreaterThan(25)
    expect(oni.length).toBe(u.size)
    for (const p of oni) {
      const q = u.get(p.key)!
      expect(q, String(p.key)).toBeDefined()
      expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(0.06)
    }
  })

  it('wychodzą z domu i wracają pod te same drzwi, więc nikt nie znika w pół kroku', () => {
    const [cx, cy] = [Math.floor(town.x / 8), Math.floor(town.y / 8)]
    const domy = domyNa(cx, cy)
    expect(domy.length).toBeGreaterThan(5)
    for (const dom of domy)
      for (const tura of [7, 8]) {
        const kroki = trasa(dom, tura)
        expect(kroki[0]!.od).toBe(0)
        expect(kroki.at(-1)!.do).toBeGreaterThanOrEqual(dom.polowa)
        expect(Math.floor(kroki[0]!.x0)).toBe(dom.x)
        for (const [i, k] of kroki.entries()) {
          if (!i) continue
          expect(k.od).toBeCloseTo(kroki[i - 1]!.do)
          expect([k.x0, k.y0]).toEqual([kroki[i - 1]!.x1, kroki[i - 1]!.y1])
        }
      }
  })

  it('pod pociąg wpadają na obu ekranach te same osoby', () => {
    const x = Math.floor(town.x) + 4
    vi.spyOn(world, 'rail').mockImplementation(px => (px === x ? 0b10001 : 0))
    // Pociąg przejeżdża w poprzek całej ulicy co osiem sekund
    const pociag = (t: number): void => {
      const s = ((t - START) / 1000) % 8
      const d = s * 6
      const m = {
        x,
        y: Math.floor(town.y) - 24,
        dirs: Array(50).fill(4),
        seg: Math.min(48, Math.floor(d)),
        d: d % 1,
        v: 6,
        target: 6,
        acc: 1,
        brake: 1
      }
      world.moving.set(1, {id: 1, motion: m, lag: 0} as unknown as RailTrain)
    }
    const [a, b] = [ekran(60), ekran(25)]
    a.graj(START, 200, pociag)
    b.graj(START, 200, pociag)
    expect(a.padli.length).toBeGreaterThan(3)
    // Klatki wypadają w innych chwilach, więc ktoś na samym skraju toru może ocaleć tylko na jednym
    const wspolne = a.padli.filter(p => b.padli.includes(p)).length
    expect(wspolne / Math.max(a.padli.length, b.padli.length)).toBeGreaterThan(0.75)
  })

  it('przed autem uskakują, a kto nie zdąży, o tym dowiaduje się kierowca', () => {
    const {crowd, graj, padli} = ekran(60)
    const trafieni: (readonly [number, number, number])[] = []
    crowd.struck = dom => void trafieni.push(dom)
    crowd.mine = 5
    // Pirat jedzie chodnikiem po kolejnych przechodniach
    let uskoki = 0
    const auto = {info: {id: 5, type: 'polonez', driver: {kind: 'gracz', id: 1}}, x: 0, y: 0, z: 0, angle: 0, v: 5} as unknown as ParkedAuto
    graj(START, 2)
    world.autos.set(5, auto)
    for (let n = 0; n < 40; n++) {
      const cel = crowd.spacerowicze.filter(p => !p.padl)[n]
      if (!cel) break
      const przed = padli.length
      graj(START + 2000 + n * 1500, 1.2, t => Object.assign(auto, {x: cel.x - 4 + ((t - START - 2000 - n * 1500) / 1000) * 5, y: cel.y}))
      if (padli.length === przed) uskoki++
    }
    expect(trafieni.length).toBe(padli.length)
    expect(trafieni.length).toBeGreaterThan(2)
    expect(uskoki).toBeGreaterThan(8)
  })

  it('przed autem na chodniku większość zdąża uskoczyć, także spod ściany, ale nie wszyscy', () => {
    for (const v of [3.2, 5, 8]) {
      const {trafieni, razem} = trafia(v)
      expect(razem).toBeGreaterThan(20)
      expect(trafieni / razem, `część trafionych przy ${v} pola/s`).toBeLessThan(0.36)
      expect(trafieni, `trafieni przy ${v} pola/s`).toBeGreaterThan(2)
    }
  })

  it('przed opuszczonymi rogatkami ludzie stoją, a przebiega tylko co któryś śmiałek', () => {
    const x = Math.floor(town.x) + 4
    vi.spyOn(world, 'rail').mockImplementation(px => (px === x ? 0b10001 : 0))
    const wchodza = (zamkniete: boolean): {osoby: number; czekaja: number} => {
      const {crowd, graj} = ekran(30)
      graj(START, 1)
      crowd.closed = px => zamkniete && px === x
      const bylo = new Map<number, number>()
      const weszli = new Set<number>()
      const stoja = new Set<number>()
      graj(START + 1000, 150, () => {
        for (const p of crowd.spacerowicze) {
          const [stary, nowy] = [bylo.get(p.key), Math.floor(p.x)]
          if (stary !== undefined && stary !== x && nowy === x && Math.abs(p.x - x - 0.5) < 0.5) weszli.add(p.key)
          if (zamkniete && Math.abs(p.x - x - 0.5) < 0.9 && nowy !== x) stoja.add(p.key)
          bylo.set(p.key, nowy)
        }
      })
      return {osoby: weszli.size, czekaja: stoja.size}
    }
    const [otwarte, zamkniete] = [wchodza(false), wchodza(true)]
    expect(otwarte.osoby).toBeGreaterThan(12)
    expect(zamkniete.osoby).toBeGreaterThan(0)
    expect(zamkniete.osoby).toBeLessThan(otwarte.osoby * 0.35)
    expect(zamkniete.czekaja).toBeGreaterThan(10)
  })
})

/** Pirat jedzie chodnikiem z prędkością `v` po kolejnych przechodniów: ilu było i ilu nie zdążyło uskoczyć */
function trafia(v: number): {trafieni: number; razem: number} {
  const {crowd, graj, padli} = ekran(60)
  crowd.mine = 5
  const auto = {info: {id: 5, type: 'polonez', driver: {kind: 'gracz', id: 1}}, x: 0, y: 0, z: 0, angle: 0, v} as unknown as ParkedAuto
  graj(START, 2)
  world.autos.set(5, auto)
  const s = 6 / v
  let n = 0
  for (; n < 60; n++) {
    const cel = crowd.spacerowicze.filter(p => !p.padl)[n]
    if (!cel) break
    graj(START + 2000 + n * 2000, s, t => Object.assign(auto, {x: cel.x - 5 + ((t - START - 2000 - n * 2000) / 1000) * v, y: cel.y}))
  }
  world.autos.clear()
  return {trafieni: padli.length, razem: n}
}

describe('potrącenie przechodnia na serwerze', () => {
  function kierowca(): {p: Player; at: {x: number; y: number}} {
    const p = g.join('Pirat')
    Object.assign(p, {level: 20, money: 50_000})
    return {p, at: {x: p.x, y: p.y}}
  }
  it('kto nie siedzi w rozpędzonym aucie, ten nikogo nie potrącił', () => {
    const {p, at} = kierowca()
    g.do(p, {t: 'potracilem', dom: [1, 2, 0], ...at})
    g.do(p, {t: 'potracilem', dom: 'x', x: NaN, y: 0} as never)
    expect(g.events('efekt').filter(e => e[1].t === 'potracony')).toHaveLength(0)
    expect(p.wanted).toBeNull()
  })
})
