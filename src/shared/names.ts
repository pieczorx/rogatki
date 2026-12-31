import {CO_PSUJE, CO_ROBI, JAKIE, MIEJSCA_W_SRODKU, PRZEDROSTKI, RZECZY, ZROSNIETE, ZWIERZETA} from './miejscowosci/czlony.ts'
import {CZEGO, CZYJE, DWORCOWE, GDZIE, JAKA, KRAINY, MIEJSCA, OPISY, PO_LACZNIKU} from './miejscowosci/dopiski.ts'
import {GOTOWE, SAME} from './miejscowosci/gotowe.ts'
import {RDZENIE} from './miejscowosci/rdzenie.ts'
import {pick, type Random} from './random.ts'

/**
 * Nazwy miejscowości. Słowa leżą w miejscowosci/, tutaj jest tylko odmiana i sklejanie.
 *
 * Zmiana słów niczego nie psuje w starych światach: wieś dostaje nazwę raz, gdy ktoś pierwszy raz się do niej zbliży,
 * i od tej pory ma ją w bazie.
 */

/** 0 męski, 1 żeński, 2 nijaki, 3 mnogi */
type Rodzaj = 0 | 1 | 2 | 3
type Nazwa = readonly [napis: string, rodzaj: Rodzaj]

/** Razem z „ Główna” na tablicy stacji zmieści się w NAME_LIMIT.stacja, a z „ II” w NAME_LIMIT.miasto */
export const NAJDLUZSZA = 21
/** Dłuższego słowa nikt nie przeczyta z okna pociągu */
const SLOWO = 15

const slowa = (s: string): string[] => s.trim().split(/\s+/)
const zwroty = (s: string): string[] =>
  s
    .replace(/\s+/g, ' ')
    .split(',')
    .map(z => z.trim())
const wielka = (s: string): string => s[0]!.toUpperCase() + s.slice(1)
const zRodzajem = (grupy: readonly string[], dziel: (s: string) => string[]): Nazwa[] =>
  grupy.flatMap((g, r) => dziel(g).map(n => [n, r as Rodzaj] as const))

// --- Rdzeń i końcówka ---

type Koncowka = readonly [napis: string, rodzaj: Rodzaj, waga: number]

const TWARDE: readonly Koncowka[] = [
  ['ów', 0, 4],
  ['owo', 2, 4],
  ['owice', 3, 4],
  ['ówka', 1, 3],
  ['owiec', 0, 2],
  ['ówki', 3, 2],
  ['owizna', 1, 2],
  ['owisko', 2, 1],
  ['owiska', 3, 1],
  ['owniki', 3, 1],
  ['ówek', 0, 1],
  ['owce', 3, 1]
]
/** Te łączą się samogłoską, więc pasują do każdego rdzenia */
const ZLOZONE: readonly Koncowka[] = [
  ['ogród', 0, 2],
  ['obrzeg', 0, 1],
  ['omyśl', 0, 1],
  ['osław', 0, 1],
  ['opole', 2, 1],
  ['owola', 1, 1],
  ['owieś', 1, 1],
  ['olas', 0, 1],
  ['obród', 0, 1],
  ['ogóra', 1, 1],
  ['ostaw', 0, 1]
]
/** Przed nimi rdzeń mięknie; `i` zamienia się na „y” po cz, sz, ż i rz */
const MIEKKIE: readonly Koncowka[] = [
  ['ice', 3, 3],
  ['in', 0, 3],
  ['ec', 0, 2],
  ['any', 3, 2],
  ['iska', 3, 2],
  ['isko', 2, 1],
  ['inek', 0, 1]
]
const NICA: Koncowka = ['nica', 1, 2]
const NO: Koncowka = ['no', 2, 2]

