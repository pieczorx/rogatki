import {zapiszZgode} from '../reklamy.ts'

/**
 * Jedyne miejsce, które wczytuje cokolwiek od Google. Woła się je dopiero po zgodzie, a okno zgody z certyfikatem
 * („Prywatność i wiadomości” w AdSense) pokazuje już sam skrypt AdSense.
 */
interface GoogleFc {
  callbackQueue?: unknown[]
  showRevocationMessage?: () => void
}
interface Tcf {
  gdprApplies?: boolean
  eventStatus?: string
  purpose?: {consents?: Record<string, boolean>}
}
declare global {
  interface Window {
    adsbygoogle?: unknown[]
    googlefc?: GoogleFc
    __tcfapi?: (command: string, version: number, done: (data: Tcf, ok: boolean) => void) => void
  }
}

export interface Zamowienie {
  client: string
  /** Przerwy na cały ekran: najmniej sekund między nimi i czy pokazać reklamy próbne; bez tego przerw nie ma */
  przerwy?: {co: number; proba: boolean}
}

export const zapomnij = (): void => void (document.cookie = 'reklamy=; max-age=0; path=/; samesite=lax')

const kolejka = (): unknown[] => {
  const fc = (window.googlefc ??= {})
  return (fc.callbackQueue ??= [])
}

/** W Europie nie wolno zapisać niczego bez zgody na cel pierwszy: „przechowywanie informacji na urządzeniu” */
export const odmowa = (d: Tcf): boolean =>
  d.gdprApplies === true && (d.eventStatus === 'useractioncomplete' || d.eventStatus === 'tcloaded') && d.purpose?.consents?.[1] !== true

/** Mówi, gdy ktoś odmówi w oknie Google. Taka odmowa znaczy tyle samo co nasza: od tej chwili reklam nie ma. */
export function pilnujZgody(ponow: boolean, gdyOdmowa: () => void): void {
  kolejka().push({
    CONSENT_API_READY: () => {
      if (!ponow) return
      // Google pamięta poprzednią odpowiedź i samo drugi raz nie zapyta
      zapiszZgode('tak')
      window.googlefc?.showRevocationMessage?.()
    }
  })
  kolejka().push({
    CONSENT_DATA_READY: () =>
      window.__tcfapi?.('addEventListener', 2, (data, ok) => {
        if (ok && odmowa(data)) gdyOdmowa()
      })
  })
}

/** Okno Google z wyborem, jeszcze raz; false, gdy Google nie jest wczytane */
export function zapytajJeszczeRaz(): boolean {
  const show = window.googlefc?.showRevocationMessage
  if (!show) return false
  kolejka().push(show)
  return true
}

/** Do prób na localhost podstawia się tu atrapę, żeby nie zaczepiać Google. Wersja na serwer nie słucha tej zmiennej, nawet ustawionej. */
const SKRYPT: string =
  (import.meta.env.DEV && import.meta.env.VITE_SKRYPT_REKLAM) || 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'

/** Spełnia się, gdy skrypt już działa, a odrzuca, gdy zatrzymał go bloker albo sieć */
export function wczytajGoogle(z: Zamowienie): Promise<void> {
  window.adsbygoogle ??= []
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.async = true
    s.crossOrigin = 'anonymous'
    s.src = `${SKRYPT}?client=${z.client}`
    s.dataset.adClient = z.client
    if (z.przerwy) s.dataset.adFrequencyHint = `${z.przerwy.co}s`
    // Atrybut z myślnikami pisze się wprost, bo `dataset` zapisałby go inaczej, niż czyta Google
    if (z.przerwy?.proba) s.setAttribute('data-adbreak-test', 'on')
    s.addEventListener('load', () => resolve())
    s.addEventListener('error', () => reject(new Error('Skrypt reklam się nie wczytał')))
    document.head.append(s)
  })
}

/** Prosi o reklamę do każdego `<ins class="adsbygoogle">`, który jeszcze jej nie ma */
export function zamow(ile: number): void {
  for (let i = 0; i < ile; i++) (window.adsbygoogle ??= []).push({})
}

/** Czy ta postać zapłaciła za wyłączenie reklam. Bez odpowiedzi rzuca błąd: lepiej nie zarobić, niż pokazać je komuś, kto zapłacił. */
export async function wykupione(klucz: string | null): Promise<boolean> {
  if (!klucz) return false
  const answer = await fetch('/api/reklamy', {headers: {authorization: `Bearer ${klucz}`}})
  if (!answer.ok) throw new Error(String(answer.status))
  return ((await answer.json()) as {bezReklam: boolean}).bezReklam
}
