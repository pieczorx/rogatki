Nasze ciasteczka pamiętają język i twoją decyzję o reklamach. Ciasteczka Google wchodzą dopiero wtedy, gdy im otworzysz.

> - Dwa własne pliki cookie i kilka wpisów w pamięci przeglądarki. Żaden nie śledzi i nie liczy wizyt.
> - Pliki Google pojawiają się tylko po twojej zgodzie na reklamy. Zmienisz ją, kiedy chcesz.
> - Czyszcząc dane strony, tracisz też klucz do postaci. Najpierw skopiuj kod.

## Co zapisujemy {#lista}

| Nazwa                   | Po co                                                                                              | Jak długo                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `jezyk`                 | Plik cookie. Pamięta wybrany język strony i idzie do serwera razem z każdą otwieraną stroną.       | rok od ostatniego wyboru                   |
| `reklamy`               | Plik cookie. Pamięta, czy zgadzasz się na reklamy Google albo czy są u ciebie wyłączone na zawsze. | pół roku, a przy wyłączonych reklamach rok |
| `wykolejka-grane`       | Wpis w pamięci. Ile minut już grasz, żeby nowym osobom nie przerywać reklamą.                      | do wyczyszczenia przeglądarki              |
| `wykolejka-ciastka`     | Wpis w pamięci. Pamięta, że pasek o ciasteczkach został zamknięty.                                 | do wyczyszczenia przeglądarki              |
| `wykolejka-klucz`       | Wpis w pamięci. Losowy klucz do twojej postaci; gra wysyła go przy wejściu.                        | do wyczyszczenia przeglądarki              |
| `wykolejka-konto`       | Wpis w pamięci. Pamięta, że ta przeglądarka jest zalogowana na konto.                              | do wylogowania                             |
| `wykolejka-list`        | Wpis w pamięci. Losowy numer prośby o kod, żeby odnośnik z listu trafił do właściwej przeglądarki. | do zalogowania                             |
| `wykolejka-zacheta`     | Wpis w pamięci. Kiedy ostatnio proponowaliśmy ci konto, żeby nie robić tego za często.             | do wyczyszczenia przeglądarki              |
| `wykolejka-profil`      | Wpis w pamięci. Imię, wygląd i kraj postaci (oraz znak, do której należą), głośność, jakość obrazu, czy ma lecieć krew, czy znajomi widzą twój znacznik i które objaśnienia już się pokazały. | do wyczyszczenia przeglądarki              |
| `wykolejka-stroje`      | Wpis w pamięci. Stroje, które odkładasz w szafie jako gotowe zestawy.                              | do wyczyszczenia przeglądarki              |
| `wykolejka-album`       | Wpis w pamięci. Zdjęcia zrobione w grze. Nie opuszczają przeglądarki.                              | do wyczyszczenia przeglądarki              |
| `wykolejka-waluta`      | Wpis w pamięci. W jakiej walucie pokazać ceny w kasie.                                             | do wyczyszczenia przeglądarki              |
| `wykolejka-pad`         | Wpis w pamięci. Czy pad ma wibrować.                                                               | do wyczyszczenia przeglądarki              |
| `wykolejka-ozdoby`      | Wpis w pamięci. Ulubione i ostatnio stawiane drobiazgi oraz kolory, które im wybierasz.            | do wyczyszczenia przeglądarki              |
| `wykolejka-pojazdy`     | Wpis w pamięci. Wybrana kolejność na liście „Moje pojazdy”.                                        | do wyczyszczenia przeglądarki              |
| `wykolejka-wiki`        | Wpis w pamięci. Ostatnia strona wiki otwarta w grze, żeby po odświeżeniu otworzyła się ta sama.    | do wyczyszczenia przeglądarki              |
| `wykolejka-krainy-…`    | Wpis w pamięci. Krainy i cuda natury, które już znasz, żeby gra nie witała cię w nich drugi raz.   | do wyczyszczenia przeglądarki              |
| `wykolejka-stacje-…`    | Wpis w pamięci. Stacje, obok których już przechodziła twoja postać.                                | do wyczyszczenia przeglądarki              |
| `wykolejka-trop-…`      | Wpis w pamięci. Twój znacznik na mapie i to, dokąd prowadzi kompas.                                | do wyczyszczenia przeglądarki              |
| `wykolejka-nowa-wersja` | Wpis w pamięci. Kiedy gra sama się odświeżyła po zmianie wersji, żeby nie robiła tego w kółko.     | do zamknięcia karty                        |
| `wykolejka-dawna`       | Wpis w pamięci. Klucz do postaci ze starego adresu, gdy tutaj grasz już inną. Czeka, aż wybierzesz. | do wyboru albo zamknięcia karty            |

