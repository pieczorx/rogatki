import {InstancedMesh, Scene} from 'three'
import {afterEach, beforeAll, describe, expect, it, vi} from 'vitest'
import {Sternik} from '../src/client/cechy/sternik.ts'
import {Actor} from '../src/client/render/chars/actor.ts'
import {B, BONES} from '../src/client/render/chars/bones.ts'
import type {Cast} from '../src/client/render/chars/cast.ts'
import {pointOn} from '../src/client/render/chars/pose.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import type {Puffs} from '../src/client/render/puffs.ts'
import type {Punkt} from '../src/client/render/chars/zaloga.ts'
import {crewAt} from '../src/client/render/statki/chwyty.ts'
import {statekModel, STATKI_3D, statekParts, statekSeats} from '../src/client/render/statki/index.ts'
import {Statki as Flotylla} from '../src/client/render/statki.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {armadaOf, berthAt, crewOn, docked, mooringNear, pool, railLink} from '../src/server/sim/statki.ts'
import {biomeAt} from '../src/server/sim/rynek.ts'
import {shore} from '../src/server/sim/seasons.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Statek} from '../src/server/types.ts'
import {BRIDGE_LIST, bridgeType, isSolid, standsOf} from '../src/shared/catalog/mosty.ts'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {STATEK_LIST, STATKI, statekType, type StatekType, statkiIn} from '../src/shared/catalog/statki.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {chunkAt, distance, type Point, toChunk} from '../src/shared/geo.ts'
import {REGION_GOODS} from '../src/shared/handel.ts'
import {BODIES, type BodyId, DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import type {Action, PlayerInfo, StatekInfo} from '../src/shared/protocol.ts'
import {sequence} from '../src/shared/random.ts'
import {silaOf} from '../src/shared/skutki.ts'
import {windAt} from '../src/shared/wiatr.ts'
import {
  airOf,
  bestSail,
  catchOf,
  clearance,
  DEAD,
  farFromHull,
  folds,
  gangway,
  haulMs,
  haulPrice,
  hullGap,
  type Kadlub,
  lowestAt,
  offWind,
  polar,
  type Pose,
  reefAt,
  repairOf,
  resaleOf,
  sail,
  sailSpeed,
  seaAt,
  type SeaView,
  SINK_MS,
  type Ster,
  topAt,
  touches
} from '../src/shared/zegluga.ts'
import {garageLimit} from '../src/shared/limity.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import type {Lift} from '../src/shared/zwodzone.ts'
import {TestGame} from './pomoc.ts'

// Reklamy czytają ciasteczka strony, a tutaj strony nie ma
vi.mock('../src/client/reklamy.ts', () => ({reklama: {trwa: false}}))

type Point3 = [number, number, number]

const plain: Omit<StatekType, 'id' | 'name'> = {
  group: 'motor',
  price: 1000,
  level: 1,
  length: 1.2,
  width: 0.5,
  zanurzenie: 0.2,
  speed: 4,
  seats: 4,
  colors: ['#fff', '#f00'],
  joke: ''
}

beforeAll(() => {
  // Statki i porty dorabia inna część gry, a reguły mają działać z każdym
  const ship = (id: string, more: Partial<StatekType>): void => {
    const type = {...plain, id, name: id, ...more}
    ;(STATKI as Map<string, StatekType>).set(id, type)
    ;(STATEK_LIST as StatekType[]).push(type)
    ;(statkiIn('stocznia-mala') as StatekType[]).push(type)
  }
  ship('proba-motor', {fuel: 'benzyna', range: 400, hold: 20})
  ship('proba-zagiel', {group: 'zagiel', speed: 1, sail: 5, length: 2})
  ship('proba-okret', {group: 'wojenny', fuel: 'benzyna', range: 3000, length: 2, width: 0.7})
  ship('proba-prom', {group: 'pasazer', fuel: 'benzyna', range: 3000, seats: 21, length: 2, width: 0.8})
  ship('titanik-proba', {group: 'mem', price: 50_000, length: 2, width: 0.8, fuel: 'benzyna', range: 3000})
  ship('proba-surowce', {materials: {stal: 5}})
  ship('proba-morski', {zanurzenie: 8, length: 4, width: 1})
  const fake = (id: string, more: Partial<BuildingType>): void => {
    const all = BUILDINGS as Map<string, BuildingType>
    if (!all.has(id)) all.set(id, {id, name: id, group: 'uslugi', shelf: 'port', size: 1, price: 100, level: 1, joke: '', ...more})
  }
  for (const id of ['stocznia-mala', 'stocznia', 'stocznia-duza', 'pomost', 'molo', 'przystan']) fake(id, {})
})

const SUMMER = 1.5 * SEASON_MS
const WINTER = 3.6 * SEASON_MS

interface Setup {
  g: TestGame
  p: Player
  /** Pole wody z dużą ilością miejsca dookoła */
  lake: Point
  yard: Building
}

const put = (g: TestGame, type: string, x: number, y: number, owner: number | null): Building => {
  const b: Building = {id: g.world.newId(), type, x, y, town: null, owner, stock: {}, staff: 1}
  g.world.addBuilding(b)
  return b
}

/** Pole brzegu tuż przy szerokiej wodzie, jak najbliżej środka świata */
function coast(g: TestGame, from: Point, kinds: readonly Terrain[], open = 5): {land: Point; water: Point} {
  const wide = (x: number, y: number): boolean => {
    for (let dx = -open; dx <= open; dx++)
      for (let dy = -open; dy <= open; dy++) if (!kinds.includes(g.world.gen.kind(x + dx, y + dy))) return false
    return true
  }
  for (let r = 4; r < 900; r += 3) {
    for (let i = 0; i < r; i++) {
      const a = (i / r) * Math.PI * 2
      const [x, y] = [Math.floor(from.x + Math.cos(a) * r), Math.floor(from.y + Math.sin(a) * r)]
      if (!wide(x, y)) continue
      const land = shore(g.game, x, y)
      if (land && distance(land.x, land.y, x, y) < open + 6) return {land: {x: Math.floor(land.x), y: Math.floor(land.y)}, water: {x, y}}
    }
  }
  throw new Error('Nie ma takiej wody')
}

const ANY = [Terrain.LAKE, Terrain.SEA, Terrain.OCEAN]

function start(type = 'stocznia-mala', kinds: readonly Terrain[] = ANY, store = new Store(':memory:')): Setup {
  const g = new TestGame(store, 1)
  // Świat testów budzi się na przednówku, a wtedy jeziora trzyma jeszcze lód
  g.now += SUMMER
  g.game.step()
  const p = g.join('kapitan')
  p.level = 30
  const {land, water} = coast(g, {x: p.x, y: p.y}, kinds)
  const yard = put(g, type, land.x, land.y, null)
  g.put(p, land.x, land.y)
  p.money = 1_000_000
  return {g, p, lake: water, yard}
}

const buy = ({g, p, yard}: Setup, type: string, name = ''): Statek =>
  g.world.statki.get(g.do(p, {t: 'kup-statek', shop: yard.id, type, color: '#fff', name}).id!)!

const board = (g: TestGame, p: Player, s: Statek): void => {
  g.put(p, Math.floor(s.x), Math.floor(s.y))
  g.do(p, {t: 'wsiadz-statek', statek: s.id})
}

/** Sternik z przeglądarki: ten sam `sail`, wiadomość co takt */
function helm(g: TestGame, p: Player, s: Statek, seconds: number, hands: (r: Kadlub) => Partial<Ster>): Kadlub {
  const r: Kadlub = {x: s.x, y: s.y, angle: s.angle, v: 0, side: 0, turn: 0}
  const type = statekType(s.type)
  const {view} = armadaOf(g.game)
  g.run(seconds, () => {
    const {pace} = seaAt(view, type, r.x, r.y, g.now)
    const w = {wind: windAt(g.now), sail: s.sail, empty: s.fuel === 0, pace, time: g.now, stroke: 1}
    for (let i = 0; i < 6; i++) sail(r, {gas: 0, wheel: 0, ...hands(r)}, type, view, w, 1 / 60)
    g.game.steer(p.id, r.x, r.y, r.angle, r.v)
  })
  return r
}

/** Obraca statek w stronę, w której najdłużej jest woda */
function face(g: TestGame, s: Statek): void {
  const type = statekType(s.type)
  const {view} = armadaOf(g.game)
  let best = 0
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2
    let far = 0
    while (far < 60 && !touches(view, type, {x: s.x + Math.cos(angle) * far, y: s.y + Math.sin(angle) * far, angle}).n) far += 0.5
    if (far <= best) continue
    best = far
    s.angle = angle
  }
}

