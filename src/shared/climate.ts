import {smooth} from './geo.ts'
import {chance, hash} from './random.ts'

/**
 * Doba, pory roku i pogoda. Wszystko wynika z zegara serwera, więc serwer i każdy klient liczą to samo
 * i nic z tego nie trzeba przesyłać.
 */

/** Doba trwa 16 minut, a noc mija dwa razy szybciej niż dzień */
export const DAY_MS = 16 * 60 * 1000
/** Rok ma osiem dób, czyli trochę ponad dwie godziny: w jeden wieczór widać co najmniej dwie pory */
export const SEASON_MS = 2 * DAY_MS
export const YEAR_MS = 4 * SEASON_MS

export const hourAt = (time: number): number => {
  const t = (time % DAY_MS) / DAY_MS
  // 5:00-21:00 zajmuje trzy czwarte doby
  return t < 0.75 ? 5 + (t / 0.75) * 16 : (21 + ((t - 0.75) / 0.25) * 8) % 24
}

/** 0 w dzień, 1 w nocy */
export const darkAt = (hour: number): number => Math.max(smooth(19, 21.5, hour), 1 - smooth(4.5, 6.8, hour))

export type Season = 'wiosna' | 'lato' | 'jesien' | 'zima'
export const SEASONS: readonly Season[] = ['wiosna', 'lato', 'jesien', 'zima']
export const SEASON_NAMES: Record<Season, string> = {wiosna: 'Wiosna', lato: 'Lato', jesien: 'Jesień', zima: 'Zima'}

export interface Year {
  season: Season
  /** Ile bieżącej pory już minęło, 0-1 */
  progress: number
  /** Kwitnienie drzew i świeża zieleń */
  bloom: number
  /** Żółte i czerwone liście */
  autumn: number
  /** Gołe gałęzie */
  bare: number
  /** Śnieg na wszystkim, co patrzy w niebo */
  snow: number
  /** Lód na jeziorach i rzekach */
  ice: number
}

/** Rok jako liczba 0-4: część całkowita to pora, ułamek to jej postęp */
export function yearFrom(phase: number): Year {
  const p = ((phase % 4) + 4) % 4
  const season = SEASONS[Math.floor(p)]!
  return {
    season,
    progress: p % 1,
    bloom: smooth(0.12, 0.4, p) * (1 - smooth(0.85, 1.15, p)),
    autumn: smooth(1.9, 2.3, p) * (1 - smooth(3.25, 3.4, p)),
    bare: p > 2 ? smooth(2.7, 3.15, p) : 1 - smooth(0.05, 0.3, p),
    snow: p > 2 ? smooth(3.04, 3.26, p) : 1 - smooth(0, 0.16, p),
    ice: p > 2 ? smooth(3.15, 3.35, p) : 1 - smooth(0, 0.1, p)
  }
}
export const yearAt = (time: number): Year => yearFrom((time % YEAR_MS) / SEASON_MS)

export type WeatherKind = 'slonce' | 'chmury' | 'deszcz' | 'burza' | 'mgla' | 'snieg' | 'zamiec'
export const WEATHER_NAMES: Record<WeatherKind, string> = {
  slonce: 'Słonecznie',
  chmury: 'Pochmurno',
  deszcz: 'Deszcz',
  burza: 'Burza',
  mgla: 'Mgła',
  snieg: 'Śnieg',
  zamiec: 'Zamieć'
}

export interface Weather {
  kind: WeatherKind
  /** Wszystko 0-1 */
  rain: number
  snowfall: number
  fog: number
  clouds: number
  wind: number
  storm: number
}

const WEATHER_MS = 4 * 60 * 1000
/** Przejście między pogodami trwa pół minuty, żeby deszcz nie włączał się jak kran */
const BLEND_MS = 30 * 1000

const CHANCES: Record<Season, readonly (readonly [WeatherKind, number])[]> = {
  wiosna: [
    ['slonce', 0.48],
    ['chmury', 0.2],
    ['deszcz', 0.2],
    ['mgla', 0.07],
    ['burza', 0.05]
  ],
  lato: [
    ['slonce', 0.66],
    ['chmury', 0.14],
    ['deszcz', 0.08],
    ['burza', 0.12]
  ],
  jesien: [
    ['slonce', 0.38],
    ['chmury', 0.2],
    ['deszcz', 0.22],
    ['mgla', 0.17],
    ['burza', 0.03]
  ],
  zima: [
    ['slonce', 0.42],
    ['chmury', 0.14],
    ['snieg', 0.32],
    ['zamiec', 0.07],
    ['mgla', 0.05]
  ]
}

const LOOKS: Record<WeatherKind, Omit<Weather, 'kind'>> = {
  slonce: {rain: 0, snowfall: 0, fog: 0, clouds: 0.15, wind: 0.25, storm: 0},
  chmury: {rain: 0, snowfall: 0, fog: 0.08, clouds: 0.75, wind: 0.45, storm: 0},
  deszcz: {rain: 0.7, snowfall: 0, fog: 0.25, clouds: 0.95, wind: 0.5, storm: 0},
  burza: {rain: 1, snowfall: 0, fog: 0.3, clouds: 1, wind: 0.95, storm: 1},
  mgla: {rain: 0, snowfall: 0, fog: 1, clouds: 0.6, wind: 0.08, storm: 0},
  snieg: {rain: 0, snowfall: 0.6, fog: 0.2, clouds: 0.85, wind: 0.3, storm: 0},
  zamiec: {rain: 0, snowfall: 1, fog: 0.55, clouds: 1, wind: 1, storm: 0}
}

function kindIn(slot: number): WeatherKind {
  const {season, progress} = yearAt(slot * WEATHER_MS)
  let roll = chance(hash(slot, 91, 17), 3)
  for (const [kind, share] of CHANCES[season]) {
    roll -= share
    if (roll >= 0) continue
    // Pierwszy śnieg czeka, aż zrobi się zimno
    return kind === 'zamiec' && progress < 0.25 ? 'snieg' : kind
  }
  return 'slonce'
}

export const weatherOf = (kind: WeatherKind): Weather => ({kind, ...LOOKS[kind]})

export function weatherAt(time: number): Weather {
  const slot = Math.floor(time / WEATHER_MS)
  const kind = kindIn(slot)
  const now = LOOKS[kind]
  const before = LOOKS[kindIn(slot - 1)]
  const t = smooth(0, BLEND_MS, time - slot * WEATHER_MS)
  const mix = (key: keyof Omit<Weather, 'kind'>): number => before[key] + (now[key] - before[key]) * t
  return {
    kind,
    rain: mix('rain'),
    snowfall: mix('snowfall'),
    fog: mix('fog'),
    clouds: mix('clouds'),
    wind: mix('wind'),
    storm: mix('storm')
  }
}
