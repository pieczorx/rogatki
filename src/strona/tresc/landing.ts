import {COW_COST, START_MONEY} from '../../shared/balance.ts'
import {BILET_OD, ILE_NA_BILET} from '../../shared/bilet.ts'
import {BUILDINGS} from '../../shared/catalog/buildings.ts'
import {BRAND_LIST} from '../../shared/catalog/marki.ts'
import {OZDOBA_LIST} from '../../shared/catalog/ozdoby.ts'
import {CENY, kwotaTekstem} from '../../shared/ceny.ts'
import {GEARS} from '../../shared/characters.ts'
import {GOALS} from '../../shared/goals.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {REKLAMY} from '../../shared/reklamy.ts'
import {REPAIR_MOST} from '../../shared/semafory.ts'
import {W_KATALOGU, zBiletem} from '../baza/bilet.ts'
import {sectionOf} from '../baza/dzialy.ts'
import type {SectionId} from '../baza/typy.ts'
import type {StatekId} from '../klient/landing/gosc.ts'
import {CENA} from './bilet.ts'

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

const naBilet = (...dzialy: SectionId[]): number =>
  dzialy.reduce((suma, id) => suma + sectionOf(id).items.filter(i => zBiletem(id, i.id)).length, 0)
/** Na paragonie z zerami stoi tylko to, co naprawdę kosztuje zero, czyli bez okazów na bilet miesięczny */
export const ZA_ZERO = {
  ...ILE,
  pojazdy: ILE.pojazdy - naBilet('pociagi', 'tramwaje'),
  auta: ILE.auta - naBilet('auta'),
  statki: ILE.statki - naBilet('statki'),
  budynki: ILE.budynki - naBilet('domy', 'sklepy', 'cuda')
} as const

const formy = new Intl.PluralRules('pl')
/** 183 pojazdy, ale 185 pojazdów: liczby przychodzą z gry, więc końcówki też muszą umieć się zmienić */
const odmien = (ile: number, jeden: string, kilka: string, wiele: string): string => {
  const forma = formy.select(ile)
  return forma === 'one' ? jeden : forma === 'few' ? kilka : wiele
}
const cena = (co: 'baner' | 'bez-reklam' | 'bilet', waluta: 'pln' | 'eur' | 'usd', locale: string): string =>
  kwotaTekstem(CENY[co][waluta], waluta, locale).replace(/[.,]00/, '')
const PRZERWA = REKLAMY.nowy / 60_000

export interface Krok {
  tytul: string
  tekst: string
}
interface Tresc {
  hero: {tytul: readonly [string, string]; tekst: string; przycisk: string; dopisek: string; obraz: string}
  paragon: {
    tytul: string
    naglowek: string
    lista: readonly (readonly [ile: number, co: string, uwaga: string])[]
    razem: string
    dopisek: string
    baza: string
  }
  /** Zaproszenie na stronę o bilecie miesięcznym */
  bilet: {tytul: string; tekst: string; za: string; przycisk: string; obraz: string}
  garaz: {tytul: string; tekst: string; wybierz: string; obroc: string}
  podroz: {kroki: readonly Krok[]; obrazy: readonly string[]}
  ludzie: {tytul: string; tekst: string; obraz: string; naZywo: string; karty: readonly (Krok & {id: string; obraz: string})[]}
  kraksa: {kroki: readonly Krok[]; obrazy: readonly string[]; cofnij: string}
  /** Miasto rośnie w pięciu krokach, a z nim konto z `KONTO` */
  imperium: {konto: string; kroki: readonly Krok[]; obrazy: readonly string[]}
  port: Krok & {
    obraz: string
    statek: string
    wybierzStatek: string
    statki: Record<StatekId, string>
    stroj: string
    wybierzStroj: string
    /** Stroje bez marki; z marką nazywa je szyld sklepu */
    stroje: Record<string, string>
    los: string
  }
  wszedzie: {tytul: string; tekst: string; komputer: string; telefon: string; pad: string}
  pytania: {tytul: string; lista: readonly (readonly [pytanie: string, odpowiedz: string, dopisek?: 'kasa' | 'konta'])[]; wiecej: string}
  final: {tytul: string; tekst: string; przycisk: string; obraz: string}
}

