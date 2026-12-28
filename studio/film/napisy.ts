// Druga warstwa filmu: napisy słowo po słowie i plansze. Osobno od obrazu 3D, żeby poprawka przecinka nie liczyła całej sceny od nowa.
import {sprezyna} from '../../src/strona/klient/landing/klocki.ts'

const {max, min, abs, sin, PI, floor, exp} = Math
const GRANAT = '#1d3560'
const GRANAT_C = '#101f3c'
const ZOLTY = '#ffc83d'
const ZOLTY_C = '#cf8d14'
const BIEL = '#fbf6ea'
const CZERWIEN = '#e2543c'
const DRUK = '#1b2338'
const NAPIS = '"Sofia Sans Extra Condensed Variable"'
const TEKST = '"Sofia Sans Variable"'

export interface Slowo {
  s: string
  od: number
  do: number
}
/** Kilka słów na raz, w jednym albo dwóch wierszach */
export interface Linia {
  slowa: readonly Slowo[]
  od: number
  do: number
  /** Środek napisu w pikselach od góry */
  y?: number
}
/** `ciagla` nie wchodzi i nie gaśnie: jest dalszym ciągiem poprzedniej */
export type Plansza = {od: number; do: number; ciagla?: boolean} & (
  | {typ: 'final'; slowa?: Readonly<Record<string, number>>; dopisek?: string}
  | {typ: 'zegar'; z: number; rusza?: number}
  | {typ: 'telefon'; kto: string; opis: string; y?: number}
  | {typ: 'prompt'; tekst: string; pisze: number; y?: number}
  | {typ: 'wynik'; lewy: string; prawy: string; punkty: readonly (readonly [t: number, l: number, p: number])[]; dopisek?: string}
  | {typ: 'godzina'; tekst: string; y?: number}
  | {typ: 'gatunek'; tekst: string; opis: string; y?: number}
  | {typ: 'stempel'; tekst: string; x?: number; y?: number; kat?: number; kolor?: string}
  | {typ: 'cofanie'}
  | {typ: 'blysk'}
  | {typ: 'proba'; tekst: string}
)
export interface PlanNapisow {
  szer: number
  wys: number
  linie: readonly Linia[]
  plansze: readonly Plansza[]
}

/** Interfejs TikToka zabiera górę, dół i prawy brzeg od połowy w dół. Napisy trzymają się góry, a bohater dołu. */
export const STREFA = {gora: 220, dol: 1460, lewo: 70, prawo: 940}
const SRODEK = 520
const SZEROKO = 880

