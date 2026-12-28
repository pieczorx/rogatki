import {COW_COST} from '../../shared/balance.ts'
import {BIOME_IDS} from '../../shared/biomy.ts'
import {AUTO_LIST} from '../../shared/catalog/auta.ts'
import {BUILDING_LIST} from '../../shared/catalog/buildings.ts'
import {BRIDGE_LIST} from '../../shared/catalog/mosty.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {REPAIR_MOST} from '../../shared/semafory.ts'

const budowli = (...grupy: string[]): number => BUILDING_LIST.filter(b => grupy.includes(b.group)).length

/** Liczby prosto z katalogów gry: przy nowym pociągu strona poprawia się sama */
export const ILE = {
  pojazdy: VEHICLE_LIST.length,
  auta: AUTO_LIST.length,
  domy: budowli('dom', 'wiezowiec'),
  cuda: budowli('cud'),
  mosty: BRIDGE_LIST.length,
  krainy: BIOME_IDS.length
} as const

const formy = new Intl.PluralRules('pl')
/** 183 pojazdy, ale 185 pojazdów: liczby przychodzą z gry, więc końcówki też muszą umieć się zmienić */
const odmien = (ile: number, jeden: string, kilka: string, wiele: string): string => {
  const forma = formy.select(ile)
  return forma === 'one' ? jeden : forma === 'few' ? kilka : wiele
}

export interface Krok {
  tytul: string
  tekst: string
}
interface Tresc {
  hero: {tytul: readonly [string, string]; tekst: string; przycisk: string; dopisek: string; obraz: string}
  imperium: {opis: string; konto: string; kroki: readonly Krok[]; obrazy: readonly string[]}
  garaz: {tytul: string; tekst: string; wybierz: string; obroc: string; calosc: string}
  liczby: {tytul: string; lista: readonly (readonly [liczba: number, podpis: string])[]; dopisek: string}
  podroz: {kroki: readonly Krok[]; obrazy: readonly string[]}
  ludzie: {tytul: string; tekst: string; obraz: string; naZywo: string; karty: readonly (Krok & {id: string; obraz: string})[]}
  kraksa: {kroki: readonly Krok[]; obrazy: readonly string[]; cofnij: string}
  wszedzie: {tytul: string; tekst: string; komputer: string; telefon: string; pad: string}
  pytania: {tytul: string; lista: readonly (readonly [pytanie: string, odpowiedz: string])[]; wiecej: string}
  final: {tytul: string; tekst: string; przycisk: string; obraz: string}
}

