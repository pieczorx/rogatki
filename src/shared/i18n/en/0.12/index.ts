import cele from './cele.ts'
import poziom from './poziom.ts'
import zjawiska from './zjawiska.ts'
import ruch from './ruch.ts'
import swiat from './swiat.ts'
import type {Dict} from '../../tlumacz.ts'

/** Teksty wersji 0.12, każda część w swoim pliku */
export default {
  'Cele bez końca, sekrety i tornado': 'Endless goals, secrets and a tornado',
  'Cele już się nie kończą, po kliknięciu w poziom widać, jak go podnieść, a w świecie czekają sekrety i groźna pogoda.':
    'Goals never run out, clicking your level shows how to raise it, and the world now hides secrets and some nasty weather.',
  // Dziennik sekretów: wspólne dla obu połów
  'Sekret odkryty: {co}': 'Secret found: {co}',
  'Tego sekretu tak się nie odkrywa': 'That’s not how you find this secret',
  'Pociągi i auta': 'Trains and cars',
  'Pogoda i pora dnia': 'Weather and time of day',
  'Drogi i policja': 'Roads and police',
  'Ubrania i rzeczy': 'Clothes and things',
  'Ekran i klawisze': 'Screen and keys',
  'Ważne daty': 'Special dates',
  'Razem z innymi': 'Together with others',
  'Bardzo rzadkie': 'Very rare',
  'Gorący towar': 'Hot goods',
  'Pociąg wjechał w Teslunię. Ugasili ją, więc zapaliła się jeszcze raz.':
    'A train ran into a Teslunia. They put it out, so it caught fire again.',
  'Nie każde auto gaśnie od razu.': 'Not every car goes out at once.',
  'Zawrót głowy': 'Dizzy spell',
  'Dziesięć kliknięć w poziom i liczba nie wie, gdzie góra.': 'Ten clicks on your level and the number no longer knows which way is up.',
  'Jedna liczba na ekranie nie lubi, gdy się ją szturcha.': 'One number on the screen hates being poked.',
  // Skąd są punkty
  'Zakupy pojazdów': 'Buying vehicles',
  'Misje i zlecenia': 'Missions and orders',
  'Cała reszta': 'Everything else',
  ...cele,
  ...poziom,
  ...zjawiska,
  ...ruch,
  ...swiat
} satisfies Dict
