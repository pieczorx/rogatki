import type {Dict} from '../tlumacz.ts'

/** Tramwaje: układanie torów, przystanki, pierwszeństwo i auta zostawione na szynach */
export default {
  // Układanie torów
  'Jak kłaść tory': 'How to lay track',
  'Dwa tory': 'Double track',
  'Jeden tor': 'Single track',
  Pętla: 'Turning loop',
  'Pętla tramwajowa': 'Tram turning loop',
  'Poza ulicą: {co}': 'Off the street: {co}',
  'Poza jezdnią. Na ulicy szyny leżą w asfalcie.': 'Off the road only. In the street, rails sit in the tarmac.',
  Trawnik: 'Lawn',
  Beton: 'Concrete',
  Tłuczeń: 'Ballast',
  'Wskaż początek na ulicy albo w polu': 'Pick a start, in the street or in a field',
  'Tą drogą tramwaj nie pojedzie, więc tor idzie obok. Środkiem jeździ w alei z torowiskiem.':
    'Trams cannot use this road, so the track goes alongside. They run down the middle of an avenue with a tram bed.',
  'Prowadź ulicą, tory same trzymają się jezdni': 'Follow the street, the rails will stick to the road by themselves',
  'Wskaż ślepy koniec toru. Tramwaj zawróci tu bez przesiadki motorniczego.':
    'Pick a dead end. The tram will turn round here and the driver can stay seated.',
  'Wskaż ślepy koniec toru: tam tramwaj zawróci': 'Pick a dead end: that is where the tram will turn round',
  'Wskaż miejsce blisko domów, choćby na ulicy. Trzy pola toru są w zestawie.':
    'Pick a spot near homes, a street will do. Three tiles of track are included.',
  '{n} {n|z nich może|z nich mogą|z nich może} wybrać między pociągiem a tramwajem.': '{n} of them can choose between train and tram.',
  'Na pętlę trzeba wolnego placu za końcem toru, mniej więcej cztery na cztery':
    'A loop needs clear ground past the end of the track, about four by four',
  'Na skrzyżowaniu z koleją nikt nie chce czekać': 'Nobody wants to wait on a railway crossing',
  'Na skrzyżowaniu przystanek się nie zmieści. Pole dalej już tak.': 'A stop won’t fit on a junction. One tile along, it will.',
  'Na ukos przystanek się tu nie zmieści': 'A stop won’t fit here at an angle',
  'Tędy tramwaj nie przejedzie. Ulicą zawsze się da.': 'No way through for a tram. The street always works.',
  'na drugi tor za wąsko': 'too narrow for a second track',
  'Ten przystanek obsługuje już oba tory': 'This stop already serves both tracks',
  'Kolej ulicą nie pojedzie, ale tramwaj tak. Kliknij, a weźmiesz tory tramwajowe.':
    'Trains don’t do high streets, but trams do. Click to switch to tram track.',
  'Tu pojedzie tylko tramwaj': 'Trams only here',
  'Weź tory tramwajowe': 'Take the tram track',

  'Obok ulicy': 'Beside the street',
  Zajezdnia: 'Depot',
  'Zajezdnia tramwajowa': 'Tram depot',
  'Zajezdnia Chocianowice, Łódź': 'Chocianowice depot, Łódź',
  'Zajezdnia od poziomu {n}': 'The depot opens at level {n}',
  'Pierwszy tramwaj wyjeżdża o czwartej. Kawa o trzeciej.': 'The first tram leaves at four. The tea goes on at three.',
  'Wskaż ślepy koniec toru. Trzy tory pod dachem i tańsi motorniczowie w okolicy.':
    'Pick a dead end. Three tracks under one roof, and cheaper drivers nearby.',
  'Wskaż ślepy koniec toru: tam stanie zajezdnia': 'Pick a dead end: that is where the depot goes',
  'Ten tor kończy się na skos. Dołóż mu jedno pole prosto.': 'This track ends on a diagonal. Add one straight tile to it.',
  'Zajezdnia potrzebuje wolnego placu pięć na pięć, dwa pola za końcem toru':
    'A depot needs clear ground, five by five, two tiles past the end of the track',
  'Prowadź wzdłuż ulicy. Własne torowisko omija korki.': 'Run it along the street. A track of its own skips the traffic.',
  'Obok ulicy nie ma tu miejsca. Szyny w jezdni zmieszczą się zawsze.': 'No room beside the street here. Rails in the road always fit.',

  // Pierwszeństwo
  'Za wymuszenie na tramwaju': 'Cutting up a tram',
  'Stoisz na torach. Tramwaj nie ma jak cię ominąć.': 'You are parked on the track. A tram cannot steer round you.',
  'Wymuszenie! Tramwaj hamował awaryjnie, a pasażerowie cię zapamiętają.':
    'You cut up a tram! It had to brake hard, and the passengers never forget a face.',
  'Stłuczka z tramwajem. Tramwaj wygrał, jak zawsze.': 'You bumped into a tram. The tram won, as always.',
  'Motorniczy przestawił cię na chodnik. Bez słowa, ale z westchnieniem.':
    'The tram driver moved you onto the pavement. Not a word, just a sigh.',
  'Pasażerowie przenieśli twoje auto na chodnik. Za tarasowanie torów: {ile:zl}':
    'The passengers carried your car onto the pavement. For blocking the track: {ile:zl}',
  'Laweta zdjęła twoje auto z torów: {ile:zl}': 'A tow truck lifted your car off the track: {ile:zl}'
} satisfies Dict
