import {afterEach, describe, expect, it, type Mock, vi} from 'vitest'
import {Controls, type Handlers} from '../src/client/input/controls.ts'
import {pad} from '../src/client/input/pad.ts'
import {actions, ui} from '../src/client/state.ts'
import {nazwaCelu} from '../src/client/ui/pamiec.ts'
import {world} from '../src/client/world.ts'
import {exitOf} from '../src/client/wysiadka.ts'
import {dueOf} from '../src/server/sim/bilety.ts'
import {payOut} from '../src/server/sim/passengers.ts'
import {tilesUnder} from '../src/server/sim/trains.ts'
import {rehearse} from '../src/server/sim/zasieg.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {nameQuote} from '../src/shared/nazwy.ts'
import {sequence} from '../src/shared/random.ts'
import type {Me, Reach} from '../src/shared/protocol.ts'
import type {Layer, Szyny} from '../src/shared/rail.ts'
import {carFills, cargoOf, fillOf, sectionSeats, spread} from '../src/shared/zapelnienie.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

vi.mock('../src/client/input/galka.css', () => ({}))
// Chodzenie po przyciskach panelu potrzebuje prawdziwej strony, a tu liczy się tylko, czy jest włączone
vi.mock('../src/client/input/menu.ts', () => ({
  Nawigacja: class {
    wlaczona = false
  }
}))
vi.spyOn(pad, 'on')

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
  line(x: number, n: number, layer: Szyny = 'rail', y = 0): void {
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
    expect(say(why!.text)).toBe('Tor kończy się 19 pól za przystankiem Wertepy, a do przystanku Kaczory brakuje 31.')
    expect([why!.x, why!.y]).toEqual([X + 39, Y])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toBe(
      'Tor do przystanku Kaczory jest przerwany: brakuje 10 pól.'
    )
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
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, tram.id]})).toBe('Pociąg potrzebuje przystanku kolejowego')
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
    expect(say(why!.text)).toBe('Brakuje drutu na 8 polach przed przystankiem Bez drutu.')
    expect(why!.x).toBe(X + 30)
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toBe('Do przystanku Bez drutu brakuje drutu na 8 polach')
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
      'Do przystanku Cudza prowadzi prywatny tor: olek wpuszcza tylko swoje pociągi i znajomych ze zgodą'
    )
    const inside = g.train(DIESEL, 55)
    expect(g.names(inside)).toHaveLength(4)
    expect(g.names(inside, [c])).toEqual(['Cudza dalej'])
    expect(g.names(inside, [b])).toEqual(['Swoja'])
    expect(g.refusal(g.p, {t: 'zatrudnij', train: inside.id, stops: [d.id, b.id]})).toContain(
      'Do przystanku Cudza dalej prowadzi prywatny tor'
    )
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
    expect(g.refusal(g.p, {t: 'zatrudnij', train: t.id, stops: [main.id, branch.id]})).toContain(
      'nie wjedzie się prosto na przystanek W bok'
    )
    g.do(g.p, {t: 'zatrudnij', train: t.id, stops: [main.id, stem.id, branch.id, stem.id]})
    expect(t.stops).toHaveLength(4)
  })

  it('długi skład staje na peronie z ogonem za zwrotnicą i już z niej nie skorzysta, a krótki tak', () => {
    const lay = (): {g: Yard; west: Station; middle: Station; east: Station; branch: Station} => {
      const g = new Yard()
      g.line(0, 60)
      // Odnoga na ukos z pola 24, dwa pola za peronem, tylko dla jadących na wschód
      for (let i = 0; i < 12; i++) g.world.link('rail', X + 24 + i, Y + i, 3)
      for (let i = 0; i < 12; i++) g.world.link('rail', X + 36 + i, Y + 12, 2)
      g.game.network.joined('rail', [
        {x: X + 24, y: Y},
        ...Array.from({length: 24}, (_, i) => ({x: X + 25 + i, y: Y + Math.min(12, i + 1)}))
      ])
      for (let i = 0; i < 24; i++) g.world.setTrackOwner(X + 25 + i, Y + Math.min(12, i + 1), g.p.id)
      return {g, west: g.stop('Zachód', 8), middle: g.stop('Środek', 22), east: g.stop('Wschód', 50), branch: g.stop('Bok', 44, 'rail', 12)}
    }
    const long = lay()
    const t = long.g.train('sa136', 40)
    const bad = [long.east, long.middle, long.branch, long.west]
    expect(long.g.names(t, [long.east, long.middle])).not.toContain('Bok')
    const {stops, why, zle} = long.g.reach(t, bad)
    // Lista liczy się bez złego przystanku, a on sam jest wskazany
    expect(stops.length).toBeGreaterThan(0)
    expect(zle!.map(z => z.id)).toEqual([long.branch.id])
    expect(say(why!.text)).toContain('Z przystanku Środek nie wjedzie się prosto na przystanek Bok')
    // Przeglądarka dostaje samo miejsce, a nie całą stację z cudzą kasą i poczekalnią
    expect(Object.keys(why!).toSorted()).toEqual(['text', 'x', 'y'])
    expect(long.g.refusal(long.g.p, {t: 'zatrudnij', train: t.id, stops: bad.map(s => s.id)})).toContain('na przystanek Bok')

    // Puszczony tam na siłę nie utknie na zawsze: podjeżdża za zwrotnicę, zmienia kabinę i jedzie w bok
    Object.assign(t, {driver: {kind: 'maszynista', name: 'Zdzisław'}, stops: bad.map(s => s.id), next: 0, throttle: 1})
    expect(long.g.run(180, () => t.next === 3)).toBe(true)
    expect(t.status).not.toBe('brak-trasy')

    // To, na co panel się zgadza, maszynista naprawdę objeżdża w kółko
    const drives = (y: ReturnType<typeof lay>, type: string, course: Station[]): void => {
      const one = y.g.train(type, 12)
      y.g.do(y.g.p, {t: 'zatrudnij', train: one.id, stops: course.map(s => s.id)})
      const seen = new Set<number>()
      let laps = 0
      const stuck = y.g.run(400, () => {
        if (seen.size === course.length && one.next === 0) {
          laps++
          seen.clear()
        }
        seen.add(one.next)
        return one.status === 'brak-trasy' || laps > 1
      })
      expect([stuck, one.status === 'brak-trasy', laps]).toEqual([true, false, 2])
    }
    const short = lay()
    drives(short, 'drezyna', [short.east, short.middle, short.branch, short.west])
    const other = lay()
    drives(other, 'sa136', [other.west, other.middle, other.branch])
  })

  describe('objazd zajętego toru', () => {
    /** Pętla na wschodzie: na środkową stację da się wjechać od zachodu wprost albo od wschodu dookoła */
    const lay = (type: string): {g: Yard; t: Train} => {
      const g = new Yard()
      g.line(0, 41)
      const link = (from: [number, number], steps: [Dir, number][]): void => {
        let [x, y] = from
        const tiles = [{x: X + x, y: Y + y}]
        for (const [d, n] of steps)
          for (let i = 0; i < n; i++) {
            g.world.link('rail', X + x, Y + y, d)
            x += DX[d]
            y += DY[d]
            tiles.push({x: X + x, y: Y + y})
          }
        for (const q of tiles) g.world.setTrackOwner(q.x, q.y, g.p.id)
        g.game.network.joined('rail', tiles)
      }
      link(
        [12, 0],
        [
          [1, 6],
          [2, 22],
          [3, 3],
          [5, 3]
        ]
      )
      // Odnoga tuż za peronem, tylko dla jadących na wschód
      link(
        [24, 0],
        [
          [3, 8],
          [2, 12]
        ]
      )
      const [west, middle, branch] = [g.stop('Zachód', 8), g.stop('Środek', 22), g.stop('Bok', 40, 'rail', 8)]
      const parked = g.train('sa136', 20)
      g.game.track.stand(
        parked,
        tilesUnder(parked).map(q => tileKey(q.x, q.y))
      )
      const t = g.train(type, 7)
      g.do(g.p, {t: 'zatrudnij', train: t.id, stops: [middle.id, branch.id, west.id]})
      return {g, t}
    }

    it('długi skład nie da się wpuścić w objazd bez powrotu: czeka, a potem jedzie dalej', () => {
      const {g, t} = lay('sa136')
      g.run(15)
      expect([t.next, t.status]).toEqual([0, 'postoj'])
      // Stojącego w końcu ktoś odstawi na bok, a wtedy kurs ma iść w kółko
      const visited: number[] = []
      const stuck = g.run(150, () => {
        if (visited.at(-1) !== t.next) visited.push(t.next)
        return t.status === 'brak-trasy'
      })
      expect(stuck).toBe(false)
      expect(visited.slice(0, 7)).toEqual([0, 1, 2, 0, 1, 2, 0])
    })

    it('krótki zawróci wszędzie, więc zajęty tor objeżdża', () => {
      const {g, t} = lay('drezyna')
      expect(g.run(150, () => t.next === 1)).toBe(true)
      expect(g.run(150, () => t.next === 2)).toBe(true)
    })
  })

  it('kurs, który już jeździ, nie dostaje fałszywego alarmu w połowie drogi', () => {
    const g = new Yard()
    g.line(0, 80)
    const course = [g.stop('Bliska', 10), g.stop('Średnia', 40), g.stop('Daleka', 75)]
    const t = g.train(DIESEL, 12)
    g.do(g.p, {t: 'zatrudnij', train: t.id, stops: course.map(s => s.id)})
    for (let i = 0; i < 40; i++) {
      g.run(2)
      expect(g.reach(t, course).why).toBeNull()
    }
  })

  it('na wielkiej sieci lista kończy się na najbliższych, a dalsze znajduje się po nazwie', () => {
    const g = new Yard()
    g.line(0, 400)
    const stops = Array.from({length: 60}, (_, i) => g.stop(`Przystanek ${i}`, 6 + i * 6))
    const far = g.stop('Żółwia Łąka', 390)
    g.line(0, 20, 'rail', 9)
    g.stop('Żółwia Wyspa', 10, 'rail', 9)
    const t = g.train(DIESEL, 12)
    const near = g.reach(t)
    expect(near.stops).toHaveLength(40)
    expect(near.more).toBe(true)
    expect(near.stops.map(s => s.far)).toEqual(near.stops.map(s => s.far).toSorted((a, b) => a - b))
    expect(near.stops.map(s => s.name)).not.toContain('Żółwia Łąka')
    // Bez ogonków i wielkich liter, a stacja na innym torze się nie wciśnie
    const find = (name: string, course: Station[] = []): Reach =>
      g.do(g.p, {t: 'zasieg', train: t.id, stops: course.map(s => s.id), name}).reach!
    expect(find('zolwia').stops.map(s => [s.name, s.far])).toEqual([['Żółwia Łąka', 378]])
    expect(find('zolwia', [stops[59]!]).stops.map(s => s.far)).toEqual([30])
    expect(find('nibylandia').stops).toEqual([])
    g.do(g.p, {t: 'zatrudnij', train: t.id, stops: [stops[0]!.id, far.id]})
  })

  it('długi kurs liczony na raty daje to samo co naraz', () => {
    const g = new Yard()
    g.line(0, 200)
    const stops = [5, 150, 40, 180, 20, 90].map((x, i) => g.stop(`S${i}`, x))
    const t = g.train(DIESEL, 12)
    let asked = 1
    while (!rehearse(g.game, t, stops, 'petla', 0, 0).done) asked++
    expect(asked).toBeGreaterThan(2)
    expect(asked).toBeLessThan(8)
    const other = g.train(DIESEL, 12)
    expect(rehearse(g.game, t, stops, 'petla', 0)).toEqual(rehearse(g.game, other, stops, 'petla', 0))
  })

  it('szukanie od rozjazdu do rozjazdu widzi te same drogi co przegląd pole po polu', () => {
    const r = sequence(5)
    const g = new TestGame()
    const tiles: Point[] = []
    for (let k = 0; k < 70; k++) {
      let [x, y] = [Math.floor(r() * 50), Math.floor(r() * 50)]
      const d = Math.floor(r() * 8) as Dir
      for (let i = 0; i < 6 + r() * 25 && x + DX[d] >= 0 && y + DY[d] >= 0; i++) {
        g.world.link('rail', X + x, Y + y, d)
        tiles.push({x: X + x, y: Y + y})
        x += DX[d]
        y += DY[d]
      }
    }
    for (const q of tiles) if (r() < 0.98) g.world.setTile('wire', q.x, q.y, 1)
    const closed = (x: number, y: number): boolean => x > X + 35 && y > Y + 20
    const {network} = g.game
    let found = 0
    for (let k = 0; k < 40; k++) {
      const from = tiles[Math.floor(r() * tiles.length)]!
      const electric = k % 2 > 0
      const {far} = network.survey('rail', [{...from, heading: null, far: 0}], new Set([-1]), electric, {closed})
      for (let i = 0; i < 25; i++) {
        const to = tiles[Math.floor(r() * tiles.length)]!
        const route = network.route('rail', from, null, to, electric, {closed})
        const least = far.get(tileKey(to.x, to.y))
        expect(route === null).toBe(least === undefined)
        if (!route) continue
        found++
        // Trasa woli mniej zakrętów, więc bywa odrobinę dłuższa od najkrótszej
        expect(network.costOf(route)).toBeGreaterThan(least! - 0.01)
        expect(network.costOf(route)).toBeLessThan(least! * 1.2 + 1)
        const end = route.reduce((p, d) => ({x: p.x + DX[d], y: p.y + DY[d]}), from)
        expect([end.x, end.y]).toEqual([to.x, to.y])
      }
    }
    expect(found).toBeGreaterThan(100)
  })

  it('cudzego pociągu nie da się podejrzeć ani wysłać', () => {
    const g = new Yard()
    g.line(0, 60)
    g.stop('Pierwsza', 10)
    g.stop('Druga', 50)
    const t = g.train(DIESEL, 12)
    expect(g.refusal(g.join('olek'), {t: 'zasieg', train: t.id, stops: []})).toBe('To nie twój pojazd')
  })
})

