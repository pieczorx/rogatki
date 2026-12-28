import {cleanHuman, type HumanLook} from './ludzie.ts'

export type AnimalId = 'szop' | 'kret' | 'bobr' | 'chomik' | 'lis' | 'dzik' | 'bocian' | 'zubr' | 'borsuk' | 'jez' | 'zaba' | 'rys'

export const ANIMALS: Record<AnimalId, {id: AnimalId; name: string}> = {
  szop: {id: 'szop', name: 'Szop'},
  kret: {id: 'kret', name: 'Kret'},
  bobr: {id: 'bobr', name: 'Bóbr'},
  chomik: {id: 'chomik', name: 'Chomik'},
  lis: {id: 'lis', name: 'Lis'},
  dzik: {id: 'dzik', name: 'Dzik'},
  bocian: {id: 'bocian', name: 'Bocian'},
  zubr: {id: 'zubr', name: 'Żubr'},
  borsuk: {id: 'borsuk', name: 'Borsuk'},
  jez: {id: 'jez', name: 'Jeż'},
  zaba: {id: 'zaba', name: 'Żaba'},
  rys: {id: 'rys', name: 'Ryś'}
}

export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[]
export const FUR_COUNT = 6

export const HATS = {
  brak: 'Bez czapki',
  konduktor: 'Czapka konduktora',
  beret: 'Beret z antenką',
  kask: 'Żółty kask',
  uszanka: 'Uszanka',
  czako: 'Czako górnika',
  goralski: 'Kapelusz góralski',
  wianek: 'Wianek z chabrów',
  cylinder: 'Cylinder',
  korona: 'Korona z puszki',
  garnek: 'Garnek babci',
  pacholek: 'Pachołek drogowy',
  kucharz: 'Czapa kucharza',
  kaszkiet: 'Kaszkiet',
  smiglo: 'Czapka ze śmigłem',
  bejsbolowka: 'Bejsbolówka tyłem',
  mikolaj: 'Czapka Mikołaja',
  pierog: 'Wielki pieróg',
  semafor: 'Semafor na głowie',
  slomkowy: 'Kapelusz słomkowy',
  gniazdo: 'Gniazdo z lokatorem',
  rondo: 'Rondo z wysepką',
  kogut: 'Kogut z radiowozu',
  sloik: 'Słoik ogórków'
} as const

export const GLASSES = {
  brak: 'Bez okularów',
  lotnik: 'Gogle maszynisty',
  sloneczne: 'Ciemne okulary',
  serca: 'Różowe serca',
  monokl: 'Monokl',
  babcia: 'Okulary babci',
  opaska: 'Opaska pirata',
  kino: 'Okulary 3D',
  gwiazdy: 'Gwiazdy disco',
  nurek: 'Maska z fajką',
  drzemka: 'Opaska do spania'
} as const

export const OUTFITS = {
  brak: 'Bez ubrania',
  maszynista: 'Ogrodniczki maszynisty',
  kamizelka: 'Kamizelka odblaskowa',
  szalik: 'Biało-czerwony szalik',
  dres: 'Dres w paski',
  garnitur: 'Garnitur z krawatem',
  goralski: 'Serdak góralski',
  muszka: 'Muszka w grochy',
  sweter: 'Sweter w renifery',
  peleryna: 'Peleryna bohatera',
  ponczo: 'Ponczo z koca',
  lancuch: 'Złoty łańcuch',
  mundur: 'Mundur zawiadowcy',
  plecak: 'Plecak turysty',
  pizama: 'Piżama w paski',
  kapok: 'Kapok ratunkowy',
  pszczola: 'Strój pszczoły'
} as const

export type HatId = keyof typeof HATS
export type GlassesId = keyof typeof GLASSES
export type OutfitId = keyof typeof OUTFITS

/** Zwierzę: mieszkaniec, maszynista, policjant */
export interface AnimalLook {
  animal: AnimalId
  fur: number
  hat: HatId
  glasses: GlassesId
  outfit: OutfitId
}

export type Look = AnimalLook | HumanLook
export const isHuman = (look: Look): look is HumanLook => 'body' in look

/** Sama głowa: na portrecie nie widać ubrania, więc zmiana kurtki nie robi nowego obrazka */
export const headOnly = (look: Look): Look => {
  if (!isHuman(look)) return {...look, outfit: 'brak'}
  const {glowa, oczy} = look.wear
  return {...look, wear: {...(glowa !== undefined && {glowa}), ...(oczy !== undefined && {oczy})}}
}

export const DEFAULT_LOOK: AnimalLook = {animal: 'szop', fur: 0, hat: 'konduktor', glasses: 'brak', outfit: 'szalik'}