describe('wiatr i żagle', () => {
  it('pod wiatr żagiel tylko łopocze, a najlepiej idzie się z boku', () => {
    expect(polar(0)).toBe(0)
    expect(polar(DEAD)).toBe(0)
    expect(polar(1.8)).toBe(1)
    expect(polar(Math.PI)).toBeGreaterThan(0.5)
    expect(polar(Math.PI)).toBeLessThan(polar(1.8))
  })

  it('kąt do wiatru liczy się od miejsca, z którego wieje', () => {
    const wind = {angle: 0, force: 1}
    expect(offWind(0, wind)).toBeCloseTo(Math.PI)
    expect(offWind(Math.PI, wind)).toBeCloseTo(0)
    expect(offWind(Math.PI / 2, wind)).toBeCloseTo(Math.PI / 2)
  })

  it('w sztormie pełny żagiel przegrywa ze zrefowanym, a automat to wie', () => {
    expect(catchOf(bestSail(0.95), 0.95)).toBeGreaterThan(catchOf(1, 0.95))
    expect(bestSail(0.2)).toBe(1)
  })

  it('żaglówka z wiatrem z boku wyprzedza wioślarza, a pod wiatr stoi', () => {
    const type = statekType('proba-zagiel')
    const wind = {angle: 0, force: 0.6}
    expect(sailSpeed(type, 1, 1.8, wind)).toBeGreaterThan(type.speed * 3)
    expect(sailSpeed(type, 1, 0.3, wind)).toBe(0)
    expect(topAt(type, 1, 1.8, wind, false, 1)).toBeGreaterThan(topAt(type, 0, 1.8, wind, false, 1))
  })
})

