# Rogatki

**Zagraj: https://rogatki.apkeo.pl** (za darmo, bez pobierania i bez konta, po polsku i angielsku)

Wspólny sandbox w przeglądarce: jeden świat dla wszystkich, tory, pociągi, auta, własna ziemia i kierowcy, którzy utknęli między rogatkami i nie wiedzą, że szlaban wolno wyłamać. Zaczyna się od chaty z papy, a kończy na przystanku pod Wieżą Ajfla.

![Miasto w grze](docs/zrzuty/gra-pl.jpg)

| | |
|---|---|
| ![Działki na sprzedaż](docs/zrzuty/dzialki.jpg) | ![Maluch na kocich łbach](docs/zrzuty/maluch.jpg) |
| ![Wybór mostu](docs/zrzuty/wybor-mostu.jpg) | ![Telefon](docs/zrzuty/telefon-w-grze.jpg) |

## Uruchomienie

Potrzebny jest Node 24. Za pierwszym razem `npm install`, a potem zawsze jedno polecenie:

```powershell
npm run dev
```

W konsoli pojawi się adres, zwykle http://localhost:4700. Druga osoba to drugie okno prywatne albo inna przeglądarka (zwykła druga karta to ta sama postać).

| Polecenie | Co robi |
|---|---|
| `npm run dev -- --lan` | gra także dla telefonu w tej samej sieci |
| `npm test` | testy |
| `npm run obciazenie -- 1000 1000 20` | 1000 graczy i 1000 pociągów przez 20 sekund, prawdziwe połączenia |
| `npm run takt` | ile trwa takt przy tysiącu graczy i co w nim siedzi, bez sieci, w minutę ([docs/WYDAJNOSC.md](docs/WYDAJNOSC.md)) |
| `npm run build`, potem `npm start` | wersja produkcyjna w `dist/`, bez `node_modules`, port 4701 |

Świat zapisuje się w `dane/swiat.db`. Usunięcie tego pliku zaczyna świat od nowa. Zmienne: `DANE` (inny plik), `SERVER_PORT`, `HOST`, `ZIARNO` (tylko dla nowego świata).

## Sterowanie

| | Klawiatura i mysz | Dotyk | DualSense |
|---|---|---|---|
| Chodzenie | WASD albo klik, Shift biegnie | gałka w lewym dolnym rogu | lewa gałka |
| Jazda | W gaz, S hamulec, A i D zwrotnica | przyciski | R2, L2, krzyżak |
| Główna czynność | E | żółty przycisk | × |
| Następna podpowiedź | Tab | stuknięcie | ↓ |
| Trąbienie, krzyk | spacja | przycisk | □ |
| Narzędzia | 1-9 | Buduj | △, L1, R1 |
| Wszystkie przyciski ekranu | mysz | stuknięcie | Options |
| Kamera | Q, R, przeciąganie, kółko | jeden i dwa palce | prawa gałka |
| Widok zza pleców i z oczu | V albo przybliżanie do końca | przycisk z okiem | Create |
| Gesty, rzut, zdjęcie | G, F, P | menu obok mapki | ↑ |
| Pojazdy, zlecenia, kalendarz, album | H, J, K, L | menu obok mapki | Options |

## Co działa

- **Świat**: z ziarna, 8 tysięcy pól w każdą stronę i 20 krain, każda z własnymi roślinami, zwierzętami i towarem. Rzeki od 1 do 9 pól, jeziora, morza, 16 cudów natury, cztery pory roku i pogoda.
- **Ziemia**: cały świat w działkach 4×4, wszystkie na sprzedaż. Cena z ziarna i położenia, akt na 30 dni, wystawianie za własną cenę, tabliczki właścicieli. Tor na cudzej ziemi dolicza jej cenę.
- **Budynki**: stawia, burzy i przebudowuje je gracz. 86 domów i wieżowców, 82 budowle z całego świata pod śmiesznymi nazwami (pod 25 z nich przejedzie pociąg), 24 sklepy.
- **Tory**: rozjazdy, tunele, trakcja, semafory i mijanka jednym kliknięciem. Dwa pociągi na jednym torze to kraksa, wrak i rachunek dla winnego.
- **Mosty i drogi**: 29 mostów, od patyków po wielkie wiszące, dobieranych do szerokości rzeki, i 10 nawierzchni, od których zależy prędkość.
- **Tabor**: 183 pojazdy, w tym 23 z działu POLREGIO i 74 tramwaje. Maszyniści na etacie, warsztat, lakiernia.
- **Auta**: 59 modeli, zasięg, benzyna, prąd i wodór, własne stacje, laweta, właściciele i kradzieże. Policja łapie w 98% przypadków.
- **Sklepy i telefon**: kupuje się przy drzwiach, właściciel sklepu bierze prowizję. Telefon daje znajomych, wiadomości i zakupy z kurierem pod własny budynek.
- **Po co jeździć daleko**: każda kraina ma towar, za który gdzie indziej płacą do 9 razy więcej, a cuda świata wymagają materiałów z kilku krain i ściągają turystów.
- **Potrącenia**: pociąg nie skręca. Krew można wyłączyć w ustawieniach, wtedy leci konfetti. Rachunek i pobudka na własnej działce.
- **Przejazdy**: kategorie od D do wiaduktu. Kierowca utyka pod szlabanem, a ratuje go trąbienie albo krzyk.
- **Poza koleją**: zlecenia, wędka, pływanie, aparat z albumem, znaleziska, śnieżki i pomidory, gesty, wyścigi, wydarzenia dla całego świata.
- **Wszyscy razem**: jeden świat bez pokoi, czat, ranking, flaga przy nicku, licznik osób online, jazda cudzym pociągiem, krowa na torach.
- **Języki**: polski i angielski, razem z nazwami, żartami i komunikatami serwera. Następny język to jeden wpis na liście i słownik ([docs/JEZYKI.md](docs/JEZYKI.md)).
- **Zapis**: co 2 sekundy. Postać przenosi się na inne urządzenie kodem z ustawień. Świat z pierwszej wersji nie pasuje do nowej mapy: gracze zachowują postać, poziom, album i część pieniędzy.

