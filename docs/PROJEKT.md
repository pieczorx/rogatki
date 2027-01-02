# Wykolejka: projekt gry

Trwały, wspólny sandbox kolejowy w przeglądarce. **Wykolejka** to kolejka, która lubi się wykoleić: linię buduje się tu w kwadrans, a psuje w sekundę.

## Pętla gry

1. Zaczynasz we wsi z chatami krytymi papą. Chodzisz, zbierasz, co leży, i odkrywasz teren.
2. Po paru minutach kładziesz pierwsze szyny, stawiasz przystanki w dwóch wsiach i wozisz ludzi.
3. Kupujesz działkę, stawiasz chatę i dostajesz pierwszy czynsz.
4. Wydajesz: ziemia, budynki, lepszy tabor, mosty, auto, sklep.
5. Wozisz towary między krainami, bo z nich stawia się wieżowce i cuda świata. Tam przyjeżdżają turyści.

Zasady wzięte z poprzedniej gry: bawi humor i robienie czegoś innym, nudzi gra, która gra sama. Mało tekstu, zero tabelek. Zawsze widać **jeden bieżący cel z postępem** (co zrobione, ile zostało).

## Świat

- Kwadratowa siatka, 1 pole = 1 jednostka 3D. Kawałek (chunk) = 32×32 pola. Granica ±8192 pola, za nią ocean.
- Teren wynika tylko z ziarna (`src/shared/worldgen.ts`), więc klient liczy go sam, a serwer wysyła wyłącznie to, co ktoś zbudował.
- Rodzaje pól: ocean, morze, jezioro, rzeka, plaża, łąka, pole, las, wzgórze, góra, szczyt.
- Wsie i drogi między nimi też są z ziarna. Dzięki drogom przejazdy powstają same, gdy ktoś poprowadzi tory.
- 20 krain z własną pogodą, roślinami, zwierzętami i towarem. Złoża: drewno, węgiel, ruda, zboże i bursztyn na lądzie, a ropa na otwartym morzu. Drewno, węgiel i zboże bierze każda wieś, dopóki przy tych samych torach nie ma zakładu, który ich potrzebuje.
- Odkrywanie jest osobne dla każdego gracza. Nieodkryte kawałki przykrywają chmury, odkryte widać na minimapie.

### Tory

