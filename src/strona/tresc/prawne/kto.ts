import {SMS_ALL, SMS_KEPT} from '../../../shared/handel.ts'
import {ORIGIN, REPO} from '../../adres.ts'
import type {Texts} from '../../typy.ts'

/** Kto odpowiada za grę i za dane. Zmiana administratora to zmiana tego wiersza; w zdaniach stoi zawsze po dwukropku. */
export const WHO: Texts = {en: 'the author of the game, pieczorx on GitHub', pl: 'autor gry, konto pieczorx na GitHubie'}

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
  zgloszenia: ISSUES,
  repo: REPO,
  strona: ORIGIN.replace('https://', ''),
  logi: LOGS[lang],
  'sms-rozmowa': String(SMS_KEPT),
  'sms-razem': String(SMS_ALL)
})
