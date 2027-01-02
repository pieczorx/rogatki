import {autoType} from '../../../shared/catalog/auta.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import type {Point} from '../../../shared/geo.ts'
import {locale, tr} from '../../../shared/i18n/tlumacz.ts'
import type {AutoInfo, TrainSummary} from '../../../shared/protocol.ts'
import {actions} from '../../state.ts'
import {prosto} from '../drobiazgi.ts'
import {oLadowaniu} from '../garaz.ts'
import {nazwaCelu} from '../pamiec.ts'
import {ileCzasu, stanPojazdu, zdanie} from '../slowa.ts'

/** Zasady listy „Moje pojazdy”: co stoi w której kolejności, co jest kłopotem i które wiersze w ogóle rysować */

/** Wiersz listy. Samochód nie ma kursu ani zarobku, więc niesie ze sobą własne dane, a reszta pól mówi, że stoi pusty. */
export type Pozycja = TrainSummary & {samochod?: AutoInfo}

export const zSamochodu = (a: AutoInfo): Pozycja => ({
  id: a.id,
  name: autoType(a.type).name,
  type: a.type,
  layer: 'bus',
  cars: 1,
  status: a.driver ? 'jazda' : 'postoj',
  driver: null,
  earned: 0,
  x: a.x,
  y: a.y,
  people: 0,
  seats: 0,
  stops: [],
  next: 0,
  siec: 0,
  najem: 0,
  samochod: a
})

/** Wszystko, co mam, także na drugim końcu kraju. Mapa, sklep i finanse pytają tylko o kursy, przez `mojePociagi`. */
export async function mojePojazdy(): Promise<Pozycja[] | null> {
  const wynik = await actions.act({t: 'pociagi', wszystkie: true})
  return wynik.ok ? [...(wynik.trains ?? []), ...(wynik.autos ?? []).map(zSamochodu)] : null
}

// --- Kolejność ---

export const SORTY = ['kupione', 'zarobek', 'blisko', 'klopoty', 'nazwa'] as const
export type Sort = (typeof SORTY)[number]
export const NAZWY_SORTU: Readonly<Record<Sort, string>> = {
  kupione: tr('Ostatnio kupione'),
  zarobek: tr('Najlepiej zarabiające'),
  blisko: tr('Najbliższe'),
  klopoty: tr('Z kłopotami na górze'),
  nazwa: tr('Po nazwie')
}
/** To, od czego zależą te kolejności, zmienia się samo, więc gracz może chcieć ułożyć listę jeszcze raz */
export const plynny = (sort: Sort): boolean => sort === 'zarobek' || sort === 'blisko' || sort === 'klopoty'

const PAMIEC = 'wykolejka-pojazdy'
export function zapamietanySort(): Sort {
  try {
    const byl = localStorage.getItem(PAMIEC)
    return SORTY.find(s => s === byl) ?? 'kupione'
  } catch {
    return 'kupione'
  }
}
export function zapamietajSort(sort: Sort): void {
  try {
    localStorage.setItem(PAMIEC, sort)
  } catch {
    // Tryb prywatny: wybór działa do zamknięcia panelu
  }
}

/** Numery rosną z każdym zakupem. Kurs statku powstaje dopiero z pierwszym kapitanem, więc o kupnie mówi numer samego statku. */
const kupiony = (t: TrainSummary): number => t.statek ?? t.id

type Porownanie = (a: TrainSummary, b: TrainSummary) => number
const nowsze: Porownanie = (a, b) => kupiony(b) - kupiony(a)

export function porownanie(sort: Sort, tu: Point, teraz: number): Porownanie {
  switch (sort) {
    case 'zarobek':
      return (a, b) => b.earned - a.earned || nowsze(a, b)
    case 'blisko': {
      // Pojazdu z garażu nie ma na mapie, a jego współrzędne to miejsce, z którego zjechał
      const far = (t: TrainSummary): number => (t.garaz ? Number.MAX_VALUE : Math.hypot(t.x - tu.x, t.y - tu.y))
      return (a, b) => far(a) - far(b) || nowsze(a, b)
    }
    case 'klopoty': {
      const waga = (t: TrainSummary): number => WAGA[znakOf(t, teraz)?.co ?? 'nic']
      return (a, b) => waga(a) - waga(b) || nowsze(a, b)
    }
    case 'nazwa': {
      const {compare} = new Intl.Collator(locale(), {numeric: true, sensitivity: 'base'})
      return (a, b) => compare(tr(a.name), tr(b.name)) || nowsze(a, b)
    }
    default:
      return nowsze
  }
}

