/**
 * Protokół DualSense (054C:0CE6) i DualSense Edge (054C:0DF2). Same czyste funkcje, bez DOM.
 *
 * Przesunięcia sprawdzone w niezależnych źródłach:
 * - sterownik Linuksa: https://github.com/torvalds/linux/blob/master/drivers/hid/hid-playstation.c (raporty, flagi, CRC, bateria)
 * - SDL: https://github.com/libsdl-org/SDL/blob/main/src/joystick/hidapi/SDL_hidapi_ps5.c (raport prosty BT, spusty na 10 i 21, diody)
 * - DualSense Explorer: https://github.com/nondebug/dualsense (deskryptory HID, długości w WebHID, przełączenie raportem 0x05)
 * - Game Controller Collective: https://controllers.fandom.com/wiki/Sony_DualSense/Data_Structures (flagi spustów, jasność diod)
 * - Nielk1, efekty spustów: https://gist.github.com/Nielk1/6d54cc2c00d2201ccb8c2720ad7538db
 *
 * WebHID podaje dane BEZ numeru raportu, więc wszystko jest o jeden bajt wcześniej niż w źródłach w C.
 */
export const SONY = 0x054c
export const DUALSENSE = 0x0ce6
export const DUALSENSE_EDGE = 0x0df2

export const PRZYCISKI = [
  'krzyzyk',
  'kolko',
  'kwadrat',
  'trojkat',
  'l1',
  'r1',
  'l2',
  'r2',
  'create',
  'options',
  'l3',
  'r3',
  'gora',
  'dol',
  'lewo',
  'prawo',
  'ps',
  'touchpad',
  'mute',
  'fnL',
  'fnR',
  'backL',
  'backR'
] as const

export type Przycisk = (typeof PRZYCISKI)[number]
export type Przyciski = Record<Przycisk, boolean>

export interface Galka {
  x: number
  y: number
}

export interface Wektor extends Galka {
  z: number
}

export interface PunktDotyku {
  aktywny: boolean
  /** Rośnie z każdym nowym przyłożeniem palca (0-127) */
  id: number
  x: number
  y: number
}

export interface Bateria {
  procent: number
  laduje: boolean
  pelna: boolean
}

/** Pola z null oznaczają, że to źródło ich nie podaje (Gamepad API albo prosty raport Bluetooth). */
export interface StanPada {
  /** Od -1 do 1, y rośnie w dół */
  lewy: Galka
  prawy: Galka
  /** Od 0 do 1 */
  l2: number
  r2: number
  przyciski: Przyciski
  /** Płytka ma 1920x1080 punktów */
  dotyk: readonly [PunktDotyku, PunktDotyku] | null
  /** Stopnie na sekundę, bez kalibracji fabrycznej z raportu 0x05 */
  zyroskop: Wektor | null
  /** W jednostkach g */
  akcelerometr: Wektor | null
  bateria: Bateria | null
  sluchawki: boolean | null
}

export type Transport = 'usb' | 'bt'

export interface Raport extends StanPada {
  tryb: 'usb' | 'bt-prosty' | 'bt-pelny'
  /** Zegar czujników w jednostkach 1/3 mikrosekundy */
  czas: number
}

export const RAPORT_USB = 0x01
export const RAPORT_BT = 0x31
export const WYJSCIE_USB = 0x02
export const WYJSCIE_BT = 0x31
/** Odczyt kalibracji przełącza pada na Bluetooth z raportu prostego na pełny */
export const CECHA_KALIBRACJA = 0x05

const DLUGOSC_USB = 63
const DLUGOSC_BT = 77
const DLUGOSC_PROSTEGO = 9
const DLUGOSC_WSPOLNA = 47

export const puste = (): Przyciski => Object.fromEntries(PRZYCISKI.map(p => [p, false])) as Przyciski

export const neutralny = (): StanPada => ({
  lewy: {x: 0, y: 0},
  prawy: {x: 0, y: 0},
  l2: 0,
  r2: 0,
  przyciski: puste(),
  dotyk: null,
  zyroskop: null,
  akcelerometr: null,
  bateria: null,
  sluchawki: null
})

