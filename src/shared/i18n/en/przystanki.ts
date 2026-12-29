import type {Dict} from '../tlumacz.ts'

/** Katalog przystanków, ich cechy, stawianie i przebudowa */
export default {
  // Dawne rodzaje
  'Przystanek z wiatą': 'A stop with a shelter',
  Stacja: 'Station',
  'Dworzec miejski': 'Town station',
  'Dworzec główny': 'Main station',
  'Słupek tramwajowy': 'Tram stop pole',
  'Wiata tramwajowa': 'Tram shelter',
  'Węzeł tramwajowy': 'Tram junction',
  'Centrum tramwajowe': 'Tram centre',
  'Dworzec tramwajowy': 'Tram station',
  'Słupek autobusowy': 'Bus stop pole',
  'Najtańszy początek każdej linii.': 'The cheapest start for any line.',
  'Stoi od dawna i działa jak dawniej. Da się go przebudować na coś z charakterem.':
    'It has stood here for ages and works as it always did. You can rebuild it into something with character.',
  'Pamięta czasy, gdy przystanek był po prostu większy albo mniejszy.': 'It remembers when stops simply came in bigger and smaller.',
  'Tabliczka, ławka i dużo wiary.': 'A sign, a bench and a lot of faith.',
  'Słupek, rozkład i ktoś, kto już dawno odjechał.': 'A pole, a timetable and somebody who left long ago.',
  'Rozkład wisi od czasów, gdy autobus jeszcze jeździł.': 'The timetable dates from when there was still a bus.',

  // Kolej
  'Na machnięcie': 'Wave it down',
  'Przystanek na żądanie': 'Request stop',
  'Pociąg z maszynistą mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada.':
    'A train with a hired driver runs straight through when nobody is getting on or off.',
  'Machaj wyraźnie. Mechanik myślał, że pozdrawiasz.': 'Wave properly. The last driver just waved back.',
  'Wiata z falistej blachy': 'Corrugated shelter',
  'Tani dach nad głową: ludzie wychodzą na pociąg także zimą i w upał.':
    'A cheap roof: people come out for the train even in winter and in the heat.',
  'W deszczu gra na niej cała orkiestra.': 'In the rain it plays like a whole orchestra.',
  'Rampa za skupem': 'The loading dock',
  'Rampa towarowa': 'A goods platform',
  'Obok ludzi czeka tu dużo więcej towaru, więc fabryka nie staje, gdy pociąg się spóźni.':
    'Much more cargo waits here next to the people, so the factory keeps going when the train is late.',
  'Podobno ma jeszcze zapas cegły z budowy Nowej Huty.': 'Still holding bricks somebody ordered in 1951.',
  'Mozaika z PRL-u': 'The mosaic',
  'Przystanek modernistyczny z lat 70.': 'A modernist stop from the 1970s',
  'Ładny, więc ludzie wolą go od auta: z domów wychodzi ich więcej.':
    'It is pretty, so people pick it over the car and more of them leave the house.',
  'Ptak na ścianie to gołąb pokoju. Reszta gołębi siedzi na dachu.':
    'The bird on the wall is a dove of peace. The rest of the pigeons are on the roof.',
  'Peron bez końca': 'The endless platform',
  'Najdłuższy za te pieniądze: skład z pięcioma wagonami staje cały przy peronie i wsiada się szybko.':
    'The longest for the money: a train with five carriages fits along it, and boarding is quick.',
  'Twój wagon stanie na drugim końcu. Zawsze.': 'Your carriage will stop at the other end. Always.',
  'Stacyjka po zawiadowcy': 'The old stationmaster’s',
  'Wiejski dworzec z cegły': 'A brick village station',
  'Maszyniści mają tu pokój z czajnikiem, więc zatrudnia się ich o połowę taniej.':
    'Drivers get a room with a kettle here, so hiring one costs half as much.',
  'Pelargonie podlewa ktoś, kogo nikt nie widział.': 'Somebody waters the geraniums. Nobody has ever seen who.',
  'Peron wyspowy': 'Island platform',
  'Leży między dwoma torami i obsługuje oba. Drugi tor dołóż po drugiej stronie peronu.':
    'It lies between two tracks and serves both. Lay the second track along the far side of the platform.',
  'Morze torów i jedna palma. Plaża w budowie.': 'A sea of tracks and one palm tree. The beach is under construction.',
  'Kładka nad torami': 'The footbridge',
  'Peron po każdej stronie dwóch torów. Ludzie schodzą się z obu stron i łatwo się tu przesiadają.':
    'A platform on each side of two tracks. People come from both directions, and changing is easy.',
  'Winda jest. Tylko od 2019 roku w serwisie.': 'There is a lift. It has been under repair since 2019.',
  'Dworzec z zegarem': 'The clock station',
  'Dworzec miejski z XIX wieku': 'A 19th-century town station',
  'Bar na peronie dorzuca parę groszy od każdego podróżnego.': 'The bar on the platform adds a few pennies from every traveller.',
  'Zegar chodzi dobrze. To pociągi chodzą inaczej.': 'The clock is right. It is the trains that disagree.',
  'Dworzec zdrojowy': 'The spa station',
  'Drewniane dworce w Karpatach i Sudetach': 'Timber stations in the Carpathians and the Sudetes',
  'Goście płacą tu więcej za bilet, a paru co minutę przyjeżdża dla samej werandy.':
    'Guests pay more for a ticket here, and every minute a few turn up just for the veranda.',
  'Powietrze tak zdrowe, że bilet jest na receptę.': 'The air is so healthy that tickets are on prescription.',
  'Dworzec pod ziemią': 'The underground station',
  'Warszawa Śródmieście': 'Warszawa Śródmieście',
  'Na górze widać tylko zejścia, a pod spodem mieści się tłum. Pogoda nic mu nie robi.':
    'Up top there are only stairs, and below there is room for a crowd. The weather cannot touch it.',
  'Zasięgu nie ma, przeciąg za to najlepszy w kraju.': 'No signal, but the finest draught in the country.',
  'Ludzie zjeżdżają się tu z całego miasta, a pod wieżą zawsze ktoś się z kimś umawia.':
    'People come here from all over town, and somebody is always meeting somebody under the tower.',
  'Duma województwa. Toaleta: 5 zł, tylko drobne.': 'The pride of the province. Toilet: 5 zł, coins only.',
  Centralny: 'Central',
  'Warszawa Centralna': 'Warszawa Centralna',
  'Mieści najdłuższy skład i najwięcej ludzi, a sklepy w podziemiach zarabiają na każdym.':
    'It fits the longest train and the biggest crowd, and the shops downstairs earn on everybody.',
  'Peron trzeci to nie to samo co tor trzeci. Powodzenia.': 'Platform three is not the same as track three. Good luck.',
  'Dworzec na skrzydłach': 'The winged station',
  'Liège-Guillemins w Belgii': 'Liège-Guillemins in Belgium',
  'Turyści jadą tu dla samego dachu, a za bilet spod takiego dachu płaci się więcej.':
    'Tourists come for the roof alone, and a ticket from under a roof like that costs more.',
  'Architekt chciał ptaka. Księgowa do dziś chce wyjaśnień.': 'The architect wanted a bird. Accounts still want an explanation.',

  // Tramwaj
  'Tramwaj na żądanie': 'Tram request stop',
  'Motorniczy mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada.':
    'The tram driver runs straight through when nobody is getting on or off.',
  'Guzik „stop” działa. Dzwonek usłyszał nawet pies w bagażu.': 'The “stop” button works. Even the dog in the luggage heard it.',
  'Wiata z reklamą kapci': 'The slipper advert',
  'Staje na zwykłym chodniku, a reklama dorzuca grosz od każdego pasażera.':
    'It fits on an ordinary pavement, and the advert adds a little from every passenger.',
  'Kapcie kupili tylko raz. Reklama wisi czwarty rok.': 'They sold one pair of slippers. The advert is in its fourth year.',
  'Przystanek wiedeński': 'The raised road',
  'Jezdnia jest na równi z podłogą tramwaju, więc wsiada się prawie dwa razy szybciej.':
    'The road is level with the tram floor, so people board almost twice as fast.',
  'Auta wjeżdżają na podniesioną jezdnię i przez chwilę są kulturalne.':
    'Cars climb onto the raised road and behave themselves for a moment.',
  Grzybek: 'The mushroom',
  'Betonowa wiata z lat 60.': 'A concrete shelter from the 1960s',
  'Pod betonowym kapeluszem ludzie chętnie czekają, więc wychodzi ich więcej.':
    'People like waiting under a concrete cap, so more of them turn up.',
  'Jadalny tylko dla kogoś, kto lubi beton.': 'Edible, if you like concrete.',
  'Długa wysepka': 'The long island',
  'Na trzech polach staje cały długi tramwaj, a po bokach dalej jeżdżą auta.':
    'A whole long tram fits along its three tiles, and cars still pass on both sides.',
  'Zielone dla pieszych trwa tyle, co mrugnięcie. Trenuj.': 'The green man lasts one blink. Train for it.',
  'Kiosk na końcu świata': 'The kiosk at the end of the world',
  'Pętla z kioskiem': 'A terminus with a kiosk',
  'Kiosk zarabia na każdym pasażerze, a w kantorku tanio zatrudnia się motorniczego.':
    'The kiosk earns on every passenger, and drivers are cheap to hire in the back office.',
  'Ma wszystko oprócz tego, po co się przyszło.': 'It has everything except what you came for.',
  'Pawilon ze słonecznikiem': 'The sunflower pavilion',
  'Karlsplatz w Wiedniu': 'Karlsplatz in Vienna',
  'Za bilet spod złotych kwiatów płaci się więcej, a turyści robią zdjęcia i wsiadają.':
    'A ticket from under golden flowers costs more, and tourists take a photo and get on.',
  'Tu nawet spóźnienie ma złote brzegi.': 'Even the delays here are gilt-edged.',
  'Fala przesiadkowa': 'The wave',
  'Węzeł przesiadkowy': 'An interchange',
  'Postaw go blisko przystanku kolejowego albo autobusowego: co trzeci pasażer przesiądzie się dalej.':
    'Put it close to a train or bus stop: every third passenger will change and travel on.',
  'Przesiadka trwa trzy minuty. Znalezienie peronu cztery.': 'Changing takes three minutes. Finding the platform takes four.',
  'Przystanek pod placem': 'The stop under the square',
  'Dworzec Główny Tunel w Krakowie': 'Dworzec Główny Tunel in Kraków',
  'Na chodniku widać tylko schody, a pod nimi czeka kilkaset osób. Nic nie trzeba burzyć.':
    'Only the stairs show on the pavement, with hundreds of people waiting below. Nothing has to be knocked down.',
  'Wyjście F prowadzi do wyjścia C. I tak do skutku.': 'Exit F leads to exit C. Repeat until free.',
  'Stajnia jednorożców': 'The unicorn stable',
  'Piotrkowska Centrum w Łodzi': 'Piotrkowska Centrum in Łódź',
  'Kolorowy dach nad torami ściąga turystów z daleka. Mieści się w samej ulicy.':
    'A colourful roof over the tracks draws tourists from afar. It fits in the street itself.',
  'Jednorożca nikt nie karmi, bo żyje z biletów ulgowych.': 'Do not feed the unicorn. It lives on concession tickets.',
  'Szklana hala tramwajowa': 'The glass tram hall',
  'Największy z tramwajowych: tłum się mieści, piekarnia zarabia, a ludzie idą z daleka.':
    'The biggest of the tram stops: the crowd fits, the bakery earns and people walk from far away.',
  'W środku zawsze pachnie bułkami i lekkim spóźnieniem.': 'Inside it always smells of fresh rolls and a slight delay.',

  // Autobus
  'Autobus na żądanie': 'Bus request stop',
  'Kierowca mija go bez zatrzymania, gdy nikt nie wsiada ani nie wysiada.':
    'The driver goes straight past when nobody is getting on or off.',
  'Kierowca widział. Kierowca nie żałuje.': 'The driver saw you. The driver has no regrets.',
  'Betonowa wiata PKS': 'Concrete country shelter',
  'Wiata z prefabrykatów': 'A prefab shelter',
  'Wieś schodzi się do niej z daleka, a beton trzyma od deszczu i od lat 70.':
    'The village walks a long way to it, and the concrete has kept the rain out since the 1970s.',
  'Napis „Kocham Zośkę” jest starszy od Zośki.': 'The “I love Zośka” on the wall is older than Zośka.',
  'Szklana wiata': 'Glass shelter',
  'Mieści się na zwykłym chodniku i chroni przed pogodą.': 'It fits on an ordinary pavement and keeps the weather off.',
  'Szyba jest już trzecia w tym miesiącu. Trzymamy kciuki.': 'The third pane this month. Fingers crossed.',
  'Ławeczka pani Heleny': 'Mrs Helena’s bench',
  'Miejsca mało, ale na ploteczki wychodzi z domów o jedną trzecią ludzi więcej.':
    'Not much room, but a third more people leave the house for the gossip.',
  'Pani Helena wie, kto, z kim i dokąd. I kto nie skasował.': 'Mrs Helena knows who, with whom and where to. And who has no ticket.',
  Zatoka: 'Lay-by',
  'Po stronie wiaty autobus zjeżdża z jezdni i nie robi korka, a wsiada się bez pośpiechu.':
    'On the shelter side the bus pulls off the road and holds nobody up, and there is no rush to board.',
  'Ryb nie ma. Jest za to auto na awaryjnych, tylko na chwilkę.': 'There is always a car in it with its hazards on. Just for a second.',
  'Pętla z budką': 'Terminus with a snack bar',
  'Pętla autobusowa': 'A bus terminus',
  'Budka z zapiekankami zarabia na każdym, a w dyżurce tanio zatrudnia się kierowcę.':
    'The snack bar earns on everybody, and drivers are cheap to hire in the crew room.',
  'Kierowca ma tu cztery minuty na kawę i całe życie w dwóch zdaniach.':
    'The driver has four minutes for a coffee and a life story in two sentences.',
  'Owocowe przystanki w Konagai w Japonii': 'The fruit bus stops of Konagai, Japan',
  'Malutka, ale co minutę ktoś przyjeżdża zrobić sobie z nią zdjęcie.': 'Tiny, but every minute somebody comes to take a photo with it.',
  'Pestki to okna. Szypułki nie jeść, jest z betonu.': 'The seeds are windows. Do not eat the stalk, it is concrete.',
  'Przystanek kosmiczny': 'The space stop',
  'Radzieckie przystanki z Kaukazu': 'Soviet bus stops in the Caucasus',
  'Betonowa muszla nad drogą: turyści, dach i więcej chętnych z okolicy.':
    'A concrete shell by the road: tourists, a roof and more passengers from nearby.',
  'Projektant dostał zlecenie na wiatę i zobaczył w nim swoją szansę.':
    'The designer was asked for a shelter and saw a once-in-a-lifetime chance.',
  'Parkuj i narzekaj': 'Park and moan',
  'Parking P+R': 'A park-and-ride',
  'Kierowcy zostawiają tu auta, więc ludzie zjeżdżają się z najdalszej okolicy.':
    'Drivers leave their cars here, so people come from the furthest corners.',
  'Miejsca są zawsze. Dziś akurat nie.': 'There is always a space. Just not today.',
  'Szklana tuba': 'The glass tube',
  'Przystanek w Kurytybie w Brazylii': 'A stop in Curitiba, Brazil',
  'Podłoga jest na wysokości autobusu, a bilety kasuje bramka: wsiada się trzy razy szybciej.':
    'The floor is level with the bus and a gate checks the tickets, so boarding is three times as fast.',
  'Bilet kasuje się przed wejściem, więc kanar nudzi się w środku.': 'Tickets are checked at the gate, so the inspector is bored inside.',
  'Zielony węzeł': 'The green interchange',
  'Postaw go blisko tramwaju albo kolei: co trzeci pasażer przesiądzie się dalej.':
    'Put it close to a tram or a train: every third passenger will change and travel on.',
  'Na dachu rośnie łąka. Koszona jest częściej niż ta w parku.': 'There is a meadow on the roof. It gets mown more often than the park.',
  'Spodek przy PKS-ie': 'The coach station saucer',
  'Dworzec autobusowy w Kielcach': 'The bus station in Kielce',
  'Największy z autobusowych. Ludzie zjeżdżają się z całej okolicy, a kierowców zatrudnia się tu za pół ceny.':
    'The biggest of the bus stops. People come from all around, and drivers are half price to hire.',
  'Kosmici wylądowali, przeczytali rozkład i zostali na noc.': 'The aliens landed, read the timetable and stayed the night.',

  // Cechy
  '{n} {n|miejsce|miejsca|miejsc}': '{n} {n|place|places}',
  'Po każdej stronie zmieści się {n} {n|osoba|osoby|osób}.': 'Each side has room for {n} {n|person|people}.',
  'zasięg {n} {n|pole|pola|pól}': 'reach {n} {n|tile|tiles}',
  'Ludzie przychodzą z domów i zakładów do {n} pól stąd.': 'People walk here from homes and workplaces up to {n} tiles away.',
  'peron {n} {n|pole|pola|pól}': 'platform {n} {n|tile|tiles}',
  'Peron ma {n} {n|pole|pola|pól} długości.': 'The platform is {n} {n|tile|tiles} long.',
  'dwa tory': 'two tracks',
  'Obsługuje dwa tory naraz, po jednym z każdej strony peronu.': 'It serves two tracks at once, one on each side of the platform.',
  'Ma peron po obu stronach pary torów.': 'It has a platform on either side of a pair of tracks.',
  zatoka: 'lay-by',
  'Po stronie wiaty autobus zjeżdża z jezdni, więc auta za nim nie stoją.':
    'On the shelter side the bus pulls off the road, so no cars queue behind it.',
  'wsiadanie +{n}%': 'boarding +{n}%',
  'Wsiada się o {n}% szybciej niż na słupku.': 'Boarding is {n}% faster than at a plain stop.',
  dach: 'roof',
  'Zima, deszcz i upał nikogo stąd nie wyganiają.': 'Winter, rain and heat put nobody off.',
  'chętni +{n}%': 'passengers +{n}%',
  'Z okolicy wychodzi na niego o {n}% więcej ludzi.': '{n}% more people nearby come out to use it.',
  'bilety +{n}%': 'tickets +{n}%',
  'Kto tu wsiada, płaci za bilet o {n}% więcej.': 'Anyone who boards here pays {n}% more for the ticket.',
  '+{n} gr od osoby': '+{n} gr per person',
  'Każdy, kto wsiada albo wysiada, zostawia tu {n} gr.': 'Everyone who gets on or off leaves {n} gr here.',
  'turyści +{n}/min': 'tourists +{n}/min',
  'Co minutę {n} {n|turysta przyjeżdża|turystów przyjeżdża|turystów przyjeżdża} go obejrzeć.':
    'Every minute {n} {n|tourist comes|tourists come} to see it.',
  'przesiadki {n}%': 'changes {n}%',
  '{n}% wysiadających idzie stąd na przystanek innego rodzaju, jeśli jest do {m} pól dalej.':
    '{n}% of those getting off walk on to another kind of transport, if it stops within {m} tiles.',
  'załoga −{n}%': 'crew −{n}%',
  'Maszynista bierze tu za zatrudnienie o {n}% mniej.': 'Hiring a train driver here costs {n}% less.',
  'Motorniczy bierze tu za zatrudnienie o {n}% mniej.': 'Hiring a tram driver here costs {n}% less.',
  'Kierowca bierze tu za zatrudnienie o {n}% mniej.': 'Hiring a bus driver here costs {n}% less.',
  'rampa +{n}': 'cargo +{n}',
  'Na rampie zmieści się {n} sztuk towaru więcej.': 'The loading dock holds {n} more pieces of cargo.',
  'na żądanie': 'on request',
  'Gdy nikt nie wsiada ani nie wysiada, maszynista jedzie dalej bez postoju.':
    'When nobody is getting on or off, the driver carries on without stopping.',
  'Gdy nikt nie wsiada ani nie wysiada, motorniczy jedzie dalej bez postoju.':
    'When nobody is getting on or off, the tram carries on without stopping.',
  'Gdy nikt nie wsiada ani nie wysiada, kierowca jedzie dalej bez postoju.':
    'When nobody is getting on or off, the bus carries on without stopping.',
  'miejsca {ile}': 'places {ile}',
  'zasięg {ile}': 'reach {ile}',
  'peron {ile}': 'platform {ile}',

  // Stawianie
  'Wskaż miejsce przy ulicy blisko domów. Autobus stanie po obu stronach.':
    'Point at a street close to some homes. Buses will stop on both sides.',
  'Wskaż dwa tory, które biegną obok siebie.': 'Point at two tracks that run side by side.',
  'Wskaż prosty tor albo puste pole. Peron zajmie {n} {n|pole|pola|pól}.':
    'Point at straight track or an empty tile. The platform takes {n} {n|tile|tiles}.',
  'Inny rodzaj': 'More kinds',
  Przystanki: 'Stops',
  'Pociąg##przystanek': 'Train',
  'Tramwaj##przystanek': 'Tram',
  'Autobus##przystanek': 'Bus',
  'Każdy umie co innego. Wybierz, a potem wskaż miejsce.': 'Each is good at something else. Pick one, then point at the spot.',
  'Co ma tu stawać': 'What should stop here',
  'Na wyższych poziomach czeka jeszcze {n} {n|rodzaj|rodzaje|rodzajów}.': '{n} more {n|kind waits|kinds wait} at higher levels.',
  '{n} {n|z nich ma|z nich mają|z nich ma} obok też inny środek transportu.':
    '{n} of them {n|has|have} another kind of transport nearby too.',

  // Dlaczego się nie da
  'Stoi tu już przystanek {nazwa}': 'The stop {nazwa} is already here',
  'Stoi tu: {co}': 'In the way: {co}',
  'Tu jest woda': 'There is water here',
  'Tu jest za stromo': 'It is too steep here',
  'Tędy biegnie tor': 'There is a track here',
  'Tędy jeździ tramwaj': 'There are tram tracks here',
  'Tędy biegnie droga': 'There is a road here',
  'Tu leży chodnik': 'There is a pavement here',
  'Nad głową jest już dach': 'There is already a roof overhead',
  'Na ukos zmieści się tylko mały przystanek': 'Only a small stop fits on a diagonal',
  'Tu jest już przystanek': 'There is already a stop here',
  'Peron na {n} {n|pole|pola|pól} potrzebuje prostego toru na całej długości':
    'A platform of {n} {n|tile|tiles} needs straight track all the way along',
  'Ten potrzebuje torów poza jezdnią. W ulicy zmieszczą się te, które stoją na samym chodniku.':
    'This one needs tracks off the road. In a street, pick one that fits on the pavement.',
  'Kładka stoi nad dwoma torami obok siebie, a tu leży jeden': 'The footbridge spans two tracks side by side, and there is only one here',
  'Przystanek autobusowy stawia się przy drodze': 'A bus stop goes by a road',
  'Tu droga już się skończyła, a ten przystanek jest dłuższy': 'The road ends here, and this stop is longer than that',
  'W tunelu nikt nie czeka': 'Nobody waits in a tunnel',
  'Do tych bez maszynisty przyjdzie nowy. Na przystankach z zapleczem jest taniej.':
    'Those without a driver get a new one. It costs less at stops with a staff room.',
  'Na moście nikt nie wysiada': 'Nobody gets off on a bridge',
  'Na przejeździe kolejowym nikt nie czeka': 'Nobody waits on a level crossing',
  'Na tak szybkiej drodze nikt nie czeka na autobus': 'Nobody waits for a bus on a road this fast',
  'Trzy pasy zajęły tu cały chodnik. Autobus potrzebuje zwykłej ulicy.':
    'Three lanes have eaten the pavement here. A bus stop needs an ordinary street.',
  'Na zakręcie autobus nie stanie prosto. Pole dalej już tak.': 'A bus cannot stop straight on a bend. One tile further on it can.',
  'Przy tej drodze stoi przystanek {nazwa}. Najpierw trzeba go zburzyć.': 'The stop {nazwa} is on this road. Knock it down first.',

  // Panel przystanku
  'Na północ': 'Northbound',
  'Na północny wschód': 'North-eastbound',
  'Na wschód': 'Eastbound',
  'Na południowy wschód': 'South-eastbound',
  'Na południe': 'Southbound',
  'Na południowy zachód': 'South-westbound',
  'Na zachód': 'Westbound',
  'Na północny zachód': 'North-westbound',
  'Nikt tu teraz nie czeka.': 'Nobody is waiting here right now.',
  'Co umie ten przystanek': 'What this stop can do',
  'ludzie i kursy zostają': 'people and routes stay',
  'W cenie jest ziemia za {ile:zl}, bo zajmie więcej miejsca.': 'The price includes {ile:zl} of land, as it takes up more room.',
  'Pokaż, co przeszkadza': 'Show what is in the way',
  'Tego nie da się już na nic przebudować.': 'There is nothing left to rebuild this one into.',
  'Kup autobus': 'Buy a bus',
  'Zburz, właściciel dostanie {cena}': 'Knock it down, the owner gets {cena}',

  // Nowości
  'Katalog przystanków': 'A catalogue of stops',
  'Wybierz „Przystanek”, a potem „Inny rodzaj”. Jeden przyciąga turystów, drugi mieści pięć wagonów, trzeci ma tańszą załogę.':
    'Pick “Stop”, then “More kinds”. One draws tourists, another fits five carriages and a third has cheaper drivers.',
  'Który przystanek wybrać': 'Which stop to choose',
  'Nie ma najlepszego: jeden mieści długi skład, inny ściąga turystów albo zarabia w kiosku. Potem przebudujesz go w jego panelu.':
    'There is no best one: some fit a long train, some draw tourists or earn at a kiosk. You can rebuild it later in its panel.',
  'Przystanki autobusowe': 'Bus stops',
  'Stają przy każdej zwykłej ulicy i obsługują obie strony naraz. Jest zatoka, pętla z zapiekankami i wielka truskawka.':
    'They go by any ordinary street and serve both sides at once. There is a lay-by, a terminus with a snack bar and a giant strawberry.',
  'Przebudowa do wyboru': 'Rebuild it your way',
  'Panel przystanku pokazuje, na co go przebudować, co zyskasz i co stracisz. Dopłacasz różnicę, a ludzie i kursy zostają.':
    'The panel of a stop shows what it can turn into, what you gain and what you lose. You pay the difference, and people and routes stay.',
  'Dworzec nie wchodzi już w sąsiada': 'Stations stay off the neighbours',
  'Większy przystanek zajmuje więcej pól i widać je przed budową. Gdy coś stoi na drodze, „Pokaż, co przeszkadza” prowadzi tam kamerę.':
    'A bigger stop takes more tiles, and you see them before you build. If something is in the way, “Show what is in the way” takes the camera there.',
  'Perony na cały skład': 'Platforms for the whole train',
  'Peron bez końca i duże dworce mieszczą pociąg z pięcioma wagonami. Im więcej drzwi przy peronie, tym krótszy postój.':
    'The endless platform and the big stations fit a train with five carriages. The more doors at the platform, the shorter the stop.',
  'Każda strona ma swoją kolejkę': 'Each side has its own queue',
  'Ludzie czekają po tej stronie, z której odjeżdża ich kurs. Dwa liczniki nad przystankiem mówią, w którą stronę brakuje miejsc.':
    'People wait on the side their service leaves from. Two counters above the stop show which direction is short of seats.'
} satisfies Dict
