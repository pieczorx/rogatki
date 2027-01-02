import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {przejscie, wezWiadukt} from '../src/client/przejscie.ts'
import {EMPTY} from '../src/client/plany/plan.ts'
import {type Nad, ui} from '../src/client/state.ts'

// Przycisk „Wiadukt zamiast przejazdu” nie ucieka spod wskaźnika, który do niego jedzie

const wskaz = (nad: Nad | null): void => void (ui.plan = {...EMPTY, nad})
const A: Nad = {at: {x: 5, y: 5}, dir: 2, cena: 800}
const B: Nad = {at: {x: 9, y: 5}, dir: 2, cena: 800}

beforeEach(() => {
  vi.useFakeTimers()
  ui.tool = {kind: 'tor', layer: 'rail'}
  ui.plan = null
  ui.panel = null
})
afterEach(() => {
  ui.tool = null
  vi.useRealTimers()
})

describe('propozycja wiaduktu', () => {
  it('pojawia się od razu i zostaje jeszcze kilka sekund po zejściu z tego miejsca', () => {
    wskaz(A)
    expect(przejscie.nad?.at).toEqual(A.at)
    wskaz(null)
    vi.advanceTimersByTime(4000)
    expect(przejscie.nad?.at).toEqual(A.at)
    vi.advanceTimersByTime(3000)
    expect(przejscie.nad).toBeNull()
  })

  it('pola mijane po drodze do przycisku go nie podmieniają, dopiero postój na innej przeszkodzie', () => {
    wskaz(A)
    for (const nad of [B, null, B, A, null]) {
      wskaz(nad)
      vi.advanceTimersByTime(100)
      expect(przejscie.nad?.at).toEqual(A.at)
    }
    wskaz(B)
    vi.advanceTimersByTime(500)
    expect(przejscie.nad?.at).toEqual(B.at)
  })

  it('klawisz otwiera menu z tym miejscem, a bez propozycji i bez narzędzia nie robi nic', () => {
    expect(wezWiadukt()).toBe(false)
    wskaz(A)
    wskaz(null)
    expect(wezWiadukt()).toBe(true)
    expect(ui.panel).toMatchObject({kind: 'mosty', karta: 'wiadukt', nad: {at: A.at, dir: 2}})
    ui.tool = null
    expect(przejscie.nad).toBeNull()
    expect(wezWiadukt()).toBe(false)
  })
})