const TABLICA_CRC = Uint32Array.from({length: 256}, (_, n) => {
  let c = n
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c
})

/** Zwykłe CRC32 (jak w zlib) z ciągu kolejnych kawałków */
export function crc32(...kawalki: readonly ArrayLike<number>[]): number {
  let crc = 0xffffffff
  for (const bajty of kawalki) {
    for (let i = 0; i < bajty.length; i++) crc = (crc >>> 8) ^ TABLICA_CRC[(crc ^ bajty[i]!) & 0xff]!
  }
  return ~crc >>> 0
}

/** Suma liczona razem z nagłówkiem HIDP: 0xA1 dla raportów z pada, 0xA2 dla raportów do pada */
const sumaBt = (naglowek: number, id: number, dane: Uint8Array): number => crc32([naglowek, id], dane.subarray(0, dane.length - 4))

const widok = (b: Uint8Array): DataView => new DataView(b.buffer, b.byteOffset, b.byteLength)

const os = (bajt: number): number => (bajt - 127.5) / 127.5

/** Krzyżak to kierunek 0-7 zgodnie z zegarem od góry, 8 = puszczony */
function przyciskiZBajtow(b0: number, b1: number, b2: number, prosty: boolean): Przyciski {
  const krzyzak = b0 & 0x0f
  return {
    krzyzyk: (b0 & 0x20) !== 0,
    kolko: (b0 & 0x40) !== 0,
    kwadrat: (b0 & 0x10) !== 0,
    trojkat: (b0 & 0x80) !== 0,
    l1: (b1 & 0x01) !== 0,
    r1: (b1 & 0x02) !== 0,
    l2: (b1 & 0x04) !== 0,
    r2: (b1 & 0x08) !== 0,
    create: (b1 & 0x10) !== 0,
    options: (b1 & 0x20) !== 0,
    l3: (b1 & 0x40) !== 0,
    r3: (b1 & 0x80) !== 0,
    gora: krzyzak === 7 || krzyzak === 0 || krzyzak === 1,
    prawo: krzyzak >= 1 && krzyzak <= 3,
    dol: krzyzak >= 3 && krzyzak <= 5,
    lewo: krzyzak >= 5 && krzyzak <= 7,
    ps: (b2 & 0x01) !== 0,
    touchpad: (b2 & 0x02) !== 0,
    // W raporcie prostym te bity to licznik pakietów, a nie przyciski
    mute: !prosty && (b2 & 0x04) !== 0,
    fnL: !prosty && (b2 & 0x10) !== 0,
    fnR: !prosty && (b2 & 0x20) !== 0,
    backL: !prosty && (b2 & 0x40) !== 0,
    backR: !prosty && (b2 & 0x80) !== 0
  }
}

const punkt = (b: Uint8Array, od: number): PunktDotyku => ({
  aktywny: (b[od]! & 0x80) === 0,
  id: b[od]! & 0x7f,
  x: b[od + 1]! | ((b[od + 2]! & 0x0f) << 8),
  y: (b[od + 2]! >> 4) | (b[od + 3]! << 4)
})

function bateria(bajt: number): Bateria | null {
  const stan = bajt >> 4
  if (stan > 2) return null
  return {procent: stan === 2 ? 100 : Math.min((bajt & 0x0f) * 10 + 5, 100), laduje: stan === 1, pelna: stan === 2}
}

