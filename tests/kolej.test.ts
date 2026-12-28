import {say} from '../src/shared/i18n/tlumacz.ts'
import {describe, expect, it} from 'vitest'
import {refit, relocate, specOf} from '../src/server/sim/trains.ts'
import {getIn} from '../src/server/sim/auta.ts'
import type {Auto, Player, Station, Train} from '../src/server/types.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {vehicle, VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {tileKey} from '../src/shared/geo.ts'
import {headTile, poseAt} from '../src/shared/motion.ts'
import {planLoop, signalKey} from '../src/shared/semafory.ts'
import {isRock, isWater} from '../src/shared/worldgen.ts'
import {struck} from '../src/shared/wypadek.ts'
import {raise, TestGame} from './pomoc.ts'

const ALL = {tunnels: true}

/** Pusty prostokąt w okolicy startu, na którym nic nie przeszkadza w budowie */
function meadow(g: TestGame, w: number, h: number): {x: number; y: number} {
  const home = g.world.towns.get(g.world.spawnTown!)!
  const ok = (x: number, y: number): boolean => {
    const kind = g.world.kind(x, y)
    return !isWater(kind) && !isRock(kind) && !g.world.blocked(x, y) && !g.world.road(x, y)
  }
  for (let r = 0; r < 90; r++) {
    for (let i = 0; i < 24; i++) {
      const x = Math.round(home.x + Math.cos((i / 24) * 6.283) * r * 5)
      const y = Math.round(home.y + Math.sin((i / 24) * 6.283) * r * 5)
      let good = true
      for (let dx = 0; dx < w && good; dx += 1) for (let dy = 0; dy < h && good; dy++) good = ok(x + dx, y + dy)
      if (good) return {x, y}
    }
  }
  throw new Error('Nigdzie nie ma tak dużej łąki')
}

interface Yard {
  g: TestGame
  p: Player
  x: number
  y: number
  n: number
  stations: Station[]
}

/** Prosty tor na łące ze stacjami w podanych miejscach. Prezentowa drezyna od razu idzie do sprzedania. */
function yard(n: number, at: number[]): Yard {
  const g = new TestGame()
  const p = g.join('ala')
  const {x, y} = meadow(g, n, 5)
  p.level = 30
  p.money = 1e7
  g.put(p, x + Math.floor(n / 2), y + 2)
  g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: n}, (_, i) => [x + i, y + 2] as [number, number])})
  const stations = at.map(i => g.world.stations.get(g.do(p, {t: 'stacja', layer: 'rail', x: x + i, y: y + 2}).id!)!)
  for (const t of g.world.trains.values()) g.do(p, {t: 'sprzedaj-pociag', train: t.id})
  return {g, p, x, y: y + 2, n, stations}
}

const buy = ({g}: Yard, p: Player, s: Station, type: string): Train => {
  g.put(p, s.x, s.y)
  return g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: type, station: s.id}).id!)!
}

/** Ustawia pociąg w dowolnym miejscu prostego toru, już w ruchu */
function send(yard: Yard, t: Train, head: number, d: 2 | 6, v: number): void {
  const back = d === 2 ? -1 : 1
  const length = Math.ceil(specOf(t).length) + 1
  t.motion = {x: yard.x + head + back * length, y: yard.y, dirs: Array(length).fill(d), seg: length, d: 0.5, v, target: v, acc: 2, brake: 4}
  t.status = 'jazda'
}

function drive(g: TestGame, p: Player, t: Train): void {
  t.driver = {kind: 'gracz', id: p.id}
  t.throttle = 1
}

const crashes = (g: TestGame) => g.events('efekt').flatMap(([, e]) => (e.t === 'czolowka' && e.v >= 1.5 ? [e] : []))
const toasts = (g: TestGame, p: Player): string[] =>
  g.sent.flatMap(s => (s.to === `gracz:${p.id}` && s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))

/** Mijanka taka, jaką stawia narzędzie: tor i cztery semafory */
function loop({g, p, y}: Yard, x: number): void {
  const plan = planLoop(g.world, 'rail', x, y, ALL)
  if (!('path' in plan)) throw new Error(say(plan))
  g.put(p, x, y)
  g.do(p, {t: 'tor', layer: 'rail', path: plan.path.map(q => [q.x, q.y])})
  for (const s of plan.signals) g.do(p, {t: 'semafor', ...s})
}

