import {Scene} from 'three'
import {beforeEach, describe, expect, it} from 'vitest'
import {Actor} from '../src/client/render/chars/actor.ts'
import {BONES} from '../src/client/render/chars/bones.ts'
import type {Cast} from '../src/client/render/chars/cast.ts'
import {pointOn} from '../src/client/render/chars/pose.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import {Shape} from '../src/client/render/kit.ts'
import {bridgeModel} from '../src/client/render/models/mosty/index.ts'
import {slice} from '../src/client/render/przetnij.ts'
import type {Puffs} from '../src/client/render/puffs.ts'
import {Statki} from '../src/client/render/statki.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {getIn} from '../src/server/sim/auta.ts'
import {armadaOf} from '../src/server/sim/statki.ts'
import type {Auto, Bridge, Player, Statek} from '../src/server/types.ts'
import {BRIDGE_LIST, bridgeType, type Placed} from '../src/shared/catalog/mosty.ts'
import {STATEK_LIST, statekType} from '../src/shared/catalog/statki.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {chunkAt, distance} from '../src/shared/geo.ts'
import {type DriveView, type Rig, roll} from '../src/shared/jazda.ts'
import {BODIES, type BodyId, DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import type {PlayerInfo, StatekInfo} from '../src/shared/protocol.ts'
import {windAt} from '../src/shared/wiatr.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {airOf, folds, headOf, type Kadlub, needsLift, sail, seaAt, type Ster} from '../src/shared/zegluga.ts'
import {barred, leafOf, LIFT_MS, opens, pastGate, raised, ringMs, uniesie, zostalo} from '../src/shared/zwodzone.ts'
import {TestGame} from './pomoc.ts'

const SUMMER = 1.5 * SEASON_MS
const OPENING = BRIDGE_LIST.filter(b => opens(b.id))

/** Most przez cieśninę: na prawo i lewo od niego otwarta woda, a na obu końcach ląd z drogą */
interface Strait {
  g: TestGame
  b: Bridge
  p: Player
  /** Środek mostu */
  x: number
  y: number
}

function strait(type = 'zwodzony', n = 3): Strait {
  const g = new TestGame()
  g.now += SUMMER
  g.game.step()
  const w = g.world
  const p = g.join('kapitan')
  const sea = (x: number, y: number): boolean => {
    for (let dx = -26; dx <= 26; dx += 2) for (let dy = -9; dy <= 9; dy += 3) if (w.gen.kind(x + dx, y + dy) > Terrain.SEA) return false
    return true
  }
  let [x, y] = [0, 0]
  // Kawałki mapy stykają się tuż za mostem, żeby było widać, czy wieść dociera do obu
  while (!sea(x, y)) [x, y] = x < 6000 ? [x + 32, y] : [0, y + 64]
  y--
  const b: Bridge = {id: w.newId(), type, owner: p.id, x, y, dir: 4, n}
  const kind = w.kind.bind(w)
  w.kind = (tx, ty) => (tx === x && ty >= y - 8 && ty < y + n + 8 ? (ty < y || ty >= y + n ? Terrain.GRASS : Terrain.SEA) : kind(tx, ty))
  w.addBridge(b)
  for (let i = -8; i < n + 8; i++) w.setTile('road', x, y + i, 0b00010001)
  return {g, b, p, x: x + 0.5, y: y + n / 2}
}

function launch({g, p}: Strait, type: string, x: number, y: number, angle = 0): Statek {
  const t = statekType(type)
  const s: Statek = {
    id: g.world.newId(),
    type,
    name: t.name,
    color: t.colors[0]!,
    owner: p.id,
    x,
    y,
    angle,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(s)
  p.explored.push(chunkAt(x, y))
  g.put(p, Math.floor(x), Math.floor(y))
  g.do(p, {t: 'wsiadz-statek', statek: s.id})
  return s
}

/** Sternik z przeglądarki: ten sam `sail`, wiadomość co takt. Oddaje, czy `each` przerwał. */
function steer(
  {g, p}: Strait,
  s: Statek,
  seconds: number,
  hands: (r: Kadlub) => Partial<Ster>,
  each: () => boolean | void = () => {}
): boolean {
  const r: Kadlub = {x: s.x, y: s.y, angle: s.angle, v: 0, side: 0, turn: 0}
  const type = statekType(s.type)
  const sea = armadaOf(g.game).view
  // Przeglądarka nie dostaje serwerowego zapasu na opóźnienie
  const view = Object.create(sea, {now: {get: () => g.now}}) as typeof sea
  return g.run(seconds, () => {
    const {pace} = seaAt(view, type, r.x, r.y, g.now)
    const w = {wind: windAt(g.now), sail: s.sail, empty: s.fuel === 0, pace, time: g.now, stroke: 1}
    for (let i = 0; i < 6; i++) sail(r, {gas: 0, wheel: 0, ...hands(r)}, type, view, w, 1 / 60)
    g.game.steer(p.id, r.x, r.y, r.angle, r.v)
    return each()
  })
}

/** Pełna naprzód środkiem przejścia */
const straight =
  (y: number) =>
  (r: Kadlub): Ster => ({gas: 1, wheel: Math.max(-1, Math.min(1, (y - r.y) * 1.2 - r.angle * 3))})

const walkTo = (s: Strait, q: Player, x: number, y: number, seconds: number): void => {
  s.g.run(seconds, () => {
    const far = distance(q.x, q.y, x, y)
    if (far < 0.05) return true
    const step = Math.min(far, 0.18)
    s.g.game.walk(q.id, q.x + ((x - q.x) / far) * step, q.y + ((y - q.y) / far) * step, false)
  })
}

const visitor = (s: Strait, x: number, y: number): Player => {
  const q = s.g.join('spacerowicz')
  q.x = x
  q.y = y
  s.g.game.carry(q, x, y)
  return q
}

describe.each(OPENING.map(b => [b.id, b] as const))('%s wstaje przed statkiem', (id, type) => {
  const n = type.max

  it('podnosi się na czas, nikt nie przechodzi przez leżące przęsło, a potem most wraca na miejsce', () => {
    const s = strait(id, n)
    const boat = launch(s, 'prom-morski', s.x - 25, s.y)
    const states: string[] = []
    let stood = 0
    const over = steer(s, boat, 90, straight(s.y), () => {
      const to = s.b.lift?.to ?? 'lezy'
      if (states.at(-1) !== to) states.push(to)
      const under = Math.abs(boat.x - s.x) < statekType(boat.type).length / 2 + 0.4
      if (under) expect(raised(s.b, s.g.now + 400)).toBe(1)
      else if (boat.x > s.x - 9 && boat.v < 0.3) stood += 0.1
      return boat.x > s.x + 14
    })
    expect(over).toBe(true)
    // Statek zawołał most z daleka, więc prawie nie musiał na niego czekać
    expect(stood).toBeLessThan(5)
    steer(s, boat, 12, () => ({gas: 0.3}))
    expect(s.b.lift).toBe(undefined)
    expect(states.slice(0, 3)).toEqual(['lezy', 'dzwoni', 'gora'])
  })

  it('o każdej zmianie wiedzą wszyscy, którzy widzą choć kawałek mostu', () => {
    const s = strait(id, n)
    // Most przecięty granicą kawałków mapy
    s.g.sent.length = 0
    const boat = launch(s, 'prom-morski', s.x - 12, s.y)
    steer(s, boat, 8, straight(s.y))
    const keys = new Set(Array.from({length: n}, (_, i) => chunkAt(s.b.x, s.b.y + i)))
    const told = s.g.sent.filter(m => m.event[0] === 'most')
    expect(keys.size).toBe(2)
    expect(told.length).toBe(2 * keys.size)
    for (const key of keys) {
      const mine = told.filter(m => m.to === `kawalek:${key}`).map(m => (m.event[1] as Placed).lift?.to)
      expect(mine).toEqual(['dzwoni', 'gora'])
    }
  })

  it('mała łódka przepływa pod leżącym i nikogo nie zatrzymuje', () => {
    const s = strait(id, n)
    const boat = launch(s, 'kajak', s.x - 5, s.y)
    const over = steer(s, boat, 30, straight(s.y), () => {
      expect(s.b.lift).toBe(undefined)
      return boat.x > s.x + 3
    })
    expect(over).toBe(true)
  })
})

describe('kto stoi na moście', () => {
  let s: Strait
  beforeEach(() => {
    s = strait()
  })
  const dock = (): Statek => launch(s, 'tramwaj-wodny', s.x - 4, s.y)

  /** Most stoi na samej górze, a statek czeka pod nim, aż go ktoś puści dalej */
  const podnies = (boat: Statek): void => {
    steer(s, boat, 25, straight(s.y), () => raised(s.b, s.g.now) === 1)
    expect(raised(s.b, s.g.now)).toBe(1)
  }
  const opusc = (boat: Statek): void => {
    steer(s, boat, 40, straight(s.y), () => boat.x > s.x + 8)
    steer(
      s,
      boat,
      20,
      () => ({gas: 0}),
      () => !s.b.lift
    )
    expect(s.b.lift).toBe(undefined)
  }

  it('ten zdąży zejść, póki dzwoni dzwonek', () => {
    const q = visitor(s, s.x, s.y)
    const boat = dock()
    steer(s, boat, 5, straight(s.y), () => s.b.lift?.to === 'dzwoni')
    expect(zostalo(s.b, s.g.now)).toBeGreaterThan(3)
    walkTo(s, q, s.x, s.b.y - 0.5, 3)
    expect(s.b.lift?.to).toBe('dzwoni')
    expect(pastGate(s.b, q.x, q.y)).toBeLessThan(0)
    s.g.run(3)
    expect(s.b.lift?.to).toBe('gora')
    expect(q.wisi).toBe(undefined)
  })

  it('a kto nie zszedł, łapie się krawędzi, wisi i nie może chodzić, aż most opadnie', () => {
    const q = visitor(s, s.x + 0.2, s.y + 0.4)
    const boat = dock()
    podnies(boat)
    expect(q.wisi).toEqual({most: s.b.id, m: 6})
    expect(s.g.game.playerInfo(q).wisi).toEqual(q.wisi)
    const {x, y} = q
    for (let i = 0; i < 20; i++) {
      s.g.game.walk(q.id, q.x, q.y + 0.15, true)
      s.g.run(0.1)
    }
    expect([q.x, q.y]).toEqual([x, y])
    expect(q.sekrety).toEqual(['klapa'])
    opusc(boat)
    expect(q.wisi).toBe(undefined)
    expect([q.x, q.y]).toEqual([x, y])
    expect(s.g.game.canStand(q.x, q.y)).toBe(true)
    walkTo(s, q, s.x, s.b.y - 1, 4)
    expect(q.y).toBeCloseTo(s.b.y - 1, 1)
  })

  it('wisi tylu naraz, ilu się zmieści, każdy na swoim miejscu, a reszta robi krok na brzeg', () => {
    const ludzie = Array.from({length: uniesie(s.b) + 3}, (_, i) => {
      const q = s.g.join(`gap${i}`)
      q.x = s.x + ((i % 5) - 2) * 0.1
      q.y = s.y + ((i % 7) - 3) * 0.14
      s.g.game.carry(q, q.x, q.y)
      return q
    })
    podnies(dock())
    const miejsca = ludzie.flatMap(q => (q.wisi ? [q.wisi.m] : []))
    expect(miejsca.length).toBe(uniesie(s.b))
    expect(new Set(miejsca).size).toBe(miejsca.length)
    for (const q of ludzie) expect(pastGate(s.b, q.x, q.y) > 0).toBe(q.wisi !== undefined)
  })

  it('kto wisi i znika z gry, ten wraca na suchy brzeg, a jego miejsce jest wolne', () => {
    const q = visitor(s, s.x, s.y)
    podnies(dock())
    const {m} = q.wisi!
    s.g.game.leave(q.id)
    expect(q.wisi).toBe(undefined)
    const nowy = s.g.join('spacerowicz')
    expect(nowy.id).toBe(q.id)
    expect(nowy.wisi).toBe(undefined)
    expect(s.g.game.canStand(nowy.x, nowy.y)).toBe(true)
    const inny = s.g.join('inny')
    inny.x = s.x
    inny.y = s.y
    s.g.game.carry(inny, inny.x, inny.y)
    s.g.run(1)
    expect(inny.wisi?.m).toBe(m)
  })

  it('przeniesienie gdzie indziej puszcza krawędź, a do pojazdu się z niej nie wsiada', () => {
    const q = visitor(s, s.x, s.y)
    podnies(dock())
    expect(s.g.refusal(q, {t: 'pojazd', gear: 'hulajnoga'})).toContain('trzymasz się mostu')
    s.g.sent.length = 0
    s.g.game.teleport(q, s.x, s.b.y - 4)
    expect(q.wisi).toBe(undefined)
    s.g.run(1)
    expect(s.g.sent.some(e => e.to === `gracz:${q.id}` && e.event[0] === 'ja' && (e.event[1] as {wisi?: null}).wisi === null)).toBe(true)
    expect(q.wisi).toBe(undefined)
    walkTo(s, q, s.x, s.b.y - 2, 3)
    expect(q.y).toBeCloseTo(s.b.y - 2, 1)
  })

  it('zburzenie mostu też puszcza wszystkich', () => {
    const q = visitor(s, s.x, s.y)
    podnies(dock())
    s.g.world.removeBridge(s.b)
    s.g.run(1)
    expect(q.wisi).toBe(undefined)
  })

  it('auto zostawione na przęśle laweta stawia na brzegu', () => {
    const w = s.g.world
    const a: Auto = {
      id: w.newId(),
      type: 'maluch',
      color: '#fff',
      plate: 'X',
      owner: s.p.id,
      x: s.x + 0.14,
      y: s.y,
      angle: Math.PI / 2,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    w.addAuto(a)
    steer(s, dock(), 20, straight(s.y), () => s.b.lift?.to === 'gora')
    expect(s.b.lift?.to).toBe('gora')
    expect(pastGate(s.b, a.x, a.y)).toBeLessThanOrEqual(0)
    expect(w.bridgeInfo(Math.floor(a.x), Math.floor(a.y))).toBe(undefined)
  })

  it('auto nie zatrzyma mostu nawet wtedy, gdy na obu brzegach nie ma wolnego miejsca', () => {
    const w = s.g.world
    const auto = (x: number, y: number): Auto => {
      const a: Auto = {
        id: w.newId(),
        type: 'maluch',
        color: '#fff',
        plate: 'X',
        owner: s.p.id,
        x,
        y,
        angle: Math.PI / 2,
        v: 0,
        fuel: 1,
        driver: null,
        siren: false
      }
      w.addAuto(a)
      return a
    }
    for (let i = 0; i < 8; i++)
      for (const y of [s.b.y - 0.5 - i, s.b.y + 3.5 + i]) for (const dx of [-0.25, 0.25]) auto(s.x + dx, y)
    const a = auto(s.x, s.y)
    let czekal = 0
    steer(s, dock(), 25, straight(s.y), () => {
      if (s.b.lift?.to === 'dzwoni') czekal += 0.1
      return s.b.lift?.to === 'gora'
    })
    expect(s.b.lift?.to).toBe('gora')
    expect(czekal).toBeLessThan(ringMs(3) / 1000 + 1)
    expect(pastGate(s.b, a.x, a.y)).toBeLessThanOrEqual(0)
  })

  it('nikt nie wejdzie i nie wjedzie, póki przęsło jest w górze, a potem droga znów jest wolna', () => {
    const boat = dock()
    const q = visitor(s, s.x, s.b.y - 1.5)
    const w = s.g.world
    const a: Auto = {
      id: w.newId(),
      type: 'maluch',
      color: '#fff',
      plate: 'X',
      owner: q.id,
      x: s.x,
      y: s.b.y + 5.5,
      angle: -Math.PI / 2,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    w.addAuto(a)
    steer(s, boat, 9, straight(s.y), () => s.b.lift?.to === 'gora')
    expect(s.b.lift?.to).toBe('gora')
    walkTo(s, q, s.x, s.y, 2)
    expect(pastGate(s.b, q.x, q.y)).toBeLessThanOrEqual(0)
    expect(s.g.game.canStand(s.x, s.y)).toBe(false)
    // To samo auto, za kierownicą spacerowicza
    getIn(s.g.game, q, a)
    for (let i = 1; i < 30; i++) {
      s.g.run(0.1)
      s.g.game.steer(q.id, s.x, a.y - 0.15, a.angle, 1.5)
    }
    expect(pastGate(s.b, a.x, a.y)).toBeLessThanOrEqual(0)
    steer(s, boat, 25, straight(s.y), () => boat.x > s.x + 6)
    steer(s, boat, 8, () => ({gas: 0}))
    expect(s.b.lift).toBe(undefined)
    for (let i = 1; i < 60; i++) {
      s.g.run(0.1)
      s.g.game.steer(q.id, s.x, a.y - 0.15, a.angle, 1.5)
    }
    expect(a.y).toBeLessThan(s.b.y)
  })
})

describe('kolejka na wodzie i na lądzie', () => {
  it('statek, który tylko stoi przed mostem, nie trzyma go w nieskończoność', () => {
    const s = strait()
    const boat = launch(s, 'tramwaj-wodny', s.x - 4, s.y)
    steer(s, boat, 2, straight(s.y))
    expect(s.b.lift?.to).toBe('dzwoni')
    s.g.run(30)
    expect(s.b.lift).toBe(undefined)
  })

  it('kogo zostawiono pod uniesionym mostem, tego zabiera holownik', () => {
    const s = strait()
    const boat = launch(s, 'tramwaj-wodny', s.x - 4, s.y)
    steer(s, boat, 30, straight(s.y), () => boat.x > s.x - 0.2)
    steer(
      s,
      boat,
      3,
      r => ({gas: Math.abs(r.v) < 0.2 ? 0 : -Math.sign(r.v)}),
      () => Math.abs(boat.v) < 0.1
    )
    s.g.do(s.p, {t: 'wysiadz-statek'})
    s.g.run(8)
    expect(raised(s.b, s.g.now)).toBe(1)
    s.g.run(20)
    expect(Math.abs(boat.x - s.x) + Math.abs(boat.y - s.y)).toBeGreaterThan(2.5)
    expect(s.b.lift).toBe(undefined)
  })

  it('flotylla kręcąca się w kółko w końcu przepuszcza kierowców', () => {
    const s = strait()
    const boat = launch(s, 'tramwaj-wodny', s.x - 5, s.y)
    let free = 0
    // Ktoś podpływa pod most i się cofa, byle tylko nie opadł
    steer(
      s,
      boat,
      150,
      r => ({gas: Math.floor(s.g.now / 4000) % 2 && r.x > s.x - 7 ? -1 : r.x < s.x - 3.4 ? 1 : 0, wheel: 0}),
      () => {
        if (!s.b.lift) free += 0.1
      }
    )
    expect(free).toBeGreaterThan(10)
  })
})

describe('rogatka', () => {
  const b: Placed = {type: 'zwodzony', x: 10, y: 10, dir: 2, n: 2, lift: {to: 'gora', at: 0}}
  const view = (lift: Placed['lift'] | null = b.lift): DriveView => ({
    kind: (x, y) => (y === 10 && (x === 10 || x === 11) ? Terrain.RIVER : Terrain.GRASS),
    road: () => 0b01000100,
    blocked: () => false,
    surface: () => 1,
    bridgeInfo: (x, y) => (y === 10 && (x === 10 || x === 11) ? {...b, ...(lift ? {lift} : {lift: undefined})} : undefined),
    now: 10_000
  })

  it('zatrzymuje na brzegu, a z mostu wypuszcza', () => {
    expect(barred(view(), {x: 9.5, y: 10.5}, {x: 9.9, y: 10.5}, 10_000)).toBe(true)
    expect(barred(view(), {x: 9.9, y: 10.5}, {x: 9.5, y: 10.5}, 10_000)).toBe(false)
    expect(barred(view(), {x: 10.5, y: 10.5}, {x: 10.8, y: 10.5}, 10_000)).toBe(false)
    // Wpław z boku też się na most nie wejdzie
    expect(barred(view(), {x: 10.5, y: 9.9}, {x: 10.5, y: 10.1}, 10_000)).toBe(true)
    // Sąsiednie pole brzegu nie należy do mostu
    expect(barred(view(), {x: 9.5, y: 11.2}, {x: 9.9, y: 11.2}, 10_000)).toBe(false)
  })

  it('daje chwilę temu, kto był o krok', () => {
    const bell = view({to: 'dzwoni', at: 9_800})
    expect(barred(bell, {x: 9.5, y: 10.5}, {x: 9.9, y: 10.5}, 10_000)).toBe(false)
    expect(barred(bell, {x: 9.5, y: 10.5}, {x: 9.9, y: 10.5}, 11_000)).toBe(true)
  })

  it('auto staje zderzakiem przed szlabanem i nie wjeżdża na krawędź', () => {
    const drive = (lift: Placed['lift'] | null): Rig => {
      const r: Rig = {x: 6, y: 10.5, angle: 0, v: 0, side: 0, wheel: 0}
      for (let i = 0; i < 60 * 6; i++) roll(r, {gas: 1, brake: 0, wheel: 0, hand: false}, autoType('maluch'), view(lift), 1 / 60)
      return r
    }
    const stopped = drive({to: 'gora', at: 0})
    expect(stopped.x).toBeLessThan(9.5)
    expect(stopped.x).toBeGreaterThan(8.5)
    expect(drive(null).x).toBeGreaterThan(12)
  })

  it('przęsło liczy się z zegara serwera, a w drodze na dół zaczyna od miejsca, w którym było', () => {
    expect(raised({...b, lift: {to: 'dzwoni', at: 0}}, 99_999)).toBe(0)
    expect(raised({...b, lift: {to: 'gora', at: 1000}}, 1000 + LIFT_MS / 2)).toBeCloseTo(0.5)
    expect(raised({...b, lift: {to: 'dol', at: 1000}}, 1000 + LIFT_MS)).toBe(0)
    expect(raised(b, 99_999)).toBe(1)
  })
})

describe('model zwodzonego', () => {
  const spans = OPENING.flatMap(b => Array.from({length: b.max - b.min + 1}, (_, i) => [b.id, b.min + i] as const))

  it.each(spans)('%s na %i pól: leżące przęsło jest tak nisko, jak mówią reguły, a otwarte zostawia przejście', (id, n) => {
    const {half, low} = leafOf(bridgeType(id), n)
    const {parts, shape} = bridgeModel(id, n, false, 'droga', true)
    expect(parts.filter(p => p.road)).toHaveLength(2)
    // Brzeg w modelu opada do ziemi, a statek płynie środkiem
    for (const p of [...parts, ...bridgeModel(id, n, false, 'goly', true).parts])
      for (let i = 0; i < p.s.position.length; i += 3)
        if (Math.abs(p.s.position[i]!) < 0.1) expect(p.s.position[i + 1]!).toBeGreaterThan(low - 0.015)
    // Przy samej wodzie wystaje jeszcze stopa filaru
    for (let i = 0; i < shape.position.length; i += 3)
      if (Math.abs(shape.position[i + 2]!) < 0.6) expect(Math.abs(shape.position[i]!)).toBeGreaterThan(half - 0.1)
    for (const p of parts) {
      const a = -p.side * 1.4
      for (let i = 0; i < p.s.position.length; i += 3) {
        const [u, v] = [p.s.position[i]! - p.x, p.s.position[i + 1]! - p.y]
        const x = p.at
          ? p.s.position[i]! + p.at[0] * Math.cos(a) - p.at[1] * Math.sin(a) - p.at[0]
          : p.x + u * Math.cos(a) - v * Math.sin(a)
        expect(x * p.side).toBeGreaterThan(half * 0.62)
      }
    }
  })

  it('cały most i most w częściach to te same trójkąty', () => {
    for (const [id, n] of spans) {
      const {shape, parts} = bridgeModel(id, n, false, 'droga', true)
      const pieces = parts.reduce((sum, p) => sum + p.s.vertices, shape.vertices)
      const whole = bridgeModel(id, n, false, 'droga')
      expect(whole.parts).toEqual([])
      // Na obrazku stoją jeszcze dwa ramiona rogatek
      expect(whole.shape.vertices).toBeGreaterThan(pieces)
    }
  })

  it('cięcie jezdni niczego nie gubi i niczego nie dokłada', () => {
    const s = new Shape().box(0, 0, 0, 2, 0.1, 1, '#fff').quad([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1], '#abc')
    const area = (q: Shape): number => {
      let sum = 0
      const p = q.position
      for (let i = 0; i < p.length; i += 9) {
        const [ax, ay, az] = [p[i + 3]! - p[i]!, p[i + 4]! - p[i + 1]!, p[i + 5]! - p[i + 2]!]
        const [bx, by, bz] = [p[i + 6]! - p[i]!, p[i + 7]! - p[i + 1]!, p[i + 8]! - p[i + 2]!]
        sum += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2
      }
      return sum
    }
    const cuts = [-Infinity, -0.4, 0, 0.7, Infinity]
    const pieces = cuts.slice(1).map((to, i) => slice(s, x => x, cuts[i]!, to))
    expect(pieces.reduce((sum, q) => sum + area(q), 0)).toBeCloseTo(area(s), 6)
    for (const q of pieces) expect(q.fx.length).toBe(q.vertices * 4)
    expect(Math.min(...pieces[3]!.position.filter((_, i) => i % 3 === 0))).toBeCloseTo(0.7)
  })
})

describe('załoga pod leżącym przęsłem', () => {
  it('schylona nie wystaje ponad to, co wpisano w reguły', () => {
    const low = Math.max(...OPENING.map(b => leafOf(b, b.min).low + 0.22))
    for (const t of STATEK_LIST.filter(q => folds(q) && airOf(q) < low + 0.02)) {
      world.reset(1)
      ui.me = {id: 7, statek: 5} as typeof ui.me
      world.putStatki([
        {
          id: 5,
          type: t.id,
          name: '',
          color: t.colors[0],
          owner: 7,
          ownerName: '',
          x: 9.5,
          y: 9.5,
          angle: 0,
          v: 0,
          fuel: 1,
          sail: 0,
          helm: 7
        } as StatekInfo
      ])
      const boats = new Statki(new Scene(), {add: () => undefined, burst: () => undefined} as unknown as Puffs)
      boats.mine = 5
      for (const body of Object.keys(BODIES) as BodyId[]) {
        const look = {...DEFAULT_HUMAN, body}
        world.putPlayers([{id: 7, name: '', look, x: 9.5, y: 9.5, statek: 5, riding: null, auto: null} as unknown as PlayerInfo])
        for (let i = 0; i < 3; i++)
          boats.update({dt: 0, now: 0, time: SUMMER, x: 9.5, y: 9.5, grow: 1, riding: null, stage: {high: true}} as unknown as Frame)
        const at = boats.spotOf(5, 7)!
        const actor = new Actor(look, 7)
        actor.yaw = at.yaw
        const seat = at.sits ? ('siedzi' as const) : null
        const d = {x: at.x, y: at.y - (at.sits ? actor.seat : 0), z: at.z, yaw: at.yaw, speed: 0, seat, deck: {...at.crew, duck: 1}}
        for (let i = 0; i < 40; i++) actor.update(1 / 60, d)
        actor.draw({put: () => 0, trace: () => undefined, data: new Float32Array(BONES * 12)} as unknown as Cast, d)
        const {model, pivot} = actor.figure
        const {position, bone} = model.geometry.attributes
        let top = 0
        for (let i = 0; i < position!.count; i++) {
          const k = bone!.getX(i)
          const h = k * 3
          const p = pointOn(k, position!.getX(i) - pivot[h]!, position!.getY(i) - pivot[h + 1]!, position!.getZ(i) - pivot[h + 2]!)
          top = Math.max(top, p[1] + 0.22)
        }
        expect(top, `${t.id} ${body}`).toBeLessThanOrEqual(headOf(t) + 0.015)
      }
    }
  })

  it('most wstaje tylko przed tymi, którzy się pod nim nie mieszczą, a w otwarty się mieszczą', () => {
    const at = (type: string, n: number): Placed => ({type, x: 0, y: 0, dir: 2, n})
    expect(needsLift(statekType('kajak'), at('zwodzony', 1))).toBe(false)
    expect(needsLift(statekType('barka'), at('zwodzony', 1))).toBe(true)
    expect(needsLift(statekType('titanik'), at('taler', 7))).toBe(true)
    // Lotniskowiec nie zmieści się między wieżami, więc nikt nie będzie dla niego stał w korku
    expect(needsLift(statekType('lotniskowiec'), at('taler', 4))).toBe(false)
    expect(needsLift(statekType('titanik'), at('drewniany', 3))).toBe(false)
  })
})