describe('wysiadanie', () => {
  const me = (o: Partial<Record<'riding' | 'auto' | 'statek', number>>): Pick<Me, 'riding' | 'auto' | 'statek'> => ({
    riding: null,
    auto: null,
    statek: null,
    ...o
  })

  it('jeden klawisz zna czynność na wszystko, czym się jedzie', () => {
    expect(exitOf(me({riding: 4}))).toEqual({t: 'wysiadz'})
    expect(exitOf(me({auto: 4}))).toEqual({t: 'wysiadz-auto'})
    expect(exitOf(me({statek: 4}))).toEqual({t: 'wysiadz-statek'})
    expect(exitOf(me({}))).toBeNull()
    expect(exitOf(null)).toBeNull()
  })

  it('serwer wypuszcza prowadzącego i pasażera, na postoju i w biegu', () => {
    const g = new Yard()
    g.line(0, 40)
    g.stop('Zachód', 8)
    const guest = g.join('ola')
    for (const v of [0, 4]) {
      const t = g.train('sa134', 8)
      for (const p of [g.p, guest]) {
        g.put(p, X + 8, Y)
        g.do(p, {t: 'wsiadz', train: t.id})
      }
      expect(t.driver).toEqual({kind: 'gracz', id: g.p.id})
      t.motion.v = v
      for (const p of [guest, g.p]) {
        g.do(p, {t: 'wysiadz'})
        expect(p.riding).toBeNull()
        expect(g.refusal(p, {t: 'wysiadz'})).not.toBe('')
      }
      g.world.removeTrain(t)
    }
  })

  it('na dwutorowej linii nikt nie wysiada pod drugi pociąg', () => {
    const g = new Yard()
    for (const y of [-1, 0, 1]) g.line(0, 40, 'rail', y)
    const t = g.train('sa134', 8)
    g.put(g.p, X + 8, Y)
    g.do(g.p, {t: 'wsiadz', train: t.id})
    // Tak samo wysiada ten, komu zamknęła się karta przeglądarki
    g.game.stepOff(g.p)
    const [x, y] = [Math.floor(g.p.x), Math.floor(g.p.y)]
    expect(g.world.rail(x, y)).toBe(0)
    expect(g.game.canStand(x, y)).toBe(true)
  })

  describe('wejście', () => {
    class Box extends EventTarget {
      style = {}
      dataset = {}
      classList = {add: () => undefined, remove: () => undefined}
      append(): void {}
      blur(): void {}
      closest(what: string): this | null {
        return this.tag && what.includes(this.tag) ? this : null
      }
      readonly tag: string
      constructor(tag = '') {
        super()
        this.tag = tag
      }
    }
    const setup = (): {leave: Mock; other: Mock; press: (code: string, target?: Box, more?: object) => void} => {
      const win = Object.assign(new EventTarget(), {innerWidth: 1000, innerHeight: 700})
      const page = Object.assign(new EventTarget(), {
        createElement: () => new Box(),
        body: new Box(),
        documentElement: new Box(),
        activeElement: null
      })
      vi.stubGlobal('window', win)
      vi.stubGlobal('document', page)
      vi.stubGlobal('HTMLElement', Box)
      vi.stubGlobal('HTMLButtonElement', class {})
      const leave = vi.fn()
      const other = vi.fn()
      const handlers = new Proxy({}, {get: (_, name) => (name === 'leave' ? leave : other)}) as Handlers
      const controls = new Controls(new Box() as unknown as HTMLCanvasElement, handlers)
      const press = (code: string, target = new Box(), more = {}): void => {
        const e = Object.assign(new Event('keydown'), {code, repeat: false, ...more})
        Object.defineProperty(e, 'target', {value: target})
        win.dispatchEvent(e)
      }
      ui.phase = 'gra'
      controls.menu(false)
      panel = open => controls.menu(open)
      return {leave, other, press}
    }
    let panel: (open: boolean) => void
    afterEach(() => {
      vi.unstubAllGlobals()
      ui.phase = 'start'
      ui.me = null
      ui.tool = null
    })

    it('X wysiada, także gdy otwarty jest panel, ale nie w polu tekstowym i nie na ekranie startowym', () => {
      const {leave, press} = setup()
      press('KeyX')
      expect(leave).toHaveBeenCalledTimes(1)
      panel(true)
      press('KeyX')
      expect(leave).toHaveBeenCalledTimes(2)
      press('KeyX', new Box('input'))
      press('KeyX', undefined, {repeat: true})
      press('KeyX', undefined, {ctrlKey: true})
      ui.phase = 'start'
      press('KeyX')
      expect(leave).toHaveBeenCalledTimes(2)
    })

    it('trójkąt na padzie wysiada z pojazdu, a pieszo sięga po narzędzia', () => {
      const {leave, other} = setup()
      const tap = (): void => {
        const on = vi
          .mocked(pad.on)
          .mock.calls.filter(([name]) => name === 'przycisk')
          .at(-1)![1] as (b: string, o: object) => void
        on('trojkat', {repeat: false, galka: false})
      }
      ui.me = me({}) as Me
      tap()
      expect(leave).not.toHaveBeenCalled()
      expect(other).toHaveBeenCalledTimes(1)
      for (const o of [{riding: 1}, {auto: 1}, {statek: 1}]) {
        ui.me = me(o) as Me
        tap()
      }
      expect(leave).toHaveBeenCalledTimes(3)
      expect(other).toHaveBeenCalledTimes(1)
    })
  })
})

