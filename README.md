# Rogatki

Wspólny sandbox kolejowy w przeglądarce: jeden świat dla wszystkich, tory, pociągi, miasta i kierowcy, którzy utknęli między rogatkami i nie wiedzą, że szlaban wolno wyłamać.

![Miasto w dzień](docs/zrzuty/miasto.jpg)

| | |
|---|---|
| ![Miasto nocą](docs/zrzuty/noc.jpg) | ![Tunel z przekrojem góry](docs/zrzuty/tunel.jpg) |
| ![Parowóz na moście](docs/zrzuty/parowoz.jpg) | ![Kabina maszynisty](docs/zrzuty/kabina.jpg) |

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

- **Świat**: z ziarna, 8 tysięcy pól w każdą stronę. Góry, rzeki, jeziora, morza, ocean, lasy, wsie z drogami, złoża i dzikie zwierzęta. Nieodkryty teren kryją chmury.
- **Obraz**: kanciaste low poly, miękkie cienie, przezroczysta woda, dzień i noc z latarniami, cztery pory roku i pogoda. Widok z góry, zza pleców i z oczu, w pociągu także z kabiny.
- **Tory**: siatka z ukosami i rozjazdami, mosty na wodzie, tunele w górach, trakcja, drogi, wyburzanie.
- **Tabor**: 183 pojazdy, w tym 23 z działu POLREGIO i 74 tramwaje (najpierw Łódź, potem Polska, sąsiedzi i świat). Kupowanie wagonów, warsztat, lakiernia, maszyniści na etacie.
- **Przejazdy**: kategorie od D do wiaduktu. Kierowca utyka pod szlabanem, a ratuje go trąbienie albo krzyk. Tabliczka „WYŁAM MNIE”. Zderzenie to postój i rachunek, bez ofiar.
- **Miasta**: kupno wsi albo założenie własnego z nazwą i granicami. Zaczynają jako wsie i rosną równym tempem, ale tylko wtedy, gdy pociągi dowożą ludzi: domy, kamienice, bloki, wieżowce i ulice z ruchem. Do tego usługi, fabryki z pracownikami, towary, kurorty nad wodą, wykupywanie miast innym.
- **Poza koleją**: zlecenia, wędka, aparat z albumem, znaleziska, śnieżki i pomidory, gesty, prezenty, wyścigi, hulajnoga i sanki, wydarzenia dla całego świata.
- **Wszyscy razem**: jeden świat bez pokoi, czat, ranking, jazda cudzym pociągiem, krowa na torach. Nowi zaczynają przy ostatnio założonym mieście.
- **Zapis**: co 2 sekundy. Sprawdzone twardym ubiciem serwera: wróciły pieniądze co do złotówki, tory, miasta i pociągi w ruchu. Postać przenosi się na inne urządzenie kodem z ustawień.

## Zmierzone obciążenie

Serwer i sztuczni gracze na jednym komputerze (Core Ultra 7 265K), prawdziwe połączenia Socket.IO, wszyscy startują w tej samej okolicy:

| Graczy | Pociągów | Takt średnio | 99% taktów | Odpowiedź, mediana | Odpowiedź, 99% | Dane na gracza |
|---|---|---|---|---|---|---|
| 300 | 1000 | 4,8 ms | 10,8 ms | 0,4 ms | 8,7 ms | 51 KB/s |
| 1000 | 1000 | 15,2 ms | 42,8 ms | 4,2 ms | 43 ms | 61 KB/s |

Limit taktu to 100 ms. Serwer zajął 37% jednego rdzenia i 350 MB pamięci, nikogo nie rozłączyło, choć procesor komputera był w tym czasie zajęty w całości także czymś innym. Tysiąc osób w jednej okolicy to razem około 490 Mb/s wysyłania, więc na prawdziwym serwerze pierwszym ograniczeniem będzie łącze, a nie procesor. Przez internet tego nie mierzono.

## Czego nie ma

- Kont i haseł: postacią jest kod w przeglądarce. Kto go zgubi, traci postać.
- Rozkładów jazdy i zderzeń pociągów, a semafory są tylko ozdobą. Składy mijają się „na wdechu”, żeby nikt nie zablokował innym torów.
- Statków i samolotów.
- Moderacji czatu i narzędzi administratora. Są potrzebne, zanim gra trafi do obcych ludzi.
- Wielu procesów serwera. Świat mieści się w jednym, a powyżej tysiąca osób trzeba by go podzielić.

## Czego nie sprawdzono

- **Prawdziwego DualSense**: przyciski, gałki i menu przeszły test na udawanym padzie. Wibracji, adaptacyjnych spustów, głośnika i światła nikt nie czuł.
- **Dźwięku uchem**: 146 nagrań ocenił program, a muzyka gra na żywo w przeglądarce. Człowiek jeszcze tego nie słyszał.
- **Prawdziwego telefonu**: dotyk i układ sprawdzono w Chrome udającym telefon, bez płynności i zużycia baterii.
- Safari i Firefoksa oraz trybu `--lan`.
- Ekonomii w długiej grze: początek jest przegrany, a ceny na wyższych poziomach są policzone na sucho.

Projekt gry: [docs/PROJEKT.md](docs/PROJEKT.md). Dźwięki i ich źródła: [docs/DZWIEKI.md](docs/DZWIEKI.md), [scripts/dzwieki/ZRODLA.md](scripts/dzwieki/ZRODLA.md).
