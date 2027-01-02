# Dźwięki Wykolejki

| Co | Gdzie |
|---|---|
| gotowe pliki, 5,2 MB | `public/dzwieki/*.mp3` (mono, 96 kb/s) |
| silnik | `src/client/audio/audio.ts`, rachunki odległości i limitów w `space.ts`, tło krain w `kraina.ts` |
| muzyka: nuty, instrumenty, sekwencer | `tunes.ts`, `instruments.ts`, `music.ts` w tym samym folderze |
| przepisy na dźwięki | `scripts/dzwieki/przepisy.py`, wspólne części w `klocki.py`, dźwięki policzone od zera w `synteza.py` |
| pomiary i odsłuch każdego pliku | `scripts/dzwieki/pomiary.json`, `sluch.json` |
| źródła i autorzy nagrań | `scripts/dzwieki/ZRODLA.md` |
| odsłuch w przeglądarce | `studio/dzwieki.html` |

## Jak używać

```ts
import {audio} from './audio/audio.ts'

audio.play('zakup', {volume: 0.8, pan: -0.4, rate: 1.1, delay: 120}) // delay w ms
audio.listener(focus.x, focus.z, stage.yaw, stage.distance) // co klatkę
audio.at('klakson', x, y) // ciszej z daleka, a dalej niż 45 pól wcale

const engine = audio.loop('diesel', {x, y})
engine.set({x, y, rate: 0.8 + speed / 10}) // wolno co klatkę
engine.stop(400)

audio.ambience({forest: 0.8, water: 0, town: 0.2, wind: 0.1, night: 0, jungle: 0.5}) // krainy są opcjonalne
audio.music('spacer') // 'start' | 'spacer' | 'budowa' | 'jazda' | 'noc' | null
audio.volumes(...glosnosc())
```

- Wszystko wolno wołać od razu. Do pierwszego gestu gracza jest cisza, potem pętle, tło i muzyka ruszają same.
- Pętla z `x` i `y` sama liczy głośność i stronę. Gra najwyżej 16 pętli, po 3 jednego rodzaju (`silnik` 5, `syrena` i `dzwig` po 2), a reszta czeka po cichu, aż się zbliży.
- Krótkich dźwięków gra naraz najwyżej 24. Ustępuje najcichszy.
- Dwa takie same dźwięki w jednej chwili to jeden, tak głośny jak ten bliższy.
- W schowanej karcie wszystko staje.
- Zmiana muzyki czeka 1,2 s, więc szybkie wsiadanie i wysiadanie jej nie szarpie.

## Co kiedy zagrać

| Zdarzenie | Dźwięk |
|---|---|
| dotknięcie, panel, błąd | `ui-klik`, `ui-otworz`, `ui-zamknij`, `ui-blad` |
| kupione, za mało pieniędzy | `zakup`, `brak-pieniedzy` |
| efekt `zarobek` | `kasa` |
| efekt `awans`, zaliczony cel | `awans`, `pieczatka` |
| budowanie | `tor`, `stacja`, `most`, `tunel`, `trakcja`, `zburz` |
| krok | `krok-trawa`, `krok-zwir`, `krok-deski` |
| postój | `drzwi-otworz`, `drzwi-zamknij`, `zapowiedz` przed komunikatem, `gwizdek` przy odjeździe |
| efekt `trabi` | `trabka-diesel`, `trabka-elektryk`, `gwizd-parowy`, `dzwonek-tramwaju`, `dzwonek-drezyny`, z ulepszeniem `trabka-tir` |
| jazda, pętle | `drezyna`, `diesel`, `elektryk`, `para`, `tramwaj`, a pod każdym pociągiem ciszej `tory` |
| hamowanie | pętla `hamowanie`, przy zatrzymaniu `hamulec` |
| przejazd | pętla `przejazd`, potem `klakson`, `poslizg`, `mamrot`, `krowa` |
| efekty `wylamany` i `bum` | `szlaban-trzask`, `bum` |
| zderzenie pociągów | `czolowka`, a gdy spadają kawałki, 2–4 razy `szczatki` z `delay` 400–1500 |
| ktoś pod kołami | `rozjechany`; sam cichnie muzykę, więc nic więcej nie trzeba |
| dźwig przy złomie | pętla `dzwig`, dopóki podnosi |
| auto | pętla `silnik`, `silnik-sportowy` albo `silnik-elektryczny`, zasady niżej |
| wsiadanie i wysiadanie z auta, pusty bak | `drzwi-auta`, `zgasl` (najpierw `stop(80)` na pętli silnika) |
| tankowanie, prąd | pętle `tankowanie` (benzyna i wodór), `ladowanie` |
| policja | pętla `syrena` z miejscem radiowozu, przy karze `mandat` |
| budowa, wyburzanie | `mlotek` co 0,8–1,5 s, dopóki trwa, na koniec `burzenie`, gdy budynek pada |
| semafor zmienia światło | `semafor` przez `audio.at`, z natury cichy |
| wejście do sklepu, do drzwi | `dzwonek-sklepu`, `pukanie` |
| groźna pogoda | trzy razy `dzwon` przy ostrzeżeniu z bliska, szum żywiołu to pętle `zamiec`, `deszcz`, `woda` i `wiatr` w innym `rate`, tornado co parę sekund `krowa` (`cechy/zywioly.ts`) |
| telefon | `sms` przy wiadomości, `telefon` co 3 s, dopóki dzwoni |
| ktoś płynie, wpada do wody | `plywanie` na każde pociągnięcie ręką (`people.stroked`), `plusk` (`people.splashed`) |

