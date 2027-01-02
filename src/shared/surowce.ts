import type {BuildingType} from './catalog/buildings.ts'
import type {StopType} from './catalog/przystanki.ts'
import {GOODS, type Goods, type Vehicle} from './catalog/types.ts'
import {clamp} from './geo.ts'
import {REGION_LIST} from './handel.ts'
import type {Msg} from './i18n/tlumacz.ts'

/**
 * Surowce: magazyny, przystanki towarowe, dostawy i budowy. Opis całości jest w docs/SUROWCE.md.
 * Te same liczby biorą serwer, panele i strona, więc cena z ekranu zawsze zgadza się z pobraną.
 */

// --- Magazyny ---

export interface Magazyn {
  /** Tyle sztuk każdego przyjmowanego towaru, każdego osobno */
  miejsce: number
  /** Co przyjmuje; brak = wszystko */
  towary?: readonly Goods[]
  /** Sztuk na sekundę między magazynem a rampą */
  tempo: number
}

/** Plac zakładu: tyle każdego surowca i wyrobu mieści się przy kopalni albo fabryce, zanim praca stanie */
export const PLAC = 120
/** To samo dla jednego budynku: dystrybutor ma w ziemi zbiornik, a nie plac */
export const placOf = (type: Pick<BuildingType, 'zbiornik'>): number => type.zbiornik ?? PLAC

/** To, co właściciel ustawił przy jednym towarze w jednym magazynie */
export interface UstawTowar {
  /** Więcej nie przyjmuje; 0 = wcale. Brak = ile się zmieści. */
  limit?: number
  /** Tyle zostaje na budowy: tego nie wywozi się na sprzedaż, a gdy właściciel wpisał to sam, nie biorą tego także zakłady. Brak = `zapasOf`. */
  zapas?: number
}

/** Z czego się buduje. Tego magazyn domyślnie pilnuje, a resztę puszcza dalej na sprzedaż. */
export const BUDULEC: ReadonlySet<Goods> = new Set<Goods>(['deski', 'cegly', 'stal', 'maszyny', 'drewno', ...REGION_LIST])

/** Ile sztuk tego towaru mieści ten budynek jako magazyn; 0 = nie przyjmuje */
export const miejsceNa = (type: BuildingType, goods: Goods): number =>
  type.magazyn && (!type.magazyn.towary || type.magazyn.towary.includes(goods)) ? type.magazyn.miejsce : 0

/** To samo, ale z limitem, który ustawił właściciel */
export const limitOf = (type: BuildingType, goods: Goods, ustaw?: UstawTowar): number =>
  clamp(ustaw?.limit ?? Infinity, 0, miejsceNa(type, goods))

export const zapasOf = (type: BuildingType, goods: Goods, ustaw?: UstawTowar): number =>
  Math.min(ustaw?.zapas ?? (BUDULEC.has(goods) ? 100 : 0), limitOf(type, goods, ustaw))

/**
 * Skład podręczny (`Player.depot`): to, co gracz ma pod ręką bez żadnego magazynu. Buduje się z niego od razu i za darmo.
 * Dawne składy bywają większe: nadwyżka zostaje, dopóki się jej nie zużyje, ale nic się do niej nie dokłada.
 */
export const PODRECZNY = 200

// --- Przystanki towarowe ---

export interface Rampa {
  /** Tyle sztuk każdego towaru leży na rampie */
  miejsce: number
  /** Ile razy szybciej ładuje się tu niż na zwykłym przystanku */
  tempo: number
  /** Sam towar: ludzie tu nie czekają */
  tylko?: true
}

/**
 * Rampa tego przystanku albo null, gdy towaru tu nie ma. Stacja kolejowa i przystań wożą wszystko, także ludzi,
 * a przystanek uliczny potrzebuje rampy w katalogu. Tramwaj towaru nie wozi.
 */
export function rampaOf(s: StopType): Rampa | null {
  if (s.rampa) return s.rampa
  if (!s.layers.includes('rail') && !s.layers.includes('woda')) return null
  return {miejsce: Math.max(PLAC, s.room) + (s.perk?.rampa ?? 0), tempo: 1}
}

/**
 * Czy towar może tu przyjechać, czyli czy pojazdowi wolno go tu zostawić. Zapisują się tylko odkliknięte, więc przystanek bez
 * ustawień i towar, który dopiero dojdzie do gry, przyjmuje się zawsze. Wyjazdu to nie dotyczy: co tragarze tu przyniosą, odjeżdża.
 */
export const bierzeTowar = (s: {nieBierze?: readonly Goods[]}, goods: Goods): boolean => !s.nieBierze?.includes(goods)

