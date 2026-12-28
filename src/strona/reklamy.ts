import type {LangId} from '../shared/i18n/jezyki.ts'

/**
 * Odpowiedź na pytanie o reklamy Google. Pamięta ją cookie, a nie pamięć przeglądarki, bo już przy wysyłaniu strony
 * serwer musi wiedzieć, czy wpuścić na nią cudze skrypty.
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

/** Po pół roku pytamy od nowa, jak radzą urzędy; wykupione zostaje dłużej, a i tak pilnuje go serwer */
export const cookieZgody = (z: Zgoda): string =>
  `${COOKIE_REKLAM}=${z}; max-age=${z === 'brak' ? 31_536_000 : 15_552_000}; path=/; samesite=lax`

/** Zapisuje odpowiedź w przeglądarce. Kto wycofuje zgodę, ten pozbywa się też plików, które Google zdążyło tu zostawić. */
export function zapiszZgode(z: Zgoda): void {
  document.cookie = cookieZgody(z)
  if (pozwala(z)) return
  for (const name of ['__gads', '__gpi', '__eoi', 'FCCDCF', 'FCNEC'])
    for (const domain of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; max-age=0; path=/${domain}`
}

export interface Pytanie {
  tytul: string
  tresc: string
  tak: string
  nie: string
  zmien: string
  wiecej: string
}

/** To samo pytanie widać na stronach i przed wejściem do gry */
export const PYTANIE: Record<LangId, Pytanie> = {
  en: {
    tytul: 'May Google show adverts here?',
    tresc:
      'Adverts pay for the server. If you agree, Google will save cookies and may match adverts to you; it will ask about the details itself. If you decline, not a single Google script loads and the game stays exactly the same. Under 16? Please decline.',
    tak: 'Yes, show adverts',
    nie: 'No Google adverts',
    zmien: 'Change advert consent',
    wiecej: 'What gets saved'
  },
  pl: {
    tytul: 'Czy Google może tu pokazywać reklamy?',
    tresc:
      'Reklamy płacą za serwer. Po zgodzie Google zapisze pliki cookie i może dobierać reklamy do ciebie, a o szczegóły zapyta samo. Po odmowie nie wczyta się ani jeden skrypt Google, a gra zostanie taka sama. Masz mniej niż 16 lat? Wybierz odmowę.',
    tak: 'Zgoda na reklamy',
    nie: 'Bez reklam Google',
    zmien: 'Zmień zgodę na reklamy',
    wiecej: 'Co się zapisuje'
  }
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
  /** Reklamy próbne, za które nikt nie płaci i w które wolno klikać */
  proba: boolean
}

export type WstawkaReklam = 'reklama' | 'zgoda' | 'zmien-zgode' | 'reklamy-gra'
/** Kawałki stron, które zależą od zgody. `reklamy-gra` nic nie wstawia: mówi serwerowi, że to dokument z grą. */
export const WSTAWKI_REKLAM: ReadonlySet<string> = new Set(['reklama', 'zgoda', 'zmien-zgode', 'reklamy-gra'] satisfies WstawkaReklam[])

/** `cookies` to adres strony o plikach cookie, a `miejsce` mówi, czy strona ma gdzie pokazać reklamę */
export function wstawkiReklam(
  lang: LangId,
  zgoda: Zgoda | null,
  wydawca: Wydawca | null,
  cookies: string,
  miejsce: boolean
): Partial<Record<WstawkaReklam, string>> {
  // Kto zapłacił, ten nie ma już o czym decydować
  if (!wydawca || zgoda === 'brak' || (!wydawca.strona && !wydawca.gra)) return {}
  const t = PYTANIE[lang]
  // O zgodę pytamy tylko tam, gdzie od niej coś zależy; gdzie indziej okno czeka na odnośnik w stopce
  const pyta = miejsce && wydawca.strona !== null && zgoda === null
  const out: Partial<Record<WstawkaReklam, string>> = {
    'zmien-zgode': `<button type="button" data-zmien-zgode>${t.zmien}</button>`,
    zgoda: `<aside class="zgoda" role="dialog" aria-labelledby="zgoda-tytul" data-zgoda${pyta ? ' data-pyta' : ''} hidden>
      <p id="zgoda-tytul"><b>${t.tytul}</b></p>
      <p>${t.tresc} <a href="${cookies}#reklamy">${t.wiecej}</a></p>
      <div><button type="button" class="guzik cichy" data-odpowiedz="nie">${t.nie}</button><button type="button" class="guzik cichy" data-odpowiedz="tak">${t.tak}</button></div>
    </aside>`
  }
  if (pozwala(zgoda) && wydawca.strona)
    out.reklama = `<aside class="ogloszenie" aria-label="${PODPIS[lang]}" data-ogloszenie>
      <p>${PODPIS[lang]}</p>
      <div><span>${SPOZNIONA[lang]}</span><ins class="adsbygoogle" data-ad-client="${wydawca.client}" data-ad-slot="${wydawca.strona}"${wydawca.proba ? ' data-adtest="on"' : ''}></ins></div>
    </aside>`
  return out
}
