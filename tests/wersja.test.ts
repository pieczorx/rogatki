import {io, type Socket} from 'socket.io-client'
import * as parser from 'socket.io-msgpack-parser'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {czytajOdswiezenie, type Faza, fazaPo, nowa, odswiez, wracaPoNowej, zapowiedzNowa} from '../src/client/wersja.ts'
import {Hub} from '../src/server/hub.ts'
import {Store} from '../src/server/store.ts'
import {World} from '../src/server/world.ts'
import {zajawka, ZAJAWKI} from '../src/server/zajawki.ts'
import en from '../src/shared/i18n/en/index.ts'
import {najwieksze, WERSJE} from '../src/shared/nowosci/index.ts'
import type {Zajawka} from '../src/shared/protocol.ts'

const sprzatanie: (() => unknown)[] = []
afterEach(() => sprzatanie.splice(0).forEach(f => f()))

async function serwer(wersja: string): Promise<{hub: Hub; world: World; karta: (auth?: object) => Socket}> {
  const world = new World(new Store(':memory:'), 7)
  const hub = new Hub(world, wersja)
  hub.start()
  const {port} = await hub.open({port: 0, host: '127.0.0.1', strona: 0})
  sprzatanie.push(() => hub.close())
  const karta = (auth: object = {}): Socket => {
    const s = io(`http://127.0.0.1:${port}`, {transports: ['websocket'], parser, auth, reconnection: false, forceNew: true})
    sprzatanie.push(() => s.disconnect())
    s.on('connect', () => s.emit('wejdz', 'klucz-karty-do-testu-wersji', {name: 'Zenek', look: {}, country: 'pl'}))
    return s
  }
  return {hub, world, karta}
}

/** Co usłyszała karta z taką wersją gry, zanim ją wpuszczono albo rozłączono */
async function wejscie(serwera: string, auth: {wersja?: string; jezyk?: unknown} = {}): Promise<{slychac: string[]; zajawka?: Zajawka}> {
  const s = (await serwer(serwera)).karta(auth)
  const slychac: string[] = []
  let zajawka: Zajawka | undefined
  return new Promise(resolve => {
    const koniec = (co: string): void => resolve({slychac: [...slychac, co], ...(zajawka && {zajawka})})
    s.on('nowa-wersja', (z: Zajawka) => {
      slychac.push('nowa-wersja')
      zajawka = z
    })
    s.on('witaj', () => koniec('witaj'))
    s.on('disconnect', koniec)
  })
}

describe('wersja gry', () => {
  it('ta sama wersja wchodzi do gry', async () => {
    expect((await wejscie('b', {wersja: 'b'})).slychac).toEqual(['witaj'])
  })

  it('stara karta słyszy o nowej wersji i zostaje rozłączona, zanim cokolwiek pomyli', async () => {
    expect((await wejscie('b', {wersja: 'a'})).slychac).toEqual(['nowa-wersja', 'io server disconnect'])
    // Karta sprzed sprawdzania wersji nic o sobie nie mówi, a na rozłączenie przez serwer prosi o odświeżenie strony
    expect((await wejscie('b')).slychac).toEqual(['nowa-wersja', 'io server disconnect'])
  })

  it('wersja robocza wpuszcza każdego', async () => {
    expect((await wejscie('', {wersja: 'a'})).slychac).toEqual(['witaj'])
  })

  it('stara karta dostaje numer i najważniejsze tytuły w swoim języku', async () => {
    expect((await wejscie('b', {wersja: 'a', jezyk: 'pl'})).zajawka).toEqual(ZAJAWKI.pl)
    expect((await wejscie('b', {wersja: 'a', jezyk: 'en'})).zajawka).toEqual(ZAJAWKI.en)
    // Karta sprzed 0.10.5 nie mówi, w jakim jest języku, a z sieci może przyjść cokolwiek
    expect((await wejscie('b', {wersja: 'a', jezyk: {toString: 1}})).zajawka).toEqual(ZAJAWKI.pl)
  })

  it('tytuły na zajawce są przetłumaczone, a o bilecie nic tam nie ma', () => {
    const w = WERSJE.find(one => one.id === '0.10')!
    const tytuly = najwieksze(w, 3).map(n => n.tytul)
    const poAngielsku = tytuly.map(t => (en as Record<string, string>)[t])
    expect(poAngielsku).not.toEqual(tytuly)
    expect(zajawka({}, w)).toEqual({wersja: w.id, tytuly})
    expect(zajawka(en, w)).toEqual({wersja: w.id, tytuly: poAngielsku})
    const bilet = WERSJE.flatMap(one => one.nowosci.filter(n => n.oBilecie).map(n => n.tytul))
    expect(bilet.length).toBeGreaterThan(0)
    expect(WERSJE.flatMap(one => zajawka({}, one).tytuly).filter(t => bilet.includes(t))).toEqual([])
  })

  it('na zajawce najpierw są wielkie rzeczy, a mniejsze tylko dopełniają', () => {
    const wersja = WERSJE.find(w => w.id === '0.10')!
    const odwrotnie = {...wersja, nowosci: wersja.nowosci.toReversed()}
    expect(najwieksze(odwrotnie, 3)).toHaveLength(3)
    expect(najwieksze(odwrotnie, 3)[0]).toMatchObject({wielka: true})
  })
})

