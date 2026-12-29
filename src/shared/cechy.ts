/**
 * Dodatki autobusów i trolejbusów: to, czym jeden różni się od drugiego poza tabelką. Każdy naprawdę coś robi, a liczby są
 * tutaj, żeby sklep mówił dokładnie to samo, co liczy serwer.
 */

export type Cecha = 'pietrowy' | 'nocny' | 'szkolny' | 'tlok' | 'maly' | 'gorski' | 'daleki' | 'wesoly' | 'zastepczy' | 'niska' | 'szczudla'

/** Od której i do której; noc przechodzi przez północ */
export const NOC = {od: 21, do: 5} as const
export const RANO = {od: 6, do: 9} as const
/** Od tylu pól jazda jest daleka */
export const DALEKO = 60
/** Tyle pól od stacji kolejowej autobus jeszcze ją zastępuje */
export const PRZY_KOLEI = 8

export const CECHY: Record<Cecha, {nazwa: string; opis: string}> = {
  pietrowy: {nazwa: 'Dla turystów', opis: 'Turyści płacą za bilet o połowę więcej, bo jest co fotografować.'},
  nocny: {nazwa: 'Nocny', opis: 'Od 21 do 5 bilety droższe o 60%, a w dzień tańsze o 10%.'},
  szkolny: {nazwa: 'Szkolny', opis: 'Od 6 do 9 wozi dzieci i zarabia o 80% więcej, a potem o 10% mniej.'},
  tlok: {nazwa: 'Na tłok', opis: 'Drzwi jest więcej, więc tłum wsiada dwa razy szybciej.'},
  maly: {nazwa: 'Wjedzie wszędzie', opis: 'Na polnej drodze i na kocich łbach jedzie o 40% szybciej niż inne autobusy.'},
  gorski: {nazwa: 'Na każdą pogodę', opis: 'Śnieg, deszcz i mgła go nie zwalniają.'},
  daleki: {nazwa: 'Dalekobieżny', opis: 'Bilety na trasy dłuższe niż 60 pól droższe o 25%.'},
  wesoly: {nazwa: 'Wesoły', opis: 'Nie stoi na przystanku ani chwili dłużej, niż trzeba.'},
  zastepczy: {nazwa: 'Zastępczy', opis: 'Przy stacji kolejowej zabiera ludzi z odwołanych pociągów: bilety droższe o 40%.'},
  niska: {nazwa: 'Niska podłoga', opis: 'Wsiada się o połowę szybciej, także z wózkiem i z rowerem.'},
  szczudla: {nazwa: 'Nad jezdnią', opis: 'Auta przejeżdżają pod nim, więc nie przeszkadza mu żadne źle zaparkowane.'}
}

const wGodzinach = (hour: number, {od, do: end}: {od: number; do: number}): boolean =>
  od < end ? hour >= od && hour < end : hour >= od || hour < end

export interface Przejazd {
  /** Godzina na zegarze świata, 0-24 */
  hour: number
  /** Ile pól ma trasa pasażera */
  far: number
  turysta: boolean
  /** Czy wsiadał albo wysiada koło stacji kolejowej */
  kolej: boolean
}

/** Ile razy droższy jest bilet dzięki dodatkom */
export function mnoznikBiletu(cechy: readonly Cecha[] | undefined, {hour, far, turysta, kolej}: Przejazd): number {
  let out = 1
  for (const c of cechy ?? []) {
    if (c === 'pietrowy' && turysta) out *= 1.5
    else if (c === 'nocny') out *= wGodzinach(hour, NOC) ? 1.6 : 0.9
    else if (c === 'szkolny') out *= wGodzinach(hour, RANO) ? 1.8 : 0.9
    else if (c === 'daleki' && far > DALEKO) out *= 1.25
    else if (c === 'zastepczy' && kolej) out *= 1.4
  }
  return out
}

/** Ile razy szybciej się wsiada */
export const drzwi = (cechy: readonly Cecha[] | undefined): number =>
  (cechy?.includes('tlok') ? 2 : 1) * (cechy?.includes('niska') ? 1.5 : 1)

/** Autobus nie czeka z otwartymi drzwiami dłużej niż tyle milisekund ponad samo wsiadanie */
export const postojMs = (cechy: readonly Cecha[] | undefined): number => (cechy?.includes('wesoly') ? 500 : 1800)

/** Na kiepskiej drodze mały autobus zyskuje, a na dobrej nikt nie widzi różnicy */
export const WERTEPY = 4.5
export const poWertepach = (cechy: readonly Cecha[] | undefined, limit: number): number =>
  cechy?.includes('maly') && limit <= WERTEPY ? Math.min(6, limit * 1.4) : limit
