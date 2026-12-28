import {crc32 as crcZlib} from 'node:zlib'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {
  blokWyjscia,
  crc32,
  czytajRaport,
  efektBrak,
  efektOpor,
  efektSpust,
  efektWibracja,
  maskaGracza,
  PRZYCISKI,
  raportBt,
  raportUsb,
  rgb,
  wykryjTransport
} from '../src/client/input/dualsense.ts'
import type {Przycisk, PunktDotyku, Raport} from '../src/client/input/dualsense.ts'
import {Gesty, kierunekGalki, martwaStrefa, Powtarzanie} from '../src/client/input/logika.ts'
import {czytajGamepad, rozpoznaj} from '../src/client/input/mapowanie.ts'
import {krokSuwaka, najblizszy} from '../src/client/input/menu.ts'
import {PadManager} from '../src/client/input/pad.ts'
import {guzik, sony} from '../src/client/ui/guzikiPada.ts'

const hex = (tekst: string): Uint8Array<ArrayBuffer> => Uint8Array.from(tekst.trim().split(/\s+/), b => parseInt(b, 16))
const naHex = (b: ArrayLike<number>): string => Array.from(b, x => x.toString(16).padStart(2, '0')).join(' ')
const dane = (b: Uint8Array<ArrayBuffer>): DataView => new DataView(b.buffer, b.byteOffset, b.byteLength)
const wcisniete = (r: {przyciski: Record<Przycisk, boolean>}): Przycisk[] => PRZYCISKI.filter(p => r.przyciski[p])

/** 63 bajty tak, jak daje je WebHID przez kabel (bez numeru raportu 0x01) */
const USB = hex(`
  00 ff 80 7f 40 ff 2a
  28 a1 06 00
  11 22 33 44
  10 00 f0 ff 00 01
  00 20 00 e0 00 10
  78 56 34 12 1a
  05 80 87 43
  86 ff 00 00
  00 09 09 00 00 00 00 00
  00 00 00 00
  17 09 00
  00 00 00 00 00 00 00 00`)

const SPOCZYNEK_USB = hex(`
  80 80 80 80 00 00 01 08 00 00 00 ${'00 '.repeat(21)} 80 00 00 00 80 00 00 00 ${'00 '.repeat(12)} 2a 08 ${'00 '.repeat(9)}`)

/** Raport Bluetooth 0x31: numer kolejny, wspólny blok i suma z nagłówkiem 0xA1 liczona przez zlib */
function bluetooth(blok: Uint8Array): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(77)
  b[0] = 0x31
  b.set(blok, 1)
  dane(b).setUint32(73, crcZlib(Buffer.concat([Buffer.from([0xa1, 0x31]), b.subarray(0, 73)])), true)
  return b
}

const przy = (bajt: number): Raport['bateria'] => {
  const b = SPOCZYNEK_USB.slice()
  b[52] = bajt
  return czytajRaport(1, dane(b))!.bateria
}

const kolekcja = (...id: number[]): HIDCollectionInfo[] => [{usagePage: 1, usage: 5, inputReports: id.map(reportId => ({reportId}))}]

const usb = (zmiany: Record<number, number> = {}): Uint8Array<ArrayBuffer> => Object.assign(SPOCZYNEK_USB.slice(), zmiany)

const zegar = (czas: number): Uint8Array<ArrayBuffer> => {
  const b = usb()
  dane(b).setUint32(27, czas, true)
  return bluetooth(b)
}

