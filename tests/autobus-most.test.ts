import {describe, expect, it} from 'vitest'
import type {Bridge, Statek, Train} from '../src/server/types.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {placeCow} from '../src/server/sim/crossings.ts'
import {wolaj} from '../src/server/sim/ruchwodny.ts'
import {tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {poseAt} from '../src/shared/motion.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {pastGate, raised, ringMs} from '../src/shared/zwodzone.ts'
import {dajMaterialy, dokoncz} from './pomoc.ts'
import {ulice, type Ulice} from './ulice.ts'

const AT = (t: Train): {x: number; y: number; angle: number} => poseAt(t.motion)

/** Ulica z wiaduktem nad torem w x = 26, a na torze pociąg, który tylko stoi i zajmuje przejazd */
function podWiaduktem(): Ulice & {t: Train; przejazd: number} {
  const m = ulice(60)
  const {g, p} = m
  m.ulica({x: 2, y: 20}, {x: 50, y: 20})
  g.put(p, 26, 20)
  g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: 40}, (_, i) => [26, i])})
  for (let i = 0; i < 4; i++) g.do(p, {t: 'ulepsz-przejazd', x: 26, y: 20})
  const przejazd = tileKey(26, 20)
  expect(g.world.crossings.get(przejazd)?.category).toBe('W')
  const [a, b] = [m.przystanek(12, 20, 2, 4), m.przystanek(40, 20, 2, 4)]
  const t = m.autobus('solaris-12', a)
  m.kurs(t, a, b)
  return {...m, t, przejazd}
}

/** Ulica z mostem zwodzonym w x = 24-26 i autobusem, który jeździ nim tam i z powrotem */
function zMostem(): Ulice & {t: Train; b: Bridge; dzwon: () => void} {
  const m = ulice(60)
  const {g, p} = m
  const b: Bridge = {id: g.world.newId(), type: 'zwodzony', owner: p.id, x: 24, y: 20, dir: 2, n: 3}
  const kind = g.world.kind.bind(g.world)
  g.world.kind = (x, y) => (x >= 24 && x < 27 && Math.abs(y - 20) < 12 ? Terrain.SEA : kind(x, y))
  g.world.addBridge(b)
  for (let x = 2; x <= 50; x++) g.world.setTile('road', x, 20, x === 2 ? 0b00000100 : x === 50 ? 0b01000000 : 0b01000100)
  const t = m.autobus('solaris-12', m.przystanek(12, 20, 2, 4))
  const [a, c] = [[...g.world.stations.values()].at(-1)!, m.przystanek(40, 20, 2, 4)]
  m.kurs(t, a, c)
  const s: Statek = {
    id: g.world.newId(),
    type: 'tramwaj-wodny',
    name: 'Test',
    color: '#fff',
    owner: p.id,
    x: 25.5,
    y: 27,
    angle: -Math.PI / 2,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(s)
  // Statek, który wciąż płynie na most, a jest tuż przed nim
  return {
    ...m,
    t,
    b,
    dzwon: () => wolaj(g.game, b, s)
  }
}
const przed = (b: Bridge, t: Train): boolean => osPojazdu(t).every(q => pastGate(b, q.x, q.y) <= 0)

describe('wiadukt nad torami', () => {
  it('autobus przejeżdża górą bez czekania, gdy dołem jedzie pociąg', () => {
    const {g, p, t, przejazd} = podWiaduktem()
    const stacje = [2, 37].map(y => {
      g.put(p, 26, y)
      return g.do(p, {t: 'stacja', layer: 'rail', x: 26, y}).id!
    })
    g.put(p, 26, 2)
    const train = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: 'sa109', station: stacje[0]!}).id!)!
    g.do(p, {t: 'zatrudnij', train: train.id, stops: stacje})
    let dolem = 0
    let gora = 0
    g.run(300, () => {
      if (g.game.track.on.get(przejazd)?.length) dolem++
      const {x} = AT(t)
      if (Math.abs(x - 26.5) < 1) gora++
      // Ani szlabanu, ani czekania na miejsce za torami
      expect(t.status, `${x}`).not.toBe('czerwone')
      if (x > 22 && x < 31) expect(t.motion.v, `${x}`).toBeGreaterThan(1)
    })
    expect(dolem).toBeGreaterThan(20)
    expect(gora).toBeGreaterThan(10)
  })

  it('krowa pod wiaduktem też nikogo na górze nie zatrzymuje', () => {
    const {g, p, t} = podWiaduktem()
    placeCow(g.game, p, 26, 20)
    // Krowa jest głucha i cierpliwa, więc samo trąbienie nic by tu nie dało
    for (const o of g.world.obstacles.values()) Object.assign(o, {until: Infinity, nerve: 1e9})
    const minal = g.run(40, () => {
      const {x} = AT(t)
      if (x > 22) expect(t.motion.v, `${x}`).toBeGreaterThan(1)
      return x > 30
    })
    expect(minal).toBe(true)
  })
})

