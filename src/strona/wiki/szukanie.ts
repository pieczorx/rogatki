/** Wyszukiwarka po stronach serwisu. Bez DOM i bez bibliotek: działa w przeglądarce, a w testach sama. */

/** Wiersz spisu `/szukaj/<język>.json` */
export interface Entry {
  title: string
  url: string
  /** Krótki opis */
  text: string
  /** Dział serwisu: strona nadrzędna */
  section: string
  /** Dodatkowe słowa, po których ma się dać znaleźć */
  words?: string
  image?: string
}

/** Małe litery bez ogonków: „Żółw” i „zolw” to dla szukania to samo */
export const fold = (text: string): string => text.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '')

const wordsOf = (text: string): string[] =>
  fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)

/** Słowa, które są w każdym pytaniu i niczego nie mówią */
const NOISE = new Set(
  wordsOf(
    'jak co to na do w we z ze i a o od po za czy gdzie ile jest się są dla mi how what where when is are the an of in on to do does i my for and with can'
  )
)

/** Ile liter trzeba poprawić, żeby z `a` zrobić `b`; powyżej `most` wystarczy wiedzieć, że za dużo */
function typos(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1
  let before: number[] = []
  let row = Array.from({length: b.length + 1}, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (same ? 0 : 1))
      // Dwie litery w złej kolejności to jedna pomyłka
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j]!, before[j - 2]! + 1)
    }
    if (Math.min(...next) > most) return most + 1
    before = row
    row = next
  }
  return row[b.length]!
}

const shared = (a: string, b: string): number => {
  let n = 0
  while (n < a.length && n < b.length && a[n] === b[n]) n++
  return n
}

/** Jak bardzo wpisane słowo pasuje do słowa ze strony, od 0 do 1 */
export function match(asked: string, word: string): number {
  if (asked === word) return 1
  // Sama końcówka prawie nic nie zmienia: „tramwaj” to także pytanie o „tramwaje”
  if (word.startsWith(asked)) return asked.length < 2 ? 0.3 : asked.length > 3 && word.length - asked.length < 3 ? 0.95 : 0.85
  // Ten sam początek, a inna końcówka: „mijanka” i „mijanek”, „train” i „trains”
  const common = shared(asked, word)
  if (common >= 3 && asked.length - common <= Math.min(3, common - 2) && word.length - common <= 3) return 0.6
  if ((asked.length > 3 || /\d/.test(asked)) && word.includes(asked)) return 0.45
  if (asked.length < 4) return 0
  const most = asked.length > 7 ? 2 : 1
  // Słowo bywa wpisane dopiero do połowy, więc liczy się też sam jego początek
  if (typos(asked, word, most) <= most || typos(asked, word.slice(0, asked.length), most) <= most) return 0.4
  return 0
}

interface Known {
  entry: Entry
  title: string
  /** Im głębiej leży strona, tym węższy ma temat: poradnik o tramwajach przed siedemdziesięcioma tramwajami */
  depth: number
  fields: readonly (readonly [words: string[], weight: number])[]
}
export type Index = readonly Known[]

export const prepare = (entries: readonly Entry[]): Index =>
  entries.map(entry => ({
    entry,
    title: fold(entry.title),
    // Karta w dziale leży tak samo głęboko jak rzecz z własną stroną
    depth: entry.url.split(/[/#]/).length,
    fields: [
      [wordsOf(entry.title), 10],
      [wordsOf(entry.words ?? ''), 5],
      [wordsOf(entry.section), 3],
      [wordsOf(entry.text), 2.5]
    ]
  }))

/** `known` pamięta oceny słów: „zł” i „poziom” są w spisie setki razy, a szuka się przy każdej literze */
const best = (asked: string, words: readonly string[], known: Map<string, number>): number => {
  let top = 0
  for (const word of words) {
    let m = known.get(word)
    if (m === undefined) known.set(word, (m = match(asked, word)))
    if (m > top) top = m
    if (top === 1) break
  }
  return top
}

export function search(index: Index, query: string, most = 60): Entry[] {
  const all = wordsOf(query)
  const asked = all.some(w => !NOISE.has(w)) ? all.filter(w => !NOISE.has(w)) : all
  if (!asked.length) return []
  const whole = fold(query).trim()
  const scores = new Map(asked.map(word => [word, new Map<string, number>()]))
  const rows = index.map(known => {
    let score = 0
    let hits = 0
    for (const word of asked) {
      let top = 0
      for (const [words, weight] of known.fields) top = Math.max(top, best(word, words, scores.get(word)!) * weight)
      if (top) hits++
      score += top
    }
    if (hits) {
      if (known.title === whole) score += 12
      else if (known.title.startsWith(whole)) score += 5
      score += 2 / known.fields[0]![0].length + 6 / known.depth
    }
    return {entry: known.entry, score, hits}
  })
  // Najlepiej, gdy pasuje każde słowo; dopiero gdy takich stron nie ma, wystarczy część
  const need = Math.max(...rows.map(r => r.hits))
  if (!need) return []
  const good = rows.filter(r => r.hits === need).sort((a, b) => b.score - a.score)
  return good
    .filter(r => r.score > good[0]!.score * 0.2)
    .slice(0, most)
    .map(r => r.entry)
}
