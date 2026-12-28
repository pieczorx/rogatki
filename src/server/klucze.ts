/**
 * Klucze do cudzych usług, tylko z otoczenia serwera (plik .env obok compose.yml). Bez klucza dana rzecz znika z gry,
 * a reszta działa dalej. Nigdy nie trafiają do przeglądarki ani do dziennika.
 */
const env = (name: string): string | null => process.env[name]?.trim() || null

export const KLUCZE = {
  stripe: env('STRIPE_SECRET_KEY'),
  stripeWebhook: env('STRIPE_WEBHOOK_SECRET'),
  /** Inny adres niż prawdziwy tylko w testach, z udawanym Stripe */
  stripeApi: env('STRIPE_API') ?? 'https://api.stripe.com',
  resend: env('RESEND_API_KEY'),
  /** Nadawca listów, na przykład „Rogatki <gra@rogatki.apkeo.pl>” */
  mail: env('MAIL_FROM'),
  googleId: env('GOOGLE_CLIENT_ID'),
  googleSecret: env('GOOGLE_CLIENT_SECRET'),
  facebookId: env('FACEBOOK_APP_ID'),
  facebookSecret: env('FACEBOOK_APP_SECRET'),
  /** Numer wydawcy AdSense, „ca-pub-…”; jest jawny, bo i tak widać go na stronie */
  adsense: env('ADSENSE_CLIENT'),
  /** Hasło do panelu, w którym zatwierdza się banery */
  admin: env('ADMIN_KLUCZ')
} as const

/** Adres gry widziany z zewnątrz, do powrotów z logowania i z kasy */
export const ORIGIN = env('ADRES') ?? `http://localhost:${process.env.VITE_PORT ?? process.env.SERVER_PORT ?? 4701}`
