import type {BiomeId} from './biomy.ts'
import {autoType} from './catalog/auta.ts'
import {BUILDINGS, type BuildingType, buildingType, wartoscOf} from './catalog/buildings.ts'
import {ozdobaType} from './catalog/ozdoby.ts'
import {darkAt} from './climate.ts'
import {clamp, type Point} from './geo.ts'
import {msg, type Said} from './i18n/tlumacz.ts'
import {WIRE_COST} from './rail.ts'
import {SIGNAL_COST} from './semafory.ts'
import type {Aura} from './skutki.ts'

/**
 * Groźna pogoda: siedem żywiołów, które raz na kilkanaście godzin coś psują, i rzeczy, które im w tym przeszkadzają.
 * Kiedy i gdzie uderzą, wie tylko serwer (sim/zywioly.ts). Tu są zasady wspólne dla serwera, ekranu i poradnika.
 */

export const ZYWIOL_IDS = ['pozar', 'tornado', 'piorun', 'grad', 'powodz', 'lawina', 'meteoryt'] as const
export type ZywiolId = (typeof ZYWIOL_IDS)[number]
/** Co mogło zepsuć rzecz: żywioł albo pociąg, który trafił w Teslunię */
export type Przyczyna = ZywiolId | 'teslunia'

/** Następne zjawisko przychodzi po tylu prawdziwych godzinach od poprzedniego, losowo między jednym a drugim */
export const PRZERWA_H = [12, 20] as const
/** Megafon ostrzega tyle wcześniej, a ze stacją meteo w okolicy dłużej */
export const OSTRZEZENIE_MS = 2 * 60_000
export const OSTRZEZENIE_METEO_MS = 5 * 60_000
export const STACJA_METEO = {type: 'stacjameteo', r: 60} as const

/** Poniżej tego poziomu nikomu nic się nie dzieje */
export const OD_POZIOMU = 10
/** Tyle rzeczy jednego gracza najwyżej psuje jedno zjawisko i tyle najwyżej kosztuje ich naprawa */
export const NAJWYZEJ_RZECZY = 4
export const najwyzejZl = (level: number): number => 300 * level
/** Naprawa nigdy nie kosztuje więcej niż taka część ceny */
export const NAJWYZEJ_CZESC = 0.2
/** Uszkodzone auto jedzie tylko tak szybko */
export const KULEJE = 0.6
/** Po uszkodzonym torze pociągi jadą powoli, ale jadą: nikt tu nie utknie */
export const WOLNO_PO_TORZE = 0.3

/** Po takim czasie rzecz naprawia się sama i za darmo. Dom czeka najdłużej, bo to właściciel ma go naprawić. */
export const SAMO_MS = {budynek: 24 * 60 * 60_000, auto: 30 * 60_000, tor: 20 * 60_000, siec: 20 * 60_000, semafor: 20 * 60_000} as const
export type RodzajSzkody = keyof typeof SAMO_MS

interface Zywiol {
  nazwa: string
  /** Rysunek z Ikona.vue */
  ikona: string
  zapowiedz: string
  start: string
  koniec: string
  /** Co postawić na przyszłość */
  rada: string
  /** Co stało się z rzeczą, do panelu */
  slad: string
  /** Kiedy przychodzi, do poradnika */
  kiedy: string
  /** Ile trwa */
  ms: number
  /** Ile pól od środka sięga */
  r: number
  /** Jaką część ceny kosztuje naprawa domu */
  czesc: number
  /** Ile razy najwyżej uderza */
  ciosow: number
  /** Jak często wypada, gdy pogoda pozwala na kilka naraz */
  waga: number
}