const PL: Tresc = {
  hero: {
    tytul: ['Zbuduj kolej.', 'Tylko na niej nie parkuj.'],
    tekst: 'Darmowa gra o pociągach: kładziesz tory, stawiasz miasto i patrzysz, kto znowu utknął na przejeździe.',
    przycisk: 'Graj za darmo',
    dopisek: 'w przeglądarce, bez pobierania i bez konta',
    obraz: 'Czerwony maluch stoi na torach między zamkniętymi rogatkami, kierowca macha łapami, a zza zakrętu jedzie parowóz'
  },
  imperium: {
    opis: 'Od trawnika do metropolii',
    konto: 'Stan konta',
    kroki: [
      {tytul: 'Masz trawę i 800 zł.', tekst: 'Widok gratis. Krowa stoi tu z własnej woli.'},
      {tytul: 'Stawiasz papówkę.', tekst: 'Przecieka tylko wtedy, kiedy pada.'},
      {tytul: 'Robi się wieś.', tekst: 'Dochodzi tor, drezyna i sąsiad, który zrobiłby to inaczej.'},
      {tytul: 'Potem miasto.', tekst: 'Kamienice, targ, pierwsze korki. Papówka stoi dalej, teraz to zabytek.'},
      {tytul: 'A potem trochę przesadzasz.', tekst: 'Pociąg jeździ pod Wieżą Ajfla. Burmistrz nie protestuje, bo to ty.'}
    ],
    obrazy: [
      'Pusta łąka z tabliczką „na sprzedaż”, bocianem i krową',
      'Chata z papy, trzy ule i koza na kamieniu',
      'Wieś przy torze, w środku ta sama chata z papy',
      'Miasto z kamienicami, parowóz, a między blokami nadal chata z papy',
      'Wieczorna metropolia, a pod Wieżą Ajfla przejeżdża pociąg'
    ]
  },
  garaz: {
    tytul: `${ILE.pojazdy} ${odmien(ILE.pojazdy, 'pojazd szynowy', 'pojazdy szynowe', 'pojazdów szynowych')}. Jeden ma sedes na dachu.`,
    tekst: `Do tego ${ILE.auta} ${odmien(ILE.auta, 'auto', 'auta', 'aut')} dla tych, którzy wolą postać w korku.`,
    wybierz: 'Wybierz pojazd',
    obroc: 'Złap i obróć',
    calosc: 'Wszystkie pojazdy w bazie'
  },
  liczby: {
    tytul: 'Jest co robić.',
    lista: [
      [ILE.pojazdy, odmien(ILE.pojazdy, 'pociąg', 'pociągi, tramwaje i wagony', 'pociągów, tramwajów i wagonów')],
      [ILE.auta, `${odmien(ILE.auta, 'auto', 'auta', 'aut')}, w tym jedno pożyczone od policji`],
      [ILE.domy, odmien(ILE.domy, 'dom', 'domy i wieżowce', 'domów i wieżowców')],
      [ILE.cuda, `${odmien(ILE.cuda, 'budowla', 'budowle', 'budowli')} świata z literówką w nazwie`],
      [ILE.mosty, `${odmien(ILE.mosty, 'most', 'mosty', 'mostów')}, niektóre nawet stoją prosto`],
      [ILE.krainy, `${odmien(ILE.krainy, 'kraina', 'krainy', 'krain')}, z czego jedna na lawie`]
    ],
    dopisek: 'Liczył program, nie dział marketingu. Działu marketingu nie ma.'
  },
  podroz: {
    kroki: [
      {
        tytul: 'Przewijaj. Ty prowadzisz.',
        tekst: `Za oknem ${ILE.krainy} ${odmien(ILE.krainy, 'kraina', 'krainy', 'krain')}. W tej płatki lecą cały rok i nikt nie zamiata.`
      },
      {tytul: 'Lew śpi. Nie trąb.', tekst: 'Ma zwolnienie do piątku. Żyrafa tylko zagląda do wagonu.'},
      {tytul: 'Nad morze bez przesiadki.', tekst: 'Flamingi, kokosy i krowa, która nie umie wyjaśnić, skąd się tu wzięła.'},
      {tytul: 'Pingwiny czekają od wtorku.', tekst: 'Zapada noc, świecą okna, a pociąg jest o czasie. To ostatnie to fikcja.'}
    ],
    obrazy: [
      'Parowóz mija kwitnące wiśnie, czerwoną bramę i pagodę',
      'Parowóz na sawannie, obok lew z tabliczką „nie budzić”',
      'Parowóz jedzie wzdłuż plaży o zachodzie słońca',
      'Nocą w śniegu pingwiny czekają na przystanku, a obok jedzie oświetlony pociąg'
    ]
  },
  ludzie: {
    tytul: 'To multiplayer. Czyli są świadkowie.',
    tekst: 'Na jednej mapie jeżdżą prawdziwi gracze. Jeden z nich właśnie postawił ci krowę na torze.',
    obraz: 'Peron pełen zwierząt w kapeluszach, a na torze przed pociągiem stoi krowa',
    naZywo: 'Teraz w grze',
    karty: [
      {
        id: 'krowa',
        tytul: `Krowa na torze: ${COW_COST} zł`,
        tekst: 'Najtańszy sposób, żeby ktoś o tobie pomyślał.',
        obraz: 'Krowa stoi na torze przed lokomotywą'
      },
      {
        id: 'cudzy',
        tytul: 'Wsiadasz do cudzego pociągu',
        tekst: 'Bilet kosztuje grosze, a za hamowanie wini się właściciela.',
        obraz: 'Zwierzęta czekają na peronie na pociąg'
      },
      {
        id: 'handel',
        tytul: 'Handel dalekobieżny',
        tekst: 'Tu tanio, tam nawet dziewięć razy drożej. Różnica nazywa się przedsiębiorczość.',
        obraz: 'Dwa zwierzęta targują się przy straganie'
      },
      {id: 'poscig', tytul: 'Policja łapie 98 na 100', tekst: 'Ktoś musi być tą dwójką.', obraz: 'Radiowóz goni żółte sportowe auto'},
      {
        id: 'sniezki',
        tytul: 'Zimą śnieżki, latem pomidory',
        tekst: 'Dyplomacja ma swoje granice.',
        obraz: 'Dwa zwierzęta obrzucają się śnieżkami'
      },
      {
        id: 'telefon',
        tytul: 'Telefon ze znajomymi',
        tekst: 'Piszesz „gdzie jesteś?”. Odpisuje, że na przejeździe. Od godziny.',
        obraz: 'Zwierzę z telefonem przy zamkniętych rogatkach'
      }
    ]
  },
  kraksa: {
    kroki: [
      {tytul: 'Dwa pociągi. Jeden tor.', tekst: 'Czyli o jeden pociąg za dużo.'},
      {tytul: 'Semafor był w planach.', tekst: 'Plany były w tym drugim pociągu.'},
      {tytul: 'Winny: ten drugi.', tekst: `Naprawa kosztuje najwyżej ${REPAIR_MOST} zł. Duma osobno.`}
    ],
    obrazy: [
      'Dwa pociągi jadą na siebie po jednym torze',
      'Pociągi zderzają się w chmurze dymu, latają parasole i kapelusze',
      'Lokomotywy oparte o siebie, a przed nimi kłócą się dwaj maszyniści'
    ],
    cofnij: 'Przewiń w górę, żeby cofnąć. W grze się nie da.'
  },
  wszedzie: {
    tytul: 'Komputer, telefon, pad.',
    tekst: 'Otwierasz stronę i jedziesz. Za darmo, bez instalowania i bez zakładania konta. Tostera nie sprawdzaliśmy.',
    komputer: 'Gra na komputerze: miasto z torami',
    telefon: 'Ta sama gra na telefonie',
    pad: 'Pad też'
  },
  pytania: {
    tytul: 'Pytania z peronu',
    lista: [
      [
        'Czy to naprawdę jest za darmo?',
        'Tak. Rogatki to darmowa gra przeglądarkowa, a jej kod leży na GitHubie, więc można nawet sprawdzić, jak działa krowa.'
      ],
      [
        'Czy muszę coś pobrać albo założyć konto?',
        'Nie. Klikasz „Graj” i jesteś w grze. Twoją postacią jest kod zapisany w przeglądarce, a przeniesiesz ją na drugie urządzenie w ustawieniach. Kodu lepiej nie gubić, bo nikt nie zrobił kopii.'
      ],
      [
        'O co w tym chodzi?',
        'To sandbox kolejowy, budowanie miasta i trochę życia na wsi. Kładziesz tory, kupujesz pociągi, stawiasz domy i sklepy, a w przerwach łowisz ryby. Końca nie ma, jest za to Wieża Ajfla.'
      ],
      [
        'Mogę grać ze znajomymi?',
        'Tak, wszyscy są na tej samej mapie. Można razem budować linię, jeździć cudzymi pociągami, handlować i robić wyścigi. Można też postawić znajomemu krowę na torze, ale o tym on dowie się pierwszy.'
      ],
      [
        'Czy pójdzie na telefonie?',
        'Tak, steruje się palcem. Na komputerze działa klawiatura z myszą albo pad. Im nowsza przeglądarka, tym mniej marudzi.'
      ],
      [
        'Co robi ten żółty znak na szlabanie?',
        'Mówi „wyłam mnie” i mówi to serio, bo szlaban wolno wyłamać. Kierowcy w grze o tym nie wiedzą, dlatego stoją i machają łapami.'
      ]
    ],
    wiecej: 'Reszta odpowiedzi jest w wiki'
  },
  final: {
    tytul: 'Droga wolna.',
    tekst: 'Szlaban w górze, ktoś już macha.',
    przycisk: 'Graj za darmo',
    obraz: 'Rogatki są otwarte, a kierowca malucha macha z dachu'
  }
}

