import {describe, expect, it} from 'vitest'
import {
  type Kurs,
  miejsceDla,
  type Przystan,
  ruchOf,
  stepRuch,
  wypiszKurs,
  wyrusz,
  zapiszKurs,
  zmianaNaWodzie
} from '../src/server/sim/ruchwodny.ts'
import type {Statek} from '../src/server/types.ts'
import {STATEK_LIST, statekType} from '../src/shared/catalog/statki.ts'
import {distance, tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {czasRejsu, drogaHamowania, gdzie, koniecOf, type Rejs, Tor, zapiszTor} from '../src/shared/rejs.ts'
import {burtaOf} from '../src/shared/przejscie.ts'
import {sequence} from '../src/shared/random.ts'
import {hullGap, needsLift, reefAt, touches} from '../src/shared/zegluga.ts'
import {TestGame} from './pomoc.ts'
import {brzegi, drogaMiedzy, przegrodz, wynikMiedzy} from './woda.ts'

const TYPY = ['tramwaj-wodny', 'prom', 'poduszkowiec', 'parostatek', 'wodolot']

const wodowanie = (g: TestGame, type: string, at: {x: number; y: number; angle: number}): Statek => {
  const s: Statek = {id: g.world.newId(), type, name: type, color: '#fff', owner: 0, ...at, v: 0, fuel: 1, sail: 0, helm: null}
  g.world.addStatek(s)
  return s
}

interface Linia {
  k: Kurs
  plan: Przystan[]
  cel: number
  rejsy: number
  od: number
}

/** Statki kursują między brzegami same, bez przystani i pasażerów: sprawdza się tylko ruch */
class Port {
  readonly linie: Linia[] = []
  readonly #g: TestGame
  readonly #porty: readonly Przystan[]

  constructor(g: TestGame, porty: readonly Przystan[]) {
    this.#g = g
    this.#porty = porty
  }

  dodaj(typ: string, plan: Przystan[]): Linia | null {
    const g = this.#g
    const type = statekType(typ)
    const miejsca = plan.map(p => miejsceDla(ruchOf(g.game).view, type, p))
    const wolne = miejsca.findIndex(m => m && !this.linie.some(l => hullGap(type, m, l.k.type, l.k.s).gap < 0.5))
    if (miejsca.includes(null) || wolne < 0) return null
    if (plan.some((p, i) => !drogaMiedzy(g, typ, p, plan[(i + 1) % plan.length]!))) return null
    const l: Linia = {
      k: zapiszKurs(g.game, wodowanie(g, typ, miejsca[wolne]!), plan[wolne]!.id),
      plan,
      cel: wolne,
      rejsy: 0,
      od: 0
    }
    this.linie.push(l)
    return l
  }

  #takt(): void {
    const {game} = this.#g
    this.#g.now += 100
    game.time = this.#g.now
    game.tick++
    for (const l of this.linie) {
      const {k} = l
      if (k.rejs || (game.tick + k.s.id) % 5 || (k.przy !== null && game.time < l.od)) continue
      if (k.przy === l.plan[l.cel]!.id) l.cel = (l.cel + 1) % l.plan.length
      const od = this.#porty.find(p => p.id === k.przy) ?? null
      if (wyrusz(game, k, od, l.plan[l.cel]!) === 'dobil') this.#dobil(l)
    }
    stepRuch(game, k => this.#dobil(this.linie.find(l => l.k === k)!))
  }

  #dobil(l: Linia): void {
    l.rejsy++
    l.od = this.#g.now + 6000
  }

  minuty(n: number, each?: () => void): void {
    for (let i = 0; i < n * 600; i++) {
      this.#takt()
      each?.()
    }
  }
}

