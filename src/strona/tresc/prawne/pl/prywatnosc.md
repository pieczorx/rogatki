Konduktor sprawdza bilet, a my liczymy pasażerów. Poniżej cała lista tego, co zapisujemy, bez gwiazdek.

> - Adres IP, nagłówki przeglądarki i odwiedziny zapisujemy zawsze i u każdego. Statystyki robimy sami, na własnym serwerze.
> - Kliknięcia i rozpoznawanie przeglądarki dochodzą dopiero po twojej zgodzie.
> - Reklamy Google tylko po twojej zgodzie. Bez niej i bez logowania przez Google ta firma nie dowie się, że tu jesteś.
> - Konto jest dla chętnych. Adres e-mail zna tylko serwer, hasła nie zna nikt oprócz ciebie, a o nazwisko i telefon nie pytamy.
> - Serwer pamięta postać: jak się nazywa, jak wygląda i co ma.
> - Danych nie sprzedajemy ani nie wymieniamy na nic, nawet na węgiel.

## Kto odpowiada za dane {#kto}

Administrator danych: {kto}. Piszesz do nas przez [zgłoszenia na GitHubie]({zgloszenia}). Są publiczne, więc bez prywatnych szczegółów. Jak to zrobić po cichu, mówi strona [Kontakt](@kontakt).

## Co wiemy i po co {#co}

