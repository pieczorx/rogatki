import {describe, expect, it} from 'vitest'
import type {Player, Station, Train} from '../src/server/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import type {Dir} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {Reach} from '../src/shared/protocol.ts'
import type {Layer} from '../src/shared/rail.ts'
import {carFills, cargoOf, fillOf, sectionSeats, spread} from '../src/shared/zapelnienie.ts'
import {TestGame} from './pomoc.ts'

describe('zapełnienie', () => {
  it('po wagonach siedzi dokładnie tylu ludzi, ilu wiezie pociąg, i nikt ponad miejsca', () => {
    const cars = [{type: 'en57'}, {type: 'wagon-120a'}, {type: 'wagon-twindexx'}]
    const seats = sectionSeats(cars)
    const all = seats.reduce((a, b) => a + b, 0)
    let before = seats.map(() => 0)
    for (let n = 0; n <= all; n++) {
      const now = spread(7, seats, n)
      expect(now.reduce((a, b) => a + b, 0)).toBe(n)
      now.forEach((v, i) => expect(v).toBeLessThanOrEqual(seats[i]!))
      // Kto dosiada, nie każe przesiadać się innym
      expect(now.every((v, i) => v >= before[i]!)).toBe(true)
      before = now
    }
    expect(spread(7, seats, all + 50)).toEqual(seats)
  })

  it('suma miejsc w członach zgadza się z katalogiem', () => {
    for (const v of VEHICLE_LIST)
      expect(
        sectionSeats([{type: v.id}]).reduce((a, b) => a + b, 0),
        v.id
      ).toBe(v.seats)
  })

  it('panel liczy wagony tak samo, jak widać w oknach', () => {
    const t = {
      id: 12,
      cars: [{type: 'en57'}, {type: 'wagon-120a'}],
      passengers: [
        [1, 9],
        [2, 5]
      ] as [number, number][]
    }
    const seats = sectionSeats(t.cars)
    const people = spread(t.id, seats, 14)
    expect(carFills(t).map(c => c.people)).toEqual([people.slice(0, -1).reduce((a, b) => a + b, 0), people.at(-1)])
  })

  it('cztery stopnie: pusto, luźno, dużo, pełno', () => {
    expect([0, 1, 49, 50, 96, 97, 100].map(n => fillOf(n, 100))).toEqual(['pusto', 'luzno', 'luzno', 'duzo', 'duzo', 'pelno', 'pelno'])
    expect(fillOf(3, 4)).toBe('duzo')
    expect(fillOf(4, 4)).toBe('pelno')
    expect(fillOf(0, 0)).toBe('pusto')
  })

  it('ładunek liczy się osobno od ludzi', () => {
    expect(cargoOf([{type: 'en57'}])).toEqual({amount: 0, room: 0})
    const wagon = VEHICLE_LIST.find(v => v.cargo)!
    expect(cargoOf([{type: wagon.id, load: {goods: 'wegiel', amount: 5}}])).toEqual({amount: 5, room: wagon.cargo})
  })
})

const X = 3000
const Y = 3000

class Yard extends TestGame {
  readonly p: Player = this.join('ala')

  /** Prosty tor na wschód, położony wprost na mapie, bez pytania o teren i pieniądze */
  line(x: number, n: number, layer: Layer = 'rail', y = 0): void {
    for (let i = 0; i < n - 1; i++) this.world.link(layer, X + x + i, Y + y, 2)
    const tiles = Array.from({length: n}, (_, i) => ({x: X + x + i, y: Y + y}))
    for (const q of tiles) this.world.setTrackOwner(q.x, q.y, this.p.id)
    this.game.network.joined(layer, tiles)
  }

  stop(name: string, x: number, layer: Layer = 'rail', y = 0): Station {
    const s: Station = {
      id: this.world.newId(),
      name,
      layer,
      x: X + x,
      y: Y + y,
      axis: 2 as Dir,
      side: 0 as Dir,
      level: 1,
      owner: this.p.id,
      town: null,
      waiting: {5: 3, 6: 4},
      cargo: {}
    }
    this.world.addStation(s)
    return s
  }