/** Czy pojazd staje na takim przystanku: ciężarówka tylko przy rampie, a autobus z ludźmi nigdy tam, gdzie czeka sam towar */
export const stajePrzy = ({class: klasa}: Pick<Vehicle, 'class'>, s: StopType): boolean =>
  !s.layers.includes('bus') || (klasa === 'ciezarowka' ? !!s.rampa : !s.rampa?.tylko)

/** Złotych za pole: pociąg jedzie po własnym torze, a ciężarówka tankuje za każdy kawałek drogi, także pusta */
export const paliwoNaPole = ({class: klasa, cargo = 0}: Pick<Vehicle, 'class' | 'cargo'>): number =>
  klasa === 'ciezarowka' ? 0.2 + cargo * 0.014 : 0

/** Co pojazd robi z towarem na jednym przystanku kursu. Brak wpisu = sam wie. */
export interface Postoj {
  /** Tylko te towary; pusta lista = tu nic nie ładuje */
  laduj?: Goods[]
  /** Wszystko oprócz tych; bez znaczenia, gdy jest `laduj` */
  oprocz?: Goods[]
  /** Tu nic nie zostawia */
  nieWyladowuj?: true
  /** Czeka, aż wagony będą pełne, najdłużej `CZEKA_NA_PELNY_MS` */
  pelny?: true
}
export const CZEKA_NA_PELNY_MS = 180_000
/** Czy gracz pozwala zabrać stąd ten towar */
export const zabierze = (p: Postoj | undefined, goods: Goods): boolean => p?.laduj?.includes(goods) ?? !p?.oprocz?.includes(goods)

// --- Dostawy ---

/** Skąd jedzie dostawa: z magazynu o tym numerze, ze składu podręcznego albo z hurtowni za górami */
export type Zrodlo = {magazyn: number} | {podreczny: true} | {hurtownia: true}

/**
 * Za co ktoś już coś dostał. Taśma może odwieźć stertę tam, skąd przyjechała, więc bez tych znaków wystarczyłoby wozić ją w kółko.
 * Idą za towarem wszędzie, nie wykluczają pozostałych i niczego nie zabraniają.
 */
export interface Przewiezione {
  /** Zakład zapłacił już za dowóz tych sztuk, więc drugi raz nie zapłaci żaden */
  zaplacone?: number
  /** Za dowóz tych sztuk do zakładu albo do własnego magazynu były już punkty */
  zaliczone?: number
}

/** Nie każda sztuka jest do wszystkiego. Ma najwyżej jeden z tych dwóch znaków, a bez nich idzie, gdzie właściciel chce. */
export interface Znaki extends Przewiezione {
  /** Ze starego składu albo z hurtowni sprzed wersji 0.7: na budowy i do zakładów, a nie na sprzedaż */
  naBudowe?: number
  /** Z hurtowni: tylko dla zakładu, do którego noszą z tego magazynu. Nie na budowy, nie na statki, nie na sprzedaż i nie do plecaka. */
  naZaklady?: number
}

export interface Dostawa extends Znaki {
  goods: Goods
  n: number
  skad: Zrodlo
  /** Miejsce, z którego wyjechała, żeby było widać skąd jedzie */
  x: number
  y: number
  wyjazd: number
  przyjazd: number
  koszt: number
}

/** Dostawa zamówiona do magazynu; budynek ma swoje w `Budowa.dostawy` */
export interface Zamowiona extends Dostawa {
  id: number
  player: number
  /** Numer budynku z magazynem */
  do: number
}

/** Tyle sztuk bierze jedna ciężarówka */
export const NA_CIEZAROWKE = 40
/** Pól na sekundę */
const TEMPO_DOSTAWY = 4
const ZALADUNEK_S = 10
const NAJDLUZEJ_S = 480

export const ciezarowek = (n: number): number => Math.ceil(n / NA_CIEZAROWKE)
/** Im dalej, tym drożej: każda ciężarówka płaci za drogę osobno */
export const kosztDostawy = (far: number, n: number): number => Math.round(ciezarowek(n) * (12 + far * 0.45))
export const czasDostawy = (far: number): number => Math.round(Math.min(NAJDLUZEJ_S, ZALADUNEK_S + far / TEMPO_DOSTAWY)) * 1000

/**
 * Hurtownia ma wszystko i zawsze, ale liczy sobie sporo i nigdy nie jest blisko. Wozi tylko surowce dla zakładów:
 * buduje się ze swojego, więc nie da się jej użyć, żeby kopalnie i fabryki ominąć.
 */
export const HURTOWNIA_DALEKO = 240
/** Tego nie da się zamówić, ani z hurtowni, ani z własnego magazynu: paliwo ma przyjechać z rafinerii, a ropa z morza */
export const NIE_Z_HURTOWNI: ReadonlySet<Goods> = new Set<Goods>(['ropa', 'paliwo'])
const NARZUT = 2.2
/** `far` to odległość do krainy, z której pochodzi towar; dla zwykłych towarów `HURTOWNIA_DALEKO` */
export const cenaHurtowa = (goods: Goods, n: number, far = HURTOWNIA_DALEKO): number =>
  Math.round(GOODS[goods].price * NARZUT * n * (1 + Math.max(0, far - HURTOWNIA_DALEKO) / 600))