describe('kadłub', () => {
  const flat = (more: Partial<SeaView> = {}): SeaView => ({
    kind: () => Terrain.SEA,
    road: () => 0,
    rail: () => 0,
    tram: () => 0,
    blocked: () => false,
    bridgeInfo: () => undefined,
    biome: () => 'laki',
    pier: () => false,
    floor: () => -1,
    broken: () => false,
    ...more
  })
  const calm = {wind: {angle: 0, force: 0}, sail: 0, empty: false, pace: 1, time: SUMMER, stroke: 1}
  const spin = (type: StatekType, seconds: number): Kadlub => {
    const r: Kadlub = {x: 100, y: 100, angle: 0, v: 0, side: 0, turn: 0}
    for (let i = 0; i < 60 * 5; i++) sail(r, {gas: 1, wheel: 0}, type, flat(), calm, 1 / 60)
    r.angle = 0
    for (let i = 0; i < 60 * seconds; i++) sail(r, {gas: 1, wheel: 1}, type, flat(), calm, 1 / 60)
    return r
  }

  it('duży statek skręca szerzej i dłużej się rozpędza', () => {
    const small = statekType('proba-motor')
    const big: StatekType = {...small, id: 'proba-wielki', length: 9, width: 2}
    expect(spin(small, 1).angle).toBeGreaterThan(spin(big, 1).angle * 2)
    const run = (type: StatekType): number => {
      const r: Kadlub = {x: 100, y: 100, angle: 0, v: 0, side: 0, turn: 0}
      for (let i = 0; i < 60; i++) sail(r, {gas: 1, wheel: 0}, type, flat(), calm, 1 / 60)
      return r.v
    }
    expect(run(small)).toBeGreaterThan(run(big) * 1.8)
  })

  it('w skręcie płynie trochę bokiem', () => {
    expect(Math.abs(spin(statekType('proba-motor'), 1).side)).toBeGreaterThan(0.2)
  })

  it('zatrzymuje się na brzegu, ale nie grzęźnie', () => {
    const type = statekType('proba-motor')
    const view = flat({kind: x => (x >= 105 ? Terrain.BEACH : Terrain.SEA)})
    const r: Kadlub = {x: 100, y: 100, angle: 0, v: 0, side: 0, turn: 0}
    let hit = 0
    for (let i = 0; i < 600; i++) hit = Math.max(hit, sail(r, {gas: 1, wheel: 0}, type, view, calm, 1 / 60).hit)
    expect(hit).toBeGreaterThan(1)
    expect(r.x + type.length / 2).toBeLessThanOrEqual(105)
    for (let i = 0; i < 400; i++) sail(r, {gas: -1, wheel: 0}, type, view, calm, 1 / 60)
    expect(r.x).toBeLessThan(103)
  })

  it('za lodołamaczem przepłynie każdy, a kogo lód już trzyma, tego też uwolni', () => {
    const ice = flat({kind: () => Terrain.LAKE})
    const cold = {...calm, time: WINTER}
    const type = statekType('proba-motor')
    const go = (view: SeaView): number => {
      const r: Kadlub = {x: 100, y: 100, angle: 0, v: 0, side: 0, turn: 0}
      for (let i = 0; i < 60 * 4; i++) sail(r, {gas: 1, wheel: 0}, type, view, cold, 1 / 60)
      return r.x - 100
    }
    expect(go(ice)).toBe(0)
    expect(go({...ice, broken: () => true})).toBeGreaterThan(2)
  })

  it('długi statek odbija od brzegu, choć rufą dotyka pomostu, a dziobem skały', () => {
    const type: StatekType = {...statekType('proba-motor'), id: 'proba-dlugi', length: 6, width: 1}
    const view = flat({
      kind: (x, y) => (y >= 101 ? Terrain.BEACH : x >= 104 ? Terrain.MOUNTAIN : Terrain.SEA),
      pier: (x, y) => x < 97 && y > 98
    })
    const r: Kadlub = {x: 100.4, y: 100.45, angle: 0, v: 0, side: 0, turn: 0}
    expect(touches(view, type, r).n).toBe(0)
    for (let i = 0; i < 60 * 12; i++) sail(r, {gas: 0, wheel: -1}, type, view, calm, 1 / 60)
    expect(r.angle).toBeLessThan(-0.6)
    expect(touches(view, type, r).n).toBe(0)
  })

  it('lód zatrzymuje wszystko poza lodołamaczem, a kto podpłynął do kry, ten się wycofa', () => {
    const type = statekType('proba-motor')
    // Po lewej morze, które nie zamarza, a po prawej jezioro pod lodem
    const view = flat({kind: x => (x >= 105 ? Terrain.LAKE : Terrain.SEA)})
    const go = (t: StatekType, from: number, gas: number, time: number): Kadlub => {
      const r: Kadlub = {x: from, y: 100, angle: 0, v: 0, side: 0, turn: 0}
      for (let i = 0; i < 600; i++) sail(r, {gas, wheel: 0}, t, view, {...calm, time}, 1 / 60)
      return r
    }
    expect(go(type, 100, 1, SUMMER).x).toBeGreaterThan(120)
    const stopped = go(type, 100, 1, WINTER)
    expect(stopped.x + type.length / 2).toBeLessThanOrEqual(105)
    expect(go(type, stopped.x, -1, WINTER).x).toBeLessThan(103)
    expect(go(type, 115, 1, WINTER).x).toBe(115)
    expect(go({...type, id: 'lodolamacz-proba'}, 100, 1, WINTER).x).toBeGreaterThan(120)
  })

  it('sztorm spowalnia tratwę bardziej niż liniowiec, a rzeka prawie nie faluje', () => {
    let storm = SUMMER
    while (silaOf('burza', 'laki', storm) < 0.9 && storm < SUMMER + 4000 * SEASON_MS) storm += 20_000
    const raft = statekType('tratwa')
    const liner: StatekType = {...raft, id: 'proba-liniowiec', length: 14}
    const pace = (t: StatekType, time: number): number => seaAt(flat(), t, 5, 5, time).pace
    expect(pace(raft, storm)).toBeLessThan(0.7)
    expect(pace(liner, storm)).toBeGreaterThan(pace(raft, storm) + 0.15)
    expect(seaAt(flat({kind: () => Terrain.RIVER}), raft, 5, 5, storm).waves).toBeLessThan(seaAt(flat(), raft, 5, 5, storm).waves / 3)
  })

  it('statek morski nie wejdzie do rzeki, a łódka tak', () => {
    const view = flat({kind: () => Terrain.RIVER})
    expect(reefAt(view, statekType('proba-morski'), 5.5, 5.5)).toBe('mielizna')
    expect(reefAt(view, statekType('proba-motor'), 5.5, 5.5)).toBe(null)
  })

  it('pod niskim mostem przejdzie tratwa, pod wysokim jacht, a otwarty zwodzony wpuści każdego', () => {
    const under = (type: string, lift?: Lift): SeaView =>
      flat({
        now: 9000,
        bridgeInfo: (x, y) => (y === 5 ? {type, x: 0, y: 5, dir: 2, n: bridgeType(type).max, ...(lift && {lift})} : undefined)
      })
    const at = (type: string, ship: StatekType, lift?: Lift): string | null =>
      reefAt(under(type, lift), ship, bridgeType(type).max / 2, 5.5)
    const low = BRIDGE_LIST.find(b => !b.rise && b.max >= 5)!.id
    const yacht = {...plain, id: 'j', name: 'j', length: 3}
    const mast = {...plain, id: 'm', name: 'm', length: 5, sail: 3}
    expect(at(low, statekType('tratwa'))).toBe(null)
    expect(at(low, yacht)).toBe('most')
    expect(at('mijo', yacht)).toBe(null)
    expect(at('mijo', mast)).toBe('most')
    for (const most of ['zwodzony', 'taler']) {
      expect(at(most, mast)).toBe('most')
      expect(at(most, mast, {to: 'dzwoni', at: 0})).toBe('most')
      expect(at(most, mast, {to: 'gora', at: 8000})).toBe('most')
      expect(at(most, mast, {to: 'gora', at: 0})).toBe(null)
      expect(at(most, mast, {to: 'dol', at: 8900})).toBe('most')
      expect(at(most, statekType('kajak'))).toBe(null)
    }
    expect(clearance(under('mijo'), 4, 5.5)).toBeGreaterThan(airOf(yacht))
  })

  it('wysokość statku w regułach to wysokość modelu, a mała łódź kładzie maszt', () => {
    for (const type of STATEK_LIST.filter(t => !t.id.includes('proba'))) {
      const {position: p} = statekModel(type.id, type.colors[0]!)
      // Ponad regułę wystaje tylko to, co mała łódź położy razem z masztem
      let [solid, over] = [0, 0]
      for (let i = 1; i < p.length; i += 9) {
        const top = Math.max(p[i]!, p[i + 3]!, p[i + 6]!)
        if (top <= airOf(type) + 0.02) solid = Math.max(solid, top)
        else over++
      }
      if (!folds(type)) expect(over, type.id).toBe(0)
      for (const q of statekParts(type.id, type.colors[0]!))
        if (q.shape && ['radar', 'wieza', 'kolo'].includes(q.kind))
          for (let i = 1; i < q.shape.position.length; i += 3) solid = Math.max(solid, q.y + q.shape.position[i]!)
      expect(solid, type.id).toBeGreaterThan(airOf(type) - 0.06)
      expect(solid, type.id).toBeLessThan(airOf(type) + 0.03)
    }
  })

  it('przed każdym mostem za wysoki statek staje dziobem na zewnątrz i wie, ile brakuje, a niski przepływa', () => {
    for (const b of BRIDGE_LIST) {
      const n = Math.max(b.min, Math.min(b.max, 7))
      // Most łączy dwa brzegi, więc nie da się go opłynąć
      const view = flat({
        kind: (x, y) => (x === 40 && (y < 0 || y >= n) ? Terrain.BEACH : Terrain.SEA),
        bridgeInfo: (x, y) => (x === 40 && y >= 0 && y < n ? {type: b.id, x: 40, y: 0, dir: 4, n} : undefined)
      })
      const y = Math.floor(n / 2) + 0.5
      for (const id of ['kajak', 'motorowka', 'omega', 'kuter', 'slonsiker', 'mazury', 'prom', 'titanik']) {
        const type = {...statekType(id), zanurzenie: 0}
        const r: Kadlub = {x: 38 - type.length / 2, y, angle: 0, v: 0, side: 0, turn: 0}
        const seen: number[] = []
        for (let i = 0; i < 30 * 30 && r.x < 42 + type.length / 2 && seen.length < 60; i++)
          if (sail(r, {gas: 1, wheel: 0}, type, view, calm, 1 / 30).what === 'most')
            seen.push(lowestAt(view, type, r) < airOf(type) ? 1 : 0)
        const room = Math.min(...[-1, 0, 1].map(k => clearance(view, 40.5, y + (k * type.width) / 2)))
        // Niektóre mosty są wyższe przy brzegu niż na środku, więc mała łódź może tam znaleźć przejście
        const best = Math.max(...[y, 0.5, n - 0.5].map(at => clearance(view, 40.5, at)))
        if (room + 0.03 >= airOf(type)) expect(r.x, `${b.id} ${id}`).toBeGreaterThan(41)
        else if (best + 0.03 < airOf(type)) {
          expect(r.x + type.length / 2, `${b.id} ${id}`).toBeLessThan(40.01)
          // Pierwsze zderzenie decyduje o tym, co napisze pulpit
          expect(seen[0]).toBe(1)
        }
      }
    }
  })

  it('pod długim mostem płynie się między podporami, a przez groblę tylko przepustem', () => {
    const N = 40
    const under = (type: string): SeaView =>
      flat({bridgeInfo: (x, y) => (y === 5 && x >= 0 && x < N ? {type, x: 0, y: 5, dir: 2, n: N} : undefined)})
    const at = (type: string, ship: string, x: number): string | null =>
      reefAt(under(type), {...statekType(ship), zanurzenie: 0}, x + 0.5, 5.5)
    for (const id of ['rion', 'czanakkale', 'grobla']) {
      const type = bridgeType(id)
      for (const stand of standsOf(type, N)) expect(at(id, 'kajak', stand), id).toBe(type.blocks!.open ? null : 'most')
      expect(isSolid(type, N, standsOf(type, N)[0]! + 1.5)).toBe(type.blocks!.open ?? false)
    }
    // Im wyższy most, tym większy statek pod nim przejdzie; wieże liniowca nie mieszczą się pod żadnym
    const middle = (N - 1) / 2
    expect(at('pontony', 'kajak', middle)).toBe(null)
    expect(at('pontony', 'kuter', middle)).toBe('most')
    expect(at('fordon', 'mazury', middle)).toBe(null)
    expect(at('siedem', 'prom', middle)).toBe(null)
    expect(at('czanakkale', 'prom-morski', middle)).toBe(null)
    expect(at('czanakkale', 'titanik', middle)).toBe('most')
  })
  it('długi statek wciśnięty dziobem w brzeg zsuwa się z niego samym naprzód', () => {
    const type: StatekType = {...statekType('proba-motor'), id: 'proba-dlugi', length: 6, width: 1}
    const view = flat({kind: (x, y) => (x >= 103 && y < 101 ? Terrain.BEACH : Terrain.SEA)})
    const r: Kadlub = {x: 99.9, y: 100.5, angle: 0, v: 0, side: 0, turn: 0}
    for (let i = 0; i < 60 * 10; i++) sail(r, {gas: 1, wheel: 0}, type, view, calm, 1 / 60)
    expect(r.x).toBeGreaterThan(105)
  })

  it('po skosie ześlizguje się wzdłuż brzegu, zamiast stanąć', () => {
    const type = statekType('proba-motor')
    const view = flat({kind: (x, y) => (x + y >= 210 ? Terrain.BEACH : Terrain.SEA), floor: (px, py) => (px + py > 209 ? 0 : -1)})
    const r: Kadlub = {x: 100, y: 100, angle: 0, v: 0, side: 0, turn: 0}
    for (let i = 0; i < 60 * 8; i++) sail(r, {gas: 1, wheel: 0}, type, view, calm, 1 / 60)
    expect(r.x - r.y).toBeGreaterThan(8)
    expect(touches(view, type, r).n).toBe(0)
  })

  it('przy brzegu liczy się to, co widać: mokry piasek zatrzymuje, choć pole jest jeszcze wodą', () => {
    const view = flat({kind: x => (x >= 105 ? Terrain.BEACH : Terrain.SEA), floor: px => (px > 104.4 ? 0 : -1)})
    expect(reefAt(view, statekType('tratwa'), 104.2, 5.5)).toBe(null)
    expect(reefAt(view, statekType('tratwa'), 104.7, 5.5)).toBe('brzeg')
  })

  it('pomost zatrzymuje każdego', () => {
    expect(reefAt(flat({pier: () => true}), statekType('tratwa'), 1, 1)).toBe('pomost')
  })
})

