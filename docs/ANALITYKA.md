# Statystyki

Własne, bez nikogo z zewnątrz. Leżą w osobnym pliku obok świata (`dane/analityka.db`), a ogląda się je w `/admin`. Gra bez nich działa dalej: kto skasuje ten plik, traci tylko liczby.

## Dwie warstwy

**Zawsze, bez pytania.** Zapisuje to sam serwer i niczego nie zostawia na urządzeniu. Podstawa to uzasadniony interes, a polityka prywatności mówi o tym wprost.

- Każda otwarta strona i każde pytanie do API: czas, adres, status, ile trwało, pełny adres IP, przeglądarka, języki, odsyłacz i pozostałe nieszkodliwe nagłówki.
- Wizyty: pół godziny ciszy zaczyna nową. Każda ma pierwszą i ostatnią stronę, kanał, utm, numer kliknięcia z reklamy, kraj i urządzenie.
- Sesje gry: kto, skąd, od kiedy do kiedy, dlaczego wyszedł, wersja gry, poziom na wejściu i na wyjściu.
- Zdarzenia z gry, spis niżej.
- Błędy skryptów, bez śladu, komu się przydarzyły.
- Co minutę stan serwera: takt, pamięć, procesor, ilu gra.

**Tylko po zgodzie.** Tu już coś leży w przeglądarce: losowy numer `wykolejka-gosc`.

- Jedna osoba mimo zmiany adresu IP, jej pierwsze i ostatnie źródło przez 90 dni.
- Kliknięcia, przewijanie, czas na stronie, szybkość stron (LCP, CLS, INP, TTFB), rozmiar okna, strefa czasowa.
- Panele otwierane w grze, objaśnienia zamknięte bez czytania, klatki na sekundę, słowa szukane w wiki.

O zgodzie decyduje serwer, po tym, co sam ma zapisane. Przeglądarka może twierdzić cokolwiek. Sygnał GPC znaczy „nie”. Zgoda wygasa po roku albo po zmianie `WERSJA_ZGODY` w `src/shared/analityka.ts`. Cofnięta kasuje numer i wszystko, co pod nim zebrano, a dziennik decyzji zostaje na trzy lata bez adresu IP.

## Czego tu nigdy nie ma

Ciasteczek, kluczy, kodów logowania, parametrów OAuth, adresów e-mail, treści czatu i SMS-ów. Wycina je `src/server/analityka/czysto.ts` tuż przed zapisem, z adresów, odsyłaczy, nagłówków i napisów na przyciskach. Nowy tajny parametr w adresie? Dopisz go tam i w teście „tajemnice nie trafiają do bazy”.

## Jak dopisać zdarzenie

Na serwerze, skądkolwiek, także w takcie (to tylko dopisanie do listy w pamięci):

```ts
import {zdarzenie} from './analityka.ts'
zdarzenie('misja', {gracz: p.id, co: 'wygrana:kurier'})
```

W przeglądarce, na stronach i w grze. Bez zgody nic nie robi:

```ts
import {zglos} from '../strona/klient/analityka.ts'
zglos('panel', {co: 'bilet', ile: 12})
```

- `co` to krótki klucz rzeczy, nigdy imię ani treść. Ludzką nazwę dostaje w `src/server/api/admin/slowa.ts`; bez niej panel pokaże sam klucz.
- Nowe zdarzenie z serwera działa od razu i widać je na osi czasu gracza oraz w „Na żywo”.
- Nowy rodzaj z przeglądarki trzeba dopisać do `RODZAJE` w `src/shared/analityka.ts`, bo nieznane serwer wyrzuca.
- Przyciski w grze liczą się same, jeśli leżą w pudełku z `data-licz="nazwa-miejsca"`.
- Zakupy liczy `src/server/zakupy.ts` dla każdego produktu, więc nowy produkt nie potrzebuje niczego. Inne kroki sprzedaży idą przez `krokSprzedazy` z `src/server/sprzedaz.ts`, a nie przez `zdarzenie`, bo to ono oddziela próby od prawdziwych pieniędzy.

## Spis zdarzeń

