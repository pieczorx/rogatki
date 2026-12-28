/**
 * Kraje i terytoria do wyboru: każdy dwuliterowy kod, który ma flagę w `public/flagi` i nazwę w `Intl.DisplayNames`.
 * Poza listą zostają flagi czegoś innego: Unii (eu), Wysp Kanaryjskich (ic) i umowne kody bez nazwy (xa, xc, xo).
 */
export const COUNTRIES: readonly string[] = (
  'ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ' +
  'ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ' +
  'ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ' +
  'ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt ' +
  'mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw ' +
  'sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz ta tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ' +
  'ua ug um us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw'
).split(' ')

const KNOWN = new Set(COUNTRIES)

/** Przyjmuje cokolwiek z sieci; pusty napis znaczy, że gracz nie mówi, skąd jest */
export function cleanCountry(value: unknown): string {
  const code = typeof value === 'string' ? value.toLowerCase() : ''
  return KNOWN.has(code) ? code : ''
}

export const flagOf = (country: string): string => `/flagi/${country}.svg`

const names = new Map<string, Intl.DisplayNames>()
/** Nazwa kraju w podanym języku, prosto z przeglądarki albo z Node */
export function countryName(country: string, locale: string, style: 'long' | 'short' = 'long'): string {
  const key = `${locale} ${style}`
  let known = names.get(key)
  if (!known) names.set(key, (known = new Intl.DisplayNames(locale, {type: 'region', style})))
  return country ? (known.of(country.toUpperCase()) ?? '') : ''
}

/** Kraj do podpowiedzi z listy języków przeglądarki: pl-PL i samo pl to Polska */
export function guessCountry(languages: readonly string[]): string {
  const found = languages
    .map(tag => {
      try {
        return cleanCountry(new Intl.Locale(tag).maximize().region)
      } catch {
        return ''
      }
    })
    .filter(Boolean)
  // Angielski amerykański to ustawienie fabryczne pół świata, więc każdy inny język mówi więcej
  return found.find(c => c !== 'us') ?? found[0] ?? ''
}
