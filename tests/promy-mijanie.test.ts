import {beforeAll, describe, expect, it, vi} from 'vitest'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {armadaOf, mooringNear} from '../src/server/sim/statki.ts'
import type {Statek, Station} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {distance} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {hullGap} from '../src/shared/zegluga.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'

// Miejsca na boku i trasy liczą się na raty według prawdziwego zegara, a wynik ma być za każdym razem ten sam
beforeAll(() => void vi.spyOn(performance, 'now').mockReturnValue(0))

interface Wynik {
  type: string
  rejsy: number
  /** Najdłuższe czekanie w sekundach */
  czekal: number
  /** Ile razy zabrał go holownik */
  holownik: number
  /** Ile sekund czekał na kogoś, kto w tym czasie czekał na niego */
  nawzajem: number
  powody: Set<string>
}

interface Proba {
  seed: number
  jezioro?: boolean
  przystani?: number
  minut?: number
  /** Kurs każdego statku; domyślnie wszystkie przystanie po kolei */
  kurs?: (stacje: readonly Station[], i: number) => readonly Station[]
}

/** Kilka statków z kapitanem na tej samej wodzie przez kilkanaście minut gry */
function plywaja(
  typy: readonly string[],
  {seed, jezioro = true, przystani = 2, minut = 15, kurs = s => s}: Proba
): {out: Wynik[]; odstep: number} {
  const {g, p, stacje} = linia(new TestGame(undefined, seed), przystani, {seed, typ: typy[0]!, jezioro}, 'woda-rampa')
  const statki = typy.map((type, i): Statek => {
    const przy = stacje[i % przystani]!
    const at = mooringNear(g.game, {x: przy.x + 0.5, y: przy.y + 0.5}, statekType(type), 25)!
    const s = statek(g, p, type, przy)
    Object.assign(s, at)
    s.name = `${type} ${i}`
    zatrudnij(g, p, s, kurs(stacje, i))
    return s
  })
  const {kursy} = ruchOf(g.game)
  const out = typy.map((type): Wynik => ({type, rejsy: 0, czekal: 0, holownik: 0, nawzajem: 0, powody: new Set()}))
  const przedtem = statki.map(s => ({x: s.x, y: s.y, przy: null as number | null, od: g.now}))
  let odstep = Infinity
  g.run(minut * 60, () => {
    for (const [i, s] of statki.entries()) {
      const [k, w, byl] = [kursy.get(s.id)!, out[i]!, przedtem[i]!]
      if (distance(s.x, s.y, byl.x, byl.y) > 1.9) w.holownik++
      if (k.przy !== null && k.przy !== byl.przy) {
        w.rejsy++
        byl.przy = k.przy
      }
      if (s.v || distance(s.x, s.y, byl.x, byl.y) > 0.01) byl.od = g.now
      w.czekal = Math.max(w.czekal, (g.now - byl.od) / 1000)
      if (k.czekaNa !== null && kursy.get(k.czekaNa)?.czekaNa === s.id && !s.v) w.nawzajem += 0.1
      const powod = g.game.track.trip(s.kurs!).powod
      if (powod) w.powody.add(say(powod.text))
      Object.assign(byl, {x: s.x, y: s.y})
    }
    if (g.game.tick % 5) return
    for (const [i, a] of statki.entries())
      for (const b of statki.slice(i + 1))
        if (distance(a.x, a.y, b.x, b.y) < 12) odstep = Math.min(odstep, hullGap(statekType(a.type), a, statekType(b.type), b).gap)
  })
  expect(armadaOf(g.game).zKapitanem.size).toBe(typy.length)
  return {out, odstep}
}

const razy = (n: number, type: string): string[] => Array<string>(n).fill(type)
const pokaz = (out: readonly Wynik[]): string =>
  out
    .map(w => `${w.type}: ${w.rejsy} rejsów, czekał ${w.czekal.toFixed()} s, holownik ${w.holownik}, nawzajem ${w.nawzajem.toFixed()} s`)
    .join('\n')

describe('promy się mijają', () => {
  for (const [ile, rejsow] of [
    [2, 30],
    [3, 30],
    [5, 18]
  ] as const)
    it(`${ile} promy na jednej linii przez jezioro pływają na zmianę i nikt nikomu nie zagradza drogi`, () => {
      const {out, odstep} = plywaja(razy(ile, 'prom'), {seed: 5})
      for (const w of out) {
        expect(w.rejsy, pokaz(out)).toBeGreaterThanOrEqual(rejsow)
        expect(w.czekal, pokaz(out)).toBeLessThan(45)
        expect(w.holownik, pokaz(out)).toBeLessThanOrEqual(1)
        expect(w.nawzajem, pokaz(out)).toBeLessThan(5)
      }
      expect(odstep).toBeGreaterThan(0)
    })

  it('na wąskiej rzece dwa promy mijają się burta w burtę, a pięć ustawia się w kolejce obok toru', () => {
    const dwa = plywaja(razy(2, 'flisak'), {seed: 3, jezioro: false})
    for (const w of dwa.out) {
      expect(w.rejsy, pokaz(dwa.out)).toBeGreaterThanOrEqual(28)
      expect(w.czekal, pokaz(dwa.out)).toBeLessThan(10)
      expect(w.holownik).toBe(0)
    }
    expect(dwa.odstep).toBeGreaterThan(0)
    const piec = plywaja(razy(5, 'flisak'), {seed: 3, jezioro: false})
    for (const w of piec.out) {
      expect(w.rejsy, pokaz(piec.out)).toBeGreaterThanOrEqual(16)
      expect(w.czekal, pokaz(piec.out)).toBeLessThan(120)
    }
    expect(piec.odstep).toBeGreaterThan(0)
  })

  it('w przesmyku, w którym minąć się nie da, jeden schodzi na bok i mówi, na kogo czeka', () => {
    const {out, odstep} = plywaja(razy(2, 'prom'), {seed: 3, jezioro: false})
    for (const w of out) {
      expect(w.rejsy, pokaz(out)).toBeGreaterThanOrEqual(18)
      expect(w.czekal, pokaz(out)).toBeLessThan(90)
    }
    expect(odstep).toBeGreaterThan(0)
    expect(out.flatMap(w => [...w.powody]).join()).toMatch(/prom \d/)
  })

  it('statki różnej wielkości, także z towarem, dzielą się jedną przystanią', () => {
    const typy = ['flisak', 'tramwaj-wodny', 'przeprawa', 'barka']
    // Pierwsza przystań jest wspólna, a druga u każdego inna
    const {out, odstep} = plywaja(typy, {seed: 21, jezioro: false, przystani: 3, kurs: (s, i) => [s[0]!, s[1 + (i % 2)]!]})
    for (const w of out) {
      expect(w.rejsy, pokaz(out)).toBeGreaterThanOrEqual(8)
      expect(w.czekal, pokaz(out)).toBeLessThan(150)
    }
    expect(odstep).toBeGreaterThan(0)
  })
})