## Strona

| | |
|---|---|
| ![Strona główna](docs/zrzuty/strona-glowna.jpg) | ![Kraksa sterowana przewijaniem](docs/zrzuty/strona-kraksa.jpg) |
| ![Baza przedmiotów](docs/zrzuty/strona-baza.jpg) | ![Wiki](docs/zrzuty/strona-wiki.jpg) |

| Adres | Co tam jest |
|---|---|
| `/` i `/en` | strona główna: siedem scen 3D z modeli gry, sterowanych przewijaniem |
| `/graj` i `/en/play` | gra |
| `/wiki` | 39 poradników z wyszukiwarką |
| `/przedmioty` i `/en/items` | 872 rzeczy z gry, każda z obrazkiem i liczbami prosto z katalogów |
| `/ranking` | najlepsi gracze, na żywo z serwera |
| `/prywatnosc`, `/regulamin`, `/cookies` i inne | polityki, regulamin, kontakt |

Strony powstają przy budowaniu jako zwykły HTML, po jednym dokumencie na język, z mapą strony, `hreflang` i danymi schema.org. Pasek na górze proponuje język z nagłówka przeglądarki. Lighthouse na telefonie, na tym komputerze: dostępność, dobre praktyki i SEO po 100, wydajność 99–100. Jak dodać stronę, poradnik albo rzecz do bazy: [docs/STRONA.md](docs/STRONA.md).

## Zmierzone obciążenie

Serwer i sztuczni gracze na jednym komputerze (Core Ultra 7 265K), prawdziwe połączenia Socket.IO, wszyscy startują w tej samej okolicy, a pociągi jeżdżą po liniach z mijankami i semaforami:

| Graczy | Pociągów | Takt średnio | 99% taktów | Odpowiedź, mediana | Odpowiedź, 99% | Dane na gracza |
|---|---|---|---|---|---|---|
| 300 | 1000 | 15 ms | 39 ms | 1 ms | 31 ms | 111 KB/s |
| 1000 | 1000 | 32 ms | 70 ms | 24 ms | 76 ms | 134 KB/s |

Limit taktu to 100 ms, a najgorszy przy tysiącu osób w jednym miejscu trwał 90 ms. Na wolniejszym procesorze zapas będzie mniejszy. Podział na kroki i porównanie ze starszą wersją: [docs/WYDAJNOSC.md](docs/WYDAJNOSC.md). Przez internet tego nie mierzono.

## Czego nie ma

- Kont i haseł: postacią jest kod w przeglądarce. Kto go zgubi, traci postać.
- Rozkładów jazdy.
- Statków i samolotów.
- Moderacji czatu i narzędzi administratora. Zgłoszenia i usuwanie postaci załatwia się ręcznie.
- Wielu procesów serwera. Świat mieści się w jednym, a powyżej tysiąca osób trzeba by go podzielić.

## Czego nie sprawdzono

- **Prawdziwego DualSense**: przyciski, gałki i menu przeszły test na udawanym padzie. Wibracji, adaptacyjnych spustów, głośnika i światła nikt nie czuł.
- **Dźwięku uchem**: nagrania ocenił program, a muzyka gra na żywo w przeglądarce. Człowiek jeszcze tego nie słyszał.
- **Prawdziwego telefonu**: dotyk i układ sprawdzono w Chrome udającym telefon, bez płynności i zużycia baterii.
- Safari i Firefoksa oraz trybu `--lan`. To samo dotyczy strony głównej.
- Polityk i regulaminu przez prawnika.
- Ekonomii w długiej grze: pierwsze pół godziny jest przegrane, a ceny na wyższych poziomach są policzone na sucho.

Projekt gry: [docs/PROJEKT.md](docs/PROJEKT.md). Dźwięki i ich źródła: [docs/DZWIEKI.md](docs/DZWIEKI.md), [scripts/dzwieki/ZRODLA.md](scripts/dzwieki/ZRODLA.md).