- Pole trzyma maskę 8 kierunków (N, NE, E, …). Tor jedzie po krzywej przez środki pól, skręt najwyżej 90°.
- **Most kupuje się osobno** i dobiera do szerokości wody: jeden przenosi pieszych, inny auta, jeszcze inny pociągi, a najdłuższe sięgają na 40 pól. Tunel powstaje sam, gdy tor albo droga wchodzi w górę. Pieszo na górę prowadzi szlak.
- **Wiadukt** kupuje się w menu mostów i stawia nad torem, tramwajem, drogą albo wodą. Dopiero potem prowadzi się po nim tor, tramwaj, drogę albo chodnik. To jeden obiekt z dwiema rampami, a cztery rodzaje różnią się ceną, długością i prędkością.
- **Dwa tory naraz** kładzie i tramwaj, i kolej, także wzdłuż linii, która już leży. Ruch jest prawostronny, a przejazdy między torami powstają same. Kolej może od razu dostać semafory i drut.
- **Autobus** jeździ zwykłymi ulicami i sam szuka drogi między przystankami, więc od niego najłatwiej zacząć. **Trolejbus** jest tańszy, ale trzeba mu powiesić druty. Szczegóły: [AUTOBUSY.md](AUTOBUSY.md).
- **Prom** pływa między dwiema przystaniami, a trasę po wodzie znajduje sam. Zabiera pieszych, auta mieszkańców i auta graczy, które wjeżdżają po rampie. Szczegóły: [PROMY.md](PROMY.md).
- Pole, na którym leży już tor, nie wymaga kupna ziemi. Do cudzego toru i cudzej działki wystarczy zgoda właściciela.
- Osobne warstwy: kolej, tramwaj, droga, trakcja. Tor należy do tego, kto go położył. Jeździć może każdy, a właściciel dostaje opłatę za wjazd obcego pociągu.
- **Pociągi się zderzają**: czołowo, w tył i w bok na zwrotnicy. Poniżej 1,5 pola/s to tylko stuknięcie zderzakami, szybciej to kraksa: skład leży obok toru, po 20–40 s sprząta go dźwig, a pociąg staje na najbliższej własnej stacji. Nikt nie traci pociągu na zawsze.
- Za naprawę (część wartości składu, najwyżej 4000 zł) płaci winny: kto minął czerwone, wjechał w tył albo jechał pod prąd cudzego toru. Bez winnego każdy płaci swoje. Trzy kraksy z cudzymi pociągami w 10 minut zamykają cudze tory na kwadrans. Właściciel może też wpuszczać na swoje tory tylko własne pociągi.
- **Semafor** (60 zł) dzieli tor na odcinki i obowiązuje jadących w jego kierunku. Pociąg rezerwuje odcinek do następnego semafora, a zwalnia go ostatni wagon. Na czerwonym staje też gracz, chyba że świadomie wybierze „Jedź na czerwonym”.
- **Mijanka** jednym kliknięciem: równoległy tor, dwie zwrotnice i cztery semafory. Zwrotnice same prowadzą każdego jego stroną. Gdy dwa pociągi i tak na siebie czekają, jeden cofa się do mijanki albo stacji.
- Maszyniści widzą przed sobą tylko kawałek toru, krótszy na łuku. Bez semaforów hamują na widok pociągu, ale nie zawsze zdążą. Drezynę bez załogi zdejmuje się z szyn, a inny porzucony pociąg na czyjejś trasie przestawia laweta. Cudzy pociąg z własnego toru można odesłać.
- Kto stoi na torze, wpada pod pociąg albo tramwaj szybszy niż 1 pole/s: płaci za składanie w całość i budzi się u siebie. Bezpiecznie jest na peronie i na przejeździe z rogatkami, a maszynista wcześniej trąbi. Przechodnie z chodnika i zwierzęta nie idą przez sieć: wynikają z ziarna i zegara (`render/chars/przechodnie.ts`, `wildlife.ts`), więc każdy widzi tych samych. Czekają przed zamkniętymi rogatkami (oprócz nielicznych śmiałków), uskakują przed autem, a potrącenie zgłasza ekran kierowcy (czynność `potracilem`). Giną tylko na ekranie, serwer o nich nie wie.
- Na moście pociąg zwalnia do `BridgeType.speed` i rozpędza się dopiero, gdy zjedzie ostatni wagon.
- Na łuku szybki pociąg zwalnia zależnie od tego, jak jest ostry (`shared/luki.ts`): jeden skręt o 45° do 160 km/h, róg 90° do 110, 135° do 90, zawrotka do 75. Zwykłe składy (do 100 km/h) zwalniają tylko w zawrotkach. Na trasach układanych tak, jak klika gracz, najszybszy pociąg jedzie przez to średnio o 5% dłużej, a składy do 140 km/h prawie wcale.
- Semafor, most i budynek obraca R (T, R3 na padzie, przycisk przy cenie).
- Prędkości: drezyna 5 pól/s, zwykłe pociągi 7–14, najszybsze 22. Pole na sekundę to 10 km/h.
- Turyści chcą jechać do cudów i cudów natury, płacą 1,4 raza więcej i wybierają dalekie stacje. Właściciel cudzego toru i pociągu dostaje opłaty zebrane w jeden napis co jakiś czas.

### Przejazdy (obowiązkowy motyw)

Kolej × droga = przejazd, na start kategorii D. Prawdziwe polskie kategorie są drabinką ulepszeń:

| Kat. | Co stoi                 | Ryzyko                                |
| ---- | ----------------------- | ------------------------------------- |
| D    | sam krzyż św. Andrzeja  | największe                            |
| C    | światła                 | duże                                  |
| B    | półrogatki              | średnie, ale można utknąć między nimi |
| A    | pełne rogatki i dróżnik | małe                                  |
| W    | wiadukt                 | zero                                  |

Gdy zbliża się pociąg, serwer losuje zdarzenie z kategorii, ruchu i ulepszeń. Kierowca wjeżdża pod szlaban, utyka i nie wpada na to, że rogatkę można wyłamać. Co można zrobić:

