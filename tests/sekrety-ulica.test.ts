import {Scene} from 'three'
import {afterEach, describe, expect, it, vi} from 'vitest'
import type {Frame} from '../src/client/render/diorama.ts'
import {Traffic} from '../src/client/render/traffic.ts'
import {world} from '../src/client/world.ts'
import {CHUNK, chunkAt} from '../src/shared/geo.ts'
import {sequence} from '../src/shared/random.ts'
import {szkicNaMapie, typWezla} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {nawierzchnia, type Ulice, ulice} from './ulice.ts'

/** Easter eggi w ruchu na ulicy: auta liczy sama przeglądarka, więc tu jeżdżą bez obrazu */

afterEach(() => vi.restoreAllMocks())

function podglad(m: Ulice, ziarno: number, r = 2): Traffic {
  const {g} = m
  const random = sequence(ziarno)
  vi.spyOn(Math, 'random').mockImplementation(() => random())
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  vi.spyOn(world, 'corner').mockReturnValue(0)
  vi.spyOn(world, 'ground').mockReturnValue(0)
  world.reset(g.world.gen.seed)
  world.autos.clear()
  for (const w of g.world.spis.all.values()) world.putWezel(w)
  for (let dx = 0; dx <= r; dx++) for (let dy = 0; dy <= r; dy++) world.addChunk(g.game.chunkInfo(chunkAt(dx * CHUNK, dy * CHUNK)))
  // Budowniczy stoi jeszcze na swojej ulicy i wszyscy by na niego czekali
  world.players.clear()
  return new Traffic(new Scene())
}

const klatka = (x: number, y: number, now: number): Frame =>
  ({dt: 0.05, now, time: now, x, y, grow: 1, riding: null, stage: {high: true}}) as Frame

function jedz(ruch: Traffic, x: number, y: number, sekund: number, co: (s: number) => void): void {
  for (let i = 0; i < sekund * 20; i++) {
    ruch.update(klatka(x, y, i * 50))
    co(i / 20)
  }
}

const pieszy = (m: Ulice, x: number, y: number, glowa?: string): void => {
  const look = m.p.look as Extract<typeof m.p.look, {body: unknown}>
  m.p.look = {...look, wear: glowa ? {...look.wear, glowa} : {}} as typeof m.p.look
  world.putPlayers([{...m.g.game.playerInfo(m.p), x, y} as never])
}

/** Dwie równoległe ulice spięte na końcach: kto pojedzie prosto, ten wróci */
function petla(): Ulice {
  const m = ulice(50)
  m.ulica({x: 4, y: 10}, {x: 40, y: 10})
  m.ulica({x: 40, y: 10}, {x: 40, y: 24})
  m.ulica({x: 40, y: 24}, {x: 4, y: 24})
  m.ulica({x: 4, y: 24}, {x: 4, y: 10})
  return m
}

describe('rondo', () => {
  it('kto nie umie zjechać, po czterech kółkach jednak zjeżdża', () => {
    const m = ulice(60)
    const type = typWezla('rondo')!
    const s = szkicNaMapie({type: type.id, turn: 0, n: 0, przekroj: 0})
    m.g.put(m.p, 24, 24)
    const r = m.g.game.act(m.p.id, {
      t: 'wezel',
      type: type.id,
      x: 24 - Math.floor(s.w / 2),
      y: 24 - Math.floor(s.h / 2),
      turn: 0,
      n: 0,
      przekroj: 0,
      kind: nawierzchnia('asfalt')
    })
    expect(r.ok).toBe(true)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ] as const)
      m.ulica({x: 24 + dx * 2, y: 24 + dy * 2}, {x: 24 + dx * 16, y: 24 + dy * 16})
    const ruch = podglad(m, 5)
    let krazyl = 0
    let najwiecej = 0
    let zjechal = 0
    let bylo = new Set<unknown>()
    jedz(ruch, 24.5, 24.5, 200, () => {
      const teraz = new Set<unknown>()
      for (const c of ruch.cars)
        if (c.krazy) {
          teraz.add(c)
          krazyl++
          najwiecej = Math.max(najwiecej, c.kolka)
        } else if (bylo.has(c)) zjechal++
      expect(teraz.size).toBeLessThan(2)
      bylo = teraz
    })
    expect(krazyl).toBeGreaterThan(0)
    expect(zjechal).toBeGreaterThan(0)
    expect(najwiecej).toBe(4)
  })
})

