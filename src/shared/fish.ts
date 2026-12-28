import {hourAt, type Season, yearAt} from './climate.ts'
import {chance, hash} from './random.ts'
import {Terrain} from './worldgen.ts'

/**
 * Wędkarstwo. Rybę i chwilę brania losuje serwer, a siłowanie to ta sama symulacja po obu stronach:
 * klient odsyła tylko chwile stuknięć, a serwer rozgrywa z nich hol jeszcze raz.
 */

export type WaterKind = 'rzeka' | 'jezioro' | 'morze'
type DayPart = 'dzien' | 'noc' | 'zmierzch'

interface FishSpec {
  name: string
  /** Rozmiar w centymetrach: najmniejszy i największy */
  size: readonly [number, number]
  price: number
  /** Jak mocno się szarpie, 0-1 */
  fight: number
  /** Jak często się trafia */
  weight: number
  water: readonly WaterKind[]
  seasons?: readonly Season[]
  day?: readonly DayPart[]
  junk?: true
  joke: string
}

const FRESH = ['rzeka', 'jezioro'] as const
const ANY = ['rzeka', 'jezioro', 'morze'] as const

export const FISH = {
  plotka: {name: 'Płotka', size: [8, 32], price: 14, fight: 0.15, weight: 10, water: FRESH, joke: 'Podobno mówi się o niej na peronie.'},
  okon: {name: 'Okoń', size: [10, 45], price: 20, fight: 0.35, weight: 8, water: FRESH, joke: 'Stanął okoniem.'},
  leszcz: {name: 'Leszcz', size: [18, 68], price: 26, fight: 0.3, weight: 7, water: FRESH, joke: 'Nie obraził się.'},
  karp: {
    name: 'Karp',
    size: [30, 95],
    price: 48,
    fight: 0.6,
    weight: 4,
    water: ['jezioro'],
    seasons: ['lato', 'jesien', 'zima'],
    joke: 'Zna drogę do wanny.'
  },
  lin: {
    name: 'Lin',
    size: [15, 58],
    price: 34,
    fight: 0.4,
    weight: 4,
    water: ['jezioro'],
    seasons: ['wiosna', 'lato'],
    day: ['zmierzch', 'dzien'],
    joke: 'Śliski, ale uczciwy.'
  },
  szczupak: {
    name: 'Szczupak',
    size: [35, 128],
    price: 62,
    fight: 0.75,
    weight: 4,
    water: FRESH,
    seasons: ['jesien', 'zima', 'wiosna'],
    joke: 'Pogryzł spławik i poprosił o więcej.'
  },
  sandacz: {
    name: 'Sandacz',
    size: [30, 98],
    price: 58,
    fight: 0.6,
    weight: 3,
    water: FRESH,
    day: ['zmierzch', 'noc'],
    joke: 'Pracuje na nocną zmianę.'
  },
  pstrag: {
    name: 'Pstrąg',
    size: [18, 64],
    price: 44,
    fight: 0.65,
    weight: 5,
    water: ['rzeka'],
    seasons: ['wiosna', 'lato'],
    joke: 'Płynął pod prąd, jak cała kolej.'
  },
  sum: {
    name: 'Sum',
    size: [60, 246],
    price: 120,
    fight: 0.95,
    weight: 1.6,
    water: FRESH,
    seasons: ['lato', 'jesien'],
    day: ['noc', 'zmierzch'],
    joke: 'Większy od wędkarza. Wąsy też.'
  },
  wegorz: {
    name: 'Węgorz',
    size: [40, 132],
    price: 74,
    fight: 0.7,
    weight: 2.4,
    water: ANY,
    seasons: ['lato', 'jesien'],
    day: ['noc'],
    joke: 'Prawie jak wąż ogrodowy, tylko droższy.'
  },
  mietus: {
    name: 'Miętus',
    size: [20, 78],
    price: 56,
    fight: 0.45,
    weight: 7,
    water: FRESH,
    seasons: ['zima'],
    joke: 'Jedyny, który lubi zimę.'
  },
  sledz: {name: 'Śledź', size: [15, 38], price: 18, fight: 0.2, weight: 10, water: ['morze'], joke: 'Od razu pyta o cebulkę.'},
  fladra: {name: 'Flądra', size: [18, 52], price: 32, fight: 0.3, weight: 7, water: ['morze'], joke: 'Płaska jak żart kierownika.'},
  dorsz: {name: 'Dorsz', size: [30, 118], price: 52, fight: 0.55, weight: 5, water: ['morze'], joke: 'Smażony kosztowałby trzy razy tyle.'},
  zlota: {
    name: 'Złota rybka',
    size: [9, 14],
    price: 500,
    fight: 0.5,
    weight: 0.35,
    water: ANY,
    joke: 'Spełnia jedno życzenie. Zawsze chodzi o pieniądze.'
  },
  but: {name: 'But', size: [38, 46], price: 2, fight: 0.05, weight: 2.2, water: ANY, junk: true, joke: 'Lewy. Prawy złowił ktoś inny.'},
  bilet: {
    name: 'Bilet z 1987',
    size: [6, 6],
    price: 19,
    fight: 0,
    weight: 1.2,
    water: ANY,
    junk: true,
    joke: 'Niewykorzystany. Kontroler nadal czeka.'
  },
  opona: {name: 'Opona', size: [55, 72], price: 3, fight: 0.25, weight: 1.6, water: FRESH, junk: true, joke: 'Zimowa. Wyrzucona latem.'},
  ogorki: {
    name: 'Słoik ogórków',
    size: [14, 21],
    price: 11,
    fight: 0.05,
    weight: 1.4,
    water: ANY,
    junk: true,
    joke: 'Jeszcze dobre. Sprawdzone.'
  },
  skladak: {
    name: 'Składak z rzeki',
    size: [140, 165],
    price: 0,
    fight: 0.6,
    weight: 0.8,
    water: FRESH,
    junk: true,
    joke: 'Wylać wodę, naoliwić i jedzie.'
  }
} as const satisfies Record<string, FishSpec>

