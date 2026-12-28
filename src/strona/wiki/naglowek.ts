/** Grupy poradników w kolejności, w jakiej stoją na stronie wiki */
export const GROUPS = ['start', 'kolej', 'ziemia', 'auta', 'handel', 'ludzie', 'swiat'] as const
export type GroupId = (typeof GROUPS)[number]

/** Nagłówek pliku poradnika; opis pól jest w docs/STRONA.md */
export interface Header {
  adres: string
  tytul: string
  nazwa: string
  opis: string
  grupa: GroupId
  kolejnosc: number
  obrazek: string
  zmiana: string
}

const FIELDS = ['adres', 'tytul', 'nazwa', 'opis', 'grupa', 'kolejnosc', 'obrazek', 'zmiana'] as const satisfies readonly (keyof Header)[]

export interface Source {
  header: Header
  body: string
  /** Co jest nie tak, zdaniami dla autora poradnika */
  errors: string[]
}

export function readSource(text: string): Source {
  const errors: string[] = []
  const [, head = '', body = ''] = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text) ?? []
  if (!head) errors.push('brak nagłówka między liniami ---')
  const raw: Partial<Record<string, string>> = {}
  for (const line of head.split(/\r?\n/)) {
    const at = line.indexOf(':')
    if (at > 0) raw[line.slice(0, at).trim()] = line.slice(at + 1).trim()
    else if (line.trim()) errors.push(`linia nagłówka bez dwukropka: ${line}`)
  }
  for (const key of FIELDS) if (!raw[key]) errors.push(`brak pola ${key}`)
  for (const key of Object.keys(raw)) if (!(FIELDS as readonly string[]).includes(key)) errors.push(`nieznane pole ${key}`)
  const {adres = '', tytul = '', nazwa = '', opis = '', grupa = '', kolejnosc = '', obrazek = '', zmiana = ''} = raw
  const need = (ok: boolean, what: string): void => void (ok || errors.push(what))
  need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(adres), `adres tylko z małych liter bez ogonków, cyfr i łączników: ${adres}`)
  need(tytul.length <= 60, `tytuł ma ${tytul.length} znaków, a może mieć 60`)
  need(opis.length >= 70 && opis.length <= 160, `opis ma ${opis.length} znaków, a ma mieć od 70 do 160`)
  need((GROUPS as readonly string[]).includes(grupa), `nie ma grupy ${grupa}`)
  need(/^\d+$/.test(kolejnosc), `kolejność to liczba, a nie ${kolejnosc}`)
  need(/^\/obrazy\/wiki\/[a-z0-9-]+\.webp$/.test(obrazek), `obrazek leży w /obrazy/wiki/ i jest w WebP: ${obrazek}`)
  need(/^\d{4}-\d{2}-\d{2}$/.test(zmiana), `data zmiany to RRRR-MM-DD, a nie ${zmiana}`)
  need(!/^# /m.test(body), 'treść ma własny nagłówek #, a tytuł strony robi szablon')
  return {
    header: {adres, tytul, nazwa, opis, grupa: grupa as GroupId, kolejnosc: Number(kolejnosc), obrazek, zmiana},
    body: body.replaceAll('\r\n', '\n').trim(),
    errors
  }
}