- hamować,
- trąbić, a po kilku razach kierowca rozumie i wyłamuje szlaban,
- podejść ludkiem i krzyknąć „WYŁAM SZLABAN!”.

Zderzenie to slapstick bez krwi: auto robi fikołka i ląduje w stogu siana, kierowca wysiada z pretensjami. Skutki: postój, koszt naprawy, spóźnienie. Ulepszenie „tabliczka WYŁAM MNIE” zmniejsza ryzyko utknięcia.

**Zmiana kategorii** (`server/do/kategorie.ts`, `RodzajePrzejazdu.vue`): w górę może każdy i skok o kilka stopni kosztuje tyle, co po jednym. W dół schodzi właściciel, także z wiaduktu, a każdy, kto za przejazd płacił, dostaje połowę tego, co sam dał. Zapłatę pamięta `Crossing.wklad` na jednym z pól przejazdu, więc poszerzanie, rozcinanie i przeplatanka zmian nic nie dokładają, a punkty za ten sam stopień należą się raz na godzinę. Dawne przejazdy bez tego pola liczą się po cenie stopni. Własne przejazdy na tych samych torach zmienia się razem, tylko w górę: gracz wysyła sumę, którą widział, a serwer odmawia, gdy wyszłaby inna.

### Ziemia i miasta

- Cały świat jest podzielony na działki 4×4 pola. Każdą można kupić, wystawić na sprzedaż i zabudować. Akt jest ważny 30 dni.
- **Nic nie buduje się samo.** Domy, sklepy, wieżowce i cuda stawiają gracze, płacą za nie lokatorzy i goście. Ludzi przybywa tylko do liczby miejsc i tylko wtedy, gdy ktoś przyjeżdża.
- Burmistrzem zostaje ten, czyje domy i ziemia są w miejscowości najwięcej warte. Można też założyć własną osadę.
- Zajęty urząd przejmuje się po dobie prowadzenia, a osady jej założycielowi nie zabierze nikt, dopóki ten gra (był w ostatnich 7 dniach) i coś w niej ma. Nowy burmistrz zmienia nazwę i łączy miejscowości po trzech dniach.
- Najdroższe budynki wymagają materiałów z innych krain, więc bez dalekiej kolei się ich nie postawi.
- Towar nigdy nie przechodzi sam: z kopalni na rampę i z rampy do huty noszą go tragarze albo wozi taśma, a dalej pociąg, ciężarówka i statek. Szczegóły: [TRANSPORT.md](TRANSPORT.md) i [SUROWCE.md](SUROWCE.md).
- Dystrybutory na benzynę mają zbiorniki, a paliwo robi rafineria z ropy. Na otwartym morzu stają budynki na palach, większość z własnym pirsem. Szczegóły: [PALIWO.md](PALIWO.md).
- Szczegóły umów między częściami są w [WIELKI-SWIAT.md](WIELKI-SWIAT.md).

### Pojazdy

`src/shared/catalog/vehicles.ts`: prawdziwe modele i zmyślone, w tym cały dział POLREGIO. Start: drezyna ręczna. Tramwaje mają własne tory i kursują w mieście: najpierw Łódź, potem reszta Polski, sąsiedzi i świat.

## Pociąg w ruchu

Stan ruchu to ścieżka pól, numer pola z czołem, przesunięcie w polu i prędkość (`src/shared/motion.ts`). Serwer liczy 10 razy na sekundę, ale **wysyła tylko zmiany**: nowy odcinek przed pociągiem, inną prędkość docelową, zwrot. Klient tym samym kodem dolicza położenie między wiadomościami.

Na zwrotnicy maszynista wybiera kierunek z wyprzedzeniem. Zatrudniony maszynista dostaje kurs, tam i z powrotem albo w kółko, i jedzie najkrótszą trasą. Kurs układa się sam z kształtu torów, a zasady są w [LINIE.md](LINIE.md).

## Ekonomia

Wszystkie liczby są w `src/shared/balance.ts`.