/** Co się dzieje z końcem rdzenia, od najdłuższych zbitek */
const ZMIEKCZENIA: readonly (readonly [koniec: string, miekki: string])[] = [
  ['szcz', 'szcz'],
  ['sł', 'śl'],
  ['zł', 'źl'],
  ['st', 'ści'],
  ['sn', 'śni'],
  ['zd', 'ździ'],
  ['jt', 'jci'],
  ['ch', 'sz'],
  ['cz', 'cz'],
  ['sz', 'sz'],
  ['rz', 'rz'],
  ['dz', 'dz'],
  ['ż', 'ż'],
  ['k', 'cz'],
  ['g', 'ż'],
  ['c', 'cz'],
  ['r', 'rz'],
  ['ł', 'l'],
  ['l', 'l'],
  ['t', 'ci'],
  ['d', 'dzi'],
  ['i', 'i']
]
/** Zbitki, po których miękka końcówka dalej brzmi po ludzku. Poza nimi przed ostatnią głoską musi stać samogłoska. */
const ZBITKI = /(?:szcz|rsz|sł|zł|st|sn|lk|lch|tł|dł|gł|mp|rb|rzb|rp|rn|jt|[bdgkt]r|[bdhkpszżrw]l)$/
const GLOSKA = /[aąeęioóuy](?:ch|cz|sz|rz|dz|[bcdfghkłlmnprstwzżj])$/

/** Osobno brzmią dobrze, razem kogoś przypominają albo mają o jedno „ow” za dużo, jak Krowowo i Sowówka */
const NIE_TAK = /^(?:lenin|kaczyn)|ow[oó]w/i

function odRdzenia(zapis: string): readonly (readonly [string, Rodzaj, number])[] {
  const twardy = zapis.endsWith('-')
  const rdzen = twardy ? zapis.slice(0, -1) : zapis
  const out: [string, Rodzaj, number][] = []
  const add = (napis: string, [, rodzaj, waga]: Koncowka): void => {
    if (napis.length <= SLOWO && !NIE_TAK.test(napis)) out.push([wielka(napis), rodzaj, waga])
  }
  const e = /(?:i|l|cz|sz|ż|rz|dz)$/.test(rdzen)
  for (const k of TWARDE) add(rdzen + (e && k[0] === 'owo' ? 'ewo' : k[0]), k)
  for (const k of ZLOZONE) add(rdzen + k[0], k)
  // Z kocyka i imbryka wyszłyby Kocyczyce i Imbryczyce, ale krótkiemu bykowi nic nie dolega
  if (twardy || /j$|...yk$/.test(rdzen) || !(GLOSKA.test(rdzen) || ZBITKI.test(rdzen) || rdzen.endsWith('i'))) return out
  const [koniec, miekki] = ZMIEKCZENIA.find(([z]) => rdzen.endsWith(z)) ?? ['', 'i']
  const m = rdzen.slice(0, rdzen.length - koniec.length) + miekki
  for (const k of MIEKKIE) {
    const [napis] = k
    if (napis[0] !== 'i') add(m + napis, k)
    else if (m.endsWith('i')) add(m + napis.slice(1), k)
    else add(m + (m.endsWith('l') ? '' : 'y') + napis.slice(m.endsWith('l') ? 0 : 1), k)
  }
  // Szynno i Dróżnicznica nie przejdą przez gardło
  if (!GLOSKA.test(rdzen) || /(?:n|[iy]k)$/.test(rdzen)) return out
  // Przed „n” większość głosek zostaje twarda, a przed „ni” miękną s i z: Semafornica, Bigośnica
  const n = m.endsWith('i') || rdzen.endsWith('r') ? rdzen : m
  add(n + NO[0], NO)
  add(n.replace(/s$/, 'ś').replace(/z$/, m.endsWith('i') ? 'ź' : 'z') + NICA[0], NICA)
  return out
}

/** Losuje jedną z możliwości, każdą tak często, jaka jest jej waga */
function zWagi<T extends readonly [...unknown[], number]>(lista: readonly T[], random: Random): T {
  const waga = (t: T): number => t.at(-1) as number
  let n = random() * lista.reduce((sum, t) => sum + waga(t), 0)
  return lista.find(t => (n -= waga(t)) < 0) ?? lista.at(-1)!
}