/** Wspólny blok stanu: na USB od początku danych, na Bluetooth po bajcie z numerem kolejnym */
function pelnyStan(b: Uint8Array, tryb: 'usb' | 'bt-pelny'): Raport {
  const v = widok(b)
  const wektor = (od: number, skala: number): Wektor => ({
    x: v.getInt16(od, true) / skala,
    y: v.getInt16(od + 2, true) / skala,
    z: v.getInt16(od + 4, true) / skala
  })
  return {
    tryb,
    lewy: {x: os(b[0]!), y: os(b[1]!)},
    prawy: {x: os(b[2]!), y: os(b[3]!)},
    l2: b[4]! / 255,
    r2: b[5]! / 255,
    przyciski: przyciskiZBajtow(b[7]!, b[8]!, b[9]!, false),
    zyroskop: wektor(15, 16),
    akcelerometr: wektor(21, 8192),
    czas: v.getUint32(27, true),
    dotyk: [punkt(b, 32), punkt(b, 36)],
    bateria: bateria(b[52]!),
    sluchawki: (b[53]! & 0x01) !== 0
  }
}

/** Zwraca null dla raportu nieznanego, uciętego albo z błędną sumą kontrolną */
export function czytajRaport(id: number, dane: DataView): Raport | null {
  const b = new Uint8Array(dane.buffer, dane.byteOffset, dane.byteLength)
  if (id === RAPORT_BT) {
    if (b.length !== DLUGOSC_BT || dane.getUint32(DLUGOSC_BT - 4, true) !== sumaBt(0xa1, id, b)) return null
    return pelnyStan(b.subarray(1), 'bt-pelny')
  }
  if (id !== RAPORT_USB) return null
  if (b.length === DLUGOSC_USB) return pelnyStan(b, 'usb')
  // Windows dopełnia prosty raport Bluetooth śmieciami do długości największego raportu
  if (b.length !== DLUGOSC_PROSTEGO && b.length !== DLUGOSC_BT) return null
  return {
    ...neutralny(),
    tryb: 'bt-prosty',
    czas: 0,
    lewy: {x: os(b[0]!), y: os(b[1]!)},
    prawy: {x: os(b[2]!), y: os(b[3]!)},
    przyciski: przyciskiZBajtow(b[4]!, b[5]!, b[6]!, true),
    l2: b[7]! / 255,
    r2: b[8]! / 255
  }
}

/** WebHID nie mówi, czy to kabel, ale tylko deskryptor Bluetooth ma raport wejściowy 0x31 */
export function wykryjTransport(kolekcje: readonly HIDCollectionInfo[]): Transport | null {
  const wejscia = kolekcje.flatMap(k => k.inputReports ?? [])
  if (wejscia.some(r => r.reportId === RAPORT_BT)) return 'bt'
  return wejscia.some(r => r.reportId === RAPORT_USB) ? 'usb' : null
}

export type Efekt = Uint8Array

const calkowita = (wartosc: number, min: number, max: number): number =>
  Number.isFinite(wartosc) ? Math.min(max, Math.max(min, Math.round(wartosc))) : min

const efekt = (...bajty: number[]): Efekt => {
  const e = new Uint8Array(11)
  e.set(bajty)
  return e
}

export const efektBrak = (): Efekt => efekt(0x05)

/** Skok spustu ma 10 stref: maska włączonych, a potem po 3 bity siły na każdą */
function strefy(pozycja: number, sila: number): number[] {
  let maska = 0
  let sily = 0
  for (let i = pozycja; i < 10; i++) {
    maska |= 1 << i
    sily |= (sila - 1) << (3 * i)
  }
  return [maska & 0xff, maska >> 8, sily & 0xff, (sily >> 8) & 0xff, (sily >> 16) & 0xff, (sily >> 24) & 0xff]
}

/** Stały opór od strefy `pozycja` (0-9) do końca, siła 0-8 */
export function efektOpor(pozycja: number, sila: number): Efekt {
  const s = calkowita(sila, 0, 8)
  return s === 0 ? efektBrak() : efekt(0x21, ...strefy(calkowita(pozycja, 0, 9), s))
}

/** Jak spust broni: opór od `start` (2-7) i puszczenie w strefie `koniec` (do 8), siła 0-8 */
export function efektSpust(start: number, koniec: number, sila: number): Efekt {
  const s = calkowita(sila, 0, 8)
  if (s === 0) return efektBrak()
  const od = calkowita(start, 2, 7)
  const maska = (1 << od) | (1 << calkowita(koniec, od + 1, 8))
  return efekt(0x25, maska & 0xff, maska >> 8, s - 1)
}