describe('długi rejs na ekranie', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    ui.me = null
    ui.phase = 'start'
  })

  it('po trzystu polach statek, sternik i pasażer dalej są w świecie', () => {
    const g = new TestGame(new Store(':memory:'), 1)
    const [p, q] = [g.join('kapitan'), g.join('pasazer')]
    const boat: Statek = {
      id: 77,
      type: 'motorowka',
      name: 'Rejs',
      color: '#fff',
      owner: p.id,
      x: 0.5,
      y: 0.5,
      angle: 0,
      v: 0,
      fuel: 1,
      sail: 0,
      helm: p.id
    }
    g.put(p, 0, 0)
    g.put(q, 0, 0)
    p.statek = q.statek = boat.id
    world.reset(1)
    vi.spyOn(world, 'kind').mockReturnValue(Terrain.SEA)
    ui.me = g.game.meOf(p)
    ui.phase = 'gra'
    world.putPlayers([g.game.playerInfo(p), g.game.playerInfo(q)])
    world.putStatki([g.game.statekInfo(boat)])
    const self = {x: 0.5, y: 0.5, z: 0, moving: false, run: false}
    const boats = new Flotylla(new Scene(), {} as Puffs)
    const helmsman = new Sternik(boats, self)
    for (let i = 0; i < 2400 && self.x < 300; i++) {
      helmsman.move(0.05, {x: 0, y: -1, run: false}, 0)
      boats.tick(0.05)
      world.center = chunkAt(self.x, self.y)
      world.forgetFar()
    }
    expect(self.x).toBeGreaterThan(300)
    expect(world.statki.get(boat.id)!.tx).toBeCloseTo(self.x)
    expect(world.players.has(p.id)).toBe(true)
    expect(world.players.has(q.id)).toBe(true)
  })
})

/** Tyle z klatki, ile czytają statki */
const frame = (x: number, y: number, high = true): Frame =>
  ({dt: 0, now: 0, time: SUMMER, x, y, grow: 1, riding: null, stage: {high}}) as unknown as Frame

describe('port pełen statków', () => {
  it('najpierw są same sylwetki, potem pełne modele po jednym, a na słabym sprzęcie najwyżej osiem', () => {
    world.reset(1)
    ui.me = null
    const big = STATEK_LIST.filter(t => !t.id.includes('proba') && t.length > 3).slice(0, 24)
    const info = (type: StatekType, i: number): StatekInfo => ({
      id: 100 + i,
      type: type.id,
      name: '',
      color: type.colors[0]!,
      owner: 1,
      ownerName: '',
      x: 50 + (i % 6) * 3,
      y: 64 + i * 0.4,
      angle: 0,
      fuel: 1,
      sail: 0,
      helm: null
    })
    world.putStatki(big.map(info))
    const sizes = new Set(big.map(t => statekModel(t.id, t.colors[0]!).vertices))
    const scene = new Scene()
    const boats = new Flotylla(scene, {add: () => undefined} as unknown as Puffs)
    const drawn = (): string[] => scene.children.flatMap(o => (o instanceof InstancedMesh && o.visible && o.count > 0 ? [o.uuid] : []))
    const full = (): number =>
      scene.children.filter(
        o => o instanceof InstancedMesh && drawn().includes(o.uuid) && sizes.has(o.geometry.getAttribute('position').count)
      ).length
    let now = 1000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    boats.update(frame(50, 50, false))
    expect(full()).toBe(0)
    for (let i = 0; i < 80; i++) {
      now += 100
      const before = full()
      boats.update(frame(50, 50, false))
      expect(full() - before).toBeLessThanOrEqual(1)
    }
    expect(full()).toBe(8)
    // Krok w tę i z powrotem nikomu nie zabiera modelu
    const calm = drawn()
    for (let i = 0; i < 20; i++) {
      boats.update(frame(50 + (i % 2), 50, false))
      expect(drawn()).toEqual(calm)
    }
    vi.restoreAllMocks()
  })
})

describe('ręce na pokładzie', () => {
  /** Dłonie postaci po narysowaniu i miejsca, których miały się trzymać */
  function grip(type: string, body: BodyId, phase: number, pull: number): {far: number[]; how: string} {
    world.reset(1)
    ui.me = {id: 7, statek: 5} as typeof ui.me
    const info = {
      id: 5,
      type,
      name: '',
      color: statekType(type).colors[0]!,
      owner: 7,
      ownerName: '',
      x: 50.5,
      y: 50.5,
      angle: 0.7,
      v: 0,
      fuel: 1,
      sail: 0,
      helm: 7
    }
    world.putStatki([info as StatekInfo])
    const look = {...DEFAULT_HUMAN, body}
    world.putPlayers([{id: 7, name: '', look, x: 50.5, y: 50.5, statek: 5, riding: null, auto: null} as unknown as PlayerInfo])
    const boats = new Flotylla(new Scene(), {add: () => undefined, burst: () => undefined} as unknown as Puffs)
    boats.mine = 5
    Object.assign(boats.oar, {phase, pull})
    for (let i = 0; i < 3; i++) boats.update(frame(50.5, 50.5))
    const at = boats.spotOf(5, 7)!
    const actor = new Actor(look, 7)
    actor.yaw = at.yaw
    const d = {
      x: at.x,
      y: at.y - (at.sits ? actor.seat : 0),
      z: at.z,
      yaw: at.yaw,
      speed: 0,
      seat: at.sits ? ('siedzi' as const) : null,
      deck: at.crew
    }
    for (let i = 0; i < 30; i++) actor.update(1 / 60, d)
    actor.draw({put: () => 0, trace: () => undefined, data: new Float32Array(BONES * 12)} as unknown as Cast, d)
    const {grip: held, pivot} = actor.figure
    const palm = (bone: number, side: number): Point3 => {
      const h = bone * 3
      return pointOn(bone, held[0] * side - pivot[h]!, held[1] - pivot[h + 1]!, held[2] - pivot[h + 2]!)
    }
    const {left, right, how} = at.crew
    const pairs = [
      [palm(B.HAND_L, 1), left],
      [palm(B.HAND_R, -1), right]
    ] as const
    return {how, far: pairs.flatMap(([p, q]) => (q ? [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])] : []))}
  }

  const BODY_IDS = Object.keys(BODIES) as BodyId[]
  const ROWED = ['tratwa', 'kloda', 'balia', 'flaming', 'dlubanka', 'kajak', 'lodka', 'gondola']

  it('każdy sternik łodzi z wiosłami naprawdę wiosłuje', () => {
    const real = STATEK_LIST.filter(t => STATKI_3D[t.id])
    expect(real.filter(t => crewAt(t.id, t.colors[0]!, 0, 0, 1).how === 'wiosluje').map(t => t.id)).toEqual(expect.arrayContaining(ROWED))
    for (const id of ROWED)
      for (const n of [0, 0.3, 0.7]) {
        // Skrzyżowane ręce: lewa dłoń zawsze jest po lewej stronie patrzącego
        const {left, right} = crewAt(id, statekType(id).colors[0]!, 0, n, 1)
        const {angle} = statekSeats(id)[0]!
        const aside = (at: Punkt): number => at[0] * Math.sin(angle) - at[2] * Math.cos(angle)
        expect(aside(left!), id).toBeGreaterThan(aside(right!))
      }
  })

  it.each(ROWED)('%s: każda sylwetka trzyma obie dłonie na wiosłach przez cały ruch', type => {
    for (const body of BODY_IDS)
      for (let k = 0; k < 20; k++)
        for (const pull of [0, 1]) {
          const {far, how} = grip(type, body, k / 20, pull)
          expect(how).toBe('wiosluje')
          expect(far).toHaveLength(2)
          expect(Math.max(...far), `${body} faza ${k / 20} siła ${pull}`).toBeLessThan(0.008)
        }
  })

  it('kto ma przed sobą koło sterowe, ten je trzyma', () => {
    for (const {id} of STATEK_LIST.filter(t => !t.id.includes('proba')))
      for (const body of BODY_IDS) {
        const {far, how} = grip(id, body, 0, 0)
        if (how === 'steruje') expect(Math.max(...far), `${id} ${body}`).toBeLessThan(0.012)
      }
  })
})

