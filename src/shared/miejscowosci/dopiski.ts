/** Wszystko, co stoi obok nazwy: przymiotniki, dopełniacze, „nad Kałużą” i człony po łączniku */

/** Przymiotniki w rodzaju męskim, resztę odmienia names.ts. Te pasują do każdej nazwy. */
export const OPISY = `
  nowy stary mały wielki górny dolny średni pierwszy drugi trzeci czwarty piąty siódmy dziesiąty ostatni przedostatni prawy lewy
  tylny przedni boczny środkowy daleki bliski głęboki wysoki niski długi krótki szeroki wąski krzywy prosty kręty okrągły
  zaspany senny leniwy spóźniony zapomniany dziurawy mokry suchy zabłocony zardzewiały zakurzony zielony siwy łysy cichy głuchy
  wesoły smutny słony kwaśny słodki kiszony tłusty chudy pusty pełny głodny syty zmarznięty zaśnieżony wietrzny mglisty
  pochmurny słoneczny urzędowy tymczasowy ulgowy nieczynny zamknięty otwarty rozkopany łatany zgubiony święty dziki swojski
  drogi tani darmowy drewniany murowany ceglany blaszany papierowy szczęśliwy pechowy dumny skromny roztrzepany rozmarzony
  przespany przegapiony odnaleziony objazdowy bezpłatny niedzielny świąteczny zapasowy podwójny zimowy letni nocny poranny
  rozbudzony zagubiony obrażony zdziwiony uparty rozgadany kościelny szlachecki królewski parafialny wiejski
`

/** Czyje: przed zwykłym słowem, jak w Koziej Wólce i Gęsiej Szyi */
export const CZYJE = `
  koci psi kozi gęsi kaczy kurzy indyczy byczy krowi barani owczy koński ośli wilczy lisi borsuczy bobrzy kreci mysi szczurzy
  zajęczy króliczy sarni jeleni łosi żubrzy niedźwiedzi rysi żabi ropuszy ślimaczy komarzy muszy pszczeli mrówczy pajęczy kruczy
  wroni sowi sokoli orli bociani żurawi wróbli gołębi koguci łabędzi czapli kukułczy jaskółczy sroczy rybi szczupaczy raczy
  smoczy diabli czarci babi dziadowski chłopski pański królewski rycerski piracki zbójecki kolejarski flisacki wędkarski
  krzywy łysy mokry suchy cichy głuchy pusty stary nowy święty zimny ciepły gorący kwaśny słony gorzki słodki tłusty ślepy
  ciemny jasny biały zielony siwy złoty srebrny rdzawy szary ciasny szeroki krótki długi głęboki płytki wysoki ostatni pierwszy
  drugi trzeci siódmy dziesiąty dziki senny leniwy zaspany zaginiony wesoły smutny miękki twardy goły bosy kulawy śliski krzepki
`

/** Jaka: po zwykłym słowie, jak w Woli Pierogowej */
export const JAKA = `
  pierogowy bigosowy kapuściany grochowy serowy maślany miodowy chlebowy barszczowy rosołowy ogórkowy buraczany grzybowy cebulowy
  czosnkowy chrzanowy makowy dyniowy ziemniaczany kompotowy kawowy herbaciany solny pieprzowy musztardowy śledziowy karpiowy
  semaforowy szynowy kolejowy torowy peronowy biletowy wagonowy węglowy dymny smolny żwirowy betonowy asfaltowy brukowy dziurawy
  błotny deszczowy burzowy gradowy śnieżny mroźny lodowy wietrzny mglisty piaskowy gliniany kamienny torfowy trzcinowy sosnowy
  dębowy brzozowy lipowy olchowy wierzbowy jodłowy bukowy leśny polny łąkowy bagienny wodny rzeczny urzędniczy papierowy
  stemplowy podatkowy mandatowy biurowy kolejkowy remontowy ceglany blaszany drutowy cementowy tynkowy niedzielny poniedziałkowy
  sobotni wakacyjny urlopowy poranny wieczorny nocny wschodni zachodni północny południowy kaloszowy guzikowy zegarowy kominowy
  piecowy strychowy piwniczny malinowy jagodowy wiśniowy śliwkowy gruszkowy jabłkowy rabarbarowy pokrzywowy chrustowy słomiany
  sienny żytni rzepakowy drewniany murowany objazdowy tramwajowy parowozowy przesiadkowy bagażowy obiadowy świąteczny
`