const DIESEL = 'sa133'
const EMU = 'en57'

describe('zderzenia', () => {
  it('czołówka: oba pociągi leżą, płaci ten, kto jechał pod prąd cudzego toru, a potem oba wracają na szyny', () => {
    const w = yard(60, [4, 55])
    const {g, p} = w
    const guest = g.join('olek')
    guest.level = 30
    guest.money = 1e6
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const b = buy(w, guest, w.stations[1]!, DIESEL)
    send(w, a, 20, 2, 8)
    send(w, b, 40, 6, 8)
    drive(g, p, a)
    drive(g, guest, b)
    a.groups = [{from: w.stations[0]!.id, to: 1, count: 5}]
    const [mine, his] = [p.money, guest.money]
    expect(g.run(10, () => a.status === 'wykolejony')).toBe(true)
    expect(b.status).toBe('wykolejony')
    expect(crashes(g)).toHaveLength(1)
    expect(crashes(g)[0]!.v).toBeGreaterThan(14)
    // Zderzenie nic nie kosztuje właściciela toru, a kilka złotych za przejazd zdążyło już wpaść
    expect(p.money).toBeGreaterThanOrEqual(mine)
    expect(guest.money).toBeLessThan(his)
    expect(his - guest.money).toBeLessThanOrEqual(8000)
    expect(a.groups).toEqual([])
    expect(toasts(g, p).some(s => s.includes('pod prąd cudzego toru'))).toBe(true)
    expect(toasts(g, guest).some(s => s.includes('Winny pociąg'))).toBe(true)
    expect(p.stats.zderzenia).toBe(1)
    expect(guest.stats.zderzenia).toBe(1)
    // Dźwig przyjeżdża po 20–40 sekundach i nikt nie traci pociągu
    g.run(18)
    expect(a.status).toBe('wykolejony')
    expect(g.run(25, () => a.status !== 'wykolejony' && b.status !== 'wykolejony')).toBe(true)
    expect(g.world.trains.size).toBe(2)
    expect(new Set([...g.game.track.under(a), ...g.game.track.under(b)]).size).toBe(
      g.game.track.under(a).length + g.game.track.under(b).length
    )
  })

  it('najechanie: płaci ten, kto wjechał w tył, za oba składy', () => {
    const w = yard(60, [4, 55])
    const {g, p} = w
    const guest = g.join('olek')
    guest.level = 30
    guest.money = 1e6
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const b = buy(w, guest, w.stations[1]!, DIESEL)
    send(w, a, 12, 2, 9)
    send(w, b, 30, 2, 2)
    b.motion.target = 2
    drive(g, p, a)
    b.driver = {kind: 'gracz', id: guest.id}
    const [mine, his] = [p.money, guest.money]
    expect(g.run(10, () => a.status === 'wykolejony')).toBe(true)
    expect(p.money).toBeLessThan(mine)
    expect(guest.money).toBe(his)
    expect(toasts(g, p).some(s => s.includes('wjazd w tył'))).toBe(true)
  })

  // Przed jadącym z przeciwka hamuje się 1,6 raza mocniej (`most` w stepTrain), a za kimś, kto tak hamuje, zwykłym hamulcem.
  // Gdy ktoś to wyrówna, ten test sam się upomni o zdjęcie `fails`.
  it.fails('maszynista jadący za kimś hamuje tak samo mocno jak ten przed nim', () => {
    const w = yard(90, [4, 85])
    const {g, p} = w
    const first = buy(w, p, w.stations[0]!, DIESEL)
    send(w, first, 40, 2, 6.5)
    const second = buy(w, p, w.stations[0]!, DIESEL)
    send(w, second, 40 - Math.ceil(specOf(first).length) - 2, 2, 6.5)
    const wrong = buy(w, p, w.stations[1]!, DIESEL)
    send(w, wrong, 62, 6, 10)
    for (const t of [first, second, wrong]) {
      t.route = Array(30).fill(t === wrong ? 6 : 2)
      t.driver = {kind: 'maszynista'} as Train['driver']
      t.throttle = 1
    }
    g.run(6)
    expect(crashes(g)).toEqual([])
  })

  it('przed składem, który po zmianie kabiny stoi czołem na krawędzi pola, maszynista staje bez stuknięcia', () => {
    for (const v of [3, 6, 9]) {
      const w = yard(60, [4, 55])
      const {g, p} = w
      const [a, b] = [buy(w, p, w.stations[0]!, DIESEL), buy(w, p, w.stations[1]!, DIESEL)]
      send(w, a, 15, 2, v)
      send(w, b, 38, 6, 0)
      relocate(g.game, b, {...b.motion, dirs: [...b.motion.dirs, 6, 6], d: 1})
      b.driver = null
      a.driver = {kind: 'maszynista'} as Train['driver']
      a.throttle = 1
      a.route = Array(30).fill(2)
      g.run(6)
      expect(g.events('efekt').filter(([, e]) => e.t === 'czolowka')).toEqual([])
      expect(poseAt(a.motion).x).toBeGreaterThan(w.x + 36.5)
    }
  })

  it('stuknięcie zderzakami tylko zatrzymuje', () => {
    const w = yard(60, [4, 55])
    const {g, p} = w
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const b = buy(w, p, w.stations[1]!, DIESEL)
    send(w, b, 30, 2, 0)
    b.motion.target = 0
    send(w, a, 24, 2, 1)
    a.motion.target = 1
    a.driver = {kind: 'gracz', id: p.id}
    const money = p.money
    g.run(12)
    expect(a.status).not.toBe('wykolejony')
    expect(b.status).not.toBe('wykolejony')
    expect(crashes(g)).toEqual([])
    expect(p.money).toBe(money)
    // Nawet z gazem do dechy nie przeniknie przez stojący skład
    a.throttle = 1
    g.run(20)
    expect(headTile(a.motion).x).toBeLessThan(headTile(b.motion).x)
  })

  it('przy największych prędkościach pociągi też się nie mijają', () => {
    for (const gap of [30, 31, 32.5, 33, 34]) {
      const w = yard(70, [4, 65])
      const {g, p} = w
      const a = buy(w, p, w.stations[0]!, DIESEL)
      const b = buy(w, p, w.stations[1]!, DIESEL)
      send(w, a, 15, 2, 22)
      send(w, b, 15 + Math.floor(gap), 6, 22)
      b.motion.d = gap % 1
      drive(g, p, a)
      drive(g, p, b)
      g.run(3)
      expect([a.status, b.status], `odstęp ${gap}`).toEqual(['wykolejony', 'wykolejony'])
      expect(p.stats.zderzenia).toBe(1)
    }
  })

  it('kto w kółko rozbija cudze pociągi, przez kwadrans nie wjedzie na cudzy tor', () => {
    const w = yard(60, [4, 55])
    const {g, p} = w
    const guest = g.join('olek')
    guest.level = 30
    guest.money = 1e6
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const b = buy(w, guest, w.stations[1]!, DIESEL)
    for (let i = 0; i < 3; i++) {
      send(w, a, 20, 2, 8)
      send(w, b, 40, 6, 8)
      drive(g, p, a)
      drive(g, guest, b)
      expect(g.run(10, () => b.status === 'wykolejony')).toBe(true)
      a.waitUntil = b.waitUntil = 0
      g.run(1)
    }
    expect(guest.bannedUntil).toBeGreaterThan(g.now + 60_000)
    expect(toasts(g, guest).some(s => s.includes('kwadrans'))).toBe(true)
  })

  it('właściciel może wpuszczać na swoje tory tylko siebie', () => {
    const w = yard(60, [4, 55])
    const {g, p} = w
    const guest = g.join('olek')
    guest.level = 30
    guest.money = 1e6
    // Drugi kawałek toru należy do gościa
    for (let i = 30; i < 60; i++) g.world.setTrackOwner(w.x + i, w.y, guest.id)
    w.stations[1]!.owner = guest.id
    const b = buy(w, guest, w.stations[1]!, DIESEL)
    g.do(p, {t: 'tylko-moje', on: true})
    send(w, b, 40, 6, 5)
    drive(g, guest, b)
    g.run(20)
    expect(headTile(b.motion).x).toBeGreaterThanOrEqual(w.x + 30)
    expect(toasts(g, guest).some(s => s.includes('tor prywatny'))).toBe(true)
    g.do(p, {t: 'tylko-moje', on: false})
    g.run(5)
    expect(headTile(b.motion).x).toBeLessThan(w.x + 30)
  })
})

