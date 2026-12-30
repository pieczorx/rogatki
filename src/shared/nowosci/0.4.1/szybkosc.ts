import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'tlok-bez-zadyszki',
    rodzaj: 'lepsze',
    tytul: 'W tłoku gra nie łapie zadyszki',
    opis: 'Wielkie miasta, setki pociągów i tłum graczy liczą się dwa razy szybciej. Sapią już tylko parowozy.',
    gdzie: [],
    obraz: 'pociagi',
    wielka: true
  },
  {
    id: 'powrot-bez-czekania',
    rodzaj: 'lepsze',
    tytul: 'Po przerwie świat rusza od razu',
    opis: 'Gdy po nowej wersji wszyscy wracają naraz, gra nie zamiera już na dwie sekundy.',
    gdzie: [],
    obraz: 'ludzie'
  }
] satisfies readonly Nowosc[]