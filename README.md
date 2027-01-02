# Wykolejka

**Zagraj: https://wykolejka.pl** (za darmo, bez pobierania i bez konta, po polsku i angielsku)

Wspólny sandbox w przeglądarce: jeden świat dla wszystkich, tory, pociągi, auta, statki, własna wieś i kierowcy, którzy utknęli między rogatkami i nie wiedzą, że szlaban wolno wyłamać. Zaczyna się w skórze mamuta i bez grosza, a kończy na przystanku pod Wieżą Ajfla albo za sterem Titanika.

![Miasto w grze](docs/zrzuty/gra-pl.jpg)

|                                                 |                                                   |
| ----------------------------------------------- | ------------------------------------------------- |
| ![Węzeł drogowy zimową nocą](docs/zrzuty/wezel-noca.jpg) | ![Wybór postaci na starcie](docs/zrzuty/start-gry.jpg) |
| ![Port ze statkami](docs/zrzuty/port.jpg) | ![Most zwodzony widziany z promu](docs/zrzuty/most-zwodzony.jpg) |

## Uruchomienie

Potrzebny jest Node 24. Za pierwszym razem `npm install`, a potem zawsze jedno polecenie:

```powershell
npm run dev
```

W konsoli pojawi się adres, zwykle http://localhost:4700. Druga osoba to drugie okno prywatne albo inna przeglądarka (zwykła druga karta to ta sama postać).

| Polecenie                            | Co robi                                                                                                           |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `npm run dev -- --lan`               | gra także dla telefonu w tej samej sieci                                                                          |
| `npm test`                           | testy                                                                                                             |
| `npm run obciazenie -- 1000 1000 20` | 1000 graczy i 1000 pociągów przez 20 sekund, prawdziwe połączenia                                                 |
| `npm run takt`                       | ile trwa takt przy tysiącu graczy i co w nim siedzi, bez sieci, w minutę ([docs/WYDAJNOSC.md](docs/WYDAJNOSC.md)) |
| `npm run build`, potem `npm start`   | wersja produkcyjna w `dist/`, bez `node_modules`, port 4701                                                       |

Świat zapisuje się w `dane/swiat.db`. Usunięcie tego pliku zaczyna świat od nowa. Zmienne: `DANE` (inny plik), `SERVER_PORT`, `HOST`, `ZIARNO` (tylko dla nowego świata).

## Sterowanie

|                                     | Klawiatura i mysz                 | Dotyk                     | DualSense       |
| ----------------------------------- | --------------------------------- | ------------------------- | --------------- |
| Chodzenie                           | WASD albo klik, Shift biegnie     | gałka w lewym dolnym rogu | lewa gałka      |
| Jazda                               | W gaz, S hamulec, A i D zwrotnica | przyciski                 | R2, L2, krzyżak |
| Główna czynność                     | E                                 | żółty przycisk            | ×               |
| Następna podpowiedź                 | Tab                               | stuknięcie                | ↓               |
| Trąbienie, krzyk                    | spacja                            | przycisk                  | □               |
| Narzędzia                           | 1-9                               | Buduj                     | △, L1, R1       |
| Wszystkie przyciski ekranu          | mysz                              | stuknięcie                | Options         |
| Kamera                              | Q, R, przeciąganie, kółko         | jeden i dwa palce         | prawa gałka     |
| Widok zza pleców i z oczu           | V albo przybliżanie do końca      | przycisk z okiem          | Create          |
| Gesty, rzut, zdjęcie                | G, F, P                           | menu obok mapki           | ↑               |
| Pojazdy, zlecenia, kalendarz, album | H, J, K, L                        | menu obok mapki           | Options         |
| Wiki bez wychodzenia z gry          | U                                 | menu obok mapki           | Options         |

## Co działa

