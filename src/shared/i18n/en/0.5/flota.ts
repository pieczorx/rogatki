import type {Dict} from '../../tlumacz.ts'

/** Ciężarówki, wagony i magazyny do oglądania */
export default {
  // --- Towary ---
  Deski: 'Planks',
  Cegły: 'Bricks',
  Maszyny: 'Machines',
  // --- Ciężarówki ---
  Ciężarówki: 'Lorries',
  'Plac z ciężarówkami': 'Lorry Yard',
  'Kup ciężarówkę': 'Buy a lorry',
  'Kup wagony albo lokomotywę': 'Buy wagons or a locomotive',
  Australia: 'Australia',
  'FSC Żuk A-11': 'FSC Żuk A-11',
  'Star 28': 'Star 28',
  Starachowice: 'Starachowice',
  'Robur LO 3000': 'Robur LO 3000',
  'ZIŁ-130': 'ZIL-130',
  'Jelcz 315': 'Jelcz 315',
  'KamAZ-5511': 'KamAZ-5511',
  'Tatra 815': 'Tatra 815',
  'Scania R 500': 'Scania R 500',
  'DAF XF': 'DAF XF',
  'MAN TGX': 'MAN TGX',
  'Volvo FH16': 'Volvo FH16',
  'Kenworth C509': 'Kenworth C509',
  'Żuk Złota Rączka': 'Handyman Żuk',
  'Wiezie lodówkę, szwagra i wiarę, że pod górę też pojedzie.':
    'Carrying a fridge, a brother-in-law and the belief that it can manage hills too.',
  'Gwiazda Drugiego Planu': 'Best Supporting Lorry',
  'Grała we wszystkich filmach o budowie. Zawsze stoi w tle i dymi.':
    'It has been in every film about a building site. Always in the background, always smoking.',
  'Robur po Dziadku': "Grandad's Robur",
  'Plandeka pamięta kolonie w Mielnie. Plandeka nie wybacza.': 'The canvas remembers summer camp in Mielno. The canvas does not forgive.',
  'Ził Zamiast Siłowni': 'Gym Membership ZIŁ',
  'Wspomagania nie ma. Kierowca ma za to jeden biceps większy.':
    'There is no power steering. The driver has one bicep larger than the other.',
  'Taczka z Silnikiem': 'Wheelbarrow with an Engine',
  'Robotnicy biegali obok niej dwa lata, zanim ktoś dołożył siedzenie.':
    'The builders ran alongside it for two years before someone added a seat.',
  'Kierownica w Zębach': 'Steering Wheel in the Teeth',
  'Za kierownicą zmieści się koło od roweru. Czasem jeździ zamiast niej.':
    'A bicycle wheel fits behind the steering wheel. Some days it is the steering wheel.',
  'Kamaz Nie Pyta o Drogę': "Kamaz Doesn't Ask for Directions",
  'Droga pyta jego. Potem trzeba ją kłaść od nowa.': 'The road asks the Kamaz. Afterwards the road has to be laid again.',
  'Mleczna Droga': 'The Milky Way',
  'Star 200 z cysterną': 'Star 200 tanker',
  'Rusza o czwartej rano. Kierowca od lat nie widział słońca ani kakao.':
    'It sets off at four in the morning. The driver has not seen the sun or a cocoa in years.',
  'Betoniarka Didżeja': "The DJ's Concrete Mixer",
  'Kręci całą noc. Rano parkiet jest twardy jak nigdy.': 'It spins all night. By morning the dance floor has never been harder.',
  'Tatra na Przełaj': 'Cross-Country Tatra',
  'Sześć kół, z których na ziemi stoją zwykle cztery. Czeskie.': 'Six wheels, of which four are usually on the ground. Czech ones.',
  'Szwed z Lasu': 'The Swede from the Woods',
  'Pachnie żywicą i świętym spokojem. Dźwig na plecach to jego jedyny przyjaciel.':
    'It smells of resin and peace and quiet. The crane on its back is its only friend.',
  'Holender z Tulipanem': 'The Dutchman with a Tulip',
  'W środku zimno, w kabinie firanki. Tulipan jest zawsze świeży.':
    'Freezing in the back, net curtains in the cab. The tulip is always fresh.',
  'TIR Stoi od Wtorku': 'Parked Since Tuesday',
  'Na granicy, na parkingu i na obiedzie. Mimo to jest wszędzie.':
    'At the border, in a lay-by, out for lunch. And somehow it is everywhere.',
  'Kontener bez Adresu': 'Container of No Fixed Address',
  'Nadawca nieczytelny, odbiorca na urlopie, w środku coś stuka.':
    'The sender is illegible, the recipient is on holiday and something inside is knocking.',
  'Pociąg, Który Zjechał z Torów': 'The Train That Left the Rails',
  'Australijczycy nie położyli szyn, bo kangury by je wyniosły.':
    'The Australians never laid rails here. The kangaroos would have had them away by morning.',
  // --- Wagony ---
  'Dwie Wanny': 'Two Bathtubs',
  'Wagon z kolebami Ommi': 'Ommi tipping skip wagon',
  'W jednej węgiel, w drugiej brygadzista po szychcie.': 'Coal in one, the foreman after his shift in the other.',
  'Zapałki Olbrzyma': "The Giant's Matches",
  'Platforma kłonicowa Rs': 'Rs stake wagon',
  'Pudełko się nie zmieściło, więc jadą luzem.': 'The box would not fit, so they travel loose.',
  'Akwarium z Karpiem': 'Aquarium with a Carp',
  'Karp jeździ gratis i pilnuje ładunku. Do Wigilii.': 'The carp rides free and guards the load. Until Christmas dinner.',
  'Trzy Garnki': 'Three Pots',
  'Wagon silosowy Uacs 451V': 'Uacs 451V silo wagon',
  'W środku kasza dla całego powiatu. Podlewki nie dowieźli.': 'Porridge for the whole county inside. The gravy never arrived.',
  'Igloo na Kołach': 'Igloo on Wheels',
  'Pingwin sprawdza temperaturę co godzinę. Zawsze mówi, że za ciepło.':
    'The penguin checks the temperature every hour. The penguin always says it is too warm.',
  'Rolada Śląska': 'Silesian Roulade',
  'Platforma na zwoje Shmmns': 'Shmmns coil wagon',
  'Podawać z kluskami i modrą kapustą. Uwaga, waży dwadzieścia ton.':
    'Serve with dumplings and red cabbage. Caution: weighs twenty tonnes.',
  'Laweta Gminna': 'The Parish Low-Loader',
  'Platforma niskopodwoziowa Uaai': 'Uaai well wagon',
  'Wójt wozi nią koparkę na wszystkie otwarcia wszystkiego.': 'The mayor takes a digger on it to every opening of everything.',
  'Kontener na Barana': 'Container Piggyback',
  'Wagon Husky-Stack': 'Husky-Stack well car',
  'Ten na górze płaci za widok, ten na dole za spokój.': 'The one on top pays for the view, the one below for the peace and quiet.',
  // --- Magazyny ---
  Magazyny: 'Warehouses',
  'Plac za płotem': 'The Yard Behind the Fence',
  'Skład budowlany': "A builders' yard",
  'Pies na łańcuchu, a brama zawsze otwarta.': 'The dog is on a chain and the gate is always open.',
  Hałda: 'Slag Heap',
  'Najwyższy szczyt w powiecie. Dzieci mają na nim sanki.': 'The highest peak in the county. Local children keep their sledges here.',
  'Silos Zdzisława': "Zdzisław's Silo",
  'Silos zbożowy': 'A grain silo',
  'Zdzisław wie, ile tam jest. Nikomu nie powie.': 'Zdzisław knows how much is in there. He is not telling.',
  'Chłodnia „U Bałwana”': "The Snowman's Cold Store",
  'Pracownicy przychodzą latem godzinę wcześniej.': 'In summer the staff turn up an hour early.',
  'Sejf pod kocem': 'Safe Under a Blanket',
  Skarbiec: 'A vault',
  'Szyfr to data urodzin prezesa. Prezes nie pamięta.': "The code is the chairman's birthday. The chairman has forgotten it.",
  'Hala na wszystko': 'The Everything Shed',
  'Magazyn halowy': 'A storage hall',
  'Regał 14, półka 3, karton bez opisu.': 'Rack 14, shelf 3, a box with no label.',
  'Spichlerz na nabrzeżu': 'Quayside Granary',
  'Magazyn portowy': 'A harbour warehouse',
  'Mewy mają tu etaty.': 'The seagulls are on the payroll.',
  'Centrum Paczki Zaginionej': 'Lost Parcel Centre',
  'Centrum logistyczne': 'A logistics centre',
  'Twoja przesyłka jest w sortowni. Od wtorku.': 'Your parcel is at the sorting depot. Since Tuesday.',
  // --- Zakłady ---
  'Traczka u Józka': "Józek's Sawmill",
  'Zakład tarcicy': 'A timber mill',
  'Trociny z domu, deski na dom.': 'Sawdust from home, planks for a home.',
  Cegielnia: 'Brickworks',
  'Glinę kopią pod płotem, węgiel trzeba dowieźć.': 'The clay is dug by the fence. The coal has to be delivered.',
  'Fabryka maszyn różnych': 'Miscellaneous Machine Works',
  'Nikt nie wie, do czego służą. Schodzą na pniu.': 'Nobody knows what they are for. They sell out every time.',
  // --- Rampy ---
  'Ładownia pod chmurką': 'Open-Air Loading Yard',
  'Ładownia kolejowa': 'A rail loading yard',
  'Suwnica pamięta Gierka. Gierek jej nie.': 'The crane remembers the seventies. The seventies deny everything.',
  'Tylko towar: wagony ładują się tu trzy razy szybciej, a na rampie leży sześćset sztuk.':
    'Goods only: wagons load three times faster here and six hundred pieces fit on the dock.',
  'Terminal Wszystko Naraz': 'Everything At Once Terminal',
  'Terminal przeładunkowy': 'An intermodal terminal',
  'Kontener z Szanghaju, a w środku kapcie.': 'A container from Shanghai with slippers inside.',
  'Największa rampa na torach: dwa tysiące sztuk i suwnica, która ładuje osiem razy szybciej.':
    'The biggest dock on the rails: two thousand pieces and a crane that loads eight times faster.',
  'Rampa za sklepem': 'Dock Behind the Shop',
  'Rampa dostawcza': 'A delivery bay',
  'Kierowca był. Nikogo nie zastał.': 'The driver called. Nobody was in.',
  'Tu ładują się ciężarówki. Mieści się przy każdej ulicy.': 'Lorries load here. It fits beside any street.',
  'Baza u Tirowca': "The Trucker's Depot",
  'Baza przeładunkowa': 'A haulage depot',
  'Kawa z termosu, kanapka z domu, trasa z głowy.': 'Coffee from a flask, a sandwich from home, the route from memory.',
  'Osiemset sztuk na placu i wózki widłowe, które ładują cztery razy szybciej.':
    'Eight hundred pieces in the yard and forklifts that load four times faster.',
  'Nabrzeże pod dźwigiem': 'Quay Under the Crane',
  'Nabrzeże towarowe': 'A cargo quay',
  'Dźwigowy widzi stąd morze. Nawet na rzece.': 'The crane driver can see the sea from up there. Even on a river.',
  'Tylko towar: dźwig ładuje statek trzy razy szybciej niż ręce.': 'Goods only: the crane loads a ship three times faster than hands.',
  'Port Tysiąca Kontenerów': 'Port of a Thousand Containers',
  'Terminal kontenerowy': 'A container terminal',
  'Naliczono dziewięćset. Reszta płynie.': 'Nine hundred have been counted. The rest are at sea.',
  'Trzy tysiące sztuk na nabrzeżu i dwie suwnice.': 'Three thousand pieces on the quay and two cranes.',
  // --- Skąd towar ---
  'z cegielni': 'from a brickworks',
  // --- Nowości ---
  'Towar widać gołym okiem': 'You can see what you are hauling',
  'Wagony i ciężarówki zapełniają się na oczach, a każdy towar wygląda inaczej. Nad składem przeczytasz, czego i ile wiezie.':
    'Wagons and lorries fill up as you watch, and every cargo looks different. The label above tells you what is on board and how much.',
  'Piętnaście ciężarówek': 'Fifteen lorries',
  'Postaw przy ulicy rampę dostawczą i kup na niej ciężarówkę: od Żuka i taczki po australijski pociąg drogowy.':
    'Build a loading bay by the road and buy a lorry there: anything from a Żuk or a wheelbarrow to an Australian road train.',
  'Magazyn pokazuje, co w nim leży': 'Warehouses show what is inside',
  'Hałda rośnie, sterty desek i cegieł przybywają, a w hali zapalają się kolejne bramy. Magazyny czekają w panelu Buduj.':
    'Heaps grow, planks and bricks pile up, and hall doors light up one by one. Find the warehouses in the Build panel.',
  'Suwnice i dźwigi naprawdę pracują': 'Cranes that really work',
  'Na rampie leży tyle towaru, ile naprawdę czeka. Gdy coś się ładuje, ruszają suwnice, dźwigi i wózki widłowe.':
    'A loading bay holds exactly what is waiting there. When something is being loaded, cranes and forklifts get moving.',
  'Osiem nowych wagonów': 'Eight new wagons',
  'Klonice na kłody, koleba na rudę, silos na zboże, igloo na lód i cztery inne. Kupisz je na każdej stacji kolejowej.':
    'A log wagon, an ore tipper, a grain silo, an igloo for ice and four more. Buy them at any railway station.',
  'Statki płyną z tym, co wzięły': 'Ships carry what they loaded',
  'W ładowni barki i masowca widać prawdziwy towar, a kontenerowcowi przybywa pięter. Pusty statek wygląda na pusty.':
    'Barges and bulk carriers show their real cargo, and container ships stack up tier by tier. An empty ship looks empty.'
} satisfies Dict