export type FishId = keyof typeof FISH
export const FISH_IDS = Object.keys(FISH) as FishId[]
export const fishOf = (id: FishId): FishSpec => FISH[id]

export const waterOf = (kind: Terrain): WaterKind | null =>
  kind === Terrain.RIVER ? 'rzeka' : kind === Terrain.LAKE ? 'jezioro' : kind === Terrain.SEA || kind === Terrain.OCEAN ? 'morze' : null

/** Woda na tyle blisko, żeby dorzucić; najbliższe pole albo null. Na deskach pomostu spławik by leżał, więc `covered` je omija. */
export function waterNear(
  kind: (x: number, y: number) => Terrain,
  x: number,
  y: number,
  covered: (x: number, y: number) => boolean = () => false
): {x: number; y: number; water: WaterKind} | null {
  let best: {x: number; y: number; water: WaterKind} | null = null
  let near = 2.4
  for (let tx = Math.floor(x) - 2; tx <= Math.floor(x) + 2; tx++) {
    for (let ty = Math.floor(y) - 2; ty <= Math.floor(y) + 2; ty++) {
      const water = waterOf(kind(tx, ty))
      // Pod własnymi nogami przerębla się nie kuje
      const far = Math.hypot(tx + 0.5 - x, ty + 0.5 - y)
      if (!water || far >= near || far < 0.75 || covered(tx, ty)) continue
      near = far
      best = {x: tx, y: ty, water}
    }
  }
  return best
}

export const dayPart = (time: number): DayPart => {
  const hour = hourAt(time)
  if (hour >= 21.5 || hour < 4.5) return 'noc'
  return hour < 7.5 || hour > 18.5 ? 'zmierzch' : 'dzien'
}

/** Czy ryba bierze tu i teraz; album pokazuje dzięki temu, kiedy wrócić */
export function bitesNow(id: FishId, water: WaterKind, time: number): boolean {
  const f = fishOf(id)
  return f.water.includes(water) && (!f.seasons || f.seasons.includes(yearAt(time).season)) && (!f.day || f.day.includes(dayPart(time)))
}

