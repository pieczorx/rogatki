import {watch} from 'vue'
import {jestWaluta, type Produkt, type Waluta, walutaKraju} from '../shared/ceny.ts'
import {lang, say, tr} from '../shared/i18n/tlumacz.ts'
import {profile, secretKey} from './profile.ts'
import {openPanel, toast, ui} from './state.ts'
import {pytaj} from './uslugi.ts'

/** Co serwer wie o zakupie; rzecz jest nasza dopiero przy `zaplacone` */
export interface StanZakupu {
  status: 'czeka' | 'zaplacone' | 'spor' | 'do-zwrotu' | 'zwrot'
  product: Produkt
  ref: string | null
}

const WALUTA = 'wykolejka-waluta'

/** Otwiera kasę: co to jest, ile kosztuje i zgoda. Sama płatność jest już na stronie Stripe. */
export function kup(product: Produkt, ref?: string): void {
  openPanel({kind: 'kasa', product, ...(ref !== undefined && {what: ref})})
  policzChec(product)
}

/** Do statystyk: ilu ludzi chce kupić, ilu zatrzymuje brak konta, a ilu płaci. Niczego nie zapisuje w przeglądarce. */
export function policzChec(co: Produkt, konto = true): void {
  const headers = {authorization: `Bearer ${secretKey()}`}
  void fetch('/api/analityka/kasa', {method: 'POST', headers, body: JSON.stringify({co, konto})}).catch(() => undefined)
}

/** Ostatnio wybrana waluta, a za pierwszym razem ta z kraju gracza */
export function mojaWaluta(): Waluta {
  try {
    const saved = localStorage.getItem(WALUTA)
    if (jestWaluta(saved)) return saved
  } catch {
    // Tryb prywatny: zostaje kraj
  }
  return walutaKraju(profile.country)
}

export function zapamietajWalute(w: Waluta): void {
  try {
    localStorage.setItem(WALUTA, w)
  } catch {
    // Następnym razem zapytamy od nowa
  }
}

/** Zamawia płatność i przenosi na stronę Stripe. Wraca tylko wtedy, gdy się nie udało. */
export async function zaplac(product: Produkt, ref: string | undefined, currency: Waluta): Promise<void> {
  const body = JSON.stringify({product, ref, currency, lang: lang(), agree: true})
  const {url} = await pytaj<{url: string}>('/api/kasa/kup', {method: 'POST', body, headers: {'content-type': 'application/json'}})
  location.assign(url)
}

export const stanZakupu = (nr: string): Promise<StanZakupu> => pytaj<StanZakupu>(`/api/kasa/stan?nr=${encodeURIComponent(nr)}`)

// --- Powrót ze strony Stripe ---

const adres = new URL(location.href)
const wraca = adres.searchParams.get('kasa')
export const wracaZKasy = (): boolean => wraca !== null

if (wraca !== null) {
  // Odświeżenie strony nie ma dziękować drugi raz
  adres.searchParams.delete('kasa')
  history.replaceState(null, '', adres)
  const stop = watch(
    () => ui.phase,
    phase => {
      if (phase !== 'gra') return
      stop()
      if (/^[\w-]{36}$/.test(wraca)) openPanel({kind: 'kasa', nr: wraca})
      else toast(tr('Nic nie zapłacono. Kasa poczeka.'))
    }
  )
}

/** Powód z serwera w języku gracza */
export const powod = (error: unknown): string =>
  error instanceof TypeError ? tr('Brak połączenia z serwerem') : say(error instanceof Error ? error.message : String(error))