// --- Jedno słowo ---

/** Kotokoty i Górna Górka mówią dwa razy to samo */
const toSamo = (a: string, b: string): boolean => a.slice(0, 3).toLowerCase() === b.slice(0, 3).toLowerCase()

/** Kot-o-staw, Krzywo-płoty: dwie samogłoski na styku czyta się źle, więc odpadają */
const sklej = (a: string, b: string): string | null =>
  toSamo(a, b) || /^[aąeęioóuy]/.test(b) || a.length + b.length > SLOWO || NIE_TAK.test(a + b) ? null : wielka(a + b)

const L = {
  rdzenie: slowa(RDZENIE),
  jakie: slowa(JAKIE),
  coRobi: slowa(CO_ROBI),
  coPsuje: slowa(CO_PSUJE),
  rzeczy: slowa(RZECZY).map(r => [r, 3] as const),
  zwierzeta: slowa(ZWIERZETA).map(z => [z, 3] as const),
  wSrodku: zRodzajem(MIEJSCA_W_SRODKU, slowa),
  przedrostki: slowa(PRZEDROSTKI),
  zrosniete: slowa(ZROSNIETE).map(z => [z, 2] as const),
  gotowe: zRodzajem(GOTOWE, zwroty),
  same: zwroty(SAME),
  opisy: slowa(OPISY),
  czyje: slowa(CZYJE),
  jaka: slowa(JAKA),
  miejsca: zRodzajem(MIEJSCA, slowa),
  krainy: slowa(KRAINY),
  czego: zwroty(CZEGO),
  gdzie: zwroty(GDZIE),
  dworcowe: slowa(DWORCOWE),
  poLaczniku: slowa(PO_LACZNIKU)
}

type Wzor<T> = readonly [robi: (random: Random) => T | null, waga: number]
const zlozone =
  (pierwsze: readonly string[], drugie: readonly Nazwa[]): ((random: Random) => Nazwa | null) =>
  random => {
    const a = pick(pierwsze, random)
    const [b, rodzaj] = pick(drugie, random)
    const napis = sklej(a, b)
    return napis === null ? null : [napis, rodzaj]
  }
/** Pierwsze człony, drugie człony i jak często: Krzywopłoty, Ciemnobór, Straszywrony, Palikorki, Zawiadukcie */
const ZLOZENIA: readonly (readonly [readonly string[], readonly Nazwa[], number])[] = [
  [L.jakie, [...L.rzeczy, ...L.zwierzeta], 30],
  [L.jakie, L.wSrodku, 9],
  [L.coRobi, [...L.rzeczy, ...L.zwierzeta], 13],
  [L.coPsuje, L.rzeczy, 8],
  [L.przedrostki, L.zrosniete, 1]
]

const JEDNYM_SLOWEM: readonly Wzor<Nazwa>[] = [
  [
    random => {
      const [napis, rodzaj] = zWagi(odRdzenia(pick(L.rdzenie, random)), random)
      return [napis, rodzaj]
    },
    36
  ],
  ...ZLOZENIA.map(([a, b, waga]) => [zlozone(a, b), waga] as const),
  [random => pick(L.gotowe, random), 1.6]
]

function losuj<T>(wzory: readonly Wzor<T>[], random: Random): T {
  for (;;) {
    const gotowe = zWagi(wzory, random)[0](random)
    if (gotowe) return gotowe
  }
}
const jedna = (random: Random): Nazwa => losuj(JEDNYM_SLOWEM, random)

/** Wszystkie nazwy z jednego słowa, żeby test mógł je przeczytać po kolei */
export function* jednymSlowem(): Generator<Nazwa> {
  for (const r of L.rdzenie) for (const [napis, rodzaj] of odRdzenia(r)) yield [napis, rodzaj]
  for (const [pierwsze, drugie] of ZLOZENIA)
    for (const a of pierwsze)
      for (const [b, rodzaj] of drugie) {
        const napis = sklej(a, b)
        if (napis) yield [napis, rodzaj]
      }
  yield* L.gotowe
}