describe('semafory i mijanki', () => {
  it('dwa pociągi na jednym torze z mijanką jeżdżą dziesięć minut bez kraksy i oba zarabiają', () => {
    const w = yard(70, [3, 66])
    const {g, p} = w
    loop(w, w.x + 35)
    expect(g.world.signals.size).toBe(4)
    const trains = [buy(w, p, w.stations[0]!, DIESEL), buy(w, p, w.stations[1]!, DIESEL)]
    const visits = new Map(trains.map(t => [t.id, 0]))
    for (const t of trains) g.do(p, {t: 'zatrudnij', train: t.id, stops: w.stations.map(s => s.id)})
    const last = new Map<number, string>()
    g.run(600, () => {
      for (const t of trains) {
        if (t.status === 'stacja' && last.get(t.id) !== 'stacja') visits.set(t.id, visits.get(t.id)! + 1)
        last.set(t.id, t.status)
      }
    })
    expect(crashes(g)).toEqual([])
    expect(p.stats.zderzenia ?? 0).toBe(0)
    for (const t of trains) expect(visits.get(t.id), JSON.stringify([...visits])).toBeGreaterThan(20)
    expect(g.events('semafor').length).toBeGreaterThan(20)
  })

  it('każdy jedzie swoją stroną mijanki, także gdy prowadzi gracz', () => {
    const w = yard(70, [3, 66])
    const {g, p} = w
    loop(w, w.x + 35)
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const rows = (d: 2 | 6): Set<number> => {
      send(w, a, d === 2 ? 10 : 60, d, 6)
      drive(g, p, a)
      const seen = new Set<number>()
      g.run(12, () => {
        const h = headTile(a.motion)
        if (h.x === w.x + 35) seen.add(h.y)
      })
      return seen
    }
    const [east, west] = [rows(2), rows(6)]
    expect(east.size).toBe(1)
    expect(west.size).toBe(1)
    expect([...east][0]).not.toBe([...west][0])
  })

  it('gracz staje przed czerwonym, a gdy je przejedzie, płaci za skutki', () => {
    const w = yard(70, [3, 66])
    const {g, p} = w
    g.put(p, w.x + 30, w.y)
    g.do(p, {t: 'semafor', x: w.x + 25, y: w.y, dir: 2})
    const guest = g.join('olek')
    guest.level = 30
    guest.money = 1e6
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const b = buy(w, guest, w.stations[1]!, DIESEL)
    send(w, b, 45, 6, 0)
    b.motion.target = 0
    send(w, a, 10, 2, 8)
    g.game.getIn(p, a)
    drive(g, p, a)
    g.run(8)
    expect(a.motion.v).toBe(0)
    expect(a.status).toBe('czerwone')
    expect(headTile(a.motion).x).toBe(w.x + 25)
    expect(g.world.signals.get(signalKey(w.x + 25, w.y, 2))!.red).toBe(true)
    g.do(p, {t: 'na-czerwonym'})
    const [mine, his] = [p.money, guest.money]
    expect(g.run(15, () => a.status === 'wykolejony')).toBe(true)
    expect(p.money).toBeLessThan(mine)
    expect(guest.money).toBe(his)
    expect(toasts(g, guest).some(s => s.includes('na czerwonym'))).toBe(true)
  })

  it('zakleszczenie rozwiązuje się samo: jeden cofa się i przepuszcza drugiego', () => {
    const w = yard(70, [3, 66])
    const {g, p} = w
    loop(w, w.x + 20)
    const trains = [buy(w, p, w.stations[0]!, DIESEL), buy(w, p, w.stations[1]!, DIESEL)]
    for (const t of trains) g.do(p, {t: 'zatrudnij', train: t.id, stops: w.stations.map(s => s.id)})
    // Nos w nos między mijanką a stacją: oba już tu są i żaden nie ma zielonego
    send(w, trains[0]!, 45, 2, 0)
    send(w, trains[1]!, 50, 6, 0)
    trains[0]!.next = 1
    trains[1]!.next = 0
    const arrived = new Set<number>()
    g.run(120, () => {
      if (headTile(trains[0]!.motion).x === w.x + 66 && trains[0]!.motion.v === 0) arrived.add(0)
      if (headTile(trains[1]!.motion).x === w.x + 3 && trains[1]!.motion.v === 0) arrived.add(1)
      return arrived.size === 2
    })
    expect([...arrived].sort()).toEqual([0, 1])
    expect(crashes(g)).toEqual([])
  })

  it('bez mijanki maszyniści w końcu zawracają, zamiast stać nos w nos do końca świata', () => {
    const w = yard(60, [0, 59])
    const {g, p} = w
    const trains = [buy(w, p, w.stations[0]!, DIESEL), buy(w, p, w.stations[1]!, DIESEL)]
    for (const t of trains) g.do(p, {t: 'zatrudnij', train: t.id, stops: w.stations.map(s => s.id)})
    send(w, trains[0]!, 25, 2, 0)
    send(w, trains[1]!, 32, 6, 0)
    trains[0]!.next = 1
    trains[1]!.next = 0
    const from = trains.map(t => headTile(t.motion).x)
    g.run(60)
    expect(trains.some((t, i) => Math.abs(headTile(t.motion).x - from[i]!) > 8)).toBe(true)
    expect(
      toasts(g, p).some(s => s.includes('mijanka')),
      toasts(g, p).join(' | ')
    ).toBe(true)
  })

  it('sprzedany pociąg oddaje rezerwację i światła wracają na zielone', () => {
    const w = yard(70, [3, 66])
    const {g, p} = w
    loop(w, w.x + 35)
    const a = buy(w, p, w.stations[0]!, DIESEL)
    g.do(p, {t: 'zatrudnij', train: a.id, stops: w.stations.map(s => s.id)})
    g.run(8)
    expect(g.game.track.held.size).toBeGreaterThan(5)
    g.run(60, () => a.status === 'stacja' && a.motion.v === 0)
    g.do(p, {t: 'sprzedaj-pociag', train: a.id})
    g.run(1)
    expect(g.game.track.held.size).toBe(0)
    expect(g.game.track.on.size).toBe(0)
    expect(g.game.track.granted.size).toBe(0)
    expect([...g.world.signals.values()].some(s => s.red)).toBe(false)
  })

  it('semafor kosztuje, stoi tylko przy własnym prostym torze i znika razem z nim', () => {
    const w = yard(40, [3, 36])
    const {g, p} = w
    const money = p.money
    g.do(p, {t: 'semafor', x: w.x + 10, y: w.y, dir: 2})
    expect(money - p.money).toBe(60)
    expect(p.stats.semafory).toBe(1)
    expect(g.refusal(p, {t: 'semafor', x: w.x + 10, y: w.y, dir: 2})).toMatch(/już/)
    expect(g.refusal(p, {t: 'semafor', x: w.x + 10, y: w.y, dir: 4})).toMatch(/wzdłuż/)
    const other = g.join('olek')
    other.money = 1e5
    g.put(other, w.x + 10, w.y)
    expect(g.refusal(other, {t: 'semafor', x: w.x + 10, y: w.y, dir: 6})).toMatch(/własnym/)
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: [[w.x + 10, w.y]]})
    expect(g.world.signals.size).toBe(0)
    expect(g.events('bez-semafora')).toHaveLength(1)
  })
})