describe('trasa', () => {
  it('zapisana liczbami całkowitymi leży tam, gdzie leżała', () => {
    const punkty = Array.from({length: 80}, (_, i) => ({x: 100 + i * 0.5, y: -40 + Math.sin(i / 9) * 6}))
    const tor = new Tor(zapiszTor(punkty))
    expect(tor.zapis.length / 2).toBeLessThan(punkty.length)
    const zblizenie = (p: {x: number; y: number}): number => {
      let best = Infinity
      for (let s = 0; s <= tor.dlugosc; s += 0.05) best = Math.min(best, distance(tor.punkt(s).x, tor.punkt(s).y, p.x, p.y))
      return best
    }
    for (const p of punkty) expect(zblizenie(p)).toBeLessThan(0.08)
    expect(tor.wstecz().dlugosc).toBeCloseTo(tor.dlugosc, 1)
  })

  it('statek rusza powoli, nie mija miejsca postoju i na każdym ekranie jest tam samo', () => {
    const tor = zapiszTor([
      {x: 0, y: 0},
      {x: 30, y: 0},
      {x: 60, y: 25}
    ])
    for (const typ of TYPY) {
      const type = statekType(typ)
      const caly: Rejs = {tor, at: 1000, s: 0, v: 0, tempo: 1}
      const ekran = JSON.parse(JSON.stringify(caly)) as Rejs
      let last = 0
      for (let t = 0; t < czasRejsu(caly, type) * 1000 + 3000; t += 170) {
        const a = gdzie(caly, type, 1000 + t)
        expect(gdzie(ekran, type, 1000 + t)).toEqual(a)
        expect(a.s).toBeGreaterThanOrEqual(last - 1e-9)
        expect(a.v).toBeLessThanOrEqual(type.speed + 1e-6)
        last = a.s
      }
      expect(last).toBeCloseTo(koniecOf(caly), 6)
      // Rozkaz „stój” w biegu: hamuje i staje dokładnie tam, gdzie kazano
      const wBiegu = gdzie(caly, type, 7000)
      const stop = wBiegu.s + drogaHamowania(type, wBiegu.v) + 0.5
      const stoi: Rejs = {tor, at: 7000, ...wBiegu, stop, tempo: 1}
      expect(gdzie(stoi, type, 7001).v).toBeCloseTo(wBiegu.v, 1)
      const koniec = gdzie(stoi, type, 7000 + czasRejsu(stoi, type) * 1000 + 50)
      expect(koniec.s).toBeCloseTo(stop, 6)
      expect(koniec.v).toBe(0)
      expect(czasRejsu(stoi, type)).toBeLessThan(20)
    }
  })
})