/** Przyjmuje cokolwiek z sieci i zwraca poprawny wygląd */
export function cleanLook(value: unknown): Look {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof AnimalLook, unknown>>
  if ('body' in raw) return cleanHuman(raw)
  const pick = <T extends string>(key: keyof AnimalLook, options: Record<T, unknown>, fallback: T): T =>
    typeof raw[key] === 'string' && Object.hasOwn(options, raw[key]) ? (raw[key] as T) : fallback
  const fur = Number(raw.fur)
  return {
    animal: pick('animal', ANIMALS, DEFAULT_LOOK.animal),
    fur: Number.isInteger(fur) && fur >= 0 && fur < FUR_COUNT ? fur : 0,
    hat: pick('hat', HATS, 'brak'),
    glasses: pick('glasses', GLASSES, 'brak'),
    outfit: pick('outfit', OUTFITS, 'brak')
  }
}

/** Gesty postaci. Widzą je wszyscy w okolicy. */
export const GESTURES = {
  macha: 'Machaj',
  tanczy: 'Tańcz',
  smieje: 'Śmiej się',
  placze: 'Płacz',
  siada: 'Usiądź',
  spi: 'Drzemka',
  salutuje: 'Salutuj',
  kibicuje: 'Kibicuj'
} as const
export type GestureId = keyof typeof GESTURES

export interface GearType {
  name: string
  /** Ile razy szybciej niż biegiem: na asfalcie i poza drogą */
  speed: number
  field: number
  /** Od którego poziomu wolno kupić */
  level?: number
  /** Jeździ tylko po śniegu i lodzie */
  snow?: true
}
const gears = <const T extends string>(all: Record<T, GearType>): Readonly<Record<T, GearType>> => all

/** Osobiste pojazdy: szybsze chodzenie po tym samym terenie */
export const GEARS = gears({
  rolki: {name: 'Rolki', speed: 1.2, field: 0.75},
  deskorolka: {name: 'Deskorolka', speed: 1.25, field: 0.75},
  hulajnoga: {name: 'Hulajnoga elektryczna', speed: 1.25, field: 1.1},
  kon: {name: 'Koń na kółkach', speed: 1.15, field: 1.15},
  monocykl: {name: 'Monocykl', speed: 1.3, field: 0.95},
  rower: {name: 'Składak', speed: 1.4, field: 1.2},
  miejski: {name: 'Rower miejski', speed: 1.45, field: 1.2},
  sanki: {name: 'Sanki z silnikiem', speed: 1.5, field: 1.5, snow: true},
  traktorek: {name: 'Traktorek ogrodowy', speed: 1.15, field: 1.15},
  tandem: {name: 'Tandem', speed: 1.48, field: 1.15, level: 2},
  riksza: {name: 'Riksza', speed: 1.25, field: 1.1, level: 2},
  'hulajnoga-pro': {name: 'Hulajnoga Ultra Pro Maks', speed: 1.55, field: 1.2, level: 3},
  segway: {name: 'Segłej przewodnika', speed: 1.4, field: 1.35, level: 3},
  kolarka: {name: 'Kolarka z karbonu', speed: 1.65, field: 0.85, level: 4},
  komarek: {name: 'Motorower „Komarek”', speed: 1.6, field: 1.2, level: 4},
  wespa: {name: 'Skuter „Wespa”', speed: 1.7, field: 1.2, level: 5},
  quad: {name: 'Quad', speed: 1.55, field: 1.55, level: 7},
  'skuter-sniezny': {name: 'Skuter śnieżny', speed: 1.9, field: 1.9, level: 7, snow: true},
  motocykl: {name: 'Motocykl „Harlej”', speed: 1.85, field: 1.25, level: 9}
})
export type GearId = keyof typeof GEARS

/** Pełną prędkość pojazd ma na asfalcie, a im gorsza droga, tym bliżej mu do jazdy polem; `grip` jak w drogi.ts. Na każdej drodze wygrywa z butami. */
export const gearPace = (id: GearId, {road, grip}: {road: boolean; grip: number}): number => {
  const {speed, field} = GEARS[id]
  return road ? Math.max(1.05, field + (speed - field) * Math.max(0, Math.min(1, (grip - 0.2) / 0.6))) : field
}

/** Co postać trzyma w łapie, gdy coś robi */
export type Activity = 'lowi' | 'zdjecie' | 'zbiera' | 'rzuca'

/** Najdłuższa wiadomość na czacie */
export const CHAT_LENGTH = 140
export const NAME_LENGTH = 18

/** Imię bez znaków sterujących i podwójnych odstępów, najwyżej `limit` znaków */
export const cleanName = (value: unknown, fallback: string, limit = NAME_LENGTH): string => {
  const text =
    typeof value === 'string'
      ? value
          .normalize('NFC')
          .replace(/[\p{C}\s]+/gu, ' ')
          .trim()
      : ''
  return [...text].slice(0, limit).join('').trim() || fallback
}
