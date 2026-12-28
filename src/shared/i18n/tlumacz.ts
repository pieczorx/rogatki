import {type LangId, language, SOURCE} from './jezyki.ts'

/**
 * Tłumaczenia w stylu gettext: kluczem jest polski napis z kodu, więc bez słownika gra po prostu mówi po polsku.
 *
 *   tr('Naprawa {koszt:zl}', {koszt: 87})                     -> Repair 87 zł
 *   tr('Za {n} {n|pole|pola|pól}', {n: 5})                    -> In 5 tiles
 *   tr('Zamek', undefined, 'w drzwiach')                      -> ten sam napis w innym znaczeniu
 *
 * Serwer nie wie, w jakim języku kto gra, więc wysyła `msg(...)`, a zdanie składa dopiero klient przez `say(...)`.
 */
export type Param = string | number | Said
export type Params = Readonly<Record<string, Param>>
/** Zdanie, które przetłumaczy odbiorca. Zwykły tekst w parametrze to nazwa własna i zostaje, jaki jest. */
export interface Said {
  t: string
  p?: Params
  /** Znaczenie, gdy ten sam napis tłumaczy się na dwa sposoby */
  c?: string
}
export type Msg = string | Said
export type Dict = Readonly<Record<string, string>>

export const msg = (t: string, p?: Params, c?: string): Said => ({t, ...(p && {p}), ...(c && {c})})
/** Klucz słownika dla napisu z podanym znaczeniem */
export const keyOf = (text: string, context?: string): string => (context ? `${text}##${context}` : text)

const dicts = new Map<LangId, Dict>()
export const install = (lang: LangId, dict: Dict): void => void dicts.set(lang, dict)

const numbers = new Map<LangId, Intl.NumberFormat>()
export function number(lang: LangId, n: number): string {
  let format = numbers.get(lang)
  if (!format) numbers.set(lang, (format = new Intl.NumberFormat(language(lang).locale, {maximumFractionDigits: 1, useGrouping: 'always'})))
  return format.format(n)
}
export const money = (lang: LangId, n: number): string => `${number(lang, Math.round(n))} zł`

const rules = new Map<LangId, Intl.PluralRules>()
/** Która z podanych form pasuje do liczby */
export function plural(lang: LangId, n: number, forms: readonly string[]): string {
  let rule = rules.get(lang)
  if (!rule) rules.set(lang, (rule = new Intl.PluralRules(language(lang).locale)))
  const at = language(lang).plurals.indexOf(rule.select(n))
  return forms[at] ?? forms.at(-1) ?? ''
}

const HOLE = /\{(\w+)(?::(\w+))?((?:\|[^|{}]*)*)\}/g

export function translate(lang: LangId, text: string, params?: Params, context?: string): string {
  const dict = dicts.get(lang)
  const found = dict?.[keyOf(text, context)] ?? dict?.[text]
  if (!params) return found ?? text
  // Zdanie bez tłumaczenia zostaje polskie, więc odmienia się po polsku
  const forms = found === undefined ? SOURCE : lang
  return (found ?? text).replace(HOLE, (hole, name: string, format: string | undefined, list: string) => {
    const value = params[name]
    if (value === undefined) return hole
    if (list) return plural(forms, Number(value), list.slice(1).split('|'))
    if (typeof value === 'object') return translate(lang, value.t, value.p, value.c)
    if (typeof value === 'string') return value
    return format === 'zl' ? money(lang, value) : number(lang, value)
  })
}

// --- Język, w którym mówi ta karta przeglądarki ---

let current: LangId = SOURCE
export const setLang = (lang: LangId): void => void (current = lang)
export const lang = (): LangId => current
export const locale = (): string => language(current).locale

export const tr = (text: string, params?: Params, context?: string): string => translate(current, text, params, context)
/** Zdanie z serwera */
export const say = (m: Msg): string => (typeof m === 'string' ? translate(current, m) : translate(current, m.t, m.p, m.c))