describe('raporty wejściowe', () => {
  it('czyta pełny raport USB co do bajtu', () => {
    expect(USB).toHaveLength(63)
    const r = czytajRaport(0x01, dane(USB))!
    expect(r.tryb).toBe('usb')
    expect([r.lewy.x, r.lewy.y]).toEqual([-1, 1])
    expect(r.prawy.x).toBeCloseTo(0.0039, 3)
    expect(r.prawy.y).toBeCloseTo(-0.0039, 3)
    expect([r.l2, r.r2]).toEqual([64 / 255, 1])
    // 0x28: krzyżak puszczony + krzyżyk, 0xa1: l1 + options + r3, 0x06: płytka + mute
    expect(wcisniete(r)).toEqual(['krzyzyk', 'l1', 'options', 'r3', 'touchpad', 'mute'])
    expect(r.zyroskop).toEqual({x: 1, y: -1, z: 16})
    expect(r.akcelerometr).toEqual({x: 1, y: -1, z: 0.5})
    expect(r.czas).toBe(0x12345678)
    expect(r.dotyk).toEqual([
      {aktywny: true, id: 5, x: 0x780, y: 0x438},
      {aktywny: false, id: 6, x: 255, y: 0}
    ])
    expect(r.bateria).toEqual({procent: 75, laduje: true, pelna: false})
    expect(r.sluchawki).toBe(true)
  })

  it('czyta każdy przycisk z jego własnego bitu', () => {
    const bity: [number, number, Przycisk][] = [
      [7, 0x18, 'kwadrat'],
      [7, 0x28, 'krzyzyk'],
      [7, 0x48, 'kolko'],
      [7, 0x88, 'trojkat'],
      [8, 0x01, 'l1'],
      [8, 0x02, 'r1'],
      [8, 0x04, 'l2'],
      [8, 0x08, 'r2'],
      [8, 0x10, 'create'],
      [8, 0x20, 'options'],
      [8, 0x40, 'l3'],
      [8, 0x80, 'r3'],
      [9, 0x01, 'ps'],
      [9, 0x02, 'touchpad'],
      [9, 0x04, 'mute'],
      [9, 0x10, 'fnL'],
      [9, 0x20, 'fnR'],
      [9, 0x40, 'backL'],
      [9, 0x80, 'backR']
    ]
    for (const [bajt, bit, nazwa] of bity) {
      const b = SPOCZYNEK_USB.slice()
      b[bajt] = bit
      expect(wcisniete(czytajRaport(1, dane(b))!), nazwa).toEqual([nazwa])
    }
  })

  it('zamienia 9 położeń krzyżaka na kierunki', () => {
    const oczekiwane = [['gora'], ['gora', 'prawo'], ['prawo'], ['dol', 'prawo'], ['dol'], ['dol', 'lewo'], ['lewo'], ['gora', 'lewo'], []]
    oczekiwane.forEach((kierunki, i) => {
      const b = SPOCZYNEK_USB.slice()
      b[7] = i
      expect(wcisniete(czytajRaport(1, dane(b))!)).toEqual(kierunki)
    })
  })

  it('czyta prosty raport Bluetooth, także dopełniony śmieciami przez Windows', () => {
    // Bity licznika (0xfc) nie mogą udawać mute ani łopatek
    const prosty = hex('80 00 ff 80 14 02 fd 33 ff')
    const windows = new Uint8Array(77).fill(0xee)
    windows.set(prosty)
    for (const b of [prosty, windows]) {
      const r = czytajRaport(0x01, dane(b))!
      expect(r.tryb).toBe('bt-prosty')
      expect(wcisniete(r)).toEqual(['kwadrat', 'r1', 'dol', 'ps'])
      expect([r.lewy.y, r.prawy.x, r.l2, r.r2]).toEqual([-1, 1, 0.2, 1])
      expect([r.dotyk, r.bateria, r.zyroskop, r.sluchawki]).toEqual([null, null, null, null])
    }
  })

  it('czyta pełny raport Bluetooth i odrzuca przekłamany', () => {
    const b = bluetooth(USB)
    const {tryb, ...reszta} = czytajRaport(0x31, dane(b))!
    const {tryb: _, ...kabel} = czytajRaport(0x01, dane(USB))!
    expect(tryb).toBe('bt-pelny')
    expect(reszta).toEqual(kabel)
    b[10]! ^= 1
    expect(czytajRaport(0x31, dane(b))).toBeNull()
  })

  it('czyta dane leżące w środku większego bufora', () => {
    const duzy = new Uint8Array(100)
    duzy.set(USB, 17)
    expect(czytajRaport(1, new DataView(duzy.buffer, 17, 63))).toEqual(czytajRaport(1, dane(USB)))
  })

  it('odrzuca nieznane i ucięte raporty', () => {
    expect(czytajRaport(0x05, dane(USB))).toBeNull()
    expect(czytajRaport(0x01, dane(new Uint8Array(20)))).toBeNull()
    expect(czytajRaport(0x31, dane(new Uint8Array(12)))).toBeNull()
  })

  it('podaje baterię naładowaną, na wyczerpaniu i nieznaną', () => {
    expect(przy(0x2a)).toEqual({procent: 100, laduje: false, pelna: true})
    expect(przy(0x00)).toEqual({procent: 5, laduje: false, pelna: false})
    expect(przy(0x0a)).toEqual({procent: 100, laduje: false, pelna: false})
    expect(przy(0xb3)).toBeNull()
  })

  it('poznaje połączenie po deskryptorze', () => {
    expect(wykryjTransport(kolekcja(0x01))).toBe('usb')
    expect(wykryjTransport(kolekcja(0x01, 0x31))).toBe('bt')
    expect(wykryjTransport([])).toBeNull()
  })
})

const flagi = (w: Parameters<typeof blokWyjscia>[0]): number[] => {
  const b = blokWyjscia(w)
  return [b[0]!, b[1]!, b[38]!]
}

