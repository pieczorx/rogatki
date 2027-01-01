import type {IncomingMessage, ServerResponse} from 'node:http'
import {monitorEventLoopDelay, performance} from 'node:perf_hooks'
import {Worker} from 'node:worker_threads'
import type {Odpowiedz, Pytanie} from './analityka-watek.ts'
import {ktoPyta} from './analityka/czysto.ts'
import type {Raporty} from './analityka/raporty.ts'
import type {Kto, Polecenie, Powod, Watek, Wpis} from './analityka/wpisy.ts'
import type {Load} from './hub.ts'
import {plikWatku} from './watek.ts'

/**
 * Statystyki widziane z gry. Wszystko tutaj tylko dopisuje do kolejki w pamięci, a raz na sekundę oddaje ją wątkowi,
 * który pisze do osobnej bazy. Gdy ten nie nadąża albo padł, przepadają statystyki, nigdy gra.
 *
 * Nowe zdarzenie z gry to jedna linijka: `zdarzenie('nazwa', {gracz: p.id, co: 'czego dotyczy'})`. Spis jest w
 * docs/ANALITYKA.md. Dopóki nikt nie zawoła `wlaczAnalityke`, na przykład w testach, wszystkie te funkcje nic nie robią.
 */

/** Tyle wpisów czeka najwyżej w pamięci; następne przepadają */
const KOLEJKA = 5000
/** Tyle paczek może czekać na zapis, zanim następne zaczną się zbierać tutaj */
const W_DRODZE = 3
const CO_ILE_MS = 1000
const PORZADKI_MS = 60 * 60_000
/** Panel zamknięty od tylu minut: wątek do czytania oddaje pamięć */
const CZYTA_MS = 2 * 60_000
/** Sterta wątku, w megabajtach. Cały serwer ma na wszystko 900 MB (deploy/Dockerfile), więc statystyki nie mogą rosnąć same. */
const STERTA = {pisze: 48, czyta: 128}
const ODPOWIEDZ_MS = 30_000
/** Po takim czasie od awarii wątek dostaje drugą szansę */
const PONOW_MS = 10 * 60_000
const KONIEC_MS = 1500

interface Czytelnik {
  watek: Worker
  czekaja: Map<number, {tak: (wynik: unknown) => void; nie: (error: Error) => void; zegar: NodeJS.Timeout}>
  koniec: NodeJS.Timeout
}

export class Analityka {
  readonly plik: string
  /** Która wersja gry teraz działa; zapisuje się przy błędach */
  readonly wersja: string
  readonly #stan = new Int32Array(new SharedArrayBuffer(8))
  #watek: Worker | null = null
  /** Po kolei, jak przychodziło: po usunięciu gracza nie może już wejść nic, co było wcześniej */
  #kolejka: (Wpis | Polecenie)[] = []
  #zwyklych = 0
  #zgubione = 0
  #czyta: Czytelnik | null = null
  #pytan = 0
  readonly #zegary: NodeJS.Timeout[] = []
  readonly #opoznienie = monitorEventLoopDelay({resolution: 20})
  #procesor = {usage: process.cpuUsage(), at: performance.now()}

  constructor(plik: string, wersja: string) {
    this.plik = plik
    this.wersja = wersja
    this.#wstan()
    this.#opoznienie.enable()
    this.#zegary.push(setInterval(() => this.oddaj(), CO_ILE_MS).unref())
    this.#zegary.push(setInterval(() => this.polecenie(['sprzataj', {czas: Date.now()}]), PORZADKI_MS).unref())
    this.#zegary.push(setTimeout(() => this.polecenie(['sprzataj', {czas: Date.now()}]), 60_000).unref())
  }