describe('wyłączenie serwera', () => {
  it('świat zapisuje się od razu, a gracze dowiadują się o aktualizacji, zanim zniknie połączenie', async () => {
    const {hub, world, karta} = await serwer('b')
    const s = karta({wersja: 'b'})
    await new Promise(done => s.once('witaj', done))
    const slychac: string[] = []
    s.on('aktualizacja', () => slychac.push('aktualizacja'))
    const koniec = new Promise(done => s.once('disconnect', powod => done(slychac.push(powod))))
    const zapis = vi.spyOn(world, 'save')

    const stop = hub.stop()
    expect(zapis, 'zapis nie czeka na graczy').toHaveBeenCalledTimes(1)
    await stop
    expect(slychac).toEqual(['aktualizacja'])

    // Świat jest już zapisany, więc nikt nie dostanie zgody na coś, co by przepadło
    const odpowiedz = vi.fn()
    s.emit('zrob', {t: 'nie-ma-takiej'}, odpowiedz)
    await new Promise(done => setTimeout(done, 150))
    expect(odpowiedz).not.toHaveBeenCalled()

    await hub.close()
    await koniec
    // Po „io server disconnect” karta nie łączyłaby się ponownie i mówiłaby o grze w innym oknie
    expect(slychac[1]).toMatch(/^transport/)
  })

  it('bez graczy i bez wątku sieci też się kończy', async () => {
    const hub = new Hub(new World(new Store(':memory:'), 7))
    hub.start()
    await hub.stop()
  })
})

const po = (od: Faza, ...wiesci: Parameters<typeof fazaPo>[1][]): Faza => wiesci.reduce(fazaPo, od)

describe('etapy tej karty', () => {
  it('zapowiedziana przerwa to aktualizacja, a zwykłe zerwanie dalej wygląda jak zerwanie', () => {
    expect(po('gra', 'zapowiedz')).toBe('aktualizacja')
    expect(po('gra', 'zapowiedz', 'zerwane', 'zerwane')).toBe('aktualizacja')
    expect(po('gra', 'zerwane')).toBe('rozlaczono')
  })

  it('ten sam serwer wpuszcza z powrotem, a następne zerwanie nie udaje aktualizacji', () => {
    expect(po('gra', 'zapowiedz', 'zerwane', 'witaj')).toBe('gra')
    expect(po('gra', 'zapowiedz', 'zerwane', 'witaj', 'zerwane')).toBe('rozlaczono')
    expect(po('gra', 'zerwane', 'witaj')).toBe('gra')
  })

  it('z nową wersją nie da się już grać bez odświeżenia, choćby cokolwiek jeszcze przyszło', () => {
    for (const od of ['laczenie', 'gra', 'rozlaczono', 'aktualizacja'] as const) {
      expect(po(od, 'inna-wersja')).toBe('nowa-wersja')
      expect(po(od, 'inna-wersja', 'witaj', 'zapowiedz', 'zerwane')).toBe('nowa-wersja')
    }
  })

  it('kto dopiero wchodzi, zostaje na ekranie startowym', () => {
    expect(po('laczenie', 'zapowiedz', 'zerwane')).toBe('laczenie')
    expect(po('laczenie', 'zapowiedz', 'zerwane', 'witaj')).toBe('gra')
  })
})

const nie = (): never => {
  throw new Error('SecurityError')
}

