import {createReadStream, existsSync} from 'node:fs'
import {isIPv4} from 'node:net'
import {createInterface} from 'node:readline'
import {cleanCountry, guessCountry} from '../../shared/kraje.ts'

/**
 * Kraj po adresie IP, z pliku leżącego obok bazy i bez pytania kogokolwiek. Plik to zwykłe wiersze `początek,koniec,kraj`,
 * na przykład `5.172.224.0,5.172.255.255,PL`; skąd go wziąć, mówi docs/ANALITYKA.md. Bez pliku zostaje zgadywanie z języka.
 */

/** IPv6 bierze się do połowy, bo dalej jest już tylko numer komputera w domu */
export function liczba(ip: string): {szosty: boolean; n: bigint} | null {
  const zwykly = ip.startsWith('::ffff:') ? ip.slice(7) : ip
  if (isIPv4(zwykly)) return {szosty: false, n: BigInt(zwykly.split('.').reduce((n, part) => n * 256 + Number(part), 0))}
  if (!zwykly.includes(':')) return null
  const [przod = '', tyl] = zwykly.split('::')
  const a = przod ? przod.split(':') : []
  const b = tyl ? tyl.split(':') : []
  const zera = tyl === undefined ? [] : Array<string>(Math.max(0, 8 - a.length - b.length)).fill('0')
  const grupy = [...a, ...zera, ...b].slice(0, 4)
  if (grupy.length < 4 || grupy.some(g => !/^[\da-f]{1,4}$/i.test(g))) return null
  return {szosty: true, n: grupy.reduce((n, g) => n * 65_536n + BigInt(Number.parseInt(g, 16)), 0n)}
}

interface Zakresy {
  od: BigUint64Array
  do: BigUint64Array
  kraj: Uint16Array
  ile: number
}
const puste = (miejsca: number): Zakresy => ({
  od: new BigUint64Array(miejsca),
  do: new BigUint64Array(miejsca),
  kraj: new Uint16Array(miejsca),
  ile: 0
})

const kod = (kraj: string): number => kraj.charCodeAt(0) * 256 + kraj.charCodeAt(1)

function dopisz(z: Zakresy, od: bigint, koniec: bigint, kraj: number): Zakresy {
  if (z.ile === z.od.length) {
    const wiecej = puste(z.ile * 2)
    wiecej.od.set(z.od)
    wiecej.do.set(z.do)
    wiecej.kraj.set(z.kraj)
    wiecej.ile = z.ile
    z = wiecej
  }
  // Ostatni zakres z tego samego kraju tylko się wydłuża: w pliku bywa kilka takich pod rząd
  if (z.ile && z.kraj[z.ile - 1] === kraj && z.do[z.ile - 1] === od - 1n) z.do[z.ile - 1] = koniec
  else {
    z.od[z.ile] = od
    z.do[z.ile] = koniec
    z.kraj[z.ile] = kraj
    z.ile++
  }
  return z
}

export class Kraje {
  #v4 = puste(0)
  #v6 = puste(0)

  get ile(): number {
    return this.#v4.ile + this.#v6.ile
  }

  /** Wczytuje plik po kawałku. Zakresy muszą iść po kolei, a wiersz, którego nie da się odczytać, przepada. */
  async wczytaj(plik: string): Promise<void> {
    if (!existsSync(plik)) return
    let v4 = puste(4096)
    let v6 = puste(4096)
    for await (const wiersz of createInterface({input: createReadStream(plik, 'utf8'), crlfDelay: Infinity})) {
      const [a = '', b = '', k = ''] = wiersz.replaceAll('"', '').split(',')
      const kraj = cleanCountry(k.trim())
      const od = liczba(a.trim())
      const koniec = liczba(b.trim())
      if (!kraj || !od || !koniec || od.szosty !== koniec.szosty || koniec.n < od.n) continue
      const z = od.szosty ? v6 : v4
      if (z.ile && od.n <= z.do[z.ile - 1]!) continue
      if (od.szosty) v6 = dopisz(v6, od.n, koniec.n, kod(kraj))
      else v4 = dopisz(v4, od.n, koniec.n, kod(kraj))
    }
    this.#v4 = v4
    this.#v6 = v6
  }

  /** `pewny: false` znaczy, że to tylko domysł z języka przeglądarki */
  skad(ip: string, jezyki: readonly string[]): {kraj: string; pewny: boolean} {
    const szukany = liczba(ip)
    const z = szukany?.szosty ? this.#v6 : this.#v4
    if (szukany && z.ile) {
      let lewo = 0
      let prawo = z.ile - 1
      while (lewo <= prawo) {
        const srodek = (lewo + prawo) >> 1
        if (szukany.n < z.od[srodek]!) prawo = srodek - 1
        else if (szukany.n > z.do[srodek]!) lewo = srodek + 1
        else return {kraj: String.fromCharCode(z.kraj[srodek]! >> 8, z.kraj[srodek]! & 255), pewny: true}
      }
    }
    return {kraj: guessCountry(jezyki), pewny: false}
  }
}
