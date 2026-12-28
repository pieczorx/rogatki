import {distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {nie} from './okolica.ts'
import {gadaj, idz, type Rodzaj, szukaj, wszedzie, zrob} from './rodzaj.ts'

/** Życie towarzyskie, także we dwoje, i drobne remonty */

export const LUDZIE = {
  kalambury: {
    rodzina: 'towarzyskie',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('artystka', 'przydomu')
      const gesty = o.jedna(
        ['macha', 'tanczy', 'siada', 'smieje'] as const,
        ['salutuje', 'placze', 'smieje', 'tanczy'] as const,
        ['kibicuje', 'siada', 'spi', 'macha'] as const
      )
      return {
        title: msg('Lustro z charakterem'),
        prosba: o.jedna(
          msg('Szukam kogoś, kto powtórzy moje ruchy. Lustro się zwolniło, bo miało dość.'),
          msg('Gram w kalambury sama ze sobą i ciągle przegrywam. Powtarzaj za mną!')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Naśladuj gesty artystki'),
            at: {x: kto.x, y: kto.y, r: 6},
            kto,
            gesty: [...gesty],
            have: 0,
            need: 4,
            mowi: msg('Co do joty! Hasło brzmiało: „kolejka u dentysty”.')
          }
        ],
        puenta: o.jedna(msg('Lustro wróciło i prosi o przebaczenie.'), msg('Brawa! Bije je jedna osoba, ale oburącz.')),
        trud: 2
      }
    }
  },

  potancowka: {
    rodzina: 'towarzyskie',
    zrob: o => {
      const kto = o.osoba('muzyk', 'wies')
      const punkty = o.rozrzuc(3, kto, 6, 22)
      return {
        title: msg('Potańcówka objazdowa'),
        prosba: o.jedna(
          msg('Nikt nie tańczy, bo każdy czeka, aż zacznie ktoś inny. Zostań kimś innym. W trzech miejscach.'),
          msg('Zatańcz w trzech miejscach, a ja będę grał głośniej, niż umiem.')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Zatańcz w trzech miejscach'),
            at: {x: kto.x, y: kto.y, r: 26},
            punkty,
            gesty: ['tanczy'],
            have: 0,
            need: 3,
            stoi: 'plakat',
            mowi: msg('Ruszyło! Nawet płot się kiwa.')
          }
        ],
        puenta: o.jedna(msg('Tańczy cała wieś. Sołtys prosi o wolny kawałek.'), msg('Zabawa do rana. Rano był o dwudziestej drugiej.')),
        trud: 2
      }
    }
  },

  smutas: {
    rodzina: 'towarzyskie',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('sasiadka', 'przydomu')
      const smutny = o.osoba('sasiad', 'plener', 8, 28, kto)
      return {
        title: msg('Sąsiad w minorze'),
        prosba: o.jedna(
          msg('Sąsiad siedzi i wzdycha, aż firanki latają. Rozśmiesz go, bo mi wywieje pranie.'),
          msg('Jego drużyna spadła z ligi. Nie wiem której, ale spadła. Pociesz go jakoś.')
        ),
        kto,
        kroki: [
          gadaj(smutny, msg('Znajdź smutnego sąsiada'), msg('Ech. Nawet kanapka spadła masłem do dołu. Dwa razy.')),
          {
            co: 'gest',
            text: msg('Pociesz go: popłacz, potańcz, pośmiej się'),
            at: {x: smutny.x, y: smutny.y, r: 6},
            kto: smutny,
            gesty: ['placze', 'tanczy', 'smieje'],
            have: 0,
            need: 3,
            mowi: msg('Hi, hi. Dobra, przestań, bo mam poważną minę do utrzymania.')
          },
          gadaj(kto, msg('Wróć do sąsiadki'), msg('Firanki wiszą spokojnie. Znaczy: wyzdrowiał.'))
        ],
        puenta: o.jedna(msg('Sąsiad się uśmiechnął. Zdjęcie do gazety.'), msg('Humor wrócił. Drużyna nie, ale humor tak.')),
        trud: 2
      }
    }
  },

  petycja: {
    rodzina: 'towarzyskie',
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const role = ['babcia', 'sasiad', 'gospodyni', 'dziadek', 'muzyk'] as const
      const mowi = [
        msg('Podpisuję! A przeciw czemu?'),
        msg('Mogę podpisać dwa razy? Mam dwa długopisy.'),
        msg('Czytać nie będę, ufam pieczątkom.'),
        msg('Podpisałem krzyżykiem. Artystycznym.'),
        msg('Podpis złożony. Autografu nie daję, no dobra, daję.')
      ]
      const osoby = role.map(rola => o.osoba(rola, 'wies', 2, 32, kto))
      return {
        title: msg('Petycja o dłuższą niedzielę'),
        prosba: o.jedna(
          msg('Zbieramy podpisy, żeby niedziela trwała dwa dni. Pięć osób i wysyłamy do kalendarza.'),
          msg('Pięć podpisów i poniedziałek przechodzi do historii. Dasz radę?')
        ),
        kto,
        kroki: [
          wszedzie(
            osoby.map((q, i) => ({x: q.x, y: q.y, kto: q, mowi: mowi[i]!})),
            msg('Zbierz pięć podpisów'),
            msg('Podsuń długopis'),
            {niesie: 'listy'}
          ),
          gadaj(kto, msg('Zanieś petycję sołtysowi'), msg('Pięć podpisów, w tym jeden kota. Wysyłamy!'), {niesie: 'listy'})
        ],
        puenta: o.jedna(msg('Odpowiedź: „Rozpatrzymy w poniedziałek”.'), msg('Niedziela wydłużona o minutę. Pierwszy krok!')),
        trud: 2
      }
    }
  },

  serenada: {
    rodzina: 'towarzyskie',
    gdy: o => o.godzina > 18.5 || o.godzina < 3,
    zrob: o => {
      const kto = o.osoba('narzeczony', 'wies')
      const [okno] = o.progi(1, kto, 30, 8)
      return {
        title: msg('Serenada z playbacku'),
        prosba: o.jedna(
          msg('Ja śpiewam z krzaków, ty ruszasz ustami pod oknem. Mam głos, nie mam twarzy do tego.'),
          msg('Pod tamtym oknem trzeba zatańczyć i pokrzyczeć o miłości. Ja mam katar.')
        ),
        kto,
        kroki: [
          {
            co: 'krzyk',
            text: msg('Krzyknij coś pięknego pod oknem'),
            at: {x: okno!.x, y: okno!.y, r: 5},
            have: 0,
            need: 2,
            mowi: msg('W oknie zapaliło się światło! I w siedmiu innych.')
          },
          {
            co: 'gest',
            text: msg('Teraz zatańcz'),
            at: {x: okno!.x, y: okno!.y, r: 5},
            gesty: ['tanczy'],
            have: 0,
            need: 1,
            mowi: msg('Z góry spadła róża. Z doniczką. Na szczęście obok.')
          },
          gadaj(kto, msg('Wróć do krzaków'), msg('Rzuciła różę? Z doniczką? To musi być miłość.'))
        ],
        puenta: o.jedna(
          msg('Ślub w maju. Doniczka będzie świadkiem.'),
          msg('Zakochani śpiewają teraz w duecie. Sąsiedzi się przeprowadzają.')
        ),
        trud: 3
      }
    }
  },

  piatka: {
    rodzina: 'towarzyskie',
    gdy: o => o.ludzie().length > 0,
    zrob: o => {
      const kto = o.osoba('sasiadka', 'plener', 3, 18)
      return {
        title: msg('Dzień dobry na dwa głosy'),
        prosba: o.jedna(
          msg('Tyle osób się mija i nikt nie macha! Znajdź kogoś i pomachajcie sobie nawzajem.'),
          msg('Założyłam się, że dwie osoby umieją się przywitać. Nie zawiedźcie mnie.')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Pomachajcie sobie z innym graczem'),
            gesty: ['macha'],
            have: 0,
            need: 1,
            warunek: 'razem',
            mowi: msg('Widzicie? Nie bolało. Trochę piekło, ale nie bolało.')
          }
        ],
        puenta: o.jedna(msg('Zakład wygrany. Uprzejmość zaraża, proszę nie szczepić.'), msg('Od dziś mówicie sobie „hej”. Oficjalnie.')),
        trud: 2
      }
    }
  },

  tango: {
    rodzina: 'towarzyskie',
    gdy: o => o.ludzie().length > 0,
    zrob: o => {
      const kto = o.osoba('muzyk', 'plener', 4, 20)
      return {
        title: msg('Do tanga trzeba dwojga'),
        prosba: o.jedna(
          msg('Gram tango, a parkiet pusty jak portfel. Przyprowadź kogoś i zatańczcie przy mnie.'),
          msg('Znajdź parę do tańca. Deptanie po palcach wliczone w cenę.')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Zatańczcie z innym graczem przy muzyku'),
            at: {x: kto.x, y: kto.y, r: 9},
            kto,
            gesty: ['tanczy'],
            have: 0,
            need: 1,
            warunek: 'razem',
            mowi: msg('Ole! Trzy zdeptane palce, zero zdeptanych uczuć.')
          }
        ],
        puenta: o.jedna(msg('Jury daje dziewięć punktów. Dziesiąty zjadł kot.'), msg('Tango skończone. Oddychamy.')),
        trud: 3
      }
    }
  },

  szafa: {
    rodzina: 'towarzyskie',
    gdy: o => o.ludzie().length > 0,
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const do_ = o.osoba('dziadek', 'wies', 10, 36, kto)
      return {
        title: msg('Szafa na cztery ręce'),
        prosba: o.jedna(
          msg('Szafa po cioci. Dębowa, z lustrem i z ciocią na zdjęciu. W pojedynkę nie ma mowy, weź kogoś.'),
          msg('Trzeba przenieść szafę. We dwoje. Jedno niesie, drugie mówi „w lewo”.')
        ),
        kto,
        kroki: [
          gadaj(do_, msg('Zanieś szafę razem z innym graczem'), msg('Trochę na prawo. Nie, w drugie prawo. O! Stoi.'), {
            niesie: 'szafa',
            warunek: 'razem'
          })
        ],
        puenta: o.jedna(
          msg('Szafa stoi. W środku znaleziono wujka. Mówi, że czekał na przeprowadzkę.'),
          msg('Szafa na miejscu. Kręgosłupy zostały po drodze.')
        ),
        trud: 4
      }
    }
  },

  kronika: {
    rodzina: 'towarzyskie',
    gdy: o => o.ludzie().length > 0,
    zrob: o => {
      const kto = o.osoba('dziennikarka', 'plener', 4, 20)
      return {
        title: msg('Zdjęcie do kroniki'),
        prosba: o.jedna(
          msg('Potrzebuję dwóch osób na jednym zdjęciu. Ostatnio na wszystkich jestem tylko ja i mój kciuk.'),
          msg('Stańcie obok siebie i nie mrugajcie. Kronika czeka od 1953.')
        ),
        kto,
        kroki: [
          {
            co: 'czekaj',
            text: msg('Postójcie razem przy dziennikarce'),
            at: {x: kto.x, y: kto.y, r: 5},
            kto,
            trwa: 6000,
            warunek: 'razem',
            mowi: msg('Pstryk! Jedna osoba mrugnęła. Obie powiedzą, że to nie one.')
          }
        ],
        puenta: o.jedna(msg('Zdjęcie w kronice, strona pierwsza, tuż pod burakiem roku.'), msg('Wyszło jak żywe!')),
        trud: 2
      }
    }
  },

  // --- Złota rączka ---

  kram: {
    rodzina: 'rece',
    zrob: o => {
      const kto = o.osoba('gospodyni', 'wies')
      const plac = o.plener(4, 10, kto)
      const deski = o.rozrzuc(3, plac, 8, 26, k => k === Terrain.FOREST || k === Terrain.GRASS || k === Terrain.FIELD, 5)
      return {
        title: msg('Spalony kram'),
        prosba: o.jedna(
          msg('Kram spłonął przez zapiekankę z podwójnym serem. Pomóż odbudować, a ser będzie pojedynczy.'),
          msg('Został mi szyld i sentyment. Przynieś desek, a postawimy kram od nowa.')
        ),
        kto,
        kroki: [
          wszedzie(deski, msg('Znieś trzy stosy desek'), msg('Weź deski'), {stoi: 'deski', niesie: 'deski'}),
          zrob(plac, msg('Zbij kram do kupy'), msg('Wbij gwóźdź'), {
            need: 6,
            stoi: 'kram',
            niesie: 'deski',
            mowi: msg('Stoi! Trochę w lewo, ale klienci też chodzą krzywo.')
          }),
          gadaj(kto, msg('Zaproś gospodynię na otwarcie'), msg('Piękny! Pierwsza zapiekanka gratis. Odsuń się tylko od ognia.'))
        ],
        puenta: o.jedna(msg('Kram otwarty. Gaśnica stoi obok sera.'), msg('Interes kwitnie. Dym tylko z herbaty.')),
        trud: 4
      }
    }
  },

  plot: {
    rodzina: 'rece',
    zrob: o => {
      const kto = o.osoba('gospodarz', 'wies')
      const punkty = o.rozrzuc(4, kto, 3, 13, undefined, 3)
      return {
        title: msg('Płot po żubrze'),
        prosba: o.jedna(
          msg('Żubr przeszedł przez płot. Nie zauważył. Płotu, mnie i zakazu. Przybijesz cztery deski?'),
          msg('Płot leży, a krowy już patrzą na mapę. Napraw go, zanim wybiorą kierunek.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Napraw płot w czterech miejscach'), msg('Przybij'), {stoi: 'plot', niesie: 'deski'}),
          gadaj(kto, msg('Pokaż gospodarzowi płot'), msg('Prosto! Poprzedni stał krzywo od nowości. Dziwnie mi.'))
        ],
        puenta: o.jedna(msg('Płot stoi. Żubr stoi za nim i się zastanawia.'), msg('Krowy schowały mapę. Na razie.')),
        trud: 2
      }
    }
  },

  latarnie: {
    rodzina: 'rece',
    gdy: o => o.godzina > 17.5 || o.godzina < 4,
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const punkty = o.rozrzuc(4, kto, 5, 26, undefined, 6)
      return {
        title: msg('Latarnik na zastępstwie'),
        prosba: o.jedna(
          msg('Latarnik poszedł spać, bo było ciemno. Zapal cztery latarnie i nikogo nie budź.'),
          msg('Ciemno jak w kieszeni sołtysa pod koniec miesiąca. Zapal latarnie, proszę.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Zapal cztery latarnie'), msg('Zapal'), {
            stoi: 'lampa',
            mowi: msg('Jasno! Widać nawet, kto nie pozamiatał.')
          })
        ],
        puenta: o.jedna(msg('Ćmy zwołały zlot. Sołtys przecina wstęgę.'), msg('Latarnik się obudził i pyta, kto zapalił dzień.')),
        trud: 2
      }
    }
  },

  trawnik: {
    rodzina: 'rece',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('soltys', 'przydomu')
      const punkty = o.rozrzuc(5, kto, 4, 18, undefined, 4)
      return {
        title: msg('Malowanie trawy na zielono'),
        prosba: o.jedna(
          msg('Przyjeżdża ktoś ważny z powiatu! Trawa ma być zieleńsza. Tu masz wiadro i pędzel.'),
          msg('Powiat jedzie na kontrolę. Pomaluj trawę, a krowom powiedz, żeby nie lizały.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Pomaluj pięć kęp trawy'), msg('Maluj'), {niesie: 'wiadro', stoi: 'dziura'}),
          gadaj(kto, msg('Zamelduj wykonanie'), msg('Zieleń urzędowa! A powiat dzwonił, że jednak nie przyjedzie.'))
        ],
        puenta: o.jedna(msg('Powiat nie dojechał, ale trawa błyszczy.'), msg('Krowy mają zielone języki i czyste sumienia.')),
        trud: 2
      }
    }
  },

  dziura: {
    rodzina: 'rece',
    zrob: o => {
      const {at} = o.zloze(['wegiel', 'ruda', 'drewno', 'zboze', 'bursztyn'], o.R)
      const kto = o.osoba('majster', 'plener')
      const droga = o.plener(4, 14, kto)
      return {
        title: msg('Dziura z historią'),
        prosba: o.jedna(
          msg('Ta dziura jest starsza ode mnie. Ma imię i dowód. Załatajmy ją, zanim dostanie emeryturę.'),
          msg('Przynieś coś twardego ze złoża i zasypiemy dziurę. Na próbę, do wiosny.')
        ),
        kto,
        kroki: [
          zrob(at, msg('Nabierz materiału przy złożu'), msg('Kop'), {need: 3, mowi: msg('Pełny worek. Kręgosłup melduje sprzeciw.')}),
          zrob(droga, msg('Zasyp i ubij dziurę'), msg('Ubij'), {
            need: 4,
            stoi: 'dziura',
            niesie: 'worek',
            mowi: msg('Równo jak stół! Stół kelnera Franka, ale stół.')
          }),
          gadaj(kto, msg('Wezwij majstra na odbiór'), msg('Odebrane. Gwarancja do pierwszego deszczu.'))
        ],
        puenta: o.jedna(
          msg('Dziura zniknęła. Kierowcy błądzą, bo był to punkt orientacyjny.'),
          msg('Droga gładka. Majster ociera łzę i pot.')
        ),
        trud: 4
      }
    }
  },

  probki: {
    rodzina: 'rece',
    zrob: o => {
      const {at} = o.zloze(['wegiel', 'ruda', 'drewno', 'zboze', 'bursztyn'], o.R)
      const kto = o.osoba('geolozka', 'plener')
      return {
        title: msg('Kamień do kolekcji'),
        prosba: o.jedna(
          msg('Przynieś próbkę ze złoża. Jak zapuka i odpowie, to nie jest próbka, tylko żółw.'),
          msg('Zbieram kamienie. Mam już wszystkie szare. Potrzebuję tego innego szarego.')
        ),
        kto,
        kroki: [
          zrob(at, msg('Odłup próbkę ze złoża'), msg('Stuknij'), {need: 3, mowi: msg('Odpadło! Bardzo szare. Bardzo naukowe.')}),
          gadaj(kto, msg('Zanieś próbkę geolożce'), msg('Och! Szary ciepły! Mam tylko szary zimny!'), {niesie: 'kamien'})
        ],
        puenta: o.jedna(msg('Kamień dostał gablotę, podpis i imię: Grzegorz.'), msg('Nauka zyskała. Kieszeń też, ale na wadze.')),
        trud: 2
      }
    }
  },

  lawki: {
    rodzina: 'rece',
    start: true,
    zrob: o => {
      const kto = o.osoba('dziadek', 'wies')
      const punkty = o.rozrzuc(3, kto, 5, 22, undefined, 6)
      return {
        title: msg('Test ławek'),
        prosba: o.jedna(
          msg('Wieś dostała trzy ławki. Ktoś musi sprawdzić, czy się na nich siedzi. Ja sprawdzam tę pod domem.'),
          msg('Usiądź na każdej ławce i powiedz, która skrzypi. Na skrzypiącej usiądzie teściowa.')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Usiądź przy trzech ławkach'),
            at: {x: kto.x, y: kto.y, r: 26},
            punkty,
            gesty: ['siada'],
            have: 0,
            need: 3,
            stoi: 'lawka',
            mowi: msg('Trzecia skrzypi w tonacji C. Teściowa będzie zachwycona.')
          },
          gadaj(kto, msg('Opowiedz dziadkowi o ławkach'), msg('Trzecia, mówisz? Podpiszę ją ładnie: „Zarezerwowane”.'))
        ],
        puenta: o.jedna(msg('Ławki dopuszczone do siedzenia. Protokół w trzech kopiach.'), msg('Teściowa siedzi. Ławka śpiewa.')),
        trud: 2
      }
    }
  },

  plakaty: {
    rodzina: 'rece',
    zrob: o => {
      const kto = o.osoba('drozniczka', 'wies')
      const punkty = o.progi(4, kto, 34, 4)
      return {
        title: msg('Akcja „Szlaban się łamie”'),
        prosba: o.jedna(
          msg('Rozwieś plakaty: „Utkniesz na torach? Wyłam szlaban!”. Klej jest, zapał jest, drabiny nie ma.'),
          msg('Kierowcy nie czytają znaków, to może przeczytają plakat. Cztery sztuki, duże litery.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Rozwieś cztery plakaty'), msg('Przyklej'), {niesie: 'listy', stoi: 'plakat'}),
          gadaj(kto, msg('Wróć do dróżniczki'), msg('Wisi prosto? Nie? To lepiej, krzywe się czyta.'))
        ],
        puenta: o.jedna(
          msg('Dziś uratowano dwa auta i jeden rower. Rower był wątpliwy.'),
          msg('Plakaty wiszą. Kozy jeszcze ich nie znalazły.')
        ),
        trud: 2
      }
    }
  },

  // --- Długie historie ---

  'duch-1': {
    rodzina: 'historie',
    watek: {id: 'duch', czesc: 1, z: 4},
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const stodola = o.plener(12, 30, kto)
      return {
        title: msg('Duch w stodole'),
        prosba: o.jedna(
          msg('W stodole coś stuka. Trzy razy, przerwa, trzy razy. Duchy tak nie stukają. Chyba. Sprawdzisz?'),
          msg('Co noc ktoś stuka i wzdycha. Mąż mówi, że to wiatr. Mąż też tak stuka. Idź, posłuchaj.')
        ),
        kto,
        kroki: [
          {
            co: 'czekaj',
            text: msg('Posłuchaj, co stuka'),
            at: {...stodola, r: 4},
            trwa: 9000,
            stoi: 'skrzynka',
            mowi: msg('Stuk, stuk, stuk. „Bileciki do kontroli”, mówi ktoś spod desek.')
          },
          gadaj(kto, msg('Powiedz babci, co słychać'), msg('Bileciki?! W stodole nikt nie ma biletu! Jesteśmy zgubieni!'))
        ],
        puenta: msg('Duch chce biletów. Babcia śpi u siostry. Ciąg dalszy nastąpi.'),
        trud: 2
      }
    }
  },

  'duch-2': {
    rodzina: 'historie',
    watek: {id: 'duch', czesc: 2, z: 4},
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const profesor = o.osoba('profesor', 'plener', 10, 32, kto)
      const bilet = o.plener(9, 24, profesor)
      return {
        title: msg('Bilet dla ducha'),
        prosba: o.jedna(
          msg('Duch dalej stuka. Profesor od duchów mówi, że trzeba dać mu bilet. Idź, dopytaj jaki.'),
          msg('Duch zrobił się natarczywy. Napisał na szybie „nieważny”. Znajdź kogoś mądrego.')
        ),
        kto,
        kroki: [
          gadaj(
            profesor,
            msg('Zapytaj profesora o duchy'),
            msg('Kontroler-widmo, klasa druga! Potrzebny bilet z 1987. Jeden leży gdzieś w trawie.')
          ),
          szukaj(o, bilet, 9, msg('Znajdź stary bilet w trawie'), msg('Podnieś'), {
            stoi: 'lupa',
            mowi: msg('Jest! Rok 1987, ulgowy, z odciskiem kanapki.')
          }),
          gadaj(kto, msg('Zanieś bilet babci'), msg('Ulgowy? A duch jest studentem? Oby.'))
        ],
        puenta: msg('Bilet leży na progu stodoły. Rano go nie było. Ani progu.'),
        trud: 3
      }
    }
  },

  'duch-3': {
    rodzina: 'historie',
    watek: {id: 'duch', czesc: 3, z: 4},
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const od = o.plener(9, 20, kto)
      for (let i = 0; i < 5; i++) {
        const koniec = o.plener(20, 32, od)
        const trasa = o.trasa(od, koniec)
        // Trasa, która wraca pod nogi gracza, zdradziłaby go bez jego winy
        if (trasa.length < 2 || distance(koniec.x, koniec.y, kto.x, kto.y) < distance(od.x, od.y, kto.x, kto.y) + 8) continue
        return {
          title: msg('Duch wychodzi na miasto'),
          prosba: o.jedna(
            msg('Widziałam go! Wyszedł ze stodoły z dziurkaczem. Idź za nim, tylko cicho!'),
            msg('Duch wyszedł w ciemnych okularach. Duchy nie mają alergii na słońce! Śledź go!')
          ),
          kto,
          kroki: [
            {
              co: 'sledz',
              text: msg('Śledź ducha i nie podchodź za blisko'),
              at: {...od, r: 14},
              trasa,
              tempo: 1.7,
              rywal: o.osoba('kontroler', 'plener', 0, 6, od),
              wpadki: 0,
              mowi: msg('Duch usiadł, zdjął buty i zjadł kanapkę. Duchy nie mają odcisków!')
            },
            gadaj(kto, msg('Opowiedz babci'), msg('Je kanapki? To nie duch, to lokator! Na gapę!'))
          ],
          puenta: msg('Duch ma nogi, odciski i apetyt. Zostało tylko zapytać, dlaczego.'),
          trud: 4
        }
      }
      return nie()
    }
  },

  'duch-4': {
    rodzina: 'historie',
    watek: {id: 'duch', czesc: 4, z: 4},
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const duch = o.osoba('kontroler', 'plener', 10, 30, kto)
      return {
        title: msg('Kontrola ostateczna'),
        prosba: o.jedna(
          msg('Dość tego. Zanieś duchowi rosół i zapytaj po ludzku, czego chce.'),
          msg('Duch czy nie duch, chudy jest. Weź rosół i idź z nim pogadać.')
        ),
        kto,
        kroki: [
          gadaj(
            duch,
            msg('Zanieś duchowi rosół'),
            msg('W 1987 przysnąłem w wagonie. Obudziłem się tu. Boję się wrócić, bo sam nie mam biletu.'),
            {niesie: 'termos'}
          ),
          {
            co: 'gest',
            text: msg('Pociesz kontrolera: zasalutuj'),
            at: {x: duch.x, y: duch.y, r: 6},
            kto: duch,
            gesty: ['salutuje'],
            have: 0,
            need: 1,
            mowi: msg('Nikt mi nigdy… chlip… nie zasalutował. Wracam na służbę!')
          },
          gadaj(kto, msg('Powiedz babci prawdę'), msg('Trzydzieści osiem lat w mojej stodole! Należy mi się czynsz. I przytulenie.'))
        ],
        puenta: msg('Kontroler wrócił do pracy. Pierwszy mandat wystawił sobie. Zapłacił rosołem.'),
        trud: 5
      }
    }
  },

  'wybory-1': {
    rodzina: 'historie',
    watek: {id: 'wybory', czesc: 1, z: 4},
    poziom: 2,
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const punkty = o.progi(4, kto, 32, 4)
      return {
        title: msg('Wybory: plakaty'),
        prosba: o.jedna(
          msg('Będą wybory na sołtysa. Startuję ja i mój kontrkandydat: koza. Rozwieś plakaty, bo koza prowadzi.'),
          msg('Kampania ruszyła! Hasło: „Sołtys, bo był”. Rozwieś cztery plakaty.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Rozwieś plakaty wyborcze'), msg('Przyklej'), {
            niesie: 'listy',
            stoi: 'plakat',
            mowi: msg('Ostatni wisi. Pierwszy właśnie zjada koza.')
          })
        ],
        puenta: msg('Koza zjadła trzy plakaty. Mówi, że program był pusty, ale smaczny.'),
        trud: 2
      }
    }
  },

  'wybory-2': {
    rodzina: 'historie',
    watek: {id: 'wybory', czesc: 2, z: 4},
    poziom: 2,
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const [a, b, c] = (['babcia', 'gospodarz', 'sasiadka'] as const).map(r => o.osoba(r, 'wies', 3, 32, kto))
      return {
        title: msg('Wybory: sondaż'),
        prosba: o.jedna(
          msg('Zrób sondaż u trzech wyborców. Pytaj neutralnie: „Dlaczego sołtys?”.'),
          msg('Muszę wiedzieć, jak stoję. Koza stoi na czterech nogach, to daje przewagę.')
        ),
        kto,
        kroki: [
          wszedzie(
            [
              {x: a!.x, y: a!.y, kto: a!, mowi: msg('Na kozę! Przynajmniej słucha, jak się do niej mówi.')},
              {x: b!.x, y: b!.y, kto: b!, mowi: msg('Na kozę. Trawnik gminny nigdy nie był tak równy.')},
              {x: c!.x, y: c!.y, kto: c!, mowi: msg('Na sołtysa… żartuję. Na kozę.')}
            ],
            msg('Zapytaj trzech wyborców'),
            msg('Zapytaj')
          ),
          gadaj(kto, msg('Przekaż wynik sondażu'), msg('Trzy do zera dla kozy? To w granicach błędu. Mojego.'))
        ],
        puenta: msg('Sołtys zamawia garnitur. Koza zjada garnitur.'),
        trud: 2
      }
    }
  },

  'wybory-3': {
    rodzina: 'historie',
    watek: {id: 'wybory', czesc: 3, z: 4},
    poziom: 2,
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const scena = o.plener(5, 16, kto)
      return {
        title: msg('Wybory: debata'),
        prosba: o.jedna(
          msg('Dziś debata! Ja mówię, koza słucha, ty bijesz brawo. Głośno i w dobrych momentach.'),
          msg('Potrzebuję publiczności, która klaszcze. Koza przyprowadziła dwadzieścia owiec.')
        ),
        kto,
        kroki: [
          {
            co: 'krzyk',
            text: msg('Krzyknij hasło pod sceną'),
            at: {...scena, r: 5},
            have: 0,
            need: 2,
            stoi: 'plakat',
            mowi: msg('Koza odpowiedziała: „Mee”. Owacja na stojąco.')
          },
          {
            co: 'gest',
            text: msg('Kibicuj sołtysowi'),
            at: {...scena, r: 5},
            gesty: ['kibicuje'],
            have: 0,
            need: 1,
            stoi: 'plakat',
            mowi: msg('Jedna osoba klaszcze. Echo pomaga.')
          },
          gadaj(kto, msg('Podnieś sołtysa na duchu'), msg('Przegrałem debatę z kozą. Ona nawet nic nie obiecała!'))
        ],
        puenta: msg('Eksperci zgodni: koza miała lepsze argumenty i ładniejszą brodę.'),
        trud: 3
      }
    }
  },

  'wybory-4': {
    rodzina: 'historie',
    watek: {id: 'wybory', czesc: 4, z: 4},
    poziom: 2,
    zrob: o => {
      const kto = o.osoba('soltys', 'wies')
      const koza = o.plener(14, 32, kto)
      return {
        title: msg('Wybory: dzień próby'),
        prosba: o.jedna(
          msg('Koza wygrała. I uciekła, jak zobaczyła papiery do podpisu. Sprowadź panią sołtys do biura!'),
          msg('Wynik: koza dziewięćdziesiąt osiem procent. A teraz jej nie ma! Bez kozy gmina stoi.')
        ),
        kto,
        kroki: [
          zrob(koza, msg('Znajdź kozę'), msg('Zaproś'), {
            zwierz: {typ: 'koza', ...koza},
            mowi: msg('Meee? Koza żąda biura z oknem i trawą do kolan.')
          }),
          {co: 'prowadz', text: msg('Przyprowadź kozę do sołtysa'), at: {x: kto.x, y: kto.y, r: 3.5}, zwierz: {typ: 'koza', ...koza}},
          gadaj(kto, msg('Bądź świadkiem przekazania władzy'), msg('Pani sołtys, oto pieczątka. Proszę jej nie… no i zjadła.'))
        ],
        puenta: msg('Koza rządzi. Były sołtys jest jej rzecznikiem. Oboje mówią, że nigdy nie było lepiej.'),
        trud: 5
      }
    }
  },

  'butelka-1': {
    rodzina: 'historie',
    watek: {id: 'butelka', czesc: 1, z: 3},
    zrob: o => {
      const {brzeg} = o.woda(o.R * 0.85)
      const kto = o.osoba('wedkarz', 'plener', 4, 16, brzeg)
      return {
        title: msg('List w butelce'),
        prosba: o.jedna(
          msg('Coś dryfuje przy brzegu i dzwoni o kamienie. Sięgnij, bo ja mam wędkę zajętą.'),
          msg('W wodzie pływa butelka. Pusta by utonęła ze wstydu, więc coś w niej jest.')
        ),
        kto,
        kroki: [
          zrob(brzeg, msg('Wyłów butelkę przy brzegu'), msg('Wyłów'), {
            stoi: 'butelka',
            mowi: msg('W środku list: „Ratunku! Siedzę na wyspie. Skończyła mi się musztarda”.')
          }),
          gadaj(kto, msg('Pokaż list wędkarzowi'), msg('Musztarda! To poważna sprawa. Charakter pisma znam. To Bronek.'), {
            niesie: 'butelka'
          })
        ],
        puenta: msg('Bronek zaginął dziewięć lat temu. Z kiełbasą.'),
        trud: 2
      }
    }
  },

  'butelka-2': {
    rodzina: 'historie',
    watek: {id: 'butelka', czesc: 2, z: 3},
    zrob: o => {
      const {brzeg} = o.woda(o.R * 0.85)
      const kto = o.osoba('wedkarz', 'plener', 4, 16, brzeg)
      const a = o.osoba('gospodyni', 'wies', 4, o.R, kto)
      return {
        title: msg('Musztarda dla Bronka'),
        prosba: o.jedna(
          msg('Bronek czeka na musztardę. Zdobądź słoik i wyślij go tą samą drogą, którą przyszedł list.'),
          msg('Człowiek na wyspie bez musztardy! Tak nie można. Zorganizuj słoik.')
        ),
        kto,
        kroki: [
          gadaj(a, msg('Poproś gospodynię o musztardę'), msg('Dla Bronka? Dam sarepską. Niech wie, co stracił.')),
          zrob(brzeg, msg('Puść słoik z prądem'), msg('Wrzuć'), {
            niesie: 'butelka',
            mowi: msg('Plusk! Popłynęło. W dobrą stronę, bo innej nie ma.')
          }),
          gadaj(kto, msg('Wróć do wędkarza'), msg('Teraz czekamy. W czekaniu jestem mistrzem gminy.'))
        ],
        puenta: msg('Poczta butelkowa: wolno, ale bez awizo.'),
        trud: 2
      }
    }
  },

  'butelka-3': {
    rodzina: 'historie',
    watek: {id: 'butelka', czesc: 3, z: 3},
    zrob: o => {
      const {brzeg} = o.woda(o.R * 0.85)
      const kto = o.osoba('wedkarz', 'plener', 4, 16, brzeg)
      const bronek = o.osoba('kapitan', 'plener', 10, 30, brzeg)
      return {
        title: msg('Wyspa Bronka'),
        prosba: o.jedna(
          msg('Przyszła odpowiedź! „Musztarda super. Jestem dwieście metrów od ciebie”. Idź i zobacz.'),
          msg('Dostałem list: „Wyspa to jednak nie wyspa. Po prostu nie obszedłem do końca”. Znajdź go!')
        ),
        kto,
        kroki: [
          gadaj(bronek, msg('Znajdź Bronka na „wyspie”'), msg('Z tamtej strony zawsze był most?! Dziewięć lat! A ja bałem się zapytać.')),
          idz(brzeg, msg('Pokaż Bronkowi, którędy do domu'), {r: 4, stoi: 'meta'}),
          gadaj(kto, msg('Powiedz wędkarzowi dobrą nowinę'), msg('Dwieście metrów?! A ja mu dziewięć lat życzyłem dobrej podróży!'))
        ],
        puenta: msg('Bronek wrócił do domu. Tęskni za wyspą i jeździ na nią w weekendy. Mostem.'),
        trud: 4
      }
    }
  }
} as const satisfies Record<string, Rodzaj>
