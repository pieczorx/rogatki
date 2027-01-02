import {type BuildingType, buildingType} from './catalog/buildings.ts'
import {stopTypeOf} from './catalog/przystanki.ts'
import type {Goods} from './catalog/types.ts'
import type {Dir, Point} from './geo.ts'
import {TRADERS} from './handel.ts'
import type {Msg} from './i18n/tlumacz.ts'
import {cellsOf} from './obrys.ts'
import {polaPrzystanku, type Stojacy} from './przystanki.ts'
import {rampaOf} from './surowce.ts'

/**
 * Transport pod dachem jednej dzielnicy: tragarze z wózkami i taśmy z bramkami. Towar nie przechodzi już sam do sąsiada, tylko
 * zawsze ktoś go niesie albo coś go wiezie, i to widać. Opis całości jest w docs/TRANSPORT.md. Te same liczby biorą serwer,
 * panele i rysowanie.
 */

// --- Tragarze ---

/** Tyle pól od ściany do ściany chodzą najdalej */
export const PROMIEN_TRAGARZA = 15
/** Z budynku na palach schodzi się po deskach na jego pirs, a dalej jest już tylko woda */
const PO_DESKACH = 2
/** Jak daleko tragarze chodzą między tymi dwoma miejscami. Taśma też nie pływa, więc z morza na ląd towar wozi statek. */
export const zasiegTragarzy = (naPalach: boolean, drugiNaPalach: boolean): number =>
  naPalach || drugiNaPalach ? PO_DESKACH : PROMIEN_TRAGARZA
/** Tylu najwyżej pracuje na jednej trasie */
export const MAX_TRAGARZY = 20
/** Sztuk na jednym wózku; w pojemniku na taśmie jedzie tyle samo */
export const UDZWIG = 5
/** Pola na sekundę */
export const TEMPO_TRAGARZA = 1.8
/** Załadunek i wyładunek wózka, każdy osobno */
const PRZELADUNEK_MS = 1000

/** Złotych za przeniesienie `n` sztuk na `pol` pól, od ściany do ściany. Kto stoi bez roboty, nic nie kosztuje. */
export const cenaNoszenia = (pol: number, n: number): number => n * (0.1 + 0.03 * pol)

// --- Taśmy ---

/** Pola na sekundę */
export const TEMPO_TASMY = 2
/** Z jednej bramki pojemnik wyjeżdża najwyżej co tyle */
export const ODSTEP_POJEMNIKOW_MS = 600
/** Dalej taśma nie dowiezie: od tego są pociągi */
export const MAX_TASMY = 60

// --- To, co wspólne ---

/** Co wolno przepuścić i ile sztuk każdego towaru ma zostać w środku. Bez `towary` gra sama wie, co nosić. */
export interface Przeplyw {
  towary?: Goods[]
  zostaw?: number
}

/** Koniec taśmy w ścianie budynku. Taśma ma dwa pasy, więc jedna bramka może i wydawać, i przyjmować. */
export interface Bramka {
  /** Strona pola, po której stoi budynek */
  dir: Dir
  /** Z budynku na taśmę */
  wy?: Przeplyw
  /** Z taśmy do budynku; `zostaw` nic tu nie znaczy */
  we?: Przeplyw
}

/** Jedno pole taśmy; `m` to połączenia z sąsiednimi polami taśmy, tylko w cztery strony */
export interface TasmaInfo extends Point {
  m: number
  owner: number
  bramki?: Bramka[]
}

/**
 * Trasa, po której widać jadący towar. `droga` to środki kolejnych pól, x i y na zmianę: pierwsze i ostatnie leży już w ścianie,
 * więc towar wychodzi w połowie pierwszego kroku i znika w połowie ostatniego.
 */
export interface PrzewozInfo {
  /** Numer trasy tragarzy, a dla taśmy liczba ujemna */
  id: number
  rodzaj: 'tragarze' | 'tasma'
  droga: number[]
}

/** Ktoś ruszył z towarem: trasa, towar, sztuki i chwila na zegarze serwera. Resztę klient liczy sam. */
export type Ruszyl = [przewoz: number, goods: Goods, n: number, t0: number]

/** Ile pól idzie się od ściany do ściany */
export function dlugoscDrogi(droga: readonly number[]): number {
  let sum = -1
  for (let i = 2; i < droga.length; i += 2) sum += Math.hypot(droga[i]! - droga[i - 2]!, droga[i + 1]! - droga[i - 1]!)
  return Math.max(0.5, sum)
}

/** Ile milisekund mija od wyjścia z jednej ściany do wejścia w drugą */
export const czasDrogi = ({rodzaj, droga}: {rodzaj: PrzewozInfo['rodzaj']; droga: readonly number[]}): number =>
  Math.round((dlugoscDrogi(droga) / (rodzaj === 'tasma' ? TEMPO_TASMY : TEMPO_TRAGARZA)) * 1000)

/** Po tylu milisekundach od wyjścia tragarz stoi znowu pod ścianą, z której ruszył, gotowy na następny wózek */
export const czasObrotu = (droga: readonly number[]): number => 2 * (czasDrogi({rodzaj: 'tragarze', droga}) + PRZELADUNEK_MS)

/** Najwięcej sztuk na minutę, które przeniesie tylu tragarzy, gdy drogi jest `pol` pól */
export const naMinute = (pol: number, ile: number): number =>
  Math.round((ile * UDZWIG * 60_000) / (2 * ((Math.max(0.5, pol) / TEMPO_TRAGARZA) * 1000 + PRZELADUNEK_MS)))