const EN: Tresc = {
  hero: {
    tytul: ['Build a railway.', 'Try not to park on it.'],
    tekst: 'A free train game: lay the track, raise a town, and see who’s got stuck on the level crossing this time.',
    przycisk: 'Play free',
    dopisek: 'in your browser, no download, no account',
    obraz: 'A small red car is stuck on the track between closed barriers, its driver waving, as a steam engine comes round the bend'
  },
  imperium: {
    opis: 'From a lawn to a metropolis',
    konto: 'In the bank',
    kroki: [
      {tytul: 'You have some grass and 800 zł.', tekst: 'The view is free. The cow is here by choice.'},
      {tytul: 'You put up a shack.', tekst: 'It only leaks when it rains.'},
      {tytul: 'It turns into a village.', tekst: 'Now there’s a track, a handcar and a neighbour who’d have done it differently.'},
      {tytul: 'Then a town.', tekst: 'Tenements, a market, the first traffic jam. The shack stays. It’s listed.'},
      {tytul: 'Then you get carried away.', tekst: 'Trains run under the Eyeful Tower. The mayor didn’t object, on account of being you.'}
    ],
    obrazy: [
      'An empty meadow with a for-sale sign, a stork and a cow',
      'A tar-paper shack, three beehives and a goat on a rock',
      'A village by the railway with the same shack in the middle',
      'A town of tenements, a steam train, and still the same shack',
      'A city at dusk with a train passing under the Eyeful Tower'
    ]
  },
  garaz: {
    tytul: `${ILE.pojazdy} things on rails. One has a toilet on the roof.`,
    tekst: `Plus ${ILE.auta} cars, for anyone who’d rather sit in traffic.`,
    wybierz: 'Pick a vehicle',
    obroc: 'Grab it and turn it',
    calosc: 'See every vehicle'
  },
  liczby: {
    tytul: 'Plenty to be getting on with.',
    lista: [
      [ILE.pojazdy, 'trains, trams and wagons'],
      [ILE.auta, 'cars, one of them borrowed from the police'],
      [ILE.domy, 'houses and tower blocks'],
      [ILE.cuda, 'world landmarks, all slightly misspelt'],
      [ILE.mosty, 'bridges, most of them level'],
      [ILE.krainy, 'regions, one of them on fire']
    ],
    dopisek: 'Counted by a computer, not by marketing. There is no marketing.'
  },
  podroz: {
    kroki: [
      {
        tytul: 'Keep scrolling. You’re driving.',
        tekst: `There are ${ILE.krainy} regions out of the window. In this one it rains petals all year and nobody sweeps up.`
      },
      {tytul: 'The lion’s asleep. Don’t toot.', tekst: 'He’s signed off until Friday. The giraffe is just being nosy.'},
      {tytul: 'Straight to the seaside.', tekst: 'Flamingos, coconuts, and a cow who can’t explain how she got here.'},
      {
        tytul: 'The penguins have been here since Tuesday.',
        tekst: 'Night falls, the windows glow, and the train is on time. That last bit is fiction.'
      }
    ],
    obrazy: [
      'A steam train passes cherry blossom, a red gate and a pagoda',
      'A steam train crosses the savanna past a lion with a do-not-disturb sign',
      'A steam train runs along a beach at sunset',
      'At night in the snow, penguins queue at a halt as a lit-up train goes by'
    ]
  },
  ludzie: {
    tytul: 'It’s multiplayer. There are witnesses.',
    tekst: 'Real players share one map. One of them has just left a cow on your line.',
    obraz: 'A platform full of animals in hats, and a cow on the track in front of the train',
    naZywo: 'In the game right now',
    karty: [
      {
        id: 'krowa',
        tytul: `Cow on the line: ${COW_COST} zł`,
        tekst: 'The cheapest way to be on someone’s mind.',
        obraz: 'A cow stands on the track in front of an engine'
      },
      {
        id: 'cudzy',
        tytul: 'Ride other people’s trains',
        tekst: 'Tickets cost pennies, and the braking is somebody else’s fault.',
        obraz: 'Animals wait on a platform for a train'
      },
      {
        id: 'handel',
        tytul: 'Buy here, sell there',
        tekst: 'Up to nine times the price, two regions over. It’s not greed, it’s freight.',
        obraz: 'Two animals haggle at a market stall'
      },
      {
        id: 'poscig',
        tytul: 'The police catch 98 in 100',
        tekst: 'Someone has to be the other two.',
        obraz: 'A police car chases a yellow supercar'
      },
      {
        id: 'sniezki',
        tytul: 'Snowballs in winter, tomatoes in summer',
        tekst: 'Diplomacy has its limits.',
        obraz: 'Two animals throw snowballs at each other'
      },
      {
        id: 'telefon',
        tytul: 'A phone with your friends in it',
        tekst: 'You text “where are you?”. The crossing, they say. For an hour now.',
        obraz: 'An animal with a phone waits at closed barriers'
      }
    ]
  },
  kraksa: {
    kroki: [
      {tytul: 'Two trains. One track.', tekst: 'That’s one train too many.'},
      {tytul: 'There were plans for a signal.', tekst: 'The plans were on the other train.'},
      {tytul: 'It was the other one’s fault.', tekst: `Repairs never cost more than ${REPAIR_MOST} zł. Dignity is extra.`}
    ],
    obrazy: [
      'Two trains head for each other on a single track',
      'The trains collide in a cloud of smoke, with umbrellas and hats in the air',
      'Two engines lean on each other while their drivers argue'
    ],
    cofnij: 'Scroll up to undo it. The game won’t let you.'
  },
  wszedzie: {
    tytul: 'Computer, phone, gamepad.',
    tekst: 'Open the page and you’re off. It’s free, with nothing to install and no account to make. We haven’t tried the toaster.',
    komputer: 'The game on a computer: a town with a railway',
    telefon: 'The same game on a phone',
    pad: 'Pads too'
  },
  pytania: {
    tytul: 'Questions from the platform',
    lista: [
      ['Is it really free?', 'Yes. Rogatki is a free browser game and the code is on GitHub, so you can even look up how the cow works.'],
      [
        'Do I need to download anything or sign up?',
        'No. Click “Play” and you’re in. Your character is a code kept in your browser, and you can move it to another device in the settings. Do look after it, as nobody kept a copy.'
      ],
      [
        'What do you actually do?',
        'It’s a railway sandbox, a city builder and a bit of country life. You lay track, buy trains, put up houses and shops, and go fishing in between. There’s no ending, but there is an Eyeful Tower.'
      ],
      [
        'Can I play with friends?',
        'Yes, everyone is on the same map. You can build a line together, ride each other’s trains, trade and race. You can also put a cow on a friend’s track, though they’ll be the first to hear about it.'
      ],
      [
        'Will it run on my phone?',
        'Yes, you play with your thumbs. On a computer you can use a keyboard and mouse or a gamepad. The newer the browser, the less it grumbles.'
      ],
      [
        'What does “rogatki” mean?',
        'The barriers at a level crossing. In this game you’re allowed to drive straight through them. The other drivers don’t know that, so they stop on the track and wave.'
      ]
    ],
    wiecej: 'The rest of the answers are in the wiki'
  },
  final: {
    tytul: 'All clear.',
    tekst: 'The barrier’s up and someone’s already waving.',
    przycisk: 'Play free',
    obraz: 'The barriers are open and the driver of a small red car waves from the roof'
  }
}

export const TRESC: Readonly<Record<LangId, Tresc>> = {en: EN, pl: PL}

/** Konto na kolejnych etapach; ostatnia kwota starcza na Wieżę Ajfla i trochę zostaje */
export const KONTO = [800, 2_400, 38_000, 640_000, 4_200_000] as const
