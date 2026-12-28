import {type Garment, garment} from './catalog/ubrania.ts'

/** Człowiek, którym się gra. Zwierzęta zostają mieszkańcami, maszynistami i policją. */

export const BODIES = {
  zwykla: 'Zwykła',
  drobna: 'Drobna',
  wysoka: 'Strzelista',
  krepa: 'Krępa',
  okragla: 'Okrągła'
} as const
export type BodyId = keyof typeof BODIES

/** Kolor z nazwą; numer na liście zapisuje się w wyglądzie, więc nowe dopisuje się na końcu */
export interface Paint {
  name: string
  color: string
}

export const SKINS: readonly Paint[] = [
  {name: 'Porcelanowa', color: '#fbe0d0'},
  {name: 'Mleczna', color: '#f6d0b6'},
  {name: 'Brzoskwiniowa', color: '#efbf9c'},
  {name: 'Pszeniczna', color: '#e5ad84'},
  {name: 'Miodowa', color: '#d8986a'},
  {name: 'Oliwkowa', color: '#c18a55'},
  {name: 'Karmelowa', color: '#b0703f'},
  {name: 'Orzechowa', color: '#975a34'},
  {name: 'Kasztanowa', color: '#7d4a2d'},
  {name: 'Kakaowa', color: '#663b26'},
  {name: 'Kawowa', color: '#4f2e20'},
  {name: 'Hebanowa', color: '#3b231b'},
  {name: 'Po plaży', color: '#ee8a74'},
  {name: 'Samoopalacz', color: '#e58a35'},
  {name: 'Ogrza', color: '#84b356'},
  {name: 'Zmarznięta', color: '#7cadd9'},
  {name: 'Kamienna', color: '#9ba1a8'},
  {name: 'Kosmiczna', color: '#b398dd'}
]

export const HAIR_COLORS: readonly Paint[] = [
  {name: 'Smoła', color: '#26212b'},
  {name: 'Gorzka czekolada', color: '#43291f'},
  {name: 'Kasztanowy brąz', color: '#6b3b22'},
  {name: 'Orzech', color: '#8a5a34'},
  {name: 'Mysi', color: '#8f7a63'},
  {name: 'Ciemny blond', color: '#b98d50'},
  {name: 'Pszenica', color: '#e0b45e'},
  {name: 'Platyna', color: '#f1e3bd'},
  {name: 'Rudy', color: '#cf5a22'},
  {name: 'Miedź', color: '#9c3a1f'},
  {name: 'Siwizna', color: '#a3a5ac'},
  {name: 'Gołąbek', color: '#ebe9e4'},
  {name: 'Guma balonowa', color: '#ec6fa6'},
  {name: 'Trakcja', color: '#3d86e0'},
  {name: 'Semafor', color: '#33a867'},
  {name: 'Śliwka', color: '#7b4bc0'}
]

/** Miny, z którymi ktoś się urodził: oczy, brwi, nos, usta i znaki szczególne razem */
export const FACES = [
  'Pogodna',
  'Zaspana',
  'Groźna',
  'Zdziwiona',
  'Piegowata',
  'Z blizną',
  'Pomarszczona',
  'Królewska',
  'Zalotna',
  'Szczerbata',
  'Krzaczasta',
  'Po weselu',
  'Podejrzliwa',
  'Uśmiechnięta'
] as const

export const HAIRS = {
  jaskinia: 'Prosto z jaskini',
  lysina: 'Łysina',
  zero: 'Na zero',
  jez: 'Na jeża',
  krotkie: 'Krótkie',
  przedzialek: 'Przedziałek',
  zaczeska: 'Zaczeska z nadzieją',
  wianuszek: 'Wianuszek',
  garnek: 'Od garnka',
  grzywka: 'Grzywka na oczy',
  czupryna: 'Czupryna po burzy',
  kolce: 'Kolce na żel',
  irokez: 'Irokez',
  undercut: 'Bok na zero',
  pompadur: 'Pompadur',
  mullet: 'Czeski piłkarz',
  loki: 'Loki',
  afro: 'Afro',
  trwala: 'Trwała od pani Halinki',
  walki: 'Wałki przed weselem',
  bob: 'Równo do brody',
  dlugie: 'Długie proste',
  fale: 'Długie fale',
  kucyk: 'Kucyk',
  kitki: 'Dwie kitki',
  warkocz: 'Warkocz',
  warkocze: 'Dwa warkocze',
  kok: 'Kok jak pączek',
  koczek: 'Koczek samuraja',
  warkoczyki: 'Warkoczyki przy skórze',
  dredy: 'Dredy'
} as const
export type HairId = keyof typeof HAIRS

