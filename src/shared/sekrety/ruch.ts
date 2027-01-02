import type {Sekret} from './typy.ts'

/** Pociągi i auta, ludzie, zwierzęta, pogoda i pora dnia */
export default {
  teslunia: {
    dzial: 'pociagi',
    nazwa: 'Gorący towar',
    opis: 'Pociąg wjechał w Teslunię. Ugasili ją, więc zapaliła się jeszcze raz.',
    trop: 'Nie każde auto gaśnie od razu.'
  }
} as const satisfies Record<string, Sekret>
