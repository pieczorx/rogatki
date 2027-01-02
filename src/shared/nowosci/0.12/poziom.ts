import type {Nowosc} from '../typy.ts'

/** Ekran poziomu i poradnik o punktach */
export default [
  {
    id: '0.12-poziom',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Kliknij w swój poziom',
    opis: 'Zobaczysz, ile brakuje do awansu, skąd masz punkty i za ile godzin wskoczy następny poziom.',
    gdzie: [{panel: 'poziom'}],
    obraz: 'poziom',
    wielka: true
  },
  {
    id: '0.12-rady',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Gra doradza, jak szybciej awansować',
    opis: 'Liczy je z twoich domów, pojazdów i pieniędzy. Najlepsza rada stoi na górze, a przycisk prowadzi na miejsce.',
    gdzie: [{panel: 'poziom'}],
    obraz: 'maszynista'
  }
] as const satisfies readonly Nowosc[]
