import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.11-tabor-z-gornej-polki',
    rodzaj: 'nowe',
    tytul: 'Kaczka, sushi i tramwaj z koroną',
    opis: 'Dziesięć nowych pociągów, wagonów i tramwajów od poziomu 21. W sklepie obejrzysz każdy z bliska.',
    gdzie: [
      {panel: 'sklep', karta: 'lokomotywa'},
      {rzecz: 'pojazd:mallard'},
      {rzecz: 'pojazd:shinkansen'},
      {rzecz: 'pojazd:wagon-orient'},
      {rzecz: 'pojazd:wagon-balowy'},
      {rzecz: 'pojazd:wagon-antresola'},
      {rzecz: 'pojazd:towarowy-sejf'},
      {rzecz: 'pojazd:towarowy-rakieta'},
      {rzecz: 'pojazd:reims-citadis'},
      {rzecz: 'pojazd:marsylia-flexity'},
      {rzecz: 'pojazd:tramwaj-kareta'}
    ],
    obraz: 'pojazd:mallard',
    bilet: 'na-bilet'
  },
  {
    id: '0.11-szybkie-wagony',
    rodzaj: 'nowe',
    tytul: 'Dwa wagony dla szybkich lokomotyw',
    opis: 'Wiedeński Porządek jedzie 205 km/h, a Kurier Nie Zastał wozi 60 ton szybciej niż dotąd. Oba od poziomu 20.',
    gdzie: [{panel: 'sklep', karta: 'wagon'}, {rzecz: 'pojazd:wagon-viaggio'}, {rzecz: 'pojazd:towarowy-kurier'}],
    obraz: 'pojazd:wagon-viaggio',
    bilet: 'wolne'
  }
] satisfies Nowosc[]