export const uloz = (lista: readonly TrainSummary[], jak: Porownanie): number[] => lista.toSorted(jak).map(t => t.id)

/**
 * Nowe dane, a kolejność ta sama: kto był na liście, zostaje na swoim miejscu, choćby zarobił albo odjechał. Sprzedane
 * znikają, a nowe wchodzą tam, gdzie pasują.
 */
export function dopasuj(kolejnosc: readonly number[], lista: readonly TrainSummary[], jak: Porownanie): readonly number[] {
  const po = new Map(lista.map(t => [t.id, t]))
  const bylo = new Set(kolejnosc)
  const nowe = lista.filter(t => !bylo.has(t.id)).toSorted(jak)
  if (!nowe.length && kolejnosc.every(id => po.has(id))) return kolejnosc
  const out = kolejnosc.filter(id => po.has(id))
  for (const t of nowe) {
    const at = out.findIndex(id => jak(t, po.get(id)!) < 0)
    out.splice(at < 0 ? out.length : at, 0, t.id)
  }
  return out
}

// --- Znak przy pojeździe ---

/** Tyle trwa zwykły postój: światła, mijanka albo auto, które zaraz odjedzie. Dopiero dłuższy zasługuje na ikonkę. */
export const DLUGI_POSTOJ = 30_000

export interface Znak {
  /** Czego potrzebuje: ręki gracza, chwili, dowozu z garażu albo tylko postoju, na którym dostanie zamówione rzeczy */
  co: 'pomoc' | 'garaz' | 'czeka' | 'laweta' | 'zamowienia'
  ikona: string
  /** Całe zdanie dla czytnika ekranu */
  opis: string
}
const WAGA: Readonly<Record<Znak['co'] | 'nic', number>> = {pomoc: 0, garaz: 1, czeka: 2, laweta: 3, zamowienia: 4, nic: 4}

export const zamowienia = (n: number): string => tr('{n} {n|rzecz czeka|rzeczy czekają|rzeczy czeka} na najbliższy przystanek.', {n})

/** Jeden znak na pojazd, najważniejszy. Bez niego jedzie albo stanął tylko na chwilę. */
export function znakOf(t: Pozycja, teraz: number): Znak | null {
  const {garaz, powod, samochod} = t
  if (samochod) {
    // Stoi na kablu za pieniądze albo bez prądu: samo nie minie
    const kabel = oLadowaniu(samochod)
    return kabel?.zle ? {co: 'pomoc', ikona: 'trakcja', opis: kabel.napis} : null
  }
  if (garaz)
    return garaz.dokad === undefined
      ? {co: 'garaz', ikona: 'garaz', opis: `${tr('W garażu')}. ${zdanie(garaz.powod)}`}
      : garaz.nowy
      ? {co: 'laweta', ikona: 'garaz', opis: tr('Nowy, zaraz wyjedzie na linię')}
      : {co: 'laweta', ikona: 'laweta', opis: tr('Laweta wiezie go na przystanek {stacja}', {stacja: nazwaCelu(garaz.dokad)})}
  if (t.wrak) return {co: 'pomoc', ikona: 'kotwica', opis: tr('Na dnie. Załata go każda stocznia.')}
  if (t.laweta !== undefined) return {co: 'laweta', ikona: 'laweta', opis: tr('W drodze, {czas}', {czas: ileCzasu(t.laweta - teraz)})}
  const opis = powod ? zdanie(powod.text) : stanPojazdu(t.status, t.layer)
  if (t.status === 'brak-trasy' || t.status === 'brak-pradu') return {co: 'pomoc', ikona: 'uwaga', opis}
  if (powod && teraz - (t.stoi ?? 0) >= DLUGI_POSTOJ) {
    // Rada albo cudzy pojazd do odesłania znaczą, że samo nie minie
    const pomoc = powod.rada !== undefined || powod.zawadza !== undefined
    return pomoc ? {co: 'pomoc', ikona: 'uwaga', opis} : {co: 'czeka', ikona: 'zegar', opis}
  }
  // Po wykolejony skład dźwig przyjeżdża sam
  if (t.status === 'wykolejony') return {co: 'czeka', ikona: 'zegar', opis}
  return t.zamowien ? {co: 'zamowienia', ikona: 'towary', opis: zamowienia(t.zamowien)} : null
}

