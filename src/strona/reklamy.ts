import {ZGODA_DNI} from '../shared/analityka.ts'
import type {LangId} from '../shared/i18n/jezyki.ts'
import {oknoZgody, ZGODA} from './zgoda.ts'

/**
 * Odpowiedź na pytanie o reklamy Google. Pamięta ją cookie, a nie pamięć przeglądarki, bo już przy wysyłaniu strony
 * serwer musi wiedzieć, czy wpuścić na nią cudze skrypty. Samo pytanie jest w `zgoda.ts`, razem ze statystykami.
 */
export const COOKIE_REKLAM = 'reklamy'

/**
 * tak = zgoda; ponow = zgoda po zmianie zdania, więc Google ma zapytać o szczegóły jeszcze raz;
 * nie = odmowa; brak = reklamy wykupione
 */
const ZGODY = ['tak', 'ponow', 'nie', 'brak'] as const
export type Zgoda = (typeof ZGODY)[number]

export function zgodaZ(cookies: string | undefined): Zgoda | null {
  const value = /(?:^|;\s*)reklamy=([a-z]+)/.exec(cookies ?? '')?.[1]
  return ZGODY.find(z => z === value) ?? null
}
export const pozwala = (z: Zgoda | null): boolean => z === 'tak' || z === 'ponow'

/** Po roku pytamy od nowa; wykupione też tyle leży, a i tak pilnuje go serwer */
export const cookieZgody = (z: Zgoda): string => `${COOKIE_REKLAM}=${z}; max-age=${ZGODA_DNI * 86_400}; path=/; samesite=lax`

/** Zapisuje odpowiedź w przeglądarce. Kto wycofuje zgodę, ten pozbywa się też plików, które Google zdążyło tu zostawić. */
export function zapiszZgode(z: Zgoda): void {
  document.cookie = cookieZgody(z)
  if (pozwala(z)) return
  for (const name of ['__gads', '__gpi', '__eoi', 'FCCDCF', 'FCNEC'])
    for (const domain of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; max-age=0; path=/${domain}`
}

/** Google pozwala podpisać reklamy tylko tak: żadnych „polecamy” ani „wesprzyj nas” */
export const PODPIS: Record<LangId, string> = {en: 'Advertisements', pl: 'Reklamy'}
/** Leży w miejscu, na które Google nie przysłało reklamy, żeby nie było pustej ramki, a strona nie skoczyła */
const SPOZNIONA: Record<LangId, string> = {
  en: 'An advert was due here. It has been delayed, like most things on rails.',
  pl: 'Tu miała stać reklama. Jest opóźniona, jak wszystko na torach.'
}

/** Z czyjego konta idą reklamy; null = na tym serwerze ich nie ma */
export interface Wydawca {
  /** „ca-pub-…” */
  client: string
  /** Numer jednostki na strony z treścią; bez niego strony zostają puste */
  strona: string | null
  /** Czy jest co pokazać w samej grze: pasek obok świata albo przerwy */
  gra: boolean
}

export type WstawkaReklam = 'reklama' | 'zgoda' | 'zmien-zgode' | 'reklamy-gra'
/** Kawałki stron, które zależą od zgody. `reklamy-gra` nic nie wstawia: mówi serwerowi, że to dokument z grą. */
export const WSTAWKI_REKLAM: ReadonlySet<string> = new Set(['reklama', 'zgoda', 'zmien-zgode', 'reklamy-gra'] satisfies WstawkaReklam[])

/** `cookies` to adres strony o plikach cookie */
export function wstawkiReklam(
  lang: LangId,
  zgoda: Zgoda | null,
  wydawca: Wydawca | null,
  cookies: string
): Partial<Record<WstawkaReklam, string>> {
  // Kto zapłacił za brak reklam, ten nie ma już o czym w ich sprawie decydować
  const sa = wydawca !== null && zgoda !== 'brak' && (wydawca.strona !== null || wydawca.gra)
  const out: Partial<Record<WstawkaReklam, string>> = {
    'zmien-zgode': `<button type="button" data-zmien-zgode>${ZGODA[lang].zmien}</button>`,
    zgoda: oknoZgody(lang, sa ? (zgoda === null ? 'pytaj' : 'znane') : null, cookies)
  }
  if (wydawca?.strona && pozwala(zgoda))
    out.reklama = `<aside class="ogloszenie" aria-label="${PODPIS[lang]}" data-ogloszenie>
      <p>${PODPIS[lang]}</p>
      <div><span>${SPOZNIONA[lang]}</span><ins class="adsbygoogle" data-ad-client="${wydawca.client}" data-ad-slot="${wydawca.strona}"></ins></div>
    </aside>`
  return out
}