describe('ludzie na torach', () => {
  it('kto stoi na torze przed pędzącym pociągiem, budzi się gdzie indziej, a na stacji nikt nie ginie', () => {
    const w = yard(60, [4, 55])
    const {g, p} = w
    const victim = g.join('olek')
    const a = buy(w, p, w.stations[0]!, DIESEL)
    g.run(1)
    g.put(victim, w.x + 55, w.y)
    g.run(2)
    send(w, a, 30, 2, 9)
    drive(g, p, a)
    g.run(2.4)
    expect(victim.stats.rozjechany ?? 0).toBe(0)
    g.put(victim, w.x + 25, w.y)
    g.run(1)
    send(w, a, 14, 2, 9)
    g.run(3)
    expect(victim.stats.rozjechany).toBe(1)
    expect(Math.hypot(victim.x - w.x - 25, victim.y - w.y)).toBeGreaterThan(1)
  })

  it('tramwaj potrąca tak samo jak pociąg', () => {
    const w = yard(40, [])
    const {g, p, x} = w
    const y = w.y - 2
    g.do(p, {t: 'tor', layer: 'tram', path: Array.from({length: 40}, (_, i) => [x + i, y] as [number, number])})
    const stop = g.world.stations.get(g.do(p, {t: 'stacja', layer: 'tram', x: x + 3, y}).id!)!
    const tram = buy(w, p, stop, VEHICLE_LIST.find(v => v.class === 'tramwaj')!.id)
    const victim = g.join('olek')
    g.put(victim, x + 25, y)
    g.run(1)
    send({...w, y}, tram, 14, 2, 7)
    drive(g, p, tram)
    g.run(3)
    expect(victim.stats.rozjechany).toBe(1)
  })

  it('auto na torze ląduje obok, a kto w nim siedział, budzi się u siebie; puste też nie zatrzyma pociągu', () => {
    const w = yard(60, [4])
    const {g, p, x, y} = w
    const victim = g.join('olek')
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const auto = (at: number): Auto => {
      const car: Auto = {
        id: g.world.newId(),
        type: AUTO_LIST[0]!.id,
        color: '#c33',
        plate: 'WPI 1',
        owner: victim.id,
        x: x + at + 0.5,
        y: y + 0.5,
        angle: 0,
        v: 0,
        fuel: 1,
        driver: null,
        siren: false
      }
      g.world.addAuto(car)
      return car
    }
    const [full, empty] = [auto(25), auto(35)]
    g.put(victim, x + 25, y)
    getIn(g.game, victim, full)
    g.run(1)
    send(w, a, 14, 2, 9)
    drive(g, p, a)
    g.run(3.5)
    expect(victim.stats.rozjechany).toBe(1)
    expect(victim.auto).toBeNull()
    for (const car of [full, empty]) expect(Math.abs(car.y - y - 0.5)).toBeGreaterThan(1)
    expect(a.motion.v).toBeGreaterThan(5)
  })

  it('czoło pociągu trafia przechodnia także wtedy, gdy między klatkami przejechało obok niego', () => {
    const head = {x: 10, y: 5, angle: 0}
    expect(struck(head, 22, 9.2, 5.1, 0.3)).toBe(true)
    expect(struck(head, 2, 9.2, 5.1, 0.3)).toBe(false)
    expect(struck(head, 22, 9.2, 5.5, 0.3)).toBe(false)
    expect(struck(head, 22, 10.5, 5, 0.3)).toBe(false)
  })
})

