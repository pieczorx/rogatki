# Drogi: pasy, przekroje, skrzyżowania, ronda i węzły

Wszystko, co wie o pasach ruchu, siedzi w `shared/pasy.ts`. Rysunek, ruch w tle, światła, tramwaje w jezdni i serwer pytają o to samo miejsce, więc auto nigdy nie jedzie obok namalowanej linii.

## Zapis

- `road` to jak dotąd maska połączeń, `surface` numer nawierzchni, a nowa warstwa `pasy` (16 bitów na pole) mówi, czym pole jest w szerszej drodze. **Zero to zwykła droga 1+1**, której kształt wynika z maski, więc stare światy wczytują się bez zmian.
- `czytaj(kod)` i `zapisz(opis)` tłumaczą warstwę na `Zapis`: `prosta` (plaster drogi: przekrój, kierunek, które to pole od lewej), `luk` (kwadrat pól skrętu), `skrzyzowanie` (blok pól, na których przecięły się drogi) i `wezel` (rondo albo węzeł, resztę mówi obiekt `Wezel`).
- `road` jest niezerowe na **każdym** polu szerokiej drogi, także na torowisku pośrodku. Po masce plastra widać tylko kierunek drogi, bez połączeń w poprzek.
- `PRZEKROJE` to lista przekrojów. Numer jest w zapisie świata: nie zmieniaj kolejności, nowe dopisuj na końcu (najwyżej 31).

## Pasy

`world.mapa` (`MapaPasow`, jest na serwerze i u klienta) oddaje gotowe pasy i sama pamięta policzone:

| Pytanie | Odpowiedź |
|---|---|
| `mapa.ziemia(x, y)` | `Plyta`, do której należy pole: pole, plaster, łuk albo skrzyżowanie |
| `mapa.na(x, y)` | to samo razem z estakadami nad polem, od dołu |
| `mapa.dalej(odcinek)` | dokąd wolno z końca odcinka |
| `mapa.przed(odcinek)` | płyta, na którą się wjeżdża; skrzyżowanie ma `ramiona` ze znakiem `swiatla`, `glowna` albo `ustap` |
| `mapa.pod(px, py, z)` | pas pod kołami: odcinek, miejsce na nim i odległość w bok |

`Odcinek` to kawałek pasa w kierunku jazdy: `linia` (`naLinii(linia, s, out)` oddaje punkt i kąt), `rodzaj` (`auto`, `bus`, `tramwaj`), `wjazd`, `wyjazd`, `skret` i `stop`, czyli miejsce, w którym staje przód auta. `szyny: true` znaczy, że wzdłuż pasa biegnie tor tramwajowy i auto jedzie po nim razem z tramwajem.

Odcinki łączą się stykami: `do` jednego równa się `od` następnego. Kto dokłada własne pasy, używa `styk(x, y, kierunek, wysokość)`.

Światła liczy `swiatloDla(x, y, kierunek, czas)`, gdzie `x, y` to róg skrzyżowania (`plyta.x, plyta.y`).

## Tramwaj

- Przekroje `2+t+2` i `4+t+4` mają `srodek: 'torowisko'`: środkowe pole jest całe dla tramwaju, a jego oś to środek pola, tak jak każdego toru. Tor kładzie się tam wzdłuż drogi zwykłą czynnością `tor` z warstwą `tram`.
- Na zwykłej ulicy tor leży na osi jezdni, a oba pasy mają wtedy `szyny: true`.
- Tramwaj przecinający szeroką drogę na wprost przecina każdy jej plaster osobno.