const PL: Tresc = {
  hero: {
    tytul: ['Zbuduj kolej.', 'Tylko na niej nie parkuj.'],
    tekst: 'Darmowa gra o pociągach. Kładziesz tory i patrzysz, kto znowu utknął między rogatkami.',
    przycisk: 'Graj za darmo',
    dopisek: 'bez pobierania i bez konta',
    obraz: 'Czerwony maluch stoi na torach między zamkniętymi rogatkami, kierowca wymachuje rękami, a zza zakrętu jedzie parowóz'
  },
  paragon: {
    tytul: 'Tyle masz za zero.',
    naglowek: 'Paragon',
    lista: [
      [ZA_ZERO.ubrania, odmien(ZA_ZERO.ubrania, 'ciuch', 'ciuchy', 'ciuchów'), 'prawie oryginalne'],
      [ZA_ZERO.budynki, odmien(ZA_ZERO.budynki, 'budynek', 'budynki', 'budynków'), 'od szałasu po Wieżę Ajfla'],
      [ZA_ZERO.ozdoby, odmien(ZA_ZERO.ozdoby, 'drobiazg', 'drobiazgi', 'drobiazgów'), 'połowa świeci'],
      [ZA_ZERO.pojazdy, odmien(ZA_ZERO.pojazdy, 'pojazd szynowy', 'pojazdy szynowe', 'pojazdów szynowych'), 'jeden z sedesem na dachu'],
      [ZA_ZERO.auta, odmien(ZA_ZERO.auta, 'auto', 'auta', 'aut'), 'hamulce opcjonalne'],
      [ZA_ZERO.statki, odmien(ZA_ZERO.statki, 'statek', 'statki', 'statków'), 'jeden niezatapialny'],
      [ZA_ZERO.hulajnogi, odmien(ZA_ZERO.hulajnogi, 'dziwny pojazd', 'dziwne pojazdy', 'dziwnych pojazdów'), 'w tym koń na kółkach'],
      [ZA_ZERO.krainy, odmien(ZA_ZERO.krainy, 'kraina', 'krainy', 'krain'), 'z pingwinami włącznie']
    ],
    razem: 'Do zapłaty',
    dopisek: `Liczył program. Działu marketingu nie ma. ${ILE_NA_BILET} okazów na bilet miesięczny nie doliczył, bo one akurat coś kosztują.`,
    baza: 'Obejrzyj wszystko w bazie'
  },
  bilet: {
    tytul: 'Dla tych, co nie chcą wysiadać.',
    tekst: `Gra jest za darmo i taka zostaje. Gdy po poziomie ${BILET_OD} nadal brakuje ci Burdż Haliny na podwórku, jest bilet miesięczny: ${ILE_NA_BILET} największych okazów i zero reklam.`,
    za: 'za miesiąc',
    przycisk: 'Zobacz skład z okazami',
    obraz: 'Burdż Halina i rakieta jadą na wagonach przez przejazd o zmierzchu'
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
        tekst: `Za oknem ${ILE.krainy} ${odmien(ILE.krainy, 'kraina', 'krainy', 'krain')} i w każdej inna pogoda. Tutaj pada, ale płatkami.`
      },
      {tytul: 'Burza piaskowa. Lew śpi.', tekst: 'Ma zwolnienie do piątku, więc nie trąb. Żyrafa i tak już wszystko widziała.'},
      {tytul: 'Nad morzem leje.', tekst: 'Czyli urlop jak zawsze. Na mokrych szynach hamuje się dłużej, a krowa stoi.'},
      {tytul: 'Pingwiny czekają od wtorku.', tekst: 'Noc, śnieżyca, a pociąg jest o czasie. To ostatnie to fikcja.'}
    ],
    obrazy: [
      'Parowóz mija kwitnące wiśnie, czerwoną bramę i pagodę, w powietrzu lecą płatki',
      'Parowóz w burzy piaskowej na sawannie, obok lew z tabliczką „nie budzić”',
      'Parowóz jedzie w ulewie wzdłuż plaży z palmami',
      'Nocą w śnieżycy pingwiny czekają na przystanku, a obok jedzie oświetlony pociąg'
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
  imperium: {
    konto: 'Stan konta',
    kroki: [
      {tytul: 'A, i mały dodatek.', tekst: 'Możesz zbudować miasto. Na start masz trawę i krowę.'},
      {tytul: 'Stawiasz papówkę.', tekst: 'Przecieka tylko wtedy, kiedy pada.'},
      {tytul: 'Robi się wieś.', tekst: 'Dochodzi tor, drezyna i sąsiad, który zrobiłby to inaczej.'},
      {tytul: 'Potem miasto.', tekst: 'Kamienice, targ i pierwsze korki. Papówka stoi dalej, teraz to zabytek.'},
      {tytul: 'No dobra, to SimCity.', tekst: 'Taki mały dodatek do szlabanu. Pod Wieżą Ajfla jeździ pociąg, więc temat się zgadza.'}
    ],
    obrazy: [
      'Pusta łąka z tabliczką „na sprzedaż”, bocianem i krową',
      'Chata z papy, trzy ule i koza na kamieniu',
      'Wieś przy torze, w środku ta sama chata z papy',
      'Miasto z kamienicami, parowóz, a między blokami nadal chata z papy',
      'Wieczorna metropolia, a pod Wieżą Ajfla przejeżdża pociąg'
    ]
  },
  port: {
    tytul: 'Są też statki i ciuchy.',
    tekst: `${ILE.statki} ${odmien(ILE.statki, 'statek', 'statki', 'statków')} i ${ILE.ubrania} ${odmien(ILE.ubrania, 'ciuch', 'ciuchy', 'ciuchów')}. Nikt nie prosił, a i tak są.`,
    obraz: 'Postać z rozłożonymi rękami na dziobie Titanika w porcie',
    statek: 'Statek',
    wybierzStatek: 'Wybierz statek',
    statki: {
      tratwa: 'Tratwa',
      zkw: 'Zastępczy',
      perlowka: 'Perłówka',
      titanik: 'Titanik',
      zakleszczony: 'Zakleszczony',
      lodolamacz: 'Lodołamacz'
    },
    stroj: 'Strój',
    wybierzStroj: 'Wybierz strój',
    stroje: {jaskinia: 'Mamut', szlaban: 'Szlaban', parowoz: 'Parowóz'},
    los: 'Losuj'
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
        `Tak, grasz za darmo tak długo, jak chcesz, a do poziomu ${BILET_OD - 1} otwarte są wszystkie sklepy. Potem ${ILE_NA_BILET} z ${W_KATALOGU} rzeczy czeka na bilet miesięczny (${CENA.pl}), który wyłącza też reklamy. Żaden cel i żadne zlecenie go nie wymaga, a odnawia się sam tylko wtedy, gdy tak wybierzesz. Osobno można kupić baner z własną grafiką (${cena('baner', 'pln', 'pl-PL')} za miesiąc) i wyłączenie reklam na zawsze (${cena('bez-reklam', 'pln', 'pl-PL')}).`,
        'kasa'
      ],
      [
        'Czy są reklamy?',
        `Czasem jedna, i tylko wtedy, gdy i tak czekasz, na przykład pod szlabanem. Przez pierwsze ${PRZERWA} minut gry nie ma żadnej, a reklamy Google działają dopiero po twojej zgodzie. Bilet miesięczny wyłącza wszystkie, a da się też wyłączyć je raz na zawsze.`,
        'kasa'
      ],
      [
        'Czy muszę coś pobrać albo założyć konto?',
        'Nie i nie. Klikasz „Graj” i stoisz na łące. Konto na e-mail i hasło, Google albo Facebook przydaje się dopiero wtedy, gdy postać ma przeżyć czyszczenie przeglądarki albo zagrać z tobą na innym urządzeniu.',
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
        'Skąd nazwa „Wykolejka”?',
        'Od kolejki, która lubi się wykoleić. Linię zbudujesz w kwadrans, a wystarczy sekunda, żeby spotkały się na niej dwa pociągi. Szlabany też wolno tu wyłamać i na wielu wisi nawet żółty znak, który o to prosi.'
      ]
    ],
    wiecej: 'Reszta odpowiedzi jest w wiki'
  },
  final: {
    tytul: 'Droga wolna.',
    tekst: 'Szlaban w górze, jaskinia do wzięcia.',
    przycisk: 'Graj za darmo',
    obraz: 'Przejazd przed świtem: szlaban jest w górze, dookoła stoi miasto, a przy tablicy ktoś macha'
  }
}

