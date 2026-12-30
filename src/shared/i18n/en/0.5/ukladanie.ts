import type {Dict} from '../../tlumacz.ts'

/** Układanie torów, wiadukty i dworce pod kątem */
export default {
  // Menu wiaduktów
  'Mosty i wiadukty': 'Bridges and viaducts',
  Wiadukty: 'Viaducts',
  'Najpierw wiadukt, a potem po nim tor, droga albo chodnik': 'Viaduct first, then track, a road or a pavement on top',
  każdego: 'everyone',
  'przęsło do {n} {n|pola|pól|pól}, rampy po {r}': 'span up to {n} {n|tile|tiles}, ramps of {r}',
  'Tutaj się nie zmieści.': 'Won’t fit here.',

  // Stawianie
  'Wskaż tor, drogę albo wodę, nad którą ma stanąć': 'Point at the track, road or water it should cross',
  'Puść tam, gdzie ma się skończyć druga rampa': 'Release where the second ramp should end',
  'Stanie pusty. Potem poprowadź po nim tor, tramwaj, drogę albo chodnik.':
    'It goes up empty. Then run track, a tram, a road or a pavement across it.',
  'Droga, która tu leży, wjedzie na górę.': 'The road that lies here will go up on top.',
  'Tor, który tu leży, wjedzie na górę.': 'The track that lies here will go up on top.',
  'Wiadukt stoi. Teraz poprowadź po nim tor, drogę albo chodnik.': 'The viaduct is up. Now run track, a road or a pavement across it.',
  'Tor na wiadukcie': 'Track on a viaduct',
  '{co} na wiadukcie': '{co} on a viaduct',
  'Wybierz wiadukt': 'Pick a viaduct',
  'W poziomie się tu nie da. Kliknij i wybierz wiadukt.': 'No way across on the level. Click and pick a viaduct.',
  'Wiadukt zamiast przejazdu': 'A viaduct instead of a crossing',
  'Obrót semafora, mostu, wiaduktu albo budynku w ręku': 'Turn the signal, bridge, viaduct or building you’re holding',
  'Przy torach: jeden albo dwa naraz': 'With track in hand: one or two at a time',

  // Jak to działa?
  'Wiadukt stoi obok mostów': 'Viaducts live next to bridges',
  'Postaw go nad drogą, torem albo rzeką, a potem poprowadź po nim tor, drogę albo chodnik. Każda rampa zajmuje co najmniej {n} pól.':
    'Put one over a road, a track or a river, then run track, a road or a pavement across it. Each ramp takes at least {n} tiles.',

  // Łączenie torów
  'Łącz z torami': 'Join tracks',
  'Połączenie powstaje tylko tam, gdzie wskażesz tor. Wyłącz, gdy prowadzisz nową linię tuż obok starej.':
    'Track joins only where you point at existing track. Turn it off to run a new line right next to an old one.',
  'Leży tu już tor, a łączenie jest wyłączone. Włączysz je klawiszem N.':
    'There is track here already and joining is off. Press N to turn it on.',
  '{n} {n|połączenie|połączenia|połączeń} z torem': '{n} {n|join|joins} with track',
  'Przy torach: czy łączyć z tymi, które już leżą': 'With track in hand: whether to join existing track',

  // Perony dwustronne
  'w tym drugi tor z rozjazdami {cena}': '{cena} of that is the second track with points',
  'W cenie jest drugi tor z wpięciem w linię za {ile:zl}.': 'The price includes {ile:zl} for the second track, joined to the line.',
  'Drugi tor nie ma tu jak wrócić do linii': 'The second track has no way back to the line here',
  'Tor kończy się zaraz za peronem, a drugi ma się w niego wpiąć. Przedłuż go o {n} {n|pole|pola|pól}.':
    'The track ends right after the platform, and the second one has to join it. Extend it by {n} {n|tile|tiles}.',

  // Czemu się nie da
  'To cudzy wiadukt': 'This viaduct belongs to someone else',
  'Najpierw zdejmij z wiaduktu tor albo drogę': 'Take the track or the road off the viaduct first',
  'Rampa wiaduktu stoi tylko na suchym lądzie': 'A viaduct ramp needs dry land',
  'Za stromo na rampę wiaduktu': 'Too steep for a viaduct ramp',
  'Pod wiaduktem jest tu za mało miejsca, bo grunt idzie w górę': 'Too little room under the viaduct here, the ground rises',
  'Po wiadukcie tor biegnie od końca do końca': 'Track on a viaduct runs from one end to the other',
  'Tędy biegnie wiadukt': 'A viaduct runs through here',
  'Na wiadukcie zmieści się zwykła droga, po jednym pasie w każdą stronę': 'A viaduct takes an ordinary road, one lane each way',
  'Na wiadukt wejdzie zwykła droga. Szerszą podniesie estakada z menu dróg.':
    'A viaduct takes an ordinary road. For a wider one, use the flyover in the roads menu.',
  'Na wiadukt wchodzi się tylko od końca rampy': 'You can only get on a viaduct at the end of a ramp',
  'Po wiadukcie droga biegnie od końca do końca': 'A road on a viaduct runs from one end to the other',
  'Po tym wiadukcie biegnie już tor. Droga potrzebuje własnego.': 'This viaduct already carries track. The road needs its own.',
  'Rampa ma {r} pól, a na {n} z nich jest już: {co}': 'The ramp is {r} tiles long, and {n} of them already hold: {co}',
  'Rampa stoi tylko na suchym lądzie, a {n} {n|jej pole wypada|jej pola wypadają|jej pól wypada} w wodzie albo w skale':
    'A ramp needs dry land, and {n} of its tiles {n|lands|land} in water or rock',
  'Za stromo na rampę na {n} {n|polu|polach|polach}. Przesuń wiadukt albo obróć go w drugą stronę.':
    'Too steep for a ramp on {n} {n|tile|tiles}. Move the viaduct or turn it the other way.',
  'Na {n} {n|polu|polach|polach} grunt podchodzi pod samo przęsło. Przesuń wiadukt niżej albo wyżej na zboczu.':
    'On {n} {n|tile|tiles} the ground comes right up to the span. Move the viaduct lower or higher on the slope.',
  'Pod przęsłem stoi: {co}': 'In the way under the span: {co}',
  'Tędy górą biegnie już coś innego: {co}': 'Something already passes overhead here: {co}',
  'Wzdłuż wiaduktu leży kawałek drogi. Dociągnij ją do obu końców albo zburz.':
    'A piece of road lies along the viaduct. Extend it to both ends or knock it down.',
  'Wzdłuż wiaduktu leży kawałek toru. Dociągnij go do obu końców albo zburz.':
    'A piece of track lies along the viaduct. Extend it to both ends or knock it down.',
  'Za krótko: brakuje {n} {n|pola|pól|pól}. Ten wiadukt zajmuje co najmniej {min}, bo ma dwie rampy.':
    'Too short by {n} {n|tile|tiles}. This viaduct takes at least {min}, because it has two ramps.',
  'Za daleko o {n} {n|pole|pola|pól}: przęsło tego wiaduktu sięga {max}.':
    'Too far by {n} {n|tile|tiles}: the span of this viaduct reaches {max}.',
  'Pod przęsłem odchodzi boczna droga i zostałaby bez połączenia': 'A side road branches off under the span and would be cut off',

  // Co stoi na drodze
  'inny wiadukt': 'another viaduct',
  most: 'a bridge',
  droga: 'a road',
  chodnik: 'a pavement',
  tor: 'track',
  semafor: 'a signal',
  'węzeł drogowy': 'a road junction',
  'tor tramwajowy': 'tram track',
  'przystanek {nazwa}': 'the {nazwa} stop',
  'coś, czego nie da się ruszyć': 'something that can’t be moved',

  // Co nowego
  'Wiadukt kupisz jak most': 'Buy a viaduct like a bridge',
  'Wybierz go w menu mostów i postaw nad przeszkodą. Potem poprowadzisz po nim tor, tramwaj, drogę albo chodnik.':
    'Pick one in the bridges menu and put it over an obstacle. Then run track, a tram, a road or a pavement across it.',
  'Wiadukt stanie też na stoku': 'Viaducts stand on slopes too',
  'Rampy i słupy same dopasują się do łagodnego zbocza. Gdy coś przeszkadza, gra pokaże dokładnie które pola.':
    'Ramps and pillars fit themselves to a gentle slope. When something is in the way, the game shows you exactly which tiles.',
  'Tory obok siebie': 'Tracks side by side',
  'Nowa linia łączy się ze starą tylko tam, gdzie wskażesz tor, i widać to na podglądzie. Klawisz N wyłącza łączenie całkiem.':
    'A new line joins an old one only where you point at its track, and the preview shows it. The N key turns joining off.',
  'Dwie pary torów łączą się gładko': 'Double tracks join smoothly',
  'Para, która dochodzi z boku, wjeżdża w linię dwoma łukami, w obie strony. Bez kątów prostych i przypadkowych zwrotnic.':
    'A pair coming in from the side curves into the line both ways. No right angles and no accidental points.',
  'Drugi tor przy peronie robi się sam': 'The second platform track lays itself',
  'Postaw peron wyspowy albo kładkę, a drugi tor położy się razem z rozjazdami. Cenę widać przed kliknięciem.':
    'Put up an island platform or a footbridge, and the second track comes with it, points included. You see the price before you click.',
  'Dworzec stanie też na skos': 'Stations at an angle',
  'Każdy przystanek kolejowy i tramwajowy stoi teraz w ośmiu kierunkach. R obraca go w polu, a przy torze przerzuca na drugą stronę.':
    'Every train and tram stop now stands in eight directions. R turns it in a field, and next to track it flips to the other side.',
  'Rozjazd zmieści się przy peronie': 'Points fit at the end of a platform',
  'Na końcu dłuższego peronu tor może się rozwidlić. A gdy coś przeszkadza, podgląd pokaże to przed kliknięciem.':
    'Track can branch at the end of a longer platform. When something is in the way, the preview shows it before you click.'
} satisfies Dict
