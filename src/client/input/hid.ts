import {CECHA_KALIBRACJA, czytajRaport, efektBrak, raportBt, raportUsb, wykryjTransport} from './dualsense.ts'
import type {Efekt, Raport, Rgb, Transport, Wyjscie} from './dualsense.ts'

/** Wszystko, co pad ma teraz robić. null = gra tym nie steruje i zostawia tak, jak jest. */
export interface StanWyjscia {
  silny: number
  slaby: number
  spustL: Efekt
  spustR: Efekt
  swiatlo: Rgb | null
  gracz: number | null
  mikrofon: boolean | null
}

export const spokoj = (): StanWyjscia => ({
  silny: 0,
  slaby: 0,
  spustL: efektBrak(),
  spustR: efektBrak(),
  swiatlo: null,
  gracz: null,
  mikrofon: null
})

/** Domyślny niebieski, taki sam ustawiają sterownik Linuksa i SDL */
const SWIATLO_DOMYSLNE: Rgb = [0, 0, 64]

const ODSTEP_MS = 10
const PROB_ZAPISU = 5
/** Po włączeniu na Bluetooth pad gra animację i ignoruje kolory. Jej koniec widać po zegarze czujników (jak w SDL). */
const KONIEC_ANIMACJI = 10_200_000
const ANIMACJA_MS = 4000

