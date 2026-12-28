import {COUNTRIES, countryName} from '../../shared/kraje.ts'

export interface Kraj {
  kod: string
  nazwa: string
  /** Małe litery bez ogonków: nazwa w języku gracza, po angielsku i to, co ludzie wpisują zamiast niej */
  slowa: string[]
}

/** Tego nie ma w żadnej z oficjalnych nazw */
const POTOCZNIE: Record<string, string> = {us: 'usa america ameryka', gb: 'england anglia scotland szkocja wales walia', nl: 'holland'}

const prosto = (tekst: string): string =>
  tekst
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('ł', 'l')
    .replaceAll(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** Wszystkie kraje po kolei, tak jak stoją w alfabecie gracza */
export function spisKrajow(jezyk: string): Kraj[] {
  return COUNTRIES.map(kod => {
    const nazwa = countryName(kod, jezyk)
    const obce = [countryName(kod, 'en'), countryName(kod, 'en', 'short'), POTOCZNIE[kod] ?? '', kod]
    return {kod, nazwa, slowa: [nazwa, ...obce].map(prosto).filter(Boolean)}
  }).toSorted((a, b) => a.nazwa.localeCompare(b.nazwa, jezyk))
}

/** Najpierw nazwy zaczynające się od wpisanego tekstu, potem te, w których zaczyna się od niego któreś słowo */
export function szukajKraju(spis: readonly Kraj[], tekst: string): Kraj[] {
  const q = prosto(tekst)
  if (!q) return [...spis]
  const trafnosc = ({slowa}: Kraj): number =>
    slowa.some(s => s.startsWith(q)) ? 0 : slowa.some(s => s.includes(` ${q}`)) ? 1 : slowa.some(s => s.includes(q)) ? 2 : 3
  return (
    spis
      .map(k => ({k, t: trafnosc(k)}))
      .filter(({t}) => t < 3)
      // Krótsza nazwa jest już w większej części wpisana: „pol” to prędzej Polska niż Polinezja Francuska
      .toSorted((a, b) => a.t - b.t || a.k.nazwa.length - b.k.nazwa.length)
      .map(({k}) => k)
  )
}