  #wstan(): void {
    const workerData: Watek = {rola: 'pisze', plik: this.plik, stan: this.#stan}
    Atomics.store(this.#stan, 0, 0)
    try {
      const watek = new Worker(plikWatku('analityka-watek'), {workerData, resourceLimits: {maxOldGenerationSizeMb: STERTA.pisze}})
      watek.unref()
      watek.on('error', error => {
        console.error('[statystyki] wątek padł, gra idzie dalej:', error.message)
        if (this.#watek === watek) this.#watek = null
        setTimeout(() => this.#watek ?? this.#wstan(), PONOW_MS).unref()
      })
      this.#watek = watek
    } catch (error) {
      console.error('[statystyki] wątek nie wstał, gra idzie dalej:', error)
    }
  }

  wpis(w: Wpis): void {
    if (this.#zwyklych >= KOLEJKA) {
      this.#zgubione++
      return
    }
    this.#zwyklych++
    this.#kolejka.push(w)
  }

  /** Zgody i usuwanie danych nigdy nie przepadają, choćby kolejka była pełna */
  polecenie(p: Polecenie): void {
    this.#kolejka.push(p)
  }

  /** Oddaje wątkowi to, co się zebrało, chyba że nie zapisał jeszcze poprzednich paczek */
  oddaj(): void {
    if (!this.#watek || !this.#kolejka.length || Atomics.load(this.#stan, 0) >= W_DRODZE) return
    Atomics.add(this.#stan, 0, 1)
    this.#watek.postMessage(this.#kolejka)
    this.#kolejka = []
    this.#zwyklych = 0
  }

  /** Raz na minutę: kto jeszcze gra i jak się ma serwer */
  minuta(load: Load, graja: [nr: number, poziom: number][]): void {
    const czas = Date.now()
    const uzyte = process.cpuUsage(this.#procesor.usage)
    const cpu = (uzyte.user + uzyte.system) / 1000 / (performance.now() - this.#procesor.at)
    this.#procesor = {usage: process.cpuUsage(), at: performance.now()}
    const opoznienie = this.#opoznienie.percentile(99) / 1e6
    this.#opoznienie.reset()
    if (graja.length) this.wpis(['puls', {czas, graja}])
    this.wpis([
      'zdrowie',
      {
        czas,
        online: load.online,
        pociagi: load.trains,
        takt: load.step,
        p99: load.p99,
        najgorszy: load.worst,
        zapis: load.save,
        opoznienie: Number.isFinite(opoznienie) ? opoznienie : 0,
        cpu,
        pamiec: load.memory,
        sterta: load.heap,
        zgubione: this.#zgubione
      }
    ])
    this.#zgubione = 0
  }

  // --- Dla panelu ---

  #czytelnik(): Czytelnik {
    if (this.#czyta) {
      this.#czyta.koniec.refresh()
      return this.#czyta
    }
    const workerData: Watek = {rola: 'czyta', plik: this.plik, stan: this.#stan}
    const watek = new Worker(plikWatku('analityka-watek'), {workerData, resourceLimits: {maxOldGenerationSizeMb: STERTA.czyta}})
    watek.unref()
    const czekaja: Czytelnik['czekaja'] = new Map()
    const ten: Czytelnik = {watek, czekaja, koniec: setTimeout(() => this.#zamknijCzytelnika(ten), CZYTA_MS).unref()}
    watek.on('message', (odpowiedz: Odpowiedz | object) => {
      if (!Array.isArray(odpowiedz)) return
      const [nr, blad, wynik] = odpowiedz as Odpowiedz
      const kto = czekaja.get(nr)
      if (!kto) return
      czekaja.delete(nr)
      clearTimeout(kto.zegar)
      if (blad === null) kto.tak(wynik)
      else kto.nie(new Error(blad))
    })
    watek.on('error', error => this.#zamknijCzytelnika(ten, error))
    this.#czyta = ten
    return ten
  }

  #zamknijCzytelnika(c: Czytelnik, error = new Error('Wątek statystyk się zamknął')): void {
    if (this.#czyta === c) this.#czyta = null
    clearTimeout(c.koniec)
    for (const {nie, zegar} of c.czekaja.values()) {
      clearTimeout(zegar)
      nie(error)
    }
    c.czekaja.clear()
    void c.watek.terminate()
  }

  /** Raport z raporty.ts, policzony w osobnym wątku */
  pytaj<K extends keyof Raporty>(co: K, args: Raporty[K]['args']): Promise<Raporty[K]['wynik']> {
    const c = this.#czytelnik()
    const nr = ++this.#pytan
    return new Promise((tak, nie) => {
      // Zapytanie, które się zapętliło, zabiera wątek ze sobą; następne dostanie nowy
      const zegar = setTimeout(() => this.#zamknijCzytelnika(c, new Error('Statystyki liczą się za długo')), ODPOWIEDZ_MS).unref()
      c.czekaja.set(nr, {tak: tak as (wynik: unknown) => void, nie, zegar})
      c.watek.postMessage([nr, co, args] satisfies Pytanie)
    })
  }

  /** Dopisuje resztę i czeka na nią najwyżej chwilę. Woła się to na samym końcu, gdy świat jest już zapisany. */
  zamknij(): void {
    for (const z of this.#zegary) clearInterval(z)
    this.#opoznienie.disable()
    if (this.#czyta) this.#zamknijCzytelnika(this.#czyta)
    if (this.#watek) {
      Atomics.store(this.#stan, 0, 0)
      Atomics.store(this.#stan, 1, 0)
      this.polecenie(['koniec', {czas: Date.now()}])
      this.oddaj()
      Atomics.wait(this.#stan, 1, 0, KONIEC_MS)
    }
    this.#watek = null
    if (czynna === this) czynna = null
  }
}

let czynna: Analityka | null = null

/** Od tej chwili wszystko się zapisuje. Kto tego nie zawoła, ten statystyk nie ma. */
export function wlaczAnalityke(plik: string, wersja = ''): Analityka {
  czynna?.zamknij()
  return (czynna = new Analityka(plik, wersja))
}
export const analityka = (): Analityka | null => czynna

/** Człowiek połączył dwie postacie, więc jego statystyki też są od teraz jednej */
export const polaczoneStatystyki = (z: number, doKogo: number): void => czynna?.polecenie(['polacz', {z, do: doKogo}])
/** Razem z postacią znika wszystko, co o niej wiadomo; zostaje tylko to, że ktoś to zrobił */
export function usunieteStatystyki(gracz: number): void {
  czynna?.polecenie(['usun', gracz])
  zdarzenie('usunieta')
}

// --- Zdarzenia z gry ---

export interface Opis {
  /** Numer gracza, o ile jakiegoś dotyczy */
  gracz?: number | null
  /** Czego dotyczy: typ budynku, klucz celu. Nigdy treść wiadomości ani imię. */
  co?: string
  ile?: number
  /** Prawdziwe pieniądze, w najmniejszej jednostce */
  grosze?: number
  waluta?: string
}

/** Zapisuje jedno zdarzenie. Można to wołać skądkolwiek na serwerze, także w takcie: to tylko dopisanie do listy. */
export function zdarzenie(nazwa: string, {gracz = null, co = '', ile = 1, grosze = 0, waluta = ''}: Opis = {}): void {
  czynna?.wpis(['zdarzenie', {czas: Date.now(), nazwa, gracz, co, ile, grosze, waluta}])
}

export function weszla(kto: Kto | undefined, nr: number, gracz: number, wersja: string, poziom: number, nowa: boolean): void {
  const {ip = '', naglowki = {}, pomin = false} = kto ?? {}
  czynna?.wpis(['weszla', {czas: Date.now(), ip, naglowki, pomin, nr, gracz, wersja, poziom, nowa}])
}
export function wyszla(nr: number, powod: Powod, poziom: number): void {
  czynna?.wpis(['wyszla', {czas: Date.now(), nr, powod, poziom}])
}

// --- Pytania o strony ---

/** Pliki, których czytanie też coś mówi: zwykle przychodzą po nie roboty */
const CIEKAWE = /^\/(?:robots|ads|llms(?:-full)?)\.txt$|\.xml$/
const PLIK = /\.[a-z\d]{2,11}$/i
/** O to przeglądarka pyta sama w kółko albo pyta właściciel gry */
const CICHE = /^\/(?:api\/(?:stan|analityka|wstawka)|admin|banery)(?:\/|$)/

export function warte(url: string, status: number): boolean {
  const path = url.split('?')[0]!
  // Odrzucony formularz właściciela to nie ruch, ale złe hasło i szukanie panelu pod /admin już tak
  if (status >= 400 && status !== 404 && path.startsWith('/admin/')) return path === '/admin/wejdz'
  if (status >= 400) return !path.startsWith('/api/analityka')
  return !CICHE.test(path) && (!PLIK.test(path) || CIEKAWE.test(path))
}

/** Zapisuje, kto o co pytał i ile to trwało, gdy odpowiedź już poszła */
export function sledz(req: IncomingMessage, res: ServerResponse): void {
  if (!czynna) return
  const czas = Date.now()
  const od = performance.now()
  const url = req.url ?? '/'
  res.once('close', () => {
    // Kto zamknął kartę przed odpowiedzią, dostaje numer, którego w takim wypadku używa nginx
    const status = res.writableFinished ? res.statusCode : 499
    if (!czynna || !warte(url, status)) return
    czynna.wpis([
      'zadanie',
      {
        ...ktoPyta(req.headers),
        czas,
        metoda: req.method ?? 'GET',
        url: url.slice(0, 4000),
        odsylacz: (req.headers.referer ?? '').slice(0, 4000),
        status,
        ms: performance.now() - od
      }
    ])
  })
}
