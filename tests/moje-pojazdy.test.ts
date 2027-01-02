import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from 'vitest'
import {type Component, createSSRApp, h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import {
  DLUGI_POSTOJ,
  dopasuj,
  miejsceDymka,
  pasujeDo,
  porownanie,
  rodzajOf,
  type Sort,
  SORTY,
  uloz,
  zakres,
  zSamochodu,
  zapamietajSort,
  zapamietanySort,
  znakOf
} from '../src/client/ui/pojazdy/lista.ts'
import {odkryte} from '../src/client/odkrywanie.ts'
import {ui} from '../src/client/state.ts'
import {fleetOf, own} from '../src/server/sim/auta.ts'
import {tlumacz} from '../src/server/sim/postoj.ts'
import type {Auto} from '../src/server/types.ts'
import type {AutoInfo, Me, Powod, TrainSummary} from '../src/shared/protocol.ts'
import {Store} from '../src/server/store.ts'
import {Plac} from './plac.ts'
import {TestGame} from './pomoc.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'

const TERAZ = 10_000_000
const TU = {x: 0, y: 0}

const pojazd = (id: number, reszta: Partial<TrainSummary> = {}): TrainSummary => ({
  id,
  name: `Pojazd ${id}`,
  type: 'en57',
  layer: 'rail',
  cars: 1,
  status: 'jazda',
  driver: 'Halina',
  earned: 0,
  x: 0,
  y: 0,
  people: 0,
  seats: 36,
  stops: [1, 2],
  next: 0,
  siec: 1,
  najem: 100,
  ...reszta
})
const auto: Powod = {text: 'Drogę zagradza auto. Kierowca trąbi i liczy do dziesięciu.', x: 5, y: 6}
const ulozone = (lista: readonly TrainSummary[], sort: Sort): number[] => uloz(lista, porownanie(sort, TU, TERAZ))

const nie = (): never => {
  throw new Error('zablokowane')
}
const co = (reszta: Partial<TrainSummary>) => znakOf(pojazd(1, reszta), TERAZ)?.co
/** Gdzie na ekranie jest ikonka */
const znak = (top: number, left = 885) => ({left, top, right: left + 32, bottom: top + 43})
const narysuj = (co: Component, props: Record<string, unknown>): Promise<string> =>
  renderToString(createSSRApp({render: () => h(co, props)}))

const flota = [
  pojazd(10, {name: 'Żuraw', earned: 500, x: 30}),
  pojazd(11, {name: 'Elf', earned: 9000, x: 10, status: 'brak-pradu', powod: {...auto, rada: 'drut'}, stoi: 0}),
  pojazd(12, {name: 'Dart 10', earned: 70, x: 20, status: 'garaz', garaz: {powod: 'Nie było dla niego wolnego toru.', cena: 0}}),
  pojazd(13, {name: 'Dart 9', earned: 70, x: 5, status: 'postoj', powod: auto, stoi: TERAZ - DLUGI_POSTOJ})
]

afterEach(() => vi.unstubAllGlobals())

describe('kolejność na liście pojazdów', () => {
  it('każdy wybór układa po swojemu, a domyślny zaczyna od ostatnio kupionych', () => {
    expect(ulozone(flota, 'kupione')).toEqual([13, 12, 11, 10])
    expect(ulozone(flota, 'zarobek')).toEqual([11, 10, 13, 12])
    // Pojazdu z garażu nie ma na mapie, więc nie jest blisko
    expect(ulozone(flota, 'blisko')).toEqual([13, 11, 10, 12])
    expect(ulozone(flota, 'klopoty')).toEqual([11, 12, 13, 10])
    // Dziewiątka przed dziesiątką, a Ż za E
    expect(ulozone(flota, 'nazwa')).toEqual([13, 12, 11, 10])
  })

  it('odświeżenie nie rusza żadnego wiersza, choćby wszystko się zmieniło', () => {
    for (const sort of SORTY) {
      const bylo = ulozone(flota, sort)
      const inne = flota.map((t, i) =>
        pojazd(t.id, {
          name: t.name,
          earned: [1, 2, 3, 4][i]! * 10_000,
          x: 1000 - t.x * 7,
          status: (['wykolejony', 'jazda', 'stacja', 'brak-trasy'] as const)[i]!
        })
      )
      // Serwer też nie obiecuje kolejności
      for (const nowe of [inne, inne.toReversed()])
        expect(dopasuj(bylo, nowe, porownanie(sort, {x: 500, y: 9}, TERAZ + 1)), sort).toBe(bylo)
    }
  })

  it('nowy pojazd wchodzi tam, gdzie pasuje, sprzedany znika, a reszta zostaje na swoich miejscach', () => {
    const nowy = pojazd(20, {name: 'Fala', earned: 0, x: 7})
    const wTrakcie = [...flota.filter(t => t.id !== 11), nowy]
    const po = (sort: Sort): readonly number[] => dopasuj(ulozone(flota, sort), wTrakcie, porownanie(sort, TU, TERAZ))
    expect(po('kupione')).toEqual([20, 13, 12, 10])
    expect(po('zarobek')).toEqual([10, 13, 12, 20])
    expect(po('blisko')).toEqual([13, 20, 10, 12])
    expect(po('nazwa')).toEqual([13, 12, 20, 10])
    // Kolejność ustalona dawno temu, a dane już inne: dwa nowe naraz nie mieszają starych
    const stare = [10, 12, 13, 11]
    const z = dopasuj(stare, [...flota, nowy, pojazd(21, {earned: 600})], porownanie('zarobek', TU, TERAZ))
    expect(z.filter(id => id < 20)).toEqual(stare)
    expect(z).toHaveLength(6)
  })

  it('wybór zostaje w przeglądarce, a śmieci i zablokowana pamięć dają domyślny', () => {
    const pamiec = new Map<string, string>()
    vi.stubGlobal('localStorage', {getItem: (k: string) => pamiec.get(k) ?? null, setItem: (k: string, v: string) => void pamiec.set(k, v)})
    expect(zapamietanySort()).toBe('kupione')
    for (const sort of SORTY) {
      zapamietajSort(sort)
      expect(zapamietanySort()).toBe(sort)
    }
    pamiec.set([...pamiec.keys()][0]!, 'alfabetycznie-od-tylu')
    expect(zapamietanySort()).toBe('kupione')
    vi.stubGlobal('localStorage', {getItem: nie, setItem: nie})
    expect(() => zapamietajSort('nazwa')).not.toThrow()
    expect(zapamietanySort()).toBe('kupione')
  })

  it('numery rosną z zakupem, a statek liczy się od kupna, nie od pierwszego kapitana', () => {
    const {g, p, stacje} = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
    const stary = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    const nowy = statek(g, p, 'tramwaj-wodny', stacje[1]!)
    // Nowszy dostał kapitana pierwszy, więc numer jego kursu jest mniejszy
    const [kursNowego, kursStarego] = [zatrudnij(g, p, nowy, stacje), zatrudnij(g, p, stary, stacje)]
    expect(kursNowego).toBeLessThan(kursStarego)
    expect(ulozone(g.do(p, {t: 'pociagi'}).trains!, 'kupione')).toEqual([kursNowego, kursStarego])
  })
})

/** Dwie przystanie i lista, o którą pyta panel; bez `wszystkie` pyta tak jak mapa */
function port() {
  const l = linia(new TestGame(new Store(':memory:'), 5), 2, {seed: 5})
  const lista = (wszystkie?: true): TrainSummary[] => l.g.do(l.p, {t: 'pociagi', ...(wszystkie && {wszystkie})}).trains!
  return {...l, lista}
}

describe('statki na liście', () => {
  it('jest na niej każdy własny statek, także taki, który nigdy nie miał kapitana', () => {
    const {g, p, stacje, lista} = port()
    const prom = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    const kometka = statek(g, p, 'wodolot', stacje[1]!)
    const kurs = zatrudnij(g, p, prom, stacje)
    const statki = lista(true).filter(t => rodzajOf(t) === 'woda')
    expect(statki.map(t => t.statek).sort()).toEqual([prom.id, kometka.id].sort())
    expect(statki.find(t => t.statek === kometka.id)).toMatchObject({
      id: kometka.id,
      type: 'statek:wodolot',
      driver: null,
      earned: 0,
      status: 'stacja',
      kolor: kometka.color
    })
    // Mapa, sklep i finanse pytają o kursy, a statek bez kapitana żadnego nie ma
    expect(lista().map(t => t.id)).toEqual([kurs])
  })

  it('z pierwszym kapitanem statek nie pojawia się drugi raz, a cudzego i pożyczonego nie ma wcale', () => {
    const {g, p, stacje, lista} = port()
    const prom = statek(g, p, 'tramwaj-wodny', stacje[0]!)
    const przed = lista(true)
    expect(przed.map(t => t.id)).toEqual([prom.id])
    const kurs = zatrudnij(g, p, prom, stacje)
    const po = lista(true)
    expect(po.map(t => [t.id, t.statek])).toEqual([[kurs, prom.id]])
    expect(dopasuj([prom.id], po, porownanie('kupione', TU, TERAZ))).toEqual([kurs])

    statek(g, p, 'wodolot', stacje[1]!).lent = true
    expect(lista(true)).toHaveLength(1)
    const ola = g.join('ola')
    expect(g.do(ola, {t: 'pociagi', wszystkie: true})).toMatchObject({trains: [], autos: []})
  })

  it('wrak i statek na lawecie mówią, co się z nimi dzieje, także po zwolnieniu kapitana', () => {
    const {g, p, stacje, lista} = port()
    const nowy = statek(g, p, 'wodolot', stacje[0]!)
    const stary = statek(g, p, 'tramwaj-wodny', stacje[1]!)
    g.do(p, {t: 'zwolnij', train: zatrudnij(g, p, stary, stacje)})
    for (const s of [nowy, stary]) {
      const wiersz = (): TrainSummary => lista(true).find(t => t.statek === s.id)!
      expect(znakOf(wiersz(), TERAZ)).toBeNull()
      s.sunk = 1
      expect(wiersz().wrak).toBe(true)
      expect(znakOf(wiersz(), TERAZ)).toMatchObject({co: 'pomoc', opis: 'Na dnie. Załata go każda stocznia.'})
      delete s.sunk
      s.hauled = {until: TERAZ + 120_000, to: 1, since: 0, at: [0, 0], rail: false}
      expect(znakOf(wiersz(), TERAZ)).toMatchObject({co: 'laweta', opis: 'W drodze, 2 min'})
      delete s.hauled
    }
  })
})

const maluch = (reszta: Partial<AutoInfo> = {}): AutoInfo => ({
  id: 70,
  type: 'maluch',
  color: '#e2543c',
  plate: 'ZG RZYT 71',
  owner: 1,
  ownerName: 'Ja',
  x: 30,
  y: 40,
  angle: 0,
  driver: null,
  fuel: 0.29,
  ...reszta
})

describe('samochody na liście', () => {
  it('serwer podaje wszystkie własne, choćby z końca świata, ale tylko tej liście', () => {
    const g = new TestGame(new Store(':memory:'), 5)
    const [ala, ola] = [g.join('ala'), g.join('ola')]
    const postaw = (owner: number, x: number): number => {
      const a: Auto = {
        id: g.world.newId(),
        type: 'maluch',
        color: '#fff',
        plate: 'KR OWA 11',
        owner,
        x,
        y: 0,
        angle: 0,
        v: 0,
        fuel: 1,
        driver: null,
        siren: false
      }
      g.world.addAuto(a)
      own(fleetOf(g.game), a)
      return a.id
    }
    const [blisko, daleko] = [postaw(ala.id, 5), postaw(ala.id, 900)]
    postaw(ola.id, 7)
    expect(g.do(ala, {t: 'pociagi', wszystkie: true}).autos!.map(a => [a.id, a.x])).toEqual([
      [blisko, 5],
      [daleko, 900]
    ])
    expect(g.do(ala, {t: 'pociagi'}).autos).toBeUndefined()
  })

  it('mają swój rodzaj, a znajduje się je także po tablicy', () => {
    const t = zSamochodu(maluch())
    expect(rodzajOf(t)).toBe('auto')
    for (const s of ['maluch', 'zg rzyt', '71']) expect(pasujeDo(t, s), s).toBe(true)
    expect(pasujeDo(t, 'kr owa')).toBe(false)
  })

  it('stoją w kolejności razem z resztą: po numerze, odległości i nazwie', () => {
    const lista = [...flota, zSamochodu(maluch({x: 7, y: 0}))]
    expect(ulozone(lista, 'kupione')[0]).toBe(70)
    expect(ulozone(lista, 'blisko')).toEqual([13, 70, 11, 10, 12])
    expect(ulozone(lista, 'zarobek').at(-1)).toBe(70)
  })

  it('kto ma auto albo statek, ten widzi przycisk „Pojazdy”, choć nie ma jeszcze pociągu', () => {
    const ktos = (stats: Me['stats']): Me => ({goal: 0, level: 1, stats, phone: false, orders: [], misje: [], gears: []}) as unknown as Me
    expect(odkryte('pociagi', ktos({}))).toBe(false)
    expect(odkryte('pociagi', ktos({auta: 1}))).toBe(true)
    expect(odkryte('pociagi', ktos({statki: 1}))).toBe(true)
  })
})

describe('ikonka przy pojeździe', () => {
  it('krótki postój nic nie zgłasza, dłuższy pokazuje zegar, a czerwona czeka na gracza', () => {
    expect(co({})).toBeUndefined()
    expect(co({status: 'postoj', powod: auto, stoi: TERAZ - DLUGI_POSTOJ + 1})).toBeUndefined()
    expect(co({status: 'postoj', powod: auto, stoi: TERAZ - DLUGI_POSTOJ})).toBe('czeka')
    // Cudzy pojazd sam nie odjedzie, ale i jemu należy się chwila
    expect(co({status: 'postoj', powod: {...auto, zawadza: 7}, stoi: TERAZ - 1000})).toBeUndefined()
    expect(co({status: 'postoj', powod: {...auto, zawadza: 7}, stoi: TERAZ - DLUGI_POSTOJ})).toBe('pomoc')
    expect(co({status: 'brak-trasy', stoi: TERAZ})).toBe('pomoc')
    expect(co({status: 'brak-pradu', stoi: TERAZ})).toBe('pomoc')
    // Dźwig przyjeżdża sam, a po zderzeniu pociąg za chwilę rusza
    expect(co({status: 'wykolejony'})).toBe('czeka')
    expect(co({status: 'zderzenie'})).toBeUndefined()
  })

  it('garaż, laweta i zamówienia mają swoje znaki, ale kłopot jest ważniejszy od zamówienia', () => {
    const garaz = {powod: 'Nie było dla niego wolnego toru.', cena: 0}
    expect(co({status: 'garaz', garaz})).toBe('garaz')
    expect(co({status: 'garaz', garaz: {...garaz, dokad: 3}})).toBe('laweta')
    expect(co({zamowien: 2})).toBe('zamowienia')
    expect(co({zamowien: 2, status: 'brak-trasy'})).toBe('pomoc')
  })

  it('serwer pamięta, od kiedy pojazd stoi, choć powód zmienia się w trakcie', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [40, 0]
    ])
    const t = g.pociag('sa133', 20)
    const wiersz = (): TrainSummary => g.do(g.p, {t: 'pociagi'}).trains![0]!
    expect(wiersz().stoi).toBeUndefined()
    tlumacz(g.game, t, auto)
    const od = g.game.time
    expect(wiersz()).toMatchObject({powod: auto, stoi: od})
    g.run(20)
    tlumacz(g.game, t, {...auto, text: 'Czeka na zielone światło.'})
    expect(wiersz().stoi).toBe(od)
    // Ruszył i stanął od nowa: to już następny postój
    tlumacz(g.game, t, null)
    expect(wiersz().stoi).toBeUndefined()
    g.run(5)
    tlumacz(g.game, t, auto)
    expect(wiersz().stoi).toBe(g.game.time)
  })
})

