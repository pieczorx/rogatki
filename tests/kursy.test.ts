import {describe, expect, it} from 'vitest'
import {World} from '../src/server/world.ts'
import {Game} from '../src/server/game.ts'
import {Store} from '../src/server/store.ts'
import {stationOf} from '../src/server/sim/passengers.ts'
import type {Outbox, Train} from '../src/server/types.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {
  celZa,
  dalej,
  kierunek,
  type Kurs,
  linie,
  obieg,
  type Odcinek,
  odpusc,
  przesiej,
  type Wezel,
  wstaw,
  zmienKurs
} from '../src/shared/kursy.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'
const EMU = 'en57'

const jazda = (k: Kurs, n: number): number[] =>
  Array.from({length: n}, () => {
    const to = k.stops[k.next]!
    dalej(k)
    return to
  })

describe('kolejność przystanków', () => {
  it('pętla wraca z ostatniego na pierwszy, a wahadło tą samą drogą', () => {
    expect(jazda({stops: [1, 2, 3], next: 0}, 7)).toEqual([1, 2, 3, 1, 2, 3, 1])
    expect(jazda({stops: [1, 2, 3, 4], next: 1, tryb: 'wahadlo'}, 10)).toEqual([2, 3, 4, 3, 2, 1, 2, 3, 4, 3])
    expect(jazda({stops: [1, 2], next: 0, tryb: 'wahadlo'}, 4)).toEqual([1, 2, 1, 2])
    expect(obieg(4, 'wahadlo')).toEqual([0, 1, 2, 3, 2, 1])
    expect(obieg(2, 'wahadlo')).toEqual([0, 1])
  })

  it('cel za kilka postojów zgadza się z tym, dokąd pojazd naprawdę trafi', () => {
    for (const tryb of ['petla', 'wahadlo'] as const) {
      const k: Kurs = {stops: [1, 2, 3, 4, 5], next: 2, tryb}
      const plan = Array.from({length: 15}, (_, i) => k.stops[celZa(k, i).next]!)
      expect(jazda(k, 15)).toEqual(plan)
    }
  })

  it('na wyświetlaczu jest koniec trasy, a w pętli następny przystanek', () => {
    const k: Kurs = {stops: [1, 2, 3], next: 1, tryb: 'wahadlo'}
    expect(kierunek(k)).toBe(3)
    dalej(k)
    expect([k.next, kierunek(k)]).toEqual([2, 3])
    dalej(k)
    expect([k.next, kierunek(k)]).toEqual([1, 1])
    dalej(k)
    expect([k.next, kierunek(k)]).toEqual([0, 1])
    expect(kierunek({stops: [1, 2, 3], next: 1})).toBe(2)
  })

  it('gdy nie da się minąć, wahadło wraca tam, skąd przyjechało', () => {
    const k: Kurs = {stops: [1, 2, 3, 4], next: 2, tryb: 'wahadlo'}
    odpusc(k)
    expect(jazda(k, 3)).toEqual([2, 1, 2])
    const back: Kurs = {stops: [1, 2, 3, 4], next: 1, tryb: 'wahadlo', wstecz: true}
    odpusc(back)
    expect(jazda(back, 3)).toEqual([3, 4, 3])
  })

  it('zburzony przystanek znika, a pojazd jedzie dalej w tę samą stronę', () => {
    const k: Kurs = {stops: [1, 2, 3, 4, 5], next: 3}
    przesiej(k, id => id !== 2)
    expect([k.stops, k.stops[k.next]]).toEqual([[1, 3, 4, 5], 4])
    const back: Kurs = {stops: [1, 2, 3, 4, 5], next: 2, tryb: 'wahadlo', wstecz: true}
    przesiej(back, id => id !== 3)
    expect(jazda(back, 3)).toEqual([2, 1, 2])
    // Dawny kurs tam i z powrotem wpisany jako pętla: bez środkowego przystanku nie zostają dwa takie same obok siebie
    const old: Kurs = {stops: [1, 2, 3, 2], next: 2}
    przesiej(old, id => id !== 3)
    expect(old.stops).toEqual([1, 2])
  })

  it('zmiana kursu w biegu nie zawraca pojazdu', () => {
    const k: Kurs = {stops: [1, 2, 3], next: 1, tryb: 'wahadlo', wstecz: true}
    zmienKurs(k, [1, 2, 3, 4], 'wahadlo', 0)
    expect(jazda(k, 4)).toEqual([2, 1, 2, 3])
    zmienKurs(k, [7, 8], 'petla', 1)
    expect([k.next, k.tryb, k.wstecz]).toEqual([1, undefined, undefined])
  })
})

