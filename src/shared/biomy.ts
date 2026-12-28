import type {Weather, Year} from './climate.ts'
import type {TileView} from './rail.ts'

/** Świat, który wie, w jakiej krainie leży pole */
export interface BiomeView extends TileView {
  biome(x: number, y: number): BiomeId
}

/** Krainy świata. Kolejność jest numerem w bajtach kawałka, więc nowe dopisuje się na końcu. */
export const BIOMES = {
  laki: 'Łąki',
  puszcza: 'Puszcza',
  bor: 'Bór sosnowy',
  bagna: 'Bagna',
  wrzosowiska: 'Wrzosowiska',
  lawenda: 'Lawendowe pola',
  step: 'Step',
  sawanna: 'Sawanna',
  pustynia: 'Pustynia',
  kanion: 'Czerwone kaniony',
  tundra: 'Tundra',
  tajga: 'Tajga',
  lodowiec: 'Lodowiec',
  dzungla: 'Dżungla',
  bambus: 'Bambusowy las',
  sakura: 'Wzgórza wiśni',
  wulkan: 'Wulkaniczne pola',
  solnisko: 'Solnisko',
  tropiki: 'Tropikalne wybrzeże',
  jesienny: 'Wieczna jesień'
} as const
export type BiomeId = keyof typeof BIOMES
export const BIOME_IDS = Object.keys(BIOMES) as BiomeId[]
export const biomeIndex = (id: BiomeId): number => BIOME_IDS.indexOf(id)

// --- Rzeźba ---

/** Co kraina robi z terenem. Na granicy liczby się mieszają, więc góra nie urywa się jak nożem. */
export interface Relief {
  /** Mnożnik wzgórz i gór; 0 = płasko */
  hills: number
  /** O ile częściej trafiają się góry */
  high: number
  /** Płaskowyże z tarasami zamiast grani, 0-1 */
  mesa: number
  /** Stożki wulkaniczne, 0-1 */
  cone: number
  /** Więcej jezior (dodatnie) albo mniej */
  lake: number
  /** Drobne oczka wody, 0-1 */
  pond: number
  /** Mnożnik szerokości rzek; poniżej około 0.4 rzeki wysychają */
  river: number
  /** Od jakiej wartości szumu rośnie las i leży pole: im niżej, tym ich więcej */
  wood: number
  field: number
  /** Szerokość plaży w polach */
  beach: number
  /** Morze wdziera się w ląd i robi wyspy, 0-1 */
  sea: number
}

const MEADOW: Relief = {hills: 1, high: 0, mesa: 0, cone: 0, lake: 0, pond: 0, river: 1, wood: 0.16, field: 0.24, beach: 1.8, sea: 0}
const NEVER = 9

/** Zwykły rok, wieczne lato, wieczny mróz, zima dłuższa niż gdzie indziej, wieczna wiosna i wieczna jesień */
export type Climate = 'zwykly' | 'gorac' | 'mroz' | 'chlod' | 'wiosna' | 'jesien'
export type Sky = 'zwykle' | 'sucho' | 'zimno' | 'ulewy' | 'cieplo' | 'mgly'

export interface Biome {
  /** Napis przy pierwszej wizycie */
  motto: string
  /** Gdzie kraina leży w klimacie: ciepło i wilgoć, -1..1 */
  warm: number
  wet: number
  climate: Climate
  sky: Sky
  relief: Relief
}

const biome = (motto: string, warm: number, wet: number, climate: Climate, sky: Sky, relief: Partial<Relief> = {}): Biome => ({
  motto,
  warm,
  wet,
  climate,
  sky,
  relief: {...MEADOW, ...relief}
})

