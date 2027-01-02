import type {Dict} from '../../tlumacz.ts'

/** Budowa dróg, mostów i wiaduktów */
export default {
  'Most staje razem z drogą': 'Bridges come with the road',
  'Przeciągnij drogę z brzegu na brzeg, także na skos. Most wybierzesz obok ceny, a pod autostradą stanie estakada.':
    'Drag a road from bank to bank, diagonally too. Pick the bridge next to the price, and a motorway gets a flyover.',
  'Autostrada przejedzie pod górą': 'Motorways go under mountains',
  'Poprowadź szeroką drogę prosto przez skałę. Stanie jeden tunel na wszystkie pasy, ze światłami nad każdym z nich.':
    'Take a wide road straight through the rock. You get one tunnel for every lane, with a signal above each of them.',
  'Domy frontem do drogi na skos': 'Houses that face diagonal roads',
  'Mały dom sam obróci się do takiej drogi. Przy większym widać na pomarańczowo, które rogi pól droga już zajęła.':
    'A small house turns to face such a road by itself. For bigger ones, orange marks the corners the road has taken.',
  'Autostrada łagodnie zmienia się w drogę': 'Motorways ease into ordinary roads',
  'Pasy schodzą się na sześciu polach, a tablice mówią, gdzie autostrada się kończy. Przy jezdni stoją bariery.':
    'Lanes merge over six tiles and signs tell you where the motorway ends. Crash barriers line the carriageway.',
  'Droga gładko wchodzi do portu': 'Roads run smoothly into the port',
  'Przy stawianiu przystani i drogi od razu widać, czy auta wjadą na prom i do którego pola doprowadzić jezdnię.':
    'Placing a pier or a road now shows whether cars can board the ferry and which tile the road should reach.',
  'Wiadukt łączy się z drogą z obu stron': 'Viaducts join the road at both ends',
  'Estakada przejdzie też nad cudzymi torami, a szyny tramwaju nie znikają już pod chodnikiem.':
    'Flyovers can cross other people’s tracks too, and tram rails no longer vanish under the pavement.',

  // Mosty i estakady razem z drogą
  'Zacznij drogę na brzegu, a most stanie razem z nią.': 'Start the road on the bank and the bridge will come with it.',
  '{n} {n|pole|pola|pól} z {ile|mostem|mostami|mostami} · {cena:zl}': '{n} {n|tile|tiles} with {ile|a bridge|bridges} · {cena:zl}',
  '{n|Most stanie|Mosty staną|Mosty staną} razem z drogą.': '{n|The bridge comes|The bridges come} with the road.',
  'Wskaż wodę albo przeciągnij od brzegu do brzegu': 'Point at water or drag from bank to bank',
  'Most na tej drodze': 'Bridge on this road',
  'Poprzedni most': 'Previous bridge',
  'Następny most': 'Next bridge',
  'Z estakadą': 'With a flyover',
  'Postaw estakadę': 'Build the flyover',
  'Nad wodą stanie estakada na {n} {n|pole|pola|pól}, razem z drogą.':
    'A flyover {n} {n|tile|tiles} long will cross the water, together with the road.',
  'Nad wodą szeroka droga idzie estakadą, a tę stawia się z asfaltu, ekspresówki albo autostrady.':
    'A wide road crosses water on a flyover, and those are built with asphalt, expressway or motorway.',
  'Nad wodą taka droga idzie estakadą, od {n}. poziomu. Węższa przejdzie po moście.':
    'A road like this crosses water on a flyover, from level {n}. A narrower one fits on a bridge.',
  'Nad wodą estakada biegnie prosto. Zostaw po trzy proste pola na każdym brzegu.':
    'Over water a flyover runs straight. Leave three straight tiles on each bank.',
  'Za szeroka woda nawet na estakadę. Poszukaj węższego miejsca.': 'Too much water even for a flyover. Look for a narrower spot.',
  'Dwa razy woda na jednym odcinku. Poprowadź drogę najpierw do pierwszego brzegu.':
    'Water twice on one stretch. Take the road to the first bank first.',
  'Nad wodą taka droga idzie estakadą, a tramwaj na nią nie wjedzie. Weź drogę bez torowiska.':
    'A road like this crosses water on a flyover, and trams do not do hills. Pick a road without tram tracks.',
  'Zakręt jest za blisko wody. Zostaw między nimi dłuższą prostą.':
    'The bend is too close to the water. Leave a longer straight between them.',
  'Na przystanku brama tylko by przeszkadzała': 'A gate would only get in the way at a stop',
  'Ten koniec wiaduktu nie połączy się z drogą. {powod}': 'This end of the viaduct will not join the road. {powod}',
  'Ten wjazd jest szeroki. Doprowadź do niego równie szeroką drogę na wprost.':
    'This slip is a wide one. Bring an equally wide road straight up to it.',
  'W skale szeroka droga biegnie tylko prosto. Zakręt albo skrzyżowanie zrób przed górą.':
    'Inside rock a wide road only runs straight. Make your bend or junction before the mountain.',

  // Drogi w porcie i na końcu świata
  'Auta tu nie wjadą. Na prom zabiera je przystań z rampą, na przykład „{nazwa}”.':
    'Cars cannot board here. They need a pier with a ramp, such as “{nazwa}”.',
  'Drogę dla aut doprowadź do zaznaczonego pola.': 'Bring the road for cars to the marked tile.',
  'Skończ drogę na zaznaczonym polu, tuż przed nabrzeżem.': 'End the road on the marked tile, just short of the quay.',
  'Stąd auta wjadą na prom.': 'Cars will board the ferry from here.',
  'Na prom wjeżdża się środkiem nabrzeża, z zaznaczonego pola.': 'Cars board in the middle of the quay, from the marked tile.',
  'Dalej nie ma drogi, więc stanie tu zapora „KONIEC”. Zniknie, gdy pociągniesz ją dalej.':
    'The road stops here, so it gets an end barrier. Carry the road on and the barrier goes away.',

  // Budynki przy drodze na skos
  'Róg tego pola zabiera droga na skos. Pole dalej dom stanie do niej frontem.':
    'A diagonal road takes the corner of this tile. One tile back, the house will face it.',
  'Zaznaczone rogi zabiera droga na skos. Odsuń budynek o jedno pole.':
    'A diagonal road takes the marked corners. Move the building back by one tile.',
  'Wchodzi tu przodem dom, który stoi na skos': 'The front of a diagonal house reaches onto this tile',
  'Na skos stanie tylko mały budynek, na jedno pole': 'Only a small, one-tile building can stand diagonally',
  'Frontem na skos staje się tylko przy drodze, która biegnie na skos': 'A diagonal front needs a road that runs diagonally',
  'Front wystawałby na cudzą działkę': 'The front would stick out onto somebody else’s plot',
  'Ten róg zajmuje już dom z sąsiedniej ulicy': 'A house from the next street already has this corner'
} satisfies Dict
