import {BILET_OD, CENA_BILETU, ILE_NA_BILET} from '../../shared/bilet.ts'
import {kwotaTekstem} from '../../shared/ceny.ts'
import type {LangId} from '../../shared/i18n/jezyki.ts'
import {DO_PROGU, SZYBSZE, W_KATALOGU} from '../baza/bilet.ts'
import {OKAZY} from '../klient/bilet/okazy.ts'

/** Cena tak, jak czyta ją ktoś z danego języka: po polsku w złotych, po angielsku w euro i dolarach */
export const CENA: Readonly<Record<LangId, string>> = {
  pl: kwotaTekstem(CENA_BILETU.pln, 'pln', 'pl-PL'),
  en: `${kwotaTekstem(CENA_BILETU.eur, 'eur', 'en-GB')} or ${kwotaTekstem(CENA_BILETU.usd, 'usd', 'en-GB')}`
}

interface Odmiana {
  nazwa: string
  punkty: readonly string[]
}
interface Tresc {
  hero: {
    kasa: string
    tytul: string
    tekst: string
    za: string
    /** Rubryki na bilecie: nazwa i wpis */
    rubryki: readonly (readonly [string, string])[]
    pieczatka: readonly [string, string]
    przewijaj: string
    obraz: string
  }
  /** Napis na przycisku: gdy kasa działa i gdy jeszcze nie */
  kup: string
  kupNiedlugo: string
  sklad: {wagon: string; od: string; zGry: string; baza: string; obroc: string; karnet: string}
  koniecSkladu: {tytul: string; tekst: string; przycisk: string; obraz: string}
  rozklad: {tytul: string; tekst: string; poziom: string; bilet: string; wolne: string; uwaga: string; dopisek: string}
  perony: {
    tytul: string
    tekst: string
    tor: string
    peron: string
    wolne: Odmiana
    bilet: Odmiana
  }
  kasa: {tytul: string; tekst: string; za: string; odmiany: readonly [Odmiana, Odmiana]; konto: string}
  zostaje: {tytul: string; tekst: string; dopisek: string; obraz: string}
  kod: {tytul: string; tekst: string; kupon: string}
  pytania: {tytul: string; lista: readonly (readonly [pytanie: string, odpowiedz: string, dopisek?: 'konta'])[]; regulamin: string}
  final: {tytul: string; tekst: string; przycisk: string}
}

const PRZED = BILET_OD - 1