describe('przystanek stuknięty na mapie', () => {
  const p = (x: number, y = 0): {x: number; y: number} => ({x, y})

  it('wchodzi tam, gdzie leży, a nie zawsze na koniec', () => {
    const linia = [p(0), p(40), p(100)]
    expect(wstaw(linia, p(70), 'wahadlo')).toEqual([p(0), p(40), p(70), p(100)])
    expect(wstaw(linia, p(130), 'wahadlo')).toEqual([...linia, p(130)])
    expect(wstaw(linia, p(-20), 'wahadlo')).toEqual([p(-20), ...linia])
    expect(wstaw([], p(5), 'wahadlo')).toEqual([p(5)])
  })

  it('w kółku nie zmienia początku trasy', () => {
    const kwadrat = [p(0), p(50), p(50, 50), p(0, 50)]
    expect(wstaw(kwadrat, p(50, 25), 'petla')).toEqual([p(0), p(50), p(50, 25), p(50, 50), p(0, 50)])
    expect(wstaw(kwadrat, p(0, 25), 'petla')).toEqual([...kwadrat, p(0, 25)])
  })
})

describe('linie z mapy', () => {
  const wezel = (id: number, x: number, more: Partial<Wezel> = {}): Wezel => ({id, x, y: 0, ludzie: 10, inne: 0, ...more})
  const odcinek = (a: number, b: number, dl = 20, zA: 0 | 1 = 0, zB: 0 | 1 = 1): Odcinek => ({a, b, zA, zB, tam: dl, nazad: dl})
  const wszystkie = (wezly: Wezel[], odcinki: Odcinek[]) => {
    const robota = linie(wezly, odcinki, {miejsc: 100, tempo: 10})
    for (;;) {
      const krok = robota.next()
      if (krok.done) return krok.value
    }
  }

  it('tor obok przystanku nie robi z prostej linii koła', () => {
    const wynik = wszystkie([wezel(1, 0), wezel(2, 20), wezel(3, 40)], [odcinek(0, 1), odcinek(1, 2), odcinek(0, 2, 41)])
    expect(wynik).toHaveLength(1)
    expect(wynik[0]).toMatchObject({wezly: [0, 1, 2], tryb: 'wahadlo', dlugosc: 40})
  })

  it('jeżdżenie po trzech ramionach gwiazdy to nie koło, choć każdy sąsiaduje z każdym', () => {
    // Trójkąt torowy: do każdego przystanku wjeżdża się tylko z jednej strony
    const wynik = wszystkie(
      [wezel(1, 0), wezel(2, 20), wezel(3, 40)],
      [odcinek(0, 1, 20, 0, 0), odcinek(1, 2, 20, 0, 0), odcinek(0, 2, 30, 0, 0)]
    )
    expect(wynik.every(l => l.tryb === 'wahadlo')).toBe(true)
  })

  it('następny pojazd dostaje gałąź, na której nic jeszcze nie jeździ', () => {
    const odcinki = [odcinek(0, 1), odcinek(1, 2), odcinek(1, 3)]
    const mapa = (inne: number[]): Wezel[] => [0, 20, 40, 40].map((x, i) => wezel(i, x, {inne: inne[i]!, y: i === 3 ? 10 : 0}))
    const pierwszy = wszystkie(mapa([0, 0, 0, 0]), odcinki)[0]!.wezly
    const inne = [0, 1, 2, 3].map(i => Number(pierwszy.includes(i)))
    const drugi = wszystkie(mapa(inne), odcinki)[0]!.wezly
    expect(new Set([...pierwszy, ...drugi]).size).toBe(4)
  })
})

