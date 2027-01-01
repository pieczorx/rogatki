import {BILET_OD, ILE_NA_BILET} from '../../../shared/bilet.ts'
import {CENY, kwotaTekstem, type Produkt, WALUTY} from '../../../shared/ceny.ts'
import {language} from '../../../shared/i18n/jezyki.ts'
import {SMS_ALL, SMS_KEPT} from '../../../shared/handel.ts'
import {ZWLOKA_DNI} from '../../../shared/moj-bilet.ts'
import {ORIGIN, REPO} from '../../adres.ts'
import type {Texts} from '../../typy.ts'

/** Kto odpowiada za grę i za dane. Zmiana administratora to zmiana tego wiersza; w zdaniach stoi zawsze po dwukropku. */
export const WHO: Texts = {en: 'the author of the game, pieczorx on GitHub', pl: 'autor gry, konto pieczorx na GitHubie'}

/**
 * Kto sprzedaje bilety, banery i grę bez reklam: imię i nazwisko albo firma, adres i e-mail, a przy firmie także NIP, tak jak
 * w CEIDG. Zmianę podaje właściciel gry, w obu językach. Gdy jest tu null, kasa działa tylko z próbnymi kluczami Stripe:
 * sprzedaż bez podania sprzedawcy jest niezgodna z prawem.
 */
export const SELLER: Texts | null = {
  en: 'Apkeo - Jakub Pieczora, ul. gen. Jarosława Dąbrowskiego 103/18, 93-202 Łódź, Poland, email czesc@apkeo.pl, VAT ID PL9820382146',
  pl: 'Apkeo - Jakub Pieczora, ul. gen. Jarosława Dąbrowskiego 103/18, 93-202 Łódź, e-mail czesc@apkeo.pl, NIP 9820382146'
}
const NO_SELLER: Texts = {
  en: 'nobody yet. The seller’s name, address and email will appear here before the first sale',
  pl: 'na razie nikt. Nazwa, adres i e-mail sprzedawcy pojawią się tutaj przed pierwszą sprzedażą'
}

const price = (product: Produkt, lang: keyof Texts): string => {
  const all = WALUTY.map(w => kwotaTekstem(CENY[product][w], w, language(lang).locale))
  return `${all.slice(0, -1).join(', ')} ${lang === 'pl' ? 'albo' : 'or'} ${all.at(-1)}`
}

/** Gdzie się pisze we wszystkich sprawach */
export const ISSUES = `${REPO}/issues`

/** Tyle żyją dzienniki serwera: tak kasuje je nginx proxy manager, w którym stoi gra */
const LOGS: Texts = {
  en: 'about a month, and error logs up to three',
  pl: 'około miesiąca, a dzienniki błędów do trzech'
}

/** Wstawki w tekstach: `{kto}`, `{zgloszenia}` i liczby prosto z gry */
export const facts = (lang: keyof Texts): Readonly<Record<string, string>> => ({
  kto: WHO[lang],
  sprzedawca: (SELLER ?? NO_SELLER)[lang],
  'cena-banera': price('baner', lang),
  'cena-reklam': price('bez-reklam', lang),
  'cena-biletu': price('bilet', lang),
  'bilet-rzeczy': String(ILE_NA_BILET),
  'bilet-od': String(BILET_OD),
  'bilet-zwloka': String(ZWLOKA_DNI),
  zgloszenia: ISSUES,
  repo: REPO,
  strona: ORIGIN.replace('https://', ''),
  logi: LOGS[lang],
  'sms-rozmowa': String(SMS_KEPT),
  'sms-razem': String(SMS_ALL)
})