| Nazwa                                               | Kiedy                                                                   | `co`                                                       | `ile`                     |
| --------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------- |
| `postac`                                            | nowa postać                                                             |                                                            |                           |
| `cel`                                               | cel osiągnięty                                                          | numer z `goals.ts` albo `cele/lista.ts`, patrz niżej         | sekundy gry do tej chwili |
| `poziom`                                            | awans                                                                   |                                                            | nowy poziom               |
| `pierwszy`                                          | pierwszy tor, przystanek, pojazd, linia, pasażer, budynek, auto, statek | co to było                                                 |                           |
| `zbudowano`, `zburzono`                             | budowa i rozbiórka                                                      | `tor:rail`, `droga`, typ budynku                           | pola albo sztuki          |
| `kupiono`, `ulepszono`, `zatrudniono`               | wydatki w grze                                                          | `pojazd:…`, `auto:…`, `rzecz:…`                            | sztuki                    |
| `misja`                                             | misja                                                                   | `wzieta:`, `wygrana:`, `przegrana:`, `porzucona:` i rodzaj |                           |
| `kraksa`                                            | zderzenie, potrącenie                                                   | `zderzenie`, `rozjechany`                                  |                           |
| `odmowa`                                            | gra czegoś nie pozwoliła                                                | czynność, kreska i zdanie, które zobaczył gracz            |                           |
| `czat`, `sms`                                       | wysłana wiadomość                                                       |                                                            |                           |
| `konto`, `logowanie`                                | konto założone, powrót na konto                                         | `mail`, `haslo`, `google`, `facebook`                      |                           |
| `bez-konta`                                         | „Kup bilet” u kogoś, kto musi najpierw założyć konto                    | produkt                                                    |                           |
| `kasa`                                              | otwarte okno zakupu                                                     | produkt                                                    |                           |
| `zamowienie`, `zakup`, `zwrot`, `spor`, `porzucone` | kolejne kroki płatności                                                 | produkt; odnowienie biletu to `bilet-dalej`                |                           |
| `bilet`                                             | rezygnacja, powrót, odstąpienie, odmowa banku, koniec, kod i prezent    | co się stało, na przykład `koniec:zalega`                  | miesiące z kodu           |
| `usunieta`                                          | ktoś usunął postać                                                      |                                                            |                           |

Cele po głównej liście zapisują się jako `cel` z numerem z `shared/cele/lista.ts` albo z przedrostkiem: `dokladka:`, `kamien:`, `pora:`, `wyzwanie:`, `ukryty:`, a do tego `gmina` i `tydzien`. Ktoś, kto skończył główną listę, ma w zapisie `po:` i numer ostatniego celu.

Czynności z gry (budowa, zakupy za złotówki, odmowy, wiadomości, kraksy) tej samej osoby w jednej godzinie sklejają się w jeden wiersz z licznikiem. Cała sprzedaż na próbnych kluczach Stripe ma dopisek `-probny` i nie jest przychodem, a zakładka Sprzedaż pokazuje ją tylko wtedy, gdy kasa jest próbna.

## Zakładki

Zakres dni i wybór „Ludzie / Niepewni / Roboty / Wszyscy” siedzą w adresie, więc widok da się zapisać w zakładkach przeglądarki. Dni są warszawskie. Każdą tabelę da się pobrać jako CSV dla polskiego Excela.

| Zakładka   | Na jakie pytanie odpowiada                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Przegląd   | czy idzie lepiej niż w poprzednim takim samym okresie i gdzie ludzie odpadają po drodze do gry |
| Na żywo    | kto teraz gra i czyta; odświeża się co 15 sekund                                               |
| Odwiedziny | każda wizyta z adresem IP, a po kliknięciu cała historia jednej przeglądarki                   |
| Źródła     | które miejsca przyprowadzają ludzi, którzy grają i płacą                                       |
| Strony     | co czytają, co klikają, czego szukają i nie znajdują                                           |
| Gracze     | wszystkie postacie, a po kliknięciu sesje, cele i oś czasu jednej                              |
| Gra        | na którym celu ludzie utykają, czy wracają, co budują i czego gra im odmawia                   |
| Sprzedaż   | ilu ludzi klika „Kup bilet”, gdzie rezygnują po drodze do wpłaty i co się potem dzieje z biletami |
| Bilety     | kto ma bilet, ile przynoszą abonamenty, kody do rozdania                                       |
| Technika   | błędy, szybkość, wolne pytania, zdrowie serwera, roboty                                        |
| Zgody      | ilu się zgadza i dziennik decyzji                                                              |
| Ustawienia | kogo nie liczyć, jak długo trzymać, ile to zajmuje                                             |

Jak czytać liczby:

- **Odwiedzający** to przeglądarka z adresem IP. Telefon, który dostał od sieci nowy adres, liczy się drugi raz, chyba że ktoś zgodził się na statystyki.
- **Niepewni** wyglądają jak ludzie, ale nie odezwał się u nich ani skrypt strony, ani gra. To zwykle roboty, które się nie przedstawiają.
- Procent pojawia się od 20 osób. Przy mniejszych liczbach stoi „1 z 2”.
- „Grało” i „Zapłaciło” w Źródłach należą do wizyty, w której to się stało. Całą drogę nowych graczy pokazuje ostatnia tabela tamtej zakładki.
- Przychód to `zakup`, a zwroty stoją obok osobno. Każda waluta ma własną sumę.

## Jak długo i ile miejsca