describe('kurs układa się sam', () => {
  it('na prostej linii jeździ od końca do końca, po każdym przystanku', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    for (const [i, x] of [4, 40, 90, 145].entries()) g.stop('ABCD'[i]!, x)
    const t = g.pociag(DIESEL, 42)
    expect(g.nazwy(t)).toBe('wahadlo: A B C D')
    expect(say((g.uloz(t) as {opis: {t: string}}).opis)).toBe('Tam i z powrotem całą linią: A – D, 141 pól.')
    // Bliżej drugiego końca zaczyna od niego
    expect(g.nazwy(g.pociag(DIESEL, 125))).toBe('wahadlo: D C B A')
    g.sam(t)
    const byl: string[] = []
    g.run(120, () => {
      const s = t.status === 'stacja' && stationOf(g.game, t)
      if (s && byl.at(-1) !== s.name) byl.push(s.name)
    })
    expect(byl.join('')).toMatch(/^(B)?A?BCDCBABC/)
  })

  it('po kole jeździ w kółko', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0],
      [66, 6],
      [66, 30],
      [60, 36],
      [0, 36],
      [-6, 30],
      [-6, 6],
      [0, 0]
    ])
    g.stop('A', 30)
    g.stop('B', 66, 18, {axis: 4})
    g.stop('C', 30, 36)
    const t = g.pociag(DIESEL, 12)
    expect(g.nazwy(t)).toMatch(/^petla: A (B C|C B)$/)
    g.sam(t)
    expect(t.tryb).toBeUndefined()
    expect(g.run(180, () => t.earned >= 0 && t.next === 0 && t.status === 'stacja')).toBe(true)
  })

  it('na rozgałęzionej sieci trzy pojazdy obsługują razem wszystkie gałęzie', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [160, 0]
    ])
    g.tor([
      [60, 0],
      [80, 20],
      [160, 20]
    ])
    g.tor([
      [90, 0],
      [110, -20],
      [160, -20]
    ])
    g.stop('Początek', 6)
    g.stop('Rozjazd', 45)
    g.stop('Prosto', 155)
    g.stop('Dół', 155, 20)
    g.stop('Góra', 155, -20)
    const konce = new Set<string>()
    for (const x of [12, 22, 32]) {
      const t = g.pociag(DIESEL, x)
      g.sam(t)
      for (const id of t.stops) konce.add(g.world.stations.get(id)!.name)
    }
    expect([...konce].sort()).toEqual(['Dół', 'Góra', 'Początek', 'Prosto', 'Rozjazd'])
  })

  it('elektryczny nie wybiera się tam, gdzie nie ma drutu, i mówi, czego brakuje', () => {
    const g = new Plac()
    g.tor(
      [
        [0, 0],
        [70, 0]
      ],
      {drut: true}
    )
    g.tor([
      [70, 0],
      [140, 0]
    ])
    g.stop('A', 5)
    g.stop('B', 60)
    g.stop('Bez drutu', 130)
    expect(g.nazwy(g.pociag(EMU, 12))).toBe('wahadlo: A B')
    const sam = new Plac()
    sam.tor([
      [0, 0],
      [70, 0]
    ])
    sam.stop('A', 5)
    sam.stop('B', 60)
    expect(sam.nazwy(sam.pociag(EMU, 12))).toMatch(/drut/)
  })

  it('cudzy przystanek dochodzi dopiero, gdy swoich brakuje, i wtedy wiadomo, czyj jest', () => {
    const g = new Plac()
    const olek = g.join('olek')
    g.tor([
      [0, 0],
      [70, 0]
    ])
    g.tor(
      [
        [70, 0],
        [140, 0]
      ],
      {owner: olek}
    )
    const a = g.stop('A', 5)
    const o = g.stop('Olek', 130, 0, {owner: olek})
    const t = g.pociag(DIESEL, 12)
    expect(g.nazwy(t)).toBe('wahadlo: A Olek')
    expect(say((g.uloz(t) as {opis: {t: string}}).opis)).toMatch(/Staje też u kogoś: olek/)
    g.sam(t)
    // Kto już tam jeździ, ten jeździ dalej, a nowy pojazd obejdzie się bez gospodarza
    const b = g.stop('B', 60)
    expect(g.run(90, () => t.stops.length === 3)).toBe(true)
    expect(t.stops).toEqual([a.id, b.id, o.id])
    const nowy = g.pociag(DIESEL, 30)
    expect(g.nazwy(nowy)).toBe('wahadlo: A B')
    expect(say((g.uloz(nowy) as {opis: {t: string}}).opis)).not.toMatch(/kogoś/)
  })

  it('tory zamknięte dla obcych omija, choćby został bez kursu', () => {
    const g = new Plac()
    const olek = g.join('olek')
    g.tor([
      [0, 0],
      [70, 0]
    ])
    g.tor(
      [
        [70, 0],
        [140, 0]
      ],
      {owner: olek}
    )
    g.stop('A', 5)
    g.stop('Olek', 130, 0, {owner: olek})
    const t = g.pociag(DIESEL, 12)
    expect(g.nazwy(t)).toBe('wahadlo: A Olek')
    g.do(olek, {t: 'tylko-moje', on: true})
    expect(g.nazwy(t)).not.toMatch(/wahadlo/)
  })

  it('dopisuje przystanek na przedłużonej linii i nie wywraca się, gdy inny zniknie', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [80, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 70)]
    const t = g.pociag(DIESEL, 12)
    g.sam(t)
    g.run(10)
    g.tor([
      [80, 0],
      [150, 0]
    ])
    const c = g.stop('C', 140)
    const srodek = g.stop('Środek', 40)
    expect(g.run(60, () => t.stops.length === 4)).toBe(true)
    expect(t.stops).toEqual([a.id, srodek.id, b.id, c.id])
    expect(g.events('dymek').some(([, d]) => say(d.text).includes('sam dopisuje do kursu'))).toBe(true)
    g.world.removeStation(b)
    g.run(60)
    expect(t.stops).toEqual([a.id, srodek.id, c.id])
    expect(['jazda', 'stacja']).toContain(t.status)
  })

  it('ręczny kurs zostaje taki, jaki jest, choć linia rośnie', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    const [a, b] = [g.stop('A', 5), g.stop('B', 70)]
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [a, b], 'wahadlo')
    g.stop('C', 140)
    g.run(60)
    expect(t.stops).toEqual([a.id, b.id])
  })
})