export const BIOME: Readonly<Record<BiomeId, Biome>> = {
  laki: biome('Krowy patrzą, jakby coś wiedziały.', 0, 0, 'zwykly', 'zwykle'),
  puszcza: biome('Drzewa starsze niż rozkład jazdy.', -0.1, 0.45, 'zwykly', 'zwykle', {wood: -0.3, field: NEVER, hills: 0.7}),
  bor: biome('Pachnie żywicą i cudzym obozem.', -0.3, 0, 'zwykly', 'zwykle', {wood: -0.16, field: NEVER, hills: 0.6, lake: 0.05}),
  bagna: biome('Kto stoi za długo, ten zostaje.', 0.1, 0.85, 'zwykly', 'mgly', {
    hills: 0,
    pond: 1,
    lake: 0.06,
    river: 1.25,
    wood: 0.02,
    field: NEVER,
    beach: 0
  }),
  wrzosowiska: biome('Fioletowo po horyzont. Owce udają głazy.', -0.35, 0.25, 'zwykly', 'mgly', {
    hills: 1.1,
    high: 0.08,
    wood: 0.5,
    field: NEVER
  }),
  lawenda: biome('Pszczoły na nadgodzinach.', 0.3, -0.1, 'zwykly', 'cieplo', {hills: 0.55, wood: 0.44, field: -0.22, river: 0.8}),
  step: biome('Nic, nic, nic, koń, nic.', 0.1, -0.45, 'zwykly', 'cieplo', {hills: 0, lake: -0.1, river: 0.8, wood: 0.6, field: 0.12}),
  sawanna: biome('Lew śpi dwadzieścia godzin na dobę. Nie budzić.', 0.65, -0.3, 'gorac', 'cieplo', {
    hills: 0.35,
    lake: -0.04,
    river: 0.75,
    wood: 0.3,
    field: NEVER
  }),
  pustynia: biome('Plaża bez morza. Parawan zbędny.', 0.95, -0.85, 'gorac', 'sucho', {
    hills: 0.3,
    lake: -0.3,
    river: 0.25,
    wood: 0.4,
    field: NEVER,
    beach: 0
  }),
  kanion: biome('Ziemia zapomniała się zasklepić.', 0.6, -0.65, 'gorac', 'sucho', {
    mesa: 1,
    lake: -0.16,
    river: 0.9,
    wood: 0.42,
    field: NEVER,
    beach: 0
  }),
  tundra: biome('Drzewa po kolana. Wiatr po szyję.', -0.75, -0.2, 'chlod', 'zimno', {
    hills: 0.8,
    pond: 0.45,
    wood: 0.48,
    field: NEVER,
    beach: 0.8
  }),
  tajga: biome('Las, a za lasem las.', -0.6, 0.35, 'chlod', 'zimno', {wood: -0.24, field: NEVER, hills: 0.9, lake: 0.03}),
  lodowiec: biome('Zimno. Bardziej niż w poczekalni.', -1, 0.1, 'mroz', 'zimno', {
    hills: 1.25,
    high: 0.14,
    lake: -0.02,
    river: 0.7,
    wood: 0.46,
    field: NEVER,
    beach: 0
  }),
  dzungla: biome('Coś patrzy. Pewnie papuga.', 0.85, 0.8, 'gorac', 'ulewy', {
    wood: -0.36,
    field: NEVER,
    hills: 0.7,
    river: 1.5,
    lake: 0.03,
    beach: 0.6
  }),
  bambus: biome('Rośnie szybciej niż opóźnienie.', 0.5, 0.6, 'gorac', 'mgly', {wood: -0.2, field: NEVER, hills: 1, high: 0.05}),
  sakura: biome('Płatki lecą cały rok. Nikt nie zamiata.', 0.1, 0.3, 'wiosna', 'zwykle', {hills: 1.1, high: 0.08, wood: 0.02, field: 0.4}),
  wulkan: biome('Podłoga to lawa. Tym razem naprawdę.', 0.35, -0.2, 'gorac', 'sucho', {
    hills: 0.3,
    cone: 1,
    lake: -0.2,
    river: 0.5,
    wood: 0.44,
    field: NEVER,
    beach: 0
  }),
  solnisko: biome('Dosolone. Nie próbować.', 0.35, -0.9, 'gorac', 'sucho', {
    hills: 0,
    lake: -0.12,
    pond: 0.28,
    river: 0.2,
    wood: 0.62,
    field: NEVER,
    beach: 0
  }),
  tropiki: biome('Urlop. Kokosy spadają bez uprzedzenia.', 0.85, 0.3, 'gorac', 'cieplo', {
    hills: 0.45,
    sea: 1,
    river: 0.7,
    wood: 0.1,
    field: NEVER,
    beach: 4.5
  }),
  jesienny: biome('Liście spadają. Od zawsze.', -0.1, 0.15, 'jesien', 'mgly', {wood: -0.04, field: 0.34, hills: 0.8})
}

// --- Pora roku i pogoda na miejscu ---

/** Rok widziany z krainy: na pustyni nie ma śniegu, na lodowcu nie ma niczego innego */
export function yearIn(id: BiomeId, y: Year): Year {
  switch (BIOME[id].climate) {
    case 'gorac':
      return {season: 'lato', progress: 0.5, bloom: 0, autumn: 0, bare: 0, snow: 0, ice: 0}
    case 'mroz':
      return {season: 'zima', progress: 0.5, bloom: 0, autumn: 0, bare: 0.9, snow: 1, ice: 1}
    case 'chlod':
      return {...y, bloom: y.bloom * 0.4, snow: Math.max(y.snow, 0.3)}
    case 'wiosna':
      return {season: 'wiosna', progress: 0.55, bloom: 1, autumn: 0, bare: 0, snow: 0, ice: 0}
    case 'jesien':
      return {season: 'jesien', progress: 0.5, bloom: 0, autumn: 1, bare: 0, snow: 0, ice: 0}
    default:
      return y
  }
}

/**
 * Ta sama chmura nad każdą krainą robi co innego: nad tajgą sypie śniegiem, nad dżunglą leje,
 * a na pustyni z deszczu zostaje sam wiatr z piaskiem, który widać jako gęstą mgłę.
 */
export function weatherIn(id: BiomeId, w: Weather): Weather {
  switch (BIOME[id].sky) {
    case 'sucho': {
      const sand = Math.max(w.fog * 0.8, w.snowfall, w.storm, w.rain * 0.7)
      return {...w, rain: 0, snowfall: 0, storm: 0, fog: sand * 0.85, clouds: w.clouds * 0.35, wind: Math.max(w.wind * 0.6, sand)}
    }
    case 'zimno':
      return {...w, rain: 0, snowfall: Math.max(w.snowfall, w.rain * 0.85), storm: w.storm * 0.2}
    case 'ulewy':
      return {
        ...w,
        rain: Math.min(1, Math.max(w.rain * 1.4, w.snowfall, (w.clouds - 0.5) * 1.6)),
        snowfall: 0,
        fog: Math.max(w.fog, 0.12)
      }
    case 'cieplo':
      return {...w, rain: Math.max(w.rain, w.snowfall * 0.4), snowfall: 0, fog: w.fog * 0.5}
    case 'mgly':
      return {...w, fog: Math.max(w.fog, 0.22 + w.clouds * 0.2)}
    default:
      return w
  }
}