// --- Budowy ---

export interface Budowa {
  od: number
  /** Kiedy budynek jest gotowy. Nigdy przed ostatnią dostawą. */
  do: number
  dostawy: Dostawa[]
  /** Przebudowa: co stało tu przedtem i działa dalej, dopóki nowe nie jest gotowe */
  z?: string
}

/** Sama robota, bez czekania na materiały: chata w kilkanaście sekund, największy cud w trzy minuty */
export const czasRoboty = (cena: number): number => Math.round(clamp(6 + Math.sqrt(Math.max(0, cena)) * 0.35, 8, 180)) * 1000

/** Jak daleko jest budowa, od 0 do 1 */
export const postepBudowy = (b: Budowa, at: number): number => clamp((at - b.od) / Math.max(1, b.do - b.od), 0, 1)

export interface PozycjaWyceny {
  goods: Goods
  n: number
  /** Za sam towar się nie płaci, bo jest swój, tylko za drogę */
  dostawa: number
  czas: number
  skad: Zrodlo
  /** Nazwa miejsca, z którego przyjedzie; brak przy składzie podręcznym */
  nazwa?: string
  /** Rodzaj magazynu, z którego przyjedzie: „Hałda” mówi więcej niż sama miejscowość */
  typ?: string
}

/** Towar, którego gracz ma za mało: `ma` to skład podręczny i wszystkie własne magazyny razem */
export interface BrakTowaru {
  goods: Goods
  trzeba: number
  ma: number
}

/** Ile kosztuje i trwa budowa w tym miejscu, zanim ktoś kliknie „Buduj” */
export interface WycenaBudowy {
  pozycje: PozycjaWyceny[]
  /** Wszystkie dostawy razem; do tego dochodzi cena budynku i ziemi */
  koszt: number
  /** Od kliknięcia do otwarcia drzwi, w ms */
  czas: number
  /** Czego nie starczy; dopóki tu coś jest, budowa się nie zacznie */
  brak?: BrakTowaru[]
}

// --- Panel surowców ---

export interface StanMagazynu {
  id: number
  type: string
  x: number
  y: number
  /** Miejscowość albo okolica, żeby dwa silosy się nie myliły */
  nazwa: string
  stan: Partial<Record<Goods, number>>
  ustaw: Partial<Record<Goods, UstawTowar>>
  /** Tyle leży tu ze znakiem `Znaki.naBudowe`: na budowy i do zakładów, ale nie na sprzedaż */
  naBudowe?: Partial<Record<Goods, number>>
  /** Tyle przywiozła hurtownia: czeka na zakład obok i na nic więcej */
  naZaklady?: Partial<Record<Goods, number>>
  /** Co hurtownia tu przywiezie: surowce zakładów, do których stąd noszą. Brak = nic. */
  hurt?: Goods[]
  /** Przystanki, z którymi łączą go tragarze albo taśma */
  przystanki: number[]
  /** Ile pól ma stąd hurtownia towaru krainy, do wyceny zamówienia; brak wpisu = `HURTOWNIA_DALEKO` */
  daleko?: Partial<Record<Goods, number>>
  /** Magazyn jest pełny albo nic do niego samo nie dojedzie */
  klopot?: {goods?: Goods; powod: Msg}
}

export type RodzajKlopotu =
  /** Zakład stoi, bo brakuje mu surowca */
  | 'brak-surowca'
  /** Zakład albo kopalnia stoi, bo nie ma gdzie odłożyć */
  | 'pelno'
  | 'brak-ludzi'
  /** Nikt tu niczego nie przynosi albo niczego stąd nie zabiera */
  | 'bez-przystanku'

/** Kopalnia albo fabryka gracza: co robi, ile i dlaczego stoi */
export interface StanZakladu {
  id: number
  type: string
  x: number
  y: number
  nazwa: string
  stan: Partial<Record<Goods, number>>
  /** Stacja paliw: ile sztuk mieści jej wspólny zbiornik i ile stanowisk z niego nalewa. `stan` liczy wtedy całą stację. */
  zbiornik?: number
  stanowisk?: number
  /** Tyle surowca na placu przywiozła hurtownia: zakład go przerobi, ale nikt go stąd nie zabierze */
  naZaklady?: Partial<Record<Goods, number>>
  obsada: number
  /** Sztuk na minutę teraz */
  tempo: number
  klopot?: KlopotZakladu
}