describe('nazwy celów', () => {
  it('serwer zna nazwę każdego celu, a o nowej mówi wszystkim', () => {
    const g = new Yard()
    const s = g.stop('Stara', 10)
    const town = [...g.world.towns.values()].at(-1)!
    const guest = g.join('ola')
    const ask = (ids: number[]): unknown => g.do(guest, {t: 'nazwy', ids}).places
    expect(ask([town.id, s.id, 999_999])).toEqual([
      {id: town.id, name: town.name, x: town.x, y: town.y},
      {id: s.id, name: 'Stara', x: s.x, y: s.y}
    ])
    expect(g.game.act(guest.id, {t: 'nazwy', ids: ['x'] as unknown as number[]}).ok).toBe(false)
    g.p.money = 1e9
    g.p.level = 30
    g.put(g.p, s.x, s.y)
    const price = nameQuote({co: 'stacja', level: s.level, served: 0}, s, g.now).cost
    g.do(g.p, {t: 'nazwij-stacje', id: s.id, name: 'Nowa', price})
    expect(g.sent.filter(q => q.event[0] === 'nazwy')).toEqual([
      {to: 'wszyscy', event: ['nazwy', [{id: s.id, name: 'Nowa', x: s.x, y: s.y}]]}
    ])
  })

  it('nowa nazwa miasta zmienia u wszystkich także nazwy jego stacji', () => {
    const g = new Yard()
    const town = [...g.world.towns.values()].at(-1)!
    const [main, own] = [g.stop(`${town.name} Główna`, 10), g.stop('Po swojemu', 20)]
    for (const s of [main, own]) s.town = town.id
    town.owner = g.p.id
    g.p.money = 1e9
    const price = nameQuote({co: 'miasto', population: Math.floor(town.population)}, {built: town.founded}, g.now).cost
    g.do(g.p, {t: 'nazwij-miasto', town: town.id, name: 'Pierogowo', price})
    expect(g.sent.filter(q => q.event[0] === 'nazwy')).toEqual([
      {to: 'wszyscy', event: ['nazwy', [{id: main.id, name: 'Pierogowo Główna', x: main.x, y: main.y}]]}
    ])
    expect(own.name).toBe('Po swojemu')
  })

  it('przeglądarka pyta o każdy cel raz, a potem słucha zmian', async () => {
    vi.stubGlobal('window', globalThis)
    vi.useFakeTimers()
    const names = new Map([
      [7001, 'Pcim Dolny'],
      [7002, 'Pod Smokiem']
    ])
    const act = vi.spyOn(actions, 'act').mockImplementation(async a => ({
      ok: true,
      places: a.t === 'nazwy' ? a.ids.flatMap(id => (names.has(id) ? [{id, name: names.get(id)!, x: 1, y: 2}] : [])) : []
    }))
    // Minus ma wycieczka do cudu, a to ta sama stacja co bez niego
    const all = (): string[] => [7001, -7002, 7003].map(nazwaCelu)
    expect(all()).toEqual(['Daleki przystanek', 'Daleki przystanek', 'Daleki przystanek'])
    await vi.advanceTimersByTimeAsync(50)
    expect(all()).toEqual(['Pcim Dolny', 'Pod Smokiem', 'Zburzony przystanek'])
    await vi.advanceTimersByTimeAsync(50)
    expect(act).toHaveBeenCalledTimes(1)
    world.emit('places', [
      {id: 7002, name: 'Pod Wawelem', x: 1, y: 2},
      {id: 7999, name: 'Nikt nie pytał', x: 0, y: 0}
    ])
    expect(all()[1]).toBe('Pod Wawelem')
    // Pod nieobecność gracza nazwa mogła się zmienić, więc po powrocie pyta jeszcze raz, a do tego czasu pokazuje starą
    names.set(7001, 'Pcim Górny')
    world.emit('reset')
    expect(all()[0]).toBe('Pcim Dolny')
    await vi.advanceTimersByTimeAsync(50)
    expect(all()[0]).toBe('Pcim Górny')
    expect(act).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
    vi.unstubAllGlobals()
    act.mockRestore()
  })
})

describe('ile zapłacą', () => {
  it('kwota na pulpicie zgadza się z tym, co wpada do kasy na stacji', () => {
    const g = new Yard()
    const p = g.p
    const line = firstLine(g, p)
    const t = buyFirst(g, p, line)
    t.groups = [{from: line.a.id, to: line.b.town!, count: 4}]
    const [[to, sum]] = dueOf(g.game, t) as [[number, number]]
    expect(to).toBe(line.b.town)
    expect(sum).toBeGreaterThan(0)
    expect(g.game.trainInfo(t).due).toEqual([[to, sum]])
    // Zaokrąglenie przy każdej wypłacie i drobna premia nie mogą zrobić z obietnicy kłamstwa
    const paid = payOut(g.game, t, line.b, sum)
    expect(paid / sum).toBeGreaterThan(0.95)
    expect(paid / sum).toBeLessThan(1.6)
    t.driver = {kind: 'maszynista', name: 'Zdzisław'}
    expect(dueOf(g.game, t)[0]![1]).toBeLessThan(sum)
    t.groups = []
    expect(g.game.trainInfo(t).due).toBeUndefined()
  })
})
