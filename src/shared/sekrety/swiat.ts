import type {Sekret} from './typy.ts'

/** Budynki, drogi, woda, rzeczy, nazwy, ekran, daty, wspólne i bardzo rzadkie */
export default {
  zawroty: {
    dzial: 'ekran',
    nazwa: 'Zawrót głowy',
    opis: 'Dziesięć kliknięć w poziom i liczba nie wie, gdzie góra.',
    trop: 'Jedna liczba na ekranie nie lubi, gdy się ją szturcha.',
    ekran: true
  }
} as const satisfies Record<string, Sekret>
