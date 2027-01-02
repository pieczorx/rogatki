import {describe, expect, it} from 'vitest'
import type {Train} from '../src/server/types.ts'
import {placeCow} from '../src/server/sim/crossings.ts'
import {tileKey} from '../src/shared/geo.ts'
import {poseAt} from '../src/shared/motion.ts'
import {dajMaterialy, dokoncz} from './pomoc.ts'
import {ulice, type Ulice} from './ulice.ts'

const AT = (t: Train): {x: number; y: number; angle: number} => poseAt(t.motion)

describe('wiadukt nad torami', () => {
  /** Ulica z wiaduktem nad torem w x = 26, a na torze pociąg, który tylko stoi i zajmuje przejazd */
  function podWiaduktem(): Ulice & {t: Train; przejazd: number} {
    const m = ulice(60)
    const {g, p} = m
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    g.put(p, 26, 20)
    g.do(p, {t: 'tor', layer: 'rail', path: Array.from({length: 40}, (_, i) => [26, i])})
    for (let i = 0; i < 4; i++) g.do(p, {t: 'ulepsz-przejazd', x: 26, y: 20})
    const przejazd = tileKey(26, 20)
    expect(g.world.crossings.get(przejazd)?.category).toBe('W')
    const [a, b] = [m.przystanek(12, 20, 2, 4), m.przystanek(40, 20, 2, 4)]
    const t = m.autobus('solaris-12', a)
    m.kurs(t, a, b)
    return {...m, t, przejazd}
  }

  it('autobus przejeżdża górą bez czekania, gdy dołem jedzie pociąg', () => {
    const {g, p, t, przejazd} = podWiaduktem()
    const stacje = [2, 37].map(y => {
      g.put(p, 26, y)
      return g.do(p, {t: 'stacja', layer: 'rail', x: 26, y}).id!
    })
    g.put(p, 26, 2)
    const train = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: 'sa109', station: stacje[0]!}).id!)!
    g.do(p, {t: 'zatrudnij', train: train.id, stops: stacje})
    let dolem = 0
    let gora = 0
    g.run(300, () => {
      if (g.game.track.on.get(przejazd)?.length) dolem++
      const {x} = AT(t)
      if (Math.abs(x - 26.5) < 1) gora++
      // Ani szlabanu, ani czekania na miejsce za torami
      expect(t.status, `${x}`).not.toBe('czerwone')
      if (x > 22 && x < 31) expect(t.motion.v, `${x}`).toBeGreaterThan(1)
    })
    expect(dolem).toBeGreaterThan(20)
    expect(gora).toBeGreaterThan(10)
  })

  it('krowa pod wiaduktem też nikogo na górze nie zatrzymuje', () => {
    const {g, p, t} = podWiaduktem()
    placeCow(g.game, p, 26, 20)
    // Krowa jest głucha i cierpliwa, więc samo trąbienie nic by tu nie dało
    for (const o of g.world.obstacles.values()) Object.assign(o, {until: Infinity, nerve: 1e9})
    const minal = g.run(40, () => {
      const {x} = AT(t)
      if (x > 22) expect(t.motion.v, `${x}`).toBeGreaterThan(1)
      return x > 30
    })
    expect(minal).toBe(true)
  })
})

describe('wyjazd z zajezdni', () => {
  it('skręcanie kierownicą na placu nie gubi jedynego wyjazdu', () => {
    const m = ulice(60)
    m.ulica({x: 2, y: 20}, {x: 50, y: 20})
    m.g.put(m.p, 20, 20)
    dajMaterialy(m.g, m.p, 'zajezdnia-autobusowa')
    const {id} = m.g.do(m.p, {t: 'budynek', type: 'zajezdnia-autobusowa', x: 18, y: 16, turn: 0})
    dokoncz(m.g)
    const b = m.g.world.buildings.get(id!)!
    m.g.put(m.p, b.x + 1, 20)
    const t = m.g.world.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: 'ikarus-260', depot: b.id}).id!)!
    m.g.do(m.p, {t: 'wsiadz', train: t.id})
    for (const steer of [1, 0, -1, 0] as const) {
      m.g.game.drive(m.p.id, {throttle: 0, steer})
      m.g.run(0.3)
      expect(t.motion.szlak!.odc.length).toBe(2)
    }
    m.g.game.drive(m.p.id, {throttle: 1, steer: 0})
    m.g.run(12)
    expect(m.g.world.mapa.pod(AT(t).x, AT(t).y)).not.toBeNull()
    expect(Math.abs(AT(t).y - 20.5)).toBeLessThan(0.4)
  })
})
