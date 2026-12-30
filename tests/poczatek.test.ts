import {describe, expect, it} from 'vitest'
import {onTheWay} from './poczatek.ts'
import {lineOf, shownLine} from '../src/server/do/pierwsza.ts'
import {Store} from '../src/server/store.ts'
import {fare} from '../src/shared/balance.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {distance} from '../src/shared/geo.ts'
import {FIRST_RAILS, goalAt, GOALS} from '../src/shared/goals.ts'
import {mergeCost} from '../src/shared/miasta.ts'
import {checkTrack} from '../src/shared/rail.ts'
import {TestGame} from './pomoc.ts'

describe('dwa miejsca na przystanki', () => {
  it('każda wieś w okolicy ma sensowną sąsiadkę, a tor między nimi da się położyć', () => {
    let villages = 0
    let own = 0
    for (const seed of [1, 2, 7, 2026]) {
      const g = new TestGame(new Store(':memory:'), seed)
      const p = g.join('ala')
      // Postać sprzed wersji 0.5 nie ma swoich dwóch wsi, więc plan zależy od tego, gdzie stoi
      delete p.start
      p.goal = goalAt('przystanek')
      for (const v of g.world.gen.villagesIn(-320, -320, 320, 320).slice(0, 30)) {
        g.put(p, v.x, v.y)
        const line = lineOf(g.game, p, true)
        const where = `ziarno ${seed}, wieś ${v.x},${v.y}`
        if (!line) throw new Error(`${where}: nie ma dokąd jechać`)
        villages++
        const far = distance(line.a.x, line.a.y, line.b.x, line.b.y)
        expect(far, where).toBeGreaterThanOrEqual(34)
        expect(far, where).toBeLessThan(100)
        expect(line.a.town, where).not.toBe(line.b.town)
        expect(line.a.cost + line.b.cost, where).toBeLessThan(1500)
        const path = line.path.map(([x, y]) => ({x, y}))
        expect(checkTrack(g.world, 'rail', path, {tunnels: false}).error, where).toBeNull()
        for (const stop of [line.a, line.b])
          expect(
            path.some(q => q.x === stop.x && q.y === stop.y),
            where
          ).toBe(true)
        if (line.a.town !== g.world.townNear(v.x, v.y)?.name) continue
        own++
        // Podejście do znacznika niczego nie zmienia: strzałka nie może nagle pokazać innej wsi
        g.put(p, line.a.x + 2, line.a.y + 2)
        if (villages % 4 === 0) expect(lineOf(g.game, p, true), where).toEqual(line)
      }
    }
    expect(villages).toBeGreaterThan(100)
    // Zaczyna się u siebie, chyba że z wsi nie da się wyjechać bez mostu albo tunelu
    expect(own / villages).toBeGreaterThan(0.95)
  }, 60_000)

  it('kto staje przed celem, dostaje plan w parę sekund, a starzy gracze z tej samej wsi ten sam', () => {
    const g = new TestGame(new Store(':memory:'), 2026)
    const {x, y} = g.world.towns.get(g.world.spawnTown!)!
    const people = ['ala', 'ola', 'ela'].map(name => {
      const p = g.game.join(name, {name, look: null})
      delete p.start
      delete p.trasa
      g.put(p, x, y)
      g.game.enter(p)
      return p
    })
    for (const p of people) {
      p.money = 0
      g.game.bump(p, 'znaleziska', GOALS[0]!.count)
      expect(GOALS[p.goal]!.id).toBe('pierwszy-tor')
    }
    // Szukanie dzieli się na takty, więc plan nie wstrzymuje całego świata
    g.run(20, () => people.every(p => shownLine(p) !== null))
    const [first] = people.map(p => shownLine(p))
    expect(first).toBeTruthy()
    for (const p of people) expect(shownLine(p)).toBe(first)
    expect(g.sent.some(s => s.to === `gracz:${people[0]!.id}` && JSON.stringify(s.event).includes('"trasa":{'))).toBe(true)

    // Pierwsza osoba zajęła miejsce, więc pozostałym strzałka musi pokazać inne
    const [ala, ola] = people as [(typeof people)[0] & object, (typeof people)[0] & object]
    ala.money = 1e5
    g.put(ala, first!.a.x, first!.a.y + 1)
    g.do(ala, {t: 'stacja', layer: 'rail', x: first!.a.x, y: first!.a.y, axis: first!.a.axis})
    g.run(20)
    expect(shownLine(ola)).toBeTruthy()
    expect([shownLine(ola)!.a.x, shownLine(ola)!.a.y]).not.toEqual([first!.a.x, first!.a.y])
  }, 30_000)

  it('plan czeka gotowy na każdego z wielu nowych naraz i przeżywa restart serwera', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store, 2026)
    const people = Array.from({length: 50}, (_, i) => g.join(`nowy ${i}`))
    g.run(30)
    for (const p of people) {
      expect(shownLine(p), 'przed celem niczego nie widać').toBeNull()
      g.game.bump(p, 'znaleziska', GOALS[0]!.count)
      expect(shownLine(p), 'od pierwszej chwili przy celu').toBeTruthy()
    }
    const plan = shownLine(people[0]!)
    g.world.save()
    const back = new TestGame(store, 2026).join('nowy 0')
    expect(shownLine(back)).toEqual(plan)
  }, 60_000)

  it('pierwsze szyny i pierwszy przystanek opłaca gmina, a plan drogi do sąsiadów zostaje ten sam', () => {
    for (const seed of [1, 7, 8, 99, 2026]) {
      const g = new TestGame(new Store(':memory:'), seed)
      const p = g.join('ala')
      p.money = 0
      g.run(30)
      g.game.bump(p, 'znaleziska', GOALS[0]!.count)
      const {a, b, path} = shownLine(p)!
      g.put(p, path[4]![0], path[4]![1] + 1)
      g.do(p, {t: 'tor', layer: 'rail', path: path.slice(0, FIRST_RAILS)})
      expect(GOALS[p.goal]!.id, `ziarno ${seed}`).toBe('przystanek')
      expect(shownLine(p)).toMatchObject({path})
      g.put(p, a.x, a.y + 1)
      g.do(p, {t: 'stacja', layer: 'rail', x: a.x, y: a.y, axis: a.axis})
      // Kram i gacie nie potrzebują planu, ale on dalej czeka, bo pierwsze szyny już tamtędy idą
      expect(shownLine(p)).toBeNull()
      p.goal = goalAt('drugi')
      expect(lineOf(g.game, p), `ziarno ${seed}`).toMatchObject({a: {x: a.x, y: a.y, cost: 0}, b: {x: b.x, y: b.y}, path})
    }
  }, 60_000)
})