/** `roll` i `luck` to losy 0-1 z serwera */
export function pickFish(water: WaterKind, time: number, roll: number, luck: number): {fish: FishId; size: number} {
  const able = FISH_IDS.filter(id => bitesNow(id, water, time))
  let left = roll * able.reduce((sum, id) => sum + FISH[id].weight, 0)
  const fish = able.find(id => (left -= FISH[id].weight) < 0) ?? 'plotka'
  const [small, big] = fishOf(fish).size
  // Okazy są rzadkie: dopiero szczęście bliskie jedynki daje rekord
  return {fish, size: Math.round(small + (big - small) * luck ** 2.6)}
}

export const fishPrice = (id: FishId, size: number): number => {
  const {price, size: range} = fishOf(id)
  const [small, big] = range
  return Math.round(price * (0.6 + (1.6 * (size - small)) / Math.max(1, big - small)))
}

// --- Siłowanie ---

/** Krok symulacji. Same dodawania i mnożenia, bo sinus potrafi różnić się między przeglądarką a serwerem. */
export const PULL_STEP = 50
/** Po tylu ms ryba ma dość i odpływa */
export const PULL_LIMIT = 24_000
export const MAX_TAPS = 160
/** Zielone pole na żyłce: w nim ryba płynie do brzegu */
export const CALM: readonly [number, number] = [0.32, 0.78]

export interface Pull {
  /** Napięcie żyłki 0-1 */
  tension: number
  /** Ile zostało do brzegu, 1-0 */
  far: number
  /** Od ilu ms żyłka jest luźna */
  slack: number
  time: number
  end: 'zlowiona' | 'zerwana' | 'uciekla' | null
}

export const startPull = (): Pull => ({tension: 0.5, far: 1, slack: 0, time: 0, end: null})

/** Szarpnięcie ryby w danej chwili, 0-1: co pół sekundy inne, z płynnym przejściem */
export function jerk(seed: number, time: number): number {
  const slot = Math.floor(time / 500)
  const t = (time - slot * 500) / 500
  const a = chance(seed, slot, 11)
  const b = chance(seed, slot + 1, 11)
  return a + (b - a) * t
}

/** Jeden krok holu. `taps` to liczba stuknięć w tym kroku. */
export function stepPull(p: Pull, seed: number, fight: number, taps: number): void {
  if (p.end) return
  const dt = PULL_STEP / 1000
  p.time += PULL_STEP
  const force = jerk(seed, p.time)
  p.tension += taps * 0.17 + ((force - 0.5) * (0.35 + fight * 1.15) - 0.42) * dt
  if (p.tension < 0) p.tension = 0
  if (p.tension > CALM[0] && p.tension < CALM[1]) p.far -= dt * (0.24 - fight * 0.11)
  else if (p.tension <= CALM[0]) p.far = Math.min(1, p.far + dt * 0.05 * (1 + fight))
  p.slack = p.tension < 0.06 ? p.slack + PULL_STEP : 0
  if (p.far <= 0) p.end = 'zlowiona'
  else if (p.tension >= 1) p.end = 'zerwana'
  else if (p.slack > 1400 || p.time >= PULL_LIMIT) p.end = 'uciekla'
}

/** Rozgrywa cały hol z zapisanych chwil stuknięć (ms od zacięcia, rosnąco) */
export function replayPull(seed: number, fight: number, taps: readonly number[]): Pull {
  const p = startPull()
  let next = 0
  while (!p.end) {
    let n = 0
    while (next < taps.length && taps[next]! < p.time + PULL_STEP) {
      n++
      next++
    }
    stepPull(p, seed, fight, n)
  }
  return p
}

export const pullSeed = (a: number, b: number): number => hash(a, b, 77)

/** Zacięcie liczy się od brania tyle ms, z zapasem na drogę przez sieć */
export const BITE_MS = 1100
export const BITE_GRACE = 350
