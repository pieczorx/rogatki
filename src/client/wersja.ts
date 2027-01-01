/** Znacznik tego zbudowania gry. Wstawia go vite.config.ts, a serwer ma ten sam w dist/wersja.txt; w wersji roboczej jest pusty. */
declare const __WERSJA__: string
export const WERSJA = __WERSJA__

const KLUCZ = 'wykolejka-nowa-wersja'
const CHWILA = 60_000
const niedawno = (): boolean => Date.now() - Number(sessionStorage.getItem(KLUCZ) ?? 0) < CHWILA

/** Po wdrożeniu stara karta sama bierze nową grę. Drugi raz z rzędu już nie, bo strona kręciłaby się w kółko. */
export function wezNowa(): void {
  try {
    if (niedawno()) return
    sessionStorage.setItem(KLUCZ, String(Date.now()))
  } catch {
    return
  }
  location.reload()
}

/** Kto grał przed odświeżeniem, wraca prosto do gry, bez ekranu startowego */
export function wracaPoNowej(): boolean {
  try {
    return niedawno()
  } catch {
    return false
  }
}
