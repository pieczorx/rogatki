import type {Dict} from '../tlumacz.ts'

/** Nawigacja do pineski i spis tego, co gracz już postawił */
export default {
  Nawigacja: 'Navigation',
  Nawiguj: 'Navigate',
  'Zakończ nawigację': 'Stop navigation',
  'Szukam najszybszej drogi': 'Looking for the fastest way',
  'Idź na przystanek {nazwa}': 'Walk to the stop: {nazwa}',
  'Idź do celu: {co}': 'Walk to: {co}',
  'Idź do pineski': 'Walk to the pin',
  '{co}, kierunek {dokad}': '{co} towards {dokad}',
  'Do przystanku {nazwa}, {czas}': 'Get off at {nazwa}, {czas}',
  '{ile}, pieszo najszybciej': '{ile}, walking is fastest',
  'Wysiądź na przystanku {nazwa}': 'Get off at {nazwa}',
  'lada chwila': 'any moment now',
  'Do celu: {co}': 'Heading to: {co}',
  'Do pineski': 'Heading to the pin',
  'Nie ma tam żadnej drogi': 'There is no way to get there',
  'ok. {cena:zl}': 'about {cena:zl}',
  'Bez opłat zostaje droga pieszo. Cudzym pojazdem: {czas}, bilety ok. {cena}.':
    'Without fares, you can only walk. With other players’ vehicles: {czas}, tickets about {cena}.',
  'Bez opłat nie ma tam drogi. Cudzym pojazdem: {czas}, bilety ok. {cena}.':
    'There is no way there without fares. With other players’ vehicles: {czas}, tickets about {cena}.',
  'Cała droga': 'Whole route',
  'Tyle jeszcze do celu': 'Time left',
  'Co dalej': 'What comes next',
  'Jesteś na miejscu': 'You have arrived',
  'Unikaj opłat': 'Avoid fares',
  'Tylko własne pojazdy, bo za cudze płacisz': 'Only your own vehicles, because you pay to ride with others',

  masz: 'own',
  'Masz {n}. Pokaż, gdzie.': 'You own {n}. Show where.',
  'Masz {n}, w budowie {b}. Pokaż, gdzie.': 'You own {n}, with {b} under construction. Show where.',
  'Masz {n}, w budowie {b}': 'You own {n}, with {b} under construction',
  'Gdzie to mam': 'Where I have it',
  'Za miastem': 'Out of town',
  'w budowie': 'under construction',
  'Nic takiego już tu nie stoi.': 'Nothing like that is standing any more.',
  'Pokaż dalsze, zostało {n}': 'Show more, {n} left',
  'Jeszcze {n} stoi dalej stąd.': '{n} more farther away.',
  'Wróć do sklepu': 'Back to the shop'
} satisfies Dict
