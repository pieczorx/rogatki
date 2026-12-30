import {describe, expect, it} from 'vitest'
import {granica} from '../src/client/rozeznanie.ts'
import {najwyzej} from '../src/server/sim/passengers.ts'
import {przesiadka} from '../src/server/sim/perony.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {STOPS, stopTypeOf} from '../src/shared/catalog/przystanki.ts'
import {type Dir} from '../src/shared/geo.ts'
import {chetnych, MARUDERZY, tylkoTowar} from '../src/shared/kolejka.ts'
import type {Layer} from '../src/shared/rail.ts'
import {TestGame} from './pomoc.ts'

const X = 3000
const Y = 3000

/** Tor w szczerym polu, a przy nim przystanki z tyloma mieszkańcami, ilu się poda */
class Linia extends TestGame {
  readonly p: Player = this.join('ala')

  constructor(dlugo = 120) {
    super()
    const pola = Array.from({length: dlugo + 20}, (_, i) => ({x: X - 10 + i, y: Y}))
    for (const q of pola.slice(0, -1)) this.world.link('rail', q.x, Y, 2)
    for (const q of pola) this.world.setTrackOwner(q.x, q.y, this.p.id)
    this.game.network.joined('rail', pola)
  }

  stop(x: number, ludzi: number, type: string, layer: Layer = 'rail', y = 0): Station {
    const at = {x: X + x, y: Y + y, axis: 2 as Dir, side: 0 as Dir}
    const numer = {id: this.world.newId(), name: `S${x}`, owner: this.p.id, town: null}
    const s: Station = {...numer, layer, ...at, type, level: 1, waiting: {}, cargo: {}}
    this.world.addStation(s)
    this.dom(x, ludzi, y)
    return s
  }

  dom(x: number, people: number, y = 0): void {
    const at = {x: X + x, y: Y + y + 4, turn: 0, town: null, owner: this.p.id}
    if (people) this.world.addBuilding({id: this.world.newId(), type: 'blok', ...at, stock: {}, staff: 1, people})
  }

  pociag(type: string, x: number, stops: Station[]): Train {
    const t: Train = {
      id: this.world.newId(),
      name: 'Próbny',
      owner: this.p.id,
      layer: 'rail',
      cars: [{type}],
      motion: {x: X + x - 6, y: Y, dirs: Array<Dir>(6).fill(2), seg: 6, d: 0.5, v: 0, target: 0, acc: 1, brake: 3},
      groups: [],
      driver: {kind: 'maszynista', name: 'Zdzisław'},
      throttle: 1,
      steer: 0,
      stops: stops.map(s => s.id),
      next: 0,
      route: [],
      status: 'postoj',
      waitUntil: 0,
      earned: 0
    }
    this.world.addTrain(t)
    return t
  }
}

const czeka = (s: Station): number => Object.values(s.waiting).reduce((a, b) => a + b, 0)

