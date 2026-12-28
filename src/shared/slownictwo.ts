import {cleanName} from './characters.ts'

/**
 * Wulgaryzmy w nazwach, które widzą wszyscy: miejscowości, przystanki, tabliczki, imiona, statki.
 * Lepiej przepuścić jedno brzydkie słowo za dużo, niż zabronić Scunthorpe i Pszczyny,
 * dlatego krótkie rdzenie muszą stać na początku słowa albo być całym słowem.
 */

/** Cyfry i znaki, które udają litery */
const DIGITS = {'0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g'}
const MARKS = {'@': 'a', $: 's', '!': 'i', '|': 'i', '€': 'e', '£': 'l'}
/** Cyrylica, która wygląda jak nasze litery */
const TWINS = {а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', к: 'k', м: 'm', т: 't', в: 'b', н: 'h', і: 'i', ј: 'j', ѕ: 's'}
const DISGUISE: Record<string, string> = {...DIGITS, ...MARKS, ...TWINS, đ: 'd', ø: 'o', ß: 'ss', æ: 'ae'}

/** Ten sam napis bez ogonków i wielkich liter: po nim poznajemy powtórkę nazwy */
export const fold = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/\s+/g, ' ')
    .trim()

const unmask = (text: string): string => [...text].map(c => DISGUISE[c] ?? c).join('')

/**
 * Każda litera łapie też swoje powtórki („kuuurrrwa”), a „l” bywa jedynką. Podwójna litera w rdzeniu musi wystąpić
 * dwa razy, bo Niger to nie to samo. Litera w nawiasie kwadratowym nie rozciąga się wcale.
 */
const stem = (source: string): RegExp =>
  new RegExp(
    source.replace(/\(\?<?[!=:]|\[[^\]]*\]|[a-z]\??/g, part => {
      if (part.startsWith('(') || part.startsWith('[')) return part
      const letter = part[0] === 'l' ? '[li]' : part[0]!
      return letter + (part.endsWith('?') ? '*' : '+')
    }),
    'u'
  )

const BAD: readonly RegExp[] = [
  // Po polsku
  'kurw|kurv[ay]|qrw|^kurew|^korwa$',
  '(?<!t|^a)huj',
  '(?:za|po|wy|od|do|na|u|z|s|roz|prze)jeb(?!el|ed)|^jeb[ainlu]',
  'pierdol|pierdal|pizd',
  '^cip(?:[aey]|k[aio]|sko)$',
  '^dup(?:[aey]|ek|k[ai]|om|ami|ach|sk[ao]|ci[ai]|eczk[aio])$',
  '^kutas|^fiut[ay]?$|^cwel|^dziwk|^sukinsyn|^cyck|^gown(?:o|a|em|ia)',
  '^(?:za|ob|po|na|wy|u)?sra(?:[cjnk]|[li](?![li]))',
  '^(?:wy|po|prze|za)?rucha[cjnl]',
  '^ciot[ay]$|^czarnuch|^pedofil',
  // Po angielsku
  'fuck|^fuk(?:in|ing|er|ed)?$|^phuck|^fck|motherfuk',
  '^(?:bull|horse|dip|ape)?sh[i]t(?!a)',
  '^cunt|^bitch(?:es|y)?$|^sonofabitch|^slut(?:s|ty)?$|^whore',
  '(?<!s)nigg(?:er|a)|faggot|^kikes?$|^retards?$',
  '^(?:dick|butt)head|^cocksuck|^(?:ass|arse)hole|^dumbass|^puss(?:y|ies)$|^twats?$|^wank(?:ers?|ing)$',
  '^penis(?!t)|^vagina|^porno?$|^pornhub|^ra[p](?:e|ed|es|ing|ist|ists)$|^paedo|^pedo(?:s|phil|$)',
  // W każdym języku
  'hitler|^nazi(?:s|sta|sci)?$|swastyk|^swastika'
].map(stem)

/** Gwiazdki w środku nikogo nie zmylą */
const STARRED = /\bk[*#%]+r?w|\bc?h[*#%]+j|\bchu[*#%]|\bf[*#%]+c?k|\bsh[*#%]+t|\bp[*#%]+zd|\bj[*#%]+b|\bc[*#%]+nt\b/

const bad = (word: string): boolean => BAD.some(r => r.test(word))

function anyBad(text: string): boolean {
  const chunks = text.split(' ').map(c => c.replace(/[^\p{L}\p{N}]+/gu, ' ').trim())
  // Litery porozsuwane po jednej albo po dwie składamy z powrotem
  let run = ''
  for (const chunk of chunks) {
    // Kropki i kreski w środku słowa
    if (chunk.includes(' ') && bad(chunk.replaceAll(' ', ''))) return true
    for (const word of chunk.split(' ')) {
      if (bad(word)) return true
      run = word.length <= 2 ? run + word : ''
      if (run.length > 2 && bad(run)) return true
    }
  }
  return text.replaceAll(' ', '').includes('siegheil')
}

/** Czy w napisie jest coś, czego nie powiesimy na tablicy. Działa też na „ku.rwa”, „k u r w a” i „kurw4”. */
export function vulgar(text: string): boolean {
  const plain = fold(text)
  if (STARRED.test(plain)) return true
  // Cyfry i znaki raz udają litery, a raz są tylko dopiskiem: „dup4” i „dupa4”, „$hit” i „shit!”
  const quiet = plain.replace(/[@$!|€£]/g, ' ')
  return [plain, plain.replace(/\d+/g, ''), quiet, quiet.replace(/\d+/g, '')].some(t => anyBad(unmask(t)))
}

/** Imię albo podpis gotowy do pokazania; zamiast wulgarnego wraca zapasowy */
export function decentName(value: unknown, fallback: string, limit?: number): string {
  const name = cleanName(value, fallback, limit)
  return vulgar(name) ? fallback : name
}
