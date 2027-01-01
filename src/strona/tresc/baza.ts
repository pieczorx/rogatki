import type {SectionId} from '../baza/typy.ts'
import type {Texts} from '../typy.ts'

interface Department {
  name: Texts
  title: Texts
  /** `{n}` to liczba rzeczy w dziale */
  description: Texts
  lead: Texts
}

export const DEPARTMENTS: Record<SectionId, Department> = {
  pociagi: {
    name: {en: 'Trains', pl: 'Pociągi'},
    title: {en: 'All trains, locomotives and wagons', pl: 'Wszystkie pociągi, lokomotywy i wagony'},
    description: {
      en: 'From a hand-pumped handcar to a hydrogen express: {n} trains, locomotives and wagons with price, level, speed, seats and a joke each.',
      pl: 'Od drezyny na siłę mięśni po ekspres na wodór: {n} pociągów, lokomotyw i wagonów z ceną, poziomem, prędkością i miejscami.'
    },
    lead: {
      en: 'Most of these run on real rails somewhere in Poland. Ours have better names.',
      pl: 'Większość jeździ po prawdziwych torach gdzieś w Polsce. U nas mają lepsze nazwy.'
    }
  },
  tramwaje: {
    name: {en: 'Trams', pl: 'Tramwaje'},
    title: {en: 'All trams: Łódź, Poland and the world', pl: 'Wszystkie tramwaje: Łódź, Polska i świat'},
    description: {
      en: '{n} trams you can buy in the game: half of Łódź, the rest of Poland, Lisbon, Melbourne, San Francisco and one that is a washing machine.',
      pl: '{n} tramwajów do kupienia w grze: pół Łodzi, reszta Polski, Lizbona, Melbourne, San Francisco i jeden, który jest pralką.'
    },
    lead: {
      en: 'They stop at red lights and rarely say sorry. Lay tracks in a town and pick one.',
      pl: 'Dzwonią, skręcają i mają pierwszeństwo. Połóż tory w mieście i wybierz swój.'
    }
  },
  autobusy: {
    name: {en: 'Buses', pl: 'Autobusy'},
    title: {en: 'All buses: Poland and the world', pl: 'Wszystkie autobusy: Polska i świat'},
    description: {
      en: '{n} buses with price, level, speed and seats: rattling Polish classics, a London double-decker, a Manila jeepney and a bus on stilts.',
      pl: '{n} autobusów z ceną, poziomem, prędkością i miejscami: ogórki, przegubowce, piętrus z Londynu, jeepney z Manili i autobus na szczudłach.'
    },
    lead: {
      en: 'No best one here. The school bus earns in the morning, the night bus after dark, the wedding bus whenever.',
      pl: 'Nie ma tu najlepszego. Szkolny zarabia rano, nocny po zmroku, a weselny, kiedy akurat ktoś się żeni.'
    }
  },
  trolejbusy: {
    name: {en: 'Trolleybuses', pl: 'Trolejbusy'},
    title: {en: 'All trolleybuses, with and without a battery', pl: 'Wszystkie trolejbusy, z baterią i bez'},
    description: {
      en: '{n} trolleybuses with price, level, speed, seats and battery range: from a 1946 granny in Valparaíso to a three-part one from Zurich.',
      pl: '{n} trolejbusów z ceną, poziomem, prędkością, miejscami i zasięgiem baterii: od babci z 1946 roku po trzyczłonowy z Zurychu.'
    },
    lead: {
      en: 'Quiet, cheap and always on a lead. Hang the wires first.',
      pl: 'Ciche, tanie i zawsze na smyczy. Najpierw druty, potem zakupy.'
    }
  },
  ciezarowki: {
    name: {en: 'Lorries', pl: 'Ciężarówki'},
    title: {en: 'All lorries, from a pickup to a road train', pl: 'Wszystkie ciężarówki, od żuka po TIR-a'},
    description: {
      en: '{n} lorries with price, level, speed and load: a rusty Żuk, a dumper, a milk tanker, a disco concrete mixer and an Australian road train.',
      pl: '{n} ciężarówek z ceną, poziomem, prędkością i ładownością: żuk, jelcz, wywrotki, cysterna z mlekiem, betoniarka disco i pociąg drogowy.'
    },
    lead: {
      en: 'They carry less than a train and burn more, but nobody has to lay track to their door.',
      pl: 'Wiozą mniej niż pociąg i palą więcej, za to podjadą pod każde drzwi.'
    }
  },
  przystanki: {
    name: {en: 'Stops', pl: 'Przystanki'},
    title: {en: 'All train, tram and bus stops', pl: 'Wszystkie przystanki: kolej, tramwaj, autobus'},
    description: {
      en: '{n} stops for trains, trams and buses, from a pole to a station with wings: price, room, platform length and what each one does best.',
      pl: '{n} przystanków dla pociągów, tramwajów i autobusów, od słupka po dworzec na skrzydłach. Cena, miejsca, peron i to, co umie tylko on.'
    },
    lead: {
      en: 'No ladder from worst to best. One sells pies, one looks like a strawberry, one simply never ends.',
      pl: 'Nie ma tu najlepszego. Jeden zarabia na zapiekankach, drugi wygląda jak truskawka, trzeci po prostu się nie kończy.'
    }
  },
  auta: {
    name: {en: 'Cars', pl: 'Auta'},
    title: {en: 'All cars, from bangers to hypercars', pl: 'Wszystkie auta, od rzęcha po hiperauto'},
    description: {
      en: '{n} cars with top speed, 0 to 100, range, boot and price. Petrol, electric and hydrogen, plus two that are not for sale.',
      pl: '{n} aut z prędkością, czasem do setki, zasięgiem, bagażnikiem i ceną. Benzyna, prąd i wodór, a dwa nie są na sprzedaż.'
    },
    lead: {
      en: 'Any resemblance to real cars is their fault.',
      pl: 'Wszelkie podobieństwo do prawdziwych marek to ich wina.'
    }
  },
  statki: {
    name: {en: 'Ships', pl: 'Statki'},
    title: {en: 'All ships, from a raft to a megayacht', pl: 'Wszystkie statki, od tratwy po megajacht'},
    description: {
      en: '{n} ships to buy at the yards: rafts, sailing boats, yachts, ferries, warships and one motorised bathtub. Price, level, speed and seats.',
      pl: '{n} statków ze stoczni: tratwy, żaglówki, jachty, promy, okręty wojenne i jedna wanna z silnikiem. Cena, poziom, prędkość i miejsca.'
    },
    lead: {
      en: 'Some of them sank in real life. Here it is mostly your fault.',
      pl: 'Niektóre naprawdę kiedyś zatonęły. Tutaj to już zależy od ciebie.'
    }
  },
  domy: {
    name: {en: 'Houses', pl: 'Domy'},
    title: {en: 'All houses, from a tent to a tower', pl: 'Wszystkie domy, od namiotu po wieżowiec'},
    description: {
      en: '{n} places to live: huts, houses, blocks and towers. See the price, how many people move in and how much rent they pay a minute.',
      pl: '{n} budynków do mieszkania: chaty, domki, bloki i wieżowce. Cena, liczba lokatorów i czynsz, który płacą co minutę.'
    },
    lead: {
      en: 'People move in, pay rent and complain about the view. You get the rent.',
      pl: 'Ludzie wprowadzają się, płacą czynsz i narzekają na widok. Czynsz jest twój.'
    }
  },
  cuda: {
    name: {en: 'Landmarks', pl: 'Cuda świata'},
    title: {en: 'All landmarks you can build', pl: 'Wszystkie cuda świata do zbudowania'},
    description: {
      en: '{n} landmarks, from the Eyeful Tower to Burj Karen: what they really are, what they cost and which materials you have to bring.',
      pl: '{n} cudów świata, od Wieży Ajfla po Burdż Halinę: co to naprawdę jest, ile kosztuje i jakie materiały trzeba zwieźć.'
    },
    lead: {
      en: 'Tourists come by train, take one photo and leave money. A fair deal.',
      pl: 'Turyści przyjeżdżają koleją, robią jedno zdjęcie i zostawiają pieniądze. Uczciwy układ.'
    }
  },
  sklepy: {
    name: {en: 'Shops and businesses', pl: 'Sklepy i firmy'},
    title: {en: 'All shops, services and factories', pl: 'Wszystkie sklepy, usługi i fabryki'},
    description: {
      en: '{n} buildings that make money or make life nicer: shops, offices, filling stations, resorts and factories. What they sell and earn.',
      pl: '{n} budynków, które zarabiają albo umilają życie: sklepy, urzędy, stacje paliw, kurorty i fabryki. Co sprzedają i ile dają.'
    },
    lead: {
      en: 'Every town needs a milk bar, a park and somebody to blame for the car park.',
      pl: 'Każde miasto potrzebuje baru mlecznego, parku i kogoś, na kogo można zrzucić parking.'
    }
  },
  mosty: {
    name: {en: 'Bridges', pl: 'Mosty'},
    title: {en: 'All bridges and who can cross them', pl: 'Wszystkie mosty i kto po nich przejdzie'},
    description: {
      en: '{n} bridges from a few sticks to a giant: who gets across, how much water they span and what every tile costs.',
      pl: '{n} mostów, od kilku patyków po olbrzyma: kto po nich przejedzie, ile wody przeskoczą i ile kosztuje każde pole.'
    },
    lead: {
      en: 'Some carry an express. One carries a butterfly, if it holds its breath.',
      pl: 'Jedne utrzymają ekspres. Jeden utrzyma motyla, jeśli ten wstrzyma oddech.'
    }
  },
  wiadukty: {
    name: {en: 'Viaducts', pl: 'Wiadukty'},
    title: {en: 'All viaducts: track over track', pl: 'Wszystkie wiadukty: tor nad torem'},
    description: {
      en: '{n} viaducts for trains, trams, cars and people: how far they jump over tracks, roads and water, and how long the ramp is.',
      pl: '{n} wiadukty dla pociągów, tramwajów, aut i pieszych: ile pól przeskoczą nad torem, drogą i wodą i jak długą mają rampę.'
    },
    lead: {
      en: 'Two trains, one spot, no crash. The trick is to be in different storeys.',
      pl: 'Dwa pociągi w jednym miejscu i żadnej kraksy. Cały sekret w tym, że na różnych piętrach.'
    }
  },
  drogi: {
    name: {en: 'Roads', pl: 'Drogi'},
    title: {en: 'All road surfaces and their speed limits', pl: 'Wszystkie nawierzchnie i ich ograniczenia'},
    description: {
      en: '{n} road surfaces compared: price per tile, speed limit and how much of its speed your car keeps on cobbles, slabs or a motorway.',
      pl: 'Porównanie {n} nawierzchni: cena za pole, ograniczenie prędkości i to, ile zostaje z auta na kocich łbach, płytach i autostradzie.'
    },
    lead: {
      en: 'The same car does walking pace on a field track and gets fined on a motorway.',
      pl: 'To samo auto na polnej drodze się wlecze, a na autostradzie dostaje mandat.'
    }
  },
  krainy: {
    name: {en: 'Regions', pl: 'Krainy'},
    title: {en: 'All regions of the world', pl: 'Wszystkie krainy świata'},
    description: {
      en: '{n} regions with their own weather, animals and goods. Find out where honey, coffee and penguins come from before you lay the track.',
      pl: '{n} krain z własną pogodą, zwierzętami i towarem. Sprawdź, skąd jest miód, kawa i pingwiny, zanim położysz tam tor.'
    },
    lead: {
      en: 'The world is big. Take a sandwich.',
      pl: 'Świat jest duży. Weź kanapkę.'
    }
  },
  'cuda-natury': {
    name: {en: 'Natural wonders', pl: 'Cuda natury'},
    title: {en: 'All natural wonders and where to look', pl: 'Wszystkie cuda natury i gdzie ich szukać'},
    description: {
      en: '{n} natural wonders, from geysers to a dinosaur skeleton: which regions hide them and what tourists see from the station.',
      pl: '{n} cudów natury, od gejzeru po szkielet dinozaura: w których krainach się kryją i na co patrzą turyści ze stacji.'
    },
    lead: {
      en: 'Nobody built them, nobody owns them, everybody wants a photo.',
      pl: 'Nikt ich nie zbudował, nikt ich nie ma, a zdjęcie chce każdy.'
    }
  },
  przedmioty: {
    name: {en: 'Shop items', pl: 'Rzeczy ze sklepów'},
    title: {en: 'All shop items: food, gear and toys', pl: 'Wszystkie rzeczy ze sklepów i co dają'},
    description: {
      en: '{n} things you can buy: coffee, trainers, a fishing rod, souvenirs and a golden potato. What each one does and which shop sells it.',
      pl: '{n} rzeczy do kupienia: kawa, trampki, wędka, pamiątki i złoty ziemniak. Co daje każda z nich i w którym sklepie leży.'
    },
    lead: {
      en: 'Some of it is useful. Some of it is a golden potato.',
      pl: 'Część się przydaje. Część to złoty ziemniak.'
    }
  },
  towary: {
    name: {en: 'Goods', pl: 'Towary'},
    title: {en: 'All goods, their prices and origins', pl: 'Wszystkie towary, ceny i pochodzenie'},
    description: {
      en: '{n} goods to haul: coal, steel, pierogi, honey and coffee. Where each one comes from, who needs it and how much they pay far away.',
      pl: '{n} towarów do wożenia: węgiel, stal, pierogi, miód i kawa. Skąd się biorą, kto ich potrzebuje i ile płacą daleko od domu.'
    },
    lead: {
      en: 'Buy it where it grows, sell it where nobody has seen it.',
      pl: 'Kup tam, gdzie rośnie. Sprzedaj tam, gdzie nikt tego nie widział.'
    }
  },
  zwierzeta: {
    name: {en: 'Animals', pl: 'Zwierzęta'},
    title: {en: 'All animals: townsfolk and wildlife', pl: 'Wszystkie zwierzęta: mieszkańcy i dzikie'},
    description: {
      en: '{n} animals: the ones with a flat and a train ticket and the ones that live in the regions. Who bolts at the sight of you and who simply does not care.',
      pl: '{n} zwierząt: te, które mają mieszkanie i bilet na pociąg, i te, które żyją w krainach. Kto ucieka na twój widok, a kogo to w ogóle nie rusza.'
    },
    lead: {
      en: 'Twelve of them drive trains. The rest have more sense.',
      pl: 'Dwanaście z nich prowadzi pociągi. Reszta ma więcej rozumu.'
    }
  },
  ryby: {
    name: {en: 'Fish', pl: 'Ryby'},
    title: {en: 'All fish: where and when they bite', pl: 'Wszystkie ryby: gdzie i kiedy biorą'},
    description: {
      en: '{n} things to catch: water, season, time of day, record size, price and how hard they fight. A boot and a tyre are included.',
      pl: '{n} rzeczy do złowienia: woda, pora roku, pora dnia, rekord, cena i siła walki. But i opona też się liczą.'
    },
    lead: {
      en: 'The one that got away was, of course, bigger.',
      pl: 'Ta, która się urwała, była oczywiście większa.'
    }
  },
  znaleziska: {
    name: {en: 'Finds', pl: 'Znaleziska'},
    title: {en: 'All finds: what lies in the grass', pl: 'Wszystkie znaleziska: co leży w trawie'},
    description: {
      en: '{n} things lying around for free: mushrooms, amber, a suitcase and a set of false teeth. What you can find and how much it sells for.',
      pl: '{n} rzeczy, które leżą za darmo: grzyby, bursztyn, walizka i sztuczna szczęka. Co można znaleźć i za ile się to sprzeda.'
    },
    lead: {
      en: 'Look down now and then. Somebody lost something.',
      pl: 'Czasem warto patrzeć pod nogi. Ktoś coś zgubił.'
    }
  },
  stroje: {
    name: {en: 'Outfits', pl: 'Stroje'},
    title: {en: 'All clothes, shoes and accessories', pl: 'Wszystkie ubrania, buty i dodatki'},
    description: {
      en: '{n} things to wear, from socks for 1 zł to a chandelier dress for 650,000 zł. Every brand sounds familiar. Prices, shops and what keeps you warm.',
      pl: '{n} rzeczy do noszenia, od skarpet za 1 zł po suknię z żyrandola za 650 000 zł. Marki brzmią znajomo. Ceny, sklepy i to, co grzeje zimą.'
    },
    lead: {
      en: 'You start in a mammoth skin. The mammoth would like it back, so hurry.',
      pl: 'Zaczyna się w skórze mamuta. Mamut prosi o zwrot, więc warto się pospieszyć.'
    }
  }
}

