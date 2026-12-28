import {inWorld, type Point} from './geo.ts'

/** Współrzędne pola tak, jak się je pokazuje, kopiuje i wkleja w czat: `120, -45` */
export const coords = (x: number, y: number): string => `${Math.floor(x)}, ${Math.floor(y)}`

export interface Piece {
  text: string
  /** Pole, na które ten kawałek wskazuje; bez tego to zwykły tekst */
  at?: Point
}

/** Minus bywa pisany półpauzą, a za liczbą nie może stać dalszy ciąg ułamka, listy ani waluta */
const PAIR = /(?<![\d.,:–−-])([-–−]?\d{1,5})(\s*[,;]\s*)([-–−]?\d{1,5})(?!\d|\s*[,.;:]\s*\d|\s*(?:zł|pln|eur|usd|€|\$|%))/gi

const number = (text: string): number => Number(text.replace(/[–−]/, '-'))

/** Dzieli wypowiedź na zwykły tekst i współrzędne, które da się kliknąć */
export function splitCoords(text: string): Piece[] {
  const out: Piece[] = []
  let from = 0
  for (const m of text.matchAll(PAIR)) {
    const [whole, a, gap, b] = m as unknown as [string, string, string, string]
    const at = {x: number(a), y: number(b)}
    if (!inWorld(at.x, at.y)) continue
    // „1,5” to półtora, a „2, 3 koty” to koty: same cyfry liczą się tylko wtedy, gdy nic więcej nie napisano
    const digits = /^\d$/.test(a) && /^\d$/.test(b)
    const decimal = gap === ',' && /^\d+$/.test(a) && /^\d{1,2}$/.test(b) && a.length < 3
    if ((digits || decimal) && whole !== text.trim()) continue
    if (decimal && digits) continue
    if (m.index > from) out.push({text: text.slice(from, m.index)})
    out.push({text: whole, at})
    from = m.index + whole.length
  }
  if (from < text.length) out.push({text: text.slice(from)})
  return out
}
