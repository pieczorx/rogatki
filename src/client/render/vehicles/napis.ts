import {linesOf} from '../models/litery.ts'
import {bake, type Baked, Bryla} from './bryla.ts'
import {textWidth, write} from './letters.ts'
import type {Frame} from './parts.ts'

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
}

function pisz(s: Bryla, t: Tabliczka, text: string): void {
  const size = Math.min(t.h, t.w / Math.max(0.4, textWidth(text)))
  s.as({neon: t.neon, gloss: 0}, () => write(s, t.f, text, size, t.color, {lift: t.lift, bold: t.bold}))
}

/** Tabliczka z fabrycznym napisem. Pojazd z kursem dostaje w to miejsce własny, bez przebudowy modelu. */
export function tabliczka(s: Bryla, t: Tabliczka, fabryczny: string): void {
  s.tabliczki.push(t)
  if (fabryczny) s.litery(() => pisz(s, t, fabryczny))
}

/** Sam napis na wszystkich tabliczkach członu */
export function napis(tabliczki: readonly Tabliczka[], text: string): Baked {
  const s = new Bryla()
  for (const t of tabliczki) pisz(s, t, text)
  return bake(s)
}

/** Tyle liter da się odczytać na wyświetlaczu */
const LITER = 12

/** Nazwa przystanku tak, jak skraca ją kolej: „Rozjazd Zagajnik” to „R. ZAGAJNIK” */
export function naWyswietlacz(nazwa: string): string {
  let text = nazwa.trim()
  if (text.length > LITER) {
    const slowa = text.split(/\s+/)
    const ostatnie = slowa.pop()!
    text = [...slowa.map(s => `${s[0]}.`), ostatnie].join(' ')
  }
  if (text.length > LITER) text = `${text.slice(0, LITER - 1).trimEnd()}.`
  // Kreskowe litery znają polskie znaki, a z obcych zostaje sama litera
  return [...text.toLocaleUpperCase('pl')].map(c => (c === ' ' || linesOf(c).length ? c : (c.normalize('NFD')[0] ?? ''))).join('')
}
