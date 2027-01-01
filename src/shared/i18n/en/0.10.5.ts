import type {Dict} from '../tlumacz.ts'

/** Teksty wersji 0.10.5: plansza, która zastępuje zerwane połączenie, gdy wychodzi nowa wersja */
export default {
  'Szlaban w górę': 'Barrier up',
  'Gdy wychodzi nowa wersja, gra mówi o tym wprost, zamiast udawać awarię, i wpuszcza z powrotem po jednym kliknięciu.':
    'When a new version comes out, the game says so instead of looking broken, and lets you back in with one click.',
  'Aktualizacja bez zerwanego połączenia': 'Updates no longer look like a crash',
  'Przy nowej wersji zobaczysz, co w niej jest, i jeden przycisk. Po odświeżeniu stoisz tam, gdzie wcześniej.':
    'You see what is new and a single button. After a refresh you are standing right where you were.',

  // --- Trwa ---
  'Gra się aktualizuje': 'The game is updating',
  'To potrwa chwilę: nowa wersja właśnie przejeżdża. Wszystko, co stoi, jest zapisane.':
    'This won’t take long: the new version is just passing through. Everything you have built is saved.',
  'Trwa to dłużej niż zwykle, ale dalej próbujemy. Nic nie trzeba robić.':
    'It’s taking longer than usual, but we’re still trying. There’s nothing you need to do.',

  // --- Gotowa ---
  'Nowa aktualizacja': 'New update',
  'Wersja {n}': 'Version {n}',
  'Szlaban w górze. Odśwież grę, żeby jechać dalej.': 'The barrier is up. Refresh the game to carry on.',
  'Odśwież i graj dalej': 'Refresh and keep playing',
  'Odświeżamy…': 'Refreshing…',
  'Nowa wersja jest jeszcze w drodze. Spróbuj ponownie za chwilę.': 'The new version is still on its way. Try again in a moment.'
} satisfies Dict
