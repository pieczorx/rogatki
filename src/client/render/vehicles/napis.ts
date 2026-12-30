import {linesOf} from '../models/litery.ts'
import {bake, type Baked, Bryla} from './bryla.ts'
import {textWidth, write} from './letters.ts'
import {type Frame, pane, place, rim} from './parts.ts'

/** Miejsce na kierunek: wyświetlacz nad szybą, skrzynka z nazwą trasy */
export interface Tabliczka {
  f: Frame
  /** Najwyższa litera i najdłuższy napis, jakie się mieszczą */
  h: number
  w: number
  color: string
  neon: number
  lift: number
  bold: number
  /** Bez tego stoi tu numer linii, a za nim cel */
  co?: 'linia' | 'cel'
  /** Kolor deski wkładanej dopiero z kursem: lokomotywa albo wagon z fabryki nie ma gdzie pokazać kierunku */
  deska?: string
}

/** To, co pojazd z kursem ma na wyświetlaczach. Puste zostaje bez napisu. */
export interface Kierunek {
  linia: string
  cel: string
}

const wysokosc = (h: number, w: number, text: string): number => Math.min(h, w / Math.max(0.4, textWidth(text)))

function pisz(s: Bryla, t: Tabliczka, text: string, h = wysokosc(t.h, t.w, text), a = 0): void {
  const f = a ? {...t.f, o: place(t.f, a, 0)} : t.f
  s.as({neon: t.neon, gloss: 0}, () => write(s, f, text, h, t.color, {lift: t.lift, bold: t.bold}))
}

/** Deska w ramce, widoczna także od tyłu */
function deska(s: Bryla, {f, h, w, lift, color}: Tabliczka, kolor: string): void {
  const [szer, wys] = [w + h * 0.7, h * 1.7]
  const tyl: Frame = {...f, r: [-f.r[0], -f.r[1], -f.r[2]], n: [-f.n[0], -f.n[1], -f.n[2]]}
  pane(s, f, 0, 0, szer, wys, kolor, lift - 0.002)
  pane(s, tyl, 0, 0, szer, wys, kolor, 0.002 - lift)
  rim(s, f, 0, 0, szer, wys, 0.006, lift, color)
}

/** Najwyżej taką część tablicy zajmuje numer, gdy za nim stoi cel */
const NUMER = 0.4
/** Odstęp za numerem w wysokościach numeru */
const ODSTEP = 0.6

function kieruj(s: Bryla, t: Tabliczka, {linia, cel}: Kierunek): void {
  const [numer, dokad] = [t.co === 'cel' && cel ? '' : linia, t.co === 'linia' ? '' : cel]
  if (!numer && !dokad) return
  if (t.deska) deska(s, t, t.deska)
  if (!numer || !dokad) return pisz(s, t, numer || dokad)
  const h = wysokosc(t.h, t.w * NUMER, numer)
  const szer = textWidth(numer) * h + h * ODSTEP
  const hc = wysokosc(t.h, t.w - szer, dokad)
  const szerCelu = textWidth(dokad) * hc
  const lewy = -(szer + szerCelu) / 2
  pisz(s, t, numer, h, lewy + (szer - h * ODSTEP) / 2)
  pisz(s, t, dokad, hc, lewy + szer + szerCelu / 2)
}

/** Tabliczka z fabrycznym napisem. Pojazd z kursem dostaje w to miejsce własny, bez przebudowy modelu. */
export function tabliczka(s: Bryla, t: Tabliczka, fabryczny: string): void {
  s.tabliczki.push(t)
  if (fabryczny) s.litery(() => pisz(s, t, fabryczny))
}

/** Tablica wkładana dopiero z kursem: dla pojazdu, który z fabryki nie ma wyświetlacza. Jasna to emaliowana blacha, ciemna świeci. */
export function wkladana(s: Bryla, f: Frame, w: number, h: number, jasna = false): void {
  const barwy = jasna ? {color: '#23252b', neon: 0, deska: '#f4f1e8'} : {color: '#ffc23a', neon: 0.5, deska: '#1a1c20'}
  tabliczka(s, {f, h, w, lift: 0.007, bold: 1.25, ...barwy}, '')
}

export function napisany(tabliczki: readonly Tabliczka[], k: Kierunek): Bryla {
  const s = new Bryla()
  for (const t of tabliczki) kieruj(s, t, k)
  return s
}

/** Same napisy na wszystkich tabliczkach członu */
export const napis = (tabliczki: readonly Tabliczka[], k: Kierunek): Baked => bake(napisany(tabliczki, k))

/** Tyle liter da się odczytać na wyświetlaczu */
const LITER = 12

/** Nazwa przystanku tak, jak skraca ją kolej: „Rozjazd Zagajnik” to „R. ZAGAJNIK” */
export function naWyswietlacz(nazwa: string): string {
  const slowa = nazwa.trim().split(/\s+/)
  let text = slowa.join(' ')
  // Od początku i tylko tyle słów, ile trzeba: „Szczere Pole 2” to „S. POLE 2”
  for (let i = 0; i < slowa.length - 1 && text.length > LITER; i++) {
    slowa[i] = `${slowa[i]![0]}.`
    text = slowa.join(' ')
  }
  if (text.length > LITER) text = `${text.slice(0, LITER - 1).trimEnd()}.`
  // Kreskowe litery znają polskie znaki, a z obcych zostaje sama litera
  return [...text.toLocaleUpperCase('pl')].map(c => (c === ' ' || linesOf(c).length ? c : (c.normalize('NFD')[0] ?? ''))).join('')
}