/** Miejsce na drodze po przejściu `s` pól od ściany i kierunek marszu w radianach, jak w autach: 0 to wschód, rośnie na południe */
export function naDrodze(droga: readonly number[], s: number): {x: number; y: number; angle: number} {
  let left = Math.max(0, s) + 0.5
  let [x, y, angle] = [droga[0]! + 0.5, droga[1]! + 0.5, 0]
  for (let i = 2; i < droga.length; i += 2) {
    const [dx, dy] = [droga[i]! - droga[i - 2]!, droga[i + 1]! - droga[i - 1]!]
    const far = Math.hypot(dx, dy)
    angle = Math.atan2(dy, dx)
    // Ostatnie pół pola leży już w ścianie
    const most = i === droga.length - 2 ? Math.min(left, far / 2) : left
    if (most <= far) return {x: x + (dx / far) * most, y: y + (dy / far) * most, angle}
    left -= far
    x += dx
    y += dy
  }
  return {x, y, angle}
}

// --- Kto ma czym handlować ---

/** Czy do tego budynku i z niego cokolwiek się nosi: kopalnia, fabryka, magazyn, targ */
export const maTransport = (type: BuildingType): boolean =>
  type.makes !== undefined || type.needs !== undefined || type.magazyn !== undefined || Object.hasOwn(TRADERS, type.id)

/** To samo dla przystanku: liczy się rampa */
export const maRampe = (s: Stojacy): boolean => rampaOf(stopTypeOf(s)) !== null

type Stoi = {type: string; x: number; y: number; turn?: number}

/** Pola, których ściany dotyka się, żeby coś wynieść: ściany budynku albo peron z rampą */
export const polaBudynku = (b: Stoi): Point[] =>
  cellsOf(buildingType(b.type), b.turn)
    .filter(c => c.solid)
    .map(c => ({x: b.x + c.x, y: b.y + c.y}))
export const polaRampy = (s: Stojacy): Point[] => polaPrzystanku(s)

/** Ile pól dzieli dwa miejsca, od ściany do ściany; 0 = stykają się */
export function odstep(a: readonly Point[], b: readonly Point[]): number {
  let best = Infinity
  for (const p of a)
    for (const q of b) best = Math.min(best, Math.hypot(Math.max(0, Math.abs(p.x - q.x) - 1), Math.max(0, Math.abs(p.y - q.y) - 1)))
  return best
}

// --- Panel transportu ---

/** Drugi koniec trasy: budynek albo przystanek z rampą */
export interface MiejsceTransportu extends Point {
  id: number
  co: 'budynek' | 'przystanek'
  /** Rodzaj z katalogu budynków albo przystanków */
  type: string
  /** Nazwa przystanku, a przy budynku miejscowość: dwie takie same cegielnie rozróżnia dopiero mapa */
  nazwa: string
  owner: number | null
}

/** Trasa tragarzy, która stąd wychodzi albo tu wchodzi */
export interface TrasaTragarzy {
  id: number
  owner: number
  ownerName: string
  /** Z miejsca, którego panel jest otwarty, czy do niego */
  kierunek: 'stad' | 'tu'
  drugi: MiejsceTransportu
  ile: number
  towary?: Goods[]
  zostaw?: number
  /** Od ściany do ściany */
  pol: number
  /** Ile sztuk każdego towaru przeszło w ostatniej minucie i ile to kosztowało */
  ruch: Partial<Record<Goods, number>>
  koszt: number
  /** Co na tej trasie da się w ogóle nosić: do wyboru w filtrze */
  mozliwe: Goods[]
  /** Dlaczego teraz nikt nie idzie; `zle` = trzeba coś zrobić, a bez tego po prostu czekają na towar */
  stoi?: {powod: Msg; zle?: true}
}

/** Bramka taśmy w ścianie tego miejsca */
export interface BramkaTransportu extends Point {
  bramka: Bramka
  owner: number
  ownerName: string
  /** Dokąd stąd dojeżdża i skąd tu przyjeżdża towar */
  dokad: MiejsceTransportu[]
  skad: MiejsceTransportu[]
  /** Ile sztuk każdego towaru wyjechało i wjechało w ostatniej minucie */
  wyszlo: Partial<Record<Goods, number>>
  weszlo: Partial<Record<Goods, number>>
  /** Co da się ustawić w filtrze po każdej stronie */
  mozliweWy: Goods[]
  mozliweWe: Goods[]
  stoi?: {powod: Msg; zle?: true}
}

/** Miejsce, do którego stąd można chodzić */
export interface Sasiad extends MiejsceTransportu {
  pol: number
  /** Co da się nieść stąd tam i stamtąd tu; pusta lista = w tę stronę nic */
  tam: Goods[]
  tu: Goods[]
}

/** Trasa, którą gra sama by tu założyła */
export interface RadaTransportu {
  kierunek: 'stad' | 'tu'
  drugi: MiejsceTransportu
  ile: number
  pol: number
  towary: Goods[]
  /** Gracz sam ich stąd zwolnił, więc wracają dopiero na wyraźną prośbę */
  zwolnieni?: true
}

/** Wszystko, co wchodzi i wychodzi z jednego miejsca */
export interface StanTransportu {
  id: number
  trasy: TrasaTragarzy[]
  bramki: BramkaTransportu[]
  sasiedzi: Sasiad[]
  /** Puste, gdy wszystko jest już podłączone */
  rady: RadaTransportu[]
}
