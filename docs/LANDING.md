# Strona główna: najpierw rogatki, potem reszta

Gra jest o rogatkach i pociągach, więc strona też od nich zaczyna. Miasto, statki i ciuchy przychodzą dopiero później, jako mały dodatek do szlabanu. Wszystko rysuje prawdziwy kod gry.

| Scena | Co się dzieje | Żart | Co robi gość |
|---|---|---|---|
| Początek (`hero`) | Pan Zenek stoi maluchem między zamkniętymi rogatkami i wymachuje rękami, a zza zakrętu jedzie parowóz | Buduj kolej, tylko na niej nie parkuj | klika „Graj” |
| Salon (`garaz`) | Drezyna, koń, parowóz, tandem, maluch, tramwaj, motocykl i traktorek | Dotykać wolno | wybiera i obraca |
| Podróż (`podroz`) | Cztery krainy za oknem jednego pociągu, każda z inną pogodą: płatki, burza piaskowa, ulewa, śnieżyca | Pingwiny czekają od wtorku | przewijaniem prowadzi pociąg |
| Ludzie (`peron`) | Kto jest w grze teraz i co ci zrobi | Są świadkowie | czyta karty |
| Kraksa (`kraksa`) | Dwa pociągi, jeden tor | Winny: ten drugi | przewija w górę, żeby cofnąć |
| Dodatek (`imperium`) | Łąka z krową rośnie w metropolię, a w rogu rośnie konto | „No dobra, to SimCity” | patrzy, jak rośnie |
| Port (`port`) | Statki i ciuchy na jednym slajdzie | Nikt nie prosił, a i tak są | wybiera statek i strój, które od razu widać |
| Rachunek, wszędzie, pytania | Paragon na 0,00 zł, telefon i pad, uczciwie o reklamach i pieniądzach | Tostera nie sprawdzaliśmy | czyta, bo to paragon |
| Bilet (`Bilet.vue`) | Zaraz po paragonie z zerami: jedyne, co zera nie kosztuje, z ceną i odnośnikiem do własnej strony | Dla tych, co nie chcą wysiadać | ogląda skład z okazami |
| Finał (`final`) | Przed świtem szlaban jest w górze, a przy tablicy ktoś macha | Jaskinia do wzięcia | klika „Graj” |

Pogoda jest tylko w podróży, a statki i ciuchy tylko w porcie: jedna rzecz, jeden slajd.

## Jak to działa

- Kolejność rozdziałów jest w `Landing.vue`, a wszystkie słowa w `tresc/landing.ts`, osobno dla każdego języka.
- Rozdział to element z `data-scena`, a scena o tej samej nazwie jest w `klient/landing/sceny.ts`. Żeby dodać rozdział, trzeba dopisać oba, a do tego plakaty w `scripts/landing-obrazy.mjs`.
- Rozdział z krokami (`Przypiety.vue`) stoi w miejscu, dopóki gość nie przewinie wszystkich kroków. Wysokość rozdziału jest w `landing.css`.
- `klient/landing/rezyser.ts` rysuje wszystkie sceny jednym rendererem w osobnym wątku. Zanim scena będzie gotowa, widać jej plakat, i tak samo jest bez WebGL oraz przy włączonym ograniczeniu ruchu.
- `klient/landing/swiat.ts` to wspólne miasto nad morzem dla portu i finału: port widzi je w dzień, a finał przed świtem.
- Wybory gościa (`gosc.ts`) są wspólne, dlatego strój z portu wraca w finale.
- Liczby biorą się z katalogów gry (`ILE`, `ZA_ZERO` i `KONTO` w `tresc/landing.ts`), a pilnuje ich `tests/landing.test.ts`. Na paragonie z zerami stoi `ZA_ZERO`, czyli bez rzeczy na [bilet](BILET.md).
- Strona zaprasza do gry za darmo, więc poza częścią o bilecie w scenach i na obrazach nie ma nic na bilet. `tests/seo.test.ts` nie przepuści zdania, że za darmo jest wszystko.
- Obrazy, w tej kolejności: `node scripts/landing-gra.mjs` robi zrzuty z gry na pokazowym mieście, `node scripts/landing-obrazy.mjs` wszystkie obrazy strony, a `node scripts/og.ts og/wykolejka` obrazki do udostępniania.

# Strona o bilecie: skład z okazami

`/bilet-miesieczny` i `/en/monthly-pass`. Za zamkniętym szlabanem przejeżdża skład specjalny, a na każdym wagonie stoi jeden okaz na bilet. Przewijanie zatrzymuje kolejne wagony, palec albo mysz obraca okaz, a karnet przy dole ekranu kasuje pole za każdym, który przejechał. Dopiero potem są pieniądze.

| Część | Co mówi |
|---|---|
| Skład (`bilet/Sklad.vue`) | Cena i „gra zostaje za darmo” na pierwszym ekranie, potem siedem okazów i podniesiony szlaban |
| Rozkład (`Rozklad.vue`) | Wszystko od poziomu 20, obok siebie z biletem i za darmo, każda nazwa prowadzi do bazy |
| Perony (`Perony.vue`) | Tor, na którym każdy podkład to jedna rzecz z katalogu, i uczciwe porównanie |
| Kasa (`Kasa.vue`) | Dwa bilety w jednej cenie: odnawiany i na jeden miesiąc |
| Po bilecie (`Zostaje.vue`) | Bilet się kończy, a to, co stoi, stoi dalej |
| Pytania (`Pytania.vue`) | Kod, zwrot, pay-to-win i reszta |

- Słowa są w `tresc/bilet.ts`, a liczby liczy `baza/bilet.ts` z list w `src/shared/bilet.ts`. Nowa rzecz na bilet sama trafia na rozkład, na tor i do bazy z bilecikiem.
- Okazy na wagonach wybiera `klient/bilet/okazy.ts`, a bryły dopisuje się w `klient/bilet/sklad.ts`. Po zmianie trzeba zrobić plakaty: `node scripts/landing-obrazy.mjs sklad`.
- Przewijanie, obracanie i wątek ze scenami są wspólne ze stroną główną: `klient/landing/opowiesc.ts`, `film.ts` i `watek.ts`, a style rozdziałów są w `rozdzialy.css`. Każda strona ma własny plik wątku, więc ładuje tylko swoje modele.
- `klient/bilet/zostaje.ts` to scena tylko do zdjęcia (`bilet-zostaje`); przeglądarka jej nie dostaje.
- Przycisk prowadzi do `/graj?panel=bilet` (`src/client/panelZAdresu.ts`). Gdy serwer nie sprzedaje biletów, wstawka `bilet` mówi o tym pod przyciskiem, a style zmieniają jego napis na zaproszenie do gry.
- Cena jest też na obrazku do udostępniania, więc po jej zmianie: `node scripts/og.ts og/bilet`.
