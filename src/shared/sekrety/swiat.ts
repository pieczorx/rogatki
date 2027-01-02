import type {Sekret} from './typy.ts'

/** Budynki, drogi, woda, rzeczy, nazwy, ekran, daty, wspólne i bardzo rzadkie */
export default {
  zawroty: {
    dzial: 'ekran',
    nazwa: 'Zawrót głowy',
    opis: 'Dziesięć kliknięć w poziom i liczba nie wie, gdzie góra.',
    trop: 'Jedna liczba na ekranie nie lubi, gdy się ją szturcha.',
    ekran: true
  },

  // --- Budynki ---
  wieza: {
    dzial: 'budynki',
    nazwa: 'To ona zaczęła',
    opis: 'Krzywa Wieża w Pizzy przechyla się, gdy ktoś się o nią oprze. Potem udaje, że tak było.',
    trop: 'Jest wieża, przy której lepiej się nie opierać. Oprzyj się.'
  },
  lwiorybka: {
    dzial: 'budynki',
    nazwa: 'Prysznic z pamiątką',
    opis: 'Plująca Lwiorybka opluwa każdego, kto robi jej zdjęcie.',
    trop: 'Pół lew, pół ryba i wcale nie lubi aparatów.'
  },
  poklon: {
    dzial: 'budynki',
    nazwa: 'Poznał swojego',
    opis: 'Największy Pieróg Świata kłania się każdemu, kto nosi pieroga na głowie.',
    trop: 'Największe danie świata zna maniery. Trzeba się tylko odpowiednio ubrać.'
  },
  prawko: {
    dzial: 'budynki',
    nazwa: 'Zdane za pierwszym razem',
    opis: 'Trzy okrążenia autem wokół Pałacu Kultury i Nauki Jazdy dają prawo jazdy. Na minutę.',
    trop: 'Pewien pałac uczy jeździć w kółko. Egzamin to trzy okrążenia.'
  },
  szkielet: {
    dzial: 'budynki',
    nazwa: 'Kości na spacerze',
    opis: 'Szkielet z Muzeum dinozaurów wychodzi nocą rozprostować kości i wraca przed świtem.',
    trop: 'Nocą jedno z muzeów ma o jeden eksponat mniej.'
  },
  grzyby: {
    dzial: 'budynki',
    nazwa: 'Grzyby na sto watów',
    opis: 'Przy elektrowni atomowej grzyby świecą w nocy. Smakują prądem.',
    trop: 'Jest miejsce, gdzie na nocne grzybobranie nie trzeba latarki.'
  },
  klauni: {
    dzial: 'budynki',
    nazwa: 'Dwunastu na pokładzie',
    opis: 'Z malucha pod cyrkiem wysiadło dwunastu klaunów. Trzynasty szuka butów.',
    trop: 'Pod cyrkiem małe auto mieści więcej, niż ma foteli.'
  },
  escape: {
    dzial: 'budynki',
    nazwa: 'Telefon do przyjaciela',
    opis: 'Ktoś z escape roomu wygląda przez okno i prosi o podpowiedź.',
    trop: 'Godzina na wyjście minęła dawno temu. Posłuchaj, kto woła z okna.'
  },
  szyldy: {
    dzial: 'budynki',
    nazwa: 'Wojna na szyldy',
    opis: 'Dwa bary obok siebie licytują się na szyldy: od ulicy do całej galaktyki.',
    trop: 'Postaw dwa bary ściana w ścianę i czytaj, co piszą na dachach.'
  },
  syrenka: {
    dzial: 'budynki',
    nazwa: 'Pani od machania',
    opis: 'Kopenhaska Syrenka 105 macha każdemu statkowi. Żaden jeszcze nie odmachał.',
    trop: 'Na pewnym kamieniu siedzi ktoś, kto lubi statki. Przepłyń obok.'
  },

  // --- Drogi i policja ---
  cukiernia: {
    dzial: 'drogi',
    nazwa: 'Przerwa na pączka',
    opis: 'Policja staje w środku pościgu, bo właśnie minęła cukiernię.',
    trop: 'Policja ma jedną słabość. Jest okrągła i z lukrem.'
  },
  'salut-strazy': {
    dzial: 'drogi',
    nazwa: 'Droga dla bohaterów',
    opis: 'Przed wozem strażackim na sygnale wszyscy zjeżdżają na bok i salutują.',
    trop: 'Czerwony wóz z drabiną, syrena i pełna ulica.'
  },
  nalesnik: {
    dzial: 'drogi',
    nazwa: 'Naleśnik ze śniegu',
    opis: 'Walec Romek robi naleśnik z każdej śnieżki. Dżem trzeba mieć własny.',
    trop: 'Romek wyrówna wszystko. Rzuć mu coś zimnego.'
  },
  kapiel: {
    dzial: 'drogi',
    nazwa: 'Kąpiel z napędem',
    opis: 'W deszczu Wanna z napędem napełnia się pianą. Kaczuszka jest w zestawie.',
    trop: 'Jest auto, które na deszcz czeka z korkiem w środku.'
  },
  meleks: {
    dzial: 'drogi',
    nazwa: 'Król autostrady',
    opis: 'Za Meleksem na autostradzie jedzie cała kolumna. Trąbi na trzy głosy.',
    trop: 'Najwolniejsze auto zabierz na najszybszą drogę.'
  },
  rondo: {
    dzial: 'drogi',
    nazwa: 'Który to był zjazd?',
    opis: 'Kierowca wjechał na rondo i kręci kółka. Po kilku znajduje wyjście i jest z siebie dumny.',
    trop: 'Stań przy rondzie i policz, ile razy minie cię to samo auto.',
    ekran: true
  },
  pobudka: {
    dzial: 'drogi',
    nazwa: 'Ulica już nie śpi',
    opis: 'O szóstej śmieciarka zapala światła w całej ulicy. I kilka awantur.',
    trop: 'Szósta rano, jedno głośne auto i koniec spania dla sąsiadów.'
  },

  // --- Woda ---
  zyczenie: {
    dzial: 'woda',
    nazwa: 'Jedno życzenie',
    opis: 'Złota rybka spełnia życzenie o bogactwie. Daje złotówkę.',
    trop: 'Jest ryba, która spełnia życzenia. Budżet ma skromny.'
  },
  potwor: {
    dzial: 'woda',
    nazwa: 'Znowu rozmazany',
    opis: 'Potwór z jeziora pozował do zdjęcia. Jak zawsze wyszedł nieostry.',
    trop: 'W jeziorze coś mieszka. Weź aparat i nie licz na ostrość.'
  },
  bilet87: {
    dzial: 'woda',
    nazwa: 'Ważny do odwołania',
    opis: 'Bilet z 1987 nadal jest ważny. Nikt go nigdy nie odwołał.',
    trop: 'Woda oddaje stare bilety. Przejedź się z takim pociągiem i poczekaj na kontrolę.'
  },
  list: {
    dzial: 'woda',
    nazwa: 'Poczta butelkowa',
    opis: 'List w butelce wysłał maszynista, który spóźnia się od lat.',
    trop: 'Nie każda butelka na brzegu jest pusta.'
  },
  klapa: {
    dzial: 'woda',
    nazwa: 'Wyciąg dla pieszych',
    opis: 'Most zwodzony wstał razem z pieszym. Ręce bolą, ale widok jest za darmo.',
    trop: 'Gdy na moście dzwoni dzwonek, wszyscy grzecznie schodzą. Prawie wszyscy.'
  },
  lodowka: {
    dzial: 'woda',
    nazwa: 'Zimny rejs',
    opis: 'Rzeką płynęła lodówka, a na niej kaczka. Kaczka wyglądała na kapitana.',
    trop: 'Usiądź nad rzeką i patrz, co niesie. Czasem niesie sprzęt domowy.'
  },

  // --- Ubrania i rzeczy ---
  semafor: {
    dzial: 'rzeczy',
    nazwa: 'Stój, to czapka',
    opis: 'Maszynista przyhamował przed semaforem, który ktoś nosi na głowie.',
    trop: 'Maszyniści słuchają każdego semafora. Nawet takiego, który ma nogi.'
  },
  pacholek: {
    dzial: 'rzeczy',
    nazwa: 'Uwaga, roboty',
    opis: 'Z pachołkiem na głowie auta omijają cię jak remont.',
    trop: 'Kierowcy omijają każdy remont. Włóż go na głowę i wyjdź na ulicę.',
    ekran: true
  },
  krowy: {
    dzial: 'rzeczy',
    nazwa: 'Sałatka na głowie',
    opis: 'Krowy chodzą za każdym, kto nosi wianek z chabrów. Patrzą mu na czubek głowy.',
    trop: 'Kwiaty na głowie, łąka za miastem i ktoś bardzo głodny.'
  },
  bileciki: {
    dzial: 'rzeczy',
    nazwa: 'Bileciki do kontroli',
    opis: 'W czapce konduktora wszyscy na peronie nagle szukają biletów.',
    trop: 'Jedna czapka sprawia, że cały peron sprawdza kieszenie.'
  },
  szczeka: {
    dzial: 'rzeczy',
    nazwa: 'Zguba się znalazła',
    opis: 'Babcia poznała swoją sztuczną szczękę. Ma drugą, więc ta jest twoja.',
    trop: 'Zęby z ziemi mają właścicielkę. Stań z nimi pod jakimś domem.'
  },
  garnek: {
    dzial: 'rzeczy',
    nazwa: 'Koncert na garnek',
    opis: 'Garnek babci na głowie dzwoni w deszczu. Gra jedną melodię, ale z sercem.',
    trop: 'Babcine naczynie na głowie i ulewa. Posłuchaj.'
  },
  piskle: {
    dzial: 'rzeczy',
    nazwa: 'Ktoś się wykluł',
    opis: 'Z gniazda na głowie wyszło pisklę i od razu chciało jeść.',
    trop: 'Gniazdo na głowie trzeba nosić cierpliwie.'
  },
  dywan: {
    dzial: 'rzeczy',
    nazwa: 'Gwiazda na traktorku',
    opis: 'Traktorek ogrodowy wjechał na czerwony dywan i dostał brawa na stojąco.',
    trop: 'Na czerwony dywan nie trzeba limuzyny. Wystarczy coś do trawy.'
  },

  // --- Nazwy ---
  ciuchcia: {
    dzial: 'nazwy',
    nazwa: 'Uśmiech od ucha do ucha',
    opis: 'Pociąg nazwany jak w przedszkolu uśmiecha się do wszystkich.',
    trop: 'Nazwij pociąg tak, jak mówią na niego przedszkolaki.'
  },
  opozniony: {
    dzial: 'nazwy',
    nazwa: 'Przed czasem',
    opis: 'Pociąg „Opóźniony” przyjechał za wcześnie. Nikt nie był na to gotowy.',
    trop: 'Daj pociągowi najgorszą nazwę na rozkład jazdy. Zrobi wszystkim na złość.'
  },
  koluszki: {
    dzial: 'nazwy',
    nazwa: 'Proszę się przesiąść',
    opis: 'Na przystanku o tej nazwie megafon zawsze każe się przesiąść. Nie mówi dokąd.',
    trop: 'Jest miasto, w którym przesiadała się cała Polska. Nazwij tak przystanek.'
  },
  filar: {
    dzial: 'nazwy',
    nazwa: 'Przez filar proszę',
    opis: 'Na peronie z ułamkiem w nazwie da się przejść przez ceglany filar.',
    trop: 'Między dziewiątym a dziesiątym peronem jest jeszcze jeden. Trzeba go tylko nazwać.'
  },
  titanic: {
    dzial: 'nazwy',
    nazwa: 'Orkiestra gra dalej',
    opis: 'Statek o sławnej nazwie ma własną orkiestrę i panicznie boi się lodu.',
    trop: 'Jest nazwa statku, przy której każdy pyta o szalupy.'
  },
  maluch: {
    dzial: 'nazwy',
    nazwa: 'Zapala za trzecim razem',
    opis: 'Pojazd nazwany jak mała legenda rusza z kaszlem starego silnika.',
    trop: 'Nazwij coś jak auto, którym cała rodzina jechała nad morze.'
  },

  // --- Ekran i klawisze ---
  piksele: {
    dzial: 'ekran',
    nazwa: 'Minuta z dawnych lat',
    opis: 'Stary kod z konsol zamienia grę w piksele. Na minutę.',
    trop: 'Góra, góra, dół, dół… Resztę zna starsze rodzeństwo. Na telefonie przesuwaj palcem.',
    ekran: true
  },
  karuzela: {
    dzial: 'ekran',
    nazwa: 'Karuzela bez biletu',
    opis: 'Po dziesięciu szybkich obrotach kamery bohater nie wie, gdzie jest przód.',
    trop: 'Kręć światem, aż komuś zrobi się miękko w kolanach.',
    ekran: true
  },
  firanka: {
    dzial: 'ekran',
    nazwa: 'Firanka w ruch',
    opis: 'Ktoś pomachał z okna i zaciągnął firankę. Przedstawienie skończone.',
    trop: 'Nie wypada zaglądać ludziom w okna. Z bardzo bliska też nie.',
    ekran: true
  },
  ksiezyc: {
    dzial: 'ekran',
    nazwa: 'Mrugnął pierwszy',
    opis: 'Księżyc kliknięty pięć razy mruga.',
    trop: 'Nocą spójrz w niebo z własnych oczu i puknij pięć razy w to, co świeci.',
    ekran: true
  },
  liczby: {
    dzial: 'ekran',
    nazwa: 'Cyfry w kolejce',
    opis: 'Przy równo 1 234 567 zł licznik sam bije sobie brawo.',
    trop: 'Licznik pieniędzy lubi, gdy cyfry stoją po kolei.'
  },
  siodemki: {
    dzial: 'ekran',
    nazwa: 'Siedem szczęść',
    opis: 'Przy równo 7 777 777 zł sypią się monety. Wszystkie na niby.',
    trop: 'Szczęśliwa cyfra, siedem razy pod rząd, na Twoim koncie.'
  },

  // --- Ważne daty ---
  prima: {
    dzial: 'daty',
    nazwa: 'Semafory na różowo',
    opis: 'Pierwszego kwietnia semafory są różowe. Czerwone dalej znaczy stój.',
    trop: 'Raz w roku kolej sobie żartuje. Zajrzyj na tory pierwszego kwietnia.'
  },
  paczki: {
    dzial: 'daty',
    nazwa: 'Cztery koła z lukrem',
    opis: 'W tłusty czwartek pociągi jeżdżą na pączkach.',
    trop: 'W jeden zimowy czwartek obejrzyj pociągowi koła. Przed obiadem.'
  },
  dyngus: {
    dzial: 'daty',
    nazwa: 'Kto nie uciekł, ten mokry',
    opis: 'W lany poniedziałek wszyscy biegają z wiadrami.',
    trop: 'Jest taki wiosenny poniedziałek, że parasol przydaje się w pełnym słońcu.'
  },
  wigilia: {
    dzial: 'daty',
    nazwa: 'Ludzkim głosem',
    opis: 'W Wigilię zwierzęta mówią. Głównie o jedzeniu.',
    trop: 'Raz w roku warto podejść do krowy i posłuchać. Pod koniec grudnia.',
    ekran: true
  },
  mikolajki: {
    dzial: 'daty',
    nazwa: 'Sanie poza rozkładem',
    opis: 'Szóstego grudnia po torach jadą sanie. Bez biletu i bez śniegu.',
    trop: 'Na początku grudnia postój przy torach. Ktoś ma tam skrót.'
  },
  trzynasty: {
    dzial: 'daty',
    nazwa: 'Kot na peronie',
    opis: 'W piątek trzynastego po peronie chodzi czarny kot. Pociągi i tak się spóźniają.',
    trop: 'Pechowy piątek najlepiej spędzić na przystanku.'
  },
  urodziny: {
    dzial: 'daty',
    nazwa: 'Sto lat na szynach',
    opis: 'W urodziny gry każda lokomotywa ma na dachu tort ze świeczkami.',
    trop: 'Gra też ma urodziny. Tuż po świętach, a tort stoi na dachu.'
  },

  // --- Razem z innymi ---
  gitara: {
    dzial: 'razem',
    nazwa: 'Trzy akordy do rana',
    opis: 'Przy ognisku siedziały cztery osoby i ktoś od razu wyjął gitarę.',
    trop: 'Ogień, czwórka znajomych i jedna piosenka, którą znają wszyscy.'
  },
  serduszka: {
    dzial: 'razem',
    nazwa: 'Miłość na mijance',
    opis: 'Dwie osoby pomachały do siebie z mijających się pociągów. Poleciały serduszka.',
    trop: 'Umów się z kimś: każde w innym pociągu. I machajcie do siebie.'
  },
  dyskoteka: {
    dzial: 'razem',
    nazwa: 'Kula prosto z nieba',
    opis: 'Zatańczyło pięć osób naraz i spadła kula dyskotekowa.',
    trop: 'Do tanga trzeba dwojga, a do tego pięciorga.'
  },
  czapki: {
    dzial: 'razem',
    nazwa: 'Zlot jednej czapki',
    opis: 'Trzy takie same czapki obok siebie to już zlot. Megafon to ogłosił.',
    trop: 'Trzy głowy, jeden gust. Stańcie obok siebie.'
  },

  // --- Bardzo rzadkie ---
  ufo: {
    dzial: 'rzadkie',
    nazwa: 'Wypożyczalnia krów',
    opis: 'UFO porwało krowę i oddało ją w czapce konduktora. Krowa nie komentuje.',
    trop: 'Czasem z łąki znika krowa. Oddają ją, tylko trochę inną.'
  },
  zloty: {
    dzial: 'rzadkie',
    nazwa: 'Skład z górnej półki',
    opis: 'Złoty pociąg jednak istnieje. Przejeżdża mniej więcej raz na miesiąc.',
    trop: 'Wszyscy go szukają pod ziemią, a on raz na miesiąc po prostu jedzie.'
  },
  przyszlosc: {
    dzial: 'rzadkie',
    nazwa: 'Nie to stulecie',
    opis: 'Pociąg z 2077 roku przeprosił, że pomylił stulecie. Poza tym był punktualny.',
    trop: 'Przyszłość też miewa kłopoty z rozkładem. Czasem trafia do nas.'
  },
  punktualny: {
    dzial: 'rzadkie',
    nazwa: 'Megafon się wzruszył',
    opis: 'Raz w roku wszystko przyjeżdża punktualnie i megafon płacze ze wzruszenia.',
    trop: 'Kolejarze mają swoje święto pod koniec listopada. Posłuchaj megafonu.'
  }
} as const satisfies Record<string, Sekret>
