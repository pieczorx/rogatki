import {nextTick} from 'vue'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {BanerInfo, StanBanera} from '../src/shared/banery.ts'
import type {Me} from '../src/shared/protocol.ts'
import {bezMiejsca, doPokazania, magazyn, moje, odloz, otworzMoje, postaw} from '../src/client/banery.ts'
import {openPanel, ui, useTool} from '../src/client/state.ts'

const baner = (id: number, state: StanBanera = 'wisi', ozdoba: number | null = null): BanerInfo => ({
  id,
  type: 'baner-tablica',
  state,
  picture: 'a'.repeat(64),
  ozdoba,
  until: null,
  months: 1,
  stop: null
})
const numery = (lista: readonly BanerInfo[]): number[] => lista.map(b => b.id)
async function serwerMowi(...lista: BanerInfo[]): Promise<void> {
  moje.value = lista
  await nextTick()
}

beforeEach(() => vi.stubGlobal('window', globalThis))
afterEach(async () => {
  ui.phase = 'start'
  ui.me = null
  openPanel(null)
  useTool(null)
  await serwerMowi()
  magazyn.odlozone.clear()
  magazyn.gdzie = false
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('zapłacony baner bez miejsca', () => {
  it('czeka tylko to, za co zapłacono i co nigdzie nie stoi', async () => {
    const stany: StanBanera[] = ['szkic', 'pusty', 'czeka', 'wisi', 'zmiana', 'sprawdzany', 'odrzucony', 'wstrzymany', 'minal', 'koniec']
    await serwerMowi(...stany.map((s, i) => baner(i, s)), baner(20, 'wisi', 7), baner(21, 'czeka', 8))
    expect(bezMiejsca.value.map(b => b.state)).toEqual(['pusty', 'czeka', 'wisi', 'zmiana'])
  })

  it('kartka nie znika sama, także po nowych wiadomościach z serwera, a dopiero po „Nie teraz”', async () => {
    await serwerMowi(baner(1, 'czeka'))
    expect(numery(doPokazania.value)).toEqual([1])
    await serwerMowi(baner(1, 'wisi'))
    expect(numery(doPokazania.value)).toEqual([1])
    odloz()
    expect(doPokazania.value).toEqual([])
    expect(magazyn.gdzie, 'mówi, gdzie go potem szukać').toBe(true)
    // W menu i w „Drobiazgach” liczba zostaje
    expect(numery(bezMiejsca.value)).toEqual([1])
    await serwerMowi(baner(1, 'wisi'))
    expect(doPokazania.value).toEqual([])
    expect(magazyn.gdzie).toBe(true)
  })

  it('odłożenie jednego nie ucisza następnego ani tego, który stał i wrócił', async () => {
    await serwerMowi(baner(1))
    odloz()
    await serwerMowi(baner(1), baner(2, 'czeka'))
    expect(numery(doPokazania.value)).toEqual([2])
    await serwerMowi(baner(1, 'wisi', 9), baner(2, 'czeka', 10))
    expect(magazyn.gdzie, 'nic już nie czeka').toBe(false)
    await serwerMowi(baner(1), baner(2, 'czeka', 10))
    expect(numery(doPokazania.value)).toEqual([1])
  })

  it('„Moje banery” otwiera ten, który czeka, a gdy jest wybór, całą listę', async () => {
    await serwerMowi(baner(1, 'wisi', 9), baner(2))
    otworzMoje()
    expect(ui.panel).toEqual({kind: 'baner', id: 2})
    await serwerMowi(baner(1), baner(2))
    otworzMoje()
    expect(ui.panel).toEqual({kind: 'baner', id: 0})
    await serwerMowi(baner(1, 'wisi', 9))
    otworzMoje()
    expect(ui.panel).toEqual({kind: 'baner', id: 0})
    postaw(baner(2))
    expect(ui.tool).toEqual({kind: 'ozdoba', type: 'baner-tablica', baner: 2})
    expect(ui.panel).toBeNull()
  })

  it('o banery pyta się zaraz po wejściu do gry, bez otwierania żadnego panelu', async () => {
    vi.useFakeTimers()
    const pytania: string[] = []
    vi.stubGlobal('fetch', (adres: string) => {
      pytania.push(adres)
      return Promise.resolve(Response.json({banery: [baner(5)], odmowa: null}))
    })
    ui.me = {id: 3} as Me
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(pytania).toEqual([])
    ui.phase = 'gra'
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(pytania).toContain('/api/banery/moje')
    expect(numery(doPokazania.value)).toEqual([5])
  })
})