describe('raporty wyjściowe', () => {
  it('CRC32 zgadza się ze znanym wektorem i z zlib', () => {
    const znany = new TextEncoder().encode('123456789')
    expect(crc32(znany)).toBe(0xcbf43926)
    expect(crc32(znany.subarray(0, 4), znany.subarray(4))).toBe(0xcbf43926)
    expect(crc32(USB)).toBe(crcZlib(USB))
  })

  it('buduje raport USB co do bajtu', () => {
    const {id, dane: b} = raportUsb({
      silniki: {silny: 1, slaby: 0.5},
      spustR: efektSpust(2, 5, 6),
      spustL: efektOpor(3, 4),
      mikrofon: true,
      swiatlo: [0x11, 0x22, 0x33],
      gracz: maskaGracza(2),
      jasnosc: 1
    })
    expect(id).toBe(0x02)
    expect(b).toHaveLength(47)
    expect(naHex(b)).toBe(
      naHex(
        hex(`
        0f 15 80 ff 00 00 00 00 01 00
        25 24 00 05 00 00 00 00 00 00 00
        21 f8 03 00 b6 6d 1b 00 00 00 00
        00 00 00 00 00 00 01 00 00 00
        01 2a 11 22 33`)
      )
    )
  })

  it('ustawia flagi tylko podanych grup', () => {
    expect(naHex(blokWyjscia({}))).toBe(naHex(new Uint8Array(47)))
    expect(flagi({silniki: {silny: 0, slaby: 0}})).toEqual([0x03, 0, 0])
    expect(flagi({spustR: efektBrak()})).toEqual([0x04, 0, 0])
    expect(flagi({spustL: efektBrak()})).toEqual([0x08, 0, 0])
    expect(flagi({mikrofon: false})).toEqual([0, 0x01, 0])
    expect(flagi({swiatlo: [0, 0, 0]})).toEqual([0, 0x04, 0])
    expect(flagi({gracz: 0})).toEqual([0, 0x10, 0])
    expect(flagi({jasnosc: 2})).toEqual([0, 0, 0x01])
    expect(flagi({zwolnijDiody: true})).toEqual([0, 0x08, 0x02])
  })

  it('buduje raport Bluetooth z numerem, znacznikiem i sumą', () => {
    const {id, dane: b} = raportBt({swiatlo: [255, 0, 128]}, 0x1b)
    expect(id).toBe(0x31)
    expect(b).toHaveLength(77)
    // Numer kolejny ma 4 bity i siedzi w górnej połowie
    expect([b[0], b[1]]).toEqual([0xb0, 0x10])
    expect(naHex(b.subarray(2, 49))).toBe(naHex(blokWyjscia({swiatlo: [255, 0, 128]})))
    expect(b.subarray(49, 73).every(x => x === 0)).toBe(true)
    expect(dane(b).getUint32(73, true)).toBe(crcZlib(Buffer.concat([Buffer.from([0xa2, 0x31]), b.subarray(0, 73)])))
  })

  it('koduje efekty spustów', () => {
    expect(naHex(efektBrak())).toBe('05 00 00 00 00 00 00 00 00 00 00')
    // Opór od strefy 0 z pełną siłą: 10 stref po 3 bity = 30 jedynek
    expect(naHex(efektOpor(0, 8))).toBe('21 ff 03 ff ff ff 3f 00 00 00 00')
    expect(naHex(efektOpor(9, 8))).toBe('21 00 02 00 00 00 38 00 00 00 00')
    expect(naHex(efektSpust(2, 7, 8))).toBe('25 84 00 07 00 00 00 00 00 00 00')
    expect(naHex(efektSpust(7, 8, 1))).toBe('25 80 01 00 00 00 00 00 00 00 00')
    expect(naHex(efektWibracja(9, 8, 40))).toBe('26 00 02 00 00 00 38 00 00 28 00')
  })

  it('przycina błędne parametry, zamiast psuć stan spustu', () => {
    expect(naHex(efektSpust(0, 0, 99))).toBe(naHex(efektSpust(2, 3, 8)))
    expect(naHex(efektSpust(2, 5, 0))).toBe(naHex(efektBrak()))
    expect(naHex(efektOpor(NaN, 3))).toBe(naHex(efektOpor(0, 3)))
    expect(naHex(efektWibracja(0, 5, 0))).toBe(naHex(efektBrak()))
    expect(blokWyjscia({silniki: {silny: 9, slaby: NaN}}).slice(2, 4)).toEqual(Uint8Array.of(0, 255))
    expect([maskaGracza(0), maskaGracza(6), maskaGracza(99)]).toEqual([0x04, 0x11, 0x11])
    expect([rgb('#0aFF10'), rgb('czerwony')]).toEqual([[10, 255, 16], null])
  })
})

describe('gałki i powtarzanie', () => {
  it('martwa strefa jest okrągła i rusza od zera', () => {
    expect(martwaStrefa({x: 0.1, y: -0.09})).toEqual({x: 0, y: 0})
    expect(Math.hypot(...Object.values(martwaStrefa({x: 0.145, y: 0})))).toBeLessThan(0.01)
    expect(martwaStrefa({x: 1, y: 0}).x).toBeCloseTo(1)
    const skos = martwaStrefa({x: 0.9, y: 0.9})
    expect(Math.hypot(skos.x, skos.y)).toBeCloseTo(1)
    expect(martwaStrefa({x: NaN, y: 0})).toEqual({x: 0, y: 0})
  })

  it('kierunek gałki ma histerezę i nie skacze po przekątnej', () => {
    expect(kierunekGalki(null, {x: 0.55, y: 0})).toBeNull()
    expect(kierunekGalki(null, {x: 0.65, y: 0})).toBe('prawo')
    expect(kierunekGalki('prawo', {x: 0.45, y: 0})).toBe('prawo')
    expect(kierunekGalki('prawo', {x: 0.35, y: 0})).toBeNull()
    expect(kierunekGalki('prawo', {x: 0.6, y: 0.7})).toBe('prawo')
    expect(kierunekGalki('prawo', {x: 0.3, y: 0.8})).toBe('dol')
    expect(kierunekGalki('prawo', {x: -0.9, y: 0})).toBe('lewo')
    expect(kierunekGalki(null, {x: 0, y: -1})).toBe('gora')
  })

  it('powtarza po opóźnieniu i nie nadrabia przerwy', () => {
    const p = new Powtarzanie<string>(400, 100)
    p.wcisnij('dol', 0)
    expect(p.krok(399)).toEqual([])
    expect(p.krok(400)).toEqual(['dol'])
    expect(p.krok(450)).toEqual([])
    expect(p.krok(500)).toEqual(['dol'])
    expect(p.krok(9000)).toEqual(['dol'])
    expect(p.krok(9010)).toEqual([])
    p.pusc('dol')
    expect(p.krok(20000)).toEqual([])
  })
})

