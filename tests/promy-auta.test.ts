import {describe, expect, it, vi} from 'vitest'
import {fleetOf, own} from '../src/server/sim/auta.ts'
import {podniesRampe} from '../src/server/sim/poklad.ts'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {dropStatek} from '../src/server/sim/statki.ts'
import {Store} from '../src/server/store.ts'
import type {Auto, Player, Statek, Station} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {type Dir, distance, DX, DY, opposite} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {footing} from '../src/shared/jazda.ts'
import {poseAt} from '../src/shared/motion.ts'
import {chodliwe, miejscaAut, wSwiecie, zeSwiata} from '../src/shared/poklady.ts'
import {dojazdDo} from '../src/shared/przystanki.ts'
import {gdzie, torOf} from '../src/shared/rejs.ts'
import {AUTO_ZA, RIDE_FEE} from '../src/shared/semafory.ts'
import {isWater} from '../src/shared/worldgen.ts'
import {touches} from '../src/shared/zegluga.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'

const MALUCH = 'maluch'

function auto(g: TestGame, p: Player, x: number, y: number, angle = 0): Auto {
  const a: Auto = {
    id: g.world.newId(),
    type: MALUCH,
    color: '#ffffff',
    plate: 'PRO MM1',
    owner: p.id,
    x,
    y,
    angle,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  return a
}

interface Przeprawa {
  g: TestGame
  p: Player
  a: Station
  b: Station
  s: Statek
}

/** Prom stoi przy pierwszej przystani z opuszczoną rampą, a kapitan zaraz ruszy */
function przeprawa(store = new Store(':memory:'), typ = 'prom'): Przeprawa {
  const {g, p, stacje} = linia(new TestGame(store, 5), 2, {seed: 5, typ}, 'woda-rampa')
  const [a, b] = stacje as [Station, Station]
  for (const o of [a, b]) {
    const d = dojazdDo(o)
    g.world.setTile('road', d.x, d.y, 1 << o.axis)
  }
  const s = statek(g, p, typ, a)
  zatrudnij(g, p, s, [a, b])
  g.run(3, () => g.world.rampy.all.has(s.id))
  expect(g.world.rampy.all.has(s.id)).toBe(true)
  return {g, p, a, b, s}
}

/** Jedzie prosto do celu, tak jak robi to przeglądarka: krótkimi krokami co takt */
function jedz(g: TestGame, p: Player, a: Auto, x: number, y: number): void {
  for (let i = 0; i < 400 && distance(a.x, a.y, x, y) > 0.05; i++) {
    const far = distance(a.x, a.y, x, y)
    const krok = Math.min(far, 0.12)
    const kat = Math.atan2(y - a.y, x - a.x)
    g.game.steer(p.id, a.x + Math.cos(kat) * krok, a.y + Math.sin(kat) * krok, kat, 1.2)
    g.run(0.1)
  }
  g.game.steer(p.id, a.x, a.y, a.angle, 0)
  expect(distance(a.x, a.y, x, y)).toBeLessThan(0.1)
}

const doPrzystani = (g: TestGame, s: Statek, id: number): boolean =>
  g.run(400, () => ruchOf(g.game).kursy.get(s.id)?.przy === id && g.world.rampy.all.has(s.id))

describe('auta na promie', () => {
  it('kierowca wjeżdża po rampie, płynie, wysiada na pokładzie, wraca do auta i zjeżdża na drugim brzegu', () => {
    const {g, p, a, b, s} = przeprawa()
    const gosc = g.join('ola')
    gosc.money = 10_000
    const d = dojazdDo(a)
    const m = auto(g, gosc, d.x + 0.5, d.y + 0.5)
    g.put(gosc, d.x, d.y)
    g.do(gosc, {t: 'wsiadz-auto', auto: m.id})
    // Kapitan nie odbije, dopóki auto jest w drodze przez rampę
    const {u, v} = miejscaAut(statekType('prom'))[1]!
    jedz(g, gosc, m, a.x + 0.5, a.y + 0.5)
    expect(doPrzystani(g, s, a.id)).toBe(true)
    const tu = wSwiecie(s, u, v)
    jedz(g, gosc, m, tu.x, tu.y)
    expect(m.prom).toBeUndefined()
    expect(g.run(60, () => m.prom !== undefined)).toBe(true)
    // Auto stoi względem promu w miejscu, choćby prom kręcił się w kółko
    const {u: pu, v: pv} = m.prom!
    const kasa = vi.spyOn(g.game, 'earn')
    g.run(5, () => {
      const at = wSwiecie(s, pu, pv)
      expect(distance(m.x, m.y, at.x, at.y)).toBeLessThan(1e-6)
      expect(distance(gosc.x, gosc.y, m.x, m.y)).toBeLessThan(1e-6)
    })
    // Na środku jeziora kierownica nic nie robi
    g.game.steer(gosc.id, m.x + 1, m.y, 0, 3)
    expect(distance(m.x, m.y, wSwiecie(s, pu, pv).x, wSwiecie(s, pu, pv).y)).toBeLessThan(1e-6)

    g.do(gosc, {t: 'wysiadz-auto'})
    expect(gosc).toMatchObject({auto: null, statek: s.id})
    const na = {...gosc.na!}
    expect(chodliwe(statekType('prom'), na.u, na.v)).toBe(true)
    g.run(0.5)
    g.game.walk(gosc.id, na.u, na.v > 0 ? na.v - 0.3 : na.v + 0.3, false)
    expect(Math.abs(gosc.na!.v - na.v)).toBeCloseTo(0.3)
    // Za burtę się nie wychodzi
    g.run(0.5)
    g.game.walk(gosc.id, na.u, 0.9, false)
    expect(gosc.na!.v).toBeLessThan(0.6)
    g.do(gosc, {t: 'wsiadz-auto', auto: m.id})
    expect(gosc).toMatchObject({auto: m.id, statek: null})

    expect(doPrzystani(g, s, b.id)).toBe(true)
    expect(m.prom).toBeUndefined()
    expect(
      g
        .events('dymek')
        .map(([, d]) => say(d.text))
        .join()
    ).toContain('Przeprawa z autem')

    const cena = Math.round(distance(a.x, a.y, b.x, b.y) * RIDE_FEE * AUTO_ZA)
    expect(cena).toBeGreaterThan(0)
    expect(kasa).toHaveBeenCalledWith(gosc, -cena, 'bilety')
    expect(kasa).toHaveBeenCalledWith(p, cena, 'bilety')
    const e = dojazdDo(b)
    jedz(g, gosc, m, b.x + 0.5, b.y + 0.5)
    jedz(g, gosc, m, e.x + 0.5, e.y + 0.5)
    expect(isWater(g.world.kind(Math.floor(m.x), Math.floor(m.y)))).toBe(false)
  })

  it('kto wysiadł z auta na pokładzie, płaci tylko za przeprawę, a pieszy obok niego za bilet', () => {
    const {g, a, b, s} = przeprawa()
    const [kierowca, pieszy] = [g.join('ola'), g.join('ela')]
    kierowca.money = pieszy.money = 10_000
    expect(doPrzystani(g, s, a.id)).toBe(true)
    const [auta, obok] = [miejscaAut(statekType('prom'))[1]!, miejscaAut(statekType('prom'))[4]!]
    const tu = wSwiecie(s, auta.u, auta.v)
    const m = auto(g, kierowca, tu.x, tu.y)
    g.put(kierowca, Math.floor(tu.x), Math.floor(tu.y))
    g.do(kierowca, {t: 'wsiadz-auto', auto: m.id})
    const tam = wSwiecie(s, obok.u, obok.v)
    g.game.teleport(pieszy, tam.x, tam.y)
    expect(g.run(60, () => m.prom !== undefined && !!pieszy.na)).toBe(true)
    g.do(kierowca, {t: 'wysiadz-auto'})
    const kasa = vi.spyOn(g.game, 'earn')
    expect(doPrzystani(g, s, b.id)).toBe(true)
    const pole = distance(a.x, a.y, b.x, b.y) * RIDE_FEE
    // Za odkrytą po drodze mapę przychodzą nagrody, a tu liczy się tylko to, co kto wydał
    const wydali = kasa.mock.calls.filter(([, ile]) => ile < 0).map(([kto, ile]) => [kto.name, ile])
    expect(wydali).toEqual([
      ['ola', -Math.round(pole * AUTO_ZA)],
      ['ela', -Math.round(pole)]
    ])
    expect(
      g
        .events('dymek')
        .map(([, d]) => say(d.text))
        .join()
    ).toContain('Bilet na prom')
  })

  it('auto, które stanęło na rampie, wstrzymuje prom tylko na chwilę', () => {
    const {g, p, a, s} = przeprawa()
    const kon = g.world.rampy.all.get(s.id)!.kon
    const at = wSwiecie(s, (statekType('prom').length / 2) * kon, 0)
    const m = auto(g, p, at.x, at.y, s.angle)
    g.put(p, a.x + DX[a.side], a.y + DY[a.side])
    g.do(p, {t: 'wsiadz-auto', auto: m.id})
    g.run(12)
    expect(ruchOf(g.game).kursy.get(s.id)!.rejs).toBeNull()
    expect(g.run(40, () => ruchOf(g.game).kursy.get(s.id)!.rejs !== null)).toBe(true)
    // Obsługa przestawia je na wolne miejsce, więc nie zostaje w powietrzu
    expect(m.prom).toBeDefined()
    const {od, do: az} = statekType('prom').poklad!
    expect(m.prom!.u).toBeGreaterThan(od + 0.2)
    expect(m.prom!.u).toBeLessThan(az - 0.2)
  })

  it('auto bez nikogo na pokładzie zostaje na brzegu', () => {
    const {g, p, s} = przeprawa()
    const at = wSwiecie(s, 0, 0)
    const m = auto(g, p, at.x, at.y)
    g.put(p, p.x + 40, p.y + 40)
    expect(g.run(60, () => ruchOf(g.game).kursy.get(s.id)!.rejs !== null)).toBe(true)
    expect(m.prom).toBeUndefined()
    expect(footing(g.world, m.x, m.y)).toBe('jedzie')
  })

  it('zerwane połączenie, restart i sprzedany prom nie wrzucają nikogo do wody', () => {
    const store = new Store(':memory:')
    const {g, a, b, s} = przeprawa(store)
    const gosc = g.join('ola')
    const m = auto(g, gosc, s.x, s.y)
    g.put(gosc, s.x - 0.5, s.y - 0.5)
    g.do(gosc, {t: 'wsiadz-auto', auto: m.id})
    expect(g.run(60, () => m.prom !== undefined)).toBe(true)
    // W połowie jeziora
    g.run(60, () => {
      const {rejs, type} = ruchOf(g.game).kursy.get(s.id)!
      return !!rejs && gdzie(rejs, type, g.game.time).s > torOf(rejs.tor).dlugosc * 0.4
    })
    g.game.leave(gosc.id)
    expect(m.prom).toMatchObject({statek: s.id})
    g.world.save()

    const znowu = new TestGame(store, 5)
    znowu.now = g.now
    znowu.join('ala')
    const po = znowu.world.autos.get(m.id)!
    const prom = znowu.world.statki.get(s.id)!
    expect(po.prom).toMatchObject({statek: s.id})
    const ola = znowu.join('ola')
    expect(ola.statek).toBe(s.id)
    znowu.run(0.5)
    const at = wSwiecie(prom, po.prom!.u, po.prom!.v)
    expect(distance(po.x, po.y, at.x, at.y)).toBeLessThan(1e-6)
    expect(distance(ola.x, ola.y, prom.x, prom.y)).toBeLessThan(statekType('prom').length)
    // Sprzedany w połowie drogi: auto stoi na brzegu, a pasażerkę odwozi szalupa
    dropStatek(znowu.game, prom)
    expect(po.prom).toBeUndefined()
    expect(footing(znowu.world, po.x, po.y)).toBe('jedzie')
    expect(ola.statek).toBeNull()
    expect(a.id).not.toBe(b.id)
  })

  it('pieszy wchodzi na prom przy pomoście jak na ląd, a w rejsie zostaje na pokładzie', () => {
    const {g, a, s} = przeprawa()
    const ola = g.join('ola')
    g.put(ola, a.x, a.y)
    expect(doPrzystani(g, s, a.id)).toBe(true)
    const cel = zeSwiata(s, a.x + 0.5, a.y + 0.5)
    for (let i = 1; i <= 20; i++) {
      const at = wSwiecie(s, cel.u * (1 - i / 25), cel.v * (1 - i / 25))
      g.game.walk(ola.id, at.x, at.y, true)
      g.run(0.1)
      expect(distance(ola.x, ola.y, at.x, at.y)).toBeLessThan(0.01)
    }
    expect(ola.statek).toBeNull()
    expect(g.run(60, () => ola.statek === s.id)).toBe(true)
    expect(ola.na).toBeDefined()
    g.run(3, () => expect(distance(ola.x, ola.y, s.x, s.y)).toBeLessThan(2))
  })

  it('auta mieszkańców zbierają się w kolejce, płyną i są głównym zarobkiem', () => {
    const {g, a, b, s} = przeprawa()
    const t = s.kurs!
    g.run(120)
    expect(Object.values({...a.wozy, ...b.wozy}).reduce((x, y) => x + y, 0) + (t.wozy ?? []).length).toBeGreaterThan(0)
    let najwiecej = 0
    g.run(500, () => {
      const n = (t.wozy ?? []).reduce((sum, w) => sum + w.count, 0)
      najwiecej = Math.max(najwiecej, n)
      expect(n).toBeLessThan(statekType(s.type).auta!)
      for (const o of [a, b]) expect(Object.values(o.wozy ?? {}).reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(8)
    })
    expect(najwiecej).toBeGreaterThan(2)
    expect(t.earned).toBeGreaterThan(200)
  })

  it.each(['przeprawa', 'flisak', 'prom', 'fiord', 'poducha', 'sniadaniecki', 'prom-morski'])(
    '%s na obu brzegach opuszcza rampę na pomost',
    typ => {
      const {g, stacje} = linia(new TestGame(new Store(':memory:'), 11), 2, {seed: 4, typ, daleko: 110}, 'woda-pomost')
      const p = g.join('ala')
      const s = statek(g, p, typ, stacje[0]!)
      zatrudnij(g, p, s, stacje)
      const type = statekType(typ)
      const rampy = new Set<number>()
      g.run(900, () => {
        const przy = ruchOf(g.game).kursy.get(s.id)?.przy
        if (przy != null && g.world.rampy.all.has(s.id)) rampy.add(przy)
        expect(touches(ruchOf(g.game).view, type, s).n).toBe(0)
        return rampy.size === 2
      })
      expect(rampy.size).toBe(2)
    }
  )

  it('autobus kończy trasę przed rampą: na prom nie wjeżdża i nikomu go nie wstrzymuje', () => {
    const {g, p, a, b, s} = przeprawa()
    const d = dojazdDo(a)
    const [wGlab, doWody] = [a.side, opposite(a.side)]
    const pole = (i: number): {x: number; y: number} => ({x: d.x + DX[wGlab] * i, y: d.y + DY[wGlab] * i})
    const KONIEC = 16
    for (let i = 0; i <= KONIEC; i++) {
      const {x, y} = pole(i)
      expect(g.world.blocked(x, y)).toBe(false)
      g.world.setTile('road', x, y, (i < KONIEC ? 1 << wGlab : 0) | (i ? 1 << doWody : 0))
    }
    const [x1, x2] = [0, 12].map(i => {
      const o: Station = {
        id: g.world.newId(),
        name: `Przystanek ${i}`,
        layer: 'bus',
        ...pole(i),
        axis: a.side,
        side: ((a.side + 2) % 8) as Dir,
        waski: true,
        level: 1,
        owner: p.id,
        town: null,
        waiting: {},
        cargo: {}
      }
      g.world.addStation(o)
      return o
    }) as [Station, Station]
    g.put(p, x1.x, x1.y)
    const t = g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: 'ikarus-280', station: x1.id}).id!)!
    g.do(p, {t: 'zatrudnij', train: t.id, stops: [x1.id, x2.id]})
    const [rejsy, kursy]: [number[], number[]] = [[], []]
    g.run(400, () => {
      const przy = ruchOf(g.game).kursy.get(s.id)?.przy
      if (przy != null && przy !== rejsy.at(-1)) rejsy.push(przy)
      if (t.status === 'stacja' && t.next !== kursy.at(-1)) kursy.push(t.next)
      for (let i = 0; i < 6; i++) {
        const q = poseAt(t.motion, i * 0.5)
        expect(g.world.najazd(Math.floor(q.x), Math.floor(q.y))).toBeUndefined()
      }
    })
    expect(kursy.length).toBeGreaterThan(6)
    expect(rejsy.length).toBeGreaterThan(6)
    expect(new Set(rejsy)).toEqual(new Set([a.id, b.id]))
  })

  it('podniesiona rampa to znowu woda', () => {
    const {g, s} = przeprawa()
    expect(footing(g.world, s.x, s.y)).toBe('jedzie')
    expect(g.game.canStand(s.x, s.y)).toBe(true)
    podniesRampe(g.game, s)
    expect(footing(g.world, s.x, s.y)).toBe('woda')
    expect(g.game.canStand(s.x, s.y)).toBe(false)
  })
})