describe('most zwodzony', () => {
  it('autobus staje przed rogatką, mówi, na co czeka, i jedzie dalej, gdy przęsło opadnie', () => {
    const {g, t, b, dzwon} = zMostem()
    expect(g.run(60, () => AT(t).x > 17 && AT(t).x < 20)).toBe(true)
    g.run(25, () => {
      dzwon()
      if (b.lift && b.lift.to !== 'dzwoni') expect(przed(b, t), `${AT(t).x}`).toBe(true)
    })
    expect(raised(b, g.now)).toBe(1)
    expect(t.motion.v).toBe(0)
    expect(AT(t).x).toBeGreaterThan(23)
    expect(say(g.game.track.trip(t).powod!.text)).toContain('Most zwodzony')
    expect(g.run(40, () => AT(t).x > 30)).toBe(true)
  })

  it('kto jest już na przęśle, ten dostaje czas, żeby z niego zjechać', () => {
    const {g, t, b, dzwon} = zMostem()
    expect(g.run(60, () => AT(t).x > 24.2)).toBe(true)
    g.run(15, () => {
      dzwon()
      if (b.lift && b.lift.to !== 'dzwoni') expect(przed(b, t), `${AT(t).x}`).toBe(true)
      return raised(b, g.now) === 1
    })
    expect(raised(b, g.now)).toBe(1)
    expect(AT(t).x).toBeGreaterThan(27)
  })

  it('autobus, który utknął na moście, nie trzyma statku w nieskończoność', () => {
    const {g, p, t, b, dzwon} = zMostem()
    expect(g.run(60, () => AT(t).x > 25)).toBe(true)
    g.do(p, {t: 'zwolnij', train: t.id})
    g.run(5)
    expect(przed(b, t)).toBe(false)
    let dzwonil = 0
    g.run(40, () => {
      dzwon()
      if (b.lift?.to === 'dzwoni') dzwonil += 0.1
      return b.lift?.to === 'gora'
    })
    expect(b.lift?.to).toBe('gora')
    expect(dzwonil).toBeLessThan(ringMs(3) / 1000 + 8)
    expect(t.garaz).toBe(undefined)
    expect(przed(b, t)).toBe(true)
    expect(g.world.mapa.pod(AT(t).x, AT(t).y)).not.toBeNull()
  })
})

describe('wyjazd z zajezdni', () => {
  it('skręcanie kierownicą na placu nie gubi jedynego wyjazdu', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    m.g.put(m.p, 20, 20)
    dajMaterialy(m.g, m.p, 'zajezdnia-autobusowa')
    const {id} = m.g.do(m.p, {t: 'budynek', type: 'zajezdnia-autobusowa', x: 18, y: 16, turn: 0})
    dokoncz(m.g)
    const b = m.g.world.buildings.get(id!)!
    m.g.put(m.p, b.x + 1, 20)
    const t = m.g.world.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: 'ikarus-260', depot: b.id}).id!)!
    m.g.do(m.p, {t: 'wsiadz', train: t.id})
    for (const steer of [1, 0, -1, 0] as const) {
      m.g.game.drive(m.p.id, {throttle: 0, steer})
      m.g.run(0.3)
      expect(t.motion.szlak!.odc.length).toBe(2)
    }
    m.g.game.drive(m.p.id, {throttle: 1, steer: 0})
    m.g.run(12)
    expect(m.g.world.mapa.pod(AT(t).x, AT(t).y)).not.toBeNull()
    expect(Math.abs(AT(t).y - 20.5)).toBeLessThan(0.4)
  })
})
