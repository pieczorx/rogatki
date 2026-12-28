import {stampOf, type StampId} from '../shared/album.ts'

/**
 * Kolejność podpowiedzi w całej grze. Pierwsza z tych, które akurat są, trafia pod żółty przycisk i klawisz E.
 * Słowo to początek `id` podpowiedzi, przed numerem. Każde nowe trzeba tu dopisać, pilnuje tego tests/kolejnosc.test.ts.
 */
export const KOLEJNOSC = {
  /** Ktoś czeka na odpowiedź albo ręce są zajęte */
  zajete: ['misja-tak', 'misja-nie', 'wedka', 'zwin', 'buduj'],
  /** Zaraz przepadnie albo skończy się stratą */
  strata: ['krzyk', 'trab', 'czerwone', 'wyscig', 'golebie', 'zdjecie-sensacja'],
  misja: ['misja', 'cel', 'zdjecie-misja', 'nazwij'],
  // To, przed czym gracz stoi i po co tu przyszedł
  podReka: ['zbierz', 'paczka', 'tankuj', 'auto-laweta'],
  jazda: ['auto', 'statek', 'wsiadz', 'stan', 'jedz', 'zawroc', 'wysiadz', 'oczy'],
  drzwi: ['kram', 'kram-salon', 'kramstatki', 'kram-sklad', 'statekport', 'statekogien'],
  /** Wysiadka ma też własny klawisz, więc ustępuje miejscu, do którego się dojechało */
  postoj: ['auto-wysiadz', 'statekwysiadz', 'kulig', 'wagon'],
  wlasne: ['stacja', 'budynek', 'ozdoba', 'sklep', 'zlecenia', 'pociag', 'autopanel', 'statekpanel'],
  okolica: ['lowisko', 'kradziez', 'przejazd'],
  /** Ludzie i ozdobniki: główne tylko wtedy, gdy nie ma nic innego */
  przyOkazji: ['konto', 'telefon', 'prezent', 'zabawka', 'miasto', 'dzialka', 'billboard', 'reklamy', 'zdjecie', 'statekskok']
} as const

/** Tego nikt nie chce zrobić odruchowo, więc nawet samotne nie trafia pod główny przycisk */
const NIGDY_GLOWNE: ReadonlySet<string> = new Set(['statekskok'])

const MIEJSCA = new Map<string, number>(
  Object.values(KOLEJNOSC)
    .flat()
    .map((slowo, i) => [slowo, i])
)

export const slowoZ = (id: string): string => /^[a-z]+(-[a-z]+)*/.exec(id)?.[0] ?? ''

export function poKolei<P extends {id: string}>(lista: readonly P[]): P[] {
  const ile = (p: P): number => MIEJSCA.get(slowoZ(p.id)) ?? MIEJSCA.size
  const kolej = lista.toSorted((a, b) => ile(a) - ile(b))
  return kolej[0] && NIGDY_GLOWNE.has(kolej[0].id) ? [] : kolej
}

export const sensacja = (stamp: StampId): boolean => stampOf(stamp).page === 'wydarzenia'

/** Zając przebiega co chwilę, więc zdjęcie jest ważne tylko podczas sensacji albo gdy gracz właśnie na zdjęcia poluje */
export const idZdjecia = (stamp: StampId, poluje: boolean): string =>
  `${sensacja(stamp) ? 'zdjecie-sensacja' : poluje ? 'zdjecie-misja' : 'zdjecie'}:${stamp}`