const gladko = (a: number, b: number, v: number): number => {
  const t = max(0, min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export class Napisy {
  readonly plotno = document.createElement('canvas')
  readonly #c: CanvasRenderingContext2D
  readonly #p: PlanNapisow
  readonly #uklad = new Map<Linia, {rozmiar: number; miejsca: {x: number; y: number; w: number}[]}>()

  constructor(p: PlanNapisow) {
    this.#p = p
    this.plotno.width = p.szer
    this.plotno.height = p.wys
    this.#c = this.plotno.getContext('2d', {willReadFrequently: true})!
  }

  klatka(t: number): Uint8Array<ArrayBuffer> {
    const c = this.#c
    const {szer, wys, linie, plansze} = this.#p
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, szer, wys)
    c.scale(szer / 1080, wys / 1920)
    for (const p of plansze) if (t >= p.od && t < p.do) this.#plansza(p, t)
    for (const l of linie) if (t >= l.od && t < l.do) this.#linia(l, t)
    return new Uint8Array(c.getImageData(0, 0, szer, wys).data.buffer as ArrayBuffer)
  }

  // --- Napisy ---

  /** Łamie słowa na najwyżej dwa równe wiersze i dobiera największy rozmiar, który się mieści */
  #ulozone(l: Linia): {rozmiar: number; miejsca: {x: number; y: number; w: number}[]} {
    const known = this.#uklad.get(l)
    if (known) return known
    const c = this.#c
    for (let rozmiar = 132; ; rozmiar -= 4) {
      c.font = `800 ${rozmiar}px ${NAPIS}`
      const odstep = rozmiar * 0.2
      const szer = l.slowa.map(s => c.measureText(s.s).width)
      const dlugi = (od: number, dokad: number): number => szer.slice(od, dokad).reduce((a, w) => a + w + odstep, -odstep)
      let ciecie = szer.length
      if (dlugi(0, szer.length) > SZEROKO)
        for (let i = 1, best = Infinity; i < szer.length; i++) {
          const w = max(dlugi(0, i), dlugi(i, szer.length))
          if (w < best) [best, ciecie] = [w, i]
        }
      const wiersze = [[0, ciecie], ...(ciecie < szer.length ? [[ciecie, szer.length]] : [])] as [number, number][]
      if (max(...wiersze.map(([a, b]) => dlugi(a, b))) > SZEROKO && rozmiar > 72) continue
      const y0 = (l.y ?? SRODEK) - ((wiersze.length - 1) * rozmiar * 0.94) / 2
      const miejsca: {x: number; y: number; w: number}[] = []
      wiersze.forEach(([a, b], n) => {
        let x = 540 - dlugi(a, b) / 2
        for (let i = a; i < b; i++) {
          miejsca.push({x: x + szer[i]! / 2, y: y0 + n * rozmiar * 0.94, w: szer[i]!})
          x += szer[i]! + odstep
        }
      })
      const out = {rozmiar, miejsca}
      this.#uklad.set(l, out)
      return out
    }
  }

  #linia(l: Linia, t: number): void {
    const c = this.#c
    const {rozmiar, miejsca} = this.#ulozone(l)
    const znika = 1 - gladko(l.do - 0.09, l.do, t)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.font = `800 ${rozmiar}px ${NAPIS}`
    // Najpierw wszystkie obwódki, bo obwódka następnego słowa zjadałaby poprzednie
    for (const tura of [0, 1]) {
      l.slowa.forEach((s, i) => {
        const wiek = t - s.od
        if (wiek < 0) return
        const {x, y} = miejsca[i]!
        const teraz = t < (l.slowa[i + 1]?.od ?? s.do + 0.12)
        const k = 0.72 + 0.28 * sprezyna(min(1, wiek / 0.15))
        c.save()
        c.globalAlpha = min(1, wiek / 0.04) * znika
        c.translate(x, y + (1 - min(1, wiek / 0.1)) * 16)
        c.scale(k * (teraz ? 1.05 : 1), k * (teraz ? 1.05 : 1))
        if (!tura) {
          c.shadowColor = 'rgba(9, 18, 38, 0.55)'
          c.shadowBlur = 18
          c.shadowOffsetY = 8
          c.strokeStyle = GRANAT_C
          c.lineWidth = rozmiar * 0.2
          c.strokeText(s.s, 0, 0)
        } else {
          c.fillStyle = teraz ? ZOLTY : BIEL
          c.fillText(s.s, 0, 0)
        }
        c.restore()
      })
    }
  }

  // --- Plansze ---

  /** Płytka ze ściętymi rogami i boczną ścianką, jak w interfejsie gry */
  #plytka(x: number, y: number, w: number, h: number, o: {kolor: string; bok: string; faza?: number; grubo?: number; ramka?: string}): void {
    const c = this.#c
    const {faza = 22, grubo = 12} = o
    const ksztalt = (dy: number, k = 0): void => {
      const [a, b, d, e, f] = [x + k, y + k + dy, x + w - k, y + h - k + dy, max(2, faza - k * 0.4)]
      c.beginPath()
      c.moveTo(a + f, b)
      c.lineTo(d - f, b)
      c.lineTo(d, b + f)
      c.lineTo(d, e - f)
      c.lineTo(d - f, e)
      c.lineTo(a + f, e)
      c.lineTo(a, e - f)
      c.lineTo(a, b + f)
      c.closePath()
    }
    c.save()
    c.shadowColor = 'rgba(9, 18, 38, 0.45)'
    c.shadowBlur = 40
    c.shadowOffsetY = 22
    c.fillStyle = o.bok
    ksztalt(grubo)
    c.fill()
    c.restore()
    c.fillStyle = o.kolor
    ksztalt(0)
    c.fill()
    // Dwie ledwo widoczne ścianki, żeby płytka była z tego samego świata co góry
    c.save()
    ksztalt(0)
    c.clip()
    c.fillStyle = 'rgba(255, 255, 255, 0.07)'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w * 0.42, y)
    c.lineTo(x + w * 0.16, y + h)
    c.lineTo(x, y + h)
    c.fill()
    c.fillStyle = 'rgba(0, 0, 0, 0.07)'
    c.beginPath()
    c.moveTo(x + w, y + h * 0.2)
    c.lineTo(x + w, y + h)
    c.lineTo(x + w * 0.55, y + h)
    c.fill()
    c.restore()
    if (o.ramka) {
      c.strokeStyle = o.ramka
      c.lineWidth = 4
      ksztalt(0, 14)
      c.stroke()
    }
  }

  #napis(s: string, x: number, y: number, font: string, kolor: string, gdzie: CanvasTextAlign = 'center'): void {
    const c = this.#c
    c.font = font
    c.textAlign = gdzie
    c.textBaseline = 'middle'
    c.fillStyle = kolor
    c.fillText(s, x, y)
  }

  /** Szlaban opuszczany nad płytką; `k` 0..1 */
  #szlaban(x: number, y: number, dlugi: number, k: number, t: number): void {
    const c = this.#c
    const drzy = k >= 1 ? 0 : 0
    c.save()
    c.translate(x, y)
    c.rotate(((1 - k) * -78 + drzy) * (PI / 180) + (k > 0.98 ? sin(t * 30) * 0.004 * exp(-(k - 0.98) * 50) : 0))
    const n = 7
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? '#f7f5ee' : '#d8322a'
      c.fillRect((-dlugi / n) * (i + 1), -13, dlugi / n + 1, 26)
      c.fillStyle = 'rgba(0, 0, 0, 0.16)'
      c.fillRect((-dlugi / n) * (i + 1), 5, dlugi / n + 1, 8)
    }
    c.restore()
    this.#plytka(x - 24, y - 34, 56, 116, {kolor: '#e8e3d7', bok: '#b9b2a2', faza: 10, grubo: 8})
    c.fillStyle = '#d8322a'
    c.beginPath()
    c.arc(x + 4, y, 13, 0, PI * 2)
    c.fill()
  }

  #plansza(p: Plansza, t: number): void {
    const c = this.#c
    const wiek = t - p.od
    const wchodzi = p.ciagla ? 1 : sprezyna(min(1, wiek / 0.32))
    c.save()
    c.globalAlpha = p.ciagla ? 1 : min(1, wiek / 0.06) * (1 - gladko(p.do - 0.14, p.do, t))
    switch (p.typ) {
      case 'final': {
        // Każda część wskakuje na swoje słowo
        const {nazwa = p.od, adres = p.od + 0.5, dopisek = p.od + 0.9} = p.slowa ?? {}
        c.globalAlpha = 1
        c.fillStyle = `rgba(16, 31, 60, ${0.3 * gladko(p.od, p.od + 0.4, t)})`
        c.fillRect(0, 0, 1080, 1920)
        const k = sprezyna(min(1, max(0, t - nazwa) / 0.34))
        if (t >= nazwa) {
          c.save()
          c.translate(540, 640)
          c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k)
          c.translate(-540, -640)
          c.globalAlpha = min(1, (t - nazwa) / 0.07)
          this.#plytka(120, 470, 840, 330, {kolor: GRANAT, bok: GRANAT_C, faza: 44, grubo: 18, ramka: 'rgba(255, 255, 255, 0.85)'})
          this.#napis('Rogatki', 540, 628, `800 300px ${NAPIS}`, '#ffffff')
          c.restore()
          this.#szlaban(946, 868, 850, gladko(nazwa + 0.2, nazwa + 0.62, t) ** 1.5, t - nazwa)
        }
        if (t >= adres) {
          const a = sprezyna(min(1, (t - adres) / 0.3))
          c.save()
          c.globalAlpha = min(1, (t - adres) / 0.07)
          c.translate(540, 1030)
          c.scale(0.7 + 0.3 * a, 0.7 + 0.3 * a)
          this.#plytka(-400, -80, 800, 150, {kolor: ZOLTY, bok: ZOLTY_C, faza: 26, grubo: 14})
          this.#napis('rogatki.apkeo.pl', 0, 0, `800 122px ${NAPIS}`, DRUK)
          c.restore()
        }
        if (t >= dopisek) {
          const a = gladko(dopisek, dopisek + 0.2, t)
          c.save()
          c.globalAlpha = a
          c.lineJoin = 'round'
          c.strokeStyle = GRANAT_C
          c.lineWidth = 16
          c.font = `800 86px ${NAPIS}`
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          const s = p.dopisek ?? 'za darmo, w przeglądarce'
          c.strokeText(s, 540, 1200 + (1 - a) * 20)
          this.#napis(s, 540, 1200 + (1 - a) * 20, `800 86px ${NAPIS}`, BIEL)
          c.restore()
        }
        break
      }
      case 'zegar': {
        const zostalo = max(0, p.z - max(0, t - (p.rusza ?? p.od)))
        const cyfra = Math.ceil(zostalo)
        const bije = zostalo % 1
        const k = 1 + 0.16 * exp(-(1 - bije) * 9)
        const goraco = zostalo < 3.01
        c.translate(540, 330)
        c.scale(wchodzi * k, wchodzi * k)
        this.#plytka(-135, -105, 270, 210, {kolor: goraco ? CZERWIEN : GRANAT, bok: goraco ? '#b13425' : GRANAT_C, faza: 30, ramka: 'rgba(255, 255, 255, 0.85)'})
        this.#napis(String(cyfra), 0, 8, `800 190px ${NAPIS}`, '#ffffff')
        break
      }
      case 'telefon': {
        const y = p.y ?? 330
        const drzy = sin(t * 60) * 5 * max(0, sin(t * 6))
        c.translate(540 + drzy, y - (1 - wchodzi) * 260)
        this.#plytka(-400, -95, 800, 190, {kolor: GRANAT, bok: GRANAT_C, faza: 34})
        c.fillStyle = ZOLTY
        c.beginPath()
        c.arc(-300, 0, 62, 0, PI * 2)
        c.fill()
        this.#napis(p.kto[0]!, -300, 6, `800 92px ${NAPIS}`, DRUK)
        this.#napis(p.kto, -205, -28, `800 88px ${NAPIS}`, '#ffffff', 'left')
        this.#napis(p.opis + '.'.repeat(1 + (floor(t * 2.5) % 3)), -205, 42, `560 42px ${TEKST}`, '#a9bbe0', 'left')
        for (const [i, kolor] of ['#45a772', CZERWIEN].entries()) {
          c.fillStyle = kolor
          c.beginPath()
          c.arc(230 + i * 112, 0, 46, 0, PI * 2)
          c.fill()
          c.save()
          c.translate(230 + i * 112, 0)
          c.rotate(i ? 2.36 : 0)
          c.strokeStyle = '#fff'
          c.lineWidth = 12
          c.lineCap = 'round'
          c.beginPath()
          c.arc(12, -12, 26, 1.7, 3.05)
          c.stroke()
          c.restore()
        }
        break
      }
      case 'prompt': {
        const y = p.y ?? 330
        const n = floor(max(0, min(1, wiek / p.pisze)) * p.tekst.length)
        c.translate(540, y)
        c.scale(0.8 + 0.2 * wchodzi, 0.8 + 0.2 * wchodzi)
        this.#plytka(-430, -80, 860, 160, {kolor: BIEL, bok: '#d3c8b0', faza: 34})
        c.font = `640 76px ${TEKST}`
        const w = c.measureText(p.tekst.slice(0, n)).width
        this.#napis(p.tekst.slice(0, n), -380, 4, `640 76px ${TEKST}`, DRUK, 'left')
        if (wiek < p.pisze || floor(t * 2.6) % 2) {
          c.fillStyle = CZERWIEN
          c.fillRect(-374 + w, -42, 7, 84)
        }
        const wyslane = sprezyna(min(1, max(0, wiek - p.pisze) / 0.25))
        c.fillStyle = wiek >= p.pisze ? '#45a772' : '#b9b2a2'
        c.beginPath()
        c.arc(358, 0, 44 * (1 + 0.15 * sin(wyslane * PI)), 0, PI * 2)
        c.fill()
        c.strokeStyle = '#fff'
        c.lineWidth = 11
        c.lineCap = c.lineJoin = 'round'
        c.beginPath()
        c.moveTo(358, 20)
        c.lineTo(358, -20)
        c.moveTo(340, -3)
        c.lineTo(358, -21)
        c.lineTo(376, -3)
        c.stroke()
        break
      }
      case 'wynik': {
        let [a, b, od] = [0, 0, -9]
        for (const [kiedy, l, r] of p.punkty) if (t >= kiedy) [a, b, od] = [l, r, kiedy > p.od ? kiedy : -9]
        const skok = 1 + 0.35 * exp(-(t - od) * 7)
        c.translate(540, 320 - (1 - wchodzi) * 240)
        this.#plytka(-440, -72, 880, 144, {kolor: GRANAT, bok: GRANAT_C, faza: 30})
        this.#plytka(-105, -84, 210, 168, {kolor: ZOLTY, bok: ZOLTY_C, faza: 26, grubo: 10})
        this.#napis(p.lewy, -272, 4, `800 78px ${NAPIS}`, '#ffffff')
        this.#napis(p.prawy, 272, 4, `800 78px ${NAPIS}`, '#ffffff')
        c.scale(skok, skok)
        this.#napis(`${a}:${b}`, 0, 6, `800 122px ${NAPIS}`, DRUK)
        break
      }
      case 'godzina': {
        c.translate(540, p.y ?? 330)
        c.scale(0.8 + 0.2 * wchodzi, 0.8 + 0.2 * wchodzi)
        c.font = `800 120px ${NAPIS}`
        const w = c.measureText(p.tekst).width + 110
        this.#plytka(-w / 2, -84, w, 168, {kolor: ZOLTY, bok: ZOLTY_C, faza: 28})
        this.#napis(p.tekst, 0, 6, `800 120px ${NAPIS}`, DRUK)
        break
      }
      case 'gatunek': {
        const y = p.y ?? 1290
        const k = gladko(0, 0.35, wiek)
        c.translate(-(1 - k) * 700, 0)
        c.fillStyle = ZOLTY
        c.fillRect(70, y - 78, 12, 156)
        c.shadowColor = 'rgba(9, 18, 38, 0.8)'
        c.shadowBlur = 24
        this.#napis(p.tekst, 112, y - 32, `800 100px ${NAPIS}`, '#ffffff', 'left')
        this.#napis(p.opis, 112, y + 46, `italic 560 46px ${TEKST}`, '#ffe6a8', 'left')
        break
      }
      case 'stempel': {
        const kolor = p.kolor ?? CZERWIEN
        const k = 1 + 1.4 * exp(-wiek * 16)
        c.translate(p.x ?? 540, p.y ?? 860)
        c.rotate(((p.kat ?? -9) * PI) / 180)
        c.scale(k, k)
        c.font = `800 150px ${NAPIS}`
        const w = c.measureText(p.tekst).width + 90
        c.fillStyle = 'rgba(251, 246, 234, 0.93)'
        c.fillRect(-w / 2, -92, w, 184)
        c.strokeStyle = kolor
        c.lineWidth = 12
        c.strokeRect(-w / 2 + 12, -80, w - 24, 160)
        this.#napis(p.tekst, 0, 6, `800 150px ${NAPIS}`, kolor)
        break
      }
      case 'cofanie': {
        // Pasy jak na przewijanej kasecie; kto nie pamięta kaset, i tak zrozumie strzałki
        c.globalAlpha = 1
        for (let i = 0; i < 7; i++) {
          const y = ((i * 311 + t * 2300) % 2100) - 90
          c.fillStyle = `rgba(255, 255, 255, ${0.05 + (i % 3) * 0.05})`
          c.fillRect(0, y, 1080, 12 + (i % 4) * 16)
        }
        c.fillStyle = '#fff'
        c.shadowColor = 'rgba(9, 18, 38, 0.8)'
        c.shadowBlur = 26
        for (const x of [-1, 0]) {
          c.beginPath()
          c.moveTo(540 + x * 110 + 100, 760)
          c.lineTo(540 + x * 110, 830)
          c.lineTo(540 + x * 110 + 100, 900)
          c.fill()
        }
        break
      }
      case 'blysk':
        c.globalAlpha = 1 - wiek / (p.do - p.od)
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, 1080, 1920)
        break
      case 'proba':
        c.globalAlpha = 0.85
        this.#napis(p.tekst, 540, 1490, `640 34px ${TEKST}`, '#ffffff')
        break
    }
    c.restore()
  }
}

export const wStrefie = (x: number, y: number): boolean => abs(x - 540) < 470 && y > STREFA.gora && y < STREFA.dol
