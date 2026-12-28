/** Terminy, za które ktoś zapłacił: liczone w polskich dniach i zawsze do końca dnia, tak jak każe kodeks cywilny */

const DAY = 24 * 60 * 60_000
const ZEGAR = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Warsaw',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23'
})

/** O ile polski zegar wyprzedza w tej chwili UTC */
function przesuniecie(at: number): number {
  const v = Object.fromEntries(ZEGAR.formatToParts(at).map(p => [p.type, Number(p.value)])) as Record<string, number>
  return Date.UTC(v.year!, v.month! - 1, v.day, v.hour, v.minute, v.second) - Math.floor(at / 1000) * 1000
}

/** Data, której pola UTC mówią polski czas */
const poPolsku = (at: number): Date => new Date(at + przesuniecie(at))

/** Ostatnia chwila polskiego dnia; `day` spoza miesiąca przechodzi na sąsiedni */
function koniecDnia(year: number, month: number, day: number): number {
  const midnight = Date.UTC(year, month, day + 1)
  // Zegarki przestawia się nad ranem, więc dwie godziny wcześniej różnica jest jeszcze ta z wieczora
  return midnight - przesuniecie(midnight - DAY / 12) - 1
}

/** Koniec dnia, który `n` miesięcy później ma ten sam numer, a gdy miesiąc jest za krótki, jego ostatniego dnia */
export function zaMiesiecy(at: number, n: number): number {
  const d = poPolsku(at)
  const [year, month] = [d.getUTCFullYear(), d.getUTCMonth() + n]
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return koniecDnia(year, month, Math.min(d.getUTCDate(), last))
}

/** Koniec `n`-tego dnia po tym, w którym coś się stało */
export function zaDni(at: number, n: number): number {
  const d = poPolsku(at)
  return koniecDnia(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n)
}
