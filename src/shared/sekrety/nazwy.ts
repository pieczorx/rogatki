/**
 * Nazwy, po których pojazd albo przystanek zaczyna się dziwnie zachowywać. Liczy się całe słowo bez wielkich liter i ogonków,
 * a każda nazwa ma angielski odpowiednik, który znaczy to samo dla kogoś stamtąd.
 */
const NAZWY = {
  ciuchcia: ['ciuchcia', 'ciuch ciuch', 'choo choo', 'choochoo', 'chuffer'],
  opozniony: ['opozniony', 'delayed', 'running late'],
  koluszki: ['koluszki', 'crewe', 'clapham junction'],
  filar: ['9 i 3 4', '9 3 4', 'peron 9 i 3 4', 'platform 9 3 4', '9 and 3 4', 'nine and three quarters'],
  titanic: ['titanic'],
  maluch: ['maluch', 'maluch na szynach', 'maluch h2o', 'old banger', 'banger']
} as const
export type Dziwna = keyof typeof NAZWY

const prosto = (nazwa: string): string =>
  nazwa
    .replaceAll('¾', ' 3 4')
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const ZNANE = new Map<string, Dziwna>(
  (Object.keys(NAZWY) as Dziwna[]).flatMap(id => NAZWY[id].map(nazwa => [nazwa, id] as [string, Dziwna]))
)
/** Nazwy się nie zmieniają, a pytań jest dużo w każdej sekundzie */
const pamiec = new Map<string, Dziwna | null>()

export function dziwnaNazwa(nazwa: string): Dziwna | null {
  let id = pamiec.get(nazwa)
  if (id === undefined) {
    if (pamiec.size > 4000) pamiec.clear()
    pamiec.set(nazwa, (id = ZNANE.get(prosto(nazwa)) ?? null))
  }
  return id
}
