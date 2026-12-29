import {type GearId, GEARS, type GestureId, type Look} from './characters.ts'
import type {FindGroup} from './finds.ts'
import type {Point} from './geo.ts'
import type {Msg} from './i18n/tlumacz.ts'

/**
 * Misje: krótkie przygody od zwierząt z okolicy. Serwer układa je z tego, co naprawdę stoi koło gracza,
 * i sam rozstrzyga każdy krok, a klient tylko pokazuje, dokąd iść i co się dzieje.
 */

// --- Rodziny ---

export const RODZINY = {
  poslaniec: 'Posłaniec',
  zwierzaki: 'Opieka nad zwierzyną',
  tropiciel: 'Tropiciel',
  kolej: 'Sprawy kolejowe',
  kuchnia: 'Kuchnia polowa',
  wyczyny: 'Wyczyny',
  towarzyskie: 'Życie towarzyskie',
  przyroda: 'Noc i przyroda',
  kierowca: 'Za kółkiem',
  rece: 'Złota rączka',
  historie: 'Długie historie'
} as const
export type Rodzina = keyof typeof RODZINY
export const RODZINA_IDS = Object.keys(RODZINY) as Rodzina[]

// --- Rzeczy ---

/** Co się niesie i co stoi w miejscu kroku. Każda nazwa ma bryłę w `render/models/misje.ts`. */
export const RZECZY = [
  'garnek',
  'pokrywka',
  'termos',
  'listy',
  'tort',
  'bukiet',
  'walizka',
  'klucze',
  'kosz',
  'paczka',
  'wiadro',
  'ul',
  'patyki',
  'deski',
  'latarka',
  'parasol',
  'szafa',
  'ksiazka',
  'worek',
  'ryba',
  'chochla',
  'aparat',
  'zaba',
  'butelka',
  'kamien',
  // Tych się nie nosi, tylko stoją
  'skrzynka',
  'pranie',
  'karmnik',
  'kopiec',
  'lupa',
  'slad',
  'tarcza',
  'szlaban',
  'auto',
  'pacholek',
  'lampa',
  'ognisko',
  'balwan',
  'plot',
  'kram',
  'dziura',
  'lawka',
  'plakat',
  'meta'
] as const
export type Rzecz = (typeof RZECZY)[number]

/** Zwierzęta, które idą za kimś albo przed kimś */
export type Zwierz = 'krowa' | 'koza' | 'kaczki' | 'kura'

export interface Postac {
  name: string
  /** Kim jest: babcia, sołtys, kucharz */
  rola: Msg
  look: Look
  x: number
  y: number
}

// --- Kroki ---

export type KrokCo =
  /** Wystarczy dojść */
  | 'idz'
  /** Dojść do postaci i porozmawiać */
  | 'rozmowa'
  /** Dojść i nacisnąć guzik; przy kilku punktach w każdym */
  | 'akcja'
  /** Pokazać gest, a przy `gesty` kilka po kolei */
  | 'gest'
  | 'krzyk'
  /** Trafić śnieżką albo pomidorem w miejsce kroku */
  | 'rzut'
  /** Zostać w kole przez `trwa` */
  | 'czekaj'
  /** Iść za kimś tak, żeby nie zauważył */
  | 'sledz'
  /** Przyprowadzić zwierzę */
  | 'prowadz'
  /** Policzyć pociągi na przejeździe */
  | 'pociagi'
  /** Liczy się coś, co i tak robi się w grze: znaleziska, ryby, pasażerowie */
  | 'licz'

/** Co musi się zgadzać, żeby krok się liczył */
export type Warunek =
  | 'spokojnie'
  | 'sucho'
  | 'wplaw'
  | 'noc'
  | 'razem'
  | 'pieszo'
  | 'auto'
  | 'statek'
  | 'pociag'
  /** Własny pojazd z bagażu: hulajnoga, rower */
  | 'kolka'
  | 'sanki'

