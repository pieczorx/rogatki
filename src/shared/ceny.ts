import {CENA_BILETU} from './bilet.ts'
import type {LangId} from './i18n/jezyki.ts'

/** Wszystko, co kosztuje prawdziwe pieniądze. Zna to serwer, okno zakupu i regulamin, więc kwota stoi tylko tutaj. */
export type Produkt = 'baner' | 'baner-dalej' | 'bez-reklam' | 'bilet' | 'bilet-raz'
export type Waluta = 'pln' | 'eur' | 'usd'

export const WALUTY: readonly Waluta[] = ['pln', 'eur', 'usd']

/** W groszach i centach. Stripe nie przyjmuje mniej niż 2,00 zł, 0,50 EUR i 0,50 USD (docs.stripe.com/currencies). */
const MIESIAC_BANERA: Record<Waluta, number> = {pln: 500, eur: 500, usd: 500}
export const CENY: Record<Produkt, Record<Waluta, number>> = {
  /** Pierwszy miesiąc nowego banera i każdy następny */
  baner: MIESIAC_BANERA,
  'baner-dalej': MIESIAC_BANERA,
  'bez-reklam': {pln: 1999, eur: 499, usd: 499},
  /** Bilet miesięczny: odnawia się sam, aż ktoś zrezygnuje, albo jeden miesiąc i koniec */
  bilet: CENA_BILETU,
  'bilet-raz': CENA_BILETU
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

const USLUGA = {
  pl:
    'Usługa na czas określony, rozpoczęta na życzenie kupującego przed upływem 14 dni na odstąpienie od umowy. ' +
    'Kto odstąpi, płaci tylko za wykorzystany czas.',
  en:
    'A service for a fixed period, started at the buyer’s request before the 14-day cancellation period ends. ' +
    'Anyone who cancels pays only for the time already used.'
}
const ABONAMENT = {
  pl:
    'Usługa rozpoczęta na życzenie kupującego przed upływem 14 dni na odstąpienie od umowy. Kto odstąpi, płaci tylko za ' +
    'wykorzystane dni. Ta sama kwota pobiera się co miesiąc, aż do rezygnacji w grze, w panelu „Bilet miesięczny”.',
  en:
    'A service started at the buyer’s request before the 14-day cancellation period ends. Anyone who cancels in that time pays ' +
    'only for the days used. The same amount is charged every month until you cancel in the game, in the “Monthly Pass” panel.'
}

/** Co widać na stronie Stripe i na potwierdzeniu, które przychodzi mailem: nazwa, opis i zgoda zaznaczona w kasie */
export const RACHUNEK: Record<LangId, Record<Produkt, readonly [string, string, string]>> = {
  pl: {
    baner: [
      'Baner z własną grafiką, na miesiąc',
      'Miesiąc liczy się od dnia, w którym baner w grze Wykolejka zobaczą inni. Płatność jednorazowa, nic nie pobiera się samo.',
      USLUGA.pl
    ],
    'baner-dalej': [
      'Baner z własną grafiką, następny miesiąc',
      'Jeszcze miesiąc dla tego samego banera w grze Wykolejka. Płatność jednorazowa, nic nie pobiera się samo.',
      USLUGA.pl
    ],
    'bez-reklam': [
      'Wykolejka bez reklam',
      'Wyłączenie reklam w grze Wykolejka, na zawsze.',
      'Treść cyfrowa dostarczona od razu, na życzenie i za zgodą kupującego, która kończy prawo odstąpienia od umowy.'
    ],
    bilet: [
      'Bilet miesięczny do gry Wykolejka',
      'Odnawia się sam co miesiąc. Rezygnujesz w grze jednym przyciskiem i bilet działa do końca opłaconego miesiąca.',
      ABONAMENT.pl
    ],
    'bilet-raz': [
      'Bilet do gry Wykolejka na jeden miesiąc',
      'Jeden miesiąc od dnia zapłaty. Płatność jednorazowa, nic nie pobiera się samo.',
      USLUGA.pl
    ]
  },
  en: {
    baner: [
      'Banner with your own picture, one month',
      'The month starts on the day others can first see your banner in Wykolejka. A single payment: nothing renews by itself.',
      USLUGA.en
    ],
    'baner-dalej': [
      'Banner with your own picture, another month',
      'One more month for the same banner in Wykolejka. A single payment: nothing renews by itself.',
      USLUGA.en
    ],
    'bez-reklam': [
      'Wykolejka without adverts',
      'Adverts in Wykolejka switched off for good.',
      'Digital content supplied straight away at the buyer’s request and with their consent, which ends the right to cancel.'
    ],
    bilet: [
      'Wykolejka Monthly Pass',
      'Renews by itself every month. Cancel in the game with one button and the pass works until the paid month ends.',
      ABONAMENT.en
    ],
    'bilet-raz': [
      'Wykolejka Monthly Pass, one month only',
      'One month from the day you pay. A single payment: nothing renews by itself.',
      USLUGA.en
    ]
  }
}
