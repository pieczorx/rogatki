import {afterEach, describe, expect, it, vi} from 'vitest'
import {NAUKA} from '../src/client/samouczek.ts'
import {ui} from '../src/client/state.ts'
import {GRUPY, LUZEM, NARZEDZIA, polka, ulozPolke, wSzufladach} from '../src/client/ui/narzedzia.ts'
import {GOAL_XP, levelFor} from '../src/shared/balance.ts'
import type {Me} from '../src/shared/protocol.ts'
import {wierszeMenu} from './menu.ts'

vi.hoisted(() => vi.stubGlobal('matchMedia', () => ({matches: false, addEventListener: () => undefined})))

const ktos = (o: Partial<Me>): void => {
  ui.me = {goal: 0, level: 1, stats: {}, phone: false, orders: [], misje: [], gears: [], ...o} as Me
}
const ids = (): string[] => ulozPolke(polka()).map(m => m.id)
afterEach(() => (ui.me = null))

describe('szuflady na półce', () => {
  it('przez całą naukę narzędzia stoją luzem, w tej samej kolejności co zawsze', () => {
    for (let goal = 0; goal <= NAUKA; goal++) {
      // Poziom, na który wchodzi się samymi celami
      ktos({goal, level: levelFor((GOAL_XP * goal * (goal + 1)) / 2)})
      expect(wSzufladach(polka()), `cel ${goal}`).toBe(false)
      expect(ids()).toEqual(polka().map(n => n.id))
    }
  })

  it('pełna półka to siedem przycisków, a każde narzędzie jest dokładnie w jednym miejscu', () => {
    ktos({goal: 99, level: 30})
    expect(ids()).toEqual(['kolej', 'drogi', 'miasto', 'burz', 'pociagi', 'surowce', 'mapa'])
    const wszystkie = ulozPolke(polka()).flatMap(m => ('w' in m ? m.w : [m]))
    expect(wszystkie.map(n => n.id).sort()).toEqual(NARZEDZIA.map(n => n.id).sort())
    // Wysunięta szuflada ma się zmieścić w jednym rzędzie z resztą
    for (const m of ulozPolke(polka())) if ('w' in m) expect(m.w.length).toBeLessThanOrEqual(7)
  })

  it('szuflada z jedną rzeczą jest po prostu tą rzeczą', () => {
    const bezDrog = NARZEDZIA.filter(n => n.grupa !== 'drogi' || n.id === 'droga')
    expect(bezDrog.length).toBeGreaterThan(LUZEM)
    expect(ulozPolke(bezDrog).map(m => m.id)).toEqual(['kolej', 'droga', 'miasto', 'burz', 'pociagi', 'surowce', 'mapa'])
  })

  it('klawisze zostały przy swoich narzędziach', () => {
    const klawisze = Object.fromEntries(NARZEDZIA.filter(n => n.klawisz).map(n => [n.klawisz, n.id]))
    expect(klawisze).toEqual({
      1: 'tory',
      2: 'stacja',
      3: 'budynki',
      4: 'droga',
      5: 'most',
      6: 'tramwaj',
      7: 'autobus',
      8: 'trakcja',
      9: 'burz',
      0: 'dzialka',
      I: 'surowce',
      M: 'mapa'
    })
    expect(Object.keys(GRUPY)).toEqual(['kolej', 'drogi', 'miasto'])
  })
})

describe('menu pod mapką', () => {
  const wiersze = wierszeMenu()

  it('na wierzchu stoją trzy rzeczy, a w dziale najwyżej osiem', () => {
    expect(
      wiersze
        .filter(w => w.tekst.includes('wierzch: true'))
        .map(w => w.id)
        .sort()
    ).toEqual(['misje', 'telefon', 'widok'])
    const dzialy = Object.groupBy(wiersze, w => /dzial: '([a-z]+)'/.exec(w.tekst)?.[1] ?? 'gra')
    expect(Object.keys(dzialy).sort()).toEqual(['firma', 'gra', 'ja', 'ludzie', 'zadania'])
    for (const w of Object.values(dzialy)) expect(w!.length).toBeLessThanOrEqual(8)
  })
})
