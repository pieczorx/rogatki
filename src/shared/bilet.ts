import type {LangId} from './i18n/jezyki.ts'
import type {Waluta} from './ceny.ts'

/**
 * Bilet miesięczny: konto dla tych, którzy grają długo. Cała gra jest za darmo, a bilet dokłada największe okazy od
 * poziomu `BILET_OD`, wyłącza reklamy i daje znaczek przy imieniu. Zasady i powody są w docs/BILET.md.
 */
export const BILET_OD = 20

/** Cena za miesiąc, w groszach i centach */
export const CENA_BILETU: Readonly<Record<Waluta, number>> = {pln: 1499, eur: 349, usd: 399}

/** Strona o bilecie, bez przedrostka języka */
export const STRONA_BILETU: Readonly<Record<LangId, string>> = {en: '/monthly-pass', pl: '/bilet-miesieczny'}

/** Katalogi, z których coś może być na bilet. Tory, drogi, semafory, przystanki i wiadukty są zawsze dla wszystkich. */
export type Polka = 'budynek' | 'pojazd' | 'auto' | 'statek' | 'most'

const lista = (ids: string): ReadonlySet<string> => new Set(ids.trim().split(/\s+/).filter(Boolean))

/** Tylko z biletem. Co ktoś już ma, zostaje jego na zawsze: bilet sprawdza się wyłącznie przy kupowaniu. */
export const Z_BILETEM: Readonly<Record<Polka, ReadonlySet<string>>> = {
  budynek: lista(`
    kolosalneum tadz zakazane kasyno blizniaki duzybenek opera luk palac notredrama zajid lodziarz szwagersztajn wegas duomek
    marina budapasztet wersal burdz-barak misiek tokio krajzler empir drzazga basennarodowy petronas perla kosmodrom
    podniebne tajpej cenowa kanton burdz-halina
  `),
  pojazd: lista(`
    mallard halny shinkansen ed250 zimorodek kometa
    wagon-orient wagon-balowy wagon-antresola towarowy-sejf towarowy-rakieta
    reims-citadis marsylia-flexity tramwaj-krancowka tramwaj-kareta
  `),
  auto: lista('aston lambo rolls wodnik bolid maklaren rimak bugatka'),
  statek: lista('galeon prezes orzeszek blyskotka trimaran gawron sankcja bizmarek pancernik wycieczkowiec lotniskowiec plyta matrioszka'),
  most: lista('')
}

/** Od poziomu `BILET_OD`, ale dla wszystkich. Nowa rzecz z tych poziomów musi trafić na jedną z dwóch list: pilnuje tego test. */
export const DLA_WSZYSTKICH: Readonly<Record<Polka, ReadonlySet<string>>> = {
  budynek: lista(`
    iglica giewont dom-mody salon-premium spirala korniszon megablok szpilka atomowka brama telewizorna wafel salon-lux
    krzyzowkowy bazylia ajfel pekin familiada
  `),
  pojazd: lista('budapeszt-combino szczudlarz strus wagon-viaggio towarowy-kurier'),
  auto: lista('tirowicz tajkun porszak ferrarka'),
  statek: lista('perlowka poducha staten lodolamacz sniadaniecki dar gazowiec prom-morski kontenerowiec titanik zakleszczony'),
  most: lista('czanakkale')
}

/** Statek na linii kupuje się w kasie przystani jako pojazd `statek:<id>`, a to ta sama rzecz */
export const naBilet = (polka: Polka, id: string): boolean =>
  polka === 'pojazd' && id.startsWith('statek:') ? Z_BILETEM.statek.has(id.slice(7)) : Z_BILETEM[polka].has(id)

export const ILE_NA_BILET = Object.values(Z_BILETEM).reduce((suma, ids) => suma + ids.size, 0)
