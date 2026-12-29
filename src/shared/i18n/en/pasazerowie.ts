import type {Dict} from '../tlumacz.ts'

/** Pasażerowie w wagonach, wysiadanie i układanie kursu */
export default {
  'Zburzony przystanek': 'A demolished stop',
  'KOMPLET!': 'FULL HOUSE!',
  'PEŁNO!': 'PACKED!',
  'Ani szpilki!': 'Sardines, the lot of us!',
  'Wciągnąć brzuchy!': 'Breathe in, everyone!',
  'Nie mieszczą się: dokup wagon': 'They won’t all fit: add a carriage',
  'Nie mieszczą się: kup większy pociąg': 'They won’t all fit: buy a bigger train',
  'ok. {cena}': 'approx. {cena}',
  'Dokąd dojedzie': 'Where it can get to',
  'Pokaż to miejsce': 'Show me the spot',
  'Lista pokazuje tylko najbliższe przystanki. Dalszy wpisz z nazwy.':
    'Only the nearest stops are listed. Type the name of one further off.',
  'Nazwa przystanku': 'Stop name',
  'Do przystanku o takiej nazwie stąd nie dojedzie': 'It can’t get to any stop by that name from here',
  'komplet da ok. {cena}': 'a full load pays approx. {cena}',
  'Skład i pasażerowie': 'Carriages and passengers',
  'Wysiądź (X)': 'Get off (X)',
  'Wysiadanie: z pociągu także w biegu, z auta i statku na postoju':
    'Get off: a train even while it’s moving, a car or a ship once it has stopped',
  'przycisk „Wysiądź”': 'the “Get off” button',
  'W pojeździe: wysiadanie': 'On board anything: get off',
  'pusto##pociąg': 'empty',
  'luźno##pociąg': 'roomy',
  'dużo##pociąg': 'busy',
  'pełno##pociąg': 'full',
  'Ładunek: {n} z {miejsc}, {jak}': 'Cargo: {n} of {miejsc}, {jak}',
  'Pasażerowie: {n} z {miejsc}, {jak}': 'Passengers: {n} of {miejsc}, {jak}',
  'Do przystanku {stacja} brakuje drutu na {n} {n|polu|polach|polach}': 'The line to {stacja} has no wire on {n} {n|tile|tiles}',
  'Droga do przystanku {stacja} prowadzi cudzym torem, a te są dla ciebie zamknięte. Za dużo kraks.':
    'The way to {stacja} runs on other people’s track, and you are banned from it. Too many crashes.',
  'Do przystanku {stacja} prowadzi prywatny tor: {kto} wpuszcza tylko swoje pociągi':
    'The line to {stacja} is private: {kto} only lets their own trains in',
  'Pociąg wjeżdża tu tylko na tor obok przystanku {stacja}. Postaw przystanek po drugiej stronie albo zbuduj kładkę nad torami.':
    'Trains only come in on the track next to {stacja}. Build the stop on the other side, or put up the footbridge.',
  'Stąd zwrotnice nie puszczą do przystanku {stacja}. Zacznij kurs od innego.':
    'The points won’t let you through to {stacja} from here. Start the route somewhere else.',
  'Z przystanku {skad} nie wjedzie się prosto na przystanek {stacja}. Dodaj między nimi taki, na którym pociąg zawróci.':
    'There is no straight run from {skad} into {stacja}. Add a stop in between where the train can turn round.',
  'Brakuje drutu na {n} {n|polu|polach|polach} przed przystankiem {stacja}.': 'There is no wire on {n} {n|tile|tiles} before {stacja}.',
  'Do przystanku {stacja} jest tor, ale zwrotnice nie puszczają w tę stronę.':
    'There is track to {stacja}, but the points don’t go that way.',
  'Przy tym torze jest tylko przystanek {stacja}. Postaw drugi i będzie dokąd jeździć.':
    '{stacja} is the only stop on this line. Build another and there will be somewhere to go.',
  'Dalej jest cudzy tor, a cudze tory są na razie zamknięte. Za dużo kraks.':
    'From here it’s other people’s track, and you are banned from it for now. Too many crashes.',
  'Przy tym torze nie ma żadnego przystanku. Postaw dwa i będzie dokąd jeździć.':
    'There are no stops on this line. Build two and there will be somewhere to go.',
  'Dalej jest {most}, ale pociągu nie utrzyma.': 'Next comes {most}, and it won’t hold this train.',
  'Tor kończy się tutaj, a do przystanku {dalej} brakuje {m} {m|pola|pól|pól}.':
    'The track ends here, {m} {m|tile|tiles} short of {dalej}.',
  'Tor kończy się {n} {n|pole|pola|pól} za przystankiem {stacja}, a do przystanku {dalej} brakuje {m}.':
    'The track ends {n} {n|tile|tiles} past {stacja}, {m} short of {dalej}.',
  'Tor kończy się tuż za przystankiem {stacja}, a do przystanku {dalej} brakuje {m} {m|pola|pól|pól}.':
    'The track ends just past {stacja}, {m} {m|tile|tiles} short of {dalej}.'
} satisfies Dict
