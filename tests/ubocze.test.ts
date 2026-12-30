import {describe, expect, it} from 'vitest'
import {fleetOf, getIn, own, parkAt} from '../src/server/sim/auta.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {stationOf} from '../src/server/sim/passengers.ts'
import {przestaw} from '../src/server/sim/tramwaje.ts'
import {naUboczu} from '../src/server/sim/ubocze.ts'
import type {Auto, Train} from '../src/server/types.ts'
import {footing} from '../src/shared/jazda.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {poseAt} from '../src/shared/motion.ts'
import {rzut} from '../src/shared/pasy.ts'
import {ulice, type Ulice} from './ulice.ts'

function zostaw(m: Ulice, x: number, y: number, angle = 0, type = 'maluch'): Auto {
  const a: Auto = {
    id: m.g.world.newId(),
    type,
    color: '#c33',
    plate: 'ZA WADA',
    owner: m.p.id,
    x,
    y,
    angle,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  m.g.world.addAuto(a)
  own(fleetOf(m.g.game), a)
  return a
}

const komunikaty = (m: Ulice): string[] =>
  m.g.sent.flatMap(s => (s.event[0] === 'dymek' ? [say(s.event[1].text)] : [])).filter(t => /twoje auto/.test(t))

/** Najmniejsza odległość środka auta od osi któregokolwiek pasa w okolicy */
function odPasa(m: Ulice, a: Auto): number {
  let near = Infinity
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      for (const p of m.g.world.mapa.na(Math.floor(a.x) + dx, Math.floor(a.y) + dy))
        for (const o of p.odcinki) near = Math.min(near, Math.abs(rzut(o.linia, a.x, a.y)?.bok ?? Infinity))
  return near
}

describe('auto, które zagradza drogę autobusowi', () => {
  // Miejsca, z których auto dawniej wracało na ten sam pas, a autobus stał, dopóki ktoś nie odjechał autem
  for (const [nazwa, przekroj, x, y] of [
    ['na jednym pasie w każdą stronę z pasem środkowym', 3, 40.09, 10.78],
    ['na alei', 4, 44.8, 10.68],
    ['na szerokiej z wysepką', 7, 43.09, 10.15],
    ['na alei z buspasem', 9, 40.07, 11.38]
  ] as const)
    it(`${nazwa} pasażerowie odstawiają raz i na dobre`, () => {
      const m = ulice(50)
      m.ulica({x: 2, y: 10}, {x: 44, y: 10}, przekroj)
      const [a, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 10, 2, 4)]
      const t = m.autobus('solaris-12', a)
      m.kurs(t, a, b)
      const auto = zostaw(m, x, y)
      let kursy = 0
      let next = t.next
      m.g.run(150, () => {
        if (t.next === next) return
        next = t.next
        kursy++
      })
      expect(kursy).toBeGreaterThan(3)
      expect(komunikaty(m)).toHaveLength(1)
      expect(Math.hypot(auto.x - x, auto.y - y)).toBeGreaterThan(0.25)
      expect(odPasa(m, auto)).toBeGreaterThan(0.27)
    })

  it('z końca skosu trafia na pobocze, a nie na środek zakrętu', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 10}, {x: 12, y: 10})
    m.ulica({x: 12, y: 10}, {x: 24, y: 22})
    m.ulica({x: 24, y: 22}, {x: 44, y: 22})
    const [a, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(40, 22, 2, 4)]
    const t = m.autobus('solaris-12', a)
    m.kurs(t, a, b)
    const auto = zostaw(m, 22.91, 21.11, Math.PI / 4)
    expect(m.g.run(60, () => t.next === 0)).toBe(true)
    expect(komunikaty(m)).toHaveLength(1)
    expect(odPasa(m, auto)).toBeGreaterThan(0.27)
  })

  it('zatoka przystanku też jest drogą autobusu', () => {
    for (const x of [22.5, 23.5, 24.5]) {
      const m = ulice(50)
      m.ulica({x: 2, y: 10}, {x: 44, y: 10})
      const [a, zatoka] = [m.przystanek(6, 10, 2, 4), m.przystanek(24, 10, 2, 4, 'bus-zatoka')]
      const t = m.autobus('solaris-12', a)
      m.kurs(t, a, zatoka)
      // Na chodniku przy zwykłej ulicy nikomu by nie zawadzało, a tu stoi na samym środku zatoki
      const auto = zostaw(m, x, 10.93)
      let otarl = Infinity
      const done = m.g.run(60, () => {
        otarl = Math.min(otarl, ...osPojazdu(t).map(q => Math.hypot(q.x - auto.x, q.y - auto.y)))
        return t.motion.v === 0 && stationOf(m.g.game, t) === zatoka && Math.abs(poseAt(t.motion).y - 11) < 0.05
      })
      expect(done, `auto w ${x}`).toBe(true)
      expect(otarl, `auto w ${x}`).toBeGreaterThan(0.24)
      expect(komunikaty(m).length).toBeLessThan(2)
    }
  })

  it('ani jeden, ani drugi kierunek, ani tramwaj nie mają o co zahaczyć, a auto stoi na wolnym miejscu', () => {
    const m = ulice(60)
    const {g, p} = m
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    g.put(p, 20, 20)
    g.do(p, {t: 'tor', layer: 'tram', path: Array.from({length: 29}, (_, i) => [8 + i, 20])})
    const [a, b] = [zostaw(m, 20.5, 20.64), zostaw(m, 20.5, 20.36, Math.PI)]
    for (const [n, one] of [a, b].entries()) {
      expect(przestaw(g.game, one)).toBe(true)
      expect(Math.abs(one.y - 20.5), `${n}`).toBeGreaterThan(0.4)
      expect(odPasa(m, one)).toBeGreaterThan(0.27)
      expect(footing(g.world, one.x, one.y)).toBe('jedzie')
    }
    // Drugie nie wjeżdża w pierwsze
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.35)
  })

  it('ciężarówka i autobus z naprzeciwka też przejadą, choćby obok stały domy', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    const {world} = m.g
    const real = world.blocked
    // Ściany po obu stronach ulicy, a wolne miejsce dopiero kilka pól dalej
    world.blocked = (x, y) => real(x, y) || ((y === 19 || y === 21) && x < 27)
    const auto = zostaw(m, 20.5, 20.64, 0, 'tirowicz')
    const spot = naUboczu(m.g.game, auto)!
    expect(spot).not.toBeNull()
    expect(footing(world, spot.x, spot.y)).toBe('jedzie')
    parkAt(m.g.game, auto, spot)
    expect(odPasa(m, auto)).toBeGreaterThan(0.27)
  })

  it('widzą to wszyscy, a kierowca nie cofa auta wiadomością sprzed chwili', () => {
    const m = ulice(50)
    m.ulica({x: 2, y: 10}, {x: 44, y: 10})
    const {g, p} = m
    const auto = zostaw(m, 20.5, 10.64)
    g.put(p, 20, 10)
    getIn(g.game, p, auto)
    g.run(2)
    g.sent.length = 0
    const stare = {x: auto.x, y: auto.y}
    expect(przestaw(g.game, auto)).toBe(true)
    const nowe = {x: auto.x, y: auto.y}
    // Przeglądarka jeszcze nie wie i dalej przysyła to, co ma na ekranie
    g.game.steer(p.id, stare.x + 0.02, stare.y, 0, 0.4)
    expect([auto.x, auto.y]).toEqual([nowe.x, nowe.y])
    g.run(0.1)
    const info = g.events('auta').flatMap(e => e[1])
    expect(info.findLast(i => i.id === auto.id)).toMatchObject(nowe)
    expect(g.events('ja').at(-1)![1]).toMatchObject(nowe)
    expect([p.x, p.y]).toEqual([nowe.x, nowe.y])
    // Kiedy już wie, jedzie dalej z nowego miejsca
    g.run(0.3)
    g.game.steer(p.id, nowe.x + 0.1, nowe.y, 0, 0.5)
    expect(auto.x).toBeCloseTo(nowe.x + 0.1, 3)
  })

  it('kto siedzi w środku i się zagapił, tego autobus w końcu mija', () => {
    const m = ulice(50)
    m.ulica({x: 2, y: 10}, {x: 44, y: 10})
    const [a, b] = [m.przystanek(6, 10, 2, 4), m.przystanek(24, 10, 2, 4)]
    const t: Train = m.autobus('solaris-12', a)
    m.kurs(t, a, b)
    const auto = zostaw(m, 24.4, 10.64)
    const gapa = m.g.join('gapa')
    m.g.put(gapa, 24, 10)
    getIn(m.g.game, gapa, auto)
    expect(m.g.run(80, () => t.next === 0)).toBe(true)
    expect(auto.driver).toEqual({kind: 'gracz', id: gapa.id})
  })
})
