import type {Dict} from '../../tlumacz.ts'

/** Skosy, połączenia i pobocza */
export default {
  // Aleje z dwoma torami
  'Aleja z jednym torem': 'Avenue with a single track',
  'Tramwaj wraca tym samym torem, więc drugi musi poczekać.': 'The tram comes back the way it went, so the next one waits.',
  'Szeroka aleja z jednym torem': 'Wide avenue with a single track',
  'Osiem pasów dla aut i jeden dla tych, którzy się spieszą.': 'Eight lanes for cars and one for people in a hurry.',
  'Zmieścił się nawet tramwaj, i to w obie strony. Zabrakło miejsca na miasto.': 'Trams fit, both ways. The town does not.',
  // Przejazdy na ukos
  'Tor może drogę tylko przeciąć, prosto albo na ukos. Nie skręcaj na przejeździe.':
    'Track may only cross a road, straight or at an angle. No bends on the crossing.',
  'Droga może tor tylko przeciąć, prosto albo na ukos. Nie skręcaj na torach.':
    'A road may only cross track, straight or at an angle. No bends on the rails.',
  'Dwa skosy minęłyby się tu rogami pól. Przesuń jeden o pole, a przetną się pośrodku.':
    'These two diagonals would only touch at tile corners. Move one by a tile and they will cross in the middle.',
  'Tor nie przejdzie przez skrzyżowanie ani zakręt szerokiej drogi. Przetnij ją tam, gdzie biegnie prosto.':
    "Track can't cross a wide road at a junction or a bend. Cross it where it runs straight.",
  'Nad szeroką drogę tor albo jezdnię przenosi wiadukt. Postaw go osobno.':
    'Over a wide road you need a separate viaduct, for the track or for the road.',
  // Szerokie drogi na skos
  'Z szeroką drogą łączysz się tylko tam, gdzie biegnie prosto, a tu idzie na skos.':
    'You can only join a wide road where it runs straight, and here it goes diagonally.',
  'Za ciasno na zakręt szerokiej drogi. Zostaw przed nim i za nim po {n} {n|pole|pola|pól}.':
    'Too tight for a wide road to bend. Leave {n} {n|tile|tiles} before and after it.',
  'Szeroka droga nie skręca ze skosu od razu w skos. Zostaw między nimi {n} {n|pole|pola|pól} prosto.':
    'A wide road cannot turn from one diagonal straight into another. Leave {n} straight {n|tile|tiles} between them.',
  'Na skosie droga nie zmienia szerokości. Poprowadź nową przez cały skos, aż tam, gdzie biegnie prosto.':
    'A road cannot change width on a diagonal. Lay the new one along all of it, up to where it runs straight.',
  'Tor biegnie tu na ukos, a szeroka droga na skos przecina tylko prosty. Przejdź przez niego prosto.':
    'The track here is diagonal, and a diagonal wide road only crosses straight track. Cross it straight.',
  'Szerokiej drogi na skos tor na ukos nie przetnie. Poprowadź go tędy prosto.':
    'Diagonal track cannot cross a diagonal wide road. Run it straight here.',
  'Szeroka droga biegnie tu na skos. Postaw przystanek tam, gdzie idzie prosto.':
    'The wide road runs diagonally here. Put the stop where it goes straight.',
  // Nowości
  'Aleje i ekspresówki na skos': 'Avenues and expressways go diagonal',
  'Weź Drogę, wybierz szerokość i wskaż dwa końce. Każda skręca już po 45 stopni, a klawisz R wymusza skos albo go wyłącza.':
    'Pick Road, choose a width and point at both ends. Every road can now bend by 45 degrees, and R forces diagonals or turns them off.',
  'Drogi łączą się łagodnie': 'Roads blend into each other',
  'Aleja zwęża się w ulicę po krzywej, a nawierzchnie, chodniki i krawężniki przechodzą jedne w drugie. Stare drogi też.':
    'An avenue now curves in to meet a street, and surfaces, pavements and kerbs merge. Old roads do it too.',
  'Droga przetnie tor na ukos': 'Roads cross track at an angle',
  'Prowadź ją przez tory prosto albo na skos. Szeroka droga ma teraz jeden przejazd z rogatkami przy krawędziach.':
    'Take a road across the rails straight or diagonally. A wide road now has one crossing, with barriers at its edges.',
  'Dwa tory w alei': 'Two tracks in an avenue',
  'Aleja z torowiskiem mieści po jednym torze w każdą stronę. Dawną poszerzysz, prowadząc nową po niej.':
    'An avenue with a tramway fits one track each way. To widen an old one, lay the new one over it.',
  'Zjedziesz na pobocze także w lesie': 'Pull over in the woods too',
  'Drzewa odsunęły się od jezdni. Można stanąć obok niej i nikomu nie zagradzać drogi.':
    'Trees keep their distance from the road, so you can stop beside it without blocking anyone.',
  'Krowa stanie przed tramwajem': 'A cow can stop a tram',
  'Postaw ją na torach tramwajowych, a motorniczy zahamuje i poczeka, aż zejdzie. Auta i autobusy też.':
    'Put one on tram track and the driver brakes and waits until it leaves. Cars and buses do too.'
} satisfies Dict