/** Drgania spustu od strefy `pozycja` (0-9), siła 0-8, częstotliwość w hercach */
export function efektWibracja(pozycja: number, sila: number, hz: number): Efekt {
  const s = calkowita(sila, 0, 8)
  const f = calkowita(hz, 0, 255)
  return s === 0 || f === 0 ? efektBrak() : efekt(0x26, ...strefy(calkowita(pozycja, 0, 9), s), 0, 0, f)
}

export type Rgb = readonly [number, number, number]

export function rgb(kolor: string): Rgb | null {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(kolor.trim())
  return m ? [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)] : null
}

/** Pięć białych diod tak jak pokazuje je konsola, szósty układ jak w SDL */
const DIODY_GRACZY = [0x04, 0x0a, 0x15, 0x1b, 0x1f, 0x11] as const

export const maskaGracza = (numer: number): number => DIODY_GRACZY[calkowita(numer, 1, 6) - 1]!

/** Tylko podane grupy dostają flagę ważności, więc reszta ustawień pada zostaje nietknięta. */
export interface Wyjscie {
  /** 0-1: silny to lewy (duży) silnik, słaby to prawy */
  silniki?: {silny: number; slaby: number}
  spustL?: Efekt
  spustR?: Efekt
  swiatlo?: Rgb
  /** Maska pięciu diod, 0 = zgaszone */
  gracz?: number
  /** 0 = jasno, 1 = średnio, 2 = słabo */
  jasnosc?: 0 | 1 | 2
  mikrofon?: boolean
  /** Na Bluetooth pad sam świeci na niebiesko, dopóki mu się tego raz nie zabierze */
  zwolnijDiody?: boolean
}

export function blokWyjscia(w: Wyjscie): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(DLUGOSC_WSPOLNA)
  if (w.silniki) {
    b[0]! |= 0x01 | 0x02
    b[2] = calkowita(w.silniki.slaby * 255, 0, 255)
    b[3] = calkowita(w.silniki.silny * 255, 0, 255)
  }
  if (w.spustR) {
    b[0]! |= 0x04
    b.set(w.spustR, 10)
  }
  if (w.spustL) {
    b[0]! |= 0x08
    b.set(w.spustL, 21)
  }
  if (w.mikrofon !== undefined) {
    b[1]! |= 0x01
    b[8] = w.mikrofon ? 1 : 0
  }
  if (w.swiatlo) {
    b[1]! |= 0x04
    b.set(w.swiatlo, 44)
  }
  if (w.zwolnijDiody) {
    b[1]! |= 0x08
    b[38]! |= 0x02
    b[41] = 0x02
  }
  if (w.gracz !== undefined) {
    b[1]! |= 0x10
    // Bit 5: zmień od razu, bez powolnego rozjaśniania
    b[43] = (w.gracz & 0x1f) | 0x20
  }
  if (w.jasnosc !== undefined) {
    b[38]! |= 0x01
    b[42] = w.jasnosc
  }
  return b
}

export interface RaportWyjscia {
  id: number
  dane: Uint8Array<ArrayBuffer>
}

/** Dokładnie 47 bajtów: tyle ma deskryptor, a Chrome odrzuca dłuższe zapisy (Linux wysyła 62, bo omija przeglądarkę) */
export const raportUsb = (w: Wyjscie): RaportWyjscia => ({id: WYJSCIE_USB, dane: blokWyjscia(w)})

export function raportBt(w: Wyjscie, numer: number): RaportWyjscia {
  const dane = new Uint8Array(DLUGOSC_BT)
  dane[0] = (numer & 0x0f) << 4
  dane[1] = 0x10
  dane.set(blokWyjscia(w), 2)
  widok(dane).setUint32(DLUGOSC_BT - 4, sumaBt(0xa2, WYJSCIE_BT, dane), true)
  return {id: WYJSCIE_BT, dane}
}
