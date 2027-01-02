/**
 * Szlabany przy bramkach widziane oczami aut z tła. Ramiona rusza cechy/myto.ts, a ruch uliczny tylko pyta, czy to dla niego
 * podniosło się to, przed którym stoi. Klucz to styk, od którego zaczyna się pas za szlabanem.
 */
export interface Szlaban {
  /** 0 = na dole, 1 = w górze */
  otwarty: number
  /** Auto z tła, które właśnie zapłaciło; następne czeka na swoją kolej */
  wpuszczony: object | null
}

export const szlabany = new Map<number, Szlaban>()

/** Bramek, których nikt nie narysował, nie widać, więc nikt na nie nie czeka */
export function wolnoZaSzlaban(od: number, auto: object): boolean {
  const s = szlabany.get(od)
  return !s || (s.wpuszczony === auto && s.otwarty > 0.7)
}