- Bilet: stawka × odległość w linii prostej między stacjami × komfort. Wożenie w kółko nic nie daje.
- Pasażer ma cel: miejscowość, do której da się dojechać z tej stacji.
- Na przystanku czeka najwyżej tylu, ilu ludzi z okolicy ma dokąd jechać (`shared/kolejka.ts`). Miejsce na peronie jest tylko sufitem, a na rampach nie czeka nikt.
- Poziom gracza rośnie od doświadczenia i odblokowuje narzędzia oraz tabor.
- Każde `g.experience(p, ile, zrodlo)` podaje źródło z `shared/punkty.ts`. Suma od początku gry jest w zapisie gracza, a ostatnia godzina tylko w pamięci (`sim/punkty.ts`), więc po restarcie liczy się od nowa.
- Ekran poziomu (klik w liczbę na górze) pyta serwer wiadomością `{t: 'poziom'}`. Odpowiedź układa `sim/rady.ts`: tempo, źródła, mnożniki i rady policzone z domów, pojazdów i pieniędzy tego gracza, od największego zysku. Nowa rada to funkcja w tym pliku, typ w `shared/rady.ts` i słowa w `client/ui/poziom.ts`. Rada nie zdradza adresu sklepu, którego gracz nie widział.
- Limity (pojazdy, przystanki, auta, statki, zlecenia, znajomi) rosną z poziomem bez końca. Wzory są w `src/shared/limity.ts`, działek w `ziemia.ts`, a drobiazgów w `ozdoby.ts`. Nowy limit na osobę też ma rosnąć.
- Gdy właściciela nie ma, jego maszyniści jeżdżą jeszcze 8 godzin, a potem zjeżdżają na bocznicę. Tak samo długo pracują tragarze. Wszystko, co zarabia się samo (czynsz, kursy, udział z przystanku, prowizja burmistrza), mnoży się przez `nadzor(g, p)` z `sim/ziemia.ts`: zaraz po wyjściu z gry to ćwierć stawki, a potem coraz mniej, więc cała nieobecność jest warta najwyżej 25 minut gry (`OFFLINE_MINUTES`). Po przerwie dłuższej niż 10 minut gracz dostaje zdarzenie `powrot` z podsumowaniem.

## Zapis

SQLite wbudowany w Node (`node:sqlite`, WAL), jeden plik `dane/swiat.db`. Świat żyje w pamięci, a zmienione rzeczy trafiają do bazy co 2 sekundy jedną transakcją i przy zamykaniu serwera. Zapisujemy tylko kawałki, które ktoś zmienił.

Transakcja jest opisana w jednej chwili, ale pisze się po kawałku, najwyżej 4 ms na takt (`World.saveSome`). `touch` to zmiana, która musi trafić do bazy w najbliższej turze, przede wszystkim pieniądze. `moved` to samo położenie: idzie po kolei, najdalej po pięciu turach.

Gracz nie zakłada konta. Przeglądarka trzyma losowy klucz, serwer jego skrót SHA-256. Ten sam klucz można przenieść na inne urządzenie.

## Sieć

Socket.IO (WebSocket od razu, pakowanie msgpack). Typy w `src/shared/protocol.ts`.

Serwer to jeden proces i cztery wątki:

- **Gra** (`index.ts`, `hub.ts`, `game.ts`): zegar, zasady, zapis, a do tego strona i sklep, bo pytają o stan świata. Raz na takt oddaje jedną paczkę bajtów (`paczka.ts`) z całym ruchem i zdarzeniami.
- **Sieć** (`polaczenia.ts`): trzyma publiczny port i wszystkie połączenia. Pilnuje wersji gry i limitu wiadomości, a z paczki wybiera, co widać z miejsca, w którym ktoś stoi. Nie zna zasad ani graczy, tylko numery połączeń. Zwykłe pytania HTTP przekazuje grze na port, który widać tylko z tego samego komputera.
- **Porządki w bazie** (`porzadki.ts`): przepisywanie dziennika SQLite, czyli jedyna chwila, w której czeka się na dysk.
- **Statystyki** (`analityka-watek.ts`): pisze do osobnej bazy, kto wszedł i co robił, a drugi taki wątek wstaje tylko wtedy, gdy ktoś ogląda panel. Co się zbiera i jak dopisać zdarzenie: [ANALITYKA.md](ANALITYKA.md).