/** Zwykłe słowa, które z przymiotnikiem albo dopiskiem robią się nazwą: męskie, żeńskie, nijakie, mnogie */
export const MIEJSCA = [
  `Kąt Dół Las Bór Gaj Most Młyn Dwór Róg Staw Potok Bród Przystanek Zaułek Zakątek Folwark Majdan Ług Ostrów Kopiec Pagórek Garb
   Grzbiet Wąwóz Parów Jar Rów Nasyp Zakręt Postój Objazd Przejazd Rozjazd Peron Szlak Trakt Bruk Plac Targ Rynek Ogród Sad Zagon
   Ugór Chutor Przysiółek Dołek Koniec Początek Raj Port Brzeg Cypel Ogon Grzebień Nos Łeb Kapelusz Kocioł Garnek Piec Komin Dach
   Strych Płot Skład Bazar Kram Zajazd Dworzec Pazur Grosz But Kalosz Kubek Worek Gościniec Zagajnik`,
  `Wólka Wola Górka Góra Dolina Łąka Polana Huta Kuźnia Karczma Kolonia Osada Buda Chata Zagroda Stodoła Ruda Struga Rzeczka Woda
   Grobla Kładka Brama Dąbrowa Kępa Wyspa Przystań Zatoka Ostoja Nora Dziupla Szyja Noga Łapa Grzywa Broda Głowa Pięta Jama
   Studnia Piwnica Bocznica Zwrotnica Zajezdnia Stacja Mijanka Ławka Rampa Droga Ścieżka Aleja Wieś Gromada Skała Hałda
   Cegielnia Olszyna Buczyna Dębina Puszcza Knieja Pustelnia Strzecha Izba Kuchnia Spiżarnia Czapka Miska Beczka Poręba Rudera`,
  `Pole Błoto Bagno Jezioro Wzgórze Siedlisko Gniazdo Oczko Ucho Kopyto Skrzydło Źródło Zacisze Rozdroże Podwórko Osiedle Kolano
   Torowisko Uroczysko Gumno Sioło Koło Czoło Miasto Miasteczko Zaplecze Poddasze Piekło Niebo Pióro Pastwisko Urwisko Wiadro
   Rondo`,
  `Łąki Pola Góry Doły Stawy Budy Chaty Młyny Brzegi Piaski Błota Laski Huby Kąty Rogi Nory Uszy Łapy Nogi Wąsy Wrota Schody Mosty
   Tory Rowy Parcele Ogrody Sady Kopce Kępy Skały Jary Zagony Opłotki Rogatki Kominy Wzgórza Manowce Krzaki Chaszcze Wertepy
   Koleiny Wyboje Portki Kalosze Garnki Kopyta Opłatki Zakątki Rubieże`
] as const