- **Świat**: z ziarna, 8 tysięcy pól w każdą stronę i 20 krain, każda z własnymi roślinami, zwierzętami i towarem. Rzeki od 1 do 9 pól, jeziora, morza, 16 cudów natury i cztery pory roku.
- **Postacie**: gracz jest człowiekiem, a zwierzęta to mieszkańcy i boty. Konfigurator ciała, gotowe typy na start i 619 ciuchów w ciucholandzie i butikach: marki z całego świata, tylko po przejściach.
- **Ziemia**: cały świat w działkach 4×4, wszystkie na sprzedaż. Cena z ziarna i położenia, akt na 30 dni, wystawianie za własną cenę, tabliczki właścicieli. Tor na cudzej ziemi dolicza jej cenę.
- **Miejscowości**: dom z dala od innych zakłada własną wieś. Ma granice, nazwę i burmistrza, a dwie sąsiednie zostają dwiema, dopóki burmistrzowie się nie dogadają. Nazwę wsi i własnego przystanku zmienia się za pieniądze.
- **Budynki**: 496 do postawienia, od szałasu po wieżowce, w tym 203 usługi (szkoły, szpitale, komisariaty), 38 sklepów i 82 cuda świata pod śmiesznymi nazwami.
- **Drobiazgi**: 247 rzeczy na własny ogródek, w tym 124 świecące. Kolory i efekty zmienia się od ręki, a tabliczki, neony i transparenty przyjmują własny napis.
- **Tory**: rozjazdy, tunele, trakcja, semafory i mijanka jednym kliknięciem. Dwa pociągi na jednym torze to kraksa, wrak i rachunek dla winnego.
- **Drogi**: od polnej po aleję z buspasem, 10 nawierzchni, 29 mostów, ronda, estakady i węzły, na których wujek krąży od wtorku. Tramwaj jeździ też w jezdni i ma pierwszeństwo jak w Łodzi.
- **Tabor**: 183 pojazdy, w tym 23 z działu POLREGIO i 74 tramwaje. W oknach widać, ilu ludzi jedzie. Maszyniści na etacie, warsztat, lakiernia.
- **Auta**: 79 modeli z salonów samochodowych, jazda próbna, benzyna, prąd i wodór, laweta, właściciele i kradzieże. Policja łapie w 98% przypadków.
- **Statki**: 71, od tratwy z palet po Titanika, z trzech rodzajów stoczni. Żagle na prawdziwy wiatr, wiosła, turyści, promy, ładunki i laweta, która zawiezie jacht do innej krainy.
- **Misje**: 95 zleceń z 11 rodzin, zawsze dobranych do miejsca, w którym stoi gracz.
- **Pogoda**: zmienia hamowanie aut i pociągów, żeglugę, ruch w sklepach, czynsz w kurortach i to, czy przyda się parasol.
- **Sklepy i telefon**: kupuje się przy drzwiach, właściciel sklepu bierze prowizję. Telefon daje znajomych, wiadomości i zakupy z kurierem, a kompas prowadzi do wybranego znajomego.
- **Po co jeździć daleko**: każda kraina ma towar, za który gdzie indziej płacą do 9 razy więcej, a cuda świata wymagają materiałów z kilku krain i ściągają turystów.
- **Towar na oczach**: kopalnie, huty, magazyny, pociągi towarowe i ciężarówki, a z bliska tragarze z wózkami i taśmy. Nic nie przechodzi samo, więc widać każdą sztukę ([docs/TRANSPORT.md](docs/TRANSPORT.md)).
- **Potrącenia**: pociąg nie skręca. Krew można wyłączyć w ustawieniach, wtedy leci konfetti. Rachunek i pobudka na własnej działce.
- **Przejazdy**: kategorie od D do wiaduktu. Kierowca utyka pod szlabanem, a ratuje go trąbienie albo krzyk.
- **Poza koleją**: zlecenia, wędka, pływanie, aparat z albumem, znaleziska, śnieżki i pomidory, gesty, wyścigi, wydarzenia dla całego świata.
- **Wszyscy razem**: jeden świat bez pokoi, czat, ranking, flaga przy nicku, licznik osób online, jazda cudzym pociągiem, krowa na torach.
- **Nowości**: każda wersja przedstawia się sama, zieloną tabliczką w miejscu zmiany, kartką po aktualizacji i stroną z historią. Jak dopisać następną: [docs/NOWOSCI.md](docs/NOWOSCI.md).
- **Języki**: polski i angielski, razem z nazwami, żartami i komunikatami serwera. Następny język to jeden wpis na liście i słownik ([docs/JEZYKI.md](docs/JEZYKI.md)).
- **Konto**: niepotrzebne do gry. Kto chce, loguje się hasłem, kodem z listu, Google albo Facebookiem i łączy postacie z kilku urządzeń. Bez konta postać przenosi się kodem z ustawień.
- **Zapis**: ciągły, bez zapisywania ręcznego. Po awarii prądu cofa się najwyżej 10 sekund.

## Klucze

Gra działa bez żadnego klucza, tylko te rzeczy się wtedy nie pokazują. Klucze wpisuje się do `/opt/wykolejka/.env` na serwerze, a lokalnie do zmiennych środowiska.

| Co włączają                                                                                           | Jak je zdobyć                                        |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Kasa: banery z własną grafiką na miesiąc i wyłączenie reklam (Stripe), panel do zatwierdzania banerów | [docs/klucze-kasa.md](docs/klucze-kasa.md)           |
| Konta: Google, Facebook, listy z kodem (Resend)                                                       | [docs/klucze-logowanie.md](docs/klucze-logowanie.md) |
| Reklamy AdSense, w grze tylko w przerwach, które robi sam gracz                                       | [docs/klucze-reklamy.md](docs/klucze-reklamy.md)     |

