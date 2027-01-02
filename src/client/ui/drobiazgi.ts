import {reactive, watch} from 'vue'
import {OZDOBY, type OzdobaGroup, type OzdobaType} from '../../shared/catalog/ozdoby.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {cleanColor} from '../../shared/swiatlo.ts'

/** Ulubione, ostatnio stawiane i kolory wybrane przy stawianiu. Zostają w przeglądarce, bo serwerowi nic do gustu. */
const KLUCZ = 'wykolejka-ozdoby'
const OSTATNIE = 12

const listaZ = (v: unknown): string[] => (Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string' && OZDOBY.has(id)) : [])

function wczytaj(): {ulubione: string[]; ostatnie: string[]; kolory: Record<string, string>} {
  try {
    const v = JSON.parse(localStorage.getItem(KLUCZ) ?? '{}') as Record<string, unknown>
    const kolory = Object.entries((v.kolory ?? {}) as Record<string, unknown>).filter(([id, c]) => OZDOBY.has(id) && cleanColor(c))
    return {ulubione: listaZ(v.ulubione), ostatnie: listaZ(v.ostatnie), kolory: Object.fromEntries(kolory) as Record<string, string>}
  } catch {
    // Popsuta albo zablokowana pamięć: zaczynamy z pustą półką
    return {ulubione: [], ostatnie: [], kolory: {}}
  }
}

export const drobiazgi = reactive(wczytaj())
watch(drobiazgi, d => {
  try {
    localStorage.setItem(KLUCZ, JSON.stringify(d))
  } catch {
    // Tryb prywatny: pamiętamy do zamknięcia karty
  }
})

export function przelaczUlubione(id: string): void {
  const at = drobiazgi.ulubione.indexOf(id)
  if (at < 0) drobiazgi.ulubione.unshift(id)
  else drobiazgi.ulubione.splice(at, 1)
}

export function zapamietaj(id: string, kolor?: string): void {
  drobiazgi.ostatnie = [id, ...drobiazgi.ostatnie.filter(x => x !== id)].slice(0, OSTATNIE)
  if (kolor) drobiazgi.kolory[id] = kolor
}

export const GRUPY: readonly (readonly [OzdobaGroup, string])[] = [
  ['latarnie', tr('Latarnie')],
  ['lampki', tr('Lampki')],
  ['ogien', tr('Świece i ogień')],
  ['neony', tr('Neony')],
  ['ulica', tr('Ulica')],
  ['ogrod', tr('Ogród')],
  ['swieta', tr('Na okazje')],
  ['pomniki', tr('Pomniki')],
  ['ochrona', tr('Na złą pogodę')],
  ['tablice', tr('Napisy')]
]

/** Bez wielkich liter i ogonków, żeby „lawka” znalazła ławkę */
export const prosto = (s: string): string => s.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replaceAll(/\p{M}/gu, '')

const slowaZ = new Map<string, {nazwa: string; reszta: string}>()
/** 0 = nie pasuje; im więcej, tym wyżej na liście */
export function pasuje(o: OzdobaType, szukane: string): number {
  let s = slowaZ.get(o.id)
  if (!s) {
    const grupa = GRUPY.find(([id]) => id === o.group)?.[1] ?? ''
    slowaZ.set(o.id, (s = {nazwa: prosto(tr(o.name)), reszta: prosto(`${grupa} ${tr(o.joke)}`)}))
  }
  const slowa = prosto(szukane).split(/\s+/).filter(Boolean)
  if (slowa.every(w => s.nazwa.startsWith(w))) return 3
  if (slowa.every(w => s.nazwa.includes(w))) return 2
  return slowa.every(w => s.nazwa.includes(w) || s.reszta.includes(w)) ? 1 : 0
}

/** Kolory światła: od żarówki babci do klubu */
export const SWIATLA: readonly (readonly [string, string])[] = [
  ['#ffb257', tr('Świeca')],
  ['#ffd9a0', tr('Ciepły')],
  ['#fff4dc', tr('Mleczny')],
  ['#dfeaff', tr('Zimny')],
  ['#ff3b30', tr('Czerwony')],
  ['#ff7a2e', tr('Pomarańczowy')],
  ['#ffd23f', tr('Żółty')],
  ['#45ff72', tr('Zielony')],
  ['#2fe6ff', tr('Turkusowy')],
  ['#4f7dff', tr('Niebieski')],
  ['#a745ff', tr('Fioletowy')],
  ['#ff2f92', tr('Różowy')]
]
/** Kolory farby: przygaszone, bo tablica w neonowym różu bolałaby w południe */
export const FARBY: readonly (readonly [string, string])[] = [
  ['#f3efe6', tr('Biały')],
  ['#d8453a', tr('Czerwony')],
  ['#e5822c', tr('Pomarańczowy')],
  ['#f0bf2a', tr('Żółty')],
  ['#2f8a5c', tr('Zielony')],
  ['#3fb5a8', tr('Turkusowy')],
  ['#2f78b0', tr('Niebieski')],
  ['#1d3a6b', tr('Granatowy')],
  ['#7a4fd0', tr('Fioletowy')],
  ['#e0509a', tr('Różowy')],
  ['#8a5a34', tr('Brązowy')],
  ['#2c3440', tr('Czarny')]
]

/** Odcień 0-360 na #rrggbb */
export function zOdcienia(h: number, swiatlo: boolean): string {
  const [s, l] = swiatlo ? [1, 0.6] : [0.62, 0.52]
  const a = s * Math.min(l, 1 - l)
  const f = (n: number): string => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}
export function odcien(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number]
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  if (d < 0.02) return 0
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return Math.round((h * 60 + 360) % 360)
}
