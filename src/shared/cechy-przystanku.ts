import type {StopPerk, StopType} from './catalog/przystanki.ts'
import {msg, type Msg} from './i18n/tlumacz.ts'
import {DOJSCIE} from './przystanki.ts'
import type {Layer} from './rail.ts'

/** Cechy przystanku słowami. Te same zdania są w panelu, przy wyborze rodzaju i w bazie na stronie. */

export interface Cecha {
  id: StopPerk | 'miejsca' | 'zasieg' | 'peron' | 'drzwi' | 'strony' | 'zatoka' | 'auta'
  ikona: string
  /** Na małej plakietce */
  krotko: Msg
  /** Całym zdaniem */
  tekst: Msg
  /** Do porównania dwóch rodzajów */
  ile: number
}

const procent = (n: number): number => Math.round(n * 100)

const TANIEJ: Record<Layer, string> = {
  rail: 'Maszynista bierze tu za zatrudnienie o {n}% mniej.',
  tram: 'Motorniczy bierze tu za zatrudnienie o {n}% mniej.',
  bus: 'Kierowca bierze tu za zatrudnienie o {n}% mniej.',
  woda: 'Kapitan bierze tu za zatrudnienie o {n}% mniej.'
}
const BEZ_POSTOJU: Record<Layer, string> = {
  rail: 'Gdy nikt nie wsiada ani nie wysiada, maszynista jedzie dalej bez postoju.',
  tram: 'Gdy nikt nie wsiada ani nie wysiada, motorniczy jedzie dalej bez postoju.',
  bus: 'Gdy nikt nie wsiada ani nie wysiada, kierowca jedzie dalej bez postoju.',
  woda: 'Gdy nikt nie wsiada ani nie wysiada, kapitan płynie dalej bez postoju.'
}

/** To, czym różnią się wszystkie: ile osób, z jak daleka i jak długi peron. Statek ma jeden trap, więc długość nabrzeża nic mu nie daje. */
export const wymiary = ({room, reach, long, layers}: StopType): Cecha[] => [
  {
    id: 'miejsca',
    ikona: 'ludzie',
    krotko: msg('{n} {n|miejsce|miejsca|miejsc}', {n: room}),
    tekst: msg('Po każdej stronie zmieści się {n} {n|osoba|osoby|osób}.', {n: room}),
    ile: room
  },
  {
    id: 'zasieg',
    ikona: 'dom',
    krotko: msg('zasięg {n} {n|pole|pola|pól}', {n: reach}),
    tekst: msg('Ludzie przychodzą z domów i zakładów do {n} pól stąd.', {n: reach}),
    ile: reach
  },
  ...(layers.includes('woda')
    ? []
    : [
        {
          id: 'peron' as const,
          ikona: 'tory',
          krotko: msg('peron {n} {n|pole|pola|pól}', {n: long}),
          tekst: msg('Peron ma {n} {n|pole|pola|pól} długości.', {n: long}),
          ile: long
        }
      ])
]