const PL: Tresc = {
  hero: {
    kasa: 'Kolej Wykolejka, kasa nr 1',
    tytul: 'Bilet miesięczny',
    tekst: `Gra zostaje za darmo. Bilet dokłada ${ILE_NA_BILET} największych okazów i wyłącza reklamy.`,
    za: 'za miesiąc',
    rubryki: [
      ['Relacja', `poziom ${BILET_OD} – Burdż Halina`],
      ['Ulga', '100% na reklamy'],
      ['Kontroler', 'pan Zenek']
    ],
    pieczatka: ['Sprawdzono', 'gapa nie jedzie'],
    przewijaj: 'Przewijaj, skład jedzie',
    obraz:
      'Zmierzch na przejeździe. Za zamkniętym szlabanem jadą wagony z lotniskowcem, wieżowcem i rakietą, a pan Zenek czeka w czerwonym maluchu.'
  },
  kup: 'Kup w grze',
  kupNiedlugo: 'Zagraj za darmo',
  sklad: {
    wagon: 'Wagon',
    od: 'od poziomu',
    zGry: 'z gry',
    baza: 'Zobacz w bazie',
    obroc: 'Złap i obróć',
    karnet: 'Wagony ze składu z okazami'
  },
  koniecSkladu: {
    tytul: `To było ${OKAZY.length} z ${ILE_NA_BILET}.`,
    tekst: 'Szlaban w górze, pan Zenek wraca do domu. Reszta wisi na rozkładzie, razem z tym, co dostajesz bez biletu.',
    przycisk: 'Pokaż rozkład',
    obraz: 'Pusty tor i podniesione szlabany, czerwony maluch rusza przez przejazd do miasteczka'
  },
  rozklad: {
    tytul: `Odjazdy od poziomu ${BILET_OD}`,
    tekst: `Do poziomu ${PRZED} sklepy są otwarte dla wszystkich. Dalej część okazów jest na bilet, ale na każdym poziomie czeka też coś za darmo.`,
    poziom: 'Poziom',
    bilet: 'Z biletem',
    wolne: 'Za darmo',
    uwaga: 'Uwaga: Ever Zakleszczony odjedzie, kiedy się odklei.',
    dopisek: 'Za każdy okaz i tak płacisz złotówkami zarobionymi w grze. Bilet otwiera sklep, a nie portfel.'
  },
  perony: {
    tytul: `${W_KATALOGU} rzeczy, ${ILE_NA_BILET} na bilet.`,
    tekst: 'Każdy podkład na tym torze to jedna rzecz ze sklepów w grze. Żółte są na bilet.',
    tor: `Tor z ${W_KATALOGU} podkładów, z których ${ILE_NA_BILET} ostatnich jest żółtych`,
    peron: 'Peron',
    wolne: {
      nazwa: 'Za darmo',
      punkty: [
        `Wszystko do poziomu ${PRZED}: ${DO_PROGU} rzeczy`,
        'Wszystkie tory, drogi, mosty i semafory',
        `Coś nowego na każdym poziomie od ${BILET_OD}, z Wieżą Ajfla włącznie`,
        'Wspólna mapa, zlecenia, handel i czat',
        'Czasem jedna reklama, gdy i tak czekasz'
      ]
    },
    bilet: {
      nazwa: 'Z biletem',
      punkty: [
        'Wszystko z peronu pierwszego',
        `${ILE_NA_BILET} okazów: cuda świata, wieżowce, okręty, auta, pociągi, wagony i tramwaje`,
        'Zero reklam, dopóki bilet jest ważny',
        'Znaczek biletu przy twoim imieniu',
        'Półtora raza więcej miejsca na drobiazgi'
      ]
    }
  },
  kasa: {
    tytul: 'Dwa bilety, jedna cena.',
    tekst: 'Różnią się tylko tym, co dzieje się po miesiącu.',
    za: 'za miesiąc',
    odmiany: [
      {
        nazwa: 'Co miesiąc',
        punkty: [
          'Płacisz kartą',
          'Odnawia się sam',
          'Rezygnujesz w grze jednym przyciskiem',
          'Po rezygnacji działa do końca opłaconego miesiąca'
        ]
      },
      {
        nazwa: 'Na jeden miesiąc',
        punkty: ['BLIK, Przelewy24 albo karta', 'Nic się nie odnawia', 'Kończy się sam', 'Następny kupujesz, kiedy chcesz, albo wcale']
      }
    ],
    konto: 'Przed zakupem zakładasz w grze konto, żeby bilet nie zginął razem z historią przeglądarki.'
  },
  zostaje: {
    tytul: 'Bilet się kończy. Burdż stoi.',
    tekst:
      'Co już masz, zostaje twoje na zawsze. Budynki zarabiają, pociągi jeżdżą, statki pływają, a wszystko da się przestawić i naprawić.',
    dopisek: 'Bez biletu nie kupisz tylko następnych okazów z listy i wracają reklamy.',
    obraz: 'Nocne osiedle, nad którym świeci ogromna Burdż Halina'
  },
  kod: {
    tytul: 'Masz kod?',
    tekst: 'Wejdź do gry i wpisz go w panelu biletu. Nie musisz mieć konta, nic nie płacisz i nic się potem nie odnawia.',
    kupon: 'Kod na bilet'
  },
  pytania: {
    tytul: 'Pytania przy kasie',
    lista: [
      [
        'Po co płacić, skoro gra jest za darmo?',
        'Nie musisz. Wykolejkę robi jedna osoba, na jednym serwerze i bez pieniędzy z zewnątrz. Bilety, banery i reklamy to cały budżet tej kolei.'
      ],
      [
        'Czy to jest pay-to-win?',
        `Bilet nie daje pieniędzy, poziomów ani doświadczenia, a żaden cel i żadne zlecenie go nie wymaga. Daje więcej rzeczy do kupienia za złotówki z gry. Uczciwie: są wśród nich pociąg szybszy o ${SZYBSZE.pociag}% i auto szybsze o ${SZYBSZE.auto}% od najszybszych darmowych. Przed zamkniętym szlabanem wszyscy stoją tak samo.`
      ],
      [
        'Jak zrezygnować?',
        'W grze, w panelu biletu, jednym przyciskiem. Bilet działa do końca opłaconego miesiąca, a potem nic się już nie pobiera. Bilet na jeden miesiąc kończy się sam.'
      ],
      [
        'Czy mogę dostać zwrot?',
        'Tak, masz na to 14 dni od zakupu. W panelu biletu jest na to przycisk, a pieniądze wracają za dni, których już nie wykorzystasz.'
      ],
      [
        'Czy muszę mieć konto?',
        'Do grania nie. Do biletu tak, bo bilet musi wiedzieć, czyj jest. Wystarczy e-mail i hasło, Google albo Facebook.',
        'konta'
      ],
      [
        'Mam mniej niż 18 lat. Mogę kupić bilet?',
        'Najpierw zapytaj rodzica albo opiekuna. To prawdziwe pieniądze, a nie te znalezione w trawie.'
      ],
      [
        'Mam już wyłączone reklamy na zawsze. Co z nimi?',
        'Nadal są wyłączone, z biletem i bez niego. Bilet dokłada ci okazy, znaczek i miejsce na drobiazgi.'
      ],
      ['Czy coś darmowego trafi kiedyś na bilet?', 'Nie. Co raz było darmowe, zostaje darmowe. Na bilet mogą trafić tylko nowe okazy.']
    ],
    regulamin: 'Reszta drobnego druku jest w regulaminie'
  },
  final: {
    tytul: 'Najpierw zagraj.',
    tekst: `Okazy zaczynają się od poziomu ${BILET_OD}, a cała droga do niego jest za darmo. Kasa poczeka.`,
    przycisk: 'Graj za darmo'
  }
}

