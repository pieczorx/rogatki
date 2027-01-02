# Opłaty między graczami: tory i bramki na autostradzie

Dwie rzeczy w grze biorą pieniądze od innego gracza bez klikania za każdym razem: jazda po cudzych torach i bramki na cudzej autostradzie. Rządzi nimi jedna zasada: **płacący zna cenę wcześniej, a wyższej niż ta, którą widział, nie zapłaci nigdy**. Serwer liczy wszystko sam, a przeglądarka tylko pokazuje to z wyprzedzeniem.

## Gdzie co jest

| Plik                                                                          | Co robi                                                                      |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `shared/oplaty.ts`                                                            | cennik, granice i zgody, wspólne dla serwera i przeglądarki                  |
| `shared/myto.ts`                                                              | kształt placu: pasy, wyspy, linia kasy i miejsce szlabanu                    |
| `shared/ukladanieMyta.ts`                                                     | gdzie bramki staną po jednym kliknięciu i co wtedy zniknie                   |
| `server/sim/oplaty.ts`, `server/do/oplaty.ts`                                 | stawka za tory: kto ile płaci, zapowiedź podwyżki, prognoza kursu            |
| `server/sim/myto.ts`, `server/do/myto.ts`                                     | przejazd przez kasę, bilety, zgody i kasa właściciela                        |
| `server/sim/mytoNaDrodze.ts`                                                  | suma bramek na trasie z nawigacji i dopłata za przejazd dla „unikaj opłat”   |
| `client/myto.ts`                                                              | co jest przed maską, ile to kosztuje i hamulec przed szlabanem               |
| `client/cechy/myto.ts`, `client/szlabany.ts`                                  | ramiona, światła, kasjerka i auta z tła                                      |
| `render/models/myto.ts`, `render/myta.ts`                                     | model placu i tablicy z ceną                                                 |
| `ui/StawkaTorow.vue`, `ui/OplatyKursu.vue`, `ui/panele/Myto.vue`, `ui/BramkiPrzed.vue`, `ui/MytaPoDrodze.vue` | cennik torów, opłaty w kursie, panel bramek, deska rozdzielcza i nawigacja |

## Tory

- Właściciel bierze od zera do `MAX_STAWKA` razy zwykłą stawkę (`TRACK_FEE`), jedną dla wszystkich swoich torów. Kto nic nie ustawił, bierze tyle, co zawsze.
- Znajomi ze zgodą jadą za darmo, dopóki właściciel tego nie zmieni.
- Pociąg pamięta stawkę, po której jeździ (`Train.tory`). Obniżka działa od razu, a podwyżka dopiero po `PODWYZKA_MS`, z wiadomością dla właściciela pociągu.
- Zapisując kurs, przeglądarka odsyła stawki, które pokazała. Gdy któraś zdążyła wzrosnąć, serwer odmawia i każe spojrzeć jeszcze raz.
- Kurs pokazuje, komu i ile zapłaci za okrążenie. „Najwyżej na godzinę” liczy się z najszybszego okrążenia, na pustych peronach, więc naprawdę schodzi tyle samo albo mniej.

## Bramki

- To węzeł typu `myto` na prostym kawałku własnej autostrady albo ekspresówki. Pasy rozchodzą się między wyspy i schodzą z powrotem, a za kasą zaczyna się osobny `Odcinek` z `bramka: true`.
- Cena to całe złote od zera do `MYTO_MAX`, zmiana najwyżej raz na `ZMIANA_MS`. Między bramkami jest co najmniej `MYTO_ODSTEP` pól.
- Kierowca zgadza się na cenę raz dla każdych bramek (`Player.myta`). Potem płaci się samo, dopóki cena nie wzrośnie ponad tę zgodę. Kto ruszył, gdy na tablicy wisiała jeszcze stara cena, płaci starą (`NA_TABLICY_MS`).
- Bilet jest ważny `BILET_MS`, także z powrotem. Jednemu właścicielowi jedna osoba zapłaci najwyżej `MYTO_NA_DZIEN` na dobę gry, a dalej jedzie za darmo, więc jeżdżeniem w kółko nie przeleje się pieniędzy.
- Bez zgody szlaban zostaje na dole: auto samo przed nim staje, a wycofać albo zawrócić da się zawsze. Kto nie ma z czego zapłacić, tego kasjerka puszcza ręką.
- Płacą tylko auta prowadzone przez graczy. Autobusy, kurierzy i policja przejeżdżają za darmo, a auta z tła tylko udają, że szukają drobnych.
- Bramki należą do tego, do kogo należy ziemia pod nimi. Na gminnej szlaban stoi otwarty.
- Przebudowa drogi pod bramkami odmawia z powodem, a zburzenie ich oddaje zwykłą drogę.

## Ślad w księdze

Obie strony mają każdą opłatę w `Ksiega`, a `zKim` sumuje je osobno dla każdego gracza. Pokazuje to `ui/finanse/Rozliczenia.vue`. Sumy liczą się od wersji 0.14, bo wcześniej gra nie pamiętała, komu się płaciło.
