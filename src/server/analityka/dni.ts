/** Doby liczy się tak, jak żyją gracze: od północy do północy w Warszawie. Numer doby to liczba dni od 1970 roku. */

export const DOBA = 86_400_000
const ZEGAR = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Warsaw',
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})

/** O ile warszawski zegar wyprzedza teraz czas uniwersalny */
function przesuniecie(czas: number): number {
  const p = Object.fromEntries(ZEGAR.formatToParts(czas).map(one => [one.type, Number(one.value)]))
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute, p.second) - Math.floor(czas / 1000) * 1000
}

/** Ostatnia doba, o którą pytano: w jednej paczce prawie wszystko jest z tej samej */
let znana = {od: 1, do: 0, dzien: 0}

/** Kiedy zaczyna się doba o tym numerze. W dniu zmiany czasu północ jest jeszcze w starym. */
export function polnoc(dzien: number): number {
  const srodek = dzien * DOBA
  const proba = srodek - przesuniecie(srodek)
  return srodek - przesuniecie(proba)
}

export function dzienZ(czas: number): number {
  if (czas >= znana.od && czas < znana.do) return znana.dzien
  const dzien = Math.floor((czas + przesuniecie(czas)) / DOBA)
  znana = {od: polnoc(dzien), do: polnoc(dzien + 1), dzien}
  return dzien
}

/** `2026-12-31` */
export const data = (dzien: number): string => new Date(dzien * DOBA).toISOString().slice(0, 10)
/** Z powrotem; null, gdy to nie jest data */
export function zDaty(text: string | null): number | null {
  if (!text || !/^\d{4}-\d\d-\d\d$/.test(text)) return null
  const czas = Date.parse(`${text}T00:00:00Z`)
  return Number.isFinite(czas) && new Date(czas).toISOString().startsWith(text) ? czas / DOBA : null
}
