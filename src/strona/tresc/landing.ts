import {COW_COST, START_MONEY} from '../../shared/balance.ts'
import {BUILDINGS} from '../../shared/catalog/buildings.ts'
import {BRAND_LIST} from '../../shared/catalog/marki.ts'
import {OZDOBA_LIST} from '../../shared/catalog/ozdoby.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {CENY, kwotaTekstem} from '../../shared/ceny.ts'
import {GEARS} from '../../shared/characters.ts'
import {GOALS} from '../../shared/goals.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {REKLAMY} from '../../shared/reklamy.ts'
import {REPAIR_MOST} from '../../shared/semafory.ts'
import {cenaWezla} from '../../shared/wezly.ts'
import {sectionOf} from '../baza/dzialy.ts'
import type {SectionId} from '../baza/typy.ts'
import {type KrokId, type Pogoda, STATKI, type Swiatlo, WEZLY} from '../klient/landing/opowiesc.ts'

const wBazie = (...dzialy: SectionId[]): number => dzialy.reduce((suma, id) => suma + sectionOf(id).items.length, 0)
/** Liczby z działów bazy: kto kliknie „Obejrzyj wszystko”, ma tam zobaczyć dokładnie tyle samo */
export const ILE = {
  ubrania: wBazie('stroje'),
  marki: BRAND_LIST.length,
  pojazdy: wBazie('pociagi', 'tramwaje'),
  auta: wBazie('auta'),
  statki: wBazie('statki'),
  hulajnogi: Object.keys(GEARS).length,
  budynki: wBazie('domy', 'sklepy', 'cuda'),
  cuda: wBazie('cuda'),
  ozdoby: OZDOBA_LIST.length,
  krainy: wBazie('krainy')
} as const

const formy = new Intl.PluralRules('pl')
/** 183 pojazdy, ale 185 pojazdów: liczby przychodzą z gry, więc końcówki też muszą umieć się zmienić */
const odmien = (ile: number, jeden: string, kilka: string, wiele: string): string => {
  const forma = formy.select(ile)
  return forma === 'one' ? jeden : forma === 'few' ? kilka : wiele
}
const cena = (co: 'baner' | 'bez-reklam', waluta: 'pln' | 'eur' | 'usd', locale: string): string =>
  kwotaTekstem(CENY[co][waluta], waluta, locale).replace(/[.,]00/, '')
const PRZERWA = REKLAMY.nowy / 60_000

export interface Krok {
  tytul: string
  tekst: string
}
interface Tresc {
  hero: {tytul: readonly [string, string]; tekst: string; przycisk: string; dopisek: string; przewin: string}
  opowiesc: {
    konto: string
    kroki: Record<Exclude<KrokId, 'laka'>, Krok>
    obrazy: Record<KrokId, string>
    stroj: {wybierz: string; nazwy: Record<string, string>; los: string; cena: string; masz: string; obroc: string}
    szlaban: {przycisk: string; ile: string; zdania: readonly string[]}
    wies: {pole: string; nazwa: string}
    pogoda: {wybierz: string; nazwy: Record<Pogoda, string>; zdania: Record<Pogoda, string>}
    wezel: {wybierz: string; krotko: Record<string, string>}
    port: {wybierz: string; krotko: Record<string, string>}
    swiatlo: {wybierz: string; nazwy: Record<Swiatlo, string>}
  }
  paragon: {
    tytul: string
    naglowek: string
    lista: readonly (readonly [ile: number, co: string, uwaga: string])[]
    razem: string
    dopisek: string
    baza: string
  }
  garaz: {tytul: string; tekst: string; wybierz: string; obroc: string}
  podroz: {kroki: readonly Krok[]; obrazy: readonly string[]}
  ludzie: {tytul: string; tekst: string; obraz: string; naZywo: string; karty: readonly (Krok & {id: string; obraz: string})[]}
  kraksa: {kroki: readonly Krok[]; obrazy: readonly string[]; cofnij: string}
  wszedzie: {tytul: string; tekst: string; komputer: string; telefon: string; pad: string}
  pytania: {tytul: string; lista: readonly (readonly [pytanie: string, odpowiedz: string, dopisek?: 'kasa' | 'konta'])[]; wiecej: string}
  final: {tytul: string; tekst: string; przycisk: string; obraz: string}
}