describe('pachołek na głowie', () => {
  /** Ile sekund najdłużej stało jedno auto i czy któreś omijało */
  function proba(glowa?: string): {stalo: number; omijalo: boolean; minelo: number; najblizej: number} {
    const m = petla()
    const ruch = podglad(m, 11)
    const [x, y] = [22, 10.66]
    pieszy(m, x, y, glowa)
    const stoi = new Map<unknown, number>()
    let [stalo, minelo, najblizej, omijalo] = [0, 0, Infinity, false]
    const przed = new Map<unknown, boolean>()
    jedz(ruch, x, y, 90, () => {
      for (const c of ruch.cars) {
        const far = Math.hypot(c.px - x, c.pz - y)
        if (far > 4) continue
        stoi.set(c, c.v < 0.05 ? (stoi.get(c) ?? 0) + 0.05 : 0)
        stalo = Math.max(stalo, stoi.get(c)!)
        if (Math.cos(c.angle) < 0.8) continue
        if (Math.abs(c.omija) > 0.12) omijalo = true
        if (c.px > x && przed.get(c)) minelo++
        przed.set(c, c.px < x)
        // Bok auta od środka postaci
        if (Math.abs(c.px - x) < 0.25) najblizej = Math.min(najblizej, Math.abs(c.pz - y))
      }
    })
    return {stalo, omijalo, minelo, najblizej}
  }

  it('auta jadą łukiem i nikt nie czeka', () => {
    const z = proba('hat:pacholek')
    expect(z.minelo).toBeGreaterThan(0)
    expect(z.omijalo).toBe(true)
    expect(z.stalo).toBeLessThan(4)
    expect(z.najblizej).toBeGreaterThan(0.18)
  })

  it('przed kimś w zwykłej czapce stają i nikt nie zjeżdża na drugi pas', () => {
    const z = proba('hat:beret')
    expect(z.omijalo).toBe(false)
    expect(z.stalo).toBeGreaterThan(1)
  })
})

describe('woz strażacki na sygnale', () => {
  it('auta zjeżdżają i stają, a gdy minie, jadą dalej', () => {
    const m = petla()
    const ruch = podglad(m, 3)
    const a = {
      id: 900,
      type: 'strazak',
      color: '#d8322a',
      plate: 'X',
      owner: 0,
      x: 6,
      y: 10.64,
      angle: 0,
      v: 2.4,
      fuel: 1,
      driver: null,
      siren: true
    }
    world.putAutos([a as never])
    const woz = world.autos.get(900)!
    const droga = (s: number): number => 6 + ((s * 2.4) % 34)
    let salutowalo = 0
    let stalo = 0
    jedz(ruch, 22, 12, 60, s => {
      Object.assign(woz, {x: droga(s), y: 10.64, tx: droga(s), ty: 10.64, v: 2.4})
      for (const c of ruch.cars) {
        if (c.salut) salutowalo++
        if (c.salut && c.v < 0.05) stalo++
      }
    })
    expect(salutowalo).toBeGreaterThan(0)
    expect(stalo).toBeGreaterThan(0)
    // Wóz stanął na trawie i nie zgasił koguta: nikt przed nim nie stoi na baczność do wieczora
    Object.assign(woz, {x: 22, y: 13, tx: 22, ty: 13, v: 0})
    let jada = 0
    jedz(ruch, 22, 12, 20, s => {
      for (const c of ruch.cars) {
        expect(c.salut).toBe(false)
        if (s > 5 && c.v > 0.2) jada++
      }
    })
    expect(jada).toBeGreaterThan(0)
  })
})