describe('stocznia', () => {
  it('woduje kupiony statek na wolnej wodzie i zabiera pieniądze', () => {
    const s = start()
    const boat = buy(s, 'proba-motor', '  Perła   Balii ')
    expect(boat.name).toBe('Perła Balii')
    expect(s.p.money).toBe(1_000_000 - 1000)
    expect(touches(armadaOf(s.g.game).view, statekType(boat.type), boat).n).toBe(0)
    const two = buy(s, 'proba-motor')
    expect(farFromHull(statekType(two.type), two, boat.x, boat.y)).toBeGreaterThan(0.2)
  })

  it('w cudzej stoczni właściciel ma swoją prowizję', () => {
    const s = start()
    const boss = s.g.join('stoczniowiec')
    s.yard.owner = boss.id
    s.yard.margin = 0.2
    const before = boss.money
    buy(s, 'proba-motor')
    expect(s.p.money).toBe(1_000_000 - 1200)
    expect(boss.money).toBe(before + 200)
  })

  it('nie sprzeda bez poziomu, materiałów i odpowiedniej wody', () => {
    const s = start('stocznia-mala', [Terrain.LAKE])
    const ask = (type: string): Action => ({t: 'kup-statek', shop: s.yard.id, type, color: '#fff', name: ''})
    expect(s.g.refusal(s.p, ask('proba-surowce'))).toMatch(/^Brakuje: Stal 5\./)
    s.p.depot.stal = 7
    s.g.do(s.p, ask('proba-surowce'))
    expect(s.p.depot.stal).toBe(2)
    // Czego nie ma pod ręką, to stocznia bierze z magazynu gracza, a w cudzym niczego nie szuka
    const hala = put(s.g, 'hala-magazyn', s.yard.x + 60, s.yard.y, null)
    hala.stock.stal = 9
    expect(s.g.refusal(s.p, ask('proba-surowce'))).toMatch(/^Brakuje: Stal 3\./)
    s.g.world.removeBuilding(hala)
    const moja = put(s.g, 'hala-magazyn', s.yard.x + 60, s.yard.y, s.p.id)
    moja.stock.stal = 9
    // To, co hurtownia przywiozła dla zakładów, na statek nie pójdzie
    moja.naZaklady = {stal: 7}
    expect(s.g.refusal(s.p, ask('proba-surowce'))).toMatch(/^Brakuje: Stal 1\./)
    moja.naZaklady = {stal: 6}
    s.g.do(s.p, ask('proba-surowce'))
    expect([s.p.depot.stal, moja.stock.stal, moja.naZaklady]).toEqual([undefined, 6, {stal: 6}])
    s.yard.type = 'stocznia'
    ;(statkiIn('stocznia') as StatekType[]).push(statekType('proba-morski'))
    if (!berthAt(s.g.game, s.yard, statekType('proba-morski'))) expect(s.g.refusal(s.p, ask('proba-morski'))).toMatch(/zwodować/)
    s.yard.type = 'stocznia-mala'
    s.g.put(s.p, s.yard.x + 30, s.yard.y)
    expect(s.g.refusal(s.p, ask('proba-motor'))).toMatch(/Podejdź/)
  })

  it('pilnuje limitu, a sprzedaż oddaje połowę', () => {
    const s = start()
    const all = Array.from({length: garageLimit(s.p.level)}, () => buy(s, 'tratwa'))
    expect(s.g.refusal(s.p, {t: 'kup-statek', shop: s.yard.id, type: 'tratwa', color: '', name: ''})).toMatch(/Masz już \d+ statk/)
    const before = s.p.money
    s.g.do(s.p, {t: 'sprzedaj-statek', statek: all[0]!.id})
    expect(s.p.money).toBe(before + resaleOf(statekType('tratwa')))
    expect(s.g.world.statki.has(all[0]!.id)).toBe(false)
  })

  it('cudzego nie sprzeda, nie nazwie i nie przewiezie', () => {
    const s = start()
    const boat = buy(s, 'tratwa')
    const thief = s.g.join('pirat')
    for (const a of [
      {t: 'sprzedaj-statek', statek: boat.id},
      {t: 'nazwij-statek', statek: boat.id, name: 'Moja'},
      {t: 'przewiez-statek', statek: boat.id, to: s.yard.id}
    ] as const)
      expect(s.g.refusal(thief, a)).toMatch(/nie twój/)
  })
})

describe('wodowanie', () => {
  it('nowy statek stoi dziobem na wodę, więc wystarczy dać naprzód', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    board(s.g, s.p, boat)
    const {x, y} = boat
    helm(s.g, s.p, boat, 2, () => ({gas: 1}))
    expect(distance(x, y, boat.x, boat.y)).toBeGreaterThan(2)
  })
})

describe('pokład', () => {
  it('właściciel staje za sterem, znajomy obok, a obcy zostaje na brzegu', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    board(s.g, s.p, boat)
    expect(boat.helm).toBe(s.p.id)
    const friend = s.g.join('kumpel')
    s.g.put(friend, Math.floor(boat.x), Math.floor(boat.y))
    expect(s.g.refusal(friend, {t: 'wsiadz-statek', statek: boat.id})).toMatch(/armatora/)
    s.p.friends.push(friend.id)
    s.g.do(friend, {t: 'wsiadz-statek', statek: boat.id})
    expect(boat.helm).toBe(s.p.id)
    expect(crewOn(s.g.game, boat)).toHaveLength(2)
    expect(s.g.refusal(friend, {t: 'zagiel', up: 1})).toMatch(/sterem/)
    s.g.do(s.p, {t: 'wysiadz-statek'})
    expect(boat.helm).toBe(null)
    expect(friend.statek).toBe(boat.id)
    expect(s.p.statek).toBe(null)
    expect(s.g.game.canStand(s.p.x, s.p.y) || s.g.game.canSwim(s.p.x, s.p.y)).toBe(true)
  })

  it('wyjście z gry zostawia statek na kotwicy', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    board(s.g, s.p, boat)
    s.g.game.leave(s.p.id)
    expect(boat.helm).toBe(null)
    expect(s.p.statek).toBe(null)
  })

  it('płynie tyle, ile pozwala silnik, i zabiera załogę', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    face(s.g, boat)
    const {x, y} = boat
    board(s.g, s.p, boat)
    helm(s.g, s.p, boat, 3, () => ({gas: 1}))
    const far = distance(x, y, boat.x, boat.y)
    expect(far).toBeGreaterThan(3)
    expect(far).toBeLessThan(3 * 4 * 1.2)
    expect(boat.fuel).toBeLessThan(1)
    expect(s.p.x).toBe(boat.x)
  })

  it('serwer nie wierzy w skok, w ląd ani w przelot nad cyplem', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    board(s.g, s.p, boat)
    s.g.run(1)
    const {x, y} = boat
    s.g.game.steer(s.p.id, x + 20, y, 0, 4)
    expect([boat.x, boat.y]).toEqual([x, y])
    s.g.run(1)
    s.g.game.steer(s.p.id, s.yard.x + 0.5, s.yard.y + 0.5, 0, 4)
    expect([boat.x, boat.y]).toEqual([x, y])
    s.g.game.steer(s.p.id, Number.NaN, y, 0, 4)
    expect([boat.x, boat.y]).toEqual([x, y])
  })

  it('nikt nie dopłynie na ląd, choćby słał byle co', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    board(s.g, s.p, boat)
    const random = sequence(5)
    s.g.run(40, () => {
      s.g.game.steer(s.p.id, boat.x + (random() - 0.5), boat.y + (random() - 0.5), random() * 7, 4)
      expect(touches(armadaOf(s.g.game).view, statekType(boat.type), boat).n).toBe(0)
    })
  })

  it('bez paliwa zostaje pagaj, a kanister dolewa', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    boat.fuel = 0
    face(s.g, boat)
    const {x, y} = boat
    board(s.g, s.p, boat)
    helm(s.g, s.p, boat, 4, () => ({gas: 1}))
    expect(distance(x, y, boat.x, boat.y)).toBeGreaterThan(0.6)
    expect(distance(x, y, boat.x, boat.y)).toBeLessThan(3)
    s.p.items.kanister = 1
    s.g.do(s.p, {t: 'uzyj', item: 'kanister'})
    expect(boat.fuel).toBeGreaterThan(0.05)
    expect(s.p.items.kanister).toBeUndefined()
  })

  it('w porcie da się zatankować do pełna', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    boat.fuel = 0.2
    board(s.g, s.p, boat)
    const quay = put(s.g, 'pomost', Math.floor(boat.x) + 2, Math.floor(boat.y) + 1, null)
    expect(docked(quay, boat)).toBe(true)
    const before = s.p.money
    s.g.do(s.p, {t: 'tankuj', stand: quay.id})
    s.g.run(20)
    expect(boat.fuel).toBe(1)
    expect(s.p.money).toBeLessThan(before)
  })
})

