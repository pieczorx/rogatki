import {Scene} from 'three'
import {afterEach, beforeAll, describe, expect, it, vi} from 'vitest'
import {Sternik} from '../src/client/cechy/sternik.ts'
import type {Puffs} from '../src/client/render/puffs.ts'
import {Statki as Flotylla} from '../src/client/render/statki.ts'
import {ui} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {armadaOf, berthAt, crewOn, docked, pool, railLink} from '../src/server/sim/statki.ts'
import {shore} from '../src/server/sim/seasons.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Statek} from '../src/server/types.ts'
import {BRIDGE_LIST, bridgeType} from '../src/shared/catalog/mosty.ts'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {STATEK_LIST, STATKI, statekType, type StatekType, statkiIn} from '../src/shared/catalog/statki.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {chunkAt, distance, type Point, toChunk} from '../src/shared/geo.ts'
import type {Action} from '../src/shared/protocol.ts'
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
  haulMs,
  haulPrice,
  type Kadlub,
  MAX_STATKI,
  offWind,
  polar,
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
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Reklamy czytają ciasteczka strony, a tutaj strony nie ma
vi.mock('../src/client/reklamy.ts', () => ({reklama: {trwa: false}}))

const plain: Omit<StatekType, 'id' | 'name'> = {
  group: 'motor',
  price: 1000,
  level: 1,
  length: 1.2,
  width: 0.5,
  water: 'rzeka',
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
  ship('proba-morski', {water: 'morze', length: 4, width: 1})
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

function start(type = 'stocznia-mala', kinds: readonly Terrain[] = ANY): Setup {
  const g = new TestGame(new Store(':memory:'), 1)
  // Świat testów budzi się na przednówku, a wtedy jeziora trzyma jeszcze lód
  g.now += SUMMER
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

  it('pod niskim mostem przejdzie tratwa, pod wysokim jacht, a zwodzony wpuści każdego', () => {
    const under = (type: string): SeaView =>
      flat({bridgeInfo: (x, y) => (y === 5 ? {type, x: 0, y: 5, dir: 2, n: bridgeType(type).max} : undefined)})
    const at = (type: string, ship: StatekType): string | null => reefAt(under(type), ship, bridgeType(type).max / 2, 5.5)
    const low = BRIDGE_LIST.find(b => !b.rise && b.max >= 5)!.id
    const yacht = {...plain, id: 'j', name: 'j', length: 3}
    const mast = {...plain, id: 'm', name: 'm', length: 5, sail: 3}
    expect(at(low, statekType('tratwa'))).toBe(null)
    expect(at(low, yacht)).toBe('most')
    expect(at('mijo', yacht)).toBe(null)
    expect(at('mijo', mast)).toBe('most')
    expect(at('zwodzony', mast)).toBe(null)
    expect(clearance(under('mijo'), 4, 5.5)).toBeGreaterThan(airOf(yacht))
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
    expect(s.g.refusal(s.p, ask('proba-surowce'))).toMatch(/składzie brakuje/)
    s.p.depot.stal = 7
    s.g.do(s.p, ask('proba-surowce'))
    expect(s.p.depot.stal).toBe(2)
    s.yard.type = 'stocznia'
    ;(statkiIn('stocznia') as StatekType[]).push(statekType('proba-morski'))
    if (!berthAt(s.g.game, s.yard, statekType('proba-morski'))) expect(s.g.refusal(s.p, ask('proba-morski'))).toMatch(/zwodować/)
    s.yard.type = 'stocznia-mala'
    s.g.put(s.p, s.yard.x + 30, s.yard.y)
    expect(s.g.refusal(s.p, ask('proba-motor'))).toMatch(/Podejdź/)
  })

  it('pilnuje limitu, a sprzedaż oddaje połowę', () => {
    const s = start()
    const all = Array.from({length: MAX_STATKI}, () => buy(s, 'tratwa'))
    expect(s.g.refusal(s.p, {t: 'kup-statek', shop: s.yard.id, type: 'tratwa', color: '', name: ''})).toMatch(/Najwyżej/)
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

  it('po restarcie serwera laweta jedzie dalej', () => {
    const s = start()
    const boat = buy(s, 'proba-motor')
    const to = two(s)
    s.g.do(s.p, {t: 'przewiez-statek', statek: boat.id, to: to.id})
    const saved = JSON.parse(JSON.stringify(boat)) as Statek
    expect(saved.hauled?.to).toBe(to.id)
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