const PL: Tresc = {
  hero: {
    tytul: ['Dziś jaskinia.', 'Jutro Titanik.'],
    tekst: 'Darmowa gra w przeglądarce. Od zera do miasta, portu i korka na przejeździe.',
    przycisk: 'Graj za darmo',
    dopisek: 'bez pobierania i bez konta',
    przewin: 'Przewijaj. Czas płynie w dół.'
  },
  opowiesc: {
    konto: 'Stan konta',
    kroki: {
      przymierzalnia: {
        tytul: 'Najpierw się ubierz.',
        tekst: `${ILE.ubrania} ${odmien(ILE.ubrania, 'ciuch', 'ciuchy', 'ciuchów')}, ${ILE.marki} ${odmien(ILE.marki, 'marka', 'marki', 'marek')}. Skądś je znasz, ale prawnik mówi, że nie.`
      },
      rogatki: {tytul: 'Nikt tu nie hamuje.', tekst: 'Czekają, aż szlaban pójdzie w dół. Wtedy ruszają.'},
      wies: {tytul: 'Masz wieś. Nazwij ją.', tekst: 'Burmistrzem zostajesz z braku innych chętnych.'},
      miasto: {tytul: 'Potem ktoś stawia rondo.', tekst: 'Wujek krąży po nim od wtorku. Tramwaj ma pierwszeństwo i o tym wie.'},
      wezel: {tytul: 'Zjazd był 300 metrów temu.', tekst: ''},
      pogoda: {tytul: 'Pogoda też gra.', tekst: ''},
      port: {tytul: 'Potem kupujesz statek.', tekst: ''},
      noc: {tytul: 'Dobranoc, metropolio.', tekst: 'Wybierz kolor lampek. Rachunek za prąd i tak przyjdzie do burmistrza.'}
    },
    obrazy: {
      laka: 'Postać w skórze mamuta macha na pustej łące, obok stoi zamknięty szlaban, a tablica mówi: tor będzie we wtorek',
      przymierzalnia: 'Ta sama postać przed ciucholandem',
      rogatki: 'Tor i droga przecinają się na przejeździe z biało-czerwonym szlabanem',
      wies: 'Zielona tablica z nazwą wsi, a za nią domki przy torze',
      miasto: 'Kamienice, ratusz i rondo przecięte szynami tramwaju',
      wezel: 'Węzeł autostrad w zimową noc: estakady w świetle latarni krzyżują się na kilku poziomach, a auta szukają zjazdu',
      pogoda: 'Śnieżyca w mieście, traktor ciągnie sanki dookoła ronda',
      port: 'Titanik w porcie, a na dziobie postać z rozłożonymi rękami',
      noc: 'Wieżowce i Wieża Ajfla nocą nad wodą, wszystko w światełkach'
    },
    stroj: {
      wybierz: 'Wybierz strój',
      nazwy: {
        jaskinia: 'Mamut',
        szlaban: 'Szlaban',
        parowoz: 'Parowóz',
        pierog: 'Pieróg'
      },
      los: 'Losuj',
      cena: 'Do zapłaty',
      masz: 'Na zeszyt.',
      obroc: 'Złap i obróć'
    },
    szlaban: {
      przycisk: 'Opuść szlaban',
      ile: 'Wyłamane',
      zdania: [
        'Maluch. Szlaban był większy i nic mu to nie dało.',
        'Kaczka. Wiezie jajka, więc się spieszy.',
        'Garbus. Myślał, że zdąży, i prawie miał rację.',
        'Autobus. Ma rozkład i nie ma wyrzutów sumienia.',
        'Radiowóz. Mandat wypisał sam sobie.'
      ]
    },
    wies: {pole: 'Nazwa wsi', nazwa: 'Gdzieś Dolne'},
    pogoda: {
      wybierz: 'Wybierz pogodę',
      nazwy: {slonce: 'Słońce', snieg: 'Śnieżyca', piasek: 'Piasek', prad: 'Bez prądu'},
      zdania: {
        slonce: 'Wujek opuścił szybę i krąży dalej.',
        snieg: 'Odśnieżarka nie dojechała. Kulig owszem.',
        piasek: 'Auto stoi tam, gdzie stało. Podobno.',
        prad: 'Nagle wszyscy znają gwiazdozbiory.'
      }
    },
    wezel: {
      wybierz: 'Wybierz węzeł',
      krotko: {swindon: 'Swindon', 'bez-wyjscia': 'Bez wyjścia', koniczyna: 'Koniczyna', platanina: 'Plątanina'}
    },
    port: {
      wybierz: 'Wybierz statek',
      krotko: {
        tratwa: 'Tratwa',
        zkw: 'Zastępczy',
        perlowka: 'Perłówka',
        titanik: 'Titanik',
        zakleszczony: 'Zakleszczony',
        lotniskowiec: 'Lotniskowiec'
      }
    },
    swiatlo: {
      wybierz: 'Wybierz światła',
      nazwy: {domowe: 'Domowe', roz: 'Różowe', zorza: 'Zorza', szlaban: 'Szlaban', impreza: 'Impreza'}
    }
  },
  paragon: {
    tytul: 'Wszystko w cenie zera.',
    naglowek: 'Paragon',
    lista: [
      [ILE.ubrania, odmien(ILE.ubrania, 'ciuch', 'ciuchy', 'ciuchów'), 'prawie oryginalne'],
      [ILE.budynki, odmien(ILE.budynki, 'budynek', 'budynki', 'budynków'), 'od szałasu po Wieżę Ajfla'],
      [ILE.ozdoby, odmien(ILE.ozdoby, 'drobiazg', 'drobiazgi', 'drobiazgów'), 'połowa świeci'],
      [ILE.pojazdy, odmien(ILE.pojazdy, 'pojazd szynowy', 'pojazdy szynowe', 'pojazdów szynowych'), 'jeden z sedesem na dachu'],
      [ILE.auta, odmien(ILE.auta, 'auto', 'auta', 'aut'), 'hamulce opcjonalne'],
      [ILE.statki, odmien(ILE.statki, 'statek', 'statki', 'statków'), 'jeden niezatapialny'],
      [ILE.hulajnogi, odmien(ILE.hulajnogi, 'dziwny pojazd', 'dziwne pojazdy', 'dziwnych pojazdów'), 'w tym koń na kółkach'],
      [ILE.krainy, odmien(ILE.krainy, 'kraina', 'krainy', 'krain'), 'z pingwinami włącznie']
    ],
    razem: 'Do zapłaty',
    dopisek: 'Liczył program. Działu marketingu nie ma.',
    baza: 'Obejrzyj wszystko w bazie'
  },
  garaz: {
    tytul: 'Salon. Dotykać wolno.',
    tekst: 'Prawo jazdy nie obowiązuje. Na koniu na kółkach tym bardziej.',
    wybierz: 'Wybierz pojazd',
    obroc: 'Złap i obróć'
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
    tytul: 'To multiplayer. Są świadkowie.',
    tekst: 'Na jednej mapie grają prawdziwi ludzie. Ktoś właśnie postawił ci krowę na torze.',
    obraz: 'Peron pełen ludzi w dziwnych ciuchach i zwierząt w kapeluszach, a na torze przed pociągiem stoi krowa',
    naZywo: 'Teraz w grze',
    karty: [
      {
        id: 'krowa',
        tytul: `Krowa na torze: ${COW_COST} zł`,
        tekst: 'Najtańszy sposób, żeby ktoś o tobie pomyślał.',
        obraz: 'Krowa stoi na torze przed lokomotywą'
      },
      {
        id: 'misje',
        tytul: 'Zlecenie za rogiem',
        tekst: 'Babcia zgubiła kozę. Koza twierdzi, że odwrotnie.',
        obraz: 'Pod żółtym wykrzyknikiem ktoś prosi o pomoc, a za krzakiem stoi koza'
      },
      {
        id: 'granica',
        tytul: 'Wieś zderza się z wsią',
        tekst: 'Możecie się połączyć. Zostaje tylko kłótnia o nazwę.',
        obraz: 'Dwie tablice z nazwami wsi stoją obok siebie, a między nimi sprzeczają się sąsiedzi'
      },
      {
        id: 'baner',
        tytul: 'Twój obrazek przy drodze',
        tekst: `Baner z własną grafiką to ${cena('baner', 'pln', 'pl-PL')} za miesiąc i cegiełka na serwer.`,
        obraz: 'Wielki billboard przy drodze, na nim narysowany kot i napis: wróć, kocie'
      },
      {id: 'poscig', tytul: 'Policja łapie 98 na 100', tekst: 'Ktoś musi być tą dwójką.', obraz: 'Radiowóz goni żółte sportowe auto'},
      {
        id: 'cudzy',
        tytul: 'Wsiadasz do cudzego pociągu',
        tekst: 'Bilet kosztuje grosze, a za hamowanie wini się właściciela.',
        obraz: 'Ludzie i zwierzęta czekają na przystanku na tramwaj'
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
    tekst: 'Otwierasz stronę i jedziesz. Tostera nie sprawdzaliśmy.',
    komputer: 'Gra na komputerze: miasto z torami',
    telefon: 'Ta sama gra na telefonie',
    pad: 'Pad też'
  },
  pytania: {
    tytul: 'Pytania z peronu',
    lista: [
      [
        'Czy to naprawdę jest za darmo?',
        `Tak, cała gra. Prawdziwe pieniądze kosztują tylko dwie rzeczy: baner z własną grafiką (${cena('baner', 'pln', 'pl-PL')} za miesiąc) i wyłączenie reklam na zawsze (${cena('bez-reklam', 'pln', 'pl-PL')}). Żadna nie daje przewagi i nic nie odnawia się samo.`,
        'kasa'
      ],
      [
        'Czy są reklamy?',
        `Czasem jedna, i tylko wtedy, gdy i tak czekasz, na przykład pod szlabanem. Przez pierwsze ${PRZERWA} minut gry nie ma żadnej, a reklamy Google działają dopiero po twojej zgodzie. Można je też wyłączyć na zawsze.`,
        'kasa'
      ],
      [
        'Czy muszę coś pobrać albo założyć konto?',
        'Nie i nie. Klikasz „Graj” i stoisz na łące. Konto przez e-mail, Google albo Facebooka przydaje się dopiero wtedy, gdy postać ma przeżyć czyszczenie przeglądarki albo zagrać z tobą na innym urządzeniu.',
        'konta'
      ],
      [
        'Dlaczego zaczynam bez grosza?',
        'Bo najfajniejsze jest dorabianie się. Pierwsze złotówki leżą w trawie, potem łowisz ryby i bierzesz zlecenia za rogiem, aż stać cię na dach, na tor i na pierwszą skargę sąsiada.'
      ],
      [
        'Mogę grać ze znajomymi?',
        'Tak, wszyscy są na tej samej mapie. Można budować wspólną linię, łączyć wsie w miasto, handlować, ścigać się i jeździć cudzymi pociągami. Można też postawić znajomemu krowę na torze, ale o tym on dowie się pierwszy.'
      ],
      [
        'Jak działa baner z własną grafiką?',
        `Wgrywasz obrazek i stawiasz tablicę, a widzą ją wszyscy. Grafikę najpierw ogląda człowiek, a jeśli odpadnie, pieniądze wracają w całości. Miesiąc za ${cena('baner', 'pln', 'pl-PL')} pomaga opłacić serwer.`,
        'kasa'
      ],
      [
        'Czy pójdzie na telefonie?',
        'Tak, steruje się palcem. Na komputerze działa klawiatura z myszą albo pad. Im nowsza przeglądarka, tym mniej marudzi.'
      ],
      [
        'Co to właściwie są rogatki?',
        'Szlabany na przejeździe. W tej grze wolno je wyłamać i na wielu wisi nawet żółty znak, który o to prosi. Kierowcy traktują to bardzo poważnie.'
      ]
    ],
    wiecej: 'Reszta odpowiedzi jest w wiki'
  },
  final: {
    tytul: 'Droga wolna.',
    tekst: 'Szlaban w górze, jaskinia do wzięcia.',
    przycisk: 'Graj za darmo',
    obraz: 'Ten sam przejazd nocą: szlaban jest w górze, dookoła stoi miasto, a postać z początku macha'
  }
}

const EN: Tresc = {
  hero: {
    tytul: ['Cave today.', 'Titanick Tuesday.'],
    tekst: 'A free browser game. From nothing to a city, a harbour and a queue at the crossing.',
    przycisk: 'Play free',
    dopisek: 'no download, no account',
    przewin: 'Scroll. Time runs downhill.'
  },
  opowiesc: {
    konto: 'In the bank',
    kroki: {
      przymierzalnia: {
        tytul: 'Get dressed first.',
        tekst: `${ILE.ubrania} garments by ${ILE.marki} brands. Any resemblance is what we’re going for.`
      },
      rogatki: {tytul: 'Nobody here brakes.', tekst: 'They wait for the barrier to drop. Then they go.'},
      wies: {tytul: 'You own a village. Name it.', tekst: 'You’re also the mayor. Nobody else turned up.'},
      miasto: {
        tytul: 'Then comes a roundabout.',
        tekst: 'Your uncle has been going round it since Tuesday. The tram has priority and knows it.'
      },
      wezel: {tytul: 'You missed your exit.', tekst: ''},
      pogoda: {tytul: 'The weather joins in.', tekst: ''},
      port: {tytul: 'Then you buy a boat.', tekst: ''},
      noc: {tytul: 'Good night, big city.', tekst: 'Pick a colour for the lights. The electricity bill goes to the mayor either way.'}
    },
    obrazy: {
      laka: 'Someone in a mammoth skin waves from an empty meadow beside a closed level-crossing barrier and a sign promising track on Tuesday',
      przymierzalnia: 'The same character outside a second-hand clothes shop',
      rogatki: 'A road and a railway meet at a crossing with red and white barriers',
      wies: 'A green village sign with cottages by the railway behind it',
      miasto: 'Tenements, a town hall and a roundabout with tram rails straight through it',
      wezel: 'A motorway junction on a winter night: floodlit flyovers stacked several levels high and cars looking for the exit',
      pogoda: 'A blizzard in town, with a tractor towing sledges round the roundabout',
      port: 'The Titanick in harbour with someone on the bow, arms spread wide',
      noc: 'Skyscrapers and the Eyeful Tower by the water at night, all lit up'
    },
    stroj: {
      wybierz: 'Pick an outfit',
      nazwy: {
        jaskinia: 'Mammoth',
        szlaban: 'Barrier',
        parowoz: 'Steam engine',
        pierog: 'Dumpling'
      },
      los: 'Shuffle',
      cena: 'To pay',
      masz: 'On the slate.',
      obroc: 'Grab it and turn it'
    },
    szlaban: {
      przycisk: 'Drop the barrier',
      ile: 'Barriers broken',
      zdania: [
        'Tiny red car. The barrier was bigger and it made no difference.',
        'Old tin snail. Eggs on the back seat, hence the hurry.',
        'Beetle. Thought it would make it, and was nearly right.',
        'Bus. It has a timetable and no regrets.',
        'Police car. Wrote itself a ticket.'
      ]
    },
    wies: {pole: 'Village name', nazwa: 'Little Faffing'},
    pogoda: {
      wybierz: 'Pick the weather',
      nazwy: {slonce: 'Sunshine', snieg: 'Blizzard', piasek: 'Sandstorm', prad: 'Power cut'},
      zdania: {
        slonce: 'Your uncle has wound the window down and carried on.',
        snieg: 'The plough never made it. The sleigh party did.',
        piasek: 'Your car is right where you left it. Probably.',
        prad: 'Suddenly everyone’s an expert on constellations.'
      }
    },
    wezel: {
      wybierz: 'Pick a junction',
      krotko: {swindon: 'Swindon', 'bez-wyjscia': 'No return', koniczyna: 'Cloverleaf', platanina: 'The Tangle'}
    },
    port: {
      wybierz: 'Pick a boat',
      krotko: {
        tratwa: 'Raft',
        zkw: 'Rail boat',
        perlowka: 'Pirates',
        titanik: 'Titanick',
        zakleszczony: 'Ever Stuck',
        lotniskowiec: 'Carrier'
      }
    },
    swiatlo: {
      wybierz: 'Pick the lights',
      nazwy: {domowe: 'Homely', roz: 'Pink', zorza: 'Aurora', szlaban: 'Barrier', impreza: 'Party'}
    }
  },
  paragon: {
    tytul: 'All yours for nothing.',
    naglowek: 'Receipt',
    lista: [
      [ILE.ubrania, 'garments', 'very nearly genuine'],
      [ILE.budynki, 'buildings', 'from a lean-to to the Eyeful Tower'],
      [ILE.ozdoby, 'knick-knacks', 'half of them glow'],
      [ILE.pojazdy, 'things on rails', 'one with a toilet on the roof'],
      [ILE.auta, 'cars', 'brakes optional'],
      [ILE.statki, 'boats', 'one unsinkable'],
      [ILE.hulajnogi, 'odd ways to get about', 'including a horse on wheels'],
      [ILE.krainy, 'regions', 'penguins included']
    ],
    razem: 'Total',
    dopisek: 'Counted by a computer. There is no marketing department.',
    baza: 'See the whole catalogue'
  },
  garaz: {
    tytul: 'Showroom. Please do touch.',
    tekst: 'No driving licence required. Least of all for the horse on wheels.',
    wybierz: 'Pick a vehicle',
    obroc: 'Grab it and turn it'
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
    tekst: 'Real people share one map. One of them has just left a cow on your line.',
    obraz: 'A platform full of people in odd clothes and animals in hats, and a cow on the track in front of the train',
    naZywo: 'In the game right now',
    karty: [
      {
        id: 'krowa',
        tytul: `Cow on the line: ${COW_COST} zł`,
        tekst: 'The cheapest way to be on someone’s mind.',
        obraz: 'A cow stands on the track in front of an engine'
      },
      {
        id: 'misje',
        tytul: 'Odd jobs round the corner',
        tekst: 'Granny has lost her goat. The goat tells it differently.',
        obraz: 'Someone asks for help under a yellow exclamation mark while a goat hides behind a bush'
      },
      {
        id: 'granica',
        tytul: 'Your village meets theirs',
        tekst: 'You can merge. All that’s left is the row about the name.',
        obraz: 'Two village signs side by side with the neighbours arguing between them'
      },
      {
        id: 'baner',
        tytul: 'Your picture by the road',
        tekst: `A banner of your own is ${cena('baner', 'eur', 'en-GB')} or ${cena('baner', 'usd', 'en-GB')} a month and helps pay for the server.`,
        obraz: 'A big roadside billboard with a drawing of a cat and the Polish for “come back, cat”'
      },
      {
        id: 'poscig',
        tytul: 'The police catch 98 in 100',
        tekst: 'Someone has to be the other two.',
        obraz: 'A police car chases a yellow supercar'
      },
      {
        id: 'cudzy',
        tytul: 'Ride other people’s trains',
        tekst: 'Tickets cost pennies, and the braking is somebody else’s fault.',
        obraz: 'People and animals wait at a stop for a tram'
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
    tekst: 'Open the page and you’re off. We haven’t tried the toaster.',
    komputer: 'The game on a computer: a town with a railway',
    telefon: 'The same game on a phone',
    pad: 'Pads too'
  },
  pytania: {
    tytul: 'Questions from the platform',
    lista: [
      [
        'Is it really free?',
        `Yes, all of it. Only two things cost real money: a banner with your own picture (${cena('baner', 'eur', 'en-GB')} or ${cena('baner', 'usd', 'en-GB')} a month) and switching the adverts off for good (${cena('bez-reklam', 'eur', 'en-GB')} or ${cena('bez-reklam', 'usd', 'en-GB')}). Neither gives you an edge, and nothing renews by itself.`,
        'kasa'
      ],
      [
        'Are there adverts?',
        `Now and then one, and only when you’re waiting anyway, say at a barrier. There are none in your first ${PRZERWA} minutes of play, and Google’s ads stay off until you agree to them. You can also switch them off for good.`,
        'kasa'
      ],
      [
        'Do I need to download anything or sign up?',
        'Neither. Click “Play” and you’re standing in a field. An account by e-mail, Google or Facebook only matters once your character has to survive a browser clear-out or follow you to another device.',
        'konta'
      ],
      [
        'Why do I start with no money?',
        'Because getting rich is the fun part. Your first coins are lying in the grass. After that you fish and do odd jobs round the corner until you can afford a roof, some track and your first complaint from a neighbour.'
      ],
      [
        'Can I play with friends?',
        'Yes, everyone is on the same map. You can build a line together, merge your villages into a town, trade, race and ride each other’s trains. You can also put a cow on a friend’s track, though they’ll be the first to hear about it.'
      ],
      [
        'How do the banners work?',
        `You upload a picture, put up the board, and everyone sees it. A person checks each picture first, and if it’s turned down you get all your money back. The ${cena('baner', 'eur', 'en-GB')} or ${cena('baner', 'usd', 'en-GB')} a month helps pay for the server.`,
        'kasa'
      ],
      [
        'Will it run on my phone?',
        'Yes, you play with your thumbs. On a computer you can use a keyboard and mouse or a gamepad. The newer the browser, the less it grumbles.'
      ],
      [
        'What does “rogatki” mean?',
        'The barriers at a level crossing, in Polish. In this game you’re allowed to smash through them, and many carry a yellow sign asking you to. Drivers take that very seriously.'
      ]
    ],
    wiecej: 'The rest of the answers are in the wiki'
  },
  final: {
    tytul: 'All clear.',
    tekst: 'The barrier’s up and there’s a cave going spare.',
    przycisk: 'Play free',
    obraz: 'The same crossing at night: the barrier is up, a city stands all around, and the character from the start waves'
  }
}

export const TRESC: Readonly<Record<LangId, Tresc>> = {en: EN, pl: PL}

const budynek = (id: string): number => BUILDINGS.get(id)!.price ?? 0
/** Tyle dają razem wszystkie cele od pustych kieszeni do pierwszych pasażerów */
const NA_START = GOALS.slice(0, GOALS.findIndex(g => g.id === 'pasazerowie') + 1).reduce((suma, g) => suma + g.reward, START_MONEY)
const AUTOSTRADA = 6
/** Węzeł od krawędzi do krawędzi w najlepszej nawierzchni */
export const cenaNaMapie = (type: string): number => cenaWezla({type, turn: 0, n: 0, przekroj: 0, kind: AUTOSTRADA})
const NAJDROZSZY = Math.max(...STATKI.map(id => statekType(id).price))
/** Konto w każdym kroku opowieści, z cennika gry: na ratusz, na każdy węzeł, na pałac, na każdy statek w porcie i jeszcze na wieżę */
export const KONTO: Readonly<Record<KrokId, number>> = {
  laka: START_MONEY,
  przymierzalnia: START_MONEY,
  rogatki: START_MONEY + GOALS[0]!.reward,
  wies: NA_START,
  miasto: budynek('ratuszwielki'),
  wezel: Math.max(...WEZLY.map(cenaNaMapie)),
  pogoda: budynek('palac'),
  port: NAJDROZSZY,
  noc: NAJDROZSZY + budynek('ajfel')
}
