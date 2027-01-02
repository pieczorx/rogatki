import {TOWN_RANKS, townRank} from '../../shared/balance.ts'
import {lang, locale, money, type Msg, number, say, tr} from '../../shared/i18n/tlumacz.ts'
import type {TrainStatus} from '../../shared/protocol.ts'
import type {Layer} from '../../shared/rail.ts'
import {PERSON_TALL} from '../../shared/skala.ts'

/** Odmiana przez liczby: 1 osoba, 2 osoby, 5 osób. W słowniku kluczem są wszystkie formy naraz: `{n|osoba|osoby|osób}`. */
export const odmien = (n: number, jeden: string, kilka: string, wiele: string): string => tr(`{n|${jeden}|${kilka}|${wiele}}`, {n})
/** To samo z liczbą; klucz w słowniku to `{n} {n|osoba|osoby|osób}` */
export const ile = (n: number, jeden: string, kilka: string, wiele: string): string =>
  tr(`{n} {n|${jeden}|${kilka}|${wiele}}`, {n: Math.round(n)})

export const liczba = (n: number): string => number(lang(), Math.round(n))
export const zl = (n: number): string => money(lang(), n)
/** Kwota do przycisku. Miliony i miliardy skracamy, bo w bilecie nie ma na nie miejsca. */
export const kwota = (n: number): string =>
  n >= 999_950_000 ? tr('{n} mld zł', {n: n / 1_000_000_000}) : n >= 10_000_000 ? tr('{n} mln zł', {n: n / 1_000_000}) : zl(n)

export const ileCzasu = (ms: number): string =>
  ms >= 90_000 ? tr('{n} min', {n: Math.round(ms / 60_000)}) : tr('{n} s', {n: Math.max(1, Math.round(ms / 1000))})

/** Zdanie samo na tabliczce albo w dymku nie potrzebuje kropki, a te z serwera bywają z nią i bez niej */
export const zdanie = (m: Msg): string => say(m).replace(/(?<!\.)\.$/, '')
/** Nad mapą mieści się jedno zdanie, a rada z drugiego jest w panelu. Kropka po skrócie, jak w „ul. Długa”, zdania nie kończy. */
export const pierwszeZdanie = (text: string): string => text.split(/(?<=\p{L}{4}|\d)\.\s+(?=\p{Lu})/u)[0]!.replace(/(?<!\.)\.$/, '')

/** Pociąg i statek: 14 pól na sekundę to 140 km/h. Auta mają swój licznik w `shared/licznik.ts`. */
export const naKmh = (speed: number): number => Math.round((speed * 10) / 5) * 5

export const STATUS: Record<TrainStatus, {tekst: string; ton: 'dobrze' | 'stoi' | 'zle'}> = {
  jazda: {tekst: tr('W drodze'), ton: 'dobrze'},
  stacja: {tekst: tr('Stoi na przystanku'), ton: 'stoi'},
  postoj: {tekst: tr('Stoi w polu'), ton: 'stoi'},
  bocznica: {tekst: tr('Na bocznicy'), ton: 'stoi'},
  zderzenie: {tekst: tr('Po zderzeniu'), ton: 'zle'},
  'brak-trasy': {tekst: tr('Nie ma dokąd jechać'), ton: 'zle'},
  'brak-pradu': {tekst: tr('Brakuje drutu'), ton: 'zle'},
  czerwone: {tekst: tr('Czeka na zielone'), ton: 'stoi'},
  wykolejony: {tekst: tr('Leży i czeka na dźwig'), ton: 'zle'},
  garaz: {tekst: tr('W garażu'), ton: 'stoi'}
}

/** Statek nie stoi w polu, a autobus na bocznicy */
const INACZEJ: Partial<Record<Layer, Partial<Record<TrainStatus, string>>>> = {
  woda: {
    stacja: tr('Przy pomoście'),
    postoj: tr('Na kotwicy'),
    bocznica: tr('Czeka na redzie'),
    czerwone: tr('Czeka na wolną wodę'),
    'brak-trasy': tr('Nie ma dokąd płynąć')
  },
  bus: {postoj: tr('Stoi na ulicy'), bocznica: tr('Czeka na poboczu')},
  tram: {postoj: tr('Stoi na trasie')}
}
export const stanPojazdu = (status: TrainStatus, layer: Layer): string => INACZEJ[layer]?.[status] ?? STATUS[status].tekst

export const rangaMiasta = (ludnosc: number): string => tr(TOWN_RANKS[townRank(ludnosc)]![1])
/** Próg następnej rangi albo null, gdy większej nie ma */
export function nastepnaRanga(ludnosc: number): {prog: number; nazwa: string; od: number} | null {
  const r = townRank(ludnosc)
  const next = TOWN_RANKS[r + 1]
  return next ? {prog: next[0], nazwa: tr(next[1]), od: TOWN_RANKS[r]![0]} : null
}

/** W dopełniaczu, do zdań „do miasteczka brakuje 30 osób”. Kluczem jest nazwa z `nastepnaRanga`, czyli już przetłumaczona. */
export const DO_RANGI: Record<string, string> = {
  [tr('wieś')]: tr('wsi', undefined, 'do'),
  [tr('miasteczko')]: tr('miasteczka', undefined, 'do'),
  [tr('miasto')]: tr('miasta', undefined, 'do'),
  [tr('duże miasto')]: tr('dużego miasta', undefined, 'do'),
  [tr('metropolia')]: tr('metropolii', undefined, 'do')
}

/** Głębokość albo zanurzenie: 1,5 m */
export const glebokoOf = (m: number): string => `${m.toLocaleString(locale(), {maximumFractionDigits: 1})} m`
/** Wysokość nad wodą, licząc człowieka za metr siedemdziesiąt pięć */
export const wysokoOf = (pola: number): string => glebokoOf((pola / PERSON_TALL) * 1.75)

/** Pole ma na oko dziesięć metrów. To jedna miara drogi na całym ekranie: w polach liczy się tylko to, co się buduje. */
export const odleglosc = (pola: number): string =>
  (pola < 100
    ? tr('{n} m', {n: Math.round(pola) * 10})
    : tr('{n} km', {n: pola < 1000 ? Math.round(pola / 10) / 10 : Math.round(pola / 100)})
  ).replace(' ', '\u00a0')
export const stad = (pola: number): string => (pola < 2 ? tr('tuż obok') : tr('{ile} stąd', {ile: odleglosc(pola)}))

/** Kąt dla ikony `strzalka`, która na rysunku pokazuje północ */
export const kat = (dx: number, dy: number): number => (Math.atan2(dx, -dy) * 180) / Math.PI

const ZEGAR = new Intl.DateTimeFormat(locale(), {hour: 'numeric', minute: '2-digit', timeZone: 'UTC'})
export const godzina = (h: number): string => ZEGAR.format(Math.floor((h * 60) / 5) * 5 * 60_000)
