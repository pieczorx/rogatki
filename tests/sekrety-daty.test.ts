import {describe, expect, it} from 'vitest'
import {dzienW, jest, oknoRzadkie, RZADKIE, type Rzadkie, rzadkieTeraz, type Swieto, swieta, wielkanoc} from '../src/shared/sekrety/daty.ts'
import {dziwnaNazwa} from '../src/shared/sekrety/nazwy.ts'
import {filarNa, grupaBarow, odSciany, szyldNa, wolaZOkna, WOLANIA} from '../src/shared/sekrety/miejsca.ts'
import {Przejazd} from '../src/shared/sekrety/zjawa.ts'

const DOBA = 86_400_000
const numer = (data: string): number => Date.parse(data) / DOBA
/** Południe w Warszawie tego dnia; godzina w tę czy w tamtą nie zmienia dnia */
const poludnie = (data: string): number => Date.parse(`${data}T11:00:00Z`)
/** Wszystkie dni roku, w które wypada święto */
const dni = (id: Swieto, rok: number): string[] => {
  const out: string[] = []
  for (let t = Date.UTC(rok, 0, 1, 11); t < Date.UTC(rok + 1, 0, 1, 11); t += DOBA)
    if (jest(id, t)) out.push(new Date(t).toISOString().slice(0, 10))
  return out
}

describe('ważne daty', () => {
  it('Wielkanoc wypada tak jak w kalendarzu', () => {
    for (const data of [
      '2024-03-31',
      '2025-04-20',
      '2026-04-05',
      '2027-03-28',
      '2028-04-16',
      '2029-04-01',
      '2030-04-21',
      '2031-04-13',
      '2038-04-25',
      '2049-04-18'
    ])
      expect(new Date(wielkanoc(+data.slice(0, 4)) * DOBA).toISOString().slice(0, 10)).toBe(data)
  })

  it('tłusty czwartek i lany poniedziałek idą za Wielkanocą', () => {
    expect([2025, 2026, 2027, 2028, 2029].flatMap(rok => dni('paczki', rok))).toEqual([
      '2025-02-27',
      '2026-02-12',
      '2027-02-04',
      '2028-02-24',
      '2029-02-08'
    ])
    expect([2025, 2026, 2027, 2028, 2029].flatMap(rok => dni('dyngus', rok))).toEqual([
      '2025-04-21',
      '2026-04-06',
      '2027-03-29',
      '2028-04-17',
      '2029-04-02'
    ])
  })

  it('święta stałe są raz w roku, zawsze tego samego dnia', () => {
    for (const rok of [2027, 2028, 2031]) {
      expect(dni('prima', rok)).toEqual([`${rok}-04-01`])
      expect(dni('mikolajki', rok)).toEqual([`${rok}-12-06`])
      expect(dni('wigilia', rok)).toEqual([`${rok}-12-24`])
      expect(dni('urodziny', rok)).toEqual([`${rok}-12-27`])
      expect(dni('punktualny', rok)).toEqual([`${rok}-11-25`])
    }
  })

  it('piątek trzynastego to zawsze piątek i zawsze trzynasty', () => {
    expect(dni('trzynasty', 2026)).toEqual(['2026-02-13', '2026-03-13', '2026-11-13'])
    expect(dni('trzynasty', 2027)).toEqual(['2027-08-13'])
    expect(dni('trzynasty', 2028)).toEqual(['2028-10-13'])
  })

  it('dzień zaczyna się o północy w Warszawie, latem i zimą', () => {
    expect(dzienW(Date.parse('2027-03-31T21:59:59Z'))).toBe(numer('2027-03-31'))
    expect(dzienW(Date.parse('2027-03-31T22:00:00Z'))).toBe(numer('2027-04-01'))
    expect(dzienW(Date.parse('2027-12-23T22:59:59Z'))).toBe(numer('2027-12-23'))
    expect(dzienW(Date.parse('2027-12-23T23:00:00Z'))).toBe(numer('2027-12-24'))
    expect(jest('wigilia', Date.parse('2027-12-24T22:59:00Z'))).toBe(true)
    expect(jest('wigilia', Date.parse('2027-12-24T23:01:00Z'))).toBe(false)
  })

  it('w zwykły dzień nie ma żadnego święta', () => {
    expect([...swieta(poludnie('2027-07-08'))]).toEqual([])
  })
})