// --- Dwa i trzy ---

/** Przymiotnik w rodzaju nazwy, z podanego męskiego: Kozi, Kozia, Kozie */
export function odmien(meski: string, rodzaj: Rodzaj): string {
  if (!rodzaj) return wielka(meski)
  const bez = meski.slice(0, -1)
  // Nowa po Nowy, ale też Orla po Orli, bo „l” jest miękkie samo z siebie
  if (/(?:y|li)$/.test(meski)) return wielka(bez + (rodzaj === 1 ? 'a' : 'e'))
  return wielka(/[kg]$/.test(bez) && rodzaj === 1 ? `${bez}a` : meski + (rodzaj === 1 ? 'a' : 'e'))
}

const razem = (...czesci: string[]): string | null => {
  const napis = czesci.join(' ')
  const glowne = czesci.map(c => c.split(' ').at(-1)!)
  return napis.length > NAJDLUZSZA || glowne.some((a, i) => glowne.some((b, j) => i < j && toSamo(a, b))) ? null : napis
}

/** Te stoją przed nazwą, gdy na końcu ma być jeszcze jeden przymiotnik */
const NOWE = ['nowy', 'stary', 'mały', 'wielki']
const KTORE = ['pierwszy', 'drugi', 'trzeci', 'górny', 'dolny', 'średni', 'tylny', 'ostatni']

const WZORY: readonly Wzor<string>[] = [
  [random => jedna(random)[0], 24],
  // Zaspane Pierogowo i Pierogowo Zaspane
  [
    random => {
      const [napis, rodzaj] = jedna(random)
      const opis = odmien(pick(L.opisy, random), rodzaj)
      return random() < 0.5 ? razem(opis, napis) : razem(napis, opis)
    },
    24
  ],
  // Pierogowo nad Kałużą
  [random => razem(jedna(random)[0], pick(L.gdzie, random)), 17],
  // Wólka bez Asfaltu
  [random => razem(pick(L.miejsca, random)[0], pick(L.gdzie, random)), 5],
  // Kozia Wólka
  [
    random => {
      const [napis, rodzaj] = pick(L.miejsca, random)
      return razem(odmien(pick(L.czyje, random), rodzaj), napis)
    },
    6
  ],
  // Wola Pierogowa
  [
    random => {
      const [napis, rodzaj] = pick(L.miejsca, random)
      return razem(napis, odmien(pick(L.jaka, random), rodzaj))
    },
    5
  ],
  // Dolina Kałuż
  [random => razem(pick(L.krainy, random), pick(L.czego, random)), 3],
  // Pierogowo-Zdrój
  [
    random => {
      const [a, b] = [jedna(random)[0], pick(L.poLaczniku, random)]
      return a.length + b.length < NAJDLUZSZA && !a.includes(' ') && !toSamo(a, b) ? `${a}-${b}` : null
    },
    5
  ],
  // Nowa Pierogówka Druga
  [
    random => {
      const [napis, rodzaj] = random() < 0.3 ? pick(L.miejsca, random) : jedna(random)
      return razem(odmien(pick(NOWE, random), rodzaj), napis, odmien(pick(KTORE, random), rodzaj))
    },
    6
  ],
  [random => razem(jedna(random)[0], pick(L.dworcowe, random)), 1.5],
  [random => pick(L.same, random), 0.35]
]

export const villageName = (random: Random): string => losuj(WZORY, random)

/** Losuje, aż trafi na nazwę, której nikt nie ma; null, gdyby zajęte było wszystko */
export function wolnaNazwa(random: Random, zajeta: (nazwa: string) => boolean): string | null {
  for (let i = 0; i < 40; i++) {
    const nazwa = villageName(random)
    if (!zajeta(nazwa)) return nazwa
  }
  return null
}