/** Dolina Kałuż, Zagłębie Dziur: co */
export const KRAINY = `
  Wola Wólka Huta Kolonia Dolina Przystań Górka Zakątek Raj Królestwo Stolica Skład Zagłębie Kraina Ostoja Azyl Pole Las Kąt Dom
  Port Łąka Muzeum Republika Gmina Osada Stacja Ogród Wyspa Skarbiec Magazyn Kopalnia Szlak Kres Targ Zatoka Góra Dwór Zajazd
  Pustelnia Zaścianek Schronisko Klub Sanatorium Uzdrowisko Twierdza Most Poczekalnia Rubież Kuźnia Matecznik Przytułek Spichlerz
`
/** Dolina Kałuż, Zagłębie Dziur: czego */
export const CZEGO = `
  Kotów, Psów, Bocianów, Żab, Komarów, Much, Wron, Gęsi, Kur, Kogutów, Krów, Kóz, Baranów, Osłów, Koni, Dzików, Bobrów, Jeży,
  Kretów, Myszy, Ślimaków, Pszczół, Trzmieli, Świerszczy, Raków, Karpi, Leszczy, Sumów, Smoków, Skrzatów, Krasnali, Duchów,
  Strachów, Pierogów, Bigosu, Żurku, Rosołu, Kapusty, Ogórków, Kiszonek, Buraków, Grzybów, Kurek, Maślaków, Kompotu, Kisielu,
  Budyniu, Klusek, Kopytek, Naleśników, Pączków, Sernika, Chleba, Smalcu, Kiełbasy, Kaszanki, Śledzi, Sera, Masła, Miodu, Maku,
  Soli, Cukru, Musztardy, Chrzanu, Semaforów, Szyn, Torów, Szlabanów, Biletów, Wagonów, Podkładów, Parowozów, Pociągów,
  Opóźnień, Przesiadek, Rozjazdów, Konduktorów, Maszynistów, Zawiadowców, Gapowiczów, Pasażerów, Spóźnialskich, Objazdów, Dziur,
  Kałuż, Wybojów, Kolein, Rond, Zakrętów, Mandatów, Radarów, Korków, Pachołków, Asfaltu, Błota, Mgły, Deszczu, Burz, Wiatrów,
  Śniegu, Zasp, Mrozu, Sopli, Chmur, Kaloszy, Parasoli, Kapci, Gaci, Skarpet, Guzików, Kapeluszy, Wąsów, Śpiochów, Leniuchów,
  Drzemek, Poduszek, Hamaków, Leżaków, Snów, Ziewania, Nudy, Ciszy, Remontów, Fuszerek, Prowizorki, Usterek, Młotków, Gwoździ,
  Śrubek, Cegieł, Cementu, Betonu, Drutu, Złomu, Rdzy, Rupieci, Pieczątek, Podań, Kwitów, Druczków, Formularzy, Paragonów,
  Petentów, Urzędników, Sołtysów, Paragrafów, Podatków, Spinaczy, Teczek, Kolejek, Narad, Kluczy, Zegarów, Dzwonów, Drabin,
  Taczek, Wiader, Beczek, Płotów, Krzaków, Chwastów, Pokrzyw, Szyszek, Żołędzi, Kasztanów, Paproci, Wierzb, Brzóz, Sosen,
  Dębów, Kamieni, Piachu, Gliny, Torfu, Plotek, Żartów, Psikusów, Kłopotów, Pecha, Cudów, Zagadek, Wędkarzy, Grzybiarzy,
  Listonoszy, Kominiarzy, Piekarzy, Szwagrów, Sąsiadów, Filozofów, Poetów, Marzycieli, Gapiów, Kibiców, Niejadków,
  Tuneli, Mostów, Wiaduktów, Ładowaczy, Smarowniczych, Dróżników, Nastawniczych, Kanapek, Termosów, Walizek, Klamek, Piżam,
  Kocyków, Budzików, Wagarowiczów, Zapominalskich, Niezdecydowanych, Upartych, Zaspanych, Głodomorów, Łakomczuchów
`