export const ZYWIOLY = {
  pozar: {
    nazwa: 'Pożar',
    ikona: 'plomien',
    zapowiedz: 'Uwaga, {miejsce}: ktoś wyszedł z domu i nie wyłączył żelazka. Pożar za {czas}.',
    start: '{miejsce}: pali się! Strażacy już szukają drugiego kalosza.',
    koniec: '{miejsce}: po pożarze. Żelazko przeprasza.',
    rada: 'Straż pożarna, remiza albo hydrant w pobliżu ugasi ogień, zanim coś zniszczy.',
    slad: 'Po pożarze: ściany czarne, dach w dziurach, a żelazko w areszcie.',
    kiedy: 'Gdy jest sucho i nie leży śnieg.',
    ms: 150_000,
    r: 6,
    czesc: 0.2,
    ciosow: 1,
    waga: 3
  },
  tornado: {
    nazwa: 'Tornado',
    ikona: 'wiatr',
    zapowiedz: 'Uwaga, {miejsce}: tornado za {czas}. Proszę trzymać kapelusze, pranie i krowy.',
    start: '{miejsce}: tornado! Przystanek odleciał zgodnie z rozkładem.',
    koniec: '{miejsce}: tornado poszło dalej. Krowa wylądowała na czterech kopytach.',
    rada: 'Wielki wentylator odpycha tornado: w jego zasięgu nawet kapelusz zostaje na głowie.',
    slad: 'Po tornadzie: dach jest, ale u sąsiada.',
    kiedy: 'Gdy wieje i nie leży śnieg.',
    ms: 90_000,
    r: 30,
    czesc: 0.15,
    ciosow: 8,
    waga: 3
  },
  piorun: {
    nazwa: 'Pioruny',
    ikona: 'burza',
    zapowiedz: 'Uwaga, {miejsce}: za {czas} zaczną bić pioruny. Latawce proszę oddać do szatni.',
    start: '{miejsce}: pioruny! Bateria w telefonie i tak się od tego nie naładuje.',
    koniec: '{miejsce}: pioruny pojechały dalej. Zostawiły zapach grzanki.',
    rada: 'Piorunochron łapie każdy piorun w swoim zasięgu.',
    slad: 'Po piorunie: korki wybite, a toster gra poloneza.',
    kiedy: 'Tylko w burzę.',
    ms: 60_000,
    r: 14,
    czesc: 0.1,
    ciosow: 4,
    waga: 8
  },
  grad: {
    nazwa: 'Grad',
    ikona: 'snieg',
    zapowiedz: 'Uwaga, {miejsce}: za {czas} grad wielki jak pingpongi. Paletki każdy ma swoje.',
    start: '{miejsce}: sypie grad! Prosimy nie zbierać do napojów.',
    koniec: '{miejsce}: po gradzie. Auta mają teraz aerodynamikę piłki golfowej.',
    rada: 'Armatka przeciwgradowa rozgania grad, a pod parkingiem piętrowym auta go nawet nie usłyszą.',
    slad: 'Po gradzie: szyby w kropki, blacha jak ser.',
    kiedy: 'Gdy leje, a na dworze jest ciepło.',
    ms: 70_000,
    r: 12,
    czesc: 0.08,
    ciosow: 6,
    waga: 5
  },
  powodz: {
    nazwa: 'Powódź',
    ikona: 'kaluza',
    zapowiedz: 'Uwaga, {miejsce}: rzeka wychodzi na spacer za {czas}. Smyczy nie ma.',
    start: '{miejsce}: powódź! Kaczki zajmują miejsca parkingowe.',
    koniec: '{miejsce}: woda wróciła do rzeki. Kaczki się odwołują.',
    rada: 'Wał z worków zatrzymuje wodę: wystarczy jeden na kilka pól brzegu.',
    slad: 'Po powodzi: w piwnicy karp, w szafie drugi.',
    kiedy: 'Gdy leje albo wiosną, gdy topnieje śnieg.',
    ms: 120_000,
    r: 12,
    czesc: 0.12,
    ciosow: 6,
    waga: 4
  },
  lawina: {
    nazwa: 'Lawina',
    ikona: 'gora',
    zapowiedz: 'Uwaga, {miejsce}: śnieg na stoku ma dość stania. Lawina za {czas}.',
    start: '{miejsce}: lawina! Bałwan jedzie bez biletu.',
    koniec: '{miejsce}: śnieg już leży na dole i udaje, że tak miało być.',
    rada: 'Płotki przeciwlawinowe trzymają śnieg na stoku, choć wyglądają na dziurawe.',
    slad: 'Po lawinie: pod zaspą są tory. Podobno.',
    kiedy: 'Gdy leży śnieg, a tor biegnie pod górą.',
    ms: 40_000,
    r: 10,
    czesc: 0.12,
    ciosow: 4,
    waga: 4
  },
  meteoryt: {
    nazwa: 'Meteoryt',
    ikona: 'kometa',
    zapowiedz: 'Uwaga, {miejsce}: meteoryt za {czas}. Życzenia prosimy składać szybko.',
    start: '{miejsce}: leci! Kto pierwszy, ten ma kamień z kosmosu.',
    koniec: '{miejsce}: meteoryt wylądował. Kosmos prosi o potwierdzenie odbioru.',
    rada: 'Obserwatorium policzy, gdzie spadnie kamień, i skieruje go w puste pole.',
    slad: 'Po meteorycie: w dachu okno, którego nikt nie zamawiał.',
    kiedy: 'W pogodną noc.',
    ms: 45_000,
    r: 8,
    czesc: 0.15,
    ciosow: 1,
    waga: 2
  }
} as const satisfies Record<ZywiolId, Zywiol>
export const zywiolOf = (id: ZywiolId): Zywiol => ZYWIOLY[id]