describe('kopiowanie kursu', () => {
  it('jeden kurs trafia do wielu pojazdów, a kto nie dojedzie, zostaje przy swoim i wiadomo dlaczego', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    g.tor([
      [0, 40],
      [60, 40]
    ])
    const stops = [g.stop('A', 5), g.stop('B', 70), g.stop('C', 140)]
    const [a, b, elektryczny, daleki] = [g.pociag(DIESEL, 12), g.pociag(DIESEL, 40), g.pociag(EMU, 60), g.pociag(DIESEL, 20, 40)]
    g.zatrudnij(a, stops, 'wahadlo')
    const {kopie} = g.do(g.p, {t: 'kopiuj-kurs', train: a.id, to: [b.id, elektryczny.id, daleki.id]})
    expect(kopie!.ile).toBe(1)
    expect(kopie!.nie.map(n => say(n.text))).toEqual([expect.stringContaining('drutu'), expect.stringContaining('jest przerwany')])
    expect([b.stops, b.tryb, b.driver?.kind]).toEqual([a.stops, 'wahadlo', 'maszynista'])
    expect(daleki.driver).toBeNull()
  })
})

describe('stare zapisy', () => {
  it('kurs bez trybu jeździ w kółko po liście, jak dotąd, i przeżywa zapis', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [150, 0]
    ])
    const [a, b, c] = [g.stop('A', 5), g.stop('B', 70), g.stop('C', 140)]
    const t: Train = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [a, b, c, b])
    expect('tryb' in t || 'wstecz' in t || 'auto' in t || 'zamowienia' in t).toBe(false)
    const cele: number[] = []
    g.run(100, () => {
      if (cele.at(-1) !== t.next) cele.push(t.next)
    })
    expect(cele.slice(0, 7)).toEqual([0, 1, 2, 3, 0, 1, 2])
  })

  it('wahadło, automat i zamówienia wracają po restarcie serwera', () => {
    const store = new Store(':memory:')
    const world = new World(store, 1)
    const out: Outbox = {chunk: () => {}, player: () => {}, all: () => {}}
    new Game(
      world,
      out,
      () => 1,
      () => 0.5
    )
    const t: Train = {
      ...new Plac().pociag(DIESEL, 12),
      stops: [7, 8, 9],
      next: 1,
      tryb: 'wahadlo',
      wstecz: true,
      auto: true,
      zamowienia: [{wagon: 'wagon-120a', zaplacone: 100}],
      driver: {kind: 'maszynista', name: 'Halina'}
    }
    world.addTrain(t)
    world.save()
    const back = new World(store, 1).trains.get(t.id)!
    expect(back).toMatchObject({stops: [7, 8, 9], next: 1, tryb: 'wahadlo', wstecz: true, auto: true, zamowienia: t.zamowienia})
  })
})
