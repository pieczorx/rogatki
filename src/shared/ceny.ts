import type {LangId} from './i18n/jezyki.ts'

/** Wszystko, co kosztuje prawdziwe pieniądze. Zna to serwer, okno zakupu i regulamin, więc kwota stoi tylko tutaj. */
export type Produkt = 'baner' | 'bez-reklam'
export type Waluta = 'pln' | 'eur' | 'usd'

export const WALUTY: readonly Waluta[] = ['pln', 'eur', 'usd']

/** W groszach i centach. Stripe nie przyjmuje mniej niż 2,00 zł, 0,50 EUR i 0,50 USD (docs.stripe.com/currencies). */
export const CENY: Record<Produkt, Record<Waluta, number>> = {
  baner: {pln: 200, eur: 100, usd: 100},
  'bez-reklam': {pln: 1999, eur: 499, usd: 499}
}

export const jestProduktem = (v: unknown): v is Produkt => typeof v === 'string' && Object.hasOwn(CENY, v)
export const jestWaluta = (v: unknown): v is Waluta => WALUTY.includes(v as Waluta)

/** „2,00 zł” albo „€1.00”, tak jak pisze się to w podanym języku */
export const kwotaTekstem = (grosze: number, waluta: Waluta, locale: string): string =>
  new Intl.NumberFormat(locale, {style: 'currency', currency: waluta.toUpperCase(), currencyDisplay: 'narrowSymbol'}).format(grosze / 100)

const EURO = new Set(
  (
    'ad al am at ax ba be bg by ch cy cz de dk ee es fi fo fr gb ge gf gg gi gl gp gr hr hu ie im is it je li lt lu lv ' +
    'mc md me mk mq mt nl no pm pt re ro rs se si sj sk sm ua va xk yt'
  ).split(' ')
)

/** W czym płaci się w tym kraju; reszta świata dostaje dolary i może to zmienić */
export const walutaKraju = (kraj: string): Waluta => (kraj === 'pl' ? 'pln' : EURO.has(kraj) ? 'eur' : 'usd')

/** Co widać na stronie Stripe i na potwierdzeniu, które przychodzi mailem */
export const RACHUNEK: Record<LangId, Record<Produkt, readonly [string, string]> & {agreed: string}> = {
  pl: {
    baner: ['Baner z własną grafiką', 'Jeden baner w grze Rogatki, na zawsze. Zawiśnie dla wszystkich, gdy go zatwierdzimy.'],
    'bez-reklam': ['Rogatki bez reklam', 'Wyłączenie reklam w grze Rogatki, na zawsze.'],
    agreed: 'Treść cyfrowa dostarczona od razu, na życzenie i za zgodą kupującego, która kończy prawo odstąpienia od umowy.'
  },
  en: {
    baner: ['Banner with your own picture', 'One banner in Rogatki, yours for good. Everyone sees it once we approve it.'],
    'bez-reklam': ['Rogatki without adverts', 'Adverts in Rogatki switched off for good.'],
    agreed: 'Digital content supplied straight away at the buyer’s request and with their consent, which ends the right to cancel.'
  }
}
