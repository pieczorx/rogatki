/** Nazwy wymyślone w całości. Pierwsze sześćdziesiąt cztery stoją na mapie od początku świata. */

/** Męskie, żeńskie, nijakie i mnogie: do tych pasuje jeszcze przymiotnik albo dopisek */
export const GOTOWE = [
  `Szopiec, Bylejaków, Objazdów, Rozjazdów, Kapuśniak, Żurek, Bigosław, Kompotów, Kaczy Dół, Żabieniec, Wądół, Trzciniec, Wierzbinek,
   Święty Spokój, Ziewań, Poniedziałek, Przeciąg, Dziurawiec, Remontów, Trzmielów, Stary Kapeć, Ostatni Grosz, Drugi Koniec,
   Zakalec, Psi Obiad, Wtorek, Czwartek, Piątek, Zapiecek, Poślizg, Zaciąg, Nieużytek, Bałagan, Pstrągów, Grzdylów, Kocioł,
   Podkładziec, Bezpiecznik, Zawiasów, Kaloszyn, Cichostój, Długi Weekend, Krótki Postój, Mokry Kalosz, Suchy Prowiant,
   Zimny Rosół, Rozkład, Zderzak, Kurnik, Chochlik, Drapichrust, Piernik, Ogryzek, Kapsel, Zawijas, Kędzior, Guzik`,
  `Wólka, Kozia Wólka, Psia Górka, Opóźnionka, Bocznica, Zwrotnica, Kiszonka, Gęsia Szyja, Błotnica, Brzózka, Dębina, Cisza,
   Pobudka, Niedziela, Rogatka, Gżegżółka, Mżawka, Drzemka, Sjesta, Kolejka, Przesiadka, Poczekalnia, Usterka, Prowizorka, Fuszerka,
   Ślepa Kiszka, Czarna Dziura, Trzecia Zmiana, Przerwa Obiadowa, Niespodzianka, Zapiekanka, Śrubka, Kapiszonka, Kulawka, Sobota,
   Środa, Zgubionka, Delegacja, Pieczątka, Ulga, Plandeka, Krzywula, Szlabanka, Ciuchcia, Kolejowa Górka, Zaspianka,
   Ostatnia Prosta, Druga Kawa, Stokrotka, Łopianka, Chałupka, Gołoledź, Kiełbaśnica, Maślanka, Grochówka`,
  `Dzikowo, Kretowisko, Zadupie, Krzakowo, Zakręcie, Szynowo, Peronowo, Pierogowo, Ogórkowo, Bocianowo, Komarowo, Jagodno, Grzybno,
   Rzepakowo, Drzemlikowo, Pachołkowo, Chrząszczewo, Pszczółkowo, Zapomnienie, Zaspanie, Opóźnienie, Bezrybie, Bezdroże, Odludzie,
   Zapłocie, Przeoczenie, Rozlewisko, Zbiorowisko, Mrowisko, Osiołkowo, Ustronie, Zawieszenie, Bezkrólewie,
   Szczere Pole, Sitowie, Ziewanko, Śniadanko, Rżysko, Kartoflisko, Święte Lenistwo, Pogorzelisko, Rumowisko`,
  `Bobrowniki, Pędzichrosty, Semaforki, Podkłady, Mokradła, Wertepy, Koleiny, Łękołodki, Szczebrzuchy, Manowce, Rogatki, Nieużytki,
   Imieniny, Portki, Chaszcze, Zaspy, Roztopy, Pierwsze Koty, Drugie Śliwki, Trzy Stodoły, Dwa Kominy, Cztery Garnki, Siedem Kałuż,
   Kocie Łby, Kapcie, Wczasy, Wagary, Wykopki, Plotki, Obibokowice, Ciche Dni, Opłotki, Pyrki, Podrygi, Wygibasy,
   Boczne Tory, Stare Śmieci, Zadry, Bambetle, Klamoty, Rupiecie, Szpargały, Kudły, Bzdety, Banialuki, Androny, Dyrdymały`
] as const

/** Stoją same: nic się do nich nie dopisze */
export const SAME = `
  Zaraz Wracam, Nie Dotyczy, Proszę Czekać, Kierownik Wyszedł, Brak Zasięgu, Koniec Świata, Zupa Dnia, Okienko Trzecie, Bez Pośpiechu,
  Uwaga Stopień, Drzwi Zamykać, Nie Ma Za Co, Jeszcze Kawałek, Już Niedaleko, Daleko Stąd, Tu i Tam, Byle Dalej, Prosto i w Lewo,
  Raz na Rok, Na Wczoraj, Od Poniedziałku, Po Kawie, W Budowie, W Remoncie, Pod Górkę, Za Darmo, Na Słowo, Na Oko, Gdzieś Tam,
  Koło Czwartej, Kwadrans Po, Za Pięć Szósta, Druga w Nocy, Szósta Rano, Pół do Drugiej, Dwa Kroki Stąd, Tor Wolny,
  Tor Zajęty, Zmiana Peronu, Bilet do Kontroli, Reszta Jutro, Nic Pewnego, Kto Pierwszy, Bez Odbioru, Ani Widu Ani Słychu,
  Wszędzie Daleko, Gdzie Raki Zimują, Gdzie Pieprz Rośnie, Diabeł Mówi Dobranoc, Psy Szczekają, Wilk Syty, Owca Cała, Kot w Worku,
  Groch z Kapustą, Kasza ze Skwarkami, Chleb ze Smalcem, Barszcz z Uszkami, Śledź w Śmietanie, Flaki z Olejem, Placek po Obiedzie,
  Ni Pies Ni Wydra, Mucha Nie Siada, Pal Sześć, Trzy po Trzy, Musztarda po Obiedzie, Bułka z Masłem, Kula u Nogi, Wiatr w Oczy,
  Burza w Szklance, Dziura w Moście, Dziura w Płocie, Dziura w Budżecie, Szukaj Wiatru, Hulaj Dusza, Święta Racja, Jakoś To Będzie,
  Prosto z Mostu, Na Własną Rękę, Palce Lizać, Marzec w Garncu, Kwiecień Plecień, Rok w Plecy, Siódme Poty, Dziesiąta Woda,
  Cicho Sza, Nic Się Nie Stało, Awaria Windy, Przejścia Nie Ma, Mokra Farba, Świeżo Malowane, Pociąg do Wsi, Ciepłe Kluchy,
  Kawa na Ławę, Bite Trzy Godziny, Gruszki na Wierzbie, Mgła Jak Mleko, Rower w Rowie, Traktor w Polu, Kogut na Płocie,
  Babie Lato, Kurza Stopa, Pół Biedy, Cała Naprzód, Dobra Wróżba, Grosz do Grosza, Jutro Lepiej, Panie Kierowco, Moja Kolej,
  Stoimy w Polu, Stoimy w Korku, Jedziemy Dalej, Ostatni Gasi, Sen o Kolei, Złoty Środek, Dzień Dobry
`
