import {describe, expect, it} from 'vitest'
import {NAJDLUZEJ_MS, utknalZa} from '../src/server/sim/odstepy.ts'
import type {Station, Train} from '../src/server/types.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {Plac} from './plac.ts'
import type {TestGame} from './pomoc.ts'
import {type Ulice, ulice} from './ulice.ts'

interface Ruch {
  /** Ile minęło od odjazdu innego pojazdu tej linii z tego samego przystanku w tę samą stronę, w sekundach */
  przerwy: number[]
  /** Najdłuższy postój na przystanku */
  postoj: number
  powody: Set<string>
  zarobek: number
}

interface Opcje {
  /** Ten sam świat bez pilnowania odstępów */
  bez?: boolean
  co?: () => void
}
function jazda(g: TestGame, pojazdy: readonly Train[], sekund: number, {bez = false, co}: Opcje = {}): Ruch {
  const byl = new Map(pojazdy.map(t => [t, {status: t.status, od: g.game.time}]))
  const ostatni = new Map<string, {t: Train; kiedy: number}>()
  const out: Ruch = {przerwy: [], postoj: 0, powody: new Set(), zarobek: 0}
  g.run(sekund, () => {
    for (const t of pojazdy) {
      const trip = g.game.track.trip(t)
      if (bez) trip.postoj = null
      if (trip.powod) out.powody.add(say(trip.powod.text))
      const b = byl.get(t)!
      if (b.status === t.status) continue
      if (b.status === 'stacja' && t.status === 'jazda') {
        out.postoj = Math.max(out.postoj, g.game.time - b.od)
        const key = `${t.stops[t.next]} ${t.wstecz}`
        const przed = ostatni.get(key)
        if (przed && przed.t !== t) out.przerwy.push((g.game.time - przed.kiedy) / 1000)
        ostatni.set(key, {t, kiedy: g.game.time})
      }
      byl.set(t, {status: t.status, od: g.game.time})
    }
    co?.()
  })
  return {...out, zarobek: pojazdy.reduce((sum, t) => sum + t.earned, 0)}
}

/** Co `s` sekund na każdym przystanku przybywa po jednej osobie do każdego innego */
const chetni = (g: TestGame, stops: readonly Station[], s: number) => (): void => {
  if (g.game.tick % (s * 10)) return
  for (const a of stops) for (const b of stops) if (a !== b) a.waiting[b.id] = (a.waiting[b.id] ?? 0) + 1
}
const najmniej = (przerwy: readonly number[]): number => Math.min(...przerwy.slice(-20))

function autobusy(ile: number, type = 'bus-zatoka'): Ulice & {stops: Station[]; pojazdy: Train[]} {
  const m = ulice(160)
  m.ulica({x: 2, y: 20}, {x: 150, y: 20})
  const stops = [10, 45, 80, 115, 145].map(x => m.przystanek(x, 20, 2, 4, type))
  const pojazdy = Array.from({length: ile}, () => m.autobus('solaris-12', stops[0]!))
  for (const t of pojazdy) m.kurs(t, ...stops)
  return {...m, stops, pojazdy}
}

/** Ile zarabia słabszy z dwóch pojazdów w porównaniu z lepszym */
const udzial = ([a, b]: readonly Train[]): number => Math.min(a!.earned, b!.earned) / Math.max(a!.earned, b!.earned)

/** Jeden tor z dwiema mijankami i dwa pociągi na wahadle */
function jedenTor(bez: boolean): Ruch & {trasa: string} {
  const g = new Plac()
  g.tor([
    [0, 0],
    [200, 0]
  ])
  // Mijanki, na których jeden czeka na drugiego
  for (const x of [60, 130])
    g.tor([
      [x, 0],
      [x + 3, 3],
      [x + 22, 3],
      [x + 25, 0]
    ])
  // Na obu końcach jest gdzie odstawić drugi skład
  g.tor([
    [0, 0],
    [-10, 0]
  ])
  g.tor([
    [-10, 3],
    [3, 3],
    [6, 0]
  ])
  g.tor([
    [210, 3],
    [197, 3],
    [194, 0]
  ])
  g.tor([
    [200, 0],
    [210, 0]
  ])
  const stops = [g.stop('A', 2), g.stop('B', 45), g.stop('C', 110), g.stop('D', 200)]
  const pojazdy = [g.pociag('sa133', 20), g.pociag('sa133', 34)]
  for (const t of pojazdy) g.do(g.p, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id), tryb: 'wahadlo'})
  return Object.assign(jazda(g, pojazdy, 1200, {bez, co: chetni(g, stops, 30)}), {trasa: pojazdy.map(t => t.status).join()})
}