const palec = (x: number, y: number, id = 1): PunktDotyku => ({aktywny: true, id, x, y})

describe('płytka dotykowa', () => {
  it('odróżnia stuknięcie od przeciągnięcia i od wciśnięcia', () => {
    const g = new Gesty()
    g.aktualizuj([palec(500, 500)], false, 0)
    g.aktualizuj([palec(505, 503)], false, 50)
    expect(g.odbierz()).toBeNull()
    expect(g.aktualizuj([], false, 120)).toBe(1)

    g.aktualizuj([palec(500, 500, 2)], false, 1000)
    expect(g.aktualizuj([], false, 1500)).toBe(0)

    g.aktualizuj([palec(500, 500, 3)], true, 2000)
    expect(g.aktualizuj([], false, 2050)).toBe(0)

    g.aktualizuj([palec(500, 500, 4), palec(900, 500, 5)], false, 3000)
    expect(g.aktualizuj([], false, 3050)).toBe(2)
  })

  it('zbiera przesunięcia między klatkami i nie skacze po nowym palcu', () => {
    const g = new Gesty()
    g.aktualizuj([palec(100, 100)], false, 0)
    g.aktualizuj([palec(130, 100)], false, 4)
    g.aktualizuj([palec(140, 95)], false, 8)
    g.aktualizuj([palec(155, 90)], false, 12)
    expect(g.odbierz()).toEqual({typ: 'ruch', dx: 25, dy: -10, palce: 1})
    expect(g.odbierz()).toBeNull()
    expect(g.aktualizuj([], false, 20)).toBe(0)
    g.aktualizuj([palec(1800, 900, 2)], false, 30)
    expect(g.odbierz()).toBeNull()
  })
})

const CHROME = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'
const FIREFOX = '054c-0ce6-Wireless Controller'

function gamepad(id: string, mapping: GamepadMappingType, osie: number[], ile: number, wcisk: number[] = []): Gamepad {
  const buttons = Array.from({length: ile}, (_, i) => {
    const pressed = wcisk.includes(i)
    return {pressed, touched: pressed, value: pressed ? 1 : 0}
  })
  return {id, index: 0, connected: true, mapping, axes: osie, buttons, timestamp: 0, vibrationActuator: null} as unknown as Gamepad
}