| Co                               | Po co                                                                                                                                                                                                                                                    | Jak długo                                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Klucz postaci**                | Losowy ciąg znaków w twojej przeglądarce. Po nim gra poznaje, że to ty. Serwer trzyma tylko jego skrót SHA-256, a ze skrótu klucza nie da się odtworzyć.                                                                                                 | dopóki jest postać                                                                                              |
| **Konto**, jeśli je założysz     | Adres e-mail albo numer, pod którym zna cię Google lub Facebook: po nim poznajemy cię na innym urządzeniu. Jeśli masz hasło, także jego skrót, ale nigdy samo hasło. Do tego lista zalogowanych urządzeń: przeglądarka, system i dzień ostatniej wizyty. | dopóki jest konto                                                                                               |
| **Kopia przy łączeniu postaci**  | Gdy łączysz dwie postacie w jedną, odkładamy obie sprzed połączenia, żeby dało się naprawić pomyłkę.                                                                                                                                                     | 30 dni                                                                                                          |
| **Imię, wygląd i kraj postaci**  | Żeby inni widzieli, kto im zajął tor. Kraj zgadujemy z języka przeglądarki, nie z adresu IP. Zmienisz go na liście albo wcale nie podasz.                                                                                                                | dopóki jest postać                                                                                              |
| **Postępy**                      | Miejsce, pieniądze, poziom, ziemia, budynki, pojazdy, stemple w albumie, cele, twój wkład w cel tygodnia, odkryte sekrety, skąd są punkty, komu i od kogo poszły opłaty za tory i bramki, na jakie ceny bramek była zgoda, znajomi, zablokowani i data ostatniej wizyty. To po prostu zapis gry.                                         | dopóki jest postać                                                                                              |
| **Wiadomości z telefonu w grze** | Żeby dotarły także do kogoś, kogo akurat nie ma.                                                                                                                                                                                                         | ostatnie {sms-rozmowa} w rozmowie i {sms-razem} w telefonie; usunięcie znajomego kasuje rozmowę po obu stronach |
| **Czat ogólny**                  | Serwer podaje zdanie wszystkim, którzy właśnie grają.                                                                                                                                                                                                    | serwer go nie zapisuje; u innych znika najpóźniej z zamknięciem gry                                             |
| **Zdjęcia z albumu**             | Leżą tylko w twojej przeglądarce. Serwer wie, że masz stempel, ale zdjęcia nie widzi, dopóki go komuś nie wyślesz.                                                                                                                                       | do wyczyszczenia przeglądarki                                                                                   |
| **Zdjęcia wysłane znajomym**     | Mała kopia czeka na serwerze, żeby znajomy zobaczył ją w telefonie w grze. Widzicie ją tylko wy dwoje, a dopiski aparatu, na przykład miejsce i data, są wycięte.                                                                                        | najwyżej 60 dni; usunięcie postaci kasuje je od razu                                                            |
| **Adres IP i dziennik serwera**  | Bez adresu IP nie ma połączenia. Dziennik zapisuje adres IP, czas, otwartą stronę, stronę, z której przychodzisz, i nazwę przeglądarki. Przydaje się przy awariach i atakach.                                                                            | {logi}                                                                                                          |
| **Odwiedziny**                   | Przy każdym otwarciu strony i każdym pytaniu do serwera: czas, otwarty adres, twój pełny adres IP, stronę, z której przychodzisz, i [nagłówki przeglądarki](#statystyki). Wiemy dzięki temu, ilu ludzi tu trafia, skąd i co się psuje.                   | 12 miesięcy                                                                                                     |
| **Sesje i zdarzenia w grze**     | Kiedy i z jakiego adresu IP wchodzisz i wychodzisz, cele, poziomy, co budujesz i kupujesz, czego gra ci odmawia i ile wysyłasz wiadomości, ale nigdy ich treść. Widać, gdzie gra ludzi gubi.                                                             | 12 miesięcy; usunięcie postaci kasuje je od razu                                                                |
| **Statystyki po zgodzie**        | Losowy numer przeglądarki, kliknięcia, przewijanie, czas na stronie, otwierane panele i płynność obrazu. Całą listę ma strona [Pliki cookie](@cookies#statystyki).                                                                                       | do wycofania zgody, najdłużej 13 miesięcy                                                                       |
| **Decyzje o zgodach**            | Kiedy i na co była zgoda albo odmowa, kraj i nazwa przeglądarki, bez adresu IP. Musimy umieć pokazać, że ktoś naprawdę się zgodził.                                                                                                                      | 3 lata                                                                                                          |
| **Błędy skryptów**               | Treść błędu, strona i nazwa przeglądarki. Bez adresu IP i bez postaci.                                                                                                                                                                                   | 12 miesięcy                                                                                                     |

Co gra zapisuje w samej przeglądarce, mówi strona [Pliki cookie](@cookies). Gdy podłączysz pada, przeglądarka może zapytać o zgodę. To, co naciskasz na padzie, zostaje w przeglądarce.

## Statystyki {#statystyki}

Liczymy sami, własnym programem, na tym samym serwerze co gra. Żadna firma od statystyk nic od nas nie dostaje.

**Zawsze i bez pytania** zapisujemy to, co przeglądarka i tak wysyła przy każdym otwarciu strony. Niczego przy tym nie zostawiamy ani nie czytamy na twoim urządzeniu. Są to: adres IP, nazwa i wersja przeglądarki, system, rodzaj urządzenia, języki, strona, z której przychodzisz, znaczniki kampanii i kliknięć w reklamę z adresu, sygnał „nie śledź mnie” i parę technicznych nagłówków. Po adresie IP razem z nazwą przeglądarki składamy pojedyncze otwarcia w wizyty i łączymy je z postacią, którą ktoś potem gra. Kraj zgadujemy z języka, a jeśli mamy spis adresów, to z adresu IP.

**Dopiero po twojej zgodzie** dochodzi losowy numer przeglądarki i to, co robisz na stronie. Numer wiąże wizyty z różnych dni i adresów IP.

**Nigdy** nie zapisujemy w statystykach treści wiadomości i czatu, adresów e-mail, haseł, kluczy, kodów ani zawartości ciasteczek. Wycina je program, zanim cokolwiek trafi do bazy.

Po czasie z tabeli zostają same sumy, na przykład ile osób weszło danego dnia. Nikogo konkretnego już w nich nie ma.

### Jak się sprzeciwić {#sprzeciw}

Możesz się nie zgodzić także na to, co zapisujemy zawsze. Skasujemy wtedy, co już mamy, i przestaniemy zapisywać dalej. Zgłoszenia są publiczne, więc nie wpisuj w nich adresu IP. Zrób tak:

1. Wymyśl dowolne słowo i otwórz stronę `{strona}/sprzeciw-twoje-slowo`. Pokaże się „nie ma takiej strony” i tak ma być.
2. [Napisz zgłoszenie]({zgloszenia}) z tym słowem. Po nim znajdziemy twoje wizyty. Jeśli grasz, dopisz imię postaci.

## Konto i logowanie {#konto}

Do gry konto nie jest potrzebne. Przydaje się, gdy postać ma przeżyć czyszczenie przeglądarki albo zagrać z tobą na innym urządzeniu. Są cztery sposoby i z każdego bierzemy tylko tyle, ile trzeba:

- **E-mail i hasło.** Hasła nie zapisujemy nigdzie. Zostaje po nim skrót policzony z losowym dodatkiem (scrypt) i tylko z nim porównujemy to, co wpisujesz. Skrótu nie da się zamienić z powrotem na hasło, ale krótkie i popularne da się zgadnąć, więc wymyśl długie. Adres i nowe hasło potwierdzasz kodem z listu.
- **Kod na e-mail.** List z kodem roznosi w naszym imieniu firma Resend (Plus Five Five, Inc. ze Stanów Zjednoczonych). Widzi adres i treść listu i trzyma je 30 dni.
- **Google.** Dostajemy numer twojego konta, adres e-mail i wiadomość, czy jest potwierdzony. Imienia, zdjęcia ani kontaktów nie dostajemy.
- **Facebook.** Bierzemy tylko numer, pod którym Facebook zna cię w tej grze. Okno Facebooka wspomni o imieniu i zdjęciu, bo zawsze tak robi, ale my ich nie pobieramy.

Przycisk przenosi cię na stronę Google albo Facebooka i z powrotem. Dopóki go nie wciśniesz, z logowania nic do nich nie trafia. Potem wiedzą, że logujesz się do Wykolejki, i stosują własne zasady: [Google](https://policies.google.com/privacy), [Facebook](https://www.facebook.com/privacy/policy/).

Adresu e-mail nie zobaczy nikt inny, a nawet tobie pokazujemy go zasłoniętego. Piszemy tylko z kodem i tylko wtedy, gdy ktoś o niego poprosi. Kod pamiętamy przez 10 minut, a razem z nim skrót hasła, które ma ustawić.

Żeby nikt nie zgadywał cudzych haseł, serwer liczy pomyłki przy danym adresie e-mail i adresie IP i zapomina je dobę po ostatniej. Pamięta też do 30 dni, z jakich adresów IP udało się wejść na konto, bo wtedy cudze pomyłki cię nie zatrzymają. Trzyma to tylko w pamięci i zapomina przy każdym restarcie.

## Na jakiej podstawie {#podstawa}

- **Postać, konto, wiadomości i czat:** bez nich nie ma gry, o którą prosisz, wciskając „Graj”. To wykonanie umowy, czyli [regulaminu](@regulamin) (art. 6 ust. 1 lit. b RODO).
- **Adres IP, dzienniki, kopie zapasowe i zgłoszenia:** zależy nam, żeby serwer działał i żeby nikt go nie psuł. To prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO).
- **Odwiedziny, sesje i zdarzenia w grze:** chcemy wiedzieć, ilu ludzi tu zagląda, skąd się o nas dowiadują i w którym miejscu gra ich gubi, a także odróżnić ludzi od robotów. To też prawnie uzasadniony interes (lit. f) i możesz się [sprzeciwić](#sprzeciw).
- **Statystyki z numerem przeglądarki i reklamy Google:** twoja zgoda (art. 6 ust. 1 lit. a RODO). Możesz ją wycofać w każdej chwili, a to, co było wcześniej, pozostaje zgodne z prawem.
- **Decyzje o zgodach:** prawo każe umieć je pokazać (art. 6 ust. 1 lit. c RODO w związku z art. 7 ust. 1).

Danych nie musisz podawać, ale bez klucza i imienia gra nie wie, kogo wpuścić. Statystyki służą do poprawiania gry, a nie do oceniania ludzi, i nie podejmujemy o nikim zautomatyzowanych decyzji. Mandaty w grze wystawia automat, ale płaci się je walutą, której nie ma.

## Reklamy Google {#reklamy}

Serwer opłacają między innymi reklamy z Google AdSense. Pytamy o nie wprost. Dopóki nie ma zgody, na stronach i w grze nie działa żaden skrypt Google.

Po zgodzie Google i firmy, z którymi współpracuje, używają plików cookie i podobnych identyfikatorów. Dostają twój adres IP, dane o przeglądarce i urządzeniu oraz to, jaką stronę oglądasz. Dzięki plikom cookie mogą dobierać reklamy na podstawie twoich wizyt tutaj i na innych stronach, liczyć wyświetlenia i łapać oszustów. O szczegóły i listę firm pyta osobne okno Google.

**Google nie dostaje od nas niczego z gry:** ani imienia postaci, ani wiadomości, ani klucza.

Google Ireland Limited samo decyduje, co robi z tymi danymi, więc jest osobnym administratorem. Dane mogą trafić także do Google w Stanach Zjednoczonych, które przystąpiło do umowy Data Privacy Framework między Unią a USA. Więcej mówią strony Google: [jak używamy danych ze stron partnerów](https://policies.google.com/technologies/partner-sites) i [polityka prywatności](https://policies.google.com/privacy).

Zdanie zmienisz odnośnikiem „Zmień zgody” w stopce albo w ustawieniach gry, pod „Prywatność”. Reklamy dobierane do ciebie wyłączysz też na całym koncie Google w [Moim centrum reklam](https://myadcenter.google.com). Możesz również wyłączyć reklamy na zawsze za jedną opłatą w grze. Zapisujemy wtedy przy postaci, że ich nie ma.

## Co widzą inni {#inni}

- **Wszyscy w grze:** imię, wygląd, kraj, poziom i tytuł postaci, a gdy są blisko, także miejsce, w którym stoi. Na ziemi, budynkach i pojazdach widać imię postaci, do której należą.
- **Właściciel torów albo bramek, po których jeździsz:** imię twojej postaci i ile mu w grze zapłaciła.
- **Znajomi z telefonu:** czy właśnie grasz, gdzie jesteś, gdzie stoi twój znacznik (da się to wyłączyć na mapie) i co stoi u ciebie na półce.
- **Cały internet:** ranking najlepszych na tej stronie. Jest w nim imię postaci, kraj i wyniki.

Dlatego nie wpisuj jako imienia postaci swojego prawdziwego imienia i nazwiska. „Pan z Kanapką” wystarczy.

Wiadomości z telefonu w grze **nie są szyfrowane od końca do końca**. Leżą w pliku świata na serwerze i technicznie da się je tam odczytać. Zaglądamy do nich tylko przy zgłoszonym nadużyciu, awarii albo wtedy, gdy każe prawo. Nie pisz w nich haseł ani niczego, czego nie da się powiedzieć głośno na peronie.

## Gdzie leżą dane {#gdzie}

Serwer stoi we Francji, w firmie OVHcloud, czyli w Unii Europejskiej. OVHcloud daje nam maszynę i przetwarza dane na niej w naszym imieniu. Połączenie jest szyfrowane. Bez zgody na [reklamy Google](#reklamy) na stronach i w grze nie ma skryptów, czcionek ani wtyczek innych firm.

Danych z gry nie wysyłamy poza Europejski Obszar Gospodarczy. Wyjątkiem jest [logowanie](#konto): Resend, Google i Facebook działają także w Stanach Zjednoczonych. Resend przystąpił do umowy Data Privacy Framework między Unią a USA i stosuje standardowe klauzule umowne. Kto pisze do nas przez GitHuba, korzysta z usług amerykańskiej firmy, która ma własną politykę prywatności. Poza tym dane wydamy tylko temu, komu każe je wydać prawo.

## Zakupy i banery {#zakupy}

- **Płatność.** Obsługuje ją Stripe, osobny administrator danych. Od nas dostaje numer zakupu i postaci, nazwę rzeczy i cenę, a od ciebie dane karty lub konta i e-mail. Może je przetwarzać także w Stanach Zjednoczonych; szczegóły ma [polityka prywatności Stripe](https://stripe.com/privacy).
- **Zakup.** Zapisujemy, która postać co kupiła, za ile, kiedy i pod jakim numerem płatności. Numeru karty nie dostajemy, a e-mail i nazwisko widzimy tylko w panelu Stripe. Trzymamy to dopóki jest postać, a do rozliczeń tak długo, jak każe prawo podatkowe, zwykle 5 lat. Przy banerze pamiętamy też skrót miejsca, z którego przyszło zamówienie, żeby z jednego domu nie przyszło ich sto naraz. Kasujemy go po zatwierdzeniu banera albo dobę po odrzuceniu lub usunięciu konta. Jeśli po usuniętym koncie oddajemy pieniądze za baner albo bilet, przez 30 dni zostaje jeszcze skrót miejsca i sposobu logowania. Adresu nie da się z niego odczytać, a pilnuje, żeby usunięcie konta nie zerowało limitu odstąpień.
- **Bilet miesięczny.** Przy abonamencie pamiętamy numer umowy w Stripe, cenę, datę następnej opłaty i to, czy ostatnia się udała. Dane karty trzyma tylko Stripe. Zapisujemy też, która postać i kiedy użyła kodu na bilet. Po usunięciu konta z abonamentu i kodów znika numer postaci. Mały znak biletu przy twoim imieniu widzą wszyscy.
- **Grafika na baner.** Przeglądarka rysuje ją od nowa, zanim cokolwiek wyśle, więc miejsce i czas zrobienia zdjęcia nie trafiają na serwer. Po zatwierdzeniu widzą ją wszyscy. Gdy skończy się opłacony czas, czeka jeszcze 60 dni na przedłużenie i też znika. Odrzucona znika z serwera w parę godzin, a z kopii zapasowych, gdy wyprą je nowsze.
- **Zgłoszenia i decyzje.** Do czasu decyzji pamiętamy, kto zgłosił baner, dlaczego i skrót miejsca, z którego przyszło zgłoszenie. Dzięki temu jedna osoba nie udaje trzech. Autor banera nie widzi, kto go zgłosił. Dziennik decyzji z numerem postaci i powodem zostaje, żeby dało się rozpatrzyć odwołanie.

Zakup to wykonanie umowy (art. 6 ust. 1 lit. b RODO), a rozliczenia to obowiązek z ustawy (lit. c). Sprawdzanie banerów i zgłoszeń to nasz uzasadniony interes: na wspólnej drodze nie może wisieć byle co (lit. f).

## Jak długo {#dlugo}

Postać i konto czekają tak długo, jak działa gra, albo do chwili, gdy je usuniesz. Nikt nie lubi wracać do pustej działki.

Statystyki mają własne terminy, podane [w tabeli](#co). Codziennie znika z nich to, co za stare.

Przed każdą nową wersją powstaje kopia zapasowa świata i statystyk i zostaje siedem ostatnich. Gdy mapa zmienia się tak bardzo, że świat zaczyna się od nowa, stary trafia do archiwum.

## Jak usunąć postać i konto {#usun}

**W grze, od ręki.** Otwórz ustawienia, potem „Konto” i na dole wciśnij „Usuń konto i postać”. Co dokładnie znika, a co zostaje, mówi strona [Jak usunąć konto i dane](@usuwanie).

**Tylko z przeglądarki.** Wyczyść dane tej strony w ustawieniach przeglądarki. Klucz znika, a sama postać zostaje w świecie. Wrócisz do niej tylko przez konto albo ze skopiowanym kodem postaci.

**Gdy nie możesz już wejść do gry.**

1. [Napisz zgłoszenie]({zgloszenia}) z imieniem postaci i dowolnym wymyślonym słowem.
2. W grze zmień imię postaci na to słowo. Po tym poznamy, że to twoja postać, a nie sąsiada, którego nie lubisz.
3. Usuniemy postać, jej wiadomości i znajomości najpóźniej w miesiąc, także z archiwum starego świata. Budynki i tory mogą zostać, ale już bez podpisu. Z kopii zapasowych postać zniknie, gdy wyprą je nowsze.

**Nigdy nie wklejaj w zgłoszeniu kodu postaci.** Kto go ma, ten ma postać.

## Twoje prawa {#prawa}

Możesz poprosić o wgląd w swoje dane i ich kopię, poprawienie, usunięcie, ograniczenie przetwarzania albo przeniesienie. Możesz też sprzeciwić się temu, co robimy na podstawie uzasadnionego interesu; przy statystykach robi się to [tak](#sprzeciw). Imię, wygląd i kraj zmienisz od ręki w grze.

Wystarczy [zgłoszenie]({zgloszenia}). Odpowiemy najpóźniej w miesiąc i możemy poprosić o dowód, że postać jest twoja, na przykład taki jak przy usuwaniu.

Jeśli robimy coś źle, możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych ([uodo.gov.pl](https://uodo.gov.pl)) albo do urzędu w swoim kraju Unii.

## Dzieci {#dzieci}

Gra nie jest przeznaczona dla osób poniżej 13 lat. Kto nie ma 16 lat, niech najpierw pokaże tę stronę rodzicowi albo opiekunowi. O wiek nie pytamy i nigdzie go nie zapisujemy, dlatego osoby poniżej 16 lat prosimy, żeby odmówiły statystyk i reklam Google. Jeśli dziecko napisało w grze coś prywatnego, daj znać, a to usuniemy.

## Zmiany {#zmiany}

Gdy zmieni się gra, zmieni się też ten tekst. Data u góry mówi kiedy, a [historia w repozytorium]({repo}/commits/main/src/strona/tresc/prawne) co dokładnie.