describe('odświeżenie', () => {
  const pamiec = new Map<string, string>()
  const reload = vi.fn()
  const pytanie = vi.fn<() => Promise<{ok: boolean}>>()
  beforeEach(() => {
    vi.useFakeTimers()
    pamiec.clear()
    reload.mockClear()
    pytanie.mockReset().mockResolvedValue({ok: true})
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => pamiec.get(k) ?? null,
      setItem: (k: string, v: string) => void pamiec.set(k, v)
    })
    vi.stubGlobal('location', {reload})
    vi.stubGlobal('fetch', pytanie)
    Object.assign(nowa, {wersja: '', tytuly: [], wDrodze: false, odswieza: false})
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const zajawka = {wersja: '99', tytuly: ['Latające tramwaje']}

  it('samo nic się nie odświeża, a po przycisku wraca się prosto do gry', async () => {
    zapowiedzNowa(zajawka)
    expect(nowa).toMatchObject({...zajawka, wDrodze: false})
    vi.advanceTimersByTime(3_600_000)
    expect(reload).not.toHaveBeenCalled()
    expect(wracaPoNowej()).toBe(false)
    await odswiez()
    expect(reload).toHaveBeenCalledTimes(1)
    expect(wracaPoNowej()).toBe(true)
    // Kto zajrzy tu za godzinę, zaczyna od ekranu startowego
    vi.advanceTimersByTime(3_600_000)
    expect(wracaPoNowej()).toBe(false)
  })

  it('gdy wraca ta sama stara gra, mówi o tym i czeka na gracza, zamiast kręcić się w kółko', async () => {
    zapowiedzNowa(zajawka, '1', 'stara')
    await odswiez()
    // To samo zbudowanie co przed odświeżeniem
    nowa.odswieza = false
    for (let i = 0; i < 5; i++) zapowiedzNowa(zajawka)
    expect(nowa.wDrodze).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)
    await odswiez()
    expect(reload).toHaveBeenCalledTimes(2)
    // Odświeżenie coś dało, tylko tymczasem wyszła jeszcze nowsza
    zapowiedzNowa(zajawka, '1', 'nowsza')
    expect(nowa.wDrodze).toBe(false)
  })

  it('bez serwera strona zostaje, a przycisk działa dalej', async () => {
    zapowiedzNowa(zajawka)
    pytanie.mockResolvedValueOnce({ok: false}).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    for (let i = 0; i < 2; i++) {
      await odswiez()
      expect(reload).not.toHaveBeenCalled()
      expect(nowa).toMatchObject({wDrodze: true, odswieza: false})
    }
    await odswiez()
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('wolna sieć nie zamyka drogi, a dwa kliknięcia to jedno odświeżenie', async () => {
    pytanie.mockRejectedValue(new DOMException('', 'TimeoutError'))
    await Promise.all([odswiez(), odswiez()])
    expect(reload).toHaveBeenCalledTimes(1)
    // Ktoś przerwał wczytywanie
    vi.advanceTimersByTime(10_000)
    await odswiez()
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('tryb prywatny też się odświeża, tylko wita go ekran startowy', async () => {
    vi.stubGlobal('sessionStorage', {getItem: nie, setItem: nie})
    zapowiedzNowa(zajawka)
    expect(nowa.wDrodze).toBe(false)
    await odswiez()
    expect(reload).toHaveBeenCalledTimes(1)
    expect(wracaPoNowej()).toBe(false)
  })

  it('poprawka bez nowego numeru i serwer, który nic nie mówi, nie chwalą się niczym', () => {
    for (const z of [undefined, {wersja: WERSJE[0]!.id, tytuly: ['Znane']}]) {
      zapowiedzNowa(z)
      expect(nowa).toMatchObject({wersja: '', tytuly: []})
    }
  })

  it('rozumie zapis wersji 0.10 i nie przejmuje się śmieciami', () => {
    expect(czytajOdswiezenie('1798800000000')).toEqual({z: '', o: 1_798_800_000_000})
    expect(czytajOdswiezenie('{"z":"a","o":5}')).toEqual({z: 'a', o: 5})
    for (const zapis of [null, 'null', '{}', '"x"', '{"z":1,"o":"y"}', '[]']) expect(czytajOdswiezenie(zapis)).toBeNull()
    pamiec.set('wykolejka-nowa-wersja', String(Date.now() - 1000))
    expect(wracaPoNowej()).toBe(true)
    pamiec.set('wykolejka-nowa-wersja', '{popsute')
    expect(wracaPoNowej()).toBe(false)
  })
})
