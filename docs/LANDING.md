# Landing: od skóry mamuta do miasta

Jedno miejsce, jedna osoba, jeden licznik pieniędzy. Przewijanie to czas: ta sama łąka rośnie w wieś, miasto, port i noc, a ciuchy wybrane w drugiej scenie zostają na postaci do samego końca. Wszystko rysuje prawdziwy kod gry.

## Opowieść (jedna przypięta scena, jeden świat, jedna kamera)

| Scena | Co się dzieje | Żart | Co robi gość |
|---|---|---|---|
| 1. Łąka | Jaskinia za plecami, 0 zł na koncie, a na środku pustej łąki zamknięty szlaban | Szlaban już stoi, toru jeszcze nie ma | klika „Graj” |
| 2. Przymierzalnia | Kamera podjeżdża, za plecami wyrasta ciucholand | Marki, które każdy skądś zna, i kostium pieroga | klika marki albo losuje strój, obraca postać |
| 3. Rogatki | Tor układa się sam, droga też, z daleka pędzi maluch | Nikt nie umie się zatrzymać | opuszcza szlaban i liczy wyłamane |
| 4. Wieś | Kamera cofa się przed zieloną tablicę | Burmistrz z przypadku | wpisuje nazwę wsi, a tablica w świecie zmienia się od razu |
| 5. Miasto | Kamienice i prawdziwe rondo z gry, przecięte tramwajem | Wujek krąży po rondzie od wtorku | patrzy, jak rośnie |
| 6. Węzeł | Za miastem zapada zimowa noc, a auta jadą po pasach w świetle latarni | Zjazd był 300 metrów temu | wybiera węzeł: od pięciu rond w jednym po plątaninę z Chongqingu |
| 7. Pogoda | To samo miasto w śnieżycy z kuligiem dookoła ronda | Odśnieżarka nie dojechała, kulig owszem | przełącza słońce, śnieżycę, piasek i brak prądu |
| 8. Port | Kamera przelatuje nad dachami nad morze | Titanik mówi ciszej, że jest niezatapialny | wybiera statek, a „Ever Zakleszczony” staje w poprzek |
| 9. Noc | Metropolia odbija się w wodzie | Rachunek za prąd przyjdzie do burmistrza | zmienia kolor wszystkich lampek naraz |

Licznik konta biegnie przez całą opowieść i raz spada: po kupnie Titanika.

## Dalej

| Scena | Co się dzieje | Co robi gość |
|---|---|---|
| Rachunek | Wielki paragon z tym, co jest w grze. Do zapłaty: 0,00 zł | czyta, bo to paragon |
| Garaż | Drezyna, koń, parowóz, tandem, maluch, tramwaj, motocykl i traktorek | wybiera i obraca |
| Podróż | Cztery krainy za oknem jednego pociągu | przewijaniem prowadzi pociąg |
| Ludzie | Kto jest w grze teraz i co ci zrobi | czyta karty |
| Kraksa | Dwa pociągi, jeden tor | przewija w górę, żeby cofnąć |
| Wszędzie, pytania, finał | Telefon, uczciwie o reklamach i pieniądzach, otwarty szlaban nocą | klika „Graj” |

## Jak to działa

- `klient/landing/opowiesc.ts` mówi, jakie są kroki i ile trwają; czyta to strona, skrypt i scena. Miejsce w opowieści to `u`: całość to numer kroku, ułamek to jego część.
- `klient/landing/swiat.ts` to cały świat opowieści i finału. Rzeczy mają `od` i `dokad` w tej samej mierze co `u`. Na węźle, który leży za miastem, ich zegar stoi (`zegar` w `opowiesc.ts`).
- `klient/landing/drogi.ts` stawia rondo i węzły tym samym planerem, co gracz, na pustym kawałku mapy, i rysuje je warstwami z gry. Auta dostają trasy po prawdziwych pasach, rozstawione tak, żeby nikt nikogo nie przejechał.
- Dodajesz krok? Zmień `KROKI`, wysokość `.film .opowiesc` w `landing.css` (suma ekranów + 1), ujęcia w `ujecia.ts`, `KONTO` i kadry w `landing-obrazy.mjs`.
- Świat buduje się po kawałku już w trakcie rysowania. Dopóki dalszych kroków nie ma, widać ich plakaty.
- Wybory gościa (`Gosc` w `rezyser.ts`) są wspólne dla wszystkich scen, dlatego strój z przymierzalni wraca w finale.
- Liczby biorą się z katalogów (`ILE` i `KONTO` w `tresc/landing.ts`), a pilnuje ich `tests/landing.test.ts`.
- Obrazy, w tej kolejności: `node scripts/landing-gra.mjs` robi zrzuty z gry na pokazowym mieście, `node scripts/landing-obrazy.mjs` wszystkie obrazy strony, a `node scripts/og.ts og/rogatki` obrazki do udostępniania.