describe('Gamepad API', () => {
  it('poznaje pada po każdym zapisie nazwy', () => {
    expect(rozpoznaj(CHROME)).toBe('dualsense')
    expect(rozpoznaj(FIREFOX)).toBe('dualsense')
    expect(rozpoznaj('54c-df2-DualSense Edge')).toBe('edge')
    expect(rozpoznaj('054c-09cc-Wireless Controller')).toBe('dualshock4')
    expect(rozpoznaj('DualSense Wireless Controller Extended Gamepad')).toBe('dualsense')
    expect(rozpoznaj('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('inny')
  })

  it('pad Xboxa pokazuje na przyciskach swoje litery, a pad Sony swoje znaczki', () => {
    expect(['krzyzyk', '△', 'R3', '↓'].map(guzik)).toEqual(['krzyzyk', '△', 'R3', '↓'])
    sony.value = false
    expect(['krzyzyk', '×', 'kolko', '□', '△', 'R3', '↓'].map(guzik)).toEqual(['A', 'A', 'B', 'X', 'Y', 'RS', '↓'])
    sony.value = true
  })

  it('czyta układ standardowy z płytką na 17', () => {
    const r = czytajGamepad(gamepad(CHROME, 'standard', [0.5, -1, 0.25, 1], 18, [0, 7, 12, 17]))
    expect(wcisniete(r)).toEqual(['krzyzyk', 'r2', 'gora', 'touchpad'])
    expect([r.lewy, r.prawy, r.l2, r.r2]).toEqual([{x: 0.5, y: -1}, {x: 0.25, y: 1}, 0, 1])
  })

  it('czyta surowy układ Firefoksa na Windowsie', () => {
    const spoczynek = 9 / 7
    const osie = [0.1, 0.2, 0.3, 1, -1, 0.6, 0, 0, 0, spoczynek]
    const r = czytajGamepad(gamepad(FIREFOX, '', osie, 15, [0, 1, 2, 3, 8, 9, 12, 13, 14]))
    expect(wcisniete(r)).toEqual(['krzyzyk', 'kolko', 'kwadrat', 'trojkat', 'l2', 'create', 'options', 'ps', 'touchpad', 'mute'])
    expect([r.lewy, r.prawy, r.l2, r.r2]).toEqual([{x: 0.1, y: 0.2}, {x: 0.3, y: 0.6}, 1, 0])
  })

  it('czyta krzyżak Firefoksa z jednej osi', () => {
    const oczekiwane = [['gora'], ['gora', 'prawo'], ['prawo'], ['dol', 'prawo'], ['dol'], ['dol', 'lewo'], ['lewo'], ['gora', 'lewo'], []]
    oczekiwane.forEach((kierunki, i) => {
      const osie = [0, 0, 0, -1, -1, 0, 0, 0, 0, (2 * i) / 7 - 1]
      expect(wcisniete(czytajGamepad(gamepad(FIREFOX, '', osie, 15))), `${i}`).toEqual(kierunki)
    })
  })

  it('czyta surowy układ Firefoksa na Linuksie', () => {
    const r = czytajGamepad(gamepad(FIREFOX, '', [0, 0, 1, 0.3, 0.6, -1, -1, 1], 13, [2, 3, 10, 11]))
    expect(wcisniete(r)).toEqual(['kwadrat', 'trojkat', 'l2', 'l3', 'dol', 'lewo', 'ps'])
    expect([r.prawy, r.l2, r.r2]).toEqual([{x: 0.3, y: 0.6}, 1, 0])
  })

  it('czyta surowy układ Firefoksa na macOS przez kabel i Bluetooth', () => {
    const kabel = czytajGamepad(gamepad(FIREFOX, '', [0, 0, 0.3, 0.6, 1, -1, -1], 15, [1]))
    expect(wcisniete(kabel)).toEqual(['krzyzyk', 'l2', 'gora'])
    const bt = czytajGamepad(gamepad(FIREFOX, '', [0, 0, 0.3, 0.6, -1, 1, -1], 14, [1]))
    expect(wcisniete(bt)).toEqual(['krzyzyk', 'l2', 'gora'])
    expect([kabel.prawy, bt.prawy]).toEqual([
      {x: 0.3, y: 0.6},
      {x: 0.3, y: 0.6}
    ])
  })

  it('przed pierwszym ruchem Firefoksa nic nie jest wciśnięte', () => {
    expect(wcisniete(czytajGamepad(gamepad(FIREFOX, '', Array(10).fill(0), 15)))).toEqual([])
  })
})

class FalszywyHid extends EventTarget {
  opened = false
  vendorId = 0x054c
  productId = 0x0ce6
  productName = 'DualSense Wireless Controller'
  collections: HIDCollectionInfo[]
  zapisy: {id: number; dane: Uint8Array; kiedy: number}[] = []
  cechy: number[] = []
  odmawia = false

  constructor(bt = false) {
    super()
    this.collections = [{usagePage: 1, usage: 5, inputReports: (bt ? [0x01, 0x31] : [0x01]).map(reportId => ({reportId}))}]
  }

  async open(): Promise<void> {
    this.opened = true
  }

  async close(): Promise<void> {
    this.opened = false
  }

  async sendReport(id: number, bufor: Uint8Array): Promise<void> {
    this.zapisy.push({id, dane: bufor.slice(), kiedy: performance.now()})
    if (this.odmawia) throw new DOMException('nie', 'NotAllowedError')
  }

  async receiveFeatureReport(id: number): Promise<DataView> {
    this.cechy.push(id)
    return new DataView(new ArrayBuffer(41))
  }

  raport(id: number, b: Uint8Array<ArrayBuffer>): void {
    this.dispatchEvent(Object.assign(new Event('inputreport'), {device: this, reportId: id, data: dane(b)}))
  }
}

const doHid = (u: FalszywyHid): HIDDevice => u as unknown as HIDDevice

const chwila = (ms = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(ms)

describe('PadManager', () => {
  let pady: (Gamepad | null)[]
  let klatki: FrameRequestCallback[]
  let hid: EventTarget & {getDevices: () => Promise<HIDDevice[]>; requestDevice: () => Promise<HIDDevice[]>}
  let okno: EventTarget
  let strona: EventTarget & {visibilityState: string}
  let m: PadManager
  let log: string[]

  const klatka = (ms = 16): void => {
    vi.advanceTimersByTime(ms)
    for (const f of klatki.splice(0)) f(performance.now())
  }
  const ustawPada = (wcisk: number[] = [], osie = [0, 0, 0, 0]): void => {
    pady = [gamepad(CHROME, 'standard', osie, 18, wcisk)]
  }

  const zdarzenie = (typ: string, pola: object): void => void okno.dispatchEvent(Object.assign(new Event(typ), pola))

  beforeEach(() => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance']})
    pady = []
    klatki = []
    log = []
    okno = new EventTarget()
    strona = Object.assign(new EventTarget(), {visibilityState: 'visible'})
    hid = Object.assign(new EventTarget(), {getDevices: async () => [], requestDevice: async () => []})
    const pamiec = new Map<string, string>()
    vi.stubGlobal('window', okno)
    vi.stubGlobal('document', strona)
    vi.stubGlobal('navigator', {getGamepads: () => pady, hid})
    vi.stubGlobal('localStorage', {getItem: (k: string) => pamiec.get(k) ?? null, setItem: (k: string, v: string) => pamiec.set(k, v)})
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => klatki.push(f))
    vi.stubGlobal('cancelAnimationFrame', () => (klatki = []))
    m = new PadManager()
    m.on('przycisk', (p, {repeat, galka}) => log.push(`+${p}${galka ? '(g)' : ''}${repeat ? '*' : ''}`))
    m.on('puszczenie', (p, {galka}) => log.push(`-${p}${galka ? '(g)' : ''}`))
    m.on('polaczono', p => log.push(`polaczono:${p.zrodlo}`))
    m.on('rozlaczono', p => log.push(`rozlaczono:${p.zrodlo}`))
    m.on('dotyk', g => log.push(g.typ === 'stuk' ? `stuk${g.palce}` : `ruch ${g.dx},${g.dy}`))
  })

  afterEach(() => {
    m.stop()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('bez pada nie kręci pętlą, a po podłączeniu odpytuje co klatkę', () => {
    expect(klatki).toHaveLength(0)
    ustawPada()
    okno.dispatchEvent(new Event('gamepadconnected'))
    expect(log).toEqual(['polaczono:gamepad'])
    expect(klatki).toHaveLength(1)
    expect(m.stan.polaczony).toBe(true)
    pady = [null]
    klatka()
    expect(log).toEqual(['polaczono:gamepad', 'rozlaczono:gamepad'])
    expect(klatki).toHaveLength(0)
    expect(m.stan.polaczony).toBe(false)
  })

  it('zgłasza wciśnięcie raz, kierunek powtarza, a odłączenie puszcza wszystko', () => {
    ustawPada()
    klatka(1000)
    log.length = 0
    ustawPada([0, 13])
    for (let t = 0; t < 600; t += 10) klatka(10)
    expect(log.filter(x => x === '+krzyzyk')).toHaveLength(1)
    // 380 ms ciszy, a potem co 110 ms: 390, 500 i (od klatki) nie więcej w 600 ms
    expect(log.filter(x => x === '+dol*')).toHaveLength(2)
    log.length = 0
    pady = []
    klatka()
    expect(log).toEqual(['-krzyzyk', '-dol', 'rozlaczono:gamepad'])
  })

  it('gałka daje kierunki z powtarzaniem, a zepsuta w spoczynku nie robi nic', () => {
    ustawPada([], [1, 0, 0, 0])
    klatka(1000)
    klatka(1000)
    expect(log).toEqual(['polaczono:gamepad'])
    ustawPada()
    klatka()
    ustawPada([], [0.2, 0.9, 0, 0])
    klatka()
    klatka(400)
    expect(m.stan.lewy.y).toBeGreaterThan(0.8)
    ustawPada()
    klatka()
    expect(log.slice(1)).toEqual(['+dol(g)', '+dol(g)*', '-dol(g)'])
    expect(m.stan.lewy).toEqual({x: 0, y: 0})
  })

  it('błąd w słuchaczu nie zatrzymuje pętli ani innych słuchaczy', () => {
    const cisza = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    m.on('polaczono', () => {
      throw new Error('ups')
    })
    m.on('polaczono', () => log.push('drugi'))
    ustawPada()
    klatka(1000)
    expect(log).toContain('drugi')
    expect(klatki).toHaveLength(1)
    expect(cisza).toHaveBeenCalledOnce()
    cisza.mockRestore()
  })

  it('WebHID zastępuje Gamepad API bez podwójnych zdarzeń', async () => {
    ustawPada([0])
    klatka(1000)
    const u = new FalszywyHid()
    hid.requestDevice = async () => [doHid(u)]
    expect(await m.polaczHid()).toBe('polaczono')
    // Krzyżyk trzymany w chwili przejęcia nie może kliknąć drugi raz
    u.raport(1, usb({7: 0x28}))
    klatka()
    expect(log).toEqual(['polaczono:gamepad', '+krzyzyk', 'polaczono:hid'])
    log.length = 0
    ustawPada()
    u.raport(1, usb())
    klatka()
    ustawPada([1])
    u.raport(1, usb({7: 0x48}))
    klatka()
    klatka()
    expect(log).toEqual(['-krzyzyk', '+kolko'])
    expect(m.stan.pad).toEqual({nazwa: 'DualSense Wireless Controller', model: 'dualsense', zrodlo: 'hid', transport: 'usb'})
    expect(m.stan.bateria?.procent).toBe(100)
  })

  it('krótkie wciśnięcie między klatkami nie ginie przez WebHID', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    expect(await m.wznow()).toBe(true)
    u.raport(1, usb())
    u.raport(1, usb({7: 0x28}))
    u.raport(1, usb())
    expect(log).toEqual(['polaczono:hid', '+krzyzyk', '-krzyzyk'])
  })

  it('jedno odłączenie to jedno zdarzenie, a ponowne podłączenie wraca do WebHID', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    ustawPada()
    u.raport(1, usb())
    klatka()
    hid.dispatchEvent(Object.assign(new Event('disconnect'), {device: u}))
    // Gamepad API oddaje pada chwilę później
    klatka()
    pady = []
    klatka()
    expect(log).toEqual(['polaczono:hid', 'rozlaczono:hid'])
    log.length = 0
    ustawPada()
    okno.dispatchEvent(new Event('gamepadconnected'))
    u.opened = false
    hid.dispatchEvent(Object.assign(new Event('connect'), {device: u}))
    await chwila()
    u.raport(1, usb())
    klatka()
    expect(log).toEqual(['polaczono:hid'])
  })

  it('gdy WebHID milknie na dobre, wraca Gamepad API', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    u.raport(1, usb())
    ustawPada()
    klatka()
    hid.dispatchEvent(Object.assign(new Event('disconnect'), {device: u}))
    for (let t = 0; t < 1700; t += 100) klatka(100)
    expect(log).toEqual(['polaczono:hid', 'rozlaczono:hid', 'polaczono:gamepad'])
  })

  it('karta w tle puszcza przyciski, ignoruje pada i luzuje spusty', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    m.spusty('cel')
    u.raport(1, usb({7: 0x28}))
    await chwila(50)
    expect(u.zapisy.at(-1)!.dane[10]).toBe(0x25)
    log.length = 0
    strona.visibilityState = 'hidden'
    strona.dispatchEvent(new Event('visibilitychange'))
    u.raport(1, usb({7: 0x48}))
    await chwila(50)
    expect(log).toEqual(['-krzyzyk'])
    expect(u.zapisy.at(-1)!.dane[10]).toBe(0x05)
    strona.visibilityState = 'visible'
    strona.dispatchEvent(new Event('visibilitychange'))
    await chwila(50)
    expect(u.zapisy.at(-1)!.dane[10]).toBe(0x25)
  })

  it('zapisuje najwyżej co 10 ms i tylko zmiany', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    u.raport(1, usb())
    await chwila(100)
    u.zapisy.length = 0
    for (let i = 0; i < 40; i++) {
      m.swiatlo(`#0000${(i + 16).toString(16)}`)
      await chwila(1)
    }
    await chwila(100)
    expect(u.zapisy.length).toBeLessThanOrEqual(6)
    for (let i = 1; i < u.zapisy.length; i++) expect(u.zapisy[i]!.kiedy - u.zapisy[i - 1]!.kiedy).toBeGreaterThanOrEqual(10)
    expect([...u.zapisy.at(-1)!.dane.subarray(44)]).toEqual([0, 0, 55])
    u.zapisy.length = 0
    m.swiatlo('#000037')
    m.spusty('brak')
    await chwila(100)
    expect(u.zapisy).toHaveLength(0)
  })

  it('odmowa zapisu nie rzuca błędu i nie zapętla się', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    u.raport(1, usb())
    await chwila(100)
    u.zapisy.length = 0
    u.odmawia = true
    m.swiatlo('#ff0000')
    await chwila(10_000)
    expect(u.zapisy).toHaveLength(5)
    u.odmawia = false
    m.swiatlo('#00ff00')
    await chwila(20)
    expect([...u.zapisy.at(-1)!.dane.subarray(44)]).toEqual([0, 255, 0])
  })

  it('na Bluetooth prosi o pełny raport i czeka z diodami na koniec animacji', async () => {
    const u = new FalszywyHid(true)
    hid.getDevices = async () => [doHid(u)]
    m.swiatlo('#102030')
    m.gracz(1)
    await m.wznow()
    expect(u.cechy).toEqual([0x05])
    u.raport(0x31, zegar(5_000_000))
    await chwila(50)
    expect(m.stan.pad?.transport).toBe('bt')
    expect(u.zapisy.every(z => z.id === 0x31 && z.dane.length === 77)).toBe(true)
    // Flagi drugiego bajtu bloku: ani koloru, ani diod gracza
    expect(u.zapisy.every(z => (z.dane[3]! & 0x1c) === 0)).toBe(true)
    u.zapisy.length = 0
    u.raport(0x31, zegar(10_200_000))
    await chwila(50)
    expect(u.zapisy.map(z => z.dane[3]! & 0x1c)).toEqual([0x08, 0x14])
    expect([...u.zapisy[1]!.dane.subarray(45, 49)]).toEqual([0x24, 0x10, 0x20, 0x30])
    expect(u.zapisy[1]!.dane[0]! >> 4).toBe(((u.zapisy[0]!.dane[0]! >> 4) + 1) % 16)
  })

  it('przy zamykaniu strony oddaje pada', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    m.swiatlo('#ff0000')
    m.spusty('cel')
    u.raport(1, usb())
    await chwila(50)
    okno.dispatchEvent(new Event('pagehide'))
    const b = u.zapisy.at(-1)!.dane
    expect([b[0], b[2], b[3], b[10], b[21]]).toEqual([0x0f, 0, 0, 0x05, 0x05])
    expect([...b.subarray(43)]).toEqual([0x20, 0, 0, 64])
  })

  it('wzór wibracji gra krokami, kończy ciszą i ustępuje ważniejszemu', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    u.raport(1, usb())
    await chwila(100)
    u.zapisy.length = 0
    m.wzor('eksplozja')
    m.wzor('stukot')
    await chwila(5)
    expect([...u.zapisy.at(-1)!.dane.subarray(2, 4)]).toEqual([255, 255])
    expect(u.zapisy.at(-1)!.dane[10]).toBe(0x26)
    await chwila(1000)
    const koniec = u.zapisy.at(-1)!.dane
    expect([koniec[0]! & 0x03, koniec[2], koniec[3]]).toEqual([0x03, 0, 0])
    expect(u.zapisy.findLast(z => z.dane[0]! & 0x04)!.dane[10]).toBe(0x05)
    // Światło wraca do domyślnego, bo gra żadnego nie ustawiła
    expect([...u.zapisy.findLast(z => z.dane[1]! & 0x04)!.dane.subarray(44)]).toEqual([0, 0, 64])
  })

  it('wyłączone wibracje zostają zapamiętane i zostawiają samo światło', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    u.raport(1, usb())
    m.wibracje = false
    await chwila(100)
    u.zapisy.length = 0
    m.wzor('eksplozja')
    m.wibruj(1, 1, 200)
    await chwila(1000)
    expect(u.zapisy.length).toBeGreaterThan(0)
    expect(u.zapisy.every(z => !z.dane[2] && !z.dane[3] && z.dane[10] !== 0x26)).toBe(true)
    expect(new PadManager().wibracje).toBe(false)
  })

  it('bez WebHID wibruje przez Gamepad API i przeżywa pada bez silników', () => {
    const playEffect = vi.fn(async () => 'complete')
    ustawPada([0])
    Object.assign(pady[0]!, {vibrationActuator: {playEffect, reset: async () => 'complete'}})
    klatka(1000)
    m.wibruj(0.8, 0.2, 150)
    expect(playEffect).toHaveBeenCalledWith('dual-rumble', {startDelay: 0, duration: 150, strongMagnitude: 0.8, weakMagnitude: 0.2})
    ustawPada()
    vi.advanceTimersByTime(200)
    expect(() => {
      m.wzor('wygrana')
      m.swiatlo('#fff')
      m.blysk('#ff0000', 100)
      m.gracz(3)
      m.spusty('obrot')
      m.mikrofonDioda(true)
    }).not.toThrow()
  })

  it('spust w trybie strzału liczy się dopiero za oporem', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    m.spusty('cel')
    u.raport(1, usb({5: 120, 8: 0x08}))
    expect(log).toEqual(['polaczono:hid'])
    u.raport(1, usb({5: 150, 8: 0x08}))
    u.raport(1, usb({5: 110, 8: 0x08}))
    expect(log.slice(1)).toEqual(['+r2'])
    u.raport(1, usb({5: 90}))
    expect(log.slice(1)).toEqual(['+r2', '-r2'])
  })

  it('płytka daje przesunięcia raz na klatkę', async () => {
    const u = new FalszywyHid()
    hid.getDevices = async () => [doHid(u)]
    await m.wznow()
    const dotyk = (x: number): Uint8Array<ArrayBuffer> => usb({32: 1, 33: x & 0xff, 34: (x >> 8) | (8 << 4), 35: 0})
    for (const x of [100, 140, 150, 160]) u.raport(1, dotyk(x))
    klatka()
    u.raport(1, usb())
    klatka()
    expect(log).toEqual(['polaczono:hid', 'ruch 20,0'])
  })

  it('mówi, czym gracz ostatnio sterował', () => {
    const rodzaje: string[] = []
    const koniec = m.ostatnieWejscie.subscribe(r => rodzaje.push(r))
    ustawPada()
    klatka(1000)
    ustawPada([0])
    klatka()
    zdarzenie('pointermove', {pointerType: 'mouse', movementX: 1, movementY: 0})
    zdarzenie('pointermove', {pointerType: 'mouse', movementX: 5, movementY: 0})
    zdarzenie('pointerdown', {pointerType: 'touch'})
    koniec()
    zdarzenie('pointerdown', {pointerType: 'mouse'})
    expect(rodzaje).toEqual(['mysz', 'pad', 'mysz', 'dotyk'])
  })

  it('polaczHid tłumaczy, czemu się nie udało', async () => {
    expect(await m.polaczHid()).toBe('anulowano')
    hid.requestDevice = async () => {
      throw new DOMException('gest', 'SecurityError')
    }
    expect(await m.polaczHid()).toBe('wymaga-gestu')
    vi.stubGlobal('navigator', {getGamepads: () => []})
    expect(await m.polaczHid()).toBe('brak-wsparcia')
    expect(await m.wznow()).toBe(false)
  })
})