Nowa wiadomość od gracza ma trzy miejsca: `ClientEvents` w `protocol.ts`, spis `ZNANE` w `polaczenia.ts` i `#wejscia` w `hub.ts`. Nowy wątek dopisuje się też do `rolldown.config.ts`.

Przy wyłączaniu (SIGTERM, SIGINT) `hub.stop()` najpierw zapisuje świat, a wątek sieci w tym czasie mówi graczom `aktualizacja`. Dostają na to ćwierć sekundy i dopiero potem proces się kończy. Serwer sam nikogo nie rozłącza: po „io server disconnect” karta nie łączyłaby się ponownie. Kto wróci ze starą wersją gry, dostaje `nowa-wersja` z numerem i najwyżej trzema tytułami w swoim języku (`zajawki.ts`). Co widzi gracz: [KLIENT.md](KLIENT.md#nowa-wersja-w-trakcie-gry).

- Klient widzi 5×5 kawałków wokół siebie. Kto stoi w tym samym kawałku, widzi to samo, więc należy do jednego pokoju.
- Kamera może na chwilę zajrzeć gdzie indziej (`server/podglad.ts`): 3×3 kawałki, tylko te, które gracz ma na mapie, i bez obcych. Ta paczka idzie osobno, poza pokojem.
- **Jedna paczka na takt.** Ruch i zdarzenia z tych 25 kawałków lecą razem. Przy osobnych wiadomościach tysiąc graczy zajmował cały rdzeń samym pisaniem do gniazd.
- Z jednego kawałka leci najwyżej 40 kroków na takt, a powyżej 400 osób ruch idzie co drugi takt. W tłumie każdy odświeża się rzadziej, a klient to wygładza.
- Nieznany gracz albo pociąg w buforze: klient sam dopytuje o opis.
- Klient chodzi od razu, a serwer sprawdza prędkość i teren, w razie oszustwa cofa.
- Każda czynność za pieniądze to pytanie z potwierdzeniem, a rozstrzyga serwer.

## Rok, pogoda i wydarzenia

- Doba trwa 16 minut, rok osiem dób, czyli trochę ponad dwie godziny. W jeden wieczór widać co najmniej dwie pory roku.
- Wszystko wynika z zegara serwera i ziarna (`src/shared/climate.ts`, `seasons.ts`, `events.ts`), więc każdy widzi to samo i nic z tego nie zajmuje łącza.
- Pory roku zmieniają zasady, nie tylko kolory: śnieg spowalnia pociągi bez pługa, na mokrych liściach hamuje się dłużej, w upał jedzie się wolniej, a zimą chodzi się po zamarzniętych jeziorach.
- Co jakiś czas dzieje się coś dla wszystkich naraz: festyn, pociąg widmo, zlot parowozów, strajk gołębi, kometa, zamieć stulecia, Dzień Bez Opóźnień.

## Cele bez końca

Pierwsze 43 cele (`src/shared/goals.ts`) prowadzą nową osobę krok po kroku, po jednym naraz. Potem działa drugi system (`src/shared/cele/`, `src/server/cele/`), który nigdy się nie kończy. Jest dla wszystkich, bez biletu.

- **Trzy cele naraz** z listy `CELE`. Losuje je `wylosuj` w `server/cele/index.ts`: nic, co gracz już spełnił, nic ponad jego poziom i nic, czego w jego świecie nie da się zrobić. Gdy na liście brakuje łatwych, wchodzą dokładki, czyli ten sam licznik o co najmniej jedną czwartą dalej. Jeden cel można wymienić raz na dobę w grze.
- **Nic nie zalicza się samo przy wejściu.** Najpierw pomiar (`mierz.ts`), potem losowanie. Liczniki mierzone biorą się z majątku, a zostaje najlepszy wynik.
- **Nagroda to część drogi do następnego poziomu** (`shared/cele/nagrody.ts`), bo stałe punkty po trzydziestym poziomie nic nie znaczą. Nie ma nagród za zderzenia, mandaty, potrącenia ani szkodę u innych.
- **Rozdziały**: pięć celów i pomnik do postawienia, osiem pomników, dalej sama premia.
- **Cel tygodnia** całego serwera zmienia się w poniedziałek o północy czasu Greenwich. Leży w notatce świata `cel-tygodnia`. Poprzeczka idzie za tym, ile udało się poprzednim razem, a nagrodę dostaje każdy, kto dołożył jedną tysięczną.
- **Z zegarem**: cel na porę roku, zamówienie gminy (kurs między dwiema miejscowościami w 48 minut, czyli 3 dni w grze) i wyzwania, które po wygranej robią się trudniejsze, a po przegranej łatwiejsze.
- **Kamienie milowe** idą w szeregu 1, 2, 5, 10 i nie mają końca.
- **Gwiazdki linii** za tłok, zarobek i punktualność liczą się w pamięci serwera (`linie.ts`), więc po restarcie każda linia musi znowu przejechać kilka kursów.
- **Ukryte cele**: gracz widzi tylko, ile ich jest. Serwer nie mówi, jak blisko jest do następnego.

Kto skończył listę, ma w zapisie `po:cud`, a nie `koniec`. Cel dopisany na końcu `GOALS` dostanie więc także on.

## Zabawy poza koleją

Gra ma dawać powód, żeby wysiąść z pociągu. Każda z tych rzeczy trwa najwyżej kilka minut i zostawia widoczny ślad: monety, stempel albo tytuł pod imieniem.

- **Zlecenia** z tablicy na stacji, na początek najwyżej trzy naraz, ze strzałką do celu.
- **Wędka**: jeden przycisk do wszystkiego, 20 gatunków, zimą przerębel.
- **Aparat i album**: zdjęcie to prawdziwa klatka z gry, 47 stempli na 6 stronach.
- **Znaleziska** inne w każdej porze roku.
- **Psikusy**: śnieżki, pomidory, gesty, prezenty, wyścigi. Trafienie spowalnia na chwilę, a limity chronią przed nękaniem. Z telefonu wysyła się znajomym zdjęcia, pieniądze i rzeczy (`shared/dary.ts`): paczka czeka w rozmowie, a pieniądze, towary i znaleziska mają wspólny dzienny limit, żeby nie dało się hodować postaci.
- **Własne pojazdy**: dziewiętnaście, od rolek po motocykl. Sprzedają je salony, a nie stacja.

## Wygląd

- **Kanciasta makieta low poly oświetlona jak film.** Płaskie ścianki bez tekstur, miękkie cienie, noc ze świecącymi oknami i latarniami. Zasady i skala są w [STYL.md](STYL.md).
- Trzy widoki pod jednym klawiszem: z góry, zza pleców i z oczu. W pociągu ten ostatni to kabina maszynisty albo miejsce przy oknie.
- Polski krajobraz: rzepak, wierzby, bociany, kamienice, bloki w pastelach, kapliczki, stogi.
- Interfejs jak kolejowe druki z tego samego pudełka co makieta: żółty plakat „Odjazdy”, granatowe tablice stacyjne, kartonowe bilety. Font Sofia Sans, zrobiony dla komunikacji miejskiej w Sofii.
- Sterowanie: klawiatura z myszą, dotyk i pad DualSense, wszystko od pierwszego etapu.

## Etapy

1. **Cienki kawałek**: wejście, chodzenie, tor między wsiami, przejazd z pasażerami, zarobek, zapis, druga osoba na żywo.
2. **Kolej**: mosty, tunele, trakcja, wagony, ulepszenia, maszyniści, tramwaje, katalog z POLREGIO.
3. **Miasta**: zakładanie, granice, budynki, fabryki, towary, kurorty, wykup.
4. **Przejazdy** i psikusy.
5. **Szlif**: wygląd, minimapa, dźwięk, pad, telefon.
6. **Pomiar** sztucznymi graczami i poprawki.

## Podział plików

| Obszar                         | Pliki                                    |
| ------------------------------ | ---------------------------------------- |
| Wspólne reguły, bez Node i DOM | `src/shared/`                            |
| Stan świata i zapis            | `src/server/world.ts`, `store.ts`        |
| Symulacja                      | `src/server/sim/`                        |
| Sieć                           | `src/server/polaczenia.ts`, `src/server/hub.ts`, `src/client/net.ts` |
| Obraz 3D                       | `src/client/render/`                     |
| Panele Vue                     | `src/client/ui/`                         |
| Pad, klawiatura, dotyk         | `src/client/input/`                      |