// --- Kiedy ---

/** Czy przy takiej pogodzie, porze roku i w takiej krainie ten żywioł ma sens */
export function pasuje(co: ZywiolId, {year, weather, temp, hour, land}: Aura): boolean {
  const bialo = year.snow > 0.3
  switch (co) {
    case 'pozar':
      return !bialo && weather.rain < 0.2 && weather.snowfall < 0.1 && land !== 'bagna'
    case 'tornado':
      return !bialo && weather.snowfall < 0.1 && weather.wind >= 0.4
    case 'piorun':
      return weather.storm > 0.5
    case 'grad':
      return weather.rain > 0.5 && temp > 8
    case 'powodz':
      return year.ice < 0.3 && (weather.rain > 0.5 || roztopy(land, year.season, year.progress))
    case 'lawina':
      return year.snow > 0.6
    case 'meteoryt':
      return darkAt(hour) > 0.5 && weather.clouds < 0.6
  }
}
const roztopy = (land: BiomeId, season: string, progress: number): boolean => season === 'wiosna' && progress < 0.5 && !CIEPLE.has(land)
/** Tu nie ma czego topić */
const CIEPLE: ReadonlySet<BiomeId> = new Set([
  'sawanna',
  'pustynia',
  'kanion',
  'dzungla',
  'tropiki',
  'solnisko',
  'sakura',
  'bambus',
  'wulkan'
])

// --- Ochrona ---

/** Rzecz, która chroni przed żywiołem wszystko, co ma w zasięgu, także u sąsiadów */
export interface Ochrona {
  przed: ZywiolId
  /** Ile pól od rzeczy, a przy budynku od ściany */
  r: number
  co: 'ozdoba' | 'budynek'
}

const zasiegSkutku = (id: string): number => BUILDINGS.get(id)!.effect!.reach
export const OCHRONA: Readonly<Record<string, Ochrona>> = {
  wentylator: {przed: 'tornado', r: 14, co: 'ozdoba'},
  piorunochron: {przed: 'piorun', r: 12, co: 'ozdoba'},
  armatka: {przed: 'grad', r: 14, co: 'ozdoba'},
  wal: {przed: 'powodz', r: 5, co: 'ozdoba'},
  plotki: {przed: 'lawina', r: 6, co: 'ozdoba'},
  hydrant: {przed: 'pozar', r: 8, co: 'ozdoba'},
  // Straż i remiza sięgają tak daleko jak przy sprzątaniu wraków: jedna liczba w głowie wystarczy
  straz: {przed: 'pozar', r: zasiegSkutku('straz'), co: 'budynek'},
  remiza: {przed: 'pozar', r: zasiegSkutku('remiza'), co: 'budynek'},
  parking: {przed: 'grad', r: 10, co: 'budynek'},
  obserwatorium: {przed: 'meteoryt', r: 60, co: 'budynek'}
}
export const ochronaOd = (type: string): Ochrona | undefined => (Object.hasOwn(OCHRONA, type) ? OCHRONA[type] : undefined)
export const nazwaOchrony = (type: string): string => (OCHRONA[type]!.co === 'ozdoba' ? ozdobaType(type).name : buildingType(type).name)
/** Jedno zdanie na półkę i do panelu budynku; null, gdy ta rzecz na pogodę nie pomaga */
export function opisOchrony(type: string): Said | null {
  if (type === STACJA_METEO.type)
    return msg('Groźną pogodę do {r} pól stąd zapowiada {n} minut wcześniej, a nie {m}.', {
      r: STACJA_METEO.r,
      n: OSTRZEZENIE_METEO_MS / 60_000,
      m: OSTRZEZENIE_MS / 60_000
    })
  const o = ochronaOd(type)
  return o
    ? msg('{co}? Nie tutaj. Chroni wszystko do {r} {r|pola|pól|pól} stąd, sąsiadów gratis.', {co: msg(ZYWIOLY[o.przed].nazwa), r: o.r})
    : null
}
/** Ochrona, która trzyma w zasięgu to miejsce; ekran pyta o nią, żeby pokazać ją przy pracy */
export const ochronaNad = (z: ZywiolTeraz, x: number, y: number): Oslona | undefined =>
  z.oslony.find(o => Math.hypot(o.x - x, o.y - y) <= o.r)