const rowne = (a: ArrayLike<number> | null, b: ArrayLike<number> | null): boolean => {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

const czekaj = (ms: number): Promise<void> => new Promise(gotowe => setTimeout(gotowe, ms))

/** Jeden DualSense otwarty przez WebHID: odbiera raporty i pilnuje kolejki zapisów. */
export class PadHid {
  readonly urzadzenie: HIDDevice
  transport: Transport | null
  readonly #odbiorca: (raport: Raport) => void
  #cel = spokoj()
  /** Co pad na pewno już dostał. null = nie wiadomo, trzeba wysłać wszystko. */
  #wyslane: StanWyjscia | null = null
  #numer = 0
  #ostatnio = -Infinity
  #wToku = false
  #budzik: ReturnType<typeof setTimeout> | undefined
  #bledy = 0
  #diodyNasze = false
  #otwartoO = 0
  #zamkniety = false
  #prosbaO = -Infinity
  #prosby = 0

  constructor(urzadzenie: HIDDevice, odbiorca: (raport: Raport) => void) {
    this.urzadzenie = urzadzenie
    this.transport = wykryjTransport(urzadzenie.collections)
    this.#odbiorca = odbiorca
  }

  /** Zaraz po podłączeniu system bywa jeszcze zajęty padem, stąd kilka prób */
  async otworz(): Promise<boolean> {
    for (let proba = 0; !this.urzadzenie.opened; proba++) {
      if (this.#zamkniety) return false
      try {
        await this.urzadzenie.open()
      } catch {
        if (proba === 3) return false
        await czekaj(300)
      }
    }
    if (this.#zamkniety) return false
    this.#otwartoO = performance.now()
    this.urzadzenie.addEventListener('inputreport', this.#raport)
    if (this.transport !== 'usb') await this.#poprosOPelny()
    return true
  }

  /** Bez tego pad na Bluetooth wysyła tylko krótki raport: bez płytki, czujników i baterii */
  async #poprosOPelny(): Promise<void> {
    const teraz = performance.now()
    if (this.#prosby >= 5 || teraz - this.#prosbaO < 1000) return
    this.#prosby++
    this.#prosbaO = teraz
    try {
      await this.urzadzenie.receiveFeatureReport(CECHA_KALIBRACJA)
    } catch {
      // Prosty raport też wystarczy do grania, a następna próba przyjdzie z kolejnym raportem
    }
  }

  readonly #raport = (zdarzenie: HIDInputReportEvent): void => {
    const raport = czytajRaport(zdarzenie.reportId, zdarzenie.data)
    if (!raport || this.#zamkniety) return
    const transport = raport.tryb === 'usb' ? 'usb' : 'bt'
    if (this.transport !== transport) {
      this.transport = transport
      this.#wyslane = null
      void this.#wyslij()
    }
    if (raport.tryb === 'bt-prosty') void this.#poprosOPelny()
    if (!this.#diodyNasze && raport.tryb !== 'bt-prosty') {
      const poAnimacji = raport.czas >= KONIEC_ANIMACJI || performance.now() - this.#otwartoO >= ANIMACJA_MS
      if (raport.tryb === 'usb' || poAnimacji) this.#przejmijDiody()
    }
    this.#odbiorca(raport)
  }

  #przejmijDiody(): void {
    this.#diodyNasze = true
    // Na kablu diody od razu słuchają gry, a na Bluetooth trzeba je najpierw zabrać oprogramowaniu pada
    if (this.transport === 'bt') void this.#zapisz({zwolnijDiody: true})
    void this.#wyslij()
  }

  ustaw(cel: StanWyjscia): void {
    this.#cel = cel
    this.#bledy = 0
    void this.#wyslij()
  }

  /** Po powrocie do karty inna strona mogła już zmienić pada, więc następny zapis idzie w całości */
  zapomnij(): void {
    this.#wyslane = null
  }

  #roznica(): Wyjscie | null {
    const {silny, slaby, spustL, spustR, swiatlo, gracz, mikrofon} = this.#cel
    const stare = this.#wyslane
    const w: Wyjscie = {}
    // Bez flagi silników raport z samym światłem mógłby przerwać trwające drgania
    if (!stare || silny || slaby || stare.silny || stare.slaby) w.silniki = {silny, slaby}
    const zmianaSilnikow = !stare || stare.silny !== silny || stare.slaby !== slaby
    if (!stare || !rowne(stare.spustL, spustL)) w.spustL = spustL
    if (!stare || !rowne(stare.spustR, spustR)) w.spustR = spustR
    if (mikrofon !== null && stare?.mikrofon !== mikrofon) w.mikrofon = mikrofon
    if (this.#diodyNasze) {
      if (swiatlo && !rowne(stare?.swiatlo ?? null, swiatlo)) w.swiatlo = swiatlo
      if (gracz !== null && stare?.gracz !== gracz) {
        w.gracz = gracz
        w.jasnosc = 0
      }
    }
    return zmianaSilnikow || w.spustL || w.spustR || w.swiatlo || w.gracz !== undefined || w.mikrofon !== undefined ? w : null
  }

  async #wyslij(): Promise<void> {
    if (this.#wToku || this.#budzik !== undefined || this.#zamkniety || !this.urzadzenie.opened || !this.transport) return
    const roznica = this.#roznica()
    if (!roznica) return
    const zaIle = this.#ostatnio + ODSTEP_MS - performance.now()
    if (zaIle > 0) {
      this.#budzik = setTimeout(() => {
        this.#budzik = undefined
        void this.#wyslij()
      }, zaIle)
      return
    }
    // Diody zapisujemy jako wysłane dopiero wtedy, gdy naprawdę weszły do raportu
    const wyslane = {...this.#cel}
    if (!this.#diodyNasze) Object.assign(wyslane, {swiatlo: null, gracz: null})
    this.#wyslane = wyslane
    this.#wToku = true
    const udane = await this.#zapisz(roznica)
    this.#wToku = false
    if (udane) {
      this.#bledy = 0
    } else {
      this.#wyslane = null
      // Kilka prób, a potem cisza do następnej zmiany. Pad, który odmawia, nie może zapchać gry.
      if (++this.#bledy >= PROB_ZAPISU) return
      this.#ostatnio = performance.now() + 100 * this.#bledy
    }
    void this.#wyslij()
  }

  async #zapisz(w: Wyjscie): Promise<boolean> {
    if (!this.transport) return false
    const {id, dane} = this.transport === 'bt' ? raportBt(w, this.#numer++) : raportUsb(w)
    this.#ostatnio = performance.now()
    try {
      await this.urzadzenie.sendReport(id, dane)
      return true
    } catch {
      return false
    }
  }

  /** Oddaje pada: luźne spusty, cisza i domyślne światło. Bez czekania, bo przy zamykaniu strony nie ma na co. */
  zwolnij(): void {
    clearTimeout(this.#budzik)
    this.#budzik = undefined
    if (!this.urzadzenie.opened) return
    void this.#zapisz({
      silniki: {silny: 0, slaby: 0},
      spustL: efektBrak(),
      spustR: efektBrak(),
      mikrofon: false,
      ...(this.#diodyNasze && {swiatlo: SWIATLO_DOMYSLNE, gracz: 0})
    })
    this.#wyslane = null
    this.#cel = spokoj()
  }

  async zamknij(): Promise<void> {
    this.zwolnij()
    this.#zamkniety = true
    this.urzadzenie.removeEventListener('inputreport', this.#raport)
    try {
      await this.urzadzenie.close()
    } catch {
      // Odłączony pad jest już zamknięty
    }
  }
}