describe('szukanie i rodzaje', () => {
  it('znajduje po kawałku nazwy bez ogonków i po numerze linii', () => {
    const t = pojazd(1, {name: 'Żółta Łódź', linia: '125'})
    for (const s of ['', '  ', 'zolta', 'LODZ', 'lodz zol', '125', '12']) expect(pasujeDo(t, s), s).toBe(true)
    for (const s of ['tramwaj', 'zolta 7']) expect(pasujeDo(t, s), s).toBe(false)
  })

  it('ciężarówki nie są autobusami, choć jeżdżą po tych samych ulicach', () => {
    expect(rodzajOf({layer: 'bus', type: 'tir'})).toBe('ciezarowka')
    expect(rodzajOf({layer: 'bus', type: 'ogorek'})).toBe('bus')
    expect(rodzajOf({layer: 'bus', type: 'ziu-9'})).toBe('bus')
    expect(rodzajOf({layer: 'tram', type: 'lodz-5n'})).toBe('tram')
  })
})

describe('co się rysuje', () => {
  it('z setek wierszy powstaje tylko to, co widać, i trochę zapasu', () => {
    expect(zakres(0, 480, 48, 400)).toEqual([0, 16])
    expect(zakres(4800, 480, 48, 400)).toEqual([94, 116])
    // Lista skróciła się pod palcem, a przewinięcie jeszcze o tym nie wie
    expect(zakres(19_000, 480, 48, 10)).toEqual([10, 10])
    expect(zakres(-200, 480, 48, 3)).toEqual([0, 3])
    expect(zakres(0, 480, 48, 0)).toEqual([0, 0])
  })

  it('dymek staje obok panelu, a na telefonie pod ikonką albo nad nią, zawsze w całości na ekranie', () => {
    const d = {w: 450, h: 260}
    const komputer = {w: 1440, h: 900}
    const panel = {left: 860, top: 12, right: 1428, bottom: 890}
    expect(miejsceDymka(znak(380), panel, d, komputer)).toMatchObject({left: 400, obok: true})
    expect(miejsceDymka(znak(860), panel, d, komputer).top + d.h).toBeLessThanOrEqual(900)
    const telefon = {w: 390, h: 844}
    const arkusz = {left: 0, top: 338, right: 390, bottom: 844}
    const maly = {w: 374, h: 200}
    const nizej = miejsceDymka(znak(420, 8), arkusz, maly, telefon)
    expect(nizej).toMatchObject({left: 8, obok: false})
    expect(nizej.top).toBeGreaterThan(463)
    const wyzej = miejsceDymka(znak(760, 8), arkusz, maly, telefon)
    expect(wyzej.top + maly.h).toBeLessThan(760)
  })
})

