import {msg} from '../../shared/i18n/tlumacz.ts'
import {gadaj, idz, policz, type Rodzaj, szukaj, wszedzie, zrob} from './rodzaj.ts'
import {nie} from './okolica.ts'

/** Zanieś, przynieś, pozamiataj: posłaniec i kuchnia polowa */
export const DORECZENIA = {
  garnek: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const {kto: do_, wies} = o.sasiednia('gospodyni', kto)
      const dokad = wies ? msg('Zanieś garnek. Wieś: {wies}', {wies: wies.name}) : msg('Zanieś garnek pod wskazany dom')
      return {
        title: msg('Garnek babci'),
        prosba: o.jedna(
          msg('Pożyczyłam ten garnek w 1994. Chyba czas oddać. Tylko nie zaglądaj do środka.'),
          msg('Oddaj ten garnek, zanim po niego przyjdą. I powiedz, że był pożyczony na chwilę.')
        ),
        kto,
        kroki: [
          gadaj(do_, dokad, msg('Mój garnek! A gdzie pokrywka? Bez pokrywki to jest miska.'), {
            niesie: 'garnek',
            ...(wies && {nazwa: {co: 'wies', id: wies.id}})
          }),
          gadaj(kto, msg('Wróć po pokrywkę'), msg('Pokrywka? Aaa, ta! Leżała na kocie. Kot się obraził.')),
          gadaj(do_, msg('Zanieś pokrywkę'), msg('Pasuje jak ulał. Zupy z tego nie będzie, ale komplet jest.'), {niesie: 'pokrywka'})
        ],
        puenta: o.jedna(
          msg('Trzydzieści lat czekania i dwa kursy. Szybciej niż poczta.'),
          msg('Garnek w domu, pokrywka w domu. Teraz zginęła chochla.')
        ),
        trud: 1
      }
    }
  },

  rosol: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('kucharz', 'wies')
      const {kto: do_} = o.sasiednia('dziadek', kto)
      return {
        title: msg('Rosół na czas'),
        prosba: o.jedna(
          msg('Rosół właśnie zszedł z ognia. Dziadek je tylko gorący. Letni oddaje psu.'),
          msg('To niedzielny rosół. Ma dojechać, zanim zrobi się poniedziałkowy.')
        ),
        kto,
        kroki: [
          gadaj(do_, msg('Zanieś rosół, zanim wystygnie'), msg('Parzy! Czyli dobry. Makaron sobie doniosę.'), {
            niesie: 'termos',
            naCzas: 1.7
          })
        ],
        puenta: o.jedna(msg('Jeszcze pluska, jeszcze paruje. Medal z marchewki.'), msg('Dziadek mówi, że za słony. To u niego pochwała.')),
        trud: 2
      }
    }
  },

  poczta: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('listonoszka', 'wies')
      const progi = o.progi(5, kto, 24)
      return {
        title: msg('Pięć listów'),
        prosba: o.jedna(
          msg('Mam pięć listów i jedną sprawną nogę. Weźmiesz listy czy nogę?'),
          msg('Rozniesiesz pięć listów? W trzech są rachunki, więc nie czekaj na uściski.')
        ),
        kto,
        kroki: [
          wszedzie(progi, msg('Roznieś listy do pięciu domów'), msg('Wrzuć list'), {niesie: 'listy', stoi: 'skrzynka'}),
          gadaj(kto, msg('Wróć z pustą torbą'), msg('Pusta? Naprawdę? U mnie zawsze coś zostaje na święta.'))
        ],
        puenta: o.jedna(
          msg('Wszystko doręczone tego samego dnia. Proszę nikomu nie mówić, bo się przyzwyczają.'),
          msg('Pięć na pięć. Awizo w tym miesiącu nie będzie.')
        ),
        trud: 2
      }
    }
  },

  tort: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('kucharz', 'wies')
      const do_ = o.osoba('sasiadka', 'wies', 14, o.R, kto)
      return {
        title: msg('Tort, trzy piętra'),
        prosba: o.jedna(
          msg('Trzy piętra, sto lat i ani jednego podskoku. Kto biegnie, ten zeskrobuje.'),
          msg('Zanieś tort. Spacerkiem! Poprzedni dojechał jako naleśnik.')
        ),
        kto,
        kroki: [
          gadaj(do_, msg('Zanieś tort, tylko bez biegania'), msg('Wszystkie piętra na miejscu! Myślałam, że to się nie zdarza.'), {
            niesie: 'tort',
            warunek: 'spokojnie'
          })
        ],
        puenta: o.jedna(msg('Sto lat odśpiewane. Fałszowali, ale równo.'), msg('Solenizantka zdmuchnęła świeczki i pół kremu.')),
        trud: 2
      }
    }
  },

  bukiet: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('narzeczony', 'wies')
      const [prog] = o.progi(1, kto, o.R * 0.7, 10)
      const krzak = o.plener(8, 13, prog)
      return {
        title: msg('Cichy wielbiciel'),
        prosba: o.jedna(
          msg('Zostaw to pod drzwiami i zapukaj. Ja się wstydzę. Od czterech lat.'),
          msg('Kwiaty pod drzwi, pukasz i znikasz. Ja będę stał tu i się rumienił.')
        ),
        kto,
        kroki: [
          zrob(prog!, msg('Zostaw bukiet pod drzwiami'), msg('Zapukaj'), {
            niesie: 'bukiet',
            mowi: msg('Ktoś idzie! Dywan szura. W nogi!')
          }),
          idz(krzak, msg('Schowaj się, zanim otworzą'), {
            naCzas: 2.2,
            mowi: msg('Uff. Drzwi się otworzyły i słychać było: „O, znowu nie rachunek”.')
          }),
          gadaj(kto, msg('Opowiedz, jak poszło'), msg('Uśmiechnęła się? Naprawdę? Za rok może się podpiszę.'))
        ],
        puenta: o.jedna(msg('Miłość kwitnie. Nadawca nadal nieznany.'), msg('Kwiaty stoją w wazonie. Wielbiciel stoi za płotem.')),
        trud: 2
      }
    }
  },

  walizka: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('zawiadowca', o.stacje(0, 45).length ? 'stacja' : 'wies', 0)
      const a = o.osoba('sasiad', 'wies', 8, o.R, kto)
      const b = o.osoba('turystka', 'wies', 4, 30, a)
      const c = o.osoba('dziadek', 'wies', 4, 30, b)
      return {
        title: msg('Walizka bez kartki'),
        prosba: o.jedna(
          msg('Stoi tu od wtorku i tyka. To budzik, sprawdziłem uchem. Znajdź właściciela.'),
          msg('Ktoś zapomniał walizki. Ciężka, więc na pewno same prezenty. Oddasz?')
        ),
        kto,
        kroki: [
          gadaj(a, msg('Zapytaj o walizkę pierwszą osobę'), msg('Moja miała kółka. Spytaj tę turystkę obok, ona ciągle coś gubi.'), {
            niesie: 'walizka'
          }),
          gadaj(b, msg('Zapytaj następną osobę'), msg('Nie moja, moja jest w innym mieście. Ale dziadek dwa domy dalej szuka budzika.'), {
            niesie: 'walizka'
          }),
          gadaj(c, msg('Oddaj walizkę dziadkowi'), msg('Mój budzik! I drugie skarpety! Myślałem, że pociąg je zjadł.'), {niesie: 'walizka'})
        ],
        puenta: o.jedna(
          msg('Budzik zadzwonił. Dziadek wreszcie wie, że jest wtorek.'),
          msg('Walizka u siebie. W środku była druga walizka.')
        ),
        trud: 1
      }
    }
  },

  plotka: {
    rodzina: 'poslaniec',
    start: true,
    zrob: o => {
      const kto = o.osoba('sasiadka', 'wies')
      const a = o.osoba('gospodarz', 'wies', 4, 28, kto)
      const b = o.osoba('babcia', 'wies', 4, 28, a)
      const c = o.osoba('soltys', 'wies', 4, 28, b)
      return {
        title: msg('Podaj dalej'),
        prosba: o.jedna(
          msg('Tylko nikomu nie mów: sołtys kupił nowy rower. No leć, powiedz wszystkim.'),
          msg('Mam sekret i muszę się nim podzielić. Sołtys kupił rower. Podaj dalej.')
        ),
        kto,
        kroki: [
          gadaj(a, msg('Powtórz plotkę: sołtys kupił rower'), msg('Sołtys kupił traktor?! Za nasze?! Powiedz babci, ona musi usiąść.')),
          gadaj(b, msg('Powtórz plotkę: sołtys kupił traktor'), msg('Sołtys kupił lokomotywę?! Wiedziałam. Idź i spytaj go w oczy.')),
          gadaj(c, msg('Zapytaj sołtysa o lokomotywę'), msg('Jaką lokomotywę? Dostałem dzwonek do roweru. Używany.'))
        ],
        puenta: o.jedna(
          msg('Wieczorem cała okolica wie, że sołtys leci w kosmos.'),
          msg('Wiadomość obiegła wieś szybciej niż gazeta. I ciekawiej.')
        ),
        trud: 1
      }
    }
  },

  klucze: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('gospodyni', 'wies')
      const do_ = o.osoba('gospodarz', 'plener', 18, o.R, kto)
      return {
        title: msg('Klucze do obory'),
        prosba: o.jedna(
          msg('Pojechał w pole, a klucze zostawił na stole. Obok kanapek. Kanapki już zjadłam.'),
          msg('Zanieś mu klucze. Stoi w polu i udaje, że wszystko idzie zgodnie z planem.')
        ),
        kto,
        kroki: [
          gadaj(
            do_,
            msg('Znajdź gospodarza w polu i oddaj klucze'),
            msg('O, klucze! A kanapki? Trudno. Powiedz, że niczego nie zapomniałem.'),
            {niesie: 'klucze'}
          ),
          gadaj(kto, msg('Wróć z odpowiedzią'), msg('Niczego nie zapomniał, tak? To czyje są te buty przy drzwiach?'))
        ],
        puenta: o.jedna(msg('Klucze doręczone. Gospodarz wraca na bosaka.'), msg('Obora otwarta, honor uratowany, buty w drodze.')),
        trud: 0
      }
    }
  },

  pranie: {
    rodzina: 'poslaniec',
    start: true,
    pewna: true,
    zrob: o => {
      const kto = o.osoba('gospodyni', 'przydomu')
      const punkty = o.rozrzuc(5, kto, 5, 20)
      return {
        title: msg('Wiatr i pranie'),
        prosba: o.jedna(
          msg('Wiatr porwał całe pranie! Pozbieraj, zanim sąsiedzi obejrzą kalesony.'),
          msg('Pięć sztuk bielizny lata po okolicy. Dwie w groszki. Proszę nie komentować.')
        ),
        kto,
        kroki: [
          wszedzie(punkty, msg('Pozbieraj rozwiane pranie'), msg('Złap'), {stoi: 'pranie', niesie: 'kosz'}),
          gadaj(kto, msg('Oddaj kosz z praniem'), msg('Wszystko jest! O, i jedna cudza skarpeta. Procent od wiatru.'), {niesie: 'kosz'})
        ],
        puenta: o.jedna(msg('Pranie wisi znowu. Tym razem na sześciu klamerkach.'), msg('Kalesony uratowane. Sąsiedzi rozczarowani.')),
        trud: 2
      }
    }
  },

  paczka: {
    rodzina: 'poslaniec',
    zrob: o => {
      const kto = o.osoba('kurierka', 'wies')
      const [a, b, c] = o.progi(3, kto, 40, 6)
      return {
        title: msg('Paczka „ten żółty dom”'),
        prosba: o.jedna(
          msg('Na paczce jest napisane: „ten żółty dom, trzeci od kota”. Kot się przeprowadził.'),
          msg('Adres zmył deszcz. Popukaj tu i tam, ktoś się przyzna.')
        ),
        kto,
        kroki: [
          zrob(a!, msg('Zapukaj do pierwszego domu'), msg('Zapukaj'), {
            niesie: 'paczka',
            mowi: msg('Zza drzwi: „Nie zamawiałam! A co jest w środku?”')
          }),
          zrob(b!, msg('Zapukaj do drugiego domu'), msg('Zapukaj'), {
            niesie: 'paczka',
            mowi: msg('Zza drzwi: „Nie ma nikogo w domu!”. Przekonujące.')
          }),
          zrob(c!, msg('Zapukaj do trzeciego domu'), msg('Zapukaj'), {
            niesie: 'paczka',
            mowi: msg('„No wreszcie! Kocie, twoja paczka przyszła!”')
          })
        ],
        puenta: o.jedna(msg('Paczka była dla kota. W środku karton. Kot zachwycony.'), msg('Podpisano łapką. System to przyjął.')),
        trud: 1
      }
    }
  },

  // --- Kuchnia polowa ---

  grzyby: {
    rodzina: 'kuchnia',
    start: true,
    gdy: o => o.znaleziska('grzyby') >= 6,
    zrob: o => {
      const kto = o.osoba('kucharz', 'wies')
      const n = o.ile(3, 4)
      return {
        title: msg('Zupa dnia: grzybowa'),
        prosba: o.jedna(
          msg('W karcie stoi „grzybowa”, a w garnku stoi woda. Ratuj, ludzie już siedzą.'),
          msg('Przynieś grzyby. Takie, po których goście wracają. Najlepiej sami.')
        ),
        kto,
        kroki: [
          policz({co: 'znalezisko', grupa: 'grzyby'}, n, msg('Zbierz grzyby w lesie')),
          gadaj(kto, msg('Zanieś grzyby kucharzowi'), msg('Ten z kropkami odkładam. Dla krytyka.'), {niesie: 'kosz'})
        ],
        puenta: o.jedna(msg('Zupa wyszła. Goście też, ale wrócą.'), msg('Grzybowa uratowana. Krytyk dostał pomidorową.')),
        trud: 3
      }
    }
  },

  kwiaty: {
    rodzina: 'kuchnia',
    start: true,
    gdy: o => o.znaleziska('kwiaty') >= 6,
    zrob: o => {
      const kto = o.osoba('narzeczony', 'wies')
      const n = o.ile(3, 4)
      return {
        title: msg('Rocznica była wczoraj'),
        prosba: o.jedna(
          msg('Zapomniałem o rocznicy. Potrzebne kwiaty. Dużo. I wehikuł czasu, ale zacznijmy od kwiatów.'),
          msg('Nazbieraj kwiatów, a ja poćwiczę minę, że to od początku był plan.')
        ),
        kto,
        kroki: [
          policz({co: 'znalezisko', grupa: 'kwiaty'}, n, msg('Zbierz kwiaty na łące')),
          gadaj(kto, msg('Oddaj kwiaty'), msg('Piękne! Powiem, że rosły tak specjalnie od roku.'), {niesie: 'bukiet'})
        ],
        puenta: o.jedna(msg('Przyjęte. Następna rocznica za rok i jeden dzień.'), msg('Wybaczone. Warunkowo, z terminem.')),
        trud: 3
      }
    }
  },

  konfitury: {
    rodzina: 'kuchnia',
    start: true,
    gdy: o => o.znaleziska('owoce') >= 6,
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const n = o.ile(3, 5)
      return {
        title: msg('Czterdzieści słoików'),
        prosba: o.jedna(
          msg('Słoiki umyte, cukier czeka, a owoce same nie przyjdą. Dawniej przychodziły.'),
          msg('Przynieś owoce. Zjesz po drodze jeden, udam, że nie widzę. Dwa zobaczę.')
        ),
        kto,
        kroki: [
          policz({co: 'znalezisko', grupa: 'owoce'}, n, msg('Zbierz owoce')),
          gadaj(kto, msg('Zanieś owoce babci'), msg('Coś mało. Pokaż język. No właśnie.'), {niesie: 'kosz'})
        ],
        puenta: o.jedna(
          msg('Będzie czterdzieści słoików. Trzydzieści dziewięć dostanie rodzina, czy chce, czy nie.'),
          msg('Konfitury bulgocą. Osy też już wiedzą.')
        ),
        trud: 3
      }
    }
  },

  ludziki: {
    rodzina: 'kuchnia',
    start: true,
    gdy: o => o.znaleziska('las') >= 6,
    zrob: o => {
      const kto = o.osoba('artystka', 'wies')
      const n = o.ile(3, 4)
      return {
        title: msg('Armia z kasztanów'),
        prosba: o.jedna(
          msg('Lepię armię ludzików. Mam zapałki, mam wizję, nie mam wojska. Las pełen rekrutów.'),
          msg('Przynieś skarby z lasu. Zrobię z nich sołtysa. Będzie podobny, bo też z szyszki.')
        ),
        kto,
        kroki: [
          policz({co: 'znalezisko', grupa: 'las'}, n, msg('Zbierz szyszki, kasztany albo pióra')),
          gadaj(kto, msg('Oddaj leśne skarby'), msg('Ten ma charakter! Ten będzie generałem. A ten będzie jego koniem.'), {niesie: 'worek'})
        ],
        puenta: o.jedna(
          msg('Wystawa otwarta. Generałowi odpadła noga, ale trzyma fason.'),
          msg('Armia gotowa. Wojny nie będzie, bo zjadła ją wiewiórka.')
        ),
        trud: 3
      }
    }
  },

  muszle: {
    rodzina: 'kuchnia',
    gdy: o => o.znaleziska('plaza') >= 5,
    zrob: o => {
      const kto = o.osoba('turystka', 'plener')
      return {
        title: msg('Pamiątki dla szwagra'),
        prosba: o.jedna(
          msg('Szwagier prosił o pamiątkę, a ja wydałam wszystko na gofry. Znajdź coś darmowego.'),
          msg('Potrzebne trzy ładne rzeczy z ziemi. Powiem, że drogie.')
        ),
        kto,
        kroki: [
          policz({co: 'znalezisko', grupa: 'plaza'}, 3, msg('Znajdź trzy pamiątki')),
          gadaj(kto, msg('Oddaj pamiątki'), msg('Cudne! Odkleję tylko piasek i dokleję cenę.'), {niesie: 'worek'})
        ],
        puenta: o.jedna(msg('Szwagier wzruszony. Postawił to w toalecie.'), msg('Pamiątka autentyczna. Gofry też były.')),
        trud: 3
      }
    }
  },

  palec: {
    rodzina: 'kuchnia',
    zrob: o => {
      const {at, water} = o.lowisko()
      const cm = o.miara(water)
      const kto = o.osoba('soltys', 'plener', 3, 14, at)
      return {
        title: msg('Większa niż palec sołtysa'),
        prosba: o.jedna(
          msg('Mówią, że tu biorą tylko takie jak mój palec. Złów większą i zamknij im usta.'),
          msg('W gazecie napisali, że mamy w wodzie same kijanki. Potrzebny dowód. Długi.')
        ),
        kto,
        kroki: [
          policz({co: 'ryba', min: cm}, 1, msg('Złów rybę, która ma co najmniej {cm} cm', {cm}), {at: {...at, r: 12}}),
          gadaj(kto, msg('Pokaż rybę sołtysowi'), msg('Ho, ho! Mierzymy od ogona do końca opowieści.'), {niesie: 'ryba'})
        ],
        puenta: o.jedna(msg('Ryba trafiła do gazety. Na zdjęciu trzyma ją sołtys.'), msg('Palec sołtysa oficjalnie przegrał.')),
        trud: 4
      }
    }
  },

  uszna: {
    rodzina: 'kuchnia',
    poziom: 2,
    zrob: o => {
      const {at} = o.lowisko()
      const kto = o.osoba('kucharz', 'wies')
      return {
        title: msg('Zupa rybna bez ryby'),
        prosba: o.jedna(
          msg('Mam wodę, sól i marchewkę. Do zupy rybnej brakuje mi szczegółu. Dwóch szczegółów.'),
          msg('Dwie ryby poproszę. Byle nie but, buty już dawałem w zeszłym tygodniu.')
        ),
        kto,
        kroki: [
          policz({co: 'ryba'}, 2, msg('Złów dwie ryby'), {at: {...at, r: 12}}),
          gadaj(kto, msg('Zanieś ryby kucharzowi'), msg('Świeże! Jedna mrugnęła. Udajmy, że nie.'), {niesie: 'ryba'})
        ],
        puenta: o.jedna(msg('Zupa rybna z rybą. Nowość w karcie.'), msg('Goście proszą o dokładkę i o ości na wynos.')),
        trud: 5
      }
    }
  },

  wiadra: {
    rodzina: 'kuchnia',
    zrob: o => {
      const {brzeg} = o.woda(o.R * 0.8)
      const kto = o.osoba('gospodarz', 'plener', 10, 26, brzeg)
      const woda = (text: Parameters<typeof zrob>[1]) => zrob(brzeg, text, msg('Nabierz wody'))
      return {
        title: msg('Pomidory mdleją'),
        prosba: o.jedna(
          msg('Pomidory mdleją, a wąż ogrodowy uciekł. Taki naprawdę, z oczami. Wiadrem, proszę.'),
          msg('Dwa wiadra wody. Tylko nie biegnij, bo dowieziesz samo wiadro.')
        ),
        kto,
        kroki: [
          woda(msg('Nabierz wody')),
          gadaj(kto, msg('Zanieś wiadro, nie rozlewaj'), msg('Wypiły. Jeden pomidor beknął. Jeszcze raz!'), {
            niesie: 'wiadro',
            warunek: 'spokojnie'
          }),
          woda(msg('Nabierz drugie wiadro')),
          gadaj(kto, msg('Zanieś drugie wiadro'), msg('Stoją prosto, jak na apelu!'), {niesie: 'wiadro', warunek: 'spokojnie'})
        ],
        puenta: o.jedna(msg('Pomidory uratowane. Za tydzień polecą w czyjąś głowę.'), msg('Grządka pije zdrowie wszystkich wiader.')),
        trud: 2
      }
    }
  },

  przepis: {
    rodzina: 'kuchnia',
    zrob: o => {
      const kto = o.osoba('kucharz', 'wies')
      const a = o.osoba('babcia', 'wies', 4, 34, kto)
      const b = o.osoba('dziadek', 'wies', 4, 34, a)
      const c = o.osoba('sasiadka', 'wies', 4, 34, b)
      return {
        title: msg('Przepis w trzech głowach'),
        prosba: o.jedna(
          msg('Przepis na pierogi znają trzy osoby. Każda jedną trzecią. Nie rozmawiają ze sobą od wesela.'),
          msg('Zbierz przepis po kawałku. Mnie babcia nie powie, bo kiedyś dodałem ketchup.')
        ),
        kto,
        kroki: [
          gadaj(a, msg('Zapytaj babcię o ciasto'), msg('Mąka, woda i cierpliwość. Cierpliwości dwie szklanki.')),
          gadaj(b, msg('Zapytaj dziadka o farsz'), msg('Ser, ziemniaki, cebula. Cebuli tyle, żeby sąsiad płakał.')),
          gadaj(c, msg('Zapytaj sąsiadkę o ostatni składnik'), msg('Ten sąsiad to mój mąż. Dodaj masła. Zawsze dodaj masła.')),
          gadaj(kto, msg('Wróć z całym przepisem'), msg('Masło! Oczywiście! A ja przez dwadzieścia lat dawałem margarynę.'), {
            niesie: 'ksiazka'
          })
        ],
        puenta: o.jedna(
          msg('Pierogi wyszły takie, że trzy głowy usiadły przy jednym stole.'),
          msg('Przepis zapisany. Kucharz już go zgubił.')
        ),
        trud: 1
      }
    }
  },

  zakupy: {
    rodzina: 'kuchnia',
    poziom: 2,
    gdy: o => o.p.money >= 120,
    zrob: o => {
      const sklep = o.domy(0, o.R).find(b => b.type === 'kram' || b.type === 'elektronika') ?? nie()
      const at = o.podDomem(sklep) ?? nie()
      const kto = o.osoba('babcia', 'wies')
      return {
        title: msg('Paragon poproszę'),
        prosba: o.jedna(
          msg('Sprzedawca mówi, że nikt u niego nie kupuje. Kup cokolwiek i przynieś paragon, bo popłacze się na dobre.'),
          msg('Idź i zrób zakupy. Obojętne jakie. Mnie potrzebny paragon do kolekcji.')
        ),
        kto,
        kroki: [
          policz({co: 'zakup'}, 1, msg('Kup cokolwiek w sklepie'), {at: {...at, r: 8}}),
          gadaj(kto, msg('Pokaż paragon'), msg('Z pieczątką! Wkleję obok tego z 1978.'), {niesie: 'paczka'})
        ],
        puenta: o.jedna(msg('Sprzedawca uśmiecha się pierwszy raz od otwarcia.'), msg('Gospodarka ruszyła. Paragon jest w ramce.')),
        trud: 3
      }
    }
  },

  zguba: {
    rodzina: 'tropiciel',
    zrob: o => {
      const kto = o.osoba('babcia', 'wies')
      const gdzie = o.plener(8, 26, kto)
      return {
        title: msg('Okulary z ostatniej chwili'),
        prosba: o.jedna(
          msg('Zgubiłam okulary. Szukałabym sama, ale nie mam okularów.'),
          msg('Gdzieś tu spadły mi okulary. Albo tam. Bez nich wszystko jest „gdzieś tu”.')
        ),
        kto,
        kroki: [
          szukaj(o, gdzie, 9, msg('Przeszukaj trawę w zaznaczonym kole'), msg('Podnieś'), {
            stoi: 'lupa',
            mowi: msg('Są! Leżą obok drugich okularów. Te drugie są sprzed roku.')
          }),
          gadaj(kto, msg('Oddaj okulary babci'), msg('Och! To tak wyglądasz? Myślałam, że to krzak mówi.'))
        ],
        puenta: o.jedna(msg('Babcia widzi wszystko. Sąsiedzi zaciągnęli firanki.'), msg('Okulary na nosie. Teraz zginął nos. Nie, jest.')),
        trud: 2
      }
    }
  }
} as const satisfies Record<string, Rodzaj>
