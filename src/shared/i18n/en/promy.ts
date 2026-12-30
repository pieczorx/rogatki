import type {Dict} from '../tlumacz.ts'

/** Promy, przystanie, kapitanowie i auta na pokładzie */
export default {
  // --- Flota ---
  'Prom na sznurku': 'Ferry on a String',
  'Sznurek zna drogę. Kapitan tylko macha.': 'The rope knows the way. The captain just waves.',
  'Przeprawa linowa': 'Cable ferry',
  'Pychówka „Bez Pośpiechu”': 'Punt “No Rush”',
  'Napęd: kij. Napęd zapasowy: drugi kij.': 'Propulsion: a stick. Backup propulsion: another stick.',
  'Pychówka wiślana': 'Vistula river punt',
  'Tratwa flisacka „Tam i z Powrotem”': 'Raftsmen’s Raft “There and Back”',
  'Z prądem wiezie woda, pod prąd opowieść flisaka.': 'Downstream the water does the work, upstream it is the raftsman’s stories.',
  'Tratwa flisacka z Dunajca': 'Dunajec river raft',
  'Prom na korbę': 'Hand-cranked Ferry',
  'Siłownia z widokiem na rzekę. Karnet w cenie biletu.': 'A gym with a river view. Membership comes with the ticket.',
  'Prom ręczny na linie': 'Hand-operated cable ferry',
  'Waporetto Spaghetto': 'Vaporetto Spaghetto',
  'Mandat za gapę kosztuje tyle co gondola. Gondolier się śmieje.':
    'The fare-dodger fine costs as much as a gondola. The gondolier finds it funny.',
  'Vaporetto z Wenecji': 'Venice vaporetto',
  'Prom wiślany „Flisak”': 'River Ferry “Raftsman”',
  'Kursuje, dopóki Wisła jest w Wiśle.': 'Runs for as long as the river stays in the river.',
  'Prom rzeczny z Wisły': 'Vistula river ferry',
  'Żegluga Mamrocka': 'Mumbling Lakes Cruises',
  'Przewodnik mówi do mikrofonu. Mikrofon mówi do ryb.': 'The guide talks to the microphone. The microphone talks to the fish.',
  'Statek Żeglugi Mazurskiej': 'Masurian lake cruiser',
  'Gwiazda Wieczorna': 'Evening Star Ferry',
  'Oparcia ławek przekłada się na drugą stronę. Pasażerów też.': 'The bench backs flip over at each end. So do the passengers.',
  'Star Ferry z Hongkongu': 'Hong Kong Star Ferry',
  'Dwa Kontynenty': 'Two Continents',
  'Herbata w Europie, dolewka w Azji.': 'Tea in Europe, refill in Asia.',
  'Vapur ze Stambułu': 'Istanbul vapur',
  'Pośpieszny Tamizka': 'Little Thames Express',
  'Dwa kadłuby, jeden ekspres do kawy. Kolejka jak na lądzie.': 'Two hulls, one coffee machine. The queue feels just like dry land.',
  'Thames Clipper': 'Thames Clipper',
  'Prom elektryczny „Øjej”': 'Electric Ferry “Øh Dear”',
  'Po każdym rejsie idzie do gniazdka. Fiord dają gratis.': 'Goes back on the plug after every crossing. The fjord is complimentary.',
  'Norweski prom Ampere': 'Norwegian ferry Ampere',
  'Poducha przez Kanał': 'Channel Cushion',
  'Do Anglii na poduszce. Kołdra jest dopłatą.': 'To England on a cushion. The duvet costs extra.',
  'Poduszkowiec SR.N4': 'SR.N4 hovercraft',
  'Statyczny Ajland': 'Static Island Ferry',
  'Za darmo jest tylko widok na pomnik.': 'Only the view of the statue is free.',
  'Staten Island Ferry': 'Staten Island Ferry',
  'MF „Jan Śniadaniecki”': 'MF “John Breakfast”',
  'Do Ystad na śniadanie. Wraca na kolację.': 'Over to Ystad for breakfast. Back in time for dinner.',
  'MF Jan Śniadecki': 'MF Jan Śniadecki',

  // --- Przystanie ---
  'Pomost na słowo honoru': 'Word of Honour Jetty',
  'Trzecia deska jest luźna. Czwarta też, ale o niej nikt nie mówi.': 'The third plank is loose. So is the fourth, but nobody mentions it.',
  'Drewniany pomost': 'Wooden jetty',
  'Najtańszy początek linii wodnej: parę desek, tabliczka i ławka.':
    'The cheapest way to start a water line: some planks, a sign and a bench.',
  'Ponton pod gondolą': 'Gondola Pontoon',
  'Kołysze się tak, że bilet kasuje się sam.': 'It sways so much that tickets punch themselves.',
  'Pływający przystanek vaporetto z Wenecji': 'Floating vaporetto stop in Venice',
  'Szerokie wejście: ludzie wsiadają dwa razy szybciej, więc statek krócej stoi.':
    'A wide entrance: people board twice as fast, so the boat spends less time waiting.',
  'Przystań „U Mewy”': 'Seagull’s Landing',
  'Mewa pilnuje kanapek. Swoich, od chwili gdy je wyjmiesz.':
    'The seagull guards the sandwiches. They become its own the moment you unwrap them.',
  'Przystań tramwaju wodnego': 'Water tram landing',
  'Dach nad głową i więcej miejsca: ludzie czekają także w deszczu i zimą.':
    'A roof and more room: people wait here even in rain and winter.',
  'Rampa z desek i nadziei': 'Ramp of Planks and Hope',
  'Zjazd dla aut. Hamulec ręczny sprawdza się tutaj, a nie na przeglądzie.':
    'A slope for cars. The handbrake is tested here, not at the garage.',
  'Przeprawa promowa przez rzekę': 'River ferry crossing',
  'Najtańsza przystań, z której na prom wjeżdżają auta. Doprowadź do niej drogę.':
    'The cheapest pier that lets cars onto a ferry. Bring a road up to it.',
  'Przystań pod latarnią': 'Lighthouse Landing',
  'Najciemniej jest pod nią, więc latarnik ma swoją latarkę.': 'It is darkest right underneath, so the keeper carries a torch.',
  'Latarnia morska w Kołobrzegu': 'Kołobrzeg lighthouse',
  'Latarnię widać z daleka: przyjeżdżają do niej turyści, a z domów wychodzi więcej ludzi.':
    'You can see it from afar: tourists come to look and more people leave their homes.',
  'Molo z goframi': 'Waffle Pier',
  'Gofr z bitą śmietaną, owocami i opłatą za wejście.': 'A waffle with cream, fruit and an entrance fee.',
  'Budka z goframi zarabia na każdym, kto wsiada albo wysiada.': 'The waffle stand earns from everyone who gets on or off.',
  'Przeprawa z szlabanem': 'Crossing with a Barrier',
  'Szlaban podnosi się dopiero wtedy, gdy wyłączysz silnik.': 'The barrier only goes up once you have switched off the engine.',
  'Przeprawa promowa w Świnoujściu': 'Świnoujście ferry crossing',
  'Trzy pasy oczekiwania: mieści się tu długa kolejka aut, a ludzie mają własne wejście.':
    'Three waiting lanes hold a long queue of cars, and people get their own entrance.',
  'Keja spod Żurawia': 'Old Crane Quay',
  'Dźwig z czternastego wieku. Przegląd ważny do piętnastego.': 'A fourteenth-century crane. Inspection valid until the fifteenth.',
  'Żuraw i Długie Pobrzeże w Gdańsku': 'The Crane and Long Quay in Gdańsk',
  'Zabytek, więc bilety stąd są droższe, a turyści robią zdjęcia od świtu.':
    'A monument, so tickets from here cost more and tourists take photos from dawn.',
  'Terminal Wiecznej Kolejki': 'Eternal Queue Terminal',
  'Kasa numer jeden nieczynna. Kasa numer dwa kieruje do jedynki.': 'Desk one is closed. Desk two sends you to desk one.',
  'Terminal promowy': 'Ferry terminal',
  'Kasa, poczekalnia i plac dla aut. Kapitanów zatrudnia się tu taniej.':
    'A ticket desk, a waiting room and a car park. Captains are cheaper to hire here.',
  'Dworzec „Pod Kotwicą”': 'Anchor Terminal',
  'Zegar chodzi według Batorego, a Batory już nie chodzi.': 'The clock runs on liner time. The liner no longer runs.',
  'Dworzec Morski w Gdyni': 'Gdynia Marine Station',
  'Najwięcej miejsca dla ludzi, a co trzeci pasażer przesiada się stąd na inną linię.':
    'The most room for people, and every third passenger changes here for another line.',
  'Baza Ostatniego Tira': 'Last Truck Base',
  'Kierowca przed tobą jedzie do Szwecji od wtorku.': 'The driver ahead of you has been going to Sweden since Tuesday.',
  'Baza promów morskich w Świnoujściu': 'Świnoujście sea ferry terminal',
  'Ogromny plac dla aut i wielka poczekalnia. W sam raz pod promy, które ledwo widać w całości.':
    'A huge car park and a vast waiting room. Just right for ferries too big to see all at once.',
  '{n} {n|auto|auta|aut} w kolejce': '{n} {n|car|cars} in the queue',
  'Ma rampę dla aut, a w kolejce do niej zmieści się {n} {n|auto|auta|aut}.':
    'It has a car ramp, and the queue for it holds {n} {n|car|cars}.',
  'Kapitan bierze tu za zatrudnienie o {n}% mniej.': 'Captains cost {n}% less to hire here.',
  'Gdy nikt nie wsiada ani nie wysiada, kapitan płynie dalej bez postoju.':
    'When nobody gets on or off, the captain sails on without stopping.',
  'Co umie ta przystań': 'What this pier can do',

  // --- Stawianie ---
  'Prom##półka': 'Ferry',
  'Prom##przystanek': 'Ferry',
  'Wskaż brzeg blisko domów i doprowadź drogę pod samą rampę.': 'Point at a shore near houses and bring a road right up to the ramp.',
  'Wskaż brzeg blisko domów. Pomost wejdzie w wodę sam.': 'Point at a shore near houses. The jetty will find the water by itself.',
  'Przystań stawia się na brzegu: jedną nogą na lądzie, drugą w wodzie':
    'A pier goes on the shore: one foot on land, the other in the water',
  'Tędy biegnie most': 'There is a bridge here',
  'Brzeg jest tu za bardzo powyginany na tak dużą przystań': 'The shore is too crooked here for a pier this big',
  'Za mało wody przed pomostem: statek nie miałby jak podpłynąć': 'Not enough water in front of the jetty for a boat to come in',
  'Statek nie ma tędy jak podpłynąć': 'A boat has no way in from here',
  'Za rampą nie ma miejsca na drogę, więc auta tu nie dojadą': 'There is no room for a road behind the ramp, so no car could reach it',
  'Za rampą coś stoi i auta nie miałyby którędy wjechać': 'Something stands behind the ramp and cars would have no way in',

  // --- Zakup ---
  'Przystań {nazwa}': '{nazwa} pier',
  'Kup prom': 'Buy a ferry',
  'Promy z dowozem': 'Ferries, delivered',
  'Podejdź do przystani': 'Come closer to the pier',
  'Tej przystani już nie ma': 'That pier is gone',
  'Statek kupuje się w stoczni albo na przystani': 'Ships are sold at shipyards and piers',

  // --- Kapitan ---
  'Zatrudnij kapitana': 'Hire a captain',
  'Płynie do: {cel}': 'Sailing to {cel}',
  '{gdzie}, płynie do: {cel}': '{gdzie}, sailing to {cel}',
  'Bez kapitana': 'No captain',
  'W kursie': 'In service',
  'Przy pomoście': 'At the jetty',
  'Na kotwicy': 'At anchor',
  'Czeka na redzie': 'Waiting offshore',
  'Czeka na wolną wodę': 'Waiting for clear water',
  'Nie ma dokąd płynąć': 'Nowhere to sail',
  'Aut na pokładzie: {n} z {z}': 'Cars on deck: {n} of {z}',
  'najpierw zejdź ze steru': 'leave the helm first',
  'najpierw wysadź turystów': 'drop off the tourists first',
  'najpierw sprzedaj towar': 'sell the cargo first',
  'Tym statkiem płynie kapitan. Najpierw go zwolnij.': 'A captain is sailing this ship. Let them go first.',
  'Tym statkiem żaden kapitan nie zarobi na siebie': 'No captain could earn their keep on this one',
  'Ten statek tam nie dopłynie': 'This ship cannot get there',
  'Leży na dnie. Najpierw naprawa.': 'It is on the bottom. Repairs first.',
  'Najpierw zejdź ze steru': 'Leave the helm first',
  'Na pokładzie są jeszcze turyści. Najpierw ich wysadź.': 'There are still tourists on board. Drop them off first.',
  'Armatora dawno nie było, więc kapitan czeka na niego przy brzegu.':
    'The owner has been away for a while, so the captain is waiting by the shore.',

  // --- Nowości i objaśnienie ---
  'Promy i tramwaje wodne': 'Ferries and water trams',
  'Postaw dwie przystanie nad tą samą wodą i kup statek. Trasę znajdzie sam, a ludzie przyjdą z domów przy brzegu.':
    'Build two piers on the same water and buy a ship. It finds its own way, and people come from the houses nearby.',
  'Autem na prom': 'Drive onto the ferry',
  'Wjedź po rampie na pokład, przejdź się wzdłuż burty i zjedź na drugim brzegu. Mieszkańcy ustawiają się w kolejce za tobą.':
    'Drive up the ramp, take a walk along the rail and drive off on the other side. The locals queue up behind you.',
  'Kapitan do wynajęcia': 'Captain for hire',
  'W zakładce Kurs wskaż przystanie i zatrudnij kapitana. Pływa tak promem, statkiem wycieczkowym, a nawet barką z towarem.':
    'Pick the piers under Route and hire a captain. They sail ferries, cruise boats and even a barge full of goods.',
  'Promy z całego świata': 'Ferries from all over the world',
  'Prom na linie, weneckie waporetto, prąd z fiordu i poduszkowiec przez kanał. Kupisz je w stoczni albo na przystani, z dowozem.':
    'A cable ferry, a Venetian vaporetto, a fjord electric and a Channel hovercraft. Sold at shipyards, or delivered to a pier.',
  'Jedenaście przystani': 'Eleven kinds of pier',
  'Od paru desek po terminal z kasą. Jedne biorą auta, inne ściągają turystów, a na molo sprzedają gofry.':
    'From a few planks to a terminal with a ticket desk. Some take cars, some draw tourists, and one sells waffles.',
  'Linie promów na mapie': 'Ferry lines on the map',
  'Duża mapa rysuje trasy twoich promów dokładnie tą wodą, którą płyną.': 'The big map draws your ferry routes exactly where they sail.',
  'Fabryka bez torów, za to z widokiem': 'A factory with no track but a view',
  'Gdy obok nie ma stacji, fabryka wystawia towar na przystań. Zabierze go kuter albo barka z kapitanem.':
    'With no station nearby, a factory leaves its goods on the pier. A cutter or a barge with a captain picks them up.',
  'Prom potrzebuje dwóch brzegów': 'A ferry needs two shores',
  'Postaw po jednej przystani na każdym i kup statek. Autem wjedziesz tylko tam, gdzie jest rampa i droga pod samą wodę.':
    'Build a pier on each and buy a ship. Cars can board only where there is a ramp and a road right up to the water.',

  // --- Dlaczego stoi ---
  'Czeka, aż auto zjedzie z rampy.': 'Waiting for a car to clear the ramp.',
  'Czeka, aż most się podniesie.': 'Waiting for the bridge to lift.',
  'Czeka na redzie, aż zwolni się przystań.': 'Waiting offshore for the pier to clear.',
  'Czeka, aż przepłynie {drugi}.': 'Letting {drugi} pass.',
  'Na trasie kotwiczy {drugi}. Zaraz zabierze go holownik.': '{drugi} is anchored on the route. A tug will tow it away shortly.',
  'Przy przystani {stacja} jest za płytko albo za ciasno dla tego statku.':
    'The water at {stacja} is too shallow or too tight for this ship.',
  'Nad tą wodą jest tylko przystań {stacja}. Postaw drugą i będzie dokąd pływać.':
    'There is only one pier on this water: {stacja}. Build another and there will be somewhere to sail.',
  'Nad tą wodą nie ma żadnej przystani. Postaw dwie i będzie dokąd pływać.':
    'There are no piers on this water. Build two and there will be somewhere to sail.',
  'Ten statek się przy tej przystani nie zmieści.': 'This ship will not fit at that pier.',
  'Tu statek nie ma jak się obrócić.': 'The ship has no room to turn here.',
  'Za daleko. Tak długiego rejsu nie ułoży żaden kapitan.': 'Too far. No captain would plan a voyage that long.',
  'Stąd nie ma tam przejścia wodą.': 'There is no way there by water.',
  'Za wąsko dla tego statku.': 'Too narrow for this ship.',
  'Za niski most. Ten statek się pod nim nie zmieści.': 'The bridge is too low for this ship.',
  'Za płytko dla tego statku.': 'Too shallow for this ship.',
  'Ktoś zabudował tu wodę.': 'Someone has built over the water here.',
  'Przy przystani nie ma miejsca na taki statek: ma {n} {n|pole|pola|pól} długości.':
    'The pier has no room for a ship like this: it is {n} {n|tile|tiles} long.',

  // --- Auta na pokładzie ---
  '{n}, z kapitanem {ile}': '{n}, with a captain {ile}',
  'Wysiądź na pokład': 'Get out on deck',
  'Auto stoi na pokładzie': 'The car is parked on deck',
  'Przeprawa z autem: {ile:zl}': 'Car crossing: {ile:zl}',
  'Bilet na prom: {ile:zl}': 'Ferry ticket: {ile:zl}',
  'Prom pełny. Auto {auto} czeka na brzegu na następny.': 'The ferry is full. {auto} is waiting ashore for the next one.',
  'Auto bez kierowcy nie płynie. {auto} czeka przy przystani.': 'No driver, no crossing. {auto} is waiting at the pier.',
  'Prom dalej nie płynie. Auto {auto} stoi na brzegu.': 'The ferry goes no further. {auto} is parked ashore.'
} satisfies Dict