describe('wiersz', () => {
  let Wiersz: Component
  let Dymek: Component
  beforeAll(async () => {
    // Układ ekranu pyta o rozmiar okna już przy wczytaniu
    vi.stubGlobal('matchMedia', () => ({matches: false, addEventListener: () => undefined}))
    Wiersz = (await import('../src/client/ui/pojazdy/Wiersz.vue')).default
    Dymek = (await import('../src/client/ui/pojazdy/Dymek.vue')).default
    ui.me = {level: 30, x: 0, y: 0} as Me
  })
  afterAll(() => void (ui.me = null))
  const wiersz = (t: TrainSummary): Promise<string> => narysuj(Wiersz, {t, teraz: TERAZ, dymek: false, y: 0, wys: 43})
  const dymek = (t: TrainSummary): Promise<string> => narysuj(Dymek, {t, znak: znakOf(t, TERAZ), kotwica: null})

  it('kłopot to przycisk z ikonką i opisem dla czytnika, a nie blok z tekstem', async () => {
    const t = pojazd(1, {status: 'postoj', powod: {...auto, zawadza: 7}, stoi: 0})
    const html = await wiersz(t)
    expect(html).toMatch(
      /<button[^>]*class="(?:znak pomoc|pomoc znak)"[^>]*aria-label="Drogę zagradza auto\. Kierowca trąbi i liczy do dziesięciu"/
    )
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('Odeślij go')
    expect(html).not.toContain('Pokaż miejsce')
    // Bez kłopotu zostaje kropka, na której nie da się stanąć klawiaturą
    expect(await wiersz(pojazd(2))).not.toContain('aria-expanded')
  })

  it('statek bez kapitana mówi, że go nie ma, a wrak i laweta nie udają, że stoją na kotwicy', async () => {
    const woda = {
      name: 'Kometka',
      type: 'statek:wodolot',
      layer: 'woda',
      status: 'postoj',
      driver: null,
      seats: 0,
      stops: [],
      statek: 1
    } as const
    const html = await wiersz(pojazd(1, {...woda, stops: []}))
    for (const napis of ['Kometka', 'Na kotwicy', 'Bez kapitana']) expect(html, napis).toContain(napis)
    const wrak = await wiersz(pojazd(1, {...woda, stops: [], wrak: true}))
    expect(wrak).toContain('Na dnie')
    expect(wrak).not.toContain('Na kotwicy')
    const laweta = await wiersz(pojazd(1, {...woda, stops: [], laweta: TERAZ + 5000}))
    expect(laweta).toContain('Na lawecie')
    expect(laweta).not.toContain('Na kotwicy')
  })

  it('samochód ma odległość, tablicę i paliwo, a nie kurs i zarobek', async () => {
    // Między liczbą a jednostką stoi twarda spacja
    const html = (await wiersz(zSamochodu(maluch()))).replaceAll('\u00a0', ' ')
    for (const napis of ['Maluch', '500 m stąd', 'ZG RZYT 71', '29%', 'Paliwo 29%', 'Pokaż: Maluch']) expect(html, napis).toContain(napis)
    for (const napis of ['Bez maszynisty', '0 zł', 'aria-expanded']) expect(html, napis).not.toContain(napis)
    expect(await wiersz(zSamochodu(maluch({driver: {kind: 'gracz', id: 99}})))).toContain('Jedzie nim ktoś obcy')
  })

  it('dymek ma te same czynności, co dawny blok', async () => {
    const zagradza = await dymek(
      pojazd(1, {status: 'postoj', powod: {...auto, zawadza: 7, drugi: {id: 7, name: 'Obcy', kto: 'Olek'}}, stoi: 0, zamowien: 1})
    )
    for (const napis of ['Drogę zagradza auto', 'Pokaż miejsce', 'Odeślij go', 'Obcy', 'Olek', '1 rzecz czeka na najbliższy przystanek'])
      expect(zagradza, napis).toContain(napis)
    expect(await dymek(flota[1]!)).toContain('Powieś drut')
    const garaz = await dymek(flota[2]!)
    for (const napis of ['Nie było dla niego wolnego toru', 'Dowieź na stację', 'Dowóz za darmo']) expect(garaz, napis).toContain(napis)
    expect(await dymek(pojazd(1, {status: 'wykolejony'}))).toContain('Leży i czeka na dźwig')
    expect(await dymek(pojazd(1, {zamowien: 3}))).toContain('3 rzeczy czekają na najbliższy przystanek')
  })

  it('w wierszu jest wszystko, czego szuka się na liście', async () => {
    const html = await wiersz(pojazd(1, {name: 'Elf', linia: 'R1', earned: 987, people: 12, zamowien: 2, status: 'brak-trasy'}))
    for (const napis of ['Elf', 'R1', '987', 'Nie ma dokąd jechać', '12', '/36', '2 rzeczy czekają']) expect(html, napis).toContain(napis)
    expect(html).toContain('Otwórz Elf')
    expect(html).toContain('Pokaż: Elf')
    // Na mapie go nie ma, więc nie ma też czego pokazać
    expect(await wiersz(flota[2]!)).not.toContain('Pokaż: Dart')
  })
})
