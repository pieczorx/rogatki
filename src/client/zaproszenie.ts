import {gameIn} from './jezyk.ts'
import {lang, tr} from '../shared/i18n/tlumacz.ts'
import {toast, ui} from './state.ts'

/** Link od znajomego: `?od=7`. Nowa osoba zaczyna wtedy niedaleko niego, a kto już gra, ten zostaje u siebie. */
const POLE = 'od'

export function odKogo(): number | undefined {
  const nr = Number(new URLSearchParams(location.search).get(POLE))
  return Number.isInteger(nr) && nr > 0 ? nr : undefined
}

export function linkZaproszenia(): string {
  const url = new URL(gameIn(lang()), location.origin)
  url.search = ''
  url.searchParams.set(POLE, String(ui.me?.id ?? ''))
  return url.href
}

/** Kopiuje link; bez zgody na schowek oddaje fałsz, a panel pokazuje go do przepisania */
export async function kopiujLink(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(linkZaproszenia())
  } catch {
    return false
  }
  toast(tr('Link skopiowany. Wyślij go znajomym.'), 'dobrze')
  return true
}