export const BEARDS = {
  brak: 'Bez zarostu',
  zarost: 'Trzydniowy zarost',
  wasik: 'Wąsik pod nosem',
  wasy: 'Wąsy',
  sumiaste: 'Wąsy sumiaste',
  podkrecone: 'Wąsy podkręcone',
  latka: 'Łatka pod wargą',
  kozia: 'Kozia bródka',
  hiszpanka: 'Hiszpanka',
  bokobrody: 'Bokobrody',
  krotka: 'Krótka broda',
  pelna: 'Pełna broda',
  lancuch: 'Broda bez wąsów',
  drwal: 'Broda drwala',
  wiking: 'Broda w warkocz',
  prorok: 'Broda proroka'
} as const
export type BeardId = keyof typeof BEARDS

/** Miejsca na ubranie. `calosc` zajmuje naraz tors i nogi: sukienka, kombinezon, skóra jaskiniowca. */
export const SLOTS = ['glowa', 'oczy', 'szyja', 'tors', 'wierzch', 'nogi', 'calosc', 'stopy', 'rece', 'plecy'] as const
export type Slot = (typeof SLOTS)[number]

/** Co się ma na sobie: miejsce -> id z catalog/ubrania.ts */
export type Wear = Partial<Record<Slot, string>>

export interface HumanLook {
  /** Po tym polu poznaje się człowieka */
  body: BodyId
  /** Numery z `SKINS`, `FACES` i `HAIR_COLORS` */
  skin: number
  face: number
  hair: HairId
  hairColor: number
  beard: BeardId
  wear: Wear
}
/** Samo ciało: to, co ustawia się na starcie i u fryzjera */
export type BodyLook = Omit<HumanLook, 'wear'>

/** Tak zaczyna każdy: skóra przez ramię i ani grosza więcej */
export const CAVE_WEAR: Wear = {calosc: 'u:skora-mamuta'}

export const DEFAULT_HUMAN: HumanLook = {
  body: 'zwykla',
  skin: 2,
  face: 0,
  hair: 'jaskinia',
  hairColor: 2,
  beard: 'brak',
  wear: CAVE_WEAR
}

// --- Fryzjer ---

export const bodyOf = ({body, skin, face, hair, hairColor, beard}: BodyLook): BodyLook => ({body, skin, face, hair, hairColor, beard})
export const bodyChanged = (a: BodyLook, b: BodyLook): boolean => JSON.stringify(bodyOf(a)) !== JSON.stringify(bodyOf(b))

/** Do tego poziomu każdy jeszcze szuka swojej twarzy, więc lustro nic nie kosztuje */
export const BODY_FREE_LEVEL = 2
export const bodyPrice = (level: number): number => (level <= BODY_FREE_LEVEL ? 0 : 60)

// --- Zakładanie ---

/** Zakłada rzecz na jej miejsce. Całość zdejmuje górę i dół, a góra i dół zdejmują całość. */
export function putOn(wear: Wear, g: Garment): Wear {
  const now: Wear = {...wear, [g.slot]: g.id}
  if (g.slot === 'calosc') {
    delete now.tors
    delete now.nogi
  } else if (g.slot === 'tors' || g.slot === 'nogi') delete now.calosc
  return now
}

export function takeOff(wear: Wear, slot: Slot): Wear {
  const now = {...wear}
  delete now[slot]
  return now
}

// --- Sieć ---

const raw = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}

export function cleanWear(value: unknown): Wear {
  const from = raw(value)
  let wear: Wear = {}
  for (const slot of SLOTS) {
    const id = from[slot]
    const g = typeof id === 'string' ? garment(id) : undefined
    if (g?.slot === slot) wear = putOn(wear, g)
  }
  return wear
}

/** Przyjmuje cokolwiek i zwraca poprawnego człowieka; czego nie rozumie, to bierze z `fallback` */
export function cleanHuman(value: unknown, fallback: HumanLook = DEFAULT_HUMAN): HumanLook {
  const from = raw(value)
  const pick = <T extends string>(v: unknown, options: Record<T, unknown>, otherwise: T): T =>
    typeof v === 'string' && Object.hasOwn(options, v) ? (v as T) : otherwise
  const number = (v: unknown, count: number, otherwise: number): number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < count ? v : otherwise
  return {
    body: pick(from.body, BODIES, fallback.body),
    skin: number(from.skin, SKINS.length, fallback.skin),
    face: number(from.face, FACES.length, fallback.face),
    hair: pick(from.hair, HAIRS, fallback.hair),
    hairColor: number(from.hairColor, HAIR_COLORS.length, fallback.hairColor),
    beard: pick(from.beard, BEARDS, fallback.beard),
    wear: from.wear === undefined ? fallback.wear : cleanWear(from.wear)
  }
}