describe('rzadkie zdarzenia', () => {
  it('mają jedno okno na swój czas i nigdzie się nie gubią', () => {
    for (const id of Object.keys(RZADKIE) as Rzadkie[]) {
      const {co, trwa} = RZADKIE[id]
      const pierwsze = Math.floor(Date.UTC(2027, 0, 1) / DOBA / co)
      for (let k = pierwsze; k < pierwsze + 24; k++) {
        const od = oknoRzadkie(id, k)
        expect(rzadkieTeraz(id, od - 1)).toBeNull()
        expect(rzadkieTeraz(id, od)).toBe(k)
        expect(rzadkieTeraz(id, od + trwa - 1)).toBe(k)
        expect(rzadkieTeraz(id, od + trwa)).toBeNull()
      }
    }
  })

  it('złoty pociąg jeździ mniej więcej raz na miesiąc', () => {
    let okna = 0
    let bylo = false
    for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2029, 0, 1); t += 1_800_000) {
      const teraz = rzadkieTeraz('zloty', t) !== null
      if (teraz && !bylo) okna++
      bylo = teraz
    }
    expect(okna).toBeGreaterThanOrEqual(23)
    expect(okna).toBeLessThanOrEqual(26)
  })
})

describe('dziwne nazwy', () => {
  it('działają po polsku i po angielsku, bez względu na wielkość liter i znaki', () => {
    for (const [nazwa, co] of [
      ['Ciuchcia', 'ciuchcia'],
      ['  ciuchcia! ', 'ciuchcia'],
      ['Choo-choo', 'ciuchcia'],
      ['Opóźniony', 'opozniony'],
      ['OPOZNIONY', 'opozniony'],
      ['Delayed', 'opozniony'],
      ['Koluszki', 'koluszki'],
      ['Crewe', 'koluszki'],
      ['9 i 3/4', 'filar'],
      ['9¾', 'filar'],
      ['Platform 9 3/4', 'filar'],
      ['Titanic', 'titanic'],
      ['Maluch', 'maluch']
    ] as const)
      expect(dziwnaNazwa(nazwa), nazwa).toBe(co)
  })

  it('zwykłe nazwy zostają zwykłe', () => {
    for (const nazwa of ['', 'Koluszkowo', 'Linia 9', 'Ciuchcia Express 2', 'Maluchów']) expect(dziwnaNazwa(nazwa), nazwa).toBeNull()
  })
})

describe('miejsca z sekretem', () => {
  const bar = (id: number, x: number, y: number, type = 'pub') => ({id, type, x, y})

  it('bary licytują się tylko wtedy, gdy stoją ściana w ścianę', () => {
    const [a, b, c, d] = [bar(5, 0, 0), bar(3, 1, 0, 'barmleczny'), bar(9, 2, 0), bar(7, 1, 2)]
    expect(grupaBarow(a, [a, b, c, d]).map(x => x.id)).toEqual([3, 5, 9])
    expect(grupaBarow(d, [a, b, c, d]).map(x => x.id)).toEqual([7])
  })

  it('szyldy rosną po kolei aż do galaktyki i wracają na początek', () => {
    const fazy = [0, 1, 2, 3, 4, 5].map(k => [szyldNa(0, 2, k * 6000), szyldNa(1, 2, k * 6000)])
    expect(fazy).toEqual([
      [0, null],
      [0, 1],
      [2, 1],
      [2, 1],
      [2, 1],
      [0, null]
    ])
  })

  it('z escape roomu ktoś woła co jakiś czas, a nie bez przerwy', () => {
    const b = bar(12, 0, 0, 'escape')
    const wolania = Array.from({length: 320}, (_, i) => wolaZOkna(b, i * 1000))
    const ile = wolania.filter(Boolean).length
    expect(ile).toBeGreaterThan(80)
    expect(ile).toBeLessThan(100)
    expect(new Set(wolania.flatMap(w => (w ? [w.text] : []))).size).toBe(WOLANIA.length)
  })

  it('odległość liczy się od ściany, a filar stoi na peronie', () => {
    expect(odSciany({type: 'piza', x: 10, y: 10}, 11.5, 11.5)).toBe(0)
    expect(odSciany({type: 'piza', x: 10, y: 10}, 9, 11)).toBe(1)
    const f = filarNa({x: 5, y: 5, axis: 2, side: 0, layer: 'rail', level: 1})
    expect(f.y).toBeCloseTo(4.9)
    expect(Math.abs(f.x - 5.5)).toBeLessThan(2)
  })
})

describe('zjawa', () => {
  it('jest wszędzie tam, gdzie prowadzi droga, i nie wypada za koniec', () => {
    const jazda = new Przejazd({x: 0, y: 0, dirs: [2, 2, 2, 3, 4, 4]})
    expect(jazda.long).toBeGreaterThan(5)
    const start = jazda.w(0)[0]!
    expect([start.x, start.y]).toEqual([0.5, 0.5])
    const koniec = jazda.w(99)[0]!
    expect(Math.hypot(koniec.x - 4.5, koniec.y - 3.5)).toBeLessThan(0.2)
    // Zegar może się cofnąć o klatkę, a zjawa razem z nim
    expect(jazda.w(1)[0]!.x).toBeCloseTo(1.5, 1)
  })
})
