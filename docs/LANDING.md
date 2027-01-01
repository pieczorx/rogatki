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
| Finał (`final`) | Przed świtem szlaban jest w górze, a przy tablicy ktoś macha | Jaskinia do wzięcia | klika „Graj” |

Pogoda jest tylko w podróży, a statki i ciuchy tylko w porcie: jedna rzecz, jeden slajd.

## Jak to działa

- Kolejność rozdziałów jest w `Landing.vue`, a wszystkie słowa w `tresc/landing.ts`, osobno dla każdego języka.
- Rozdział to element z `data-scena`, a scena o tej samej nazwie jest w `klient/landing/sceny.ts`. Żeby dodać rozdział, trzeba dopisać oba, a do tego plakaty w `scripts/landing-obrazy.mjs`.
- Rozdział z krokami (`Przypiety.vue`) stoi w miejscu, dopóki gość nie przewinie wszystkich kroków. Wysokość rozdziału jest w `landing.css`.
- `klient/landing/rezyser.ts` rysuje wszystkie sceny jednym rendererem w osobnym wątku. Zanim scena będzie gotowa, widać jej plakat, i tak samo jest bez WebGL oraz przy włączonym ograniczeniu ruchu.
- `klient/landing/swiat.ts` to wspólne miasto nad morzem dla portu i finału: port widzi je w dzień, a finał przed świtem.
- Wybory gościa (`gosc.ts`) są wspólne, dlatego strój z portu wraca w finale.
- Liczby biorą się z katalogów gry (`ILE` i `KONTO` w `tresc/landing.ts`), a pilnuje ich `tests/landing.test.ts`.
- Obrazy, w tej kolejności: `node scripts/landing-gra.mjs` robi zrzuty z gry na pokazowym mieście, `node scripts/landing-obrazy.mjs` wszystkie obrazy strony, a `node scripts/og.ts og/wykolejka` obrazki do udostępniania.