// --- Szukanie i rodzaje ---

export const RODZAJE = ['rail', 'tram', 'bus', 'ciezarowka', 'woda', 'auto'] as const
export type Rodzaj = (typeof RODZAJE)[number]
export const NAZWY_RODZAJU: Readonly<Record<Rodzaj, string>> = {
  rail: tr('Pociągi'),
  tram: tr('Tramwaje'),
  bus: tr('Autobusy'),
  ciezarowka: tr('Ciężarówki'),
  woda: tr('Statki'),
  auto: tr('Samochody')
}
/** Ciężarówki jeżdżą po ulicach razem z autobusami, ale nikt nie szuka ich wśród autobusów */
export const rodzajOf = (t: Pick<Pozycja, 'layer' | 'type' | 'samochod'>): Rodzaj =>
  t.samochod ? 'auto' : t.layer === 'bus' && vehicle(t.type).class === 'ciezarowka' ? 'ciezarowka' : t.layer

/** Po kawałku nazwy, numerze linii albo tablicy rejestracyjnej, bez ogonków */
export function pasujeDo(t: Pozycja, szukane: string): boolean {
  const slowa = prosto(szukane).split(/\s+/).filter(Boolean)
  if (!slowa.length) return true
  const tekst = prosto(`${t.linia ?? t.samochod?.plate ?? ''} ${tr(t.name)}`)
  return slowa.every(w => tekst.includes(w))
}

// --- Co narysować ---

/** Wiersze o równej wysokości, które widać, z zapasem po obu stronach: `[od, do)`. Przy setkach pojazdów reszta nie istnieje. */
export function zakres(przewiniete: number, okno: number, wiersz: number, ile: number, zapas = 6): [od: number, doKonca: number] {
  const od = Math.max(0, Math.floor(przewiniete / wiersz) - zapas)
  const doKonca = Math.min(ile, Math.ceil((przewiniete + okno) / wiersz) + zapas)
  return [Math.min(od, Math.max(0, doKonca)), Math.max(0, doKonca)]
}

export interface Ramka {
  left: number
  top: number
  right: number
  bottom: number
}
const ODSTEP = 10
const KRAWEDZ = 8
const wGranicach = (n: number, min: number, max: number): number => Math.max(min, Math.min(n, max))

/** Dymek staje obok panelu, żeby nie zasłaniać następnych wierszy, a gdy tam ciasno, pod ikonką albo nad nią */
export function miejsceDymka(
  znak: Ramka,
  panel: Ramka,
  dymek: {w: number; h: number},
  okno: {w: number; h: number}
): {left: number; top: number; obok: boolean} {
  const naDole = Math.max(KRAWEDZ, okno.h - KRAWEDZ - dymek.h)
  const obok = panel.left - ODSTEP - dymek.w
  if (obok >= KRAWEDZ) return {left: obok, top: wGranicach((znak.top + znak.bottom) / 2 - 36, KRAWEDZ, naDole), obok: true}
  const pod = znak.bottom + ODSTEP
  const nad = znak.top - ODSTEP - dymek.h
  const zmiesciSie = pod + dymek.h <= Math.min(okno.h, panel.bottom) - KRAWEDZ
  return {
    left: wGranicach(znak.left, KRAWEDZ, Math.max(KRAWEDZ, okno.w - KRAWEDZ - dymek.w)),
    top: zmiesciSie ? pod : wGranicach(nad, KRAWEDZ, naDole),
    obok: false
  }
}
