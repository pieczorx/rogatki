# Dźwięki Rogatek

| Co | Gdzie |
|---|---|
| gotowe pliki, 2,4 MB | `public/dzwieki/*.mp3` (mono, 96 kb/s) |
| silnik | `src/client/audio/audio.ts`, rachunki odległości i limitów w `space.ts` |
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

audio.ambience({forest: 0.8, water: 0, town: 0.2, wind: 0.1, night: 0})
audio.music('spacer') // 'start' | 'spacer' | 'budowa' | 'jazda' | 'noc' | null
audio.volumes(profile.sound, profile.music)
```

- Wszystko wolno wołać od razu. Do pierwszego gestu gracza jest cisza, potem pętle, tło i muzyka ruszają same.
- Pętla z `x` i `y` sama liczy głośność i stronę. Gra najwyżej 12 pętli, po 3 jednego rodzaju, a reszta czeka po cichu, aż się zbliży.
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

Tło (`las`, `woda`, `miasto`, `wiatr`, `noc`) włącza `audio.ambience`.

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

Głośność grup (LUFS, najgłośniejsze 0,4 s): kroki od -31 do -28, interfejs od -29 do -21, pętle jazdy od -29 do -25, budowanie i trąbienie od -21 do -16, zderzenie -16, tło -32.