const pole = (x: number, y: number, w = 100, h = 40): Parameters<typeof najblizszy>[0] => ({left: x, top: y, right: x + w, bottom: y + h})

describe('menu', () => {
  it('chodzi po siatce w czterech kierunkach', () => {
    // 0 1 2
    // 3 4 5
    // 6 7 8
    const siatka = Array.from({length: 9}, (_, i) => pole((i % 3) * 120, Math.floor(i / 3) * 60))
    const z4 = (k: Parameters<typeof najblizszy>[2]): number => najblizszy(siatka[4]!, siatka, k)
    expect([z4('gora'), z4('dol'), z4('lewo'), z4('prawo')]).toEqual([1, 7, 3, 5])
    expect(najblizszy(siatka[2]!, siatka, 'prawo')).toBe(-1)
    expect(najblizszy(siatka[0]!, siatka, 'gora')).toBe(-1)
  })

  it('woli dalszy element na wprost niż bliższy z boku', () => {
    expect(najblizszy(pole(0, 0), [pole(130, 70), pole(300, 0)], 'prawo')).toBe(1)
    // Gdy na wprost nic nie ma, bierze to z boku
    expect(najblizszy(pole(0, 0), [pole(130, 70)], 'prawo')).toBe(0)
  })

  it('w dół nie przeskakuje bliższego rzędu, choć jest przesunięty', () => {
    expect(najblizszy(pole(200, 0), [pole(0, 60), pole(200, 400)], 'dol')).toBe(0)
  })

  it('z szerokiego przycisku schodzi na środek rzędu', () => {
    expect(najblizszy(pole(0, 0, 340), [pole(0, 60), pole(120, 60), pole(240, 60)], 'dol')).toBe(1)
  })

  it('suwak trzyma się skali i przyspiesza przy przytrzymaniu', () => {
    expect(krokSuwaka(0.2, 0, 1, 0.1, 1, false)).toBe(0.3)
    expect(krokSuwaka(50, 0, 100, 1, 1, true)).toBe(55)
    expect(krokSuwaka(98, 0, 100, 1, 1, true)).toBe(100)
    expect(krokSuwaka(1, 1, 10, 3, -1, false)).toBe(1)
    expect(krokSuwaka(0, 0, 1, 0, 1, false)).toBe(0.01)
  })
})