const EN: Tresc = {
  hero: {
    tytul: ['Build a railway.', 'Try not to park on it.'],
    tekst: 'A free train game. Lay the track and see who’s stuck between the barriers this time.',
    przycisk: 'Play free',
    dopisek: 'no download, no account',
    obraz:
      'A small red car is stuck on the track between closed barriers, its driver waving both arms, as a steam engine comes round the bend'
  },
  paragon: {
    tytul: 'This much for nothing.',
    naglowek: 'Receipt',
    lista: [
      [ZA_ZERO.ubrania, 'garments', 'very nearly genuine'],
      [ZA_ZERO.budynki, 'buildings', 'from a lean-to to the Eyeful Tower'],
      [ZA_ZERO.ozdoby, 'knick-knacks', 'half of them glow'],
      [ZA_ZERO.pojazdy, 'things on rails', 'one with a toilet on the roof'],
      [ZA_ZERO.auta, 'cars', 'brakes optional'],
      [ZA_ZERO.statki, 'boats', 'one unsinkable'],
      [ZA_ZERO.hulajnogi, 'odd ways to get about', 'including a horse on wheels'],
      [ZA_ZERO.krainy, 'regions', 'penguins included']
    ],
    razem: 'Total',
    dopisek: `Counted by a computer. There is no marketing department. It left out the ${ILE_NA_BILET} Monthly Pass showpieces, because those do cost something.`,
    baza: 'See the whole catalogue'
  },
  bilet: {
    tytul: 'For anyone staying on past their stop.',
    tekst: `The game is free and stays that way. If you’re past level ${BILET_OD} and still missing a Burj Karen in the back yard, there’s a Monthly Pass: the ${ILE_NA_BILET} biggest showpieces and no adverts.`,
    za: 'a month',
    przycisk: 'See the showpiece train',
    obraz: 'The Burj Karen and a rocket ride flat wagons over a level crossing at dusk'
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
        tekst: `There are ${ILE.krainy} regions out of the window, each with its own weather. Here it rains petals.`
      },
      {
        tytul: 'Sandstorm. The lion’s asleep.',
        tekst: 'He’s signed off until Friday, so don’t toot. The giraffe has seen it all before.'
      },
      {tytul: 'Pouring at the seaside.', tekst: 'A proper holiday, then. Wet rails mean longer braking, and the cow isn’t moving.'},
      {
        tytul: 'The penguins have been here since Tuesday.',
        tekst: 'It’s night, there’s a blizzard, and the train is on time. That last bit is fiction.'
      }
    ],
    obrazy: [
      'A steam train passes cherry blossom, a red gate and a pagoda as petals drift down',
      'A steam train in a savanna sandstorm, passing a lion with a do-not-disturb sign',
      'A steam train runs along a palm beach in pouring rain',
      'At night in a blizzard, penguins queue at a halt as a lit-up train goes by'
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
  imperium: {
    konto: 'In the bank',
    kroki: [
      {tytul: 'Oh, and a small extra.', tekst: 'You can build a city. You start with some grass and a cow.'},
      {tytul: 'You put up a shack.', tekst: 'It only leaks when it rains.'},
      {tytul: 'It turns into a village.', tekst: 'Now there’s a track, a handcar and a neighbour who’d have done it differently.'},
      {tytul: 'Then a town.', tekst: 'Tenements, a market, the first traffic jam. The shack stays. It’s listed.'},
      {
        tytul: 'Fine, it’s SimCity.',
        tekst: 'A small extra to go with the barrier. Trains run under the Eyeful Tower, so we’re still on topic.'
      }
    ],
    obrazy: [
      'An empty meadow with a for-sale sign, a stork and a cow',
      'A tar-paper shack, three beehives and a goat on a rock',
      'A village by the railway with the same shack in the middle',
      'A town of tenements, a steam train, and still the same shack',
      'A city at dusk with a train passing under the Eyeful Tower'
    ]
  },
  port: {
    tytul: 'Boats and clothes, too.',
    tekst: `${ILE.statki} boats and ${ILE.ubrania} garments. Nobody asked.`,
    obraz: 'Someone on the bow of the Titanick in harbour, arms spread wide',
    statek: 'Boat',
    wybierzStatek: 'Pick a boat',
    statki: {
      tratwa: 'Raft',
      zkw: 'Rail boat',
      perlowka: 'Pirates',
      titanik: 'Titanick',
      zakleszczony: 'Ever Stuck',
      lodolamacz: 'Icebreaker'
    },
    stroj: 'Outfit',
    wybierzStroj: 'Pick an outfit',
    stroje: {jaskinia: 'Mammoth', szlaban: 'Barrier', parowoz: 'Steam engine'},
    los: 'Shuffle'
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
        `Yes, you can play free for as long as you like, and up to level ${BILET_OD - 1} every shop is open. After that, ${ILE_NA_BILET} of the ${W_KATALOGU} things on sale need a Monthly Pass (${CENA.en}), which also switches off the adverts. No goal or mission ever needs it, and it only renews by itself if you choose that. Sold separately: a banner with your own picture (${cena('baner', 'eur', 'en-GB')} or ${cena('baner', 'usd', 'en-GB')} a month) and switching the adverts off for good (${cena('bez-reklam', 'eur', 'en-GB')} or ${cena('bez-reklam', 'usd', 'en-GB')}).`,
        'kasa'
      ],
      [
        'Are there adverts?',
        `Now and then one, and only when you’re waiting anyway, say at a barrier. There are none in your first ${PRZERWA} minutes of play, and Google’s ads stay off until you agree to them. The Monthly Pass turns them all off, and you can also switch them off once and for all.`,
        'kasa'
      ],
      [
        'Do I need to download anything or sign up?',
        'Neither. Click “Play” and you’re standing in a field. An account with an e-mail and password, Google or Facebook only matters once your character has to survive a browser clear-out or follow you to another device.',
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
        'What does “Wykolejka” mean?',
        'It’s a Polish pun on a little train (“kolejka”) and coming off the rails. Say “vih-ko-LAY-ka”. You’re also allowed to smash through the barriers here, and many carry a yellow sign asking you to. Drivers take that very seriously.'
      ]
    ],
    wiecej: 'The rest of the answers are in the wiki'
  },
  final: {
    tytul: 'All clear.',
    tekst: 'The barrier’s up and there’s a cave going spare.',
    przycisk: 'Play free',
    obraz: 'A level crossing just before dawn: the barrier is up, a city stands all around, and someone waves by the sign'
  }
}

export const TRESC: Readonly<Record<LangId, Tresc>> = {en: EN, pl: PL}

const budynek = (id: string): number => BUILDINGS.get(id)!.price ?? 0
/** Tyle dają razem wszystkie cele od pustych kieszeni do pierwszych pasażerów */
const NA_START = GOALS.slice(0, GOALS.findIndex(g => g.id === 'pasazerowie') + 1).reduce((suma, g) => suma + g.reward, START_MONEY)
/** Konto w każdym kroku od trawnika do metropolii, z cennika gry: najpierw nagrody za cele, potem ceny tego, co właśnie wyrosło */
export const KONTO = [START_MONEY, NA_START, 12_000, budynek('ratuszwielki'), budynek('ajfel')] as const
