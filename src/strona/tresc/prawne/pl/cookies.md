Mamy jedno ciasteczko. Pamięta język i nie zna nikogo z branży reklamowej.

> - Jeden plik cookie i kilka wpisów w pamięci przeglądarki.
> - Żaden nie śledzi, nie liczy wizyt i nie służy reklamom.
> - Czyszcząc dane strony, tracisz też klucz do postaci. Najpierw skopiuj kod.

## Co zapisujemy {#lista}

| Nazwa              | Po co                                                                                            | Jak długo                     |
| ------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------- |
| `jezyk`            | Plik cookie. Pamięta wybrany język strony i idzie do serwera razem z każdą otwieraną stroną.     | rok od ostatniego wyboru      |
| `rogatki-ciastka`  | Wpis w pamięci. Pamięta, że pasek o ciasteczkach został zamknięty.                               | do wyczyszczenia przeglądarki |
| `rogatki-klucz`    | Wpis w pamięci. Losowy klucz do twojej postaci; gra wysyła go przy wejściu.                      | do wyczyszczenia przeglądarki |
| `rogatki-konto` | Wpis w pamięci. Pamięta, że ta przeglądarka jest zalogowana na konto. | do wylogowania |
| `rogatki-list` | Wpis w pamięci. Losowy numer ostatniej prośby o kod, żeby odnośnik z listu trafił do właściwej przeglądarki. | do zalogowania |
| `rogatki-zacheta` | Wpis w pamięci. Kiedy ostatnio proponowaliśmy ci konto, żeby nie robić tego za często. | do wyczyszczenia przeglądarki |
| `rogatki-profil`   | Wpis w pamięci. Imię, wygląd i kraj postaci, głośność, jakość obrazu i to, czy ma lecieć krew.   | do wyczyszczenia przeglądarki |
| `rogatki-album`    | Wpis w pamięci. Zdjęcia zrobione w grze. Nie opuszczają przeglądarki.                            | do wyczyszczenia przeglądarki |
| `rogatki-pad`      | Wpis w pamięci. Czy pad ma wibrować.                                                             | do wyczyszczenia przeglądarki |
| `rogatki-krainy-…` | Wpis w pamięci. Krainy i cuda natury, które już znasz, żeby gra nie witała cię w nich drugi raz. | do wyczyszczenia przeglądarki |
| `rogatki-stacje-…` | Wpis w pamięci. Stacje, obok których już przechodziła twoja postać.                              | do wyczyszczenia przeglądarki |

Plik cookie przeglądarka dołącza do każdej prośby o stronę. Wpis w pamięci (`localStorage`) leży na dysku i sam nigdzie nie jedzie.

## Dlaczego nie pytamy o zgodę {#zgoda}

Zgody wymagają pliki, które służą komuś innemu niż tobie, na przykład reklamom. Te tutaj są potrzebne do tego, o co prosisz: strony w twoim języku i gry, która poznaje twoją postać. Prawo pozwala zapisać je od razu, dlatego pasek na dole tylko mówi, że są.

## Jak się ich pozbyć {#usun}

W ustawieniach przeglądarki znajdź dane witryn, a tam {strona}, i usuń wszystko. Możesz też w ogóle zabronić stronie zapisywania. Gra ruszy, ale będzie pamiętać postać tylko do zamknięcia karty.

**Uwaga:** razem z resztą znika klucz do postaci. Jeśli ma do ciebie wrócić, najpierw załóż konto albo skopiuj kod w ustawieniach gry. Co wtedy zostaje na serwerze, mówi [polityka prywatności](@prywatnosc#usun).

## Cudze pliki {#cudze}

Nie ma ich. Na stronach i w grze nie działa nic z innych firm. Odnośnik do GitHuba prowadzi na zewnątrz i tam obowiązują zasady GitHuba.
