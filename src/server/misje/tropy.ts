import {distance, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import type {Zwierz} from '../../shared/misje.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {type Okolica, nie} from './okolica.ts'
import {postac} from './postacie.ts'
import {gadaj, idz, type Krok, type Rodzaj, szukaj, wszedzie, zrob} from './rodzaj.ts'

/** Zwierzęta, ślady, noc i pogoda */

/** Zwierzę stoi w `skad` i idzie za graczem do `dokad` */
const prowadz = (
  typ: Zwierz,
  skad: {x: number; y: number},
  dokad: {x: number; y: number},
  text: Krok['text'],
  mowi?: Krok['mowi']
): Krok => ({
  co: 'prowadz',
  text,
  at: {x: dokad.x, y: dokad.y, r: 3.5},
  zwierz: {typ, x: skad.x, y: skad.y},
  ...(mowi && {mowi})
})

/** Ktoś idzie przez okolicę, a gracz za nim */
function sledz(
  o: Okolica,
  kto: 'bobr' | 'kontroler' | 'sasiad',
  /** Skąd patrzy gracz: trasa nie może wracać prosto na niego */
  gracz: Point,
  od: Point,
  text: Krok['text'],
  mowi: Krok['mowi']
): {krok: Krok; koniec: Point} {
  for (let i = 0; i < 5; i++) {
    const koniec = o.plener(20, 34, od)
    if (distance(koniec.x, koniec.y, gracz.x, gracz.y) < distance(od.x, od.y, gracz.x, gracz.y) + 8) continue
    const trasa = o.trasa(od, koniec)
    const rywal = postac(kto, od.x, od.y)
    if (trasa.length > 1)
      return {krok: {co: 'sledz', text, at: {...od, r: 14}, trasa, tempo: 1.7, rywal, wpadki: 0, ...(mowi && {mowi})}, koniec}
  }
  return nie()
}

const LAKA = (k: Terrain): boolean => k === Terrain.GRASS || k === Terrain.FIELD || k === Terrain.HILL
const GORKA = (k: Terrain): boolean => k === Terrain.HILL

export const TROPY = {
  krowa: {
    rodzina: 'zwierzaki',
    zrob: o => {
      const kto = o.osoba('gospodarz', 'wies')
      const krowa = o.plener(16, 34, kto)
      return {
        title: msg('Krowa na gigancie'),
        prosba: o.jedna(
          msg('Krowa wyszła po bułki i nie wróciła. Zabierz ją do domu. Lubi, jak się idzie powoli.'),
          msg('Mućka poszła zwiedzać świat. Doszła do pierwszej kępy trawy. Przyprowadzisz?')
        ),
        kto,
        kroki: [
          zrob(krowa, msg('Znajdź krowę'), msg('Zagadaj'), {
            mowi: msg('Muuu. To znaczy: „Dobrze, ale ja decyduję o tempie”.'),
            zwierz: {typ: 'krowa', ...krowa}
          }),
          prowadz('krowa', krowa, kto, msg('Odprowadź krowę do domu'))
        ],
        puenta: o.jedna(msg('Krowa w domu. Bułek nie kupiła.'), msg('Mućka mówi, że za granicą trawa taka sama, tylko droższa.')),
        trud: 2
      }
    }
  },

  koza: {
    rodzina: 'zwierzaki',
    gdy: o => o.przejazdy(0, o.R).length > 0,
    zrob: o => {
      const c = o.przejazdy(0, o.R)[0]!
      const koza = o.obok(c.x, c.y, 2) ?? nie()
      const kto = o.osoba('babcia', 'wies', 8, o.R, koza)
      return {
        title: msg('Koza na przejeździe'),
        prosba: o.jedna(
          msg('Koza znowu poszła na tory. Kłóci się tam z pociągami i zwykle wygrywa.'),
          msg('Zabierz kozę z przejazdu, zanim zje rozkład jazdy. Poprzedni już zjadła.')
        ),
        kto,
        kroki: [
          {
            co: 'krzyk',
            text: msg('Idź na przejazd i krzyknij na kozę'),
            at: {...koza, r: 6},
            have: 0,
            need: 1,
            zwierz: {typ: 'koza', ...koza},
            mowi: msg('Meee! Koza przyjęła uwagi do wiadomości i odrzuciła wszystkie.')
          },
          prowadz('koza', koza, kto, msg('Zaprowadź kozę do domu'))
        ],
        puenta: o.jedna(msg('Koza w zagrodzie. Szlaban ma ślady zębów.'), msg('Pociągi odetchnęły. Koza planuje rewanż.')),
        trud: 3
      }
    }
  },

  kaczki: {
    rodzina: 'zwierzaki',
    zrob: o => {
      const {brzeg} = o.woda(o.R * 0.8)
      const kto = o.osoba('babcia', 'plener', 14, 32, brzeg)
      return {
        title: msg('Kaczki gęsiego'),
        prosba: o.jedna(
          msg('Kaczuszki chcą popływać, a mama poszła na kawę. Zaprowadź je nad wodę.'),
          msg('Pięć kaczek, jeden kierunek: woda. Idź przodem i udawaj, że wiesz dokąd.')
        ),
        kto,
        kroki: [
          prowadz('kaczki', kto, brzeg, msg('Zaprowadź kaczki nad wodę'), msg('Plusk, plusk, plusk, plusk. A piąta sprawdza łapką.'))
        ],
        puenta: o.jedna(msg('Wszystkie pływają. Jedna na plecach, ale to artystka.'), msg('Mama kaczka wróciła i pyta, kto im pozwolił.')),
        trud: 2
      }
    }
  },

  kura: {
    rodzina: 'zwierzaki',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('gospodyni', 'przydomu')
      const punkty = o.rozrzuc(4, kto, 5, 17)
      return {
        title: msg('Kura z ambicjami'),
        prosba: o.jedna(
          msg('Kura uciekła i mówi, że będzie struś. Złap ją, zanim ktoś jej uwierzy.'),
          msg('Złap kurę. Uprzedzam: biega jak sprinterka i patrzy jak komornik.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Złap kurę! Ucieka!'), msg('Łap!'), {
            kolejno: true,
            zwierz: {typ: 'kura', ...punkty[0]!},
            mowi: msg('Mam! Kura protestuje i żąda adwokata.')
          }),
          gadaj(kto, msg('Oddaj kurę'), msg('No i gdzie ten struś? W głowie ci się przewróciło, Grzebieniasta.'))
        ],
        puenta: o.jedna(msg('Kura wróciła na grzędę. Jajko zniosła z wrażenia.'), msg('Pogoń zakończona. Kura prosi o autograf.')),
        trud: 3
      }
    }
  },

  karma: {
    rodzina: 'zwierzaki',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('lesniczy', 'plener')
      const punkty = o.rozrzuc(4, kto, 8, 26, undefined, 6)
      return {
        title: msg('Stołówka leśna'),
        prosba: o.jedna(
          msg('Napełnij cztery karmniki. Dziki zostawiły opinię: „mało i bez chrzanu”.'),
          msg('Karmniki puste, a sarny patrzą. Umieją patrzeć, wierz mi.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Napełnij cztery karmniki'), msg('Nasyp'), {niesie: 'worek', stoi: 'karmnik'}),
          gadaj(kto, msg('Wróć do leśniczego'), msg('Słyszysz to chrupanie? Najpiękniejsza muzyka lasu.'))
        ],
        puenta: o.jedna(msg('Las najedzony. Jeden dzik prosi o rachunek.'), msg('Cztery gwiazdki w przewodniku dla saren.')),
        trud: 2
      }
    }
  },

  pszczoly: {
    rodzina: 'zwierzaki',
    gdy: o => o.pora !== 'zima',
    zrob: o => {
      const kto = o.osoba('pszczelarz', 'wies')
      const laka = o.plener(16, 34, kto, LAKA)
      return {
        title: msg('Czterdzieści tysięcy pasażerek'),
        prosba: o.jedna(
          msg('Zanieś ul na łąkę. Powoli. One czują strach, pośpiech i tanie perfumy.'),
          msg('Pszczoły chcą na wczasy. Idź spokojnie i nie rób min.')
        ),
        kto,
        kroki: [
          zrob(laka, msg('Zanieś ul na łąkę, bez biegania'), msg('Postaw ul'), {
            niesie: 'ul',
            warunek: 'spokojnie',
            mowi: msg('Bzzz. W wolnym tłumaczeniu: „Ładny widok, bierzemy”.')
          }),
          idz(kto, msg('Odejdź powoli i nie oglądaj się'), {mowi: msg('Nikt nie goni? To znaczy, że cię polubiły. Albo jeszcze liczą.')})
        ],
        puenta: o.jedna(
          msg('Będzie miód. Etykieta już jest: „Z widokiem”.'),
          msg('Pasażerki dojechały. Skarg czterdzieści tysięcy, wszystkie: bzz.')
        ),
        trud: 2
      }
    }
  },

  zaby: {
    rodzina: 'zwierzaki',
    gdy: o => o.pora !== 'zima',
    zrob: o => {
      const {brzeg} = o.woda(o.R * 0.8)
      const punkty = o.rozrzuc(4, brzeg, 6, 20)
      const kto = o.osoba('profesor', 'plener', 5, 16, brzeg)
      return {
        title: msg('Żaby proszą o podwózkę'),
        prosba: o.jedna(
          msg('Cztery żaby zabłądziły w trawie. Zanieś je do wody. Całować nie trzeba.'),
          msg('To badanie naukowe: ile żab zmieści się w wiadrze. Hipoteza: cztery.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Pozbieraj cztery żaby'), msg('Hop do wiadra'), {stoi: 'zaba', niesie: 'wiadro'}),
          zrob(brzeg, msg('Wypuść żaby do wody'), msg('Wypuść'), {niesie: 'wiadro', mowi: msg('Kum, kum, kum, plask. Czwarta trenuje.')})
        ],
        puenta: o.jedna(msg('Hipoteza potwierdzona. Nagroda naukowa w drodze, pieszo.'), msg('Żaby kumkają na twoją cześć. Do rana.')),
        trud: 2
      }
    }
  },

  gniazdo: {
    rodzina: 'zwierzaki',
    zrob: o => {
      const kto = o.osoba('lesniczy', 'plener')
      const punkty = o.rozrzuc(5, kto, 5, 22)
      const gniazdo = o.plener(6, 18, kto)
      return {
        title: msg('Deweloper bocian'),
        prosba: o.jedna(
          msg('Bocian buduje dom i zabrakło mu patyków. Kredytu nie dostał, bo ma czerwone nogi.'),
          msg('Pomóż bocianowi z gniazdem. Wymaga prostych patyków. Sam jest krzywy.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Zbierz pięć patyków'), msg('Weź patyk'), {stoi: 'patyki', niesie: 'patyki'}),
          zrob(gniazdo, msg('Zanieś patyki pod gniazdo'), msg('Podaj patyki'), {
            niesie: 'patyki',
            stoi: 'kopiec',
            mowi: msg('Kle, kle! Odbiór budynku bez uwag. Prawie.')
          })
        ],
        puenta: o.jedna(msg('Gniazdo z widokiem na staw. Sprzedane na pniu.'), msg('Bocian wprowadza się z meblami. Z jednym patykiem.')),
        trud: 2
      }
    }
  },

  bobr: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('detektyw', 'plener')
      const od = o.plener(10, 22, kto)
      const {krok} = sledz(
        o,
        'bobr',
        kto,
        od,
        msg('Śledź bobra i nie podchodź za blisko'),
        msg('Bóbr spotkał się z drugim bobrem. Wymienili się deskami. Wszystko jasne.')
      )
      return {
        title: msg('Podejrzany bóbr'),
        prosba: o.jedna(
          msg('Ten bóbr nosi ciemne okulary i deskę. Nikt uczciwy nie nosi jednego i drugiego. Idź za nim.'),
          msg('Śledź bobra. Nie za blisko, bo się obejrzy. Nie za daleko, bo ma nogi.')
        ),
        kto,
        kroki: [krok, gadaj(kto, msg('Zdaj raport detektywowi'), msg('Dwa bobry i deski? To się nazywa budowa. Zamykam akta.'))],
        puenta: o.jedna(msg('Sprawa rozwiązana: bóbr buduje altankę.'), msg('Bóbr oczyszczony z zarzutów. Okulary są od lekarza.')),
        trud: 4
      }
    }
  },

  skarb: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('kapitan', 'plener')
      const a = o.plener(10, 24, kto)
      const b = o.plener(12, 28, a)
      const c = o.plener(12, 28, b)
      return {
        title: msg('Trzy wskazówki i łopata'),
        prosba: o.jedna(
          msg('Mapę skarbu zjadła mewa. Zostały trzy wskazówki i ja, z jednym okiem do mapy.'),
          msg('Zakopałem skarb i zapomniałem gdzie. Na szczęście zostawiłem sobie wskazówki. Bardzo mądre.')
        ),
        kto,
        kroki: [
          szukaj(o, a, 8, msg('Znajdź pierwszą wskazówkę w kole'), msg('Podnieś kartkę'), {
            stoi: 'lupa',
            mowi: msg('Kartka: „Zimno. Skarb jest tam, gdzie go nie ma tutaj”.')
          }),
          szukaj(o, b, 8, msg('Znajdź drugą wskazówkę'), msg('Podnieś kartkę'), {
            stoi: 'lupa',
            mowi: msg('Kartka: „Cieplej. Kup mleko”. To chyba druga strona.')
          }),
          szukaj(o, c, 7, msg('Kop tam, gdzie ziemia jest świeża'), msg('Kop'), {
            stoi: 'kopiec',
            need: 3,
            mowi: msg('Skrzynia! W środku łopata i kartka: „Oddać kapitanowi”.')
          })
        ],
        puenta: o.jedna(
          msg('Prawdziwym skarbem była łopata. Kapitan szukał jej od lat.'),
          msg('Skarb odnaleziony. Kapitan już go gdzieś zakopał.')
        ),
        trud: 4
      }
    }
  },

  slady: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('gospodyni', 'wies')
      const punkty = [o.plener(5, 11, kto)]
      for (let i = 0; i < 4; i++) punkty.push(o.plener(6, 12, punkty.at(-1)))
      const zlodziej = o.osoba('sasiad', 'plener', 5, 11, punkty.at(-1))
      return {
        title: msg('Kto zjadł sernik'),
        prosba: o.jedna(
          msg('Ktoś zjadł sernik z parapetu i poszedł w pole. Zostawił okruchy i stopy. Idź po śladach.'),
          msg('Sernik zniknął. Zostały ślady butów, numer czterdzieści trzy, lewy krzywy.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Idź po śladach'), msg('Obejrzyj ślad'), {kolejno: true, stoi: 'slad'}),
          gadaj(zlodziej, msg('Przesłuchaj podejrzanego'), msg('Ja? Sernik? Mmmf. To znaczy: nie. Dobry był, podobno.')),
          gadaj(kto, msg('Powiedz, kto to był'), msg('Wiedziałam! Ożenię go z córką. Tak chwalić sernik umie tylko zięć.'))
        ],
        puenta: o.jedna(msg('Sprawiedliwość wymierzona. Kara: zmywanie do świąt.'), msg('Winny przyznał się i poprosił o przepis.')),
        trud: 2
      }
    }
  },

  podejrzani: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('detektyw', 'wies')
      const [a, b, c] = o.progi(3, kto, 32, 4).map((q, i) => postac((['sasiadka', 'gospodarz', 'muzyk'] as const)[i]!, q.x, q.y))
      return {
        title: msg('Zniknięcie krasnala'),
        prosba: o.jedna(
          msg('Z ogródka zniknął krasnal. Trzech świadków, trzy wersje, zero krasnala. Pogadaj z każdym.'),
          msg('Przesłuchaj świadków. Zadawaj krótkie pytania. Kiwaj głową. To połowa tej pracy.')
        ),
        kto,
        kroki: [
          {
            ...wszedzie(
              [
                {x: a!.x, y: a!.y, kto: a!, mowi: msg('Widziałam! Krasnal wyszedł sam. Z walizką.')},
                {x: b!.x, y: b!.y, kto: b!, mowi: msg('Krasnal? To był mój szwagier. Niski, ale szwagier.')},
                {x: c!.x, y: c!.y, kto: c!, mowi: msg('Dobra, ja go wziąłem. Śpiewa u mnie w chórze. Basem.')}
              ],
              msg('Przesłuchaj trzech świadków'),
              msg('Zapytaj')
            )
          },
          gadaj(kto, msg('Zdaj raport'), msg('Bas, mówisz? To zmienia wszystko. Krasnal zostaje w chórze.'))
        ],
        puenta: o.jedna(
          msg('Koncert w sobotę. Solista metr dwadzieścia, z gipsu.'),
          msg('Akta zamknięte. Krasnal otworzył się na muzykę.')
        ),
        trud: 2
      }
    }
  },

  podsluch: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('dziennikarka', 'wies')
      const [okno] = o.progi(1, kto, 34, 8)
      return {
        title: msg('Pod oknem'),
        prosba: o.jedna(
          msg('Za tym oknem coś knują. Postój pod nim chwilę i słuchaj. Ja mam za głośne buty.'),
          msg('Potrzebuję tematu na pierwszą stronę. Stań pod oknem i udawaj krzak.')
        ),
        kto,
        kroki: [
          {
            co: 'czekaj',
            text: msg('Postój cicho pod oknem'),
            at: {x: okno!.x, y: okno!.y, r: 2.6},
            trwa: 12_000,
            mowi: msg('Zza okna: „Dolej wody do rosołu, bo jeszcze ktoś przyjdzie”.')
          },
          gadaj(kto, msg('Powtórz, co było słychać'), msg('Woda w rosole?! Dajemy na jedynkę. I na dwójkę.'))
        ],
        puenta: o.jedna(msg('Gazeta rozeszła się w godzinę. Rosół też.'), msg('Afera rosołowa zatacza kręgi. Tłuste.')),
        trud: 2
      }
    }
  },

  rozdzka: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('dziadek', 'plener')
      const gdzie = o.plener(9, 24, kto, LAKA)
      return {
        title: msg('Studnia na czuja'),
        prosba: o.jedna(
          msg('Gdzieś tu jest woda pod ziemią. Czuję ją w kolanie. Idź i poczuj ją też.'),
          msg('Znajdź miejsce na studnię. Jak się zrobi gorąco, to znaczy, że ciepło.')
        ),
        kto,
        kroki: [
          szukaj(o, gdzie, 10, msg('Znajdź żyłę wodną w kole'), msg('Tupnij'), {
            stoi: 'kopiec',
            mowi: msg('Zabulgotało! Albo to brzuch. Wbijamy patyk.')
          }),
          gadaj(kto, msg('Powiedz dziadkowi, gdzie kopać'), msg('Tam? Tam to ja kopałem w 1971. No nic, kopiemy głębiej.'))
        ],
        puenta: o.jedna(
          msg('Woda jest. Kolano dziadka przechodzi na emeryturę.'),
          msg('Studnia gotowa. Wrzucono pierwszy grosz i pierwszy kapeć.')
        ),
        trud: 3
      }
    }
  },

  echo: {
    rodzina: 'tropiciel',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('profesor', 'plener')
      const punkty = o.rozrzuc(3, kto, 10, 30, undefined, 8)
      return {
        title: msg('Zaginione echo'),
        prosba: o.jedna(
          msg('Echo wyjechało bez wymeldowania. Pokrzycz w trzech miejscach i sprawdź, czy ktoś odpowie.'),
          msg('Badam echo. Moje własne przestało się do mnie odzywać. Pokrzyczysz za mnie?')
        ),
        kto,
        kroki: [
          {
            co: 'krzyk',
            text: msg('Krzyknij w trzech miejscach'),
            punkty,
            at: {x: kto.x, y: kto.y, r: 34},
            have: 0,
            need: 3,
            stoi: 'pacholek',
            mowi: msg('Echo odpowiedziało: „Zaraz wracam!”')
          },
          gadaj(kto, msg('Wróć do profesora'), msg('„Zaraz wracam”? Klasyczne. Tak samo mówił listonosz.'))
        ],
        puenta: o.jedna(msg('Echo wróciło. Teraz ma ostatnie słowo. Słowo. Słowo.'), msg('Badanie udane. Udane. Udane.')),
        trud: 2
      }
    }
  },

  // --- Noc i przyroda ---

  cud: {
    rodzina: 'przyroda',
    zrob: o => {
      const {name, at} = o.cud()
      const kto = o.osoba('dziennikarka', 'plener')
      return {
        title: msg('Pocztówka: {cud}', {cud: name}),
        prosba: o.jedna(
          msg('Potrzebne zdjęcie cudu natury na pocztówki. Kciuk na obiektywie to nie cud.'),
          msg('Zrób zdjęcie, zanim zrobią je turyści. Oni zawsze ucinają czubek.')
        ),
        kto,
        kroki: [
          zrob(at, msg('Zrób zdjęcie. Cel: {cud}', {cud: name}), msg('Pstryk'), {
            niesie: 'aparat',
            r: 5,
            mowi: msg('Pstryk! Cud wyszedł. Nawet nie mrugnął.')
          }),
          gadaj(kto, msg('Oddaj aparat'), msg('Ostre! A ten palec w rogu nazwiemy „artystycznym”.'), {niesie: 'aparat'})
        ],
        puenta: o.jedna(msg('Pocztówki rozeszły się w dzień. Połowa bez znaczków.'), msg('Cud natury ma teraz własny magnes na lodówkę.')),
        trud: 1
      }
    }
  },

  patrol: {
    rodzina: 'przyroda',
    gdy: o => o.noc,
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const punkty = o.progi(4, kto, 34, 5)
      return {
        title: msg('Nocny patrol'),
        prosba: o.jedna(
          msg('Straż nocna śpi, bo to noc. Obejdź cztery domy z latarką i sprawdź, czy wszystko straszy jak należy.'),
          msg('Przejdź się z latarką i poświeć w cztery kąty. Jak coś szeleści, to pewnie ja.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Poświeć w czterech miejscach'), msg('Poświeć'), {niesie: 'latarka'}),
          gadaj(kto, msg('Zamelduj, że spokój'), msg('Spokój? To najgorsze, co może być w nocy. Dziękuję, nie zasnę.'))
        ],
        puenta: o.jedna(
          msg('Wieś śpi bezpiecznie. Chrapie w trzech tonacjach.'),
          msg('Patrol zakończony. Podejrzany szelest okazał się kanapką.')
        ),
        trud: 2
      }
    }
  },

  gwiazdy: {
    rodzina: 'przyroda',
    gdy: o => o.noc,
    zrob: o => {
      const kto = o.osoba('astronom', 'plener')
      const polana = o.plener(12, 34, kto, k => LAKA(k) || GORKA(k))
      return {
        title: msg('Licz do stu miliardów'),
        prosba: o.jedna(
          msg('Policz gwiazdy. Doszedłem do ośmiu i zasnąłem. Weź lepszą polanę.'),
          msg('Usiądź na polanie i popatrz w górę. Jak spadnie gwiazda, udawaj, że to nie ty.')
        ),
        kto,
        kroki: [
          {co: 'gest', text: msg('Usiądź na polanie'), at: {...polana, r: 5}, gesty: ['siada'], have: 0, need: 1},
          {
            co: 'czekaj',
            text: msg('Policz gwiazdy'),
            at: {...polana, r: 5},
            trwa: 15_000,
            mowi: msg('Dwieście jeden, dwieście dwa… to był samolot. Od nowa.')
          },
          gadaj(kto, msg('Podaj wynik astronomowi'), msg('Dużo? Zapisuję: „dużo”. Nauka idzie do przodu.'))
        ],
        puenta: o.jedna(
          msg('Nowa gwiazda nazwana twoim imieniem. Jest mała, ale mruga.'),
          msg('Wszechświat policzony w przybliżeniu. Zgadza się.')
        ),
        trud: 2
      }
    }
  },

  parasol: {
    rodzina: 'przyroda',
    gdy: o => o.pada,
    zrob: o => {
      const kto = o.osoba('gospodyni', 'wies')
      const do_ = o.osoba('muzyk', 'plener', 14, 36, kto)
      return {
        title: msg('Parasol na sygnale'),
        prosba: o.jedna(
          msg('Leje, a mój mąż stoi w polu z akordeonem. Akordeon rośnie. Leć z parasolem!'),
          msg('Zanieś parasol, zanim akordeon nabierze wody. Mąż już nabrał.')
        ),
        kto,
        kroki: [
          gadaj(do_, msg('Biegnij z parasolem'), msg('Najpierw akordeon! Ja jestem wodoodporny, mam wąsy.'), {
            niesie: 'parasol',
            naCzas: 1.8
          })
        ],
        puenta: o.jedna(msg('Akordeon suchy. Gra tylko trochę pod wodą.'), msg('Mąż wrócił, akordeon wrócił, parasol poszedł na spacer.')),
        trud: 2
      }
    }
  },

  balwan: {
    rodzina: 'przyroda',
    gdy: o => o.snieg,
    zrob: o => {
      const kto = o.osoba('artystka', 'plener')
      const plac = o.plener(5, 12, kto)
      const punkty = o.rozrzuc(3, plac, 5, 18)
      return {
        title: msg('Bałwan z wyższym wykształceniem'),
        prosba: o.jedna(
          msg('Lepimy bałwana, który ma coś do powiedzenia. Przynieś trzy porządne kule.'),
          msg('Trzy kule śniegu i będzie dzieło. Dwie i będzie jajko.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Utocz trzy kule śniegu'), msg('Tocz'), {stoi: 'kopiec'}),
          zrob(plac, msg('Ulep bałwana'), msg('Lep'), {
            need: 4,
            stoi: 'balwan',
            mowi: msg('Marchewka na miejscu. Bałwan patrzy z wyrzutem. Udał się!')
          }),
          {co: 'gest', text: msg('Zasalutuj bałwanowi'), at: {...plac, r: 6}, gesty: ['salutuje'], have: 0, need: 1}
        ],
        puenta: o.jedna(msg('Bałwan stoi. Do wiosny ma etat.'), msg('Krytycy piszą: „chłodny, ale szczery”.')),
        trud: 3
      }
    }
  },

  ognisko: {
    rodzina: 'przyroda',
    gdy: o => o.godzina > 18 || o.godzina < 3,
    zrob: o => {
      const kto = o.osoba('lesniczy', 'plener')
      const plac = o.plener(5, 14, kto)
      const punkty = o.rozrzuc(3, plac, 6, 20)
      return {
        title: msg('Ognisko z planem B'),
        prosba: o.jedna(
          msg('Mam kiełbasę, mam kijek, nie mam ognia. Nazbieraj chrustu, a ja pilnuję kiełbasy.'),
          msg('Rozpalisz ognisko? Tylko legalnie. Leśniczym jestem ja, więc pozwalam.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Nazbieraj chrustu'), msg('Weź chrust'), {stoi: 'patyki', niesie: 'patyki'}),
          zrob(plac, msg('Rozpal ognisko'), msg('Rozpal'), {
            need: 2,
            stoi: 'ognisko',
            niesie: 'patyki',
            mowi: msg('Trzask! Pali się. Za trzecim razem, ale kto by liczył.')
          }),
          {co: 'gest', text: msg('Usiądź przy ogniu'), at: {...plac, r: 5}, gesty: ['siada'], have: 0, need: 1, stoi: 'ognisko'}
        ],
        puenta: o.jedna(
          msg('Kiełbasa z zewnątrz czarna, w środku zimna. Idealna.'),
          msg('Zaśpiewano wszystkie zwrotki, nawet te zmyślone.')
        ),
        trud: 3
      }
    }
  },

  cisza: {
    rodzina: 'przyroda',
    start: true,
    zrob: o => {
      const kto = o.osoba('muzyk', 'plener')
      const las = o.las(6, 30, kto)
      return {
        title: msg('Nagranie ciszy'),
        prosba: o.jedna(
          msg('Nagrywam ciszę na nową płytę. Postój w lesie i nic nie rób. Umiesz? Bo mój zespół nie.'),
          msg('Idź do lasu i pomilcz kwadrans. Dobrze, kwadransik. Kilkanaście sekund.')
        ),
        kto,
        kroki: [
          {
            co: 'czekaj',
            text: msg('Postój w lesie i pomilcz'),
            at: {...las, r: 4},
            trwa: 14_000,
            mowi: msg('Dzięcioł wszedł w trzecim takcie. Zostaje na płycie.')
          },
          gadaj(kto, msg('Wróć z nagraniem'), msg('Słyszę wszystko! To znaczy: nic. To znaczy: arcydzieło.'))
        ],
        puenta: o.jedna(msg('Płyta „Cicho” na pierwszym miejscu. Puszczają ją w bibliotekach.'), msg('Nagranie udane. Bisów nie słychać.')),
        trud: 1
      }
    }
  },

  widok: {
    rodzina: 'przyroda',
    zrob: o => {
      const gorka = o.plener(10, o.R, o, GORKA)
      const kto = o.osoba('turystka', 'plener', 10, 34, gorka)
      return {
        title: msg('Szczyt możliwości'),
        prosba: o.jedna(
          msg('Wejdź na tamtą górkę i pomachaj. Ja zostanę z plecakiem. Ktoś musi.'),
          msg('Zdobądź szczyt w moim imieniu. Mam buty do gór, ale nie mam gór w nogach.')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Wejdź na wzgórze i pomachaj'),
            at: {...gorka, r: 4},
            gesty: ['macha'],
            have: 0,
            need: 1,
            stoi: 'meta',
            mowi: msg('Widok po horyzont. W dole ktoś macha kanapką.')
          },
          gadaj(kto, msg('Zejdź i opowiedz'), msg('To nasza wspólna góra! Moja w sensie duchowym.'))
        ],
        puenta: o.jedna(msg('Wpis do księgi szczytów: „Byłam, widziałam z dołu”.'), msg('Góra zdobyta. Kanapka też.')),
        trud: 1
      }
    }
  }
} as const satisfies Record<string, Rodzaj>
