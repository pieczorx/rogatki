import type {Nowosc} from '../typy.ts'

/** Dziennik sekretów i easter eggi: pociągi, ludzie, zwierzęta, pogoda */
export default [
  {
    id: 'dziennik-sekretow',
    rodzaj: 'nowe',
    tytul: 'Dziennik sekretów w albumie',
    opis: 'Świat robi dziwne rzeczy, gdy nikt na to nie czeka. Co zobaczysz, trafia do dziennika, a reszta ma tropy. Wejście: menu i album.',
    gdzie: [{panel: 'sekrety'}, {panel: 'album'}],
    obraz: 'sekrety',
    wielka: true,
    bilet: 'wolne'
  },
  {
    id: 'sekrety-przy-torach',
    rodzaj: 'nowe',
    tytul: 'Krowa na peronie, lis na tropie',
    opis: 'Zwierzęta, podróżni i pogoda mają teraz własne pomysły. Rozglądaj się na przystankach i przy torach.',
    gdzie: [],
    obraz: 'krowa',
    bilet: 'wolne'
  }
] as const satisfies readonly Nowosc[]