/** Co chroni przed tym żywiołem, w kolejności z tabeli */
export const chroniPrzed = (co: ZywiolId): string[] => Object.keys(OCHRONA).filter(id => OCHRONA[id]!.przed === co)
/** Najdalej, skąd coś może chronić: tyle trzeba przejrzeć */
export const NAJDALEJ: Readonly<Record<ZywiolId, number>> = Object.fromEntries(
  ZYWIOL_IDS.map(co => [co, Math.max(...chroniPrzed(co).map(id => OCHRONA[id]!.r))])
) as Record<ZywiolId, number>

/** Ochrona, która właśnie pracuje: po niej ekran wie, skąd leje woda i co odpycha tornado */
export interface Oslona extends Point {
  id: number
  type: string
  r: number
}

// --- Trwające zjawisko ---

export interface ZywiolTeraz extends Point {
  id: number
  co: ZywiolId
  miejsce: string
  /** Kiedy megafon je zapowiedział */
  od: number
  start: number
  koniec: number
  /** Skąd idzie tornado, lawina i meteoryt: kierunek ruchu w radianach */
  kat: number
  ziarno: number
  oslony: Oslona[]
  /** Meteoryt: puste pole, w którym zrobi krater */
  pole?: Point
}

/** Meteoryt uderza w dach tyle po początku, odbija się i tyle później robi krater */
export const METEORYT_MS = {dach: 20_000, krater: 21_200} as const
/** Krater stoi kilka godzin, a kamień bierze ten, kto przyjdzie pierwszy */
export const KRATER_MS = 6 * 60 * 60_000
/** Wybrany krater zasypuje się szybciej */
export const KRATER_PUSTY_MS = 10 * 60_000
export const KRATER_ZASIEG = 2.5
export interface Krater extends Point {
  id: number
  do: number
  kamien: boolean
}

/** Uszkodzony kawałek linii */
export interface SzkodaPola extends Point {
  /** Klucz pola */
  id: number
  co: 'tor' | 'siec' | 'semafor'
  przez: ZywiolId
  do: number
}

/** To, co dopisuje się do uszkodzonego budynku albo auta */
export interface Szkoda {
  przez: Przyczyna
  at: number
  /** Kiedy naprawi się sama */
  do: number
  koszt: number
}

/** Pozycja na liście do naprawy, którą widzi tylko właściciel */
export interface MojaSzkoda extends Point {
  co: RodzajSzkody
  id: number
  przez: Przyczyna
  do: number
  koszt: number
  /** Rodzaj budynku albo auta */
  type?: string
}

/** Auto mieszkańca, w które trafił pociąg: płonie obok toru */
export interface Plonie extends Point, Ogien {
  id: number
  kat: number
  variant: number
}

/** Wszystko, co o żywiołach wiedzą naraz wszyscy */
export interface StanZywiolow {
  teraz: ZywiolTeraz | null
  pola: SzkodaPola[]
  kratery: Krater[]
  plonace: Plonie[]
}
export const SPOKOJ: StanZywiolow = {teraz: null, pola: [], kratery: [], plonace: []}

/** Chwila uderzenia pioruna, gradu albo lawiny: w co trafiło i co to przejęło */
export type CiosW = RodzajSzkody | 'pociag' | 'pole'

// --- Naprawa ---

const wGranicach = (cena: number, czesc: number): number => Math.max(5, Math.round(cena * Math.min(NAJWYZEJ_CZESC, czesc)))
export const naprawaBudynku = (type: BuildingType, przez: ZywiolId): number => wGranicach(wartoscOf(type), ZYWIOLY[przez].czesc)
/** Okopcone auto trzeba też wywietrzyć, więc po pożarze płaci się najwięcej */
export const naprawaAuta = (type: string, przez: Przyczyna): number =>
  wGranicach(autoType(type).price ?? 0, przez === 'teslunia' ? 0.15 : przez === 'tornado' ? 0.1 : 0.06)