/** Gdzie i jak: dopisek po każdej nazwie, z małej litery tylko przyimek */
export const GDZIE = `
  nad Kałużą, nad Rowem, nad Stawem, nad Bagnem, nad Potokiem, nad Błotem, nad Rosołem, nad Urwiskiem, nad Zupą, nad Bigosem,
  nad Torami, nad Rzeczką, nad Sadzawką, nad Przepaścią, nad Strugą, nad Wodą, nad Kompotem, nad Glinianką, nad Kanałem,
  nad Szambem, nad Barszczem, nad Jeziorem, nad Dziurą, nad Ranem, nad Talerzem,
  pod Semaforem, pod Lasem, pod Górą, pod Mostem, pod Gruszą, pod Pierzyną, pod Chmurką, pod Dębem, pod Kominem, pod Płotem,
  pod Psem, pod Nosem, pod Górkę, pod Prąd, pod Wiatr, pod Dachem, pod Wierzbą, pod Wiaduktem, pod Ścianą, pod Strzechą,
  pod Ręką, pod Kreską, pod Kluczem, pod Krawatem, pod Schodami, pod Zegarem, pod Latarnią, pod Kapeluszem, pod Parasolem,
  pod Kocem, pod Grzybem, pod Kasztanem, pod Paragrafem, pod Kogutem, pod Pretekstem, pod Znakiem,
  za Lasem, za Torami, za Górą, za Rowem, za Płotem, za Stodołą, za Zakrętem, za Szlabanem, za Mostem, za Rondem, za Piecem,
  za Rogiem, za Wodą, za Szopą, za Karczmą, za Młynem, za Miedzą, za Rampą, za Dworcem, za Tunelem, za Darmo, za Grosze,
  za Rogatką, za Krzakami, za Kurnikiem, za Winklem, za Późno, za Daleko, za Chwilę, za Kulisami, za Nasypem, za Ladą,
  przy Szlabanie, przy Torach, przy Semaforze, przy Drodze, przy Rondzie, przy Kiosku, przy Studni, przy Rampie, przy Dworcu,
  przy Kałuży, przy Piecu, przy Okazji, przy Kawie, przy Moście, przy Płocie, przy Młynie, przy Sklepie, przy Ławce,
  przy Trakcie, przy Remizie, przy Hydrancie, przy Słupie, przy Zwrotnicy, przy Stawie, przy Objeździe, przy Kominku,
  koło Torów, koło Mostu, koło Stawu, koło Dworca, koło Lasu, koło Młyna, koło Remizy, koło Sklepu, koło Niczego, koło Szlabanu,
  koło Studni, koło Drogi, koło Rowu, koło Kiosku, koło Południa,
  na Żądanie, na Zakręcie, na Górce, na Końcu, na Uboczu, na Opak, na Bagnach, na Skróty, na Piachu, na Rozdrożu, na Słowo,
  na Zapas, na Oko, na Krechę, na Raty, na Gapę, na Sygnale, na Nasypie, na Bocznicy, na Przerwie, na Luzie, na Urlopie,
  na Skarpie, na Dole, na Próbę, na Zaś, na Miejscu, na Pętli, na Niby, na Wylocie, na Wagarach, na Dyżurze, na Postoju,
  w Krzakach, w Remoncie, w Budowie, w Lesie, w Błocie, w Dole, w Polu, w Proszku, w Kapciach, w Chmurach, w Pokrzywach,
  w Dołku, w Delegacji, w Połowie, w Rozsypce, w Kratkę, w Kropki, w Paski, w Nieładzie, w Malinach, w Trakcie, w Kolejce,
  bez Asfaltu, bez Peronu, bez Dachu, bez Biletu, bez Końca, bez Zasięgu, bez Powodu, bez Pośpiechu, bez Prądu, bez Mostu,
  bez Zmian, bez Przesiadek, bez Cukru, bez Sensu, bez Drogi, bez Nazwy, bez Reszty, bez Kolejki, bez Windy, bez Wyjścia,
  bez Pieczątki, bez Kapci,
  u Babci, u Sołtysa, u Szwagra, u Siebie, u Młynarza, u Cioci, u Wujka, u Stryja, u Kowala, u Źródeł, u Celu, u Sąsiada,
  u Teściowej, u Dróżnika,
  po Remoncie, po Deszczu, po Burzy, po Obiedzie, po Godzinach, po Drodze, po Terminie, po Staremu, po Kolei, po Sezonie,
  po Kolana, po Partacku, po Łebkach, po Drzemce, po Zmroku, po Swojemu,
  przed Burzą, przed Lasem, przed Mostem, przed Remontem, przed Obiadem, przed Terminem, przed Szlabanem, przed Rondem,
  przed Świtem, przed Końcem, przed Wypłatą,
  od Jutra, od Frontu, od Podwórza, od Święta, od Zaplecza, od Ręki, od Kuchni, od Zaraz,
  do Remontu, do Rozbiórki, do Zwrotu, do Poprawki, do Jutra, do Odwołania, do Wynajęcia, do Oporu, do Syta,
  z Widokiem, z Dojazdem, z Grubsza, z Przesiadką, z Musztardą, z Górki, z Kapustą, z Grzybami, z Dziurą, z Doskoku, z Rozpędu,
  z Koperkiem, z Pieczątką, ze Śmietaną, ze Skwarkami, z Dostawą, z Nudów,
  między Torami, między Stawami, między Rowami, między Łąkami, między Rondami,
  poza Zasięgiem, poza Mapą, poza Rozkładem, poza Kolejką, poza Sezonem, poza Trasą
`

/** Po spacji, jak na dworcu: Kompotów Centralna */
export const DWORCOWE = 'Centralna Towarowa Osobowa Postojowa Graniczna'

/** Po łączniku: Bigosowo-Zdrój */
export const PO_LACZNIKU = `
  Zdrój Kolonia Parcele Huby Osada Przystanek Postój Rozjazd Bocznica Las Folwark Huta Osiedle Miasto Wieś Dworzec Letnisko
  Objazd Remiza Rynek Leśniczówka Młyn Port Pętla Mijanka Rampa Zapiecek Tory Poczta Cegielnia Cukrownia Zaplecze Nadbrzeże
  Rondo Szlaban Rogatki Wiadukt Zajezdnia
`
