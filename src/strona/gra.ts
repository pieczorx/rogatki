import type {LangId} from '../shared/i18n/jezyki.ts'
import {headOf} from './glowa.ts'
import {pages} from './render.ts'

/** Dokument gry w danym języku: ta sama aplikacja, inna głowa i `lang`, z którego gra bierze słownik */
export const gameDocument = (html: string, lang: LangId): string =>
  html.replace('<html lang="pl">', `<html lang="${lang}">`).replace('<!--glowa-->', headOf(pages, pages.get('gra')!, lang))
