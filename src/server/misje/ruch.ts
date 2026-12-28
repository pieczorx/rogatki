import {DIRS, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {cuma, czym, lod, przeplynie} from './lodka.ts'
import {autoObok, nie, type Okolica} from './okolica.ts'
import {droga} from './droga.ts'
import {postac} from './postacie.ts'
import {gadaj, idz, kolo, type Krok, policz, type Rodzaj, wszedzie, zrob} from './rodzaj.ts'

/** Kolej, wyczyny na świeżym powietrzu i wszystko, co ma koła albo burty */

const LAKA = (k: Terrain): boolean => k === Terrain.GRASS || k === Terrain.FIELD

/** Miejsce za wodą, do którego da się dojść suchą nogą, i to, z którego się rusza */
function przeprawa(o: Okolica): {a: Point; b: Point; pola: number} {
  for (let i = 0; i < 4; i++) {
    const {brzeg, drugi} = o.woda(o.R * 0.8)
    if (!drugi) continue
    const way = droga(o.g, brzeg, drugi, true)
    if (way && way.pola < 90) return {a: brzeg, b: drugi, pola: way.pola}
  }
  return nie()
}

/** Tyle trwa pożyczka na jeden etap rejsu */
const REJS_MS = 6 * 60_000

/** Boje, między którymi nie ma lądu, mielizny ani za niskiego mostu dla tego, czym gracz popłynie, i cuma kapitana */
function boje(o: Okolica, kto: Point, n: number, min: number, max: number): {punkty: Point[]; meta: Point} {
  const {g, p} = o
  const typ = czym(g, p)
  const zamarza = (q: Point): boolean => lod(g, typ, q, REJS_MS * 2)
  // Najpierw lód, bo szukanie miejsca na łódkę trwa najdłużej
  if (DIRS.some(d => zamarza({x: kto.x + DX[d] * 2, y: kto.y + DY[d] * 2}))) return nie()
  const meta = cuma(g, kto) ?? nie()
  const punkty: Point[] = []
  let last = meta
  for (let i = 0; i < 70 && punkty.length < n; i++) {
    const a = o.los() * Math.PI * 2
    const far = min + o.los() * (max - min)
    const q = {x: Math.floor(last.x + Math.cos(a) * far) + 0.5, y: Math.floor(last.y + Math.sin(a) * far) + 0.5}
    if ([meta, ...punkty].some(b => distance(q.x, q.y, b.x, b.y) < 7)) continue
    if (zamarza(q) || !przeplynie(g, typ, last, q)) continue
    // Z ostatniej boi strzałka prowadzi prosto do kapitana, więc po drodze nie może być lądu
    if (punkty.length === n - 1 && !przeplynie(g, typ, q, meta)) continue
    punkty.push(q)
    last = q
  }
  return punkty.length === n ? {punkty, meta} : nie()
}

/** Rejs kończy się tam, gdzie czeka właściciel łódki */
const doBrzegu = (meta: Point, mowi: Krok['mowi']): Krok => ({
  co: 'idz',
  text: msg('Wróć do kapitana, na brzeg'),
  at: {x: meta.x, y: meta.y, r: 3},
  warunek: 'statek',
  czas: REJS_MS,
  ...(mowi && {mowi})
})

/** Kilka miejsc przy drodze, w które da się wjechać */
function przystanki(o: Okolica, n: number, od: Point, min: number, max: number): Point[] {
  const w = o.g.world
  const out: Point[] = []
  let last = od
  for (let i = 0; i < 160 && out.length < n; i++) {
    const a = o.los() * Math.PI * 2
    const far = min + o.los() * (max - min)
    const [x, y] = [Math.floor(last.x + Math.cos(a) * far), Math.floor(last.y + Math.sin(a) * far)]
    if (!w.road(x, y) || !o.wolne(x, y) || w.rail(x, y) || distance(x, y, o.x, o.y) > o.R) continue
    if (out.some(q => distance(q.x, q.y, x, y) < 7)) continue
    out.push({x: x + 0.5, y: y + 0.5})
    last = out.at(-1)!
  }
  return out.length === n ? out : nie()
}

/** Własne auto, w którym zmieści się tyle osób: w salonach są też takie na dwa kółka */
const maAuto =
  (miejsc: number) =>
  ({g, p}: Okolica): boolean => {
    const a = g.world.autos.get(p.auto ?? -1) ?? autoObok(g, p, 45)
    return a?.owner === p.id && autoType(a.type).seats >= miejsc
  }

export const RUCH = {
  pociagi: {
    rodzina: 'kolej',
    gdy: o => o.pociagi(o.R * 1.5).length > 0,
    zrob: o => {
      const c = o.ruchliwyPrzejazd()
      const at = o.obok(c.x, c.y, 3) ?? nie()
      const kto = postac('drozniczka', at.x, at.y)
      const n = o.ile(1, 2)
      return {
        title: msg('Liczenie pociągów'),
        prosba: o.jedna(
          msg('Policz pociągi, a ja policzę do dziesięciu. Ustalimy, kto był szybszy.'),
          msg('Rozkład mówi, że jeżdżą. Ja mówię, że podobno. Postój ze mną i policz.')
        ),
        kto,
        kroki: [
          {
            co: 'pociagi',
            text: msg('Policz pociągi na przejeździe'),
            at: {x: c.x + 0.5, y: c.y + 0.5, r: 9},
            have: 0,
            need: n,
            kto,
            mowi: msg('Zgadza się! Wpisuję do zeszytu. Zeszyt jest z 1986 i jeszcze pusty.')
          },
          gadaj(kto, msg('Podaj wynik dróżniczce'), msg('Przejechał! Naprawdę! Muszę usiąść.'))
        ],
        puenta: o.jedna(msg('Statystyka wysłana. Odpowiedź przyjdzie pociągiem.'), msg('Rozkład jazdy okazał się prawdą. Szok na kolei.')),
        trud: 3
      }
    }
  },

  szlaban: {
    rodzina: 'kolej',
    zrob: o => {
      const kto = o.osoba('instruktor', 'plener')
      const plac = o.plener(8, 20, kto)
      return {
        title: msg('Kurs: wyłam szlaban'),
        prosba: o.jedna(
          msg('Stoisz między szlabanami i co robisz? Wyłamujesz! Zapraszam na ćwiczebny. Boi się bardziej niż ty.'),
          msg('Szlaban się łamie, tylko kierowcy o tym nie wiedzą. Pokaż im, jak to się robi.')
        ),
        kto,
        kroki: [
          {
            co: 'krzyk',
            text: msg('Podejdź do szlabanu i krzyknij'),
            at: {...plac, r: 5},
            have: 0,
            need: 1,
            stoi: 'szlaban',
            mowi: msg('Dobry głos! Teraz to samo zderzakiem. To znaczy ręką.')
          },
          zrob(plac, msg('Wyłam szlaban'), msg('Wyłam'), {
            need: 3,
            stoi: 'szlaban',
            mowi: msg('TRZASK! Widzisz? Nikt nie umarł. Tylko deska.')
          }),
          {co: 'gest', text: msg('Przeproś szlaban ukłonem'), at: {...plac, r: 6}, gesty: ['salutuje'], have: 0, need: 1, stoi: 'szlaban'}
        ],
        puenta: o.jedna(msg('Dyplom wydany. Szlaban przyjął przeprosiny.'), msg('Kurs zaliczony. Następny szlaban drży.')),
        trud: 3
      }
    }
  },

  pchanie: {
    rodzina: 'kolej',
    gdy: o => o.przejazdy(0, o.R).length > 0,
    zrob: o => {
      const c = o.przejazdy(0, o.R)[0]!
      const auto = o.obok(c.x, c.y, 2) ?? nie()
      const kto = o.osoba('sasiad', 'plener', 2, 8, auto)
      return {
        title: msg('Auto zgasło z wrażenia'),
        prosba: o.jedna(
          msg('Zgasł mi pod samym przejazdem! Zepchnęliśmy kawałek z kotem, ale kot się zmęczył. Popchniesz?'),
          msg('Silnik umarł, akumulator umarł, a ja się nie czuję najlepiej. Popchnij go dalej od torów.')
        ),
        kto,
        kroki: [
          zrob(auto, msg('Popchnij auto dalej od torów'), msg('Pchaj'), {
            need: 6,
            stoi: 'auto',
            mowi: msg('Ruszył! Z ręcznego trzeba było zwolnić. Mój błąd.')
          }),
          gadaj(kto, msg('Uspokój kierowcę'), msg('Dziękuję! Następnym razem zatankuję. Albo kupię konia.'))
        ],
        puenta: o.jedna(msg('Auto odjechało. Kot prowadzi.'), msg('Przejazd wolny, kierowca blady, kot niewzruszony.')),
        trud: 3
      }
    }
  },

  machanie: {
    rodzina: 'kolej',
    gdy: o => o.pociagi(o.R * 1.5).length > 0,
    zrob: o => {
      const c = o.ruchliwyPrzejazd()
      const at = o.obok(c.x, c.y, 3) ?? nie()
      const kto = postac('babcia', at.x, at.y)
      return {
        title: msg('Pomachaj ode mnie'),
        prosba: o.jedna(
          msg('Mój Zdzisio jeździ pociągiem. Nie wiem którym. Pomachaj dwóm, na wszelki wypadek.'),
          msg('Maszynistom nikt nie macha od lat. Myślą, że mają brudną szybę.')
        ),
        kto,
        kroki: [
          policz({co: 'maszynista'}, 2, msg('Pomachaj przejeżdżającym maszynistom'), {at: {x: c.x + 0.5, y: c.y + 0.5, r: 12}, kto}),
          gadaj(kto, msg('Powiedz babci, czy odmachali'), msg('Odmachał? To mój Zdzisio! Albo ktoś dobrze wychowany.'))
        ],
        puenta: o.jedna(
          msg('Maszynista zatrąbił. Babcia zapisała go w testamencie.'),
          msg('Od dziś machają wszyscy. Rozkład się sypie, ale jest miło.')
        ),
        trud: 3
      }
    }
  },

  bilety: {
    rodzina: 'kolej',
    gdy: o => o.stacje(0, o.R).length > 0,
    zrob: o => {
      const kto = o.osoba('kontroler', 'stacja', 0, o.R)
      const role = ['turystka', 'dziadek', 'muzyk'] as const
      const osoby = role.map(rola => o.osoba(rola, 'plener', 2, 14, kto))
      const mowi = [
        msg('Bilet? Mam rybę. Też płaska.'),
        msg('Mam bilet z 1987. Pociąg wtedy nie przyjechał, więc ważny.'),
        msg('Bilet zagram na harmonijce. Ulgowy, więc krótko.')
      ]
      return {
        title: msg('Bileciki do kontroli'),
        prosba: o.jedna(
          msg('Mam ważną naradę z kanapką. Sprawdź za mnie trzy bilety. Mina surowa, serce miękkie.'),
          msg('Weź tę minę i sprawdź trzech podróżnych. Minę oddasz po służbie.')
        ),
        kto,
        kroki: [
          wszedzie(
            osoby.map((q, i) => ({x: q.x, y: q.y, kto: q, mowi: mowi[i]!})),
            msg('Sprawdź bilety trzem osobom'),
            msg('Bilecik proszę')
          ),
          gadaj(kto, msg('Zdaj raport kontrolerowi'), msg('Ryba, rok 1987 i harmonijka? Uznaję. Wszyscy mają lepiej niż wczoraj.'))
        ],
        puenta: o.jedna(
          msg('Kontrola zakończona. Mandatów zero, znajomości trzy.'),
          msg('Kontroler skończył kanapkę. Kanapka była bez biletu.')
        ),
        trud: 2
      }
    }
  },

  peron: {
    rodzina: 'kolej',
    gdy: o => o.stacje(0, o.R).length > 0,
    zrob: o => {
      const s = o.stacje(0, o.R)[0]!
      const at = o.obok(s.x, s.y, 3) ?? nie()
      const kto = postac('zawiadowca', at.x, at.y)
      return {
        title: msg('Megafon zaniemówił'),
        prosba: o.jedna(
          msg('Megafon stracił głos. Wyjdź i krzyknij trzy zapowiedzi. Niewyraźnie, żeby ludzie poznali.'),
          msg('Potrzebuję głosu kolei. Najlepiej z chrypką i pretensją. Trzy razy!')
        ),
        kto,
        kroki: [
          {
            co: 'krzyk',
            text: msg('Krzyknij trzy zapowiedzi na przystanku'),
            at: {x: s.x + 0.5, y: s.y + 0.5, r: 7},
            have: 0,
            need: 3,
            kto,
            mowi: msg('Nikt nic nie zrozumiał. Jak u zawodowca!')
          }
        ],
        puenta: o.jedna(msg('Pasażerowie wsiedli do właściwego pociągu. Przypadkiem.'), msg('Megafon wrócił do zdrowia i jest zazdrosny.')),
        trud: 2
      }
    }
  },

  deszcz: {
    rodzina: 'kolej',
    poziom: 3,
    gdy: o => o.pada && o.pociagi(400).some(t => t.owner === o.p.id),
    zrob: o => {
      const kto = o.osoba('zawiadowca', 'wies')
      return {
        title: msg('Dziesięciu przemoczonych'),
        prosba: o.jedna(
          msg('Leje, a ludzie stoją na peronach jak pranie. Dowieź dziesięcioro, zanim urosną im płetwy.'),
          msg('Dziesięć mokrych osób marzy o suchym przedziale. Albo o jakimkolwiek przedziale.')
        ),
        kto,
        kroki: [
          policz({co: 'pasazer'}, 10, msg('Dowieź swoimi pociągami dziesięcioro pasażerów'), {
            mowi: msg('Dojechali! W wagonie jest teraz basen, ale nikt nie narzeka.')
          }),
          gadaj(kto, msg('Wróć do zawiadowcy'), msg('Suchutcy! No, prawie. Jeden jeszcze kapie.'))
        ],
        puenta: o.jedna(msg('Wagon schnie na sznurku. Pasażerowie zachwyceni.'), msg('Kolej lepsza niż parasol. Hasło już na plakacie.')),
        trud: 4
      }
    }
  },

  tory: {
    rodzina: 'kolej',
    gdy: o => o.przejazdy(0, o.R).length > 0,
    zrob: o => {
      const c = o.przejazdy(0, o.R)[0]!
      const punkty: Point[] = []
      for (let i = 0; i < 40 && punkty.length < 4; i++) {
        const q = o.plener(2, 9, {x: c.x, y: c.y})
        if (punkty.every(a => distance(a.x, a.y, q.x, q.y) > 2)) punkty.push(q)
      }
      if (punkty.length < 4) return nie()
      const kto = o.osoba('drozniczka', 'plener', 4, 16, {x: c.x, y: c.y})
      return {
        title: msg('Porządek przy przejeździe'),
        prosba: o.jedna(
          msg('Wiatr przywiał śmieci pod sam przejazd. Pociąg się wstydzi i zwalnia.'),
          msg('Inspekcja jedzie! Jest dopiero w sąsiednim województwie, ale jedzie. Posprzątasz?')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Posprzątaj obok przejazdu'), msg('Posprzątaj'), {stoi: 'plakat', niesie: 'worek'}),
          gadaj(kto, msg('Oddaj worek dróżniczce'), msg('Czysto! Aż strach. Rozsypię trochę, żeby nie było podejrzane.'), {niesie: 'worek'})
        ],
        puenta: o.jedna(
          msg('Inspekcja pojechała objazdem. Przejazd i tak lśni.'),
          msg('Znaleziono dwa bilety, but i sens życia. But oddano.')
        ),
        trud: 2
      }
    }
  },

  // --- Wyczyny ---

  jezioro: {
    rodzina: 'wyczyny',
    zrob: o => {
      const {brzeg, drugi, szer} = o.woda(o.R * 0.85)
      if (!drugi || szer < 5 || szer > 26) return nie()
      const kto = o.osoba('trenerka', 'plener', 3, 14, brzeg)
      return {
        title: msg('Wpław, nie w bród'),
        prosba: o.jedna(
          msg('Przepłyń na drugi brzeg. Styl dowolny. Pieseczek też styl.'),
          msg('Drugi brzeg czeka. Mostem się nie liczy, bo most to doping.')
        ),
        kto,
        kroki: [
          idz(brzeg, msg('Stań na brzegu'), {r: 3}),
          idz(drugi, msg('Przepłyń na drugi brzeg'), {
            r: 4,
            warunek: 'wplaw',
            need: szer,
            stoi: 'meta',
            mowi: msg('Rekord! Życiowy. Życie zaczęło się dziś rano, ale rekord.')
          })
        ],
        puenta: o.jedna(msg('Ryby biły brawo płetwami. Jedna wystawiła ocenę.'), msg('Medal z ziemniaka. Mokry, jak trzeba.')),
        trud: 3
      }
    }
  },

  kurier: {
    rodzina: 'wyczyny',
    zrob: o => {
      const kto = o.osoba('kurierka', 'plener')
      const meta = o.plener(24, 45, kto)
      return {
        title: msg('Wyścig z kurierką'),
        prosba: o.jedna(
          msg('Mówią, że jestem najszybsza w gminie. Sprawdzimy? Ja mam paczkę, więc jest po równo.'),
          msg('Kto pierwszy na mecie, ten nie dzwoni domofonem. Gotowi?')
        ),
        kto,
        kroki: [
          idz(meta, msg('Wygraj z kurierką'), {
            r: 3.5,
            naCzas: 1.55,
            rywal: kto,
            stoi: 'meta',
            mowi: msg('Uff… wygrana… zostawiam… awizo…')
          })
        ],
        puenta: o.jedna(msg('Kurierka prosi o rewanż i o szklankę wody.'), msg('Paczka przyszła druga. Pierwszy raz w historii.')),
        trud: 3
      }
    }
  },

  bieg: {
    rodzina: 'wyczyny',
    zrob: o => {
      const kto = o.osoba('trenerka', 'wies')
      const punkty = [o.plener(8, 14, kto)]
      for (let i = 0; i < 4; i++) punkty.push(o.plener(9, 16, punkty.at(-1)))
      return {
        title: msg('Bieg dookoła kałuży'),
        prosba: o.jedna(
          msg('Pięć punktów, jeden stoper i zero wymówek. Kolka się nie liczy.'),
          msg('Obiegnij wszystkie pachołki, zanim wystygnie mi herbata. Piję ciepłą.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Obiegnij pięć pachołków na czas'),
            at: kolo(punkty),
            punkty,
            kolejno: true,
            have: 0,
            need: 5,
            stoi: 'pacholek',
            naCzas: 1.7,
            mowi: msg('Meta! Herbata jeszcze paruje. Ja też.')
          }
        ],
        puenta: o.jedna(msg('Kałuża wyschła z wrażenia.'), msg('Nowy rekord trasy. Trasa ma dziś dopiero urodziny.')),
        trud: 3
      }
    }
  },

  slalom: {
    rodzina: 'wyczyny',
    poziom: 2,
    gdy: o => o.naKolkach,
    zrob: o => {
      const kto = o.osoba('trenerka', 'plener')
      const start = o.plener(6, 14, kto, LAKA)
      const a = o.los() * Math.PI * 2
      const punkty = Array.from({length: 6}, (_, i) => {
        const side = i % 2 ? 2.4 : -2.4
        return {
          x: Math.floor(start.x + Math.cos(a) * i * 4 - Math.sin(a) * side) + 0.5,
          y: Math.floor(start.y + Math.sin(a) * i * 4 + Math.cos(a) * side) + 0.5
        }
      })
      if (!punkty.every(q => o.wolne(Math.floor(q.x), Math.floor(q.y)))) return nie()
      return {
        title: msg('Slalom między krowimi plackami'),
        prosba: o.jedna(
          msg('Wskakuj na dwa kółka i omijaj. Pachołki stoją tam, gdzie lepiej nie wjeżdżać.'),
          msg('Slalom na kółkach! Kto dotknie nogą, ten myje buty.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Przejedź slalom na czymś z kółkami'),
            at: kolo(punkty),
            punkty,
            kolejno: true,
            have: 0,
            need: 6,
            stoi: 'pacholek',
            warunek: 'kolka',
            naCzas: 3,
            mowi: msg('Czysto! Opony też. To rzadkość.')
          }
        ],
        puenta: o.jedna(msg('Krowy przyznały noty za styl: same muuu.'), msg('Slalom zaliczony. Buty czyste, sumienie też.')),
        trud: 2
      }
    }
  },

  tarcza: {
    rodzina: 'wyczyny',
    gdy: o => o.rzuca,
    zrob: o => {
      const kto = o.osoba('trenerka', 'plener')
      const tarcza = o.plener(6, 14, kto, LAKA)
      return {
        title: o.snieg ? msg('Śnieżką w dziesiątkę') : msg('Pomidorem w dziesiątkę'),
        prosba: o.jedna(
          msg('Traf w tarczę trzy razy. Tarcza nic nie poczuje. Pytałam.'),
          msg('Oko, ręka, plask. Trzy razy. Rzucamy w tarczę, nie w trenerkę.')
        ),
        kto,
        kroki: [
          {
            co: 'rzut',
            text: msg('Traf w tarczę trzy razy'),
            at: {...tarcza, r: 9},
            have: 0,
            need: 3,
            stoi: 'tarcza',
            mowi: msg('W sam środek! Reszta poszła w sąsiada, ale on lubi.')
          }
        ],
        puenta: o.jedna(msg('Tarcza prosi o wolne.'), msg('Oko sokoła, ręka katapulty.')),
        trud: 3
      }
    }
  },

  most: {
    rodzina: 'wyczyny',
    zrob: o => {
      const {a, b} = przeprawa(o)
      const kto = o.osoba('kapitan', 'plener', 2, 10, a)
      return {
        title: msg('Przed pociągiem, ale mostem'),
        prosba: o.jedna(
          msg('Załóż się ze mną, że zdążysz na drugi brzeg suchą nogą. Mostem! Kto skacze do wody, ten stawia obiad.'),
          msg('Wszyscy pchają się pod pociąg, a obok stoi most. Pokaż im, że mostem też się da szybko.')
        ),
        kto,
        kroki: [
          idz(b, msg('Dobiegnij na drugi brzeg suchą nogą'), {
            r: 3.5,
            warunek: 'sucho',
            naCzas: 1.9,
            stoi: 'meta',
            mowi: msg('Suche buty! Przegrałem obiad i wiarę w ludzi.')
          })
        ],
        puenta: o.jedna(msg('Obiad stawia kapitan. Będzie zupa z mostku.'), msg('Bezpiecznie i na czas. Szok w całej gminie.')),
        trud: 2
      }
    }
  },

  rozgrzewka: {
    rodzina: 'wyczyny',
    zrob: o => {
      const kto = o.osoba('trenerka', 'plener')
      return {
        title: msg('Rozgrzewka dla opornych'),
        prosba: o.jedna(
          msg('Powtarzaj za mną. Raz, dwa, i nikt nie widział, że strzeliło w kolanie.'),
          msg('Cztery ćwiczenia i będziesz jak nowy przystanek. Czyli prawie prosto.')
        ),
        kto,
        kroki: [
          {
            co: 'gest',
            text: msg('Powtórz cztery ćwiczenia trenerki'),
            at: {x: kto.x, y: kto.y, r: 6},
            kto,
            gesty: ['siada', 'kibicuje', 'siada', 'tanczy'],
            have: 0,
            need: 4,
            mowi: msg('Pięknie! Słychać było tylko dwa kolana.')
          },
          idz(o.plener(9, 16, kto), msg('Jeszcze kółko na rozluźnienie'), {naCzas: 2, stoi: 'pacholek'})
        ],
        puenta: o.jedna(msg('Forma rośnie. Dres maleje.'), msg('Jutro zakwasy, pojutrze medale.')),
        trud: 2
      }
    }
  },

  // --- Za kółkiem ---

  prawko: {
    rodzina: 'kierowca',
    poziom: 2,
    gdy: maAuto(1),
    zrob: o => {
      const punkty = przystanki(o, 5, o, 8, 26)
      const kto = o.osoba('instruktor', 'plener', 4, 20)
      return {
        title: msg('Jazda doszkalająca'),
        prosba: o.jedna(
          msg('Pięć pachołków, zero ofiar. Kierunkowskaz to ta wajcha, której nikt nie dotyka.'),
          msg('Pokaż, że umiesz jeździć. Uczę od trzydziestu lat i wciąż wierzę w cuda.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Objedź autem pięć pachołków'),
            at: kolo(punkty),
            punkty,
            have: 0,
            need: 5,
            stoi: 'pacholek',
            warunek: 'auto',
            mowi: msg('Zdane! Lusterko się znajdzie.')
          }
        ],
        puenta: o.jedna(msg('Instruktor wysiadł i pocałował ziemię.'), msg('Prawo jazdy pieczętowane pietruszką.')),
        trud: 3
      }
    }
  },

  taksowka: {
    rodzina: 'kierowca',
    poziom: 2,
    gdy: maAuto(3),
    zrob: o => {
      const [a, b] = przystanki(o, 2, o, 14, 60)
      const kto = postac('turystka', a!.x, a!.y)
      return {
        title: msg('Taxi „U Szwagra”'),
        prosba: o.jedna(
          msg('Podwieziesz? Mam trzy torby, kota i zdanie na temat każdego zakrętu.'),
          msg('Spieszę się na wesele. Nie swoje, ale jedzenie dobre.')
        ),
        kto,
        kroki: [
          idz(a!, msg('Podjedź autem po pasażerkę'), {
            r: 6,
            warunek: 'auto',
            kto,
            mowi: msg('Dzień dobry! Kot siada z przodu, bo ma chorobę lokomocyjną.')
          }),
          idz(b!, msg('Zawieź pasażerkę pod adres'), {
            r: 6,
            warunek: 'auto',
            naCzas: 1.6,
            stoi: 'meta',
            mowi: msg('To tu! Reszty nie trzeba. To znaczy: nie mam.')
          })
        ],
        puenta: o.jedna(msg('Pięć gwiazdek. Jedna od kota.'), msg('Kurs zaliczony. Na siedzeniu został kot. Wróci po niego.')),
        trud: 2
      }
    }
  },

  wesele: {
    rodzina: 'kierowca',
    poziom: 3,
    gdy: maAuto(4),
    zrob: o => {
      const punkty = przystanki(o, 4, o, 8, 40)
      const kto = o.osoba('narzeczony', 'plener', 4, 24)
      return {
        title: msg('Weselnicy pod chmurką'),
        prosba: o.jedna(
          msg('Goście stoją po trzech wsiach i śpiewają. Pozbieraj ich autem, zanim zmienią repertuar.'),
          msg('Autokar nie przyjechał, bo świadek go sprzedał. Przewieź weselników!')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Zabierz weselników z trzech miejsc'),
            at: kolo(punkty.slice(0, 3)),
            punkty: punkty.slice(0, 3),
            have: 0,
            need: 3,
            stoi: 'lawka',
            warunek: 'auto',
            mowi: msg('Wszyscy w środku! Wujek na dachu, ale to jego decyzja.')
          },
          idz(punkty[3]!, msg('Dowieź weselników na salę'), {
            r: 6,
            warunek: 'auto',
            stoi: 'kram',
            mowi: msg('Gorzko, gorzko! To o kawie z termosu.')
          })
        ],
        puenta: o.jedna(msg('Wesele trwa. Świadek odkupuje autokar.'), msg('Goście dowiezieni. Pan młody znalazł też żonę.')),
        trud: 3
      }
    }
  },

  gazety: {
    rodzina: 'kierowca',
    poziom: 2,
    gdy: o => o.naKolkach,
    zrob: o => {
      const kto = o.osoba('dziennikarka', 'wies')
      const punkty = o.progi(4, kto, 36, 4)
      return {
        title: msg('Gazeta na dwóch kółkach'),
        prosba: o.jedna(
          msg('Nagłówek stygnie! Rozwieź gazety na kółkach, bo pieszo to już będzie historia.'),
          msg('Cztery domy, cztery gazety. Dzwonek obowiązkowy, przepraszanie kur też.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Rozwieź gazety na czymś z kółkami'),
            at: kolo(punkty),
            punkty,
            have: 0,
            need: 4,
            stoi: 'skrzynka',
            niesie: 'listy',
            warunek: 'kolka',
            naCzas: 2.6,
            mowi: msg('Ostatnia trafiła w okno. Otwarte! Prawie.')
          }
        ],
        puenta: o.jedna(msg('Wszyscy już wiedzą. Teraz mogą się nie zgadzać.'), msg('Nakład wyczerpany. Nogi też.')),
        trud: 2
      }
    }
  },

  sanki: {
    rodzina: 'kierowca',
    poziom: 2,
    gdy: o => o.snieg && o.p.gears.includes('sanki'),
    zrob: o => {
      const kto = o.osoba('sasiad', 'wies')
      const punkty = o.rozrzuc(4, kto, 10, 34, undefined, 8)
      if (![kto, ...punkty].every(q => o.podSniegiem(q))) return nie()
      return {
        title: msg('Ekspres „Renifer”'),
        prosba: o.jedna(
          msg('Renifer ma zwolnienie lekarskie. Rozwieź prezenty na sankach. Nos może być zwykły.'),
          msg('Cztery prezenty, jedne sanki, brak komina. Zostaw pod choinką albo pod czymkolwiek.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Rozwieź cztery prezenty na sankach'),
            at: kolo(punkty),
            punkty,
            have: 0,
            need: 4,
            stoi: 'paczka',
            niesie: 'worek',
            warunek: 'sanki',
            mowi: msg('Ho, ho, hop! Ostatni skarpetkowy, jak co roku.')
          }
        ],
        puenta: o.jedna(msg('Wszyscy dostali skarpety. Wszyscy udają radość.'), msg('Renifer wysłał kartkę: „Dziękuję, leżę”.')),
        trud: 2
      }
    }
  },

  regaty: {
    rodzina: 'kierowca',
    poziom: 2,
    zrob: o => {
      const kto = o.osoba('kapitan', 'woda', 0, o.R)
      const {punkty, meta} = boje(o, kto, 4, 8, 18)
      return {
        title: msg('Regaty o złotą dętkę'),
        prosba: o.jedna(
          msg('Opłyń cztery boje. Wiatr w żagle, woda w buty, a skarga do kapitanatu.'),
          msg('Regaty! Startuje każdy, kto nie tonie. Cztery boje i po dętce.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Opłyń cztery boje'),
            at: kolo(punkty),
            punkty,
            have: 0,
            need: 4,
            stoi: 'pacholek',
            warunek: 'statek',
            czas: REJS_MS
          },
          doBrzegu(meta, msg('Finisz! Mewy robią falę. Meksykańską.'))
        ],
        puenta: o.jedna(msg('Złota dętka wręczona. Trochę schodzi z niej powietrze.'), msg('Zwycięstwo o pół wiosła.')),
        trud: 3
      }
    }
  },

  rejs: {
    rodzina: 'kierowca',
    zrob: o => {
      const kto = o.osoba('kapitan', 'woda', 0, o.R)
      const {punkty, meta} = boje(o, kto, 1, 14, 34)
      return {
        title: msg('Rejs po horyzont'),
        prosba: o.jedna(
          msg('Od lat mówię, że sprawdzę, co jest za tamtą boją. Popłyń za mnie i opowiedz. Łódkę pożyczę.'),
          msg('Łódka stęskniła się za wodą. Przewietrz ją, tylko oddaj przed kolacją.')
        ),
        kto,
        kroki: [
          {
            co: 'idz',
            text: msg('Dopłyń do dalekiej boi'),
            at: kolo(punkty),
            punkty,
            have: 0,
            need: 1,
            stoi: 'pacholek',
            warunek: 'statek',
            czas: REJS_MS,
            mowi: msg('Za boją jest druga strona boi. Bardzo podobna.')
          },
          doBrzegu(meta, msg('I co tam było? Woda? Wiedziałem. Tyle lat się wahałem.'))
        ],
        puenta: o.jedna(
          msg('Horyzont sprawdzony. Stoi tam, gdzie stał.'),
          msg('Łódka przewietrzona, kapitan wzruszony, kolacja jeszcze ciepła.')
        ),
        trud: 2
      }
    }
  },

  pasazer: {
    rodzina: 'kierowca',
    poziom: 1,
    gdy: o => o.pociagi(o.R).some(t => o.stacje(0, o.R).some(s => t.stops.includes(s.id))),
    zrob: o => {
      const w = o.g.world
      const t = o.jedna(...o.pociagi(o.R).filter(train => train.stops.some(id => w.stations.has(id))))
      const [a, b] = t.stops
        .map(id => w.stations.get(id))
        .filter(s => s !== undefined)
        .sort((s, q) => distance(s.x, s.y, o.x, o.y) - distance(q.x, q.y, o.x, o.y))
      if (!a || !b || distance(a.x, a.y, o.x, o.y) > o.R) return nie()
      const start = o.obok(a.x, a.y, 2) ?? nie()
      const kto = postac('kontroler', start.x, start.y)
      return {
        title: msg('Tajemniczy pasażer'),
        prosba: o.jedna(
          msg('Przejedź się pociągiem i sprawdź, czy dojeżdża. Ja nie wsiadam, bo wiem za dużo.'),
          msg('Udawaj, że to zwykła podróż. Wzdychaj, patrz w okno, jedz jajko.')
        ),
        kto,
        kroki: [
          idz(b, msg('Dojedź pociągiem na przystanek: {stacja}', {stacja: b.name}), {
            r: 9,
            nazwa: {co: 'stacja', id: b.id},
            warunek: 'pociag',
            kto,
            mowi: msg('Dojechał! Do protokołu: „Kołysało, ale czule”.')
          })
        ],
        puenta: o.jedna(msg('Ocena: cztery na pięć. Jajko było twarde.'), msg('Raport tajny. Czytała go już cała kolej.')),
        trud: 3
      }
    }
  }
} as const satisfies Record<string, Rodzaj>
