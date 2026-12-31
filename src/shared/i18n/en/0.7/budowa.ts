import type {Dict} from '../../tlumacz.ts'

/** Budowa tylko z własnych towarów */
export default {
  // Czego brakuje i skąd to wziąć
  'Brakuje: {ile}. Masz {ma} z {trzeba}.': 'Missing: {ile}. You have {ma} of {trzeba}.',
  '{nazwa} (od poziomu {n})': '{nazwa} (from level {n})',
  'Da ci to {zaklad}, a przechowa {magazyn}.': 'Made by: {zaklad}. Kept in: {magazyn}.',
  'Da ci to {zaklad}.': 'Made by: {zaklad}.',
  'Kupisz to na targu (kraina: {kraina}), a przechowa {magazyn}.': 'Sold at markets (region: {kraina}). Kept in: {magazyn}.',
  'Kupisz to na targu (kraina: {kraina}).': 'Sold at markets (region: {kraina}).',
  'Po trochu doniesiesz też w plecaku: odłóż towar w dowolnym swoim budynku.':
    'You can also carry it over bit by bit: drop the goods off in any building of yours.',
  'brakuje materiałów': 'materials missing',
  'Brakuje materiałów': 'Not enough materials',

  // Serwer
  'Brakuje: {lista}. Buduje się ze swoich towarów: ze składu podręcznego i z własnych magazynów.':
    'Missing: {lista}. You build with your own goods, from your depot and your warehouses.',
  'Hurtownia wozi tylko to, co zużyje zakład obok magazynu. Buduje się ze swoich towarów.':
    'The wholesaler only brings what the works next to a warehouse will use up. You build with your own goods.',
  'W zasięgu {n} pól nie ma przystanku z rampą ani zakładu, więc towar trafi tu tylko z plecaka albo z innego magazynu.':
    'There is no loading bay or works within {n} tiles, so goods only get here from your rucksack or another warehouse.',

  // Magazyn i zamawianie
  'W tym {n} na budowy i do zakładów: pociąg tego nie sprzeda.': 'Of these, {n} for building and for works: a train will not sell them.',
  'W tym {n} z hurtowni: tylko dla zakładu obok, a nie na budowy.':
    'Of these, {n} from the wholesaler: only for the works next door, not for building.',
  'Towar z hurtowni jest tylko dla zakładu obok: nic z niego nie zbudujesz i nikt go nie kupi.':
    'Goods from the wholesaler are only for the works next door: you cannot build with them and nobody will buy them.',
  'Nie ma skąd: hurtownia wozi tylko surowce dla zakładu obok magazynu. Resztę dowieź pociągiem, plecakiem albo z innego magazynu.':
    'Nowhere to order from: the wholesaler only supplies works next to a warehouse. Bring the rest by train, in your rucksack or from another warehouse.',

  // Podpowiedzi
  'Tylko z twojego składu i magazynów, skąd przyjadą same. Czego brakuje, to zrobi twój zakład, a towary krain kupisz na targu.':
    'Only from your depot and warehouses, and they come by themselves. Your works make what is missing, and markets sell the goods of each region.',
  'Najpierw wysoki poziom i własna stal, potem wysoki dom.': 'High level and your own steel first, high-rise second.',
  'Zwieź materiały do składu albo magazynów. Katalog mówi, czego brakuje i skąd to wziąć.':
    'Bring the materials to your depot or warehouses. The catalogue says what is missing and where to get it.',

  // Nowości
  'Ze swojego': 'With your own hands',
  'Domy, cuda i statki powstają z twoich towarów, a katalog mówi, czego brakuje i kto to zrobi.':
    'Houses, landmarks and ships are built with your own goods, and the catalogue says what is missing and who makes it.',
  'Budujesz ze swoich towarów': 'You build with your own goods',
  'Cegły, deski i stal biorą się tylko ze składu podręcznego i z twoich magazynów. Hurtownia na budowy już nie wozi.':
    'Bricks, planks and steel come only from your depot and your warehouses. The wholesaler no longer delivers to building sites.',
  'Katalog mówi, czego brakuje': 'The catalogue says what is missing',
  'Przy budynku i statku widać, ile masz, ile jeszcze trzeba, kto to zrobi i jaki magazyn to przechowa.':
    'Every building and ship shows how much you have, how much more you need, who makes it and which warehouse will keep it.',
  'Hurtownia wozi dla zakładów': 'The wholesaler supplies works',
  'Zamów surowiec do magazynu tuż obok cegielni albo huty. Zbudować z niego nic nie można, ale to, co zrobi zakład, jest już twoje.':
    'Order supplies to a warehouse right next to a brickworks or a steelworks. You cannot build with them, but whatever the works makes is yours.',
  'Kopalnia rudy bez stali': 'An ore mine without steel',
  'Do pierwszej huty wystarczą deski i cegły: z nich stają kopalnia rudy, hala i reszta wczesnych budynków. Ceny się nie zmieniły.':
    'Planks and bricks will take you to your first steelworks: the ore mine, the hall and the other early buildings need nothing else. Prices are the same.'
} satisfies Dict
