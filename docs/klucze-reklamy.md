# Reklamy Google: co kliknąć, żeby zaczęły zarabiać

Kod jest gotowy. Zostaje to, czego nie da się zrobić za ciebie: konto AdSense, zgoda Google i cztery wiersze na serwerze. Bez nich gra działa jak dotąd i nie wczytuje się nic od Google.

**Od razu uczciwie:** Google sprawdza każdą stronę ręcznie albo automatem. Trwa to od kilku dni do kilku tygodni i może skończyć się odmową, na przykład „mało wartościowe treści”. Przerwy na cały ekran w grze to osobny, zamknięty program i tam odmowa albo brak odpowiedzi jest jeszcze bardziej prawdopodobna. Nic wtedy nie psuje się w grze, po prostu nie ma reklam.

| Co | Gdzie | Czego potrzebuje |
|---|---|---|
| Reklama na stronach | poradniki wiki, działy bazy, ranking | zatwierdzone AdSense |
| Pasek obok gry | tylko na szerokim monitorze (od 1500 pikseli), nigdy na świecie gry | zatwierdzone AdSense |
| Przerwy na cały ekran | zamknięty szlaban, jazda jako pasażer, tankowanie, postój, laweta, po wypadku | osobna zgoda na H5 Games Ads |

Na telefonie w samej grze nie ma stałej reklamy. Google radzi trzymać ją co najmniej 150 pikseli od gry, a tam tyle miejsca nie ma. Telefon dostaje przerwy i reklamy na stronach.

## 1. Konto AdSense

1. Wejdź na [adsense.google.com](https://adsense.google.com/start/) i załóż konto. Trzeba mieć 18 lat i podać prawdziwe dane do wypłat.
2. Jako stronę wpisz `rogatki.apkeo.pl`.
3. Znajdź swój **numer wydawcy**: **Konto → Ustawienia → Informacje o koncie**. Wygląda tak: `pub-` i szesnaście cyfr.

## 2. Numer na serwer i potwierdzenie strony

Zaloguj się na serwer przez ssh, otwórz `nano /opt/rogatki/.env` i dopisz wiersz. Przed `pub-` dochodzi `ca-`:

```
ADSENSE_CLIENT=ca-pub-tu szesnaście cyfr
```

Zapisz (Ctrl+O, Enter, Ctrl+X) i uruchom grę z nowymi ustawieniami:

```
cd /opt/rogatki && docker compose up -d
```

Teraz otwórz `https://rogatki.apkeo.pl/ads.txt`. Ma tam być jeden wiersz z twoim numerem. W AdSense, w **Witryny**, wybierz potwierdzenie przez **plik ads.txt**, a nie przez wklejenie kodu, i poproś o sprawdzenie strony. Sam ten wiersz nie pokazuje jeszcze żadnych reklam.

## 3. Pytanie o zgodę

W Unii, Wielkiej Brytanii i Szwajcarii Google wymaga okna zgody z certyfikatem. Ma własne i za darmo:

1. W AdSense otwórz **Prywatność i wiadomości → Przepisy europejskie** i utwórz komunikat dla `rogatki.apkeo.pl`.
2. Wybierz wersję z trzema przyciskami: **Zgadzam się**, **Nie zgadzam się**, **Zarządzaj opcjami**. Bez łatwej odmowy grożą kłopoty z urzędem.
3. Dodaj języki polski i angielski, a jako politykę prywatności `https://rogatki.apkeo.pl/pl/prywatnosc`.
4. Kliknij **Opublikuj**.

Gra pyta najpierw sama i dopiero po „tak” wczytuje Google, które pokazuje swoje okno. Dwa pytania to nie pomyłka: dzięki pierwszemu ktoś, kto odmówi, nie łączy się z Google wcale.

## 4. Jednostki reklamowe

Gdy strona ma już stan **Gotowe**:

1. **Reklamy → Według jednostki reklamowej → Graficzna.** Utwórz dwie, obie o stałym rozmiarze albo elastyczne: `rogatki-gra` i `rogatki-strona`.
2. Z kodu każdej przepisz tylko liczbę z `data-ad-slot`. Samego kodu nigdzie nie wklejaj.
3. Dopisz je na serwerze i uruchom grę jak w punkcie 2:

```
ADSENSE_SLOT_GRA=liczba z rogatki-gra
ADSENSE_SLOT_STRONA=liczba z rogatki-strona
```

4. **Wyłącz reklamy automatyczne** (**Reklamy → Według witryny → ołówek → Reklamy automatyczne**). To najważniejszy przełącznik w całym panelu: włączone wciskałyby reklamy na samą grę, a za to leci konto.
5. W **Kontrola blokowania → Kategorie poufne** zablokuj hazard, alkohol, randki i treści dla dorosłych. W grze bywają nastolatki.

## 5. Przerwy na cały ekran

1. Wypełnij zgłoszenie do H5 Games Ads: [adsense.google.com/start/h5-beta](https://adsense.google.com/start/h5-beta). Podaj adres `https://rogatki.apkeo.pl/play`.
2. **Czekaj na odpowiedź.** Google pisze, że używanie tego bez zgody może skończyć się karą dla konta.
3. Dopiero po „tak” dopisz na serwerze i uruchom grę od nowa:

```
ADSENSE_PRZERWY=tak
```

Nowe osoby grają 20 minut bez przerw, a potem reklama trafia się najwyżej co 6 minut i 6 razy na jedno wejście. Liczby stoją w `src/shared/reklamy.ts`. Nie skracaj ich zbyt odważnie, bo gracz ucieka szybciej, niż reklama zarabia.

## 6. Sprawdzenie

Dopisz na chwilę `ADSENSE_PROBA=tak`: przerwy pokażą wtedy reklamy próbne. Zwykłe jednostki dostają prośbę o reklamę próbną, ale Google nie obiecuje w pomocy, że zawsze jej posłucha, więc **ich i tak nie klikaj**. Gdy wszystko widać, usuń ten wiersz, bo próbne nie zarabiają.

Nie widać reklam? Po kolei: czy strona ma stan **Gotowe**, czy masz kliknięte „tak” w pytaniu o zgodę, czy nie działa bloker, czy postać nie ma wyłączonych reklam. Nowa jednostka potrafi być pusta przez godzinę, a nowe konto przez kilka dni. Puste miejsce obok gry samo znika, a na stronach leży tam żart.

## Czego nie robić, bo konto przepadnie

- **Nie klikaj własnych reklam** i nie proś o to znajomych, rodziny ani graczy.
- Nie pisz nigdzie „kliknij w reklamę, pomożesz serwerowi”. O wyłączeniu za opłatą wolno pisać, o klikaniu nie.
- Nie kupuj odwiedzin i nie korzystaj z wymiany wejść.
- Nie przysuwaj paska bliżej gry i nie stawiaj niczego obok reklam ani na nich.
- Nie włączaj `ADSENSE_PRZERWY` przed zgodą.
- Nie maluj reklam Google na billboardach w grze. Te przy drogach to nasze własne żarty i takie mają zostać.

## Pieniądze

Google wypłaca dopiero po przekroczeniu progu (około 100 dolarów) i po potwierdzeniu adresu kodem, który przychodzi zwykłą pocztą. O podatek zapytaj księgowego. Przy małym ruchu wyłączenie reklam za opłatą może przynosić więcej niż same reklamy.