describe('prędkości i pieniądze', () => {
  it('drezyna jedzie około 5, zwykłe pociągi 7–14, a najszybsze do 22 pól na sekundę', () => {
    expect(vehicle('drezyna').speed).toBe(5)
    for (const id of [DIESEL, EMU]) {
      expect(vehicle(id).speed).toBeGreaterThanOrEqual(7)
      expect(vehicle(id).speed).toBeLessThanOrEqual(14)
    }
    expect(vehicle('ed250').speed).toBeGreaterThan(20)
  })

  it('przed najszybszym pociągiem też są ponad cztery sekundy na trąbienie', () => {
    const w = yard(130, [10, 126])
    const {g, p} = w
    const a = buy(w, p, w.stations[0]!, DIESEL)
    a.cars = [{type: 'kometa'}]
    refit(a)
    g.world.addCrossing({x: w.x + 110, y: w.y, category: 'D', sign: false, owner: p.id, accidents: 0})
    drive(g, p, a)
    expect(g.run(60, () => g.world.obstacles.size > 0)).toBe(true)
    const seen = g.now
    for (const o of g.world.obstacles.values()) o.until = Infinity
    expect(g.run(60, () => a.status === 'zderzenie')).toBe(true)
    expect(g.now - seen).toBeGreaterThan(4000)
  })

  it('najszybszy pociąg staje dokładnie przy peronie', () => {
    const w = yard(90, [3, 86])
    const {g, p} = w
    const a = buy(w, p, w.stations[0]!, DIESEL)
    a.cars = [{type: 'kometa'}]
    refit(a)
    g.do(p, {t: 'zatrudnij', train: a.id, stops: w.stations.map(s => s.id)})
    let top = 0
    let there = false
    g.run(60, () => {
      top = Math.max(top, a.motion.v)
      const h = headTile(a.motion)
      return (there = a.motion.v === 0 && h.x === w.x + 86)
    })
    expect(there).toBe(true)
    expect(top).toBeGreaterThan(14)
    expect(poseAt(a.motion).x).toBeCloseTo(w.x + 86.5, 1)
  })

  it('przed mostem pociąg zwalnia, a rozpędza się dopiero za nim ostatnim wagonem', () => {
    const w = yard(100, [3, 96])
    const {g, p} = w
    const a = buy(w, p, w.stations[0]!, DIESEL)
    const {speed, length} = specOf(a)
    // Kozłowy most puszcza sześć dziesiątych prędkości
    const [from, n] = [w.x + 40, 6]
    g.world.addBridge({id: g.world.newId(), type: 'kozlowy', owner: p.id, x: from, y: w.y, dir: 2, n})
    g.do(p, {t: 'zatrudnij', train: a.id, stops: w.stations.map(s => s.id)})
    let [before, on, after] = [0, 0, 0]
    g.run(60, () => {
      const {x} = poseAt(a.motion)
      const {v} = a.motion
      if (x < from) before = Math.max(before, v)
      else if (x - length < from + n) on = Math.max(on, v)
      else after = Math.max(after, v)
      return headTile(a.motion).x === w.x + 96
    })
    expect(before).toBeGreaterThan(speed * 0.8)
    expect(on).toBeLessThan(speed * 0.6 + 0.4)
    expect(on).toBeGreaterThan(speed * 0.5)
    expect(after).toBeGreaterThan(speed * 0.8)
  })

  it('cudzy tor i cudzy pociąg dają zarobek właścicielowi, a napis przychodzi co jakiś czas', () => {
    const w = yard(70, [3, 66])
    const {g, p} = w
    const guest = g.join('olek')
    guest.level = 30
    guest.money = 1e6
    const b = buy(w, guest, w.stations[1]!, DIESEL)
    const rider = g.join('ela')
    g.put(rider, headTile(b.motion).x, w.y)
    g.do(rider, {t: 'wsiadz', train: b.id})
    g.do(guest, {t: 'zatrudnij', train: b.id, stops: w.stations.map(s => s.id)})
    // Budowniczy stoi na środku toru, a to się dobrze nie kończy
    g.put(p, w.x + 30, w.y - 2)
    // Pierwszy przejazd odkrywa mapę, a za to też są pieniądze
    g.run(40)
    const [mine, hers] = [p.money, rider.money]
    g.run(90)
    expect(p.money).toBeGreaterThan(mine + 10)
    expect(rider.money).toBeLessThan(hers)
    expect(hers - rider.money).toBeLessThan(40)
    expect(toasts(g, p).filter(s => s.includes('za twoje tory')).length).toBeGreaterThan(0)
    expect(toasts(g, p).filter(s => s.includes('za twoje tory')).length).toBeLessThan(6)
    expect(toasts(g, guest).some(s => s.includes('z biletów'))).toBe(true)
  })

  it('cud przy stacji ściąga turystów z daleka, a oni płacą więcej', () => {
    const w = yard(90, [3, 86])
    const {g, p} = w
    const [near, far] = w.stations as [Station, Station]
    far.town = null
    raise(g, p, 'blok', near).people = 120
    // Cuda natury dostarcza generator świata; tu wystarczy jeden, tuż za drugą stacją
    const sight = {x: far.x, y: far.y + 5, visitors: 30}
    Object.assign(g.world.gen, {
      sightsIn: (x0: number, y0: number, x1: number, y1: number) =>
        sight.x >= x0 && sight.x <= x1 && sight.y >= y0 && sight.y <= y1 ? [sight] : []
    })
    g.now += 60_000
    g.run(60)
    expect(Object.keys(near.waiting)).toContain(String(-far.id))
    expect(far.waiting[near.id]).toBeGreaterThan(0)
    const a = buy(w, p, near, DIESEL)
    g.do(p, {t: 'zatrudnij', train: a.id, stops: w.stations.map(s => s.id)})
    g.run(120)
    expect(a.earned).toBeGreaterThan(100)
    expect(p.stats.pasazerowie).toBeGreaterThan(5)
  })
})

it('mapa torów nie gubi się w długiej jeździe', () => {
  const w = yard(70, [3, 66])
  const {g, p} = w
  loop(w, w.x + 35)
  const a = buy(w, p, w.stations[0]!, DIESEL)
  g.do(p, {t: 'zatrudnij', train: a.id, stops: w.stations.map(s => s.id)})
  g.run(100)
  const under = g.game.track.under(a)
  expect([...g.game.track.on.keys()].sort()).toEqual([...under].sort())
  expect(under).toContain(tileKey(headTile(a.motion).x, headTile(a.motion).y))
})
