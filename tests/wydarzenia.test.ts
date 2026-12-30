import {say} from '../src/shared/i18n/tlumacz.ts'
import {describe, expect, it} from 'vitest'
import {bonus} from '../src/server/sim/events.ts'
import {DAY_MS, weatherAt} from '../src/shared/climate.ts'
import {
  type EventKind,
  EVENTS,
  nextPlan,
  PIGEON_HEAR,
  PIGEONS,
  PIGEONS_A_SHOUT,
  planFor,
  planNow,
  poWszystkim,
  weatherNow
} from '../src/shared/events.ts'
import {tileKey} from '../src/shared/geo.ts'
import {bump} from '../src/server/sim/crossings.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const START = 1_800_000_000_000
const dayOf = (kind: EventKind): number => {
  let day = START / DAY_MS
  while (planFor(day).kind !== kind) day++
  return day
}
/** Gra na dwie sekundy przed końcem zapowiedzi, z linią i dwiema stacjami */
function before(kind: EventKind) {
  const g = new TestGame()
  const p = g.join('ala')
  const line = firstLine(g, p)
  g.put(p, line.a.x, line.a.y)
  g.now = planFor(dayOf(kind)).from - 50_000
  g.run(1.1)
  return {g, p, line}
}

describe('kalendarz wydarzeń', () => {
  it('codziennie coś innego, a w roku jest wszystko', () => {
    const kinds = new Set<EventKind>()
    for (let day = START / DAY_MS; day < START / DAY_MS + 24; day++) {
      const plan = planFor(day)
      kinds.add(plan.kind)
      expect(plan.until).toBeGreaterThan(plan.from)
      expect(Math.floor(plan.until / DAY_MS)).toBe(day)
      expect(planNow(plan.from + 1000)?.id).toBe(day)
      expect(nextPlan(plan.until + 1).id).toBe(day + 1)
    }
    expect([...kinds].sort()).toEqual(Object.keys(EVENTS).sort())
  })

  it('zamieć stulecia zmienia pogodę wszystkim tak samo', () => {
    const plan = planFor(dayOf('stulecia'))
    const middle = (plan.from + plan.until) / 2
    expect(weatherNow(middle).snowfall).toBeCloseTo(1)
    expect(weatherNow(plan.until + 1)).toEqual(weatherAt(plan.until + 1))
  })
})

describe('wydarzenia', () => {
  it('festyn zapowiada megafon, ma miejsce i podwaja bilety', () => {
    const {g, p} = before('festyn')
    const event = g.game.event!
    expect(event.kind).toBe('festyn')
    expect(g.events('megafon').some(e => say(e[1]).includes(event.place))).toBe(true)
    expect(bonus(g.game, p.id, event.town, false)).toBe(1)
    g.run(51)
    expect(bonus(g.game, p.id, event.town, false)).toBe(2)
    expect(bonus(g.game, p.id, -5, false)).toBe(1)
    g.now = event.until
    g.run(1.1)
    expect(g.game.event).toBeNull()
  })

  it('gołębie zwalniają pociąg, dopóki ktoś ich nie przekona', () => {
    const {g, p, line} = before('golebie')
    g.run(51)
    const event = g.game.event!
    expect(event.left).toBe(PIGEONS)
    const t = buyFirst(g, p, line)
    g.put(p, event.x, event.y)
    const money = p.money
    for (let i = 0; i < PIGEONS / PIGEONS_A_SHOUT; i++) {
      expect(poWszystkim(event)).toBe(false)
      g.do(p, {t: 'krzyknij'})
      g.run(0.2)
    }
    expect(event.left).toBe(0)
    expect(poWszystkim(event)).toBe(true)
    expect(p.stats.golebie).toBe(PIGEONS)
    expect(p.money).toBeGreaterThanOrEqual(money + 200)
    expect(t.motion.v).toBe(0)
  })

  it('gołębie słyszą krzyk z tylu pól, z ilu gra go podpowiada, a komuś dalej gra mówi, dokąd podejść', () => {
    const {g, p, line} = before('golebie')
    g.run(51)
    const event = g.game.event!
    g.put(p, event.x + PIGEON_HEAR - 1, event.y)
    g.do(p, {t: 'krzyknij'})
    expect(event.left).toBe(PIGEONS - PIGEONS_A_SHOUT)
    g.put(p, event.x + 25, event.y)
    g.run(1)
    g.do(p, {t: 'krzyknij'})
    expect(event.left).toBe(PIGEONS - PIGEONS_A_SHOUT)
    expect(g.events('dymek').some(e => say(e[1].text).includes(event.place))).toBe(true)
    // Auto w korku obok kiedyś zabierało krzyk dla siebie i gołębie siedziały dalej
    const {x, y} = line.path[2]!
    g.world.addCrossing({x, y, category: 'D', sign: false, owner: p.id, accidents: 0})
    g.world.obstacles.set(tileKey(x, y), {x, y, kind: 'auto', variant: 1, nerve: 9, until: g.now + 60_000, by: null})
    event.x = x
    event.y = y
    g.put(p, x + 1, y)
    g.run(1)
    g.do(p, {t: 'krzyknij'})
    expect(event.left).toBeLessThan(PIGEONS - PIGEONS_A_SHOUT)
  })

  it('w Dzień Bez Opóźnień wypadek zabiera dodatek', () => {
    const {g, p, line} = before('punktualnie')
    g.run(51)
    expect(bonus(g.game, p.id, null, false)).toBe(1.5)
    const t = buyFirst(g, p, line)
    bump(g.game, t, {x: line.path[2]!.x, y: line.path[2]!.y, kind: 'auto', variant: 1, nerve: 1, until: 0, by: null})
    expect(bonus(g.game, p.id, null, false)).toBe(1)
  })

  it('przy drugim wypadku w tym samym miejscu rachunek mówi, gdzie to jest i ile kosztuje lepszy przejazd', () => {
    const {g, p, line} = before('punktualnie')
    const t = buyFirst(g, p, line)
    const {x, y} = line.path[2]!
    g.world.addCrossing({x, y, category: 'D', sign: false, owner: p.id, accidents: 0})
    const dymki = () =>
      g
        .events('dymek')
        .map(e => say(e[1].text))
        .filter(s => s.includes('na przejeździe'))
    const auto = () => bump(g.game, t, {x, y, kind: 'auto', variant: 1, nerve: 1, until: 0, by: null})
    auto()
    expect(dymki().at(-1)).not.toContain('lepszy przejazd')
    auto()
    expect(dymki().at(-1)).toContain(`2. auto na przejeździe ${x}, ${y}.`)
    expect(dymki().at(-1)).toContain('lepszy przejazd kosztuje 300')
  })

  it('zlot podwaja zarobek parowozów, a kometa doświadczenie', () => {
    const zlot = before('zlot')
    zlot.g.run(51)
    expect(bonus(zlot.g.game, zlot.p.id, null, true)).toBe(2)
    expect(bonus(zlot.g.game, zlot.p.id, null, false)).toBe(1)
    const {g, p} = before('kometa')
    g.run(51)
    const xp = p.xp
    g.game.experience(p, 10)
    expect(p.xp).toBe(xp + 20)
  })
})