/** Rzecz, która pokazuje dział na wejściu */
export const COVERS: Record<SectionId, string> = {
  pociagi: 'px48',
  tramwaje: 'hongkong-ding-ding',
  autobusy: 'routemaster',
  trolejbusy: 'trollino-12',
  ciezarowki: 'betoniarka',
  przystanki: 'bus-truskawka',
  auta: 'maluch',
  statki: 'kaczka-xxl',
  domy: 'dogorynogami',
  sklepy: 'kapelusznik',
  cuda: 'mariacki',
  mosty: 'golden',
  wiadukty: 'ceglany',
  drogi: 'kostka',
  krainy: 'sakura',
  'cuda-natury': 'wodospad',
  towary: 'jagody',
  przedmioty: 'zloty-ziemniak',
  stroje: 'outfit-garnitur',
  zwierzeta: 'zubr',
  ryby: 'karp',
  znaleziska: 'szczeka'
}

/** Reszta napisów bazy */
export const LABELS = {
  title: {en: 'Item database: everything in the game', pl: 'Baza przedmiotów: wszystko, co jest w grze'},
  heading: {en: 'Everything there is', pl: 'Wszystko, co tu jest'},
  description: {
    en: 'All {n} things in Wykolejka with pictures, prices and stats: trains, trams, cars, houses, landmarks, regions, fish, hats and one golden potato.',
    pl: 'Wszystkie {n} rzeczy z gry Wykolejka ze zdjęciami, cenami i liczbami: pociągi, tramwaje, auta, domy, cuda, krainy, ryby i jeden złoty ziemniak.'
  },
  lead: {
    en: '{n} things, all photographed, weighed and mildly insulted.',
    pl: '{n} rzeczy. Każda ze zdjęciem, ceną i lekką złośliwością.'
  },
  count: {en: '{n} {n|item|items}', pl: '{n} {n|sztuka|sztuki|sztuk}'},
  level: {en: 'Level {n}', pl: 'Poziom {n}'},
  levelIn: {en: 'from level {n}', pl: 'od poziomu {n}'},
  notForSale: {en: 'Not for sale', pl: 'Nie na sprzedaż'},
  onPass: {en: 'Pass', pl: 'Bilet'},
  onPassLong: {en: 'Needs a Monthly Pass', pl: 'Na bilet miesięczny'},
  howPass: {en: 'Have a valid Monthly Pass on the day you buy it.', pl: 'Miej ważny bilet miesięczny w dniu zakupu.'},
  real: {en: 'In real life', pl: 'Naprawdę to'},
  all: {en: 'All', pl: 'Wszystkie'},
  kinds: {en: 'Show', pl: 'Pokaż'},
  sort: {en: 'Sort by', pl: 'Sortuj według'},
  byGame: {en: 'Order in the game', pl: 'Kolejność z gry'},
  byName: {en: 'Name', pl: 'Nazwa'},
  up: {en: '{name}, low to high', pl: '{name}, rosnąco'},
  down: {en: '{name}, high to low', pl: '{name}, malejąco'},
  search: {en: 'Search', pl: 'Szukaj'},
  searchHint: {en: 'Name or model', pl: 'Nazwa albo model'},
  none: {en: 'Nothing here goes by that name. Try fewer letters.', pl: 'Nic się tak nie nazywa. Może wystarczy mniej liter.'},
  stats: {en: 'The numbers', pl: 'Liczby'},
  how: {en: 'How to get it', pl: 'Jak zdobyć'},
  howPlace: {en: 'How to get there', pl: 'Jak tu trafić'},
  good: {en: 'Good to know', pl: 'Warto wiedzieć'},
  compare: {en: 'Next to its neighbours', pl: 'Na tle sąsiadów'},
  guides: {en: 'Guides', pl: 'Poradniki'},
  more: {en: 'More from this shelf', pl: 'Z tej samej półki'},
  others: {en: 'Other shelves', pl: 'Inne działy'},
  nothing: {en: 'No numbers here. Some things are just nice.', pl: 'Żadnych liczb. Niektóre rzeczy są po prostu ładne.'},
  yes: {en: 'Yes:', pl: 'Tak:'},
  no: {en: 'No:', pl: 'Nie:'},
  seeAll: {en: 'and {n} more', pl: 'i jeszcze {n}'},
  inGame: {en: 'In Wykolejka, a free railway game in your browser.', pl: 'W Wykolejce, darmowej grze o kolei w przeglądarce.'}
} as const satisfies Record<string, Texts>