export type Licznik =
  | {co: 'znalezisko'; grupa?: FindGroup}
  | {co: 'ryba'; min?: number}
  | {co: 'pasazer'; deszcz?: boolean}
  | {co: 'zakup'}
  | {co: 'ratunek'}
  | {co: 'odkrycie'}
  /** Pomachać maszyniście przejeżdżającego pociągu */
  | {co: 'maszynista'}

export interface MisjaKrok {
  co: KrokCo
  /** Co zrobić, jednym krótkim zdaniem */
  text: Msg
  /** Miejscowość albo stacja z tekstu: właściciel może ją przemianować w trakcie misji */
  nazwa?: {co: 'wies' | 'stacja'; id: number}
  /** Gdzie to jest; bez miejsca krok robi się gdziekolwiek */
  at?: {x: number; y: number; r: number}
  /** Licznik: ile już jest i ile trzeba */
  have?: number
  need?: number
  /** Napis na guziku */
  guzik?: Msg
  /** Kto tu stoi */
  kto?: Postac
  /** Co mówi albo co się okazuje, gdy krok jest zrobiony */
  mowi?: Msg
  /** Kilka miejsc w jednym kroku; zrobione mają `ok` */
  punkty?: {x: number; y: number; ok?: true; mowi?: Msg; kto?: Postac}[]
  /** Punkty trzeba robić po kolei, a widać tylko następny */
  kolejno?: true
  /** Wiadomo, że to gdzieś w kole; dokładne miejsce widać dopiero z bliska */
  ukryte?: true
  /** Co stoi w miejscu kroku */
  stoi?: Rzecz
  /** Co się niesie w tym kroku */
  niesie?: Rzecz
  gesty?: GestureId[]
  licznik?: Licznik
  warunek?: Warunek
  trwa?: number
  /** Odkąd gracz stoi w kole */
  od?: number
  /** Limit czasu tego kroku; zegar rusza razem z krokiem */
  czas?: number
  /** Trasa tego, kogo się śledzi albo z kim się ściga */
  trasa?: [number, number][]
  /** Pola na sekundę */
  tempo?: number
  start?: number
  /** Kto idzie trasą albo kto się ściga */
  rywal?: Postac
  zwierz?: {typ: Zwierz; x: number; y: number; zgubiony?: boolean}
  /** Tyle razy już się nie udało: zauważył, wgniótł tort */
  wpadki?: number
}

export interface Misja {
  id: number
  kind: string
  rodzina: Rodzina
  title: Msg
  /** O co prosi zleceniodawca */
  prosba: Msg
  /** Kto prosi: zwierzak z imieniem, który stoi na mapie */
  giver?: Postac
  steps: MisjaKrok[]
  /** Numer kroku, który teraz trwa */
  step: number
  money: number
  xp: number
  /** Długość całej drogi w polach */
  droga: number
  /** Co mówi na koniec */
  puenta: Msg
  /** Dopiero propozycja: czeka, aż ktoś ją weźmie */
  offer?: boolean
  until?: number
  /** Numer łódki pożyczonej na czas misji */
  lodka?: number
  /** Część dłuższej historii */
  watek?: {id: string; czesc: number; z: number}
}

/** Co gracz słyszy, gdy misja się kończy */
export interface KoniecMisji {
  id: number
  ok: boolean
  title: Msg
  /** Puenta albo powód porażki */
  text: Msg
  /** Co powiedział ktoś z ostatniego kroku */
  mowi?: Msg
  kto?: Postac
  money: number
  xp: number
}

export const MAX_MISJI = 3
/** Z tylu pól rozmawia się z postacią i naciska guziki kroku */
export const ZASIEG_ROZMOWY = 3
/** Bliżej niż tyle śledzony się ogląda, a dalej niż tyle znika z oczu */
export const ZA_BLISKO = 3.2
export const ZA_DALEKO = 15
/** Zwierzę idzie za kimś, kto jest najdalej tyle pól od niego */
export const NA_SZNURKU = 9
export const TEMPO_ZWIERZA: Record<Zwierz, number> = {krowa: 2.4, koza: 3, kaczki: 2, kura: 2.6}
/** Tyle wpadek i koniec misji */
export const MAX_WPADEK = 3
/** Drugi gracz liczy się z tylu pól */
export const RAZEM = 7
/** Tyle sekund ma druga osoba na ten sam gest */
export const RAZEM_S = 6