| Co                                                | Ile leży  |
| ------------------------------------------------- | --------- |
| wizyty, adresy IP, sesje, zdarzenia, błędy        | 365 dni   |
| to, co zebrała zgoda                              | 395 dni   |
| dziennik zgód, bez adresów IP                     | 3 lata    |
| sumy każdego dnia                                 | na zawsze |
| odłożony uszkodzony plik `analityka.db.zepsuta-…` | 30 dni    |

Porządki robią się co godzinę. Plik ma limit 500 MB (Ustawienia): gdy go przekroczy, znikają najstarsze szczegóły, a sumy dni zostają.

Tysiąc wizyt zajmuje około 3,5 MB, z czego większość to długie sesje gry i próbki od osób, które się zgodziły. Przy tysiącu wizyt dziennie plik dobija do limitu po pięciu miesiącach. `deploy/deploy.mjs` pakuje cały folder `dane` do każdej z siedmiu kopii, a statystyki ściskają się niecałe trzy razy, więc jedna kopia rośnie wtedy najwyżej o jakieś 180 MB. Za dużo? Zmniejsz limit w Ustawieniach.

## Kraje

Bez niczego kraj zgaduje się z języka przeglądarki i ma przy sobie znak zapytania. Dokładny bierze się z pliku `dane/kraje.csv`, jeśli tam leży. Wczytuje się przy starcie serwera.

Format to trzy pola w wierszu, bez nagłówka, IPv4 i IPv6 razem:

```
5.172.224.0,5.172.255.255,PL
2a00:f40::,2a00:f47:ffff:ffff:ffff:ffff:ffff:ffff,PL
```

Taki plik daje za darmo [DB-IP Lite](https://db-ip.com/db/download/ip-to-country-lite) (wersja CSV, nowa co miesiąc). Licencja CC BY 4.0 wymaga podpisu z odnośnikiem do db-ip.com, więc przed użyciem dopisz go do polityki prywatności.

## Jak to działa

- `src/server/analityka.ts` zbiera wpisy w pamięci i raz na sekundę oddaje paczkę wątkowi. Kolejka ma 5000 miejsc; co się nie zmieści, przepada, a Technika to pokazuje. Zgody i usuwanie danych nie przepadają.
- `src/server/analityka-watek.ts` działa w dwóch rolach. Jeden wątek pisze. Drugi liczy raporty i wstaje dopiero, gdy ktoś otworzy panel.
- Pamięć jest wspólna z grą, a serwer ma na wszystko 900 MB. Wątek, który pisze, bierze 20–35 MB, a raporty drugie tyle przez dwie minuty od ostatniego zajrzenia do panelu. Sterty obu wątków mają limit (`STERTA`).
- Gra nigdy nie czeka na tę bazę. Zajęty, uszkodzony albo niedostępny plik to wiersz `[statystyki]` w dzienniku.
- W `src/server/analityka/` leży reszta: `czysto.ts` wycina tajemnice, `gosc.ts` rozpoznaje przeglądarki, roboty i kanały, `zapis.ts` pisze, `raporty.ts` liczy, `baza.ts` ma spis tabel.
- Liczba z JS wchodzi do `node:sqlite` jako ułamkowa. Dzielenie całkowite z `?` potrzebuje więc `CAST(… AS INTEGER)`.

Nowa zakładka to plik w `src/server/api/admin/` zbudowany z `pulpit({…})` i wiersz w `ZAKLADKI`. Raport dopisuje się do `RAPORTY` w `raporty.ts`. Wszystko, co trafia do `html`…``, jest zwykłym tekstem, dopóki samo nie jest z `html`.

Tabele: `goscie` (przeglądarka z adresem), `wizyty`, `zadania` (otwarte adresy), `sesje`, `zdarzenia`, `gracze` (pierwsze źródło), `obecnosc` (kto grał którego dnia), `osoby` i `zachowania` (po zgodzie), `zgody`, `bledy`, `zdrowie`, `dni` (sumy), `wykluczenia`, `ustawienia`. `sciezki` i `naglowki` trzymają każdy napis raz.

## Prawa graczy

- Usunięta postać zabiera swoje wizyty, sesje i zdarzenia. Wpłaty zostają bez śladu do osoby, a połączone postacie mają wspólną historię.
- Sprzeciw: ktoś otwiera `/sprzeciw-słowo` i podaje to słowo w zgłoszeniu. Wpisz `/sprzeciw-słowo` w szukaniu w Odwiedzinach, otwórz tę przeglądarkę, kliknij „Nie licz”, potem „Usuń”.
- Wyłączonych z liczenia serwer nie zapisuje wcale.

## Próba na zmyślonych danych

```powershell
node scripts/analityka-proba.ts C:/tmp/proba 60 30   # nowy folder, wizyt dziennie, dni
$env:DANE='C:/tmp/proba/swiat.db'; $env:ADMIN_KLUCZ='co najmniej 12 znaków'; node src/server/index.ts
```

Skrypt odmawia pracy w folderze, w którym coś już leży, więc prawdziwych danych nie ruszy.