describe('rozłączenie na morzu', () => {
  it('sternik wraca na pokład, a pasażera szalupa odwozi na brzeg', () => {
    const s = start()
    const boat = buy(s, 'proba-prom')
    const friend = s.g.join('kumpel')
    s.p.friends.push(friend.id)
    board(s.g, s.p, boat)
    board(s.g, friend, boat)
    // Środek wody, daleko od brzegu na długość trapu
    s.g.world.moveStatek(boat, s.lake.x + 0.5, s.lake.y + 0.5)
    for (const q of [s.p, friend]) s.g.game.carry(q, boat.x, boat.y)
    s.g.sent.length = 0
    s.g.game.leave(s.p.id)
    expect(boat.helm).toBe(null)
    expect(friend.statek).toBe(boat.id)
    // Kto wyszedł, ten znika u wszystkich, także w kawałku mapy, z którego przeniosło go zejście
    for (const to of new Set(s.g.sent.map(e => e.to)))
      expect(
        s.g.sent.findLast(
          ({to: at, event: [name, about]}) =>
            at === to && ((name === 'gracze' && about.some(q => q.id === s.p.id)) || (name === 'bez-gracza' && about === s.p.id))
        )?.event[0] ?? 'bez-gracza'
      ).toBe('bez-gracza')
    s.g.run(5)
    expect(friend.statek).toBe(boat.id)
    expect(distance(friend.x, friend.y, boat.x, boat.y)).toBeLessThan(1)
    Object.assign(s.p, s.g.game.spawnSpot())
    const ashore = chunkAt(s.p.x, s.p.y)
    expect(ashore).not.toBe(chunkAt(boat.x, boat.y))
    s.g.sent.length = 0
    const again = s.g.join('kapitan')
    expect(again.statek).toBe(boat.id)
    // Paczki z kawałków mapy przychodzą w dowolnej kolejności, więc w każdej ostatnie słowo musi brzmieć „na pokładzie”
    for (const key of [ashore, chunkAt(boat.x, boat.y)]) {
      const last = s.g.sent.findLast(({to, event}) => to === `kawalek:${key}` && event[0] === 'gracze')!.event[1] as PlayerInfo[]
      expect(last[0]).toMatchObject({id: s.p.id, statek: boat.id})
    }
    expect(boat.helm).toBe(s.p.id)
    expect(crewOn(s.g.game, boat)).toHaveLength(2)
    s.g.game.leave(s.p.id)
    s.g.do(friend, {t: 'wysiadz-statek'})
    expect(s.g.game.canStand(friend.x, friend.y)).toBe(true)
    expect(crewOn(s.g.game, boat)).toHaveLength(0)
  })

  it('trap sięga lądu przy brzegu, a na środku wody nie sięga niczego', () => {
    const s = start()
    const boat = buy(s, 'proba-prom')
    const dry = (at: Pose): boolean => [...gangway(statekType(boat.type), at)].some(q => s.g.game.canStand(q.x, q.y))
    board(s.g, s.p, boat)
    // Klient liczy to samo, więc słowo na przycisku zgadza się z tym, gdzie serwer postawi gracza
    const near = dry(boat)
    s.g.do(s.p, {t: 'wysiadz-statek'})
    expect(s.g.game.canStand(s.p.x, s.p.y)).toBe(near)
    expect(dry({x: s.lake.x + 0.5, y: s.lake.y + 0.5, angle: 0})).toBe(false)
  })

  it('w biegu wyskakuje pasażer, ale nie sternik', () => {
    const s = start()
    const boat = buy(s, 'proba-prom')
    const friend = s.g.join('kumpel')
    s.p.friends.push(friend.id)
    board(s.g, s.p, boat)
    board(s.g, friend, boat)
    boat.v = 3
    expect(s.g.refusal(s.p, {t: 'wysiadz-statek'})).toBe('Najpierw zwolnij')
    s.g.do(friend, {t: 'wysiadz-statek'})
    expect(friend.statek).toBe(null)
    expect(boat.helm).toBe(s.p.id)
    expect(farFromHull(statekType(boat.type), boat, friend.x, friend.y)).toBeLessThan(3)
  })

  it('po restarcie serwera załoga wraca na swój pokład, a obcy już nie', () => {
    const store = new Store(':memory:')
    const s = start('stocznia-mala', ANY, store)
    const boat = buy(s, 'proba-prom')
    const friend = s.g.join('kumpel')
    s.p.friends.push(friend.id)
    friend.friends.push(s.p.id)
    board(s.g, s.p, boat)
    board(s.g, friend, boat)
    for (const q of [s.p, friend]) s.g.world.touch('gracz', q)
    s.g.world.save()
    const g = new TestGame(store, 1)
    g.now = s.g.now + 60_000
    g.game.step()
    const saved = g.world.statki.get(boat.id)!
    expect(saved.helm).toBe(null)
    const [p, q] = [g.join('kapitan'), g.join('kumpel')]
    expect([p.statek, q.statek]).toEqual([boat.id, boat.id])
    expect(saved.helm).toBe(p.id)
    g.game.leave(q.id)
    p.friends = []
    expect(g.join('kumpel').statek).toBe(null)
  })
})

describe('ciasnota', () => {
  /** Dwa statki na szerokiej wodzie: mój po lewej, obcy na kotwicy przed dziobem */
  function pair(mine: string, other: string, gap = 0.6): Setup & {boat: Statek; o: Statek; boss: Player} {
    const s = start('stocznia-mala', [Terrain.SEA, Terrain.OCEAN])
    const boat = buy(s, mine)
    const o = buy(s, other)
    const boss = s.g.join('armator')
    armadaOf(s.g.game).owned.get(s.p.id)!.delete(o)
    o.owner = boss.id
    armadaOf(s.g.game).owned.set(boss.id, new Set([o]))
    const [a, b] = [statekType(mine), statekType(other)]
    s.g.world.moveStatek(boat, s.lake.x - 1.5, s.lake.y + 0.5)
    s.g.world.moveStatek(o, boat.x + a.length / 2 + b.width / 2 + gap, boat.y)
    boat.angle = 0
    o.angle = Math.PI / 2
    board(s.g, s.p, boat)
    return {...s, boat, o, boss}
  }
  /** Przeglądarka sternika: nie wchodzi w cudzy kadłub, a dopóki napiera, mówi o tym serwerowi */
  const lean = (s: {g: TestGame; p: Player; boat: Statek; o: Statek}, seconds: number): number => {
    const [mine, other] = [statekType(s.boat.type), statekType(s.o.type)]
    let deepest = Infinity
    s.g.run(seconds, () => {
      const near = hullGap(mine, s.boat, other, s.o)
      const step = Math.min(0.12, Math.max(0, near.gap))
      s.g.game.steer(s.p.id, s.boat.x + step, s.boat.y, 0, 1)
      deepest = Math.min(deepest, hullGap(mine, s.boat, other, s.o).gap)
    })
    return deepest
  }

  it('statek na kotwicy ustępuje powoli, a kadłub nie wchodzi w kadłub', () => {
    const s = pair('proba-okret', 'proba-prom')
    const {x} = s.o
    expect(lean(s, 3)).toBeGreaterThan(-0.02)
    expect(s.o.x - x).toBeGreaterThan(0.5)
    expect(s.o.x - x).toBeLessThan(4)
    expect(touches(armadaOf(s.g.game).view, statekType(s.o.type), s.o).n).toBe(0)
  })

  it('kajak przesunie nawet kolosa, tylko wolniej', () => {
    const [light, heavy] = [pair('proba-motor', 'proba-morski'), pair('proba-morski', 'proba-motor')]
    const from = [light.o.x, heavy.o.x]
    lean(light, 3)
    lean(heavy, 3)
    expect(light.o.x - from[0]!).toBeGreaterThan(0.2)
    expect(heavy.o.x - from[1]!).toBeGreaterThan(light.o.x - from[0]!)
  })

  it('gdy nie ma dokąd ustąpić, holownik stawia go z boku, blisko starego miejsca, i mówi o tym właścicielowi', () => {
    const s = pair('proba-okret', 'proba-prom')
    const from = {x: s.o.x, y: s.o.y}
    // Ktoś zagrodził pomostami wszystko za nim
    for (let i = -6; i <= 6; i++) put(s.g, 'pomost', Math.floor(s.o.x) + 1, Math.floor(s.o.y) + i, null)
    s.g.run(0.1)
    lean(s, 9)
    expect(Math.abs(s.o.y - s.boat.y) > 0.9 || s.o.x < s.boat.x).toBe(true)
    expect(distance(from.x, from.y, s.o.x, s.o.y)).toBeLessThan(30)
    expect(touches(armadaOf(s.g.game).view, statekType(s.o.type), s.o).n).toBe(0)
    expect(JSON.stringify(s.g.sent.filter(e => e.to === `gracz:${s.boss.id}`))).toMatch(/Holownik/)
  })

  it('statku ze sternikiem nikt nie przesunie, chyba że sternik zasnął', () => {
    const s = pair('proba-okret', 'proba-prom')
    s.g.put(s.boss, Math.floor(s.o.x), Math.floor(s.o.y))
    s.g.do(s.boss, {t: 'wsiadz-statek', statek: s.o.id})
    const {x} = s.o
    lean(s, 2)
    expect(s.o.x).toBe(x)
    lean(s, 8)
    expect(s.o.x).toBeGreaterThan(x + 0.3)
    expect(s.boss.x).toBe(s.o.x)
  })

  it('zastawiona stocznia i tak woduje, a cudze statki stoją dalej od nowego', () => {
    const s = start()
    const type = statekType('proba-prom')
    const boss = s.g.join('armator')
    let n = 0
    for (let spot = berthAt(s.g.game, s.yard, type); n < 60; n++, spot = mooringNear(s.g.game, s.yard, type, 13)) {
      if (!spot) break
      s.g.world.addStatek({
        id: s.g.world.newId(),
        type: type.id,
        name: 'Zawalidroga',
        color: '#fff',
        owner: boss.id,
        ...spot,
        v: 0,
        fuel: 1,
        sail: 0,
        helm: null
      })
    }
    const boat = buy(s, 'proba-prom')
    for (const o of s.g.world.statki.values()) if (o !== boat) expect(hullGap(type, boat, type, o).gap).toBeGreaterThan(0)
    board(s.g, s.p, boat)
  })
})