Silnik auta gra przez cały czas jazdy, a obroty słychać w `rate`. Biegi robi się same: po każdym obroty spadają.

```ts
const motor = audio.loop('silnik', {x, y, volume: 0.3})
const gear = (v / top) * 4 // 0..4
motor.set({x, y, rate: v < 0.1 ? 0.6 : 0.75 + (gear % 1) * 0.6 + Math.floor(gear) * 0.1, volume: 0.25 + 0.25 * gas})
```

- `rate` od 0.6 (postój) do 1.8 (pełny gaz) brzmi dobrze. `silnik-elektryczny` nie ma biegów: `0.6 + 1.2 * v / top`.
- Motocykl, skuter i inne pojazdy osobiste z silnikiem brzmią w `client/cechy/motorki.ts`: własny i trzy najbliższe cudze, na tych samych pętlach co auta, tylko na wyższych obrotach. Na takim pojeździe nie słychać kroków.
- Szambiarka nie ma własnych nagrań: pompa to `tankowanie`, wylewanie `plusk`, a muchy `silnik-elektryczny` na bardzo wysokich obrotach (`cechy/szambo.ts`).
- Poduszkowiec też nie ma własnych nagrań: dmuchawa to `zamiec` na wysokich obrotach i szumi także na postoju, a śmigła to `silnik-sportowy` na niskich. Na plaży milknie pluskanie wody (`cechy/statki.ts`).
- Most zwodzony: kto łapie się krawędzi, słyszy `rzut`, a potem skrzypi mu `most`; gdy przęsło opadnie, `krok-deski` (`cechy/klapa.ts`). „Odpływaj!” to `dzwonek-tramwaju` na niskich obrotach.
- Syrena to jedna pętla na radiowóz: `audio.loop('syrena', {x, y, volume: 0.6})`, `set({x, y})` co klatkę i `stop(600)`, gdy pościg się skończy. Z bliska sama przycisza muzykę. Nie zmieniaj jej `rate`.
- Cudze auta daj ciszej (`volume` do 0.35), bo słychać naraz pięć najbliższych.

Tło (`las`, `woda`, `miasto`, `wiatr`, `noc`, krainy `dzungla`, `pustynia`, `bagno`, `wulkan`, `mewy`) włącza `audio.ambience`. Nikt inny nie musi go wołać: `client/sounds.ts` liczy je z widocznych pól, a która kraina jak brzmi, mówi tabela w `audio/kraina.ts`.

## Muzyka

Nie ma plików. Gra ją sekwencer w przeglądarce: akordeon, klarnet, marimba, gitara, kontrabas, miotełki i „ta-tam” kół pod spodem. Pięć utworów zaczyna się tym samym motywem co gong `zapowiedz` (kwinta w górę i podwyższona czwarta, jak w góralskiej kapeli), więc brzmią jak rodzina. Obieg trwa od 1,7 do 2,6 minuty, za każdym razem prowadzi kto inny, a co jakiś czas melodia milknie na kilka taktów.

Wszystkie melodie są napisane do tej gry. Silnik i instrumenty wyrosły z Szopociągu, nuty są nowe.

## Pochodzenie i licencje

- Efekty zrobił [earshot](https://github.com/Leonxlnx/earshot) (licencja MIT). Rzeczy z życia to nowe wersje policzone z modeli nagrań CC0, a w plikach gry nie ma żadnego z tych nagrań. Lista autorów i adresów: `scripts/dzwieki/ZRODLA.md`.
- Mamrotanie kierowcy i buczenie silnika elektrycznego policzyliśmy sami w `synteza.py`.
- Wolno ich używać za darmo, także komercyjnie i bez podpisu.

## Jak dodać dźwięk

1. W osobnym środowisku Pythona: `pip install "earshot[listen] @ git+https://github.com/Leonxlnx/earshot"`, a `ffmpeg` na PATH.
2. Znajdź części: `earshot sounds --search cow`.
3. Dopisz przepis w `przepisy.py`. `n` to liczba wariantów, `lufs` głośność, `dl` najdłuższa długość w sekundach. Lista w `stale` i krotka w innych polach to osobna wartość dla każdego wariantu.
4. `python scripts/dzwieki/generuj.py nazwa`. Przy pliku musi być `clean`.
5. Dopisz opis w `sluchaj.py` i sprawdź: `python scripts/dzwieki/sluchaj.py nazwa`.
6. `python scripts/dzwieki/zrodla.py`, `node scripts/dzwieki/lista.ts` i `npx vitest run tests/audio.test.ts`.

Muzykę do oceny nagrywa `node scripts/dzwieki/nagraj.mjs <adres Vite> <folder>`.

Głośność grup (LUFS, najgłośniejsze 0,4 s): kroki od -31 do -28, interfejs od -29 do -21, pętle jazdy od -29 do -25, budowanie i trąbienie od -21 do -16, zderzenie -16, czołówka -15, pętle aut od -31 do -27, syrena -24, tło -32.
