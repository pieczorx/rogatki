import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'zgoda-na-budowanie',
    rodzaj: 'nowe',
    tytul: 'Budowanie ze znajomymi',
    opis: 'Otwórz w telefonie rozmowę ze znajomym i włącz „Pozwól ruszać moje rzeczy”. Od tej chwili buduje na twojej ziemi jak na swojej, a sprzedać nie sprzeda nic.',
    gdzie: [{panel: 'telefon'}],
    obraz: 'ludzie',
    wielka: true
  }
] satisfies readonly Nowosc[]