/** To, co przystanek robi po swojemu */
export function dodatki({perk = {}, doors, uklad, zatoka, layers, auta}: StopType): Cecha[] {
  const layer = layers[0]!
  const {bilet, handel, przyciaga, dach, zaplecze, rampa, widok, przesiadka, zadanie} = perk
  const out: Cecha[] = []
  const add = (id: Cecha['id'], ikona: string, ile: number | undefined, krotko: Msg, tekst: Msg): void => {
    if (ile) out.push({id, ikona, krotko, tekst, ile})
  }
  if (uklad === 'wyspa') add('strony', 'tory', 1, 'dwa tory', 'Obsługuje dwa tory naraz, po jednym z każdej strony peronu.')
  else add('strony', 'tory', uklad ? 1 : 0, 'dwa tory', 'Ma peron po obu stronach pary torów.')
  add(
    'auta',
    'auto',
    auta,
    msg('{n} {n|auto|auta|aut} w kolejce', {n: auta ?? 0}),
    msg('Ma rampę dla aut, a w kolejce do niej zmieści się {n} {n|auto|auta|aut}.', {n: auta ?? 0})
  )
  add('zatoka', 'auto', zatoka ? 1 : 0, 'zatoka', 'Po stronie wiaty autobus zjeżdża z jezdni, więc auta za nim nie stoją.')
  const szybciej = procent(doors - 1)
  add('drzwi', 'wsiadz', szybciej, msg('wsiadanie +{n}%', {n: szybciej}), msg('Wsiada się o {n}% szybciej niż na słupku.', {n: szybciej}))
  add('dach', 'deszcz', dach, 'dach', 'Zima, deszcz i upał nikogo stąd nie wyganiają.')
  const chetni = procent(przyciaga ?? 0)
  add(
    'przyciaga',
    'osoba',
    przyciaga,
    msg('chętni +{n}%', {n: chetni}),
    msg('Z okolicy wychodzi na niego o {n}% więcej ludzi.', {n: chetni})
  )
  const drozej = procent(bilet ?? 0)
  add('bilet', 'gwiazda', bilet, msg('bilety +{n}%', {n: drozej}), msg('Kto tu wsiada, płaci za bilet o {n}% więcej.', {n: drozej}))
  const grosze = procent(handel ?? 0)
  add(
    'handel',
    'sklep',
    handel,
    msg('+{n} gr od osoby', {n: grosze}),
    msg('Każdy, kto wsiada albo wysiada, zostawia tu {n} gr.', {n: grosze})
  )
  add(
    'widok',
    'aparat',
    widok,
    msg('turyści +{n}/min', {n: widok ?? 0}),
    msg('Co minutę {n} {n|turysta przyjeżdża|turystów przyjeżdża|turystów przyjeżdża} go obejrzeć.', {n: widok ?? 0})
  )
  const dalej = procent(przesiadka ?? 0)
  add(
    'przesiadka',
    'zawroc',
    przesiadka,
    msg('przesiadki {n}%', {n: dalej}),
    msg('{n}% wysiadających idzie stąd na przystanek innego rodzaju, jeśli jest do {m} pól dalej.', {n: dalej, m: DOJSCIE})
  )
  const taniej = procent(zaplecze ?? 0)
  add('zaplecze', 'maszynista', zaplecze, msg('załoga −{n}%', {n: taniej}), msg(TANIEJ[layer], {n: taniej}))
  add('rampa', 'towary', rampa, msg('rampa +{n}', {n: rampa ?? 0}), msg('Na rampie zmieści się {n} sztuk towaru więcej.', {n: rampa ?? 0}))
  add('zadanie', 'macha', zadanie, 'na żądanie', BEZ_POSTOJU[layer])
  return out
}

export interface Roznica extends Cecha {
  lepiej: boolean
  /** Nowy w ogóle tego nie ma */
  znika?: true
}

/** Co się zyska i co straci na przebudowie, od największych różnic w liczbach po dodatki */
export function porownaj(from: StopType, to: StopType): Roznica[] {
  const byl = wymiary(from)
  const liczby = wymiary(to).flatMap((c, i): Roznica[] => {
    const n = c.ile - byl[i]!.ile
    if (!n) return []
    const ile = `${n > 0 ? '+' : '−'}${Math.abs(n)}`
    const krotko =
      c.id === 'miejsca' ? msg('miejsca {ile}', {ile}) : c.id === 'zasieg' ? msg('zasięg {ile}', {ile}) : msg('peron {ile}', {ile})
    return [{...c, krotko, lepiej: n > 0}]
  })
  const [stare, nowe] = [dodatki(from), dodatki(to)]
  const zyski = nowe.flatMap((c): Roznica[] => {
    const bylo = stare.find(s => s.id === c.id)?.ile ?? 0
    return c.ile === bylo ? [] : [{...c, lepiej: c.ile > bylo}]
  })
  const straty = stare.filter(s => !nowe.some(c => c.id === s.id)).map((c): Roznica => ({...c, lepiej: false, znika: true}))
  return [...liczby, ...zyski, ...straty]
}