const EN: Tresc = {
  hero: {
    kasa: 'Wykolejka Railway, ticket office 1',
    tytul: 'Monthly Pass',
    tekst: `The game stays free. The pass adds the ${ILE_NA_BILET} biggest showpieces and switches off the adverts.`,
    za: 'a month',
    rubryki: [
      ['Route', `level ${BILET_OD} to the Burj Karen`],
      ['Discount', '100% off adverts'],
      ['Inspector', 'Mr Zenek']
    ],
    pieczatka: ['Inspected', 'no fare dodgers'],
    przewijaj: 'Scroll, the train’s moving',
    obraz:
      'Dusk at a level crossing. Behind the lowered barrier, wagons carry an aircraft carrier, a skyscraper and a rocket while Mr Zenek waits in his little red car.'
  },
  kup: 'Get it in the game',
  kupNiedlugo: 'Play free for now',
  sklad: {
    wagon: 'Wagon',
    od: 'from level',
    zGry: 'in-game',
    baza: 'See it in the database',
    obroc: 'Grab it and turn it',
    karnet: 'Wagons in the showpiece train'
  },
  koniecSkladu: {
    tytul: `That was ${OKAZY.length} of ${ILE_NA_BILET}.`,
    tekst: 'The barrier’s up and Mr Zenek can go home. The rest is on the departure board, next to everything you get without a pass.',
    przycisk: 'Show the board',
    obraz: 'An empty track and raised barriers as a small red car sets off over the crossing into town'
  },
  rozklad: {
    tytul: `Departures from level ${BILET_OD}`,
    tekst: `Up to level ${PRZED} every shop is open to everyone. After that some showpieces need a pass, but each level still has something free.`,
    poziom: 'Level',
    bilet: 'With a pass',
    wolne: 'Free',
    uwaga: 'Please note: the Ever Wedged will depart once it gets unwedged.',
    dopisek: 'You still pay for every showpiece with money earned in the game. The pass opens the shop, not your wallet.'
  },
  perony: {
    tytul: `${W_KATALOGU} things, ${ILE_NA_BILET} on the pass.`,
    tekst: 'Each sleeper on this track is one thing from the shops in the game. The yellow ones need a pass.',
    tor: `A track with ${W_KATALOGU} sleepers, the last ${ILE_NA_BILET} of them yellow`,
    peron: 'Platform',
    wolne: {
      nazwa: 'Free',
      punkty: [
        `Everything up to level ${PRZED}: ${DO_PROGU} things`,
        'All the tracks, roads, bridges and signals',
        `Something new on every level from ${BILET_OD} up, Eyeful Tower included`,
        'The shared map, odd jobs, trading and chat',
        'Now and then one advert, while you’re waiting anyway'
      ]
    },
    bilet: {
      nazwa: 'With a pass',
      punkty: [
        'Everything on platform one',
        `${ILE_NA_BILET} showpieces: world wonders, skyscrapers, warships, cars, trains, wagons and trams`,
        'No adverts for as long as the pass is valid',
        'A ticket badge next to your name',
        'One and a half times the room for knick-knacks'
      ]
    }
  },
  kasa: {
    tytul: 'Two tickets, one price.',
    tekst: 'The only difference is what happens when the month is up.',
    za: 'a month',
    odmiany: [
      {
        nazwa: 'Every month',
        punkty: [
          'Pay by card',
          'Renews by itself',
          'Cancel in the game with one button',
          'Once cancelled, it runs to the end of the month you paid for'
        ]
      },
      {
        nazwa: 'Just one month',
        punkty: [
          'Pay by card, or BLIK and Przelewy24 in Poland',
          'Nothing renews',
          'Ends by itself',
          'Buy another whenever you like, or never'
        ]
      }
    ],
    konto: 'You open an account in the game first, so the pass doesn’t vanish along with your browser history.'
  },
  zostaje: {
    tytul: 'The pass ends. The Burj stays.',
    tekst:
      'Whatever you own is yours for good. Buildings keep earning, trains keep running, ships stay afloat, and you can still move and repair the lot.',
    dopisek: 'Without a pass you just can’t buy more showpieces from the list, and the adverts come back.',
    obraz: 'A quiet estate at night with the enormous Burj Karen glowing above it'
  },
  kod: {
    tytul: 'Got a code?',
    tekst: 'Open the game and type it into the pass panel. You don’t need an account, you pay nothing, and nothing renews afterwards.',
    kupon: 'Pass code'
  },
  pytania: {
    tytul: 'Asked at the ticket office',
    lista: [
      [
        'Why pay if the game is free?',
        'You don’t have to. Wykolejka is made by one person, on one server, with no outside money. Passes, banners and adverts are this railway’s entire budget.'
      ],
      [
        'Is it pay-to-win?',
        `The pass gives you no money, levels or experience, and no goal or mission ever needs it. It gives you more things to buy with money from the game. To be fair: they include a train that is ${SZYBSZE.pociag}% faster and a car that is ${SZYBSZE.auto}% faster than the quickest free ones. At a closed barrier everybody waits just the same.`
      ],
      [
        'How do I cancel?',
        'In the game, in the pass panel, with one button. The pass runs to the end of the month you paid for, and nothing more is charged. A single month ends by itself.'
      ],
      [
        'Can I get a refund?',
        'Yes, within 14 days of buying. There’s a button for it in the pass panel, and you get back the money for the days you won’t be using.'
      ],
      [
        'Do I need an account?',
        'Not to play. For the pass, yes, because it has to know whose it is. E-mail and a password, Google or Facebook will do.',
        'konta'
      ],
      ['I’m under 18. Can I buy it?', 'Ask a parent or guardian first. This is real money, not the kind you find in the grass.'],
      [
        'I’ve already switched adverts off for good. What about that?',
        'They stay off, with a pass or without one. The pass gives you the showpieces, the badge and the room for knick-knacks.'
      ],
      [
        'Will free things ever move to the pass?',
        'No. Once something has been free, it stays free. Only new showpieces can go on the pass.'
      ]
    ],
    regulamin: 'The rest of the small print is in the terms'
  },
  final: {
    tytul: 'Play first.',
    tekst: `The showpieces start at level ${BILET_OD}, and the whole way there is free. The ticket office can wait.`,
    przycisk: 'Play free'
  }
}

export const TRESC_BILETU: Readonly<Record<LangId, Tresc>> = {en: EN, pl: PL}
