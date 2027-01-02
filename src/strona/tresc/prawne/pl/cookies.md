Nasze ciasteczka pamiętają język i twoje decyzje. Statystyki i ciasteczka Google wchodzą dopiero wtedy, gdy im otworzysz.

> - Kilka własnych plików cookie i wpisów w pamięci przeglądarki. Bez twojej zgody żaden z nich cię nie rozpoznaje na stronach.
> - Zgoda na statystyki dokłada jeden losowy numer, a zgoda na reklamy pliki Google. Zmienisz to, kiedy chcesz.
> - Adres IP i odwiedziny zapisuje sam serwer, bez żadnych plików u ciebie. Mówi o tym [polityka prywatności](@prywatnosc#statystyki).
> - Czyszcząc dane strony, tracisz też klucz do postaci. Najpierw skopiuj kod.

## Co zapisujemy {#lista}

| Nazwa                   | Po co                                                                                                                                                                                         | Jak długo                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `jezyk`                 | Plik cookie. Pamięta wybrany język strony i idzie do serwera razem z każdą otwieraną stroną.                                                                                                  | rok od ostatniego wyboru             |
| `zgoda`                 | Plik cookie. Pamięta, czy zgadzasz się na statystyki, żeby nie pytać o to na każdej stronie.                                                                                                  | rok                                  |
| `reklamy`               | Plik cookie. Pamięta, czy zgadzasz się na reklamy Google albo czy ich u ciebie nie ma: na zawsze albo dopóki działa bilet.                                                                    | rok                                  |
| `wykolejka-gosc`        | Wpis w pamięci. Losowy numer tej przeglądarki, po którym poznajemy kolejne wizyty. Powstaje tylko po zgodzie na statystyki.                                                                   | do wycofania zgody, najdłużej rok    |
| `wykolejka-grane`       | Wpis w pamięci. Ile minut już grasz, żeby nowym osobom nie przerywać reklamą.                                                                                                                 | do wyczyszczenia przeglądarki        |
| `wykolejka-klucz`       | Wpis w pamięci. Losowy klucz do twojej postaci; gra wysyła go przy wejściu.                                                                                                                   | do wyczyszczenia przeglądarki        |
| `wykolejka-konto`       | Wpis w pamięci. Pamięta, że ta przeglądarka jest zalogowana na konto.                                                                                                                         | do wylogowania                       |
| `wykolejka-list`        | Wpis w pamięci. Losowy numer prośby o kod, żeby odnośnik z listu trafił do właściwej przeglądarki.                                                                                            | do zalogowania                       |
| `wykolejka-zacheta`     | Wpis w pamięci. Kiedy ostatnio proponowaliśmy ci konto, żeby nie robić tego za często.                                                                                                        | do wyczyszczenia przeglądarki        |
| `wykolejka-profil`      | Wpis w pamięci. Imię, wygląd i kraj postaci (oraz znak, do której należą), głośność, jakość obrazu, czy ma lecieć krew, czy auto pomaga skręcać, czy znajomi widzą twój znacznik, jak szybko przesuwa się widok przy brzegu ekranu i które objaśnienia już się pokazały. | do wyczyszczenia przeglądarki        |
| `wykolejka-stroje`      | Wpis w pamięci. Stroje, które odkładasz w szafie jako gotowe zestawy.                                                                                                                         | do wyczyszczenia przeglądarki        |
| `wykolejka-album`       | Wpis w pamięci. Zdjęcia zrobione w grze. Nie opuszczają przeglądarki.                                                                                                                         | do wyczyszczenia przeglądarki        |
| `wykolejka-waluta`      | Wpis w pamięci. W jakiej walucie pokazać ceny w kasie.                                                                                                                                        | do wyczyszczenia przeglądarki        |
| `wykolejka-pad`         | Wpis w pamięci. Czy pad ma wibrować.                                                                                                                                                          | do wyczyszczenia przeglądarki        |
| `wykolejka-ozdoby`      | Wpis w pamięci. Ulubione i ostatnio stawiane drobiazgi oraz kolory, które im wybierasz.                                                                                                       | do wyczyszczenia przeglądarki        |
| `wykolejka-pojazdy`     | Wpis w pamięci. Wybrana kolejność na liście „Moje pojazdy”.                                                                                                                                   | do wyczyszczenia przeglądarki        |
| `wykolejka-wiki`        | Wpis w pamięci. Ostatnia strona wiki otwarta w grze, żeby po odświeżeniu otworzyła się ta sama.                                                                                               | do wyczyszczenia przeglądarki        |
| `wykolejka-krainy-…`    | Wpis w pamięci. Krainy i cuda natury, które już znasz, żeby gra nie witała cię w nich drugi raz.                                                                                              | do wyczyszczenia przeglądarki        |
| `wykolejka-stacje-…`    | Wpis w pamięci. Stacje, obok których już przechodziła twoja postać.                                                                                                                           | do wyczyszczenia przeglądarki        |
| `wykolejka-trop-…`      | Wpis w pamięci. Twój znacznik na mapie i to, dokąd albo do kogo prowadzi nawigacja i kompas.                                                                                                                           | do wyczyszczenia przeglądarki        |
| `wykolejka-nowa-wersja` | Wpis w pamięci. Kiedy i z jakiej wersji odświeżasz grę, żeby wrócić prosto do świata.                                                                                                         | do zamknięcia karty                  |
| `wykolejka-po-konto`    | Wpis w pamięci. Który bilet chcesz kupić, żeby po założeniu konta wrócić prosto do kasy.                                                                                                      | pół godziny albo do zamknięcia karty |
| `wykolejka_pomin`       | Plik cookie. Ma go tylko osoba, która prowadzi grę: dzięki niemu jej wizyty nie psują statystyk.                                                                                              | rok                                  |
| `wykolejka-dawna`       | Wpis w pamięci. Klucz do postaci ze starego adresu, gdy tutaj grasz już inną. Czeka, aż wybierzesz.                                                                                           | do wyboru albo zamknięcia karty      |

Pliki cookie przeglądarka dołącza do każdej prośby o stronę. Wpis w pamięci (`localStorage`) leży na dysku i sam nigdzie nie jedzie. Wyjątek jest jeden: gra zmieniła nazwę i adres, więc kto wejdzie przez stary, tego przeglądarka przenosi te wpisy na nowy. Robi to u siebie, bez wysyłania ich na serwer, a potem kasuje je ze starego.

## Statystyki {#statystyki}

Gdy się zgodzisz, przeglądarka dostaje losowy numer. Dzięki niemu wiemy, że wtorkowa wizyta i sobotnia to ta sama przeglądarka. Razem z numerem wysyła nam:

- kliknięte przyciski i odnośniki, głębokość przewinięcia i czas na stronie,
- to, jak szybko wczytała się strona, rozmiar ekranu i strefę czasową,
- czego szukasz w wiki,
- które panele otwierasz w grze i na jak długo, które objaśnienia pomijasz i jak płynnie chodzi obraz.

Nie ma w tym tego, co wpisujesz gdzie indziej niż w wyszukiwarkę wiki, ani niczego z telefonu i czatu w grze. Numer i to, co pod nim zapisane, widzimy tylko my. Nie trafia do żadnej innej firmy.

Po zmianie zdania numer znika z przeglądarki od razu, a z serwera wszystko, co było pod nim zapisane. Jeśli nic nie zmienisz, te zapisy znikają po 13 miesiącach.

## Reklamy Google {#reklamy}

Reklamy płacą za serwer. Pokazuje je Google, ale dopiero wtedy, gdy się zgodzisz. Bez zgody nie wczytuje się żaden skrypt Google, a strony i gra działają tak samo.

Po zgodzie Google może zapisać w twojej przeglądarce między innymi:

| Nazwa                | Po co                                                                                         | Jak długo                                     |
| -------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `__gads`, `__gpi`    | Liczą, ile razy widać daną reklamę, i pilnują, żeby nikt nie klikał na niby.                  | do 13 miesięcy w Europie, do 24 gdzie indziej |
| `FCCDCF`, `FCNEC`    | Pamiętają odpowiedź z okna zgody Google.                                                      | do 13 miesięcy                                |
| `IDE`, `test_cookie` | Pliki z domeny doubleclick.net. Pozwalają dobrać reklamę do ciebie i sprawdzić, czy coś dała. | do 13 miesięcy w Europie, do 24 gdzie indziej |

Google zmienia tę listę bez pytania nas o zdanie. Aktualną prowadzi na stronie [o swoich plikach cookie](https://policies.google.com/technologies/cookies). Co robi z danymi, mówi nasza [polityka prywatności](@prywatnosc#reklamy).

## Kiedy pytamy o zgodę {#zgoda}

Zgody wymaga wszystko, co zapisujemy lub czytamy u ciebie dla siebie albo dla kogoś innego: statystyki i reklamy. Dlatego o jedno i drugie pytamy, a dopóki nie odpowiesz, oba są wyłączone. Pozostałe pliki są potrzebne do tego, o co prosisz: strony w twoim języku i gry, która poznaje twoją postać i szanuje twoje „nie”. Te prawo pozwala zapisać od razu.

Odpowiedź pamiętamy przez rok. Zapytamy wcześniej, jeśli zmieni się to, o co pytamy, albo znikną dane z przeglądarki. Jeśli twoja przeglądarka wysyła sygnał Global Privacy Control, traktujemy go jak „nie” i w ogóle nie pytamy.

**Zmiana zdania:** odnośnik „Zmień zgody” jest w stopce każdej strony, a w grze w ustawieniach, pod „Prywatność”.

## Jak się ich pozbyć {#usun}

W ustawieniach przeglądarki znajdź dane witryn, a tam {strona}, i usuń wszystko. Możesz też w ogóle zabronić stronie zapisywania. Gra ruszy, ale będzie pamiętać postać tylko do zamknięcia karty.

**Uwaga:** razem z resztą znika klucz do postaci. Jeśli ma do ciebie wrócić, najpierw załóż konto albo skopiuj kod w ustawieniach gry. Co wtedy zostaje na serwerze, mówi [polityka prywatności](@prywatnosc#usun).

## Cudze pliki {#cudze}

Poza Google, i to tylko po zgodzie na reklamy, nikt inny niczego tu nie zapisuje. Odnośnik do GitHuba prowadzi na zewnątrz i tam obowiązują zasady GitHuba.
