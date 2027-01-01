import {DUALSENSE, DUALSENSE_EDGE, efektBrak, efektSpust, efektWibracja, maskaGracza, neutralny, PRZYCISKI, rgb, SONY} from './dualsense.ts'
import type {Efekt, Galka, Przycisk, Raport, Rgb, StanPada, Transport} from './dualsense.ts'
import {PadHid} from './hid.ts'
import {Gesty, histereza, KIERUNKI, kierunekGalki, martwaStrefa, Powtarzanie, ulamek} from './logika.ts'
import type {GestDotyku, Kierunek} from './logika.ts'
import {czytajGamepad, modelPada, rozpoznaj} from './mapowanie.ts'
import type {Model} from './mapowanie.ts'

export type {GestDotyku, Kierunek, Model, Przycisk}

export interface InfoPada {
  nazwa: string
  model: Model
  /** hid = pełny tryb DualSense, gamepad = zwykłe Gamepad API */
  zrodlo: 'hid' | 'gamepad'
  transport: Transport | null
}

export interface StanManagera extends StanPada {
  polaczony: boolean
  pad: InfoPada | null
}

export interface InfoPrzycisku {
  /** Kolejny krok trzymanego kierunku, a nie nowe wciśnięcie */
  repeat: boolean
  /** Kierunek z lewej gałki, a nie z krzyżaka. Kto steruje gałką płynnym kursorem, ten pomija takie zdarzenia. */
  galka: boolean
}

export interface Zdarzenia {
  przycisk: (przycisk: Przycisk, info: InfoPrzycisku) => void
  puszczenie: (przycisk: Przycisk, info: InfoPrzycisku) => void
  /** Ten sam pad zgłasza się drugi raz, gdy przechodzi z Gamepad API na WebHID */
  polaczono: (pad: InfoPada) => void
  rozlaczono: (pad: InfoPada) => void
  dotyk: (gest: GestDotyku) => void
}

export type Wzor = 'eksplozja' | 'stukot' | 'moneta' | 'obrot' | 'blad' | 'wygrana' | 'odjazd'
export type TrybSpustow = 'brak' | 'cel' | 'obrot'
export type RodzajWejscia = 'pad' | 'klawiatura' | 'mysz' | 'dotyk'
export type WynikHid = 'polaczono' | 'anulowano' | 'brak-wsparcia' | 'wymaga-gestu' | 'blad'

/** Wartość, o której zmianach można się dowiadywać. Subskrypcja od razu podaje bieżącą i zwraca funkcję rezygnacji. */
export class Obserwowana<T> {
  #wartosc: T
  readonly #sluchacze = new Set<(wartosc: T) => void>()

  constructor(wartosc: T) {
    this.#wartosc = wartosc
  }

  get wartosc(): T {
    return this.#wartosc
  }