Pliki cookie przeglądarka dołącza do każdej prośby o stronę. Wpis w pamięci (`localStorage`) leży na dysku i sam nigdzie nie jedzie. Wyjątek jest jeden: gra zmieniła nazwę i adres, więc kto wejdzie przez stary, tego przeglądarka przenosi te wpisy na nowy. Robi to u siebie, bez wysyłania ich na serwer, a potem kasuje je ze starego.

## Reklamy Google {#reklamy}

Reklamy płacą za serwer. Pokazuje je Google, ale dopiero wtedy, gdy się zgodzisz. Bez zgody nie wczytuje się żaden skrypt Google, a strony i gra działają tak samo.

Po zgodzie Google może zapisać w twojej przeglądarce między innymi:

| Nazwa                | Po co                                                                                         | Jak długo                                     |
| -------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `__gads`, `__gpi`    | Liczą, ile razy widać daną reklamę, i pilnują, żeby nikt nie klikał na niby.                  | do 13 miesięcy w Europie, do 24 gdzie indziej |
| `FCCDCF`, `FCNEC`    | Pamiętają odpowiedź z okna zgody Google.                                                      | do 13 miesięcy                                |
| `IDE`, `test_cookie` | Pliki z domeny doubleclick.net. Pozwalają dobrać reklamę do ciebie i sprawdzić, czy coś dała. | do 13 miesięcy w Europie, do 24 gdzie indziej |

Google zmienia tę listę bez pytania nas o zdanie. Aktualną prowadzi na stronie [o swoich plikach cookie](https://policies.google.com/technologies/cookies). Co robi z danymi, mówi nasza [polityka prywatności](@prywatnosc#reklamy).

**Zmiana zdania:** odnośnik „Zmień zgodę na reklamy” jest w stopce, a w grze w ustawieniach. Widać go tam, gdzie reklamy są włączone.

## Kiedy pytamy o zgodę {#zgoda}

Zgody wymagają pliki, które służą komuś innemu niż tobie, na przykład reklamom. Dlatego o reklamy pytamy. Nasze własne pliki są potrzebne do tego, o co prosisz: strony w twoim języku i gry, która poznaje twoją postać i szanuje twoje „nie”. Prawo pozwala zapisać je od razu, dlatego pasek na dole tylko mówi, że są.

## Jak się ich pozbyć {#usun}

W ustawieniach przeglądarki znajdź dane witryn, a tam {strona}, i usuń wszystko. Możesz też w ogóle zabronić stronie zapisywania. Gra ruszy, ale będzie pamiętać postać tylko do zamknięcia karty.

**Uwaga:** razem z resztą znika klucz do postaci. Jeśli ma do ciebie wrócić, najpierw załóż konto albo skopiuj kod w ustawieniach gry. Co wtedy zostaje na serwerze, mówi [polityka prywatności](@prywatnosc#usun).

## Cudze pliki {#cudze}

Poza Google, i to tylko po zgodzie na reklamy, nikt inny niczego tu nie zapisuje. Odnośnik do GitHuba prowadzi na zewnątrz i tam obowiązują zasady GitHuba.