describe('odstępy między pojazdami jednej linii', () => {
  it('dwa autobusy, które ruszyły razem, rozjeżdżają się i zarabiają po równo, a razem nie mniej', () => {
    const [z, bez] = [false, true].map(off => {
      const m = autobusy(2)
      return Object.assign(jazda(m.g, m.pojazdy, 900, {bez: off, co: chetni(m.g, m.stops, 40)}), {pojazdy: m.pojazdy})
    }) as [Ruch & {pojazdy: Train[]}, Ruch & {pojazdy: Train[]}]
    // Bez pilnowania para jeździ zderzak w zderzak do końca świata
    expect(najmniej(bez.przerwy)).toBeLessThan(18)
    expect(najmniej(z.przerwy)).toBeGreaterThan(30)
    expect(z.postoj).toBeLessThan(NAJDLUZEJ_MS + 6000)
    expect([...z.powody].join()).toMatch(/żeby nie jechać zaraz za: /)
    expect(udzial(bez.pojazdy)).toBeLessThan(0.5)
    expect(udzial(z.pojazdy)).toBeGreaterThan(0.75)
    expect(z.zarobek).toBeGreaterThan(bez.zarobek * 0.97)
  })

  it('w tłoku przewożą razem tyle samo', () => {
    // Pojedynczy przebieg waha się o kilka procent, bo zależy od tego, kto akurat wsiadł i jak daleko jechał
    const razem = [false, true].map(off =>
      [4, 5, 7, 9].reduce((sum, s) => {
        const m = autobusy(3)
        return sum + jazda(m.g, m.pojazdy, 600, {bez: off, co: chetni(m.g, m.stops, s)}).zarobek
      }, 0)
    )
    expect(razem[0]).toBeGreaterThan(razem[1]! * 0.97)
  })

  it('rusza od razu, gdy ktoś przez niego stanął, i nie czeka po raz drugi', () => {
    const m = autobusy(2)
    const {g} = m
    const trzyma = (): Train | undefined => m.pojazdy.find(t => g.game.track.trip(t).postoj?.do != null)
    expect(g.run(200, () => trzyma() !== undefined)).toBe(true)
    const t = trzyma()!
    const doKiedy = g.game.track.trip(t).postoj!.do!
    expect(doKiedy - g.game.time).toBeGreaterThan(4000)
    utknalZa(g.game, t)
    expect(g.run(3, () => t.motion.v > 0)).toBe(true)
    expect(g.game.track.trip(t).postoj).toBeNull()
  })

  it('trzy tramwaje na pętli nie jeżdżą jeden za drugim', () => {
    const [z, bez] = [false, true].map(off => {
      const g = new Plac()
      g.tor(
        [
          [0, 0],
          [120, 0],
          [123, 3],
          [123, 9],
          [120, 12],
          [0, 12],
          [-3, 9],
          [-3, 3],
          [0, 0]
        ],
        {layer: 'tram', drut: true}
      )
      const stops = [
        ...[20, 60, 100].map((x, i) => g.stop('ABC'[i]!, x, 0, {layer: 'tram'})),
        ...[90, 50, 15].map((x, i) => g.stop('DEF'[i]!, x, 12, {layer: 'tram'}))
      ]
      const pojazdy = [30, 42, 52].map(x => g.pociag('warszawa-105n', x, 0, {layer: 'tram'}))
      for (const t of pojazdy) g.do(g.p, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id), tryb: 'petla'})
      return jazda(g, pojazdy, 900, {bez: off, co: chetni(g, stops, 40)})
    }) as [Ruch, Ruch]
    expect(najmniej(bez.przerwy)).toBeLessThan(8)
    expect(najmniej(z.przerwy)).toBeGreaterThan(11)
    expect(z.zarobek).toBeGreaterThan(bez.zarobek * 0.97)
  })

  it('pociągi na jednym torze z mijanką też się rozjeżdżają i nikt przez to nie stoi dłużej', () => {
    const [z, bez] = [jedenTor(false), jedenTor(true)]
    expect(z.zarobek).toBeGreaterThan(bez.zarobek * 0.97)
    expect(z.przerwy.length).toBeGreaterThan(bez.przerwy.length * 0.85)
    expect(z.trasa).not.toMatch(/brak|wykolejony/)
  })
})