describe('przewóz', () => {
  function two(s: Setup): Building {
    const {view} = armadaOf(s.g.game)
    const far = coast(s.g, {x: s.yard.x + 260, y: s.yard.y}, ANY)
    const b = put(s.g, 'pomost', far.land.x, far.land.y, s.p.id)
    s.g.world.chunk(toChunk(b.x), toChunk(b.y))
    s.g.game.sessions.get(s.p.id)!.explored.add(chunkAt(b.x, b.y))
    expect(view.kind(far.water.x, far.water.y)).toBeLessThan(Terrain.BEACH)
    return b
  }

  it('laweta dowozi statek pod własny pomost, a potem o tym mówi', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    const to = two(s)
    const type = statekType(boat.type)
    const far = distance(boat.x, boat.y, to.x, to.y)
    const before = s.p.money
    s.g.do(s.p, {t: 'przewiez-statek', statek: boat.id, to: to.id})
    expect(s.p.money).toBe(before - haulPrice(type, far))
    expect(s.g.refusal(s.p, {t: 'wsiadz-statek', statek: boat.id})).toMatch(/nie pływa/)
    expect(s.g.refusal(s.p, {t: 'sprzedaj-statek', statek: boat.id})).toMatch(/lawecie/)
    s.g.run(haulMs(type, far) / 1000 + 2)
    expect(boat.hauled).toBeUndefined()
    expect(docked(to, boat) || distance(boat.x, boat.y, to.x, to.y) < 16).toBe(true)
    expect(JSON.stringify(s.g.events('dymek'))).toMatch(/już na wodzie/)
  })

  it('proponuje tylko porty, w których statek nie siądzie na dnie', () => {
    const s = start('stocznia-mala', [Terrain.LAKE])
    const boat = buy(s, 'proba-motor')
    s.g.game.sessions.get(s.p.id)!.explored.add(chunkAt(s.yard.x, s.yard.y))
    const fits = (): number[] => s.g.do(s.p, {t: 'statki'}).stops!.find(q => q.id === s.yard.id)!.fits
    expect(fits()).toEqual([boat.id])
    boat.type = 'proba-morski'
    expect(fits()).toEqual([])
  })

  /** Własny tor od statku pod sam port i stacja na każdym końcu */
  function rails(s: Setup, from: Point, to: Point): void {
    const w = s.g.world
    const [a, b] = [from, to].map(q => ({x: Math.floor(q.x), y: Math.floor(q.y)})) as [Point, Point]
    const tiles = [a]
    for (let q = a; q.x !== b.x || q.y !== b.y; tiles.push(q)) {
      const [dx, dy] = q.x === b.x ? [0, Math.sign(b.y - q.y)] : [Math.sign(b.x - q.x), 0]
      w.link('rail', q.x, q.y, dx ? (dx > 0 ? 2 : 6) : dy > 0 ? 4 : 0)
      q = {x: q.x + dx, y: q.y + dy}
    }
    s.g.game.network.joined('rail', tiles)
    for (const {x, y} of [a, b])
      w.addStation({
        id: w.newId(),
        name: '',
        layer: 'rail',
        x,
        y,
        axis: 2,
        side: 0,
        level: 1,
        owner: s.p.id,
        town: null,
        waiting: {},
        cargo: {}
      })
  }

  it.each([false, true])('restart w połowie drogi niczego nie gubi ani nie dubluje (koleją: %s)', rail => {
    const store = new Store(':memory:')
    const s = start('stocznia-mala', ANY, store)
    const boat = buy(s, 'proba-motor')
    boat.cargo = {goods: 'drewno', n: 7}
    const to = two(s)
    if (rail) rails(s, boat, to)
    const type = statekType(boat.type)
    const far = distance(boat.x, boat.y, to.x, to.y)
    const left = s.p.money - haulPrice(type, far, rail)
    const ask = {t: 'przewiez-statek', statek: boat.id, to: to.id} as const
    s.g.do(s.p, ask)
    expect(boat.hauled!.rail).toBe(rail)
    expect(s.g.refusal(s.p, ask)).toMatch(/już go wiezie/)
    expect(s.p.money).toBe(left)
    const half = haulMs(type, far, rail) / 2000
    s.g.run(half)
    s.g.world.save()

    const g = new TestGame(store, 1)
    g.now = s.g.now
    const p = g.join('kapitan')
    const same = g.world.statki.get(boat.id)!
    g.run(half - 2)
    expect(same.hauled).toBeDefined()
    g.run(4)
    expect(same.hauled).toBeUndefined()
    expect(distance(same.x, same.y, to.x, to.y)).toBeLessThan(20)
    expect(same.cargo).toEqual({goods: 'drewno', n: 7})
    expect(p.money).toBe(left)
    g.world.save()

    // Dostarczony raz: po kolejnym restarcie dalej stoi w porcie i nikt niczego nie dopłaca
    const last = new TestGame(store, 1)
    last.now = g.now
    const q = last.join('kapitan')
    last.run(3)
    const fleet = [...last.world.statki.values()].filter(b => b.owner === q.id)
    expect(fleet.map(b => [b.id, b.x, b.y])).toEqual([[boat.id, same.x, same.y]])
    expect(q.money).toBe(left)
    expect(JSON.stringify(last.events('dymek'))).not.toMatch(/już na wodzie/)
  })

  it('nie zawiezie tam, gdzie nikt nie był, ani pod cudzy pomost', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    const to = two(s)
    const known = s.g.game.sessions.get(s.p.id)!.explored
    known.delete(chunkAt(to.x, to.y))
    expect(s.g.refusal(s.p, {t: 'przewiez-statek', statek: boat.id, to: to.id})).toMatch(/Laweta jeździ/)
    known.add(chunkAt(to.x, to.y))
    to.owner = null
    expect(s.g.refusal(s.p, {t: 'przewiez-statek', statek: boat.id, to: to.id})).toMatch(/Laweta jeździ/)
  })

  it('własne tory między portami dają ułamek ceny', () => {
    const s = start()
    const [a, b] = [
      {x: 0, y: 0},
      {x: 60, y: 0}
    ]
    const w = s.g.world
    for (let i = 0; i < 60; i++) w.link('rail', i, 0, 2)
    s.g.game.network.joined(
      'rail',
      Array.from({length: 61}, (_, x) => ({x, y: 0}))
    )
    const station = (x: number, owner: number): void =>
      w.addStation({id: w.newId(), name: '', layer: 'rail', x, y: 0, axis: 2, side: 0, level: 1, owner, town: null, waiting: {}, cargo: {}})
    station(2, s.p.id)
    expect(railLink(s.g.game, s.p, a, b)).toBe(false)
    station(58, s.p.id)
    expect(railLink(s.g.game, s.p, a, b)).toBe(true)
    const type = statekType('proba-motor')
    expect(haulPrice(type, 300, true)).toBeLessThan(haulPrice(type, 300) * 0.3)
    expect(haulMs(type, 900, true)).toBeLessThan(haulMs(type, 900))
  })

  it('cena i czas rosną z drogą i z wielkością', () => {
    const [small, big] = [statekType('tratwa'), statekType('proba-morski')]
    expect(haulPrice(small, 500)).toBeGreaterThan(haulPrice(small, 100))
    expect(haulPrice(big, 500)).toBeGreaterThan(haulPrice(small, 500))
    expect(haulMs(big, 500)).toBeGreaterThanOrEqual(haulMs(small, 500))
  })
})