/** Szyna i kawałek drutu to drobne; 5 zł to cena kawy dla ekipy */
const CENA_TORU = 50
export const naprawaPola = (co: SzkodaPola['co']): number =>
  wGranicach(co === 'tor' ? CENA_TORU : co === 'siec' ? WIRE_COST : SIGNAL_COST, 0.2)

// --- Tornado ---

/** Tyle pól tornado idzie do celu i tyle samo za nim */
export const DROGA_TORNADA = 30
/** Tak blisko środka leje wszystko zrywa */
export const LEJ = 3

/**
 * Gdzie jest teraz tornado. Idzie prosto, trochę się zatacza i dokładnie w połowie drogi trafia w cel, a wentylatory spychają
 * je na bok tak, że omija ich zasięg łukiem. Serwer i ekran liczą to samo z zegara.
 */
export function gdzieTornado(z: ZywiolTeraz, time: number): Point {
  const s = clamp((time - z.start) / (z.koniec - z.start), 0, 1) - 0.5
  const wzdluz = s * 2 * DROGA_TORNADA
  let bok = Math.sin(s * (9 + (z.ziarno % 4))) * 2.6
  const [c, d] = [Math.cos(z.kat), Math.sin(z.kat)]
  const wiatraki = z.oslony
    .filter(o => o.type === 'wentylator')
    .map(o => ({r: o.r, ow: (o.x - z.x) * c + (o.y - z.y) * d, ob: (o.y - z.y) * c - (o.x - z.x) * d}))
    // Kto stoi daleko od trasy, i tak go nie dosięgnie
    .filter(o => Math.abs(o.ob) < o.r + LEJ * 2)
  // Jedna strona dla wszystkich, bo inaczej dwa wentylatory odbijałyby je między sobą jak piłkę
  const strona = wiatraki.reduce((sum, o) => sum + o.ob, 0) > 0 ? -1 : 1
  for (const {r, ow, ob} of wiatraki) {
    const k = clamp((2.2 - Math.abs(wzdluz - ow) / r) / 1.6, 0, 1)
    const teraz = (bok - ob) * strona
    bok = ob + strona * (teraz + Math.max(0, r + LEJ - teraz) * k * k * (3 - 2 * k))
  }
  return {x: z.x + c * wzdluz - d * bok, y: z.y + d * wzdluz + c * bok}
}

// --- Płonąca Teslunia ---

/** Tyle pali się auto na prąd, w które wjechał pociąg */
export const TESLUNIA_MS = 10 * 60_000
/** Po tylu ogień przygasa, wszyscy odchodzą, a bateria zmienia zdanie */
const PRZYGASA_MS = 6 * 60_000
const DYMI_MS = 30_000
/** Ze strażą: tyle leją wodę, tyle jest spokój i tyle pali się jeszcze raz */
const GASZENIE_MS = 40_000
const ZNOWU_MS = 60_000
/** Wóz strażacki gracza pomaga z takiej odległości */
export const WOZ = {type: 'strazak', r: 12} as const

export interface Ogien {
  od: number
  /** Kiedy dojechała straż */
  pomoc?: number
}

export const naPrad = (type: string): boolean => type.startsWith('teslunia')
export const koniecOgnia = ({od, pomoc}: Ogien): number =>
  Math.min(od + TESLUNIA_MS, pomoc === undefined ? Infinity : pomoc + GASZENIE_MS + DYMI_MS + ZNOWU_MS)

/** `pali`: płomienie, `dymi`: wygląda na ugaszone, ale tylko wygląda */
export function fazaOgnia(o: Ogien, time: number): 'pali' | 'dymi' | 'koniec' {
  if (time >= koniecOgnia(o)) return 'koniec'
  const przygasa = o.pomoc === undefined ? o.od + PRZYGASA_MS : o.pomoc + GASZENIE_MS
  return time >= przygasa && time < przygasa + DYMI_MS ? 'dymi' : 'pali'
}

/** Auta mieszkańców na przejazdach: tyle jest rodzajów i te z nich są na prąd. Zgodności z modelami pilnuje test. */
export const AUT_NA_PRZEJAZDACH = 36
const NA_PRAD: ReadonlySet<number> = new Set([28, 35])
export const teslunia = (variant: number): boolean => NA_PRAD.has(variant % AUT_NA_PRZEJAZDACH)
