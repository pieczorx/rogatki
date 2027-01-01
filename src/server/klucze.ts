import type {Wydawca} from '../strona/reklamy.ts'

import {SELLER} from '../strona/tresc/prawne/kto.ts'

/**
 * Klucze do cudzych usług, tylko z otoczenia serwera (plik .env obok compose.yml). Bez klucza dana rzecz znika z gry,
 * a reszta działa dalej. Nigdy nie trafiają do przeglądarki ani do dziennika.
 */
const env = (name: string): string | null => process.env[name]?.trim() || null
const only = (value: string | null, shape: RegExp): string | null => (value && shape.test(value) ? value : null)

const admin = env('ADMIN_KLUCZ')
/** Krótsze hasło da się odgadnąć, a za nim są cudze pieniądze i to, co widzą wszyscy */
const ADMIN_SHORTEST = 12
if (admin && admin.length < ADMIN_SHORTEST)
  console.warn(`ADMIN_KLUCZ jest za krótki (najmniej ${ADMIN_SHORTEST} znaków), więc panel /admin nie działa`)

const stripe = env('STRIPE_SECRET_KEY')
/** Bez sprzedawcy w regulaminie wolno tylko próbować */
const nameless = !!stripe && !SELLER && !/^[rs]k_test_/.test(stripe)
if (nameless) console.warn('Kasa nie działa: brakuje sprzedawcy (SELLER) w src/strona/tresc/prawne/kto.ts')

const adminMail = only(env('ADMIN_MAIL'), /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/)
// Bez samej wartości: dziennik czyta więcej osób niż ustawienia
if (env('ADMIN_MAIL') && !adminMail) console.warn('ADMIN_MAIL nie wygląda na adres, więc listy o banerach nie wyjdą')

export const KLUCZE = {
  stripe: nameless ? null : stripe,
  stripeWebhook: env('STRIPE_WEBHOOK_SECRET'),
  /** Inny adres niż prawdziwy tylko w testach, z udawanym Stripe */
  stripeApi: env('STRIPE_API') ?? 'https://api.stripe.com',
  resend: env('RESEND_API_KEY'),
  /** Nadawca listów, na przykład „Rogatki <gra@rogatki.apkeo.pl>” */
  mail: env('MAIL_FROM'),
  /** Dokąd idą listy o czekających banerach. Tylko tutaj: nie ma go w repozytorium, w bazie ani w dzienniku. */
  adminMail,
  googleId: env('GOOGLE_CLIENT_ID'),
  googleSecret: env('GOOGLE_CLIENT_SECRET'),
  facebookId: env('FACEBOOK_APP_ID'),
  facebookSecret: env('FACEBOOK_APP_SECRET'),
  /** Numer wydawcy AdSense, „ca-pub-…”; jest jawny, bo i tak widać go na stronie. Z literówką reklam nie ma wcale. */
  adsense: only(env('ADSENSE_CLIENT'), /^ca-pub-\d{10,20}$/),
  /** Numery jednostek z panelu AdSense: pasek obok gry i miejsca na stronach; bez numeru nie ma danego miejsca */
  adsenseGra: only(env('ADSENSE_SLOT_GRA'), /^\d{6,16}$/),
  adsenseStrona: only(env('ADSENSE_SLOT_STRONA'), /^\d{6,16}$/),
  /** Przerwy na cały ekran: dopiero gdy Google wpuści konto do H5 Games Ads, bo bez tego narusza się zasady */
  adsensePrzerwy: env('ADSENSE_PRZERWY') === 'tak',
  /** Przerwy z reklamami próbnymi. Zwykłe jednostki takiego trybu nie mają, więc zawsze są prawdziwe. */
  adsenseProba: env('ADSENSE_PROBA') === 'tak',
  /** Hasło do panelu, w którym zatwierdza się banery */
  admin: admin && admin.length >= ADMIN_SHORTEST ? admin : null
} as const

/** Do czego serwer ma komplet kluczy; o resztę nikt nie zapyta ani w grze, ani na stronie */
export const otwarte = () => {
  const google = !!(KLUCZE.googleId && KLUCZE.googleSecret)
  const facebook = !!(KLUCZE.facebookId && KLUCZE.facebookSecret)
  const mail = !!(KLUCZE.resend && KLUCZE.mail)
  const kasa = !!(KLUCZE.stripe && KLUCZE.stripeWebhook)
  // Bilet kupuje się na konto, więc sama kasa nie wystarczy. Bez jednego i drugiego wszystko w grze jest dla wszystkich.
  return {google, facebook, mail, kasa, bilet: kasa && (google || facebook || mail)}
}

/** Adres gry widziany z zewnątrz, do powrotów z logowania i z kasy */
export const ORIGIN = env('ADRES') ?? `http://localhost:${process.env.VITE_PORT ?? process.env.SERVER_PORT ?? 4701}`

/** Z czyjego konta idą reklamy; null = nie ma ich wcale */
export const WYDAWCA: Wydawca | null = KLUCZE.adsense
  ? {
      client: KLUCZE.adsense,
      strona: KLUCZE.adsenseStrona,
      gra: KLUCZE.adsenseGra !== null || KLUCZE.adsensePrzerwy
    }
  : null