  ustaw(wartosc: T): void {
    if (wartosc === this.#wartosc) return
    this.#wartosc = wartosc
    for (const sluchacz of this.#sluchacze) bezpiecznie(() => sluchacz(wartosc))
  }

  subscribe(sluchacz: (wartosc: T) => void): () => void {
    this.#sluchacze.add(sluchacz)
    sluchacz(this.#wartosc)
    return () => this.#sluchacze.delete(sluchacz)
  }
}

/** Błąd w jednym słuchaczu albo w przeglądarce nie może zatrzymać pętli gry */
function bezpiecznie<T>(co: () => T): T | undefined {
  try {
    return co()
  } catch (blad) {
    console.error('[pad]', blad)
    return undefined
  }
}

interface Krok {
  ms: number
  silny?: number
  slaby?: number
  swiatlo?: string
  /** Efekt obu spustów na czas kroku */
  spust?: Efekt
}

/** Ważniejszy wzór przerywa mniej ważny, więc stukot kół nie zagłuszy eksplozji */
const WZORY: Record<Wzor, {waga: number; kroki: readonly Krok[]}> = {
  eksplozja: {
    waga: 5,
    kroki: [
      {ms: 90, silny: 1, slaby: 1, swiatlo: '#ffffff', spust: efektWibracja(0, 8, 40)},
      {ms: 160, silny: 1, slaby: 0.5, swiatlo: '#ff7a00', spust: efektWibracja(0, 6, 25)},
      {ms: 200, silny: 0.5, slaby: 0.15, swiatlo: '#ff2a00', spust: efektWibracja(0, 3, 15)},
      {ms: 160, silny: 0.2, swiatlo: '#5a0a00'}
    ]
  },
  wygrana: {
    waga: 6,
    kroki: [
      {ms: 110, silny: 0.3, slaby: 0.7, swiatlo: '#ffd23f'},
      {ms: 70, swiatlo: '#ffffff'},
      {ms: 110, silny: 0.3, slaby: 0.7, swiatlo: '#3fd2ff'},
      {ms: 70, swiatlo: '#ffffff'},
      {ms: 110, silny: 0.3, slaby: 0.7, swiatlo: '#ff3fb4'},
      {ms: 70, swiatlo: '#ffffff'},
      {ms: 420, silny: 0.7, slaby: 1, swiatlo: '#ffd23f'}
    ]
  },
  // Lokomotywa rusza: coraz krótsze przerwy między coraz mocniejszymi sapnięciami
  odjazd: {
    waga: 4,
    kroki: [
      {ms: 130, silny: 0.4, spust: efektWibracja(0, 2, 12)},
      {ms: 210},
      {ms: 120, silny: 0.55, spust: efektWibracja(0, 3, 16)},
      {ms: 150},
      {ms: 110, silny: 0.7, slaby: 0.1, spust: efektWibracja(0, 4, 20)},
      {ms: 100},
      {ms: 100, silny: 0.85, slaby: 0.2, spust: efektWibracja(0, 4, 24)},
      {ms: 60},
      {ms: 240, silny: 0.6, slaby: 0.3, spust: efektWibracja(0, 3, 30)}
    ]
  },
  blad: {
    waga: 3,
    kroki: [{ms: 90, silny: 0.6, swiatlo: '#ff0000'}, {ms: 60}, {ms: 130, silny: 0.6, swiatlo: '#ff0000'}]
  },
  moneta: {
    waga: 2,
    kroki: [
      {ms: 45, slaby: 0.5, swiatlo: '#ffb300'},
      {ms: 45, swiatlo: '#ffb300'},
      {ms: 80, slaby: 0.85, swiatlo: '#ffe27a'}
    ]
  },
  // Dwa koła wózka na złączu szyn
  stukot: {
    waga: 1,
    kroki: [{ms: 40, silny: 0.45, slaby: 0.1}, {ms: 75}, {ms: 40, silny: 0.3}]
  },
  obrot: {waga: 1, kroki: [{ms: 40, slaby: 0.4}]}
}

const SPUSTY: Record<TrybSpustow, {l: Efekt; r: Efekt; prog: number}> = {
  brak: {l: efektBrak(), r: efektBrak(), prog: 0.4},
  // Strzał liczy się dopiero, gdy spust „puści”, czyli za końcem strefy oporu
  cel: {l: efektBrak(), r: efektSpust(2, 5, 6), prog: 0.55},
  obrot: {l: efektSpust(2, 4, 2), r: efektSpust(2, 4, 2), prog: 0.4}
}

const PAMIEC = 'wykolejka-pad'
const SWIATLO_DOMYSLNE: Rgb = [0, 0, 64]
/** Tyle Gamepad API czeka na WebHID, gdy ten model ma już zgodę. Dzięki temu jeden pad nie zgłasza się dwa razy. */
const CZEKAJ_NA_HID_MS = 1500
/** Poniżej tego gałka może tylko pływać ze zużycia, więc nie zmienia podpowiedzi przycisków */
const RUCH_GALKI = 0.25
const ROZLACZONY: StanManagera = Object.freeze({...neutralny(), polaczony: false, pad: null})

/** Stałe obiekty, bo powtarzanie rozpoznaje trzymany kierunek po tożsamości */
const zrobTrzymane = (galka: boolean): Record<Kierunek, {przycisk: Kierunek; galka: boolean}> => ({
  gora: {przycisk: 'gora', galka},
  dol: {przycisk: 'dol', galka},
  lewo: {przycisk: 'lewo', galka},
  prawo: {przycisk: 'prawo', galka}
})
const NA_KRZYZAKU = zrobTrzymane(false)
const NA_GALCE = zrobTrzymane(true)

const jestKierunkiem = (p: Przycisk): p is Kierunek => (KIERUNKI as readonly Przycisk[]).includes(p)

interface Wejscie {
  info: InfoPada
  stan: StanManagera
  wcisniete: Set<Przycisk>
  kierunek: Kierunek | null
  gesty: Gesty
  /** Gałka działa dopiero, gdy raz była w środku. Inaczej zepsuty kontroler sam jeździłby po menu. */
  sprawne: {lewy: boolean; prawy: boolean}
}

interface ZrodloHid {
  pad: PadHid
  model: Model
  /** Powstaje z pierwszym poprawnym raportem i dopiero wtedy zastępuje Gamepad API */
  wejscie: Wejscie | null
}

const noweWejscie = (info: InfoPada): Wejscie => ({
  info,
  stan: {...neutralny(), polaczony: true, pad: info},
  wcisniete: new Set(),
  kierunek: null,
  gesty: new Gesty(),
  sprawne: {lewy: false, prawy: false}
})

const ukryta = (): boolean => typeof document !== 'undefined' && document.visibilityState === 'hidden'

export class PadManager {
  readonly ostatnieWejscie = new Obserwowana<RodzajWejscia>('mysz')

  readonly #sluchacze: {[K in keyof Zdarzenia]: Set<Zdarzenia[K]>} = {
    przycisk: new Set(),
    puszczenie: new Set(),
    polaczono: new Set(),
    rozlaczono: new Set(),
    dotyk: new Set()
  }
  readonly #gamepady = new Map<number, Wejscie>()
  readonly #hid = new Map<HIDDevice, ZrodloHid>()
  /** Modele ze zgodą na WebHID */
  readonly #znane = new Set<Model>()
  /** Indeks pada w Gamepad API -> kiedy zaczął czekać na WebHID */
  readonly #odroczone = new Map<number, number>()
  readonly #powtarzanie = new Powtarzanie<{przycisk: Kierunek; galka: boolean}>()
  #ostatni: Wejscie | null = null
  #koniec: AbortController | null = null
  #klatka = 0
  #patrol: ReturnType<typeof setInterval> | undefined

  #wibracje = true
  #tryb: TrybSpustow = 'brak'
  #swiatlo: Rgb | null = null
  #blysk: Rgb | null = null
  #gracz: number | null = null
  #mikrofon: boolean | null = null
  #krok: Krok | null = null
  #waga = 0
  #budzikWzoru: ReturnType<typeof setTimeout> | undefined
  #budzikBlysku: ReturnType<typeof setTimeout> | undefined

  constructor() {
    try {
      const zapis: unknown = JSON.parse(localStorage.getItem(PAMIEC) ?? 'null')
      if (zapis && typeof zapis === 'object' && 'wibracje' in zapis) this.#wibracje = zapis.wibracje !== false
    } catch {
      // Brak pamięci (tryb prywatny, testy): zostają ustawienia domyślne
    }
  }

  // --- Cykl życia ---

  /** Włącza nasłuch. Woła się samo przy pierwszym `on`, `wznow` albo `polaczHid`. */
  start(): void {
    if (this.#koniec || typeof window === 'undefined') return
    this.#koniec = new AbortController()
    const {signal} = this.#koniec
    const opcje = {signal, passive: true, capture: true}
    window.addEventListener('gamepadconnected', this.#sprawdzTeraz, opcje)
    window.addEventListener('gamepaddisconnected', this.#sprawdzTeraz, opcje)
    window.addEventListener('pagehide', () => this.#oddaj(), opcje)
    window.addEventListener('pageshow', () => this.#przejmij(), opcje)
    document.addEventListener('visibilitychange', () => (ukryta() ? this.#uspij() : this.#przejmij()), opcje)
    window.addEventListener('keydown', e => e.isTrusted && this.ostatnieWejscie.ustaw('klawiatura'), opcje)
    const wskaznik = (e: PointerEvent): void => this.ostatnieWejscie.ustaw(e.pointerType === 'mouse' ? 'mysz' : 'dotyk')
    window.addEventListener('pointerdown', wskaznik, opcje)
    window.addEventListener(
      'pointermove',
      e => {
        // Drgający pad na biurku potrafi trącić mysz o piksel
        if (e.pointerType === 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) >= 3) wskaznik(e)
      },
      opcje
    )
    navigator.hid?.addEventListener('connect', this.#podlaczonoHid)
    navigator.hid?.addEventListener('disconnect', this.#odlaczonoHid)
    // Pad podłączony przed otwarciem strony nie zawsze zgłasza się zdarzeniem
    this.#patrol = setInterval(this.#sprawdzTeraz, 1000)
    this.#sprawdzTeraz()
  }

  /** Oddaje pady i zdejmuje nasłuch (przeładowanie modułu, testy) */
  stop(): void {
    this.#oddaj()
    this.#koniec?.abort()
    this.#koniec = null
    clearInterval(this.#patrol)
    navigator.hid?.removeEventListener('connect', this.#podlaczonoHid)
    navigator.hid?.removeEventListener('disconnect', this.#odlaczonoHid)
    if (this.#klatka) cancelAnimationFrame(this.#klatka)
    this.#klatka = 0
    for (const h of this.#hid.values()) void h.pad.zamknij()
    this.#hid.clear()
    this.#gamepady.clear()
    this.#ostatni = null
  }

  on<K extends keyof Zdarzenia>(zdarzenie: K, sluchacz: Zdarzenia[K]): () => void {
    this.#sluchacze[zdarzenie].add(sluchacz)
    this.start()
    return () => this.#sluchacze[zdarzenie].delete(sluchacz)
  }

  /** Stan ostatnio używanego pada. Gałki są już po martwej strefie, gotowe do ruszania kursorem. */
  get stan(): StanManagera {
    return this.#ostatni?.stan ?? ROZLACZONY
  }

  // --- WebHID ---

  /** Chrome, Edge i Opera na komputerze, tylko https albo localhost */
  get hidDostepne(): boolean {
    return typeof navigator !== 'undefined' && !!navigator.hid
  }

  /** Pokazuje okno wyboru pada. Musi być wywołane z kliknięcia albo klawisza. */
  async polaczHid(): Promise<WynikHid> {
    this.start()
    if (!navigator.hid) return 'brak-wsparcia'
    let urzadzenia: HIDDevice[]
    try {
      urzadzenia = await navigator.hid.requestDevice({
        filters: [DUALSENSE, DUALSENSE_EDGE].map(productId => ({vendorId: SONY, productId, usagePage: 0x01, usage: 0x05}))
      })
    } catch (blad) {
      return blad instanceof DOMException && blad.name === 'SecurityError' ? 'wymaga-gestu' : 'blad'
    }
    if (!urzadzenia.length) return 'anulowano'
    const wyniki = await Promise.all(urzadzenia.map(u => this.#otworzHid(u)))
    return wyniki.includes(true) ? 'polaczono' : 'blad'
  }

  /** Otwiera pady, na które gracz już kiedyś pozwolił. Bez okna i bez gestu, więc można przy starcie strony. */
  async wznow(): Promise<boolean> {
    this.start()
    try {
      const urzadzenia = (await navigator.hid?.getDevices()) ?? []
      const wyniki = await Promise.all(urzadzenia.map(u => this.#otworzHid(u)))
      return wyniki.includes(true)
    } catch {
      return false
    }
  }

  /** Wraca do zwykłego Gamepad API */
  async rozlaczHid(): Promise<void> {
    const pady = [...this.#hid.values()]
    this.#hid.clear()
    this.#znane.clear()
    for (const h of pady) if (h.wejscie) this.#usun(h.wejscie)
    await Promise.all(pady.map(h => h.pad.zamknij()))
    this.#sprawdzTeraz()
  }

  readonly #podlaczonoHid = (e: HIDConnectionEvent): void => void this.#otworzHid(e.device)

  readonly #odlaczonoHid = (e: HIDConnectionEvent): void => {
    const h = this.#hid.get(e.device)
    if (!h) return
    this.#hid.delete(e.device)
    void h.pad.zamknij()
    if (h.wejscie) this.#usun(h.wejscie)
    this.#sprawdzTeraz()
  }

  async #otworzHid(urzadzenie: HIDDevice): Promise<boolean> {
    const model = modelPada(urzadzenie.vendorId, urzadzenie.productId)
    if (model !== 'dualsense' && model !== 'edge') return false
    if (this.#hid.has(urzadzenie)) return true
    const h: ZrodloHid = {pad: new PadHid(urzadzenie, raport => this.#raportHid(h, raport)), model, wejscie: null}
    this.#hid.set(urzadzenie, h)
    this.#znane.add(model)
    const udane = await h.pad.otworz()
    if (this.#hid.get(urzadzenie) !== h) return false
    if (udane) {
      this.#odswiez()
    } else {
      this.#hid.delete(urzadzenie)
      this.#znane.delete(model)
    }
    return udane
  }

  #raportHid(h: ZrodloHid, raport: Raport): void {
    if (!h.wejscie) {
      h.wejscie = noweWejscie({nazwa: h.pad.urzadzenie.productName, model: h.model, zrodlo: 'hid', transport: h.pad.transport})
      for (const [indeks, stare] of this.#gamepady) {
        if (stare.info.model !== h.model) continue
        // To ten sam pad: trzymane przyciski przechodzą dalej, bo inaczej kliknęłyby drugi raz
        h.wejscie.wcisniete = stare.wcisniete
        h.wejscie.kierunek = stare.kierunek
        h.wejscie.sprawne = stare.sprawne
        this.#gamepady.delete(indeks)
        if (this.#ostatni === stare) this.#ostatni = null
      }
      this.#polaczono(h.wejscie)
    }
    h.wejscie.info.transport = h.pad.transport
    this.#obsluz(h.wejscie, raport, performance.now())
  }

  // --- Gamepad API ---

  #listaGamepadow(): (Gamepad | null)[] {
    try {
      return navigator.getGamepads?.() ?? []
    } catch {
      // Zablokowane przez zasady osadzonej ramki
      return []
    }
  }

  /** Zwraca true, gdy jest co odpytywać w następnej klatce */
  #odczytaj(teraz: number): boolean {
    const widziane = new Set<number>()
    let czeka = false
    for (const g of this.#listaGamepadow()) {
      if (!g?.connected) continue
      let w = this.#gamepady.get(g.index)
      if (!w) {
        const model = rozpoznaj(g.id)
        // Ten model już gra przez WebHID. Dwóch takich samych padów nie da się tu odróżnić, więc pomijamy wszystkie.
        if ([...this.#hid.values()].some(h => h.wejscie && h.model === model)) {
          this.#odroczone.delete(g.index)
          continue
        }
        if (this.#znane.has(model)) {
          const od = this.#odroczone.get(g.index) ?? teraz
          this.#odroczone.set(g.index, od)
          if (teraz - od < CZEKAJ_NA_HID_MS) {
            czeka = true
            widziane.add(g.index)
            continue
          }
        }
        w = noweWejscie({nazwa: g.id, model, zrodlo: 'gamepad', transport: null})
        this.#gamepady.set(g.index, w)
        this.#odroczone.delete(g.index)
        this.#polaczono(w)
      }
      widziane.add(g.index)
      this.#obsluz(w, czytajGamepad(g, w.info.model), teraz)
    }
    for (const indeks of this.#odroczone.keys()) if (!widziane.has(indeks)) this.#odroczone.delete(indeks)
    for (const [indeks, w] of this.#gamepady) {
      if (widziane.has(indeks)) continue
      this.#gamepady.delete(indeks)
      this.#usun(w)
    }
    return czeka || this.#gamepady.size > 0 || [...this.#hid.values()].some(h => h.wejscie)
  }

  readonly #sprawdzTeraz = (): void => {
    if (this.#klatka || ukryta() || !this.#koniec) return
    this.#petla()
  }

  readonly #petla = (): void => {
    this.#klatka = 0
    const teraz = performance.now()
    const dalej = bezpiecznie(() => this.#odczytaj(teraz)) ?? true
    for (const {przycisk, galka} of this.#powtarzanie.krok(teraz)) this.#emituj('przycisk', przycisk, {repeat: true, galka})
    for (const w of this.#wejscia()) {
      const gest = w.gesty.odbierz()
      if (gest) this.#emituj('dotyk', gest)
    }
    if (dalej) this.#planuj()
  }

  #planuj(): void {
    if (!this.#klatka && this.#koniec && typeof requestAnimationFrame === 'function') this.#klatka = requestAnimationFrame(this.#petla)
  }

  // --- Wspólna obsługa ---

  *#wejscia(): Generator<Wejscie> {
    yield* this.#gamepady.values()
    for (const h of this.#hid.values()) if (h.wejscie) yield h.wejscie
  }

  #emituj<K extends keyof Zdarzenia>(zdarzenie: K, ...argumenty: Parameters<Zdarzenia[K]>): void {
    for (const sluchacz of this.#sluchacze[zdarzenie]) {
      bezpiecznie(() => (sluchacz as (...a: Parameters<Zdarzenia[K]>) => void)(...argumenty))
    }
  }

  #polaczono(w: Wejscie): void {
    this.#ostatni ??= w
    this.#emituj('polaczono', w.info)
    this.#odswiez()
    this.#planuj()
  }

  #usun(w: Wejscie): void {
    this.#obsluz(w, neutralny(), performance.now())
    if (this.#ostatni === w) this.#ostatni = this.#wejscia().next().value ?? null
    this.#emituj('rozlaczono', w.info)
  }

  #galka(w: Wejscie, ktora: 'lewy' | 'prawy', surowa: Galka): Galka {
    if (!w.sprawne[ktora]) w.sprawne[ktora] = Math.hypot(surowa.x, surowa.y) < 0.5
    return w.sprawne[ktora] ? surowa : {x: 0, y: 0}
  }

  #obsluz(w: Wejscie, odczyt: StanPada, teraz: number): void {
    // WebHID przysyła raporty także do karty w tle, a wtedy gracz robi co innego
    const surowy = ukryta() ? neutralny() : odczyt
    const {prog} = SPUSTY[this.#tryb]
    const przyciski = {
      ...surowy.przyciski,
      l2: histereza(w.wcisniete.has('l2'), surowy.l2, prog, prog - 0.15),
      r2: histereza(w.wcisniete.has('r2'), surowy.r2, prog, prog - 0.15)
    }
    const surowyLewy = this.#galka(w, 'lewy', surowy.lewy)
    const lewy = martwaStrefa(surowyLewy)
    const prawy = martwaStrefa(this.#galka(w, 'prawy', surowy.prawy))
    w.stan = {...surowy, przyciski, lewy, prawy, polaczony: true, pad: w.info}

    const nowe = PRZYCISKI.filter(p => przyciski[p] && !w.wcisniete.has(p))
    const puszczone = PRZYCISKI.filter(p => !przyciski[p] && w.wcisniete.has(p))
    const kierunek = kierunekGalki(w.kierunek, surowyLewy)
    const dotyka = surowy.dotyk?.some(p => p.aktywny) ?? false
    if (nowe.length || dotyka || Math.hypot(lewy.x, lewy.y) > RUCH_GALKI || Math.hypot(prawy.x, prawy.y) > RUCH_GALKI) {
      this.#ostatni = w
      this.ostatnieWejscie.ustaw('pad')
    }

    for (const p of puszczone) {
      w.wcisniete.delete(p)
      if (jestKierunkiem(p)) this.#powtarzanie.pusc(NA_KRZYZAKU[p])
      this.#emituj('puszczenie', p, {repeat: false, galka: false})
    }
    const stary = w.kierunek
    if (stary && stary !== kierunek) {
      this.#powtarzanie.pusc(NA_GALCE[stary])
      this.#emituj('puszczenie', stary, {repeat: false, galka: true})
    }
    w.kierunek = kierunek
    if (kierunek && stary !== kierunek) {
      this.#powtarzanie.wcisnij(NA_GALCE[kierunek], teraz)
      this.#emituj('przycisk', kierunek, {repeat: false, galka: true})
    }
    for (const p of nowe) {
      w.wcisniete.add(p)
      if (jestKierunkiem(p)) this.#powtarzanie.wcisnij(NA_KRZYZAKU[p], teraz)
      this.#emituj('przycisk', p, {repeat: false, galka: false})
    }
    const stuk = w.gesty.aktualizuj(surowy.dotyk ?? [], przyciski.touchpad, teraz)
    if (stuk) this.#emituj('dotyk', {typ: 'stuk', palce: stuk})
  }

  // --- Wyjścia ---

  get wibracje(): boolean {
    return this.#wibracje
  }

  set wibracje(wlaczone: boolean) {
    this.#wibracje = wlaczone
    try {
      localStorage.setItem(PAMIEC, JSON.stringify({wibracje: wlaczone}))
    } catch {
      // Bez pamięci ustawienie działa do odświeżenia strony
    }
    if (!wlaczone) this.#uciszGamepady()
    this.#odswiez()
  }

  /** Siły 0-1, czas w milisekundach. Trwający ważniejszy wzór ma pierwszeństwo. */
  wibruj(silny: number, slaby: number, ms: number): void {
    this.#graj([{ms: Math.min(5000, Math.max(0, ms || 0)), silny: ulamek(silny), slaby: ulamek(slaby)}], 1)
  }

  wzor(nazwa: Wzor): void {
    const {kroki, waga} = WZORY[nazwa]
    this.#graj(kroki, waga)
  }

  /** Stały kolor paska, np. kolor gracza */
  swiatlo(kolor: string): void {
    this.#swiatlo = rgb(kolor) ?? this.#swiatlo
    this.#odswiez()
  }

  blysk(kolor: string, ms: number): void {
    clearTimeout(this.#budzikBlysku)
    this.#blysk = rgb(kolor)
    this.#swiatlo ??= SWIATLO_DOMYSLNE
    this.#odswiez()
    this.#budzikBlysku = setTimeout(() => {
      this.#blysk = null
      this.#odswiez()
    }, ms)
  }

  /** Numer gracza 1-6 na pięciu białych diodach */
  gracz(numer: number): void {
    this.#gracz = maskaGracza(numer)
    this.#odswiez()
  }

  spusty(tryb: TrybSpustow): void {
    this.#tryb = tryb
    this.#odswiez()
  }

  mikrofonDioda(swieci: boolean): void {
    this.#mikrofon = swieci
    this.#odswiez()
  }

  #graj(kroki: readonly Krok[], waga: number): void {
    if (this.#krok && waga < this.#waga) return
    clearTimeout(this.#budzikWzoru)
    this.#waga = waga
    if (kroki.some(k => k.swiatlo)) this.#swiatlo ??= SWIATLO_DOMYSLNE
    const zagraj = (numer: number): void => {
      this.#krok = kroki[numer] ?? null
      this.#odswiez()
      if (!this.#krok) return
      this.#wibrujGamepad(this.#krok)
      this.#budzikWzoru = setTimeout(() => zagraj(numer + 1), this.#krok.ms)
    }
    zagraj(0)
  }

  #przerwijWzor(): void {
    clearTimeout(this.#budzikWzoru)
    this.#krok = null
  }

  /** Składa bieżący stan wyjść i podaje go padom. PadHid sam wyśle tylko to, co się zmieniło. */
  #odswiez(): void {
    if (!this.#hid.size) return
    const spi = ukryta()
    const {silny = 0, slaby = 0, spust, swiatlo} = this.#krok ?? {}
    const {l, r} = SPUSTY[this.#tryb]
    const drgania = this.#wibracje && !spi
    const naSpusty = drgania && spust
    for (const h of this.#hid.values()) {
      // Drży tylko pad, który gracz ma w ręku
      const mocny = drgania && (!this.#ostatni || this.#ostatni === h.wejscie)
      bezpiecznie(() =>
        h.pad.ustaw({
          silny: mocny ? silny : 0,
          slaby: mocny ? slaby : 0,
          spustL: spi ? efektBrak() : naSpusty || l,
          spustR: spi ? efektBrak() : naSpusty || r,
          swiatlo: (swiatlo ? rgb(swiatlo) : null) ?? this.#blysk ?? this.#swiatlo,
          gracz: this.#gracz,
          mikrofon: this.#mikrofon
        })
      )
    }
  }

  /** Chrome na Windowsie nie umie tak wibrować DualSense (tylko DualShock 4 i Xbox). Dla niego jest WebHID. */
  #wibrujGamepad({ms, silny = 0, slaby = 0}: Krok): void {
    if (!this.#wibracje || !(silny || slaby) || ukryta()) return
    const indeks = [...this.#gamepady].find(([, w]) => w === this.#ostatni)?.[0]
    if (indeks === undefined) return
    try {
      const silnik = this.#listaGamepadow()[indeks]?.vibrationActuator
      silnik
        ?.playEffect?.('dual-rumble', {startDelay: 0, duration: ms, strongMagnitude: silny, weakMagnitude: slaby})
        ?.catch(() => undefined)
    } catch {
      // Pad bez silników
    }
  }

  #uciszGamepady(): void {
    for (const g of this.#listaGamepadow()) {
      try {
        g?.vibrationActuator?.reset?.()?.catch(() => undefined)
      } catch {
        // Pad bez silników
      }
    }
  }

  /** Karta w tle: puszczone przyciski, cisza i luźne spusty, bo ten sam pad może sterować teraz inną grą */
  #uspij(): void {
    this.#przerwijWzor()
    this.#uciszGamepady()
    for (const w of this.#wejscia()) this.#obsluz(w, neutralny(), performance.now())
    this.#odswiez()
  }

  /** Zamykanie strony */
  #oddaj(): void {
    this.#przerwijWzor()
    this.#uciszGamepady()
    for (const h of this.#hid.values()) h.pad.zwolnij()
  }

  #przejmij(): void {
    for (const h of this.#hid.values()) h.pad.zapomnij()
    this.#odswiez()
    this.#sprawdzTeraz()
  }
}

export const pad = new PadManager()