  train(type: string, x: number, layer: Layer = 'rail'): Train {
    this.p.level = 30
    this.p.money = 1e6
    const t: Train = {
      id: this.world.newId(),
      name: 'Próbny',
      owner: this.p.id,
      layer,
      cars: [{type}],
      motion: {x: X + x - 5, y: Y, dirs: Array<Dir>(5).fill(2), seg: 5, d: 0.5, v: 0, target: 0, acc: 1, brake: 3},
      groups: [],
      driver: null,
      throttle: 0,
      steer: 0,
      stops: [],
      next: 0,
      route: [],
      status: 'stacja',
      waitUntil: 0,
      earned: 0
    }
    this.world.addTrain(t)
    return t
  }

  reach(t: Train, stops: Station[] = []): Reach {
    return this.do(this.p, {t: 'zasieg', train: t.id, stops: stops.map(s => s.id)}).reach!
  }

  names(t: Train, stops: Station[] = []): string[] {
    return this.reach(t, stops).stops.map(s => s.name)
  }
}

const DIESEL = 'sa133'
const EMU = 'en57'

describe('dokąd dojedzie pociąg', () => {
  it('od najbliższej po torach, z właścicielem, czekającymi i zarobkiem za komplet', () => {
    const g = new Yard()
    g.line(0, 80)
    const [a, b, c] = [g.stop('Bliska', 10), g.stop('Średnia', 40), g.stop('Daleka', 75)]
    const t = g.train(DIESEL, 12)
    const {stops, why} = g.reach(t)
    expect(why).toBeNull()
    expect(stops.map(s => s.name)).toEqual(['Bliska', 'Średnia', 'Daleka'])
    expect(stops.map(s => s.far)[1]).toBe(28)
    expect(stops[1]).toMatchObject({ownerName: 'ala', waiting: 7})
    expect(stops[2]!.pay).toBeGreaterThan(stops[1]!.pay)
    // Po wybraniu przystanku odległości liczą się od niego, a on sam znika z listy
    expect(g.reach(t, [c]).stops.map(s => [s.name, s.far])).toEqual([
      ['Średnia', 35],
      ['Bliska', 65]
    ])
    g.do(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id, c.id]})
    expect(g.run(90, () => t.next === 0 && t.earned === 0 && t.status === 'stacja' && t.stops.length === 3 && t.motion.v === 0)).toBe(true)
  })

  it('przerwany tor: dalekiej stacji nie ma na liście, a panel mówi, gdzie tor się kończy', () => {
    const g = new Yard()
    g.line(0, 40)
    g.line(50, 30)
    const a = g.stop('Wertepy', 20)
    const b = g.stop('Kaczory', 70)
    const t = g.train(DIESEL, 22)
    const {stops, why} = g.reach(t)
    expect(stops.map(s => s.name)).toEqual(['Wertepy'])
    expect(say(why!.text)).toBe('Tor kończy się 19 pól za stacją Wertepy, a do stacji Kaczory brakuje 31.')
    expect([why!.x, why!.y]).toEqual([X + 39, Y])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toBe('Brak torów do stacji Kaczory')
    expect(t.driver).toBeNull()
  })

  it('inna warstwa: pociąg nie widzi przystanków tramwajowych, choć stoją obok', () => {
    const g = new Yard()
    g.line(0, 60)
    g.line(0, 60, 'tram', 3)
    const a = g.stop('Dworzec', 10)
    g.stop('Peron drugi', 50)
    const tram = g.stop('Pętla', 10, 'tram', 3)
    const t = g.train(DIESEL, 12)
    expect(g.names(t)).toEqual(['Dworzec', 'Peron drugi'])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, tram.id]})).toBe('Ten pociąg tam nie dojedzie')
  })

  it('bez drutu elektryk nie dojedzie, a spalinowy tak', () => {
    const g = new Yard()
    g.line(0, 60)
    const a = g.stop('Pod drutem', 10)
    const b = g.stop('Bez drutu', 50)
    for (let i = 0; i < 60; i++) if (i < 30 || i > 37) g.world.setTile('wire', X + i, Y, 1)
    const t = g.train(EMU, 14)
    const {stops, why} = g.reach(t)
    expect(stops.map(s => s.name)).toEqual(['Pod drutem'])
    expect(say(why!.text)).toBe('Brakuje drutu na 8 polach przed stacją Bez drutu.')
    expect(why!.x).toBe(X + 30)
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toBe('Do stacji Bez drutu brakuje drutu na 8 polach')
    expect(g.names(g.train(DIESEL, 24))).toEqual(['Pod drutem', 'Bez drutu'])
  })

  it('most, który nie utrzyma pociągu, kończy tor, a panel pokazuje właśnie jego', () => {
    const g = new Yard()
    g.line(0, 30)
    g.line(36, 30)
    g.stop('Przed rzeką', 10)
    g.stop('Za rzeką', 50)
    g.world.addBridge({id: g.world.newId(), type: 'kladka', x: X + 30, y: Y, dir: 2, n: 6, owner: g.p.id})
    const {stops, why} = g.reach(g.train(DIESEL, 12))
    expect(stops).toHaveLength(1)
    expect(say(why!.text)).toContain('pociągu nie utrzyma')
    expect(why!.x).toBe(X + 30)
  })

  it('zamknięty tor: nie wjedzie, a kto już tam stoi, wyjedzie, ale nie wróci', () => {
    const g = new Yard()
    g.line(0, 80)
    const host = g.join('olek')
    for (let i = 40; i < 80; i++) g.world.setTrackOwner(X + i, Y, host.id)
    const [a, b, c, d] = [g.stop('Swoja', 10), g.stop('Też swoja', 30), g.stop('Cudza', 50), g.stop('Cudza dalej', 75)]
    const t = g.train(DIESEL, 12)
    expect(g.names(t)).toHaveLength(4)
    g.do(host, {t: 'tylko-moje', on: true})
    expect(g.names(t)).toEqual(['Swoja', 'Też swoja'])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, c.id]})).toBe(
      'Do stacji Cudza prowadzi prywatny tor: olek wpuszcza tylko swoje pociągi'
    )
    const inside = g.train(DIESEL, 55)
    expect(g.names(inside)).toHaveLength(4)
    expect(g.names(inside, [c])).toEqual(['Cudza dalej'])
    expect(g.names(inside, [b])).toEqual(['Swoja'])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: inside.id, stops: [d.id, b.id]})).toContain('Do stacji Cudza dalej prowadzi prywatny tor')
  })

  it('zwrotnica w drugą stronę: z odnogi na odnogę nie wjedzie się bez zawracania', () => {
    const g = new Yard()
    g.line(0, 40)
    // Odnoga na ukos z pola 20, rozjazd tylko dla jadących na wschód
    for (let i = 0; i < 12; i++) g.world.link('rail', X + 20 + i, Y + i, 3)
    for (let i = 0; i < 12; i++) g.world.link('rail', X + 32 + i, Y + 12, 2)
    g.game.network.joined('rail', [{x: X + 20, y: Y}, ...Array.from({length: 24}, (_, i) => ({x: X + 21 + i, y: Y + Math.min(12, i + 1)}))])
    const stem = g.stop('Pień', 5)
    const main = g.stop('Prosto', 36)
    const branch = g.stop('W bok', 40, 'rail', 12)
    const t = g.train(DIESEL, 12)
    expect(g.names(t).toSorted()).toEqual(['Pień', 'Prosto', 'W bok'])
    expect(g.names(t, [main])).toEqual(['Pień'])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [main.id, branch.id]})).toContain('nie wjedzie się prosto na stację W bok')
    g.do(g.p, {t: 'zatrudnij', train: t.id, stops: [main.id, stem.id, branch.id, stem.id]})
    expect(t.stops).toHaveLength(4)
  })

  it('cudzego pociągu nie da się podejrzeć ani wysłać', () => {
    const g = new Yard()
    g.line(0, 60)
    g.stop('Pierwsza', 10)
    g.stop('Druga', 50)
    const t = g.train(DIESEL, 12)
    expect(g.refusal(g.join('olek'), {t: 'zasieg', train: t.id, stops: []})).toBe('To nie twój pociąg')
  })
})