describe('statki z kapitanem', () => {
  for (const [seed, jezioro, ile, statkow] of [
    [5, true, 5, 7],
    [7, true, 5, 7],
    [11, true, 3, 4],
    [3, false, 3, 3]
  ] as const)
    it(`pływają po ${jezioro ? 'jeziorze' : 'rzece'} bez zakleszczenia, stłuczki i mielizny (świat ${seed})`, () => {
      const g = new TestGame(undefined, seed)
      const porty = brzegi(g, ile, {seed: seed * 31, jezioro})
      const p = new Port(g, porty)
      for (let i = 0; i < 40 && p.linie.length < statkow; i++) {
        const od = porty[i % ile]!
        const inne = porty.filter(q => q !== od)
        const dalej = [inne[i % inne.length]!, inne[(i + 1) % inne.length]!]
        p.dodaj(TYPY[i % TYPY.length]!, i % 3 && inne.length > 1 ? [od, ...dalej] : [od, dalej[0]!])
      }
      expect(p.linie.length).toBeGreaterThan(1)
      const {view} = ruchOf(g.game)
      g.sent.length = 0
      let n = 0
      p.minuty(12, () => {
        if (n++ % 4) return
        for (const [i, a] of p.linie.entries()) {
          // Na zawrotce w zakolu wąskim jak sam statek wolno otrzeć się o brzeg czubkiem, ale nie burtą
          if (touches(view, a.k.type, a.k.s).n > 1) throw new Error(`${a.k.type.id} na brzegu: ${a.k.s.x}, ${a.k.s.y}`)
          for (const b of p.linie.slice(i + 1)) {
            if (distance(a.k.s.x, a.k.s.y, b.k.s.x, b.k.s.y) > 14) continue
            if (hullGap(a.k.type, a.k.s, b.k.type, b.k.s).gap < -0.02) throw new Error(`${a.k.type.id} w ${b.k.type.id}`)
          }
        }
      })
      const stan = p.linie.map(
        ({k, rejsy}) => `${k.s.id} ${k.type.id}: ${rejsy} rejsów, przy ${k.przy}, czeka na ${k.czekaNa}, reda ${k.reda}`
      )
      for (const l of p.linie) expect(l.rejsy, stan.join('\n')).toBeGreaterThan(1)
      // Położenie liczy się z zegara, więc wiadomość idzie tylko przy ruszaniu, postoju i na granicy kawałków mapy
      expect(g.events('statki').length / p.linie.length / 12).toBeLessThan(20)
    })

  it('statek na kotwicy zabiera z drogi holownik', () => {
    const g = new TestGame(undefined, 5)
    const porty = brzegi(g, 2, {seed: 155})
    const p = new Port(g, porty)
    const l = p.dodaj('tramwaj-wodny', [...porty])!
    p.minuty(0.1)
    const {tor} = l.k.szlak!
    const zawada = wodowanie(g, 'prom', {...tor.punkt(tor.dlugosc / 2), angle: 0})
    const [x, y] = [zawada.x, zawada.y]
    p.minuty(2, () => {
      if (hullGap(l.k.type, l.k.s, statekType('prom'), zawada).gap < 0) throw new Error('stłuczka')
    })
    expect(distance(zawada.x, zawada.y, x, y)).toBeGreaterThan(1)
    expect(l.rejsy).toBeGreaterThan(1)
  })

  it('kto zabuduje wodę, tego statek opływa, nawet gdy był już w drodze', () => {
    const g = new TestGame(undefined, 5)
    const porty = brzegi(g, 2, {seed: 155})
    const p = new Port(g, porty)
    const l = p.dodaj('tramwaj-wodny', [...porty])!
    p.minuty(0.08)
    const {tor} = l.k.szlak!
    const at = tor.punkt(tor.dlugosc * 0.6)
    const pola = Array.from({length: 5}, (_, i) => ({x: Math.floor(at.x) + i - 2, y: Math.floor(at.y)}))
    for (const q of pola) g.world.occupied.set(tileKey(q.x, q.y), -5)
    zmianaNaWodzie(g.game, pola)
    expect(l.k.rejs).toBeNull()
    p.minuty(4, () => {
      if (touches(ruchOf(g.game).view, l.k.type, l.k.s).n) throw new Error('na płyciźnie')
    })
    expect(l.rejsy).toBeGreaterThan(0)
  })

  it('zapamiętany środek wody odpowiada tak samo jak sprawdzanie wszystkiego z osobna, także obok świeżej budowli', () => {
    const g = new TestGame(undefined, 5)
    const [a, b] = brzegi(g, 2, {seed: 155, typ: 'prom'}) as [Przystan, Przystan]
    const {view} = ruchOf(g.game)
    const los = sequence(8)
    const porownaj = (): number => {
      let szczere = 0
      for (let i = 0; i < 6000; i++) {
        const [x, y] = [(a.x + b.x) / 2 + (los() - 0.5) * 90, (a.y + b.y) / 2 + (los() - 0.5) * 90]
        const type = statekType(TYPY[i % TYPY.length]!)
        szczere += Number(view.szczere!(Math.floor(x), Math.floor(y)))
        expect(reefAt(view, type, x, y)).toBe(reefAt({...view, szczere: undefined}, type, x, y))
      }
      return szczere
    }
    const przed = porownaj()
    expect(przed).toBeGreaterThan(1000)
    przegrodz(g, a, b, 'drewniany')
    g.run(0.2)
    porownaj()
  })

  it('gdy trasy nie ma, mówi dlaczego i pokazuje, w którym miejscu', () => {
    const g = new TestGame(undefined, 5)
    const [a, b] = brzegi(g, 2, {seed: 155, typ: 'prom'}) as [Przystan, Przystan]
    expect(wynikMiedzy(g, 'prom', a, b).brak).toBeNull()
    // Woda jest po obu stronach bez końca, a pod mostem zmieści się tylko mała łódź
    const most = przegrodz(g, a, b, 'drewniany')
    g.run(0.2)
    const {brak} = wynikMiedzy(g, 'prom', a, b)
    expect(say(brak!.text)).toBe('Za niski most: Most drewniany wisi 1,7 m nad wodą, a ten statek ma 8,1 m.')
    expect(distance(brak!.x, brak!.y, most.x + 0.5, most.y + 1.5)).toBeLessThan(0.1)
    const daleko = {...b, id: 1, x: a.x + 3000}
    expect(wynikMiedzy(g, 'prom', a, daleko).droga).toBeNull()
  })

  it('most, który się podnosi, ale jest za wąski, nie jest „za niski”: kapitan podaje szerokość i pokazuje ten most', () => {
    const g = new TestGame(undefined, 5)
    const [a, b] = brzegi(g, 2, {seed: 155, typ: 'prom'}) as [Przystan, Przystan]
    const most = przegrodz(g, a, b, 'zwodzony')
    g.run(0.2)
    // Przejście na dwa pola puszcza prom, a szerszy kadłub już nie
    expect(wynikMiedzy(g, 'prom', a, b).brak).toBeNull()
    const szeroki = STATEK_LIST.find(t => needsLift({...t, width: 1}, most) && burtaOf(t) > 2)!
    const {brak} = wynikMiedzy(g, szeroki.id, a, b)
    expect(say(brak!.text)).toMatch(/^Za wąski most: Zwodzony Van Gocha ma przejście na 2 pola, a ten statek potrzebuje 2,\d pola\.$/)
    expect(distance(brak!.x, brak!.y, most.x + 0.5, most.y + 1.5)).toBeLessThan(0.1)
  })

  it('gdy od strony celu przystań jest ślepym kątem, kapitan odbija w drugą stronę i od niej też dobija', () => {
    const g = new TestGame(undefined, 5)
    const [a, b] = brzegi(g, 2, {seed: 155}) as [Przystan, Przystan]
    const type = statekType('tramwaj-wodny')
    const at = miejsceDla(ruchOf(g.game).view, type, a)!
    const wStrone = (kat: number): number => (b.x - a.x) * Math.cos(kat) + (b.y - a.y) * Math.sin(kat)
    const kat = at.wyjscia.reduce((x, y) => (wStrone(y) > wStrone(x) ? y : x))
    // Mur od brzegu w głąb wody, dwa pola przed dziobem: tyle wystarczy, żeby drgnąć, ale nie żeby zawrócić
    const mur = Array.from({length: 7}, (_, i) => ({
      x: Math.floor(at.x + Math.cos(kat) * (type.length / 2 + 2)) - a.lx * (i - 2),
      y: Math.floor(at.y + Math.sin(kat) * (type.length / 2 + 2)) - a.ly * (i - 2)
    }))
    for (const q of mur) g.world.occupied.set(tileKey(q.x, q.y), -5)
    zmianaNaWodzie(g.game, mur)
    for (const [od, dokad] of [
      [a, b],
      [b, a]
    ] as const) {
      const {brak, droga} = wynikMiedzy(g, type.id, od, dokad)
      expect(brak).toBeNull()
      const przyMurze = od === a ? droga!.tor.kat(0, 0.6) : droga!.tor.kat(droga!.tor.dlugosc, 0.6) + Math.PI
      expect(Math.cos(przyMurze - kat)).toBeLessThan(0)
    }
    // Ze środka wody tak samo: kapitan sam znajduje wolną stronę, zamiast czekać na holownik
    const p = new Port(g, [a, b])
    const {tor} = drogaMiedzy(g, type.id, b, a)!
    const s = wodowanie(g, type.id, {...tor.punkt(tor.dlugosc / 2), angle: kat + Math.PI})
    const k = zapiszKurs(g.game, s, null)
    p.linie.push({k, plan: [a, b], cel: 0, rejsy: 0, od: 0})
    p.minuty(0.1)
    expect(k.rejs).not.toBeNull()
    p.minuty(2)
    expect(p.linie[0]!.rejsy).toBeGreaterThan(0)
  })

  it('po zwolnieniu kapitana statek zostaje na wodzie i oddaje ją innym', () => {
    const g = new TestGame(undefined, 5)
    const porty = brzegi(g, 2, {seed: 155})
    const p = new Port(g, porty)
    const l = p.dodaj('tramwaj-wodny', [...porty])!
    p.minuty(0.2)
    const r = ruchOf(g.game)
    expect(r.woda.size).toBeGreaterThan(0)
    wypiszKurs(g.game, l.k.s)
    expect(r.woda.size).toBe(0)
    expect(l.k.s.v).toBe(0)
  })
})
