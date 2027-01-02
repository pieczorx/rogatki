import {stampOf, type StampId} from '../shared/album.ts'

/**
 * Kolejność podpowiedzi w całej grze. Pierwsza z tych, które akurat są, trafia pod żółty przycisk i klawisz E.
 * Słowo to początek `id` podpowiedzi, przed numerem. Każde nowe trzeba tu dopisać, pilnuje tego tests/kolejnosc.test.ts.
 */
export const KOLEJNOSC = {
  /** Ktoś czeka na odpowiedź albo ręce są zajęte */
  zajete: ['wroc', 'nawiguj', 'taxi', 'misja-tak', 'misja-nie', 'numer', 'numer-nie', 'wedka', 'zwin', 'mewy', 'mewy-koniec', 'buduj'],
  /** Zaraz przepadnie albo skończy się stratą */
  strata: ['krzyk', 'myto-zgoda', 'trab', 'czerwone', 'wyscig', 'golebie', 'utkniecie'],
  /** `misja-obok` to rozmowa o nowej sprawie, gdy nie jeździ jeszcze pierwsza linia: cel gry ma wtedy pierwszeństwo */
  misja: ['misja', 'cel', 'misja-obok', 'zdjecie-misja', 'nazwij'],
  // To, przed czym gracz stoi i po co tu przyszedł
  podReka: ['zbierz', 'kamien', 'paczka', 'tankuj', 'do-kolejki', 'auto-laweta', 'sprzatnij'],
  /** Trwa parę minut, a cel i rozmowę ma się przed nosem tylko przez chwilę */
  sensacja: ['zdjecie-sensacja'],
  jazda: ['auto', 'statek', 'wsiadz', 'stan', 'jedz', 'zawroc', 'wysiadz', 'oczy'],
  drzwi: ['kram', 'kram-salon', 'kramstatki', 'kram-sklad', 'statekport', 'statekogien'],
  /** Wysiadka ma też własny klawisz, więc ustępuje miejscu, do którego się dojechało. Kabla nikt nie odpina odruchowo. */
  postoj: ['auto-wysiadz', 'statekwysiadz', 'kulig', 'wagon', 'odeslij', 'z-kolejki', 'odlacz'],
  /** Podpowiedzi są cztery, a w mieście budynki stoją wszędzie: tablica zleceń musi zdążyć przed nimi */
  wlasne: ['stacja', 'peron', 'zlecenia', 'budynek', 'zajezdnia', 'myto', 'ozdoba', 'sklep', 'pociag', 'autopanel', 'statekpanel'],
  // Naprawa kosztuje, więc nie trafia pod odruchowy klawisz
  okolica: ['napraw', 'lowisko', 'zaburta', 'nakarm', 'bar', 'przejazd'],
  /** Ludzie i ozdobniki: główne tylko wtedy, gdy nie ma nic innego. Kradzież kończy się policją, więc czeka na końcu. */
  przyOkazji: [
    'konto',
    'telefon',
    'prezent',
    'zabawka',
    'miasto',
    'stawiaj',
    'dzialka',
    'billboard',
    'reklamy',
    'zdjecie',
    'kradziez',
    // Płaci się za każdą beczkę, więc nigdy pod odruchowym klawiszem, dopóki da się wysiąść
    'wylej',
    'statekskok'
  ]
} as const

/** Tyle podpowiedzi mieści się na ekranie */
const ILE = 4
/** Człowiek, obok którego się stoi, zawsze się mieści, bo inaczej w środku miasta nikt by się nie dowiedział, że da się go poznać */
export function zmiesc<P extends {id: string}>(lista: readonly P[]): P[] {
  const kto = lista.slice(ILE).find(p => slowoZ(p.id) === 'telefon')
  return kto ? [...lista.slice(0, ILE - 1), kto] : lista.slice(0, ILE)
}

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

const ZOLTE: ReadonlySet<string> = new Set(
  (['zajete', 'strata', 'misja', 'podReka', 'sensacja', 'jazda', 'drzwi', 'postoj', 'wlasne'] as const).flatMap(g => KOLEJNOSC[g])
)
/**
 * Żółty przycisk mówi: to jest następny krok albo to, przed czym stoisz. Cała reszta ma ten sam klawisz E, ale ciemny przycisk,
 * bo inaczej w drodze do celu gra co chwilę namawia na co innego.
 */
export const zolta = (p: {id: string; ciemna?: boolean}): boolean => !p.ciemna && ZOLTE.has(slowoZ(p.id))

export const sensacja = (stamp: StampId): boolean => stampOf(stamp).page === 'wydarzenia'

/** Zając przebiega co chwilę, więc zdjęcie jest ważne tylko podczas sensacji albo gdy gracz właśnie na zdjęcia poluje */
export const idZdjecia = (stamp: StampId, poluje: boolean): string =>
  `${sensacja(stamp) ? 'zdjecie-sensacja' : poluje ? 'zdjecie-misja' : 'zdjecie'}:${stamp}`
