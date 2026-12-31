import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {createSSRApp, h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import {actions} from '../src/client/state.ts'
import {grupy, KROK, listaDojazdow} from '../src/client/ui/dojada.ts'
import PojazdyStacji from '../src/client/ui/panele/PojazdyStacji.vue'
import WierszKrotki from '../src/client/ui/pojazdy/WierszKrotki.vue'
import type {Action, ActionResult, Dojazd, Dojazdy, StationInfo} from '../src/shared/protocol.ts'

type Pytaj = (a: Extract<Action, {t: 'dojada'}>) => Promise<ActionResult>

const pojazd = (id: number, owner = 1): Dojazd => ({id, type: 'sa133', name: `P${id}`, owner, ownerName: `G${owner}`, far: id})
const odpowiedz = (n: number, reszta: Partial<Dojazdy> = {}): ActionResult => ({
  ok: true,
  dojazdy: {lista: Array.from({length: n}, (_, i) => pojazd(i)), pasuje: n, razem: n, moich: n, ...reszta}
})

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('zakładka z pojazdami, które mogą dojechać', () => {
  it('nie pyta o nic, dopóki ktoś jej nie otworzy, i zaczyna od tych, które stoją', async () => {
    const pytaj = vi.fn<Pytaj>(async () => odpowiedz(3))
    const l = listaDojazdow(7, pytaj)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(l.karta.value).toBe('stoja')
    expect(pytaj).not.toHaveBeenCalled()

    l.otworz('dojada')
    expect(l.laduje.value).toBe(true)
    expect(l.wynik.value).toBeNull()
    await vi.advanceTimersByTimeAsync(1)
    expect(pytaj).toHaveBeenCalledTimes(1)
    expect(pytaj.mock.calls[0]![0]).toEqual({t: 'dojada', station: 7, ile: KROK})
    expect(l.wynik.value?.razem).toBe(3)
    expect(l.laduje.value).toBe(false)
    // Następny przystanek ma własną listę i też zaczyna od pierwszej zakładki
    expect(listaDojazdow(8, pytaj).karta.value).toBe('stoja')
  })

  it('pyta dalej, dopóki serwer liczy, a potem odświeża się tylko otwarta', async () => {
    let zostalo = 5
    const pytaj = vi.fn<Pytaj>(async () => (zostalo-- > 0 ? {ok: true, pending: true} : odpowiedz(1)))
    const l = listaDojazdow(7, pytaj)
    l.otworz('dojada')
    await vi.advanceTimersByTimeAsync(2000)
    expect(pytaj).toHaveBeenCalledTimes(6)
    expect(l.wynik.value?.razem).toBe(1)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(pytaj).toHaveBeenCalledTimes(7)
    l.otworz('stoja')
    await vi.advanceTimersByTimeAsync(60_000)
    expect(pytaj).toHaveBeenCalledTimes(7)
    l.otworz('dojada')
    // Stara lista zostaje na ekranie, zanim przyjdzie nowa
    expect(l.wynik.value).not.toBeNull()
    l.zamknij()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(pytaj).toHaveBeenCalledTimes(8)
  })

  it('szuka dopiero po chwili ciszy, a spóźniona odpowiedź niczego nie psuje', async () => {
    const czekaja: ((r: ActionResult) => void)[] = []
    const pytaj = vi.fn<Pytaj>(() => new Promise(gotowe => void czekaja.push(gotowe)))
    const l = listaDojazdow(7, pytaj)
    l.otworz('dojada')
    l.szukaj('p')
    l.szukaj('pośpieszny')
    await vi.advanceTimersByTimeAsync(300)
    expect(pytaj).toHaveBeenCalledTimes(2)
    expect(pytaj.mock.calls[1]![0]).toMatchObject({szukaj: 'pospieszny'})
    czekaja[1]!(odpowiedz(1))
    await vi.advanceTimersByTimeAsync(1)
    czekaja[0]!(odpowiedz(30))
    await vi.advanceTimersByTimeAsync(1)
    expect(l.wynik.value?.razem).toBe(1)
    l.zamknij()
  })

  it('dokłada po kawałku, zwęża do własnych i mówi, gdy lista nie przyszła', async () => {
    let dziala = true
    const pytaj = vi.fn<Pytaj>(async a => {
      if (!dziala) return {ok: false, error: 'Brak połączenia'}
      return odpowiedz(Math.min(a.ile!, 95), {pasuje: a.moje ? 10 : 95, razem: 95, moich: 10})
    })
    const l = listaDojazdow(7, pytaj)
    l.otworz('dojada')
    await vi.advanceTimersByTimeAsync(1)
    expect(l.wiecej.value).toBe(55)
    l.pokazWiecej()
    await vi.advanceTimersByTimeAsync(1)
    l.pokazWiecej()
    await vi.advanceTimersByTimeAsync(1)
    expect(l.wynik.value?.lista).toHaveLength(95)
    expect(l.wiecej.value).toBe(0)
    l.tylkoMoje(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(pytaj.mock.lastCall![0]).toMatchObject({moje: true, ile: KROK})
    dziala = false
    l.ponow()
    await vi.advanceTimersByTimeAsync(1)
    expect(l.blad.value).toBe(true)
    expect(l.wynik.value).not.toBeNull()
    l.zamknij()
  })

  it('dzieli na moje i cudze, a pustej grupy nie ma', () => {
    const lista = [pojazd(1, 1), pojazd(2, 5), pojazd(3, 6)]
    expect(grupy(lista, 1).map(g => [g.czyje, g.lista.map(w => w.id)])).toEqual([
      ['moje', [1]],
      ['cudze', [2, 3]]
    ])
    expect(grupy(lista.slice(1), 1).map(g => g.czyje)).toEqual(['cudze'])
  })

  it('w panelu jest zawsze, z rolami i numerami zakładek, także gdy nic nie stoi', async () => {
    const pytaj = vi.spyOn(actions, 'act')
    for (const [layer, druga] of [
      ['rail', 'Mogą dojechać'],
      ['woda', 'Mogą dopłynąć']
    ] as const) {
      const s = {id: 7, layer, name: 'A', x: 0, y: 0} as StationInfo
      const html = await renderToString(createSSRApp({render: () => h(PojazdyStacji, {s, stoja: []})}))
      expect(html).toContain('role="tablist"')
      expect(html).toMatch(/role="tab"[^>]*data-karta="stoja"[^>]*aria-selected="true"/)
      expect(html).toMatch(/role="tab"[^>]*data-karta="dojada"[^>]*aria-selected="false"/)
      expect(html).toContain('role="tabpanel"')
      expect(html).toContain(druga)
      expect(html).toMatch(layer === 'woda' ? /nie cumuje/ : /nie stoi/)
      // Liczba przy drugiej zakładce pojawia się dopiero po wczytaniu
      expect(html.match(/class="liczba"/g)).toHaveLength(1)
    }
    expect(pytaj).not.toHaveBeenCalled()
  })

  it('oba rodzaje wierszy mówią, czyje to i co robi, a o drodze tylko te z daleka', async () => {
    const rysuj = (w: Dojazd, tutaj: boolean): Promise<string> =>
      renderToString(createSSRApp({render: () => h(WierszKrotki, {w, layer: 'rail', tutaj})}))
    const obcy: Dojazd = {...pojazd(35, 9), name: 'Pośpieszny', linia: '7', status: 'jazda', kurs: true}
    const daleki = await rysuj(obcy, false)
    for (const slowo of ['Pośpieszny', '>7<', 'G9 · W drodze', '350 m'.replace(' ', '\u00a0'), 'Staje tu w kursie'])
      expect(daleki).toContain(slowo)
    expect(await rysuj({...obcy, jedzie: true}, false)).toContain('Jedzie tutaj')
    const stojacy = await rysuj({...obcy, far: 0, status: 'stacja', stoi: true}, true)
    expect(stojacy).toContain('Stoi na przystanku')
    expect(stojacy).not.toMatch(/Staje tu w kursie|class="daleko"/)
    expect(await rysuj({...pojazd(1), statek: '#fff', type: 'tramwaj-wodny', stoi: true}, false)).toContain('Stoi tutaj')
  })
})