export const krokTeraz = (m: Misja): MisjaKrok | undefined => m.steps[m.step]

/** Miejsce na trasie po `s` polach drogi */
export function naTrasie(trasa: readonly (readonly [number, number])[], s: number): {x: number; y: number; angle: number; koniec: boolean} {
  let left = Math.max(0, s)
  for (let i = 0; i < trasa.length - 1; i++) {
    const [ax, ay] = trasa[i]!
    const [bx, by] = trasa[i + 1]!
    const long = Math.hypot(bx - ax, by - ay)
    if (left <= long && long > 0) {
      const k = left / long
      return {x: ax + (bx - ax) * k, y: ay + (by - ay) * k, angle: Math.atan2(by - ay, bx - ax), koniec: false}
    }
    left -= long
  }
  const [x, y] = trasa.at(-1)!
  const [px, py] = trasa.at(-2) ?? [x, y]
  return {x, y, angle: Math.atan2(y - py, x - px), koniec: true}
}

/** Gdzie jest teraz ten, kto idzie trasą kroku */
export const rywalTeraz = (k: MisjaKrok, time: number): ReturnType<typeof naTrasie> =>
  naTrasie(k.trasa ?? [[0, 0]], ((time - (k.start ?? time)) / 1000) * (k.tempo ?? 1))

/** Bliżej zwierzę już nie podchodzi, żeby nie deptać po piętach */
export const ODSTEP = 1.3

/** Czy zwierzę zmieści się na prostej z miejsca na miejsce, czy trzeba iść dookoła */
export function prosto(a: Point, b: Point, wolno: (x: number, y: number) => boolean): boolean {
  const far = Math.hypot(b.x - a.x, b.y - a.y)
  const n = Math.ceil(far / 0.25)
  const [bx, by] = far ? [((a.y - b.y) / far) * 0.2, ((b.x - a.x) / far) * 0.2] : [0, 0]
  for (let i = 1; i <= n; i++) {
    const x = a.x + ((b.x - a.x) * i) / n
    const y = a.y + ((b.y - a.y) * i) / n
    if (!wolno(x + bx, y + by) || !wolno(x - bx, y - by)) return false
  }
  return true
}

/** Przesuwa o `ile` pól po kolejnych punktach drogi, a minięte zdejmuje z listy */
export function idzPo(z: {x: number; y: number}, trasa: Point[], ile: number): void {
  for (let left = ile; left > 0 && trasa.length;) {
    const q = trasa[0]!
    const far = Math.hypot(q.x - z.x, q.y - z.y)
    const by = far > left ? left / far : 1
    z.x += (q.x - z.x) * by
    z.y += (q.y - z.y) * by
    if (by === 1) trasa.shift()
    left -= far
  }
}

/** Dokąd prowadzi strzałka: najbliższe niezrobione miejsce kroku albo zgubione zwierzę */
export function celKroku(k: MisjaKrok, x: number, y: number, time: number): {x: number; y: number; r: number} | null {
  if (k.zwierz?.zgubiony) return {x: k.zwierz.x, y: k.zwierz.y, r: 2}
  if (k.co === 'sledz') return {...rywalTeraz(k, time), r: 1}
  if (k.punkty && !k.ukryte) {
    let best: {x: number; y: number} | null = null
    let near = Infinity
    for (const q of k.punkty) {
      if (q.ok) continue
      const far = Math.hypot(q.x - x, q.y - y)
      if (far >= near) continue
      near = far
      best = q
      if (k.kolejno) break
    }
    if (best) return {x: best.x, y: best.y, r: 1.6}
  }
  return k.at ?? null
}

/** Pojazdy z bagażu, które liczą się jako kółka: wszystko, co nie jeździ po śniegu */
export const naKolkach = (id: GearId | null): boolean => id !== null && !GEARS[id].snow
