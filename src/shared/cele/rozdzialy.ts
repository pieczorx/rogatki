/** Rozdziały: pięć celów i pomnik. Po ostatnim pomniku rozdziały idą dalej, już tylko z premią. */

export const W_ROZDZIALE = 5

interface Rozdzial {
  nazwa: string
  /** Rzecz z katalogu drobiazgów, którą odtąd wolno stawiać */
  pomnik: string
}

export const ROZDZIALY: readonly Rozdzial[] = [
  {nazwa: 'Łopata w ziemię', pomnik: 'pomnik-lopata'},
  {nazwa: 'Przerwa śniadaniowa', pomnik: 'pomnik-kanapka'},
  {nazwa: 'Wszyscy patrzą', pomnik: 'pomnik-golab'},
  {nazwa: 'Bilety do kontroli', pomnik: 'pomnik-bilet'},
  {nazwa: 'Odjazd!', pomnik: 'pomnik-zawiadowca'},
  {nazwa: 'Zgodnie z rozkładem', pomnik: 'pomnik-zegar'},
  {nazwa: 'Para buch', pomnik: 'pomnik-parowoz'},
  {nazwa: 'Dookoła świata', pomnik: 'pomnik-globus'}
]

/** Ile rozdziałów zamyka tyle zrobionych celów */
export const zamkniete = (ile: number): number => Math.floor(ile / W_ROZDZIALE)

/** Rozdział o tym numerze, licząc od zera; po ostatnim pomniku zostaje sam numer */
export const rozdzial = (nr: number): Rozdzial | undefined => ROZDZIALY[nr]

const NUMER = new Map(ROZDZIALY.map((r, i) => [r.pomnik, i + 1]))
/** Po ilu rozdziałach wolno postawić tę rzecz; 0 = od zawsze */
export const poRozdziale = (ozdoba: string): number => NUMER.get(ozdoba) ?? 0