describe('kolejka na miarę miejscowości', () => {
  it('przy dworcu głównym we wsi z 50 mieszkańcami staje część wsi, a nie tysiąc osób', () => {
    const g = new Linia()
    const [wies, miasto] = [g.stop(0, 50, 'rail-glowny'), g.stop(100, 2000, 'rail-glowny')]
    g.run(600)
    expect(czeka(wies)).toBeGreaterThan(20)
    expect(czeka(wies)).toBeLessThanOrEqual(50)
    // W mieście ogranicza dopiero peron
    expect(czeka(miasto)).toBe(stopTypeOf(miasto).room)
  })

  it('każdy nowy dom wydłuża kolejkę, a zachęta przystanku działa dalej', () => {
    const g = new Linia()
    const s = g.stop(0, 50, 'rail-glowny')
    const przed = najwyzej(g.game, s)
    g.dom(3, 100)
    g.now += 60_000
    g.run(1)
    expect(najwyzej(g.game, s)).toBeGreaterThan(przed * 2.5)
    const zwykly = {...stopTypeOf(s), perk: {}}
    expect(chetnych(stopTypeOf(s), {people: 100, workers: 0, visitors: 0}, 0)).toBeGreaterThan(
      chetnych(zwykly, {people: 100, workers: 0, visitors: 0}, 0)
    )
    // Praca i goście też wystawiają ludzi na peron
    expect(chetnych(zwykly, {people: 0, workers: 40, visitors: 0}, 0)).toBeGreaterThan(20)
    expect(chetnych(zwykly, {people: 0, workers: 0, visitors: 10}, 0)).toBeGreaterThan(20)
    expect(chetnych(zwykly, {people: 0, workers: 0, visitors: 0}, 18)).toBeGreaterThan(100)
  })

  it('zapisany tłum rozchodzi się stopniowo, ale goście ze zlecenia zostają', () => {
    const g = new Linia()
    const [wies, dalej] = [g.stop(0, 50, 'rail-glowny'), g.stop(100, 50, 'rail-glowny')]
    const town = [...g.world.towns.values()][0]!
    wies.waiting = {[dalej.id]: 400, [town.id]: 60}
    g.run(5)
    expect(wies.waiting[dalej.id]).toBeGreaterThan(370)
    g.run(85)
    expect(wies.waiting[dalej.id]).toBeGreaterThan(150)
    expect(wies.waiting[dalej.id]).toBeLessThan(280)
    g.run(900)
    expect(wies.waiting[dalej.id]).toBeLessThanOrEqual(najwyzej(g.game, wies) + MARUDERZY + 5)
    expect(wies.waiting[town.id]).toBe(60)
  })

  it('przesiadający się mieszczą się ponad to, co wystawia okolica', () => {
    const g = new Linia()
    const tram = Array.from({length: 40}, (_, i) => ({x: X - 5 + i, y: Y + 3}))
    for (const q of tram.slice(0, -1)) g.world.link('tram', q.x, q.y, 2)
    g.game.network.joined('tram', tram)
    const [wies, dalej] = [g.stop(0, 10, 'rail-centralny'), g.stop(100, 2000, 'rail-glowny')]
    const przystanek = g.stop(2, 0, 'tram-wezel', 'tram', 3)
    g.run(120)
    const sami = czeka(wies)
    expect(sami).toBeLessThanOrEqual(najwyzej(g.game, wies))
    // Tramwaj przywozi ludzi pod dworzec, a co trzeci idzie prosto na pociąg
    for (let i = 0; i < 20; i++) {
      przesiadka(g.game, przystanek, 30)
      g.run(1)
    }
    expect(czeka(wies)).toBeGreaterThan(sami + 60)
    void dalej
  })

  it('panel mówi, czy brakuje ludzi, czy miejsca', () => {
    const g = new Linia()
    const [wies, miasto] = [g.stop(0, 50, 'rail-glowny'), g.stop(100, 2000, 'rail-1')]
    const pytaj = (s: Station) => g.do(g.p, {t: 'rozeznanie', layer: 'rail', x: s.x, y: s.y}).rozeznanie!
    const room = (s: Station): number => stopTypeOf(s).room
    expect(pytaj(wies).kolejka).toBe(najwyzej(g.game, wies))
    expect(granica(pytaj(wies), room(wies), 10)).toContain('bo tylu jest chętnych w okolicy')
    expect(granica(pytaj(wies), room(wies), 400)).toContain('powoli idzie do domu')
    expect(granica(pytaj(miasto), room(miasto), 10)).toContain('Większy przystanek')
  })
})

describe('przystanki tylko dla towaru', () => {
  it('nikt tam nie czeka, nie wsiada, nie wysiada i nikt nie chce tam jechać', () => {
    const g = new Linia()
    const [a, rampa, b] = [g.stop(0, 300, 'rail-stacyjka'), g.stop(50, 300, 'rail-ladownia'), g.stop(100, 300, 'rail-stacyjka')]
    expect(tylkoTowar(stopTypeOf(rampa))).toBe(true)
    const t = g.pociag('sa133', 2, [a, rampa, b])
    t.groups = [{from: a.id, to: b.id, count: 5}]
    let stal = false
    g.run(300, () => {
      if (t.motion.v === 0 && Math.abs(t.motion.x - rampa.x) < 14 && t.status === 'stacja') stal = true
      expect(rampa.waiting).toEqual({})
      expect(t.groups.every(q => q.to !== rampa.id && q.from !== rampa.id)).toBe(true)
      expect([a, b].every(s => !(rampa.id in s.waiting) && !((-rampa.id) in s.waiting))).toBe(true)
    })
    expect(stal).toBe(true)
    expect(t.earned).toBeGreaterThan(0)
    expect(g.do(g.p, {t: 'rozeznanie', layer: 'rail', x: rampa.x, y: rampa.y}).rozeznanie!.verdict).toBe('towar')
  })

  it('rampa pod domem nie odbiera pasażerów przystankowi obok', () => {
    const g = new Linia()
    const s = g.stop(0, 60, 'rail-stacyjka')
    const przed = najwyzej(g.game, s)
    g.stop(5, 0, 'rail-ladownia')
    g.now += 60_000
    expect(najwyzej(g.game, s)).toBe(przed)
  })

  it('każdy przystanek z miejscem dla ludzi dalej ich przyjmuje', () => {
    for (const kind of STOPS.values()) expect(tylkoTowar(kind), kind.id).toBe(kind.room === 0)
  })
})