export interface KlopotZakladu {
  rodzaj: RodzajKlopotu
  goods?: Goods
  /** To samo całym zdaniem, razem z radą, gdzie szukać pomocy */
  powod?: Msg
  /** Miejsce, o którym mówi powód: najbliższa kopalnia, odbiorca albo przystanek, który towaru nie przyjmuje */
  gdzie?: {x: number; y: number}
  /** Własny przystanek, w którego panelu to się naprawia */
  stacja?: number
}

/** Towar, który leży na rampie albo w wagonie i nie ma dokąd jechać */
export interface Zastoj {
  /** Przystanek albo pojazd */
  id: number
  co: 'przystanek' | 'pojazd'
  goods: Goods
  n: number
  powod: Msg
  /** Najbliższy, kto by to wziął; brak = nikogo nie ma */
  gdzie?: {x: number; y: number}
}

export interface StanSurowcow {
  magazyny: StanMagazynu[]
  zaklady: StanZakladu[]
  dostawy: Zamowiona[]
  zastoje?: Zastoj[]
  /** Przystanki gracza i te z jego kursów, które czegoś nie przyjmują: numer -> towary. Dalekich klient sam nie widzi. */
  odmowy?: Record<number, Goods[]>
}

// --- Księga: na czym się zarabia i co kosztuje ---

export const KATEGORIE = [
  'bilety',
  'towary',
  'czynsz',
  'sklepy',
  'oplaty',
  'myto',
  'misje',
  'budowa',
  'pojazdy',
  'tory',
  'ziemia',
  'dostawy',
  'tragarze',
  'zakupy',
  'kary',
  'inne'
] as const
export type Kategoria = (typeof KATEGORIE)[number]

/** Jedna minuta gry gracza: ile wpadło i ile wyszło w każdej kategorii */
export interface Minuta {
  /** Numer minuty od początku epoki */
  t: number
  plus: Partial<Record<Kategoria, number>>
  minus: Partial<Record<Kategoria, number>>
}
/** Tyle minut pamięta księga */
export const PAMIEC_KSIEGI = 180

export interface Finanse {
  minuty: Minuta[]
  /** Od początku gry; stare postacie liczą od wersji 0.5 */
  razem: {plus: Partial<Record<Kategoria, number>>; minus: Partial<Record<Kategoria, number>>}
  /** Opłaty między graczami od wersji 0.14: numer gracza -> co od niego wpadło i co do niego poszło */
  zKim?: Record<string, ZKim>
}

/** `kto` dopisuje serwer, gdy księga jedzie na ekran, bo imiona się zmieniają */
export interface ZKim {
  kto?: string
  plus: Partial<Record<Kategoria, number>>
  minus: Partial<Record<Kategoria, number>>
}

const suma = <K extends string>(a: Partial<Record<K, number>>, b: Partial<Record<K, number>>): Partial<Record<K, number>> => {
  const out = {...a}
  for (const k of Object.keys(b) as K[]) out[k] = (out[k] ?? 0) + b[k]!
  return out
}

/** Dwie postacie w jednej: minuty, w których grały obie, dodają się do siebie */
export function polaczFinanse(a: Finanse | undefined, b: Finanse | undefined): Finanse | undefined {
  if (!a || !b) return a ?? b
  const minuty = new Map(a.minuty.map(m => [m.t, m]))
  for (const m of b.minuty) {
    const o = minuty.get(m.t)
    minuty.set(m.t, o ? {t: m.t, plus: suma(o.plus, m.plus), minus: suma(o.minus, m.minus)} : m)
  }
  const zKim = polaczZKim(a.zKim, b.zKim)
  return {
    minuty: [...minuty.values()].sort((x, y) => x.t - y.t).slice(-PAMIEC_KSIEGI),
    razem: {plus: suma(a.razem.plus, b.razem.plus), minus: suma(a.razem.minus, b.razem.minus)},
    ...(zKim && {zKim})
  }
}

function polaczZKim(a: Finanse['zKim'], b: Finanse['zKim']): Finanse['zKim'] {
  if (!a || !b) return a ?? b
  const out = {...a}
  for (const [id, {plus, minus}] of Object.entries(b)) {
    const o = out[id]
    out[id] = o ? {plus: suma(o.plus, plus), minus: suma(o.minus, minus)} : {plus, minus}
  }
  return out
}

/** Ktoś wszedł w skład innej postaci: jego rozliczenia przechodzą na nowy numer, a z samym sobą nikt się nie rozlicza */
export function przepiszZKim(f: Finanse, from: number, to: number, ja: number): Finanse {
  const {[from]: stare, ...reszta} = f.zKim ?? {}
  if (!stare) return f
  const zKim = to === ja ? reszta : polaczZKim(reszta, {[to]: stare})!
  return {...f, zKim}
}