describe('od zera do pierwszego pociągu', () => {
  const minutes: number[] = []
  const rails: number[] = []
  // Pora roku zmienia to, co leży w trawie, a zimą leży najmniej
  it.each([
    [1, 0],
    [7, 1],
    [2026, 2],
    [5, 3],
    [88, 3],
    [12, 0]
  ])(
    'spokojna gra bez grosza na start, ziarno %i, pora roku %i',
    (seed, season) => {
      const {log, at, waited} = onTheWay(seed, season * SEASON_MS)
      if (process.env.GADAJ) console.log(log.join('\n'))
      // Gra jest o kolei, więc pierwsze szyny leżą, zanim ktoś zdąży się znudzić. Człowiek potrzebuje na to ze dwa razy więcej czasu.
      expect(at['pierwszy-tor'], log.join('\n')).toBeLessThan(2)
      // Na bogatej łące wiosną idzie szybciej, ale nigdy tak, żeby pociąg spadł z nieba
      expect(at.pasazerowie, log.join('\n')).toBeGreaterThan(4)
      expect(at.pasazerowie, log.join('\n')).toBeLessThan(14)
      // Nikt nie stoi bez celu dłużej niż parę minut
      expect(waited, log.join('\n')).toBeLessThan(6)
      minutes.push(at.pasazerowie!)
      rails.push(at['pierwszy-tor']!)
    },
    60_000
  )

  it('przeciętnie szyny leżą po minucie, a pierwszy pociąg wiezie ludzi przed dziesiątą', () => {
    expect(minutes).toHaveLength(6)
    const mean = (all: number[]): number => all.reduce((a, b) => a + b, 0) / all.length
    expect(mean(rails), rails.map(m => m.toFixed(1)).join(' ')).toBeLessThan(1.3)
    expect(mean(minutes), minutes.map(m => m.toFixed(1)).join(' ')).toBeGreaterThan(5)
    expect(mean(minutes), minutes.map(m => m.toFixed(1)).join(' ')).toBeLessThan(10)
  })

  it('na połączenie miejscowości zbiera się od kwadransa do godziny, tym czym się wtedy jeździ', () => {
    // Pociąg w połowie pełny, w kółko między przystankami oddalonymi o tyle, co sąsiednie wsie
    const income = (id: string, far: number): number => {
      const {seats, speed, comfort} = vehicle(id)
      return ((seats! / 2) * fare(far, comfort!) * 60) / (far / speed + 12)
    }
    for (const [people, id, far] of [
      [60, 'sa103', 44],
      [200, 'sa108', 44],
      [800, 'en71', 80],
      [3000, 'en76', 150]
    ] as const) {
      const minutes = mergeCost(people) / income(id, far)
      expect(minutes, `${people} mieszkańców`).toBeGreaterThan(14)
      expect(minutes, `${people} mieszkańców`).toBeLessThan(60)
    }
  })
})