## Strona

|                                                  |                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------- |
| ![Strona główna](docs/zrzuty/strona-glowna.jpg)  | ![Kraksa sterowana przewijaniem](docs/zrzuty/strona-kraksa.jpg) |
| ![Baza przedmiotów](docs/zrzuty/strona-baza.jpg) | ![Wiki](docs/zrzuty/strona-wiki.jpg)                            |

| Adres                                          | Co tam jest                                                                                           |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/` i `/en`                                    | strona główna: rogatki, pociągi, kraksa i miasto na deser, w scenach 3D z modeli gry, sterowanych przewijaniem |
| `/graj` i `/en/play`                           | gra                                                                                                   |
| `/wiki`                                        | 49 poradników z wyszukiwarką                                                                          |
| `/przedmioty` i `/en/items`                    | 1961 rzeczy z gry z obrazkami i liczbami prosto z katalogów                                           |
| `/ranking`                                     | najlepsi gracze, na żywo z serwera                                                                    |
| `/nowosci` i `/en/whats-new`                   | historia zmian wersja po wersji i kanał RSS                                                           |
| `/prywatnosc`, `/regulamin`, `/cookies` i inne | polityki, regulamin, kontakt                                                                          |

Strony powstają przy budowaniu jako zwykły HTML, po jednym dokumencie na język, z mapą strony, `hreflang` i danymi schema.org. Pasek na górze proponuje język z nagłówka przeglądarki. Lighthouse na telefonie, na tym komputerze: dostępność, dobre praktyki i SEO po 100, wydajność 98–100. Jak dodać stronę, poradnik albo rzecz do bazy: [docs/STRONA.md](docs/STRONA.md).

## Zmierzone obciążenie

Serwer i sztuczni gracze na jednym komputerze (Core Ultra 7 265K), prawdziwe połączenia Socket.IO, wszyscy startują w tej samej okolicy, a pociągi jeżdżą po liniach z mijankami i semaforami:

| Graczy | Pociągów | Takt średnio | 99% taktów | Odpowiedź, mediana | Odpowiedź, 99% | Dane na gracza |
| ------ | -------- | ------------ | ---------- | ------------------ | -------------- | -------------- |
| 300    | 1000     | 15 ms        | 39 ms      | 1 ms               | 31 ms          | 111 KB/s       |
| 1000   | 1000     | 32 ms        | 70 ms      | 24 ms              | 76 ms          | 134 KB/s       |

Limit taktu to 100 ms, a najgorszy przy tysiącu osób w jednym miejscu trwał 90 ms. Na wolniejszym procesorze zapas będzie mniejszy. Podział na kroki i porównanie ze starszą wersją: [docs/WYDAJNOSC.md](docs/WYDAJNOSC.md). Przez internet tego nie mierzono.

## Czego nie ma

- Rozkładów jazdy.
- Samolotów.
- Moderacji czatu. Zgłoszenia załatwia się ręcznie, a panel `/admin` służy tylko do banerów.
- Wielu procesów serwera. Świat mieści się w jednym, a powyżej tysiąca osób trzeba by go podzielić.

## Czego nie sprawdzono

- **Prawdziwego DualSense**: przyciski, gałki i menu przeszły test na udawanym padzie. Wibracji, adaptacyjnych spustów, głośnika i światła nikt nie czuł.
- **Dźwięku uchem**: nagrania ocenił program, a muzyka gra na żywo w przeglądarce. Człowiek jeszcze tego nie słyszał.
- **Prawdziwego telefonu**: dotyk i układ sprawdzono w Chrome udającym telefon, bez płynności i zużycia baterii.
- Safari i Firefoksa oraz trybu `--lan`. To samo dotyczy strony głównej.
- Prawdziwych płatności, logowania, listów i reklam: wszystko sprawdzono na udawanych serwerach Stripe, Google, Facebooka i Resend, bo kluczy jeszcze nie ma.
- Polityk i regulaminu przez prawnika.
- Ekonomii w długiej grze: pierwsze pół godziny jest przegrane, a ceny na wyższych poziomach są policzone na sucho.

Projekt gry: [docs/PROJEKT.md](docs/PROJEKT.md). Dźwięki i ich źródła: [docs/DZWIEKI.md](docs/DZWIEKI.md), [scripts/dzwieki/ZRODLA.md](scripts/dzwieki/ZRODLA.md).