describe('zarobek na wodzie', () => {
  /** Dwa pomosty na jednej wodzie i statek przy pierwszym */
  function trip(type: string): Setup & {boat: Statek; a: Building; b: Building} {
    const s = start()
    const boat = buy(s, type)
    const a = put(s.g, 'pomost', Math.floor(boat.x) + 1, Math.floor(boat.y) + 1, null)
    const b = put(s.g, 'pomost', Math.floor(boat.x) + 40, Math.floor(boat.y) + 1, null)
    board(s.g, s.p, boat)
    return {...s, boat, a, b}
  }

  it('turyści płacą na innym pomoście, a na tym samym nie', () => {
    const {g, p, boat, a, b} = trip('proba-prom')
    g.do(p, {t: 'zabierz-gosci', port: a.id, to: null})
    expect(boat.guests!.n).toBeGreaterThan(0)
    expect(boat.guests!.n).toBeLessThanOrEqual(20)
    const before = p.money
    g.run(3)
    expect(p.money).toBe(before)
    g.world.moveStatek(boat, b.x - 1, b.y)
    g.run(3)
    expect(boat.guests).toBeUndefined()
    expect(p.money).toBeGreaterThan(before)
    expect(p.stats.rejsy).toBe(1)
  })

  it('mieszkańcy płyną tam, gdzie nie ma mostu, i płacą raz, co do złotówki', () => {
    const s = start('stocznia-mala', [Terrain.SEA, Terrain.OCEAN])
    const {g, p} = s
    const boat = buy(s, 'proba-prom')
    face(g, boat)
    const at = (far: number): Building =>
      put(g, 'pomost', Math.floor(boat.x + Math.cos(boat.angle) * far), Math.floor(boat.y + Math.sin(boat.angle) * far), null)
    const [a, b] = [at(2), at(24)]
    board(g, p, boat)
    const {ferry} = g.do(p, {t: 'port', port: a.id}).port!
    expect(ferry!.to).toBe(b.id)
    expect(g.refusal(p, {t: 'zabierz-gosci', port: a.id, to: a.id})).toMatch(/nie płynie/)
    g.do(p, {t: 'zabierz-gosci', port: a.id, to: b.id})
    expect(g.refusal(p, {t: 'zabierz-gosci', port: a.id, to: b.id})).toMatch(/zajęty/)
    const {n} = boat.guests!
    expect(n).toBe(Math.min(20, ferry!.n))
    const before = p.money
    g.run(2)
    expect(p.money).toBe(before)
    g.world.moveStatek(boat, b.x + 0.5 - Math.cos(boat.angle) * 2, b.y + 0.5 - Math.sin(boat.angle) * 2)
    g.run(5)
    expect(boat.guests).toBeUndefined()
    expect(p.money).toBe(before + ferry!.pay * n)
  })

  it('towar kosztuje tyle, ile pobrano, i sprzedaje się raz', () => {
    const {g, p, boat, a} = trip('proba-motor')
    const {port} = g.do(p, {t: 'port', port: a.id})
    const full = p.money
    g.do(p, {t: 'zaladuj-statek', port: a.id, count: 12})
    expect(p.money).toBe(full - port!.price * 12)
    // Port w innej krainie, w której tego towaru brakuje
    let far: Building | null = null
    for (let i = 1; !far; i++) {
      const [x, y] = [a.x + i * 40, a.y]
      if (REGION_GOODS[biomeAt(g.game, x, y)] !== port!.goods) far = put(g, 'pomost', x, y, null)
    }
    g.world.moveStatek(boat, far.x - 1, far.y + 0.5)
    const {offer} = g.do(p, {t: 'port', port: far.id}).port!
    const before = p.money
    const {money} = g.do(p, {t: 'rozladuj-statek', port: far.id})
    expect(money).toBeGreaterThan(0)
    expect(money).toBe(offer)
    expect(p.money).toBe(before + money!)
    expect(boat.cargo).toBeUndefined()
    expect(g.refusal(p, {t: 'rozladuj-statek', port: far.id})).toMatch(/pusta/)
    g.run(3)
    expect(p.money).toBe(before + money!)
  })

  it('kto odpłynie w połowie tankowania, zapłaci za to, co wlał, a właściciel dostanie swoją część', () => {
    const {g, p, boat, a} = trip('proba-prom')
    const boss = g.join('paliwowy')
    a.owner = boss.id
    a.margin = 0.25
    boat.fuel = 0
    const [before, had] = [p.money, boss.money]
    g.do(p, {t: 'tankuj', stand: a.id})
    g.run(6)
    g.do(p, {t: 'wysiadz-statek'})
    const paid = before - p.money
    expect(boat.fuel).toBeGreaterThan(0.2)
    expect(paid).toBeGreaterThan(5)
    expect(Math.abs(boss.money - had - paid * 0.2)).toBeLessThanOrEqual(1)
  })

  it('nabrzeże pustoszeje i zapełnia się z czasem', () => {
    const {g, p, a} = trip('proba-prom')
    const full = pool(g.game, 'turysci', a)
    g.do(p, {t: 'zabierz-gosci', port: a.id, to: null})
    const left = pool(g.game, 'turysci', a)
    expect(left).toBeLessThan(full)
    g.now += 60_000 * 5
    g.game.step()
    expect(pool(g.game, 'turysci', a)).toBeGreaterThan(left)
  })

  it('ładownia bierze towar krainy, ale tutaj go nie sprzeda', () => {
    const {g, p, boat, a} = trip('proba-motor')
    const {port} = g.do(p, {t: 'port', port: a.id})
    g.do(p, {t: 'zaladuj-statek', port: a.id, count: 50})
    expect(boat.cargo).toEqual({goods: port!.goods, n: 20})
    expect(g.refusal(p, {t: 'zaladuj-statek', port: a.id, count: 1})).toMatch(/pełna/)
    expect(g.refusal(p, {t: 'rozladuj-statek', port: a.id})).toMatch(/po uszy/)
  })

  it('z daleka od nabrzeża nic nie załatwi', () => {
    const {g, p, b} = trip('proba-motor')
    for (const a of [
      {t: 'port', port: b.id},
      {t: 'zabierz-gosci', port: b.id, to: null},
      {t: 'zaladuj-statek', port: b.id, count: 1}
    ] as const)
      expect(g.refusal(p, a)).toMatch(/Podpłyń/)
  })
})

describe('żarty', () => {
  it('niezatapialny tonie po skale, a stocznia go oddaje za opłatą', () => {
    const s = start()
    const boat = buy(s, 'titanik-proba')
    board(s.g, s.p, boat)
    // Na otwartej wodzie nie ma w co uderzyć
    expect(s.g.do(s.p, {t: 'przeciek'}).ok).toBe(true)
    expect(boat.sunk).toBeUndefined()
    boat.sunk = s.g.now
    armadaOf(s.g.game).sinking.add(boat)
    expect(s.g.refusal(s.p, {t: 'napraw-statek', statek: boat.id, shop: s.yard.id})).toMatch(/Orkiestra/)
    s.g.run(SINK_MS / 1000 + 2)
    expect(s.p.statek).toBe(null)
    expect(s.g.game.canStand(s.p.x, s.p.y)).toBe(true)
    expect(s.g.refusal(s.p, {t: 'sprzedaj-statek', statek: boat.id})).toMatch(/wrak/)
    s.g.put(s.p, s.yard.x, s.yard.y)
    const before = s.p.money
    s.g.do(s.p, {t: 'napraw-statek', statek: boat.id, shop: s.yard.id})
    expect(s.p.money).toBe(before - repairOf(statekType(boat.type)))
    expect(boat.sunk).toBeUndefined()
    board(s.g, s.p, boat)
  })

  it('salwa leci tylko z okrętu, blisko i nie częściej, niż da się przeładować', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    board(s.g, s.p, boat)
    expect(s.g.refusal(s.p, {t: 'salwa', x: 0, y: 0})).toMatch(/kucharz/)
    s.g.do(s.p, {t: 'wysiadz-statek'})
    const ship = buy(s, 'proba-okret')
    board(s.g, s.p, ship)
    s.g.do(s.p, {t: 'salwa', x: ship.x + 500, y: ship.y})
    s.g.do(s.p, {t: 'salwa', x: ship.x + 500, y: ship.y})
    const shots = s.g.events('efekt').flatMap(([, e]) => (e.t === 'salwa' ? [e] : []))
    expect(shots).toHaveLength(1)
    expect(distance(shots[0]!.x, shots[0]!.y, shots[0]!.tx, shots[0]!.ty)).toBeLessThan(10)
  })

  it('syrena idzie do sąsiadów tylko od sternika', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    s.g.game.honk(s.p.id)
    board(s.g, s.p, boat)
    s.g.game.honk(s.p.id)
    s.g.game.honk(s.p.id)
    expect(s.g.events('efekt').filter(([, e]) => e.t === 'syrena')).toHaveLength(1)
  })
})
