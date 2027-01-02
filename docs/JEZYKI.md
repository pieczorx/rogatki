# Języki w grze

Kluczem tłumaczenia jest polski napis z kodu. Bez słownika gra mówi po polsku. Nowy język: wiersz w `src/shared/i18n/jezyki.ts`, katalog obok `en/` i wpis w `src/client/jezyk.ts`.

| Gdzie | Jak |
|---|---|
| klient, własny napis | `tr('Kup działkę')`, `tr('Naprawa {koszt:zl}', {koszt})`, `tr('{n} {n|pole|pola|pól}', {n})` |
| klient, nazwa z katalogu | `tr(typ.name)` |
| serwer i wspólne reguły | `refuse(msg('Brakuje {ile:zl}', {ile}))`, `g.toast(p, msg('...'))`; sam napis bez wstawek może iść bez `msg` |
| klient, zdanie z serwera albo z reguły | `say(wiadomosc)` |
| zdanie z pogrubionym kawałkiem | `<Zdanie v-slot="{t}" :t="tr('Dostawa: [{cena}]', {cena})"><b>{{ t }}</b></Zdanie>` |
| ten sam napis w dwóch znaczeniach | trzeci argument: `tr('Zamek', undefined, 'drzwi')`, klucz w słowniku `Zamek##drzwi` |

- Zdania nie skleja się z kawałków: szyk i odmiana są w każdym języku inne. Całe zdanie to jeden klucz ze wstawkami.
- Wstawka tekstowa to nazwa własna (imię, miasto) i nie jest tłumaczona. Rzecz z katalogu wstawia się jako `msg(typ.name)`.
- Polskie formy liczby to jeden, kilka, wiele, a angielskie jeden, wiele: `{n|tile|tiles}`. Liczby formatuje `{n}` i `{n:zl}`.
- Szyldy i tablice w świecie 3D oraz nazwy miejscowości zostają polskie, bo to Polska. Dymki i okrzyki tłumaczymy.
- `node scripts/braki.ts` pokazuje klucze bez tłumaczenia, a `node scripts/braki.ts client/ui` napisy, które omijają `tr()`.

## Po angielsku

Brytyjska pisownia, krótko i z tym samym poczuciem humoru. Żart, który nie działa po angielsku, zastępujemy innym. Waluta zostaje: 87 zł.

| Po polsku | Po angielsku |
|---|---|
| rogatki, szlaban | barriers, barrier (gra nazywa się zawsze Wykolejka) |
| wyłam szlaban | break the barrier |
| przejazd, kategoria D | level crossing, category D |
| dróżnik | crossing keeper |
| tor, zwrotnica, semafor | track, switch, signal |
| mijanka | passing loop |
| trakcja, drut | overhead wire |
| drezyna | handcar |
| stacja, przystanek, peron | station, stop, platform |
| maszynista | driver |
| skład (pociągu) | train |
| skład (towarów gracza) | depot |
| wagon, lokomotywa, zespół | carriage (towarowy: wagon), locomotive, unit |
| działka, akt | plot, deed |
| gmina, burmistrz | the council, mayor |
| czynsz, prowizja | rent, commission |
| papówka, chata | tar-paper shack, hut |
| kocie łby | cobbles |
| cud (budowla), cud natury | landmark, natural wonder |
| kraina | region |
| zlecenie, znalezisko, stempel | job, find, stamp |
| komis, salon | used car lot, showroom |
| dystrybutor, ładowarka | pump, charger |
| laweta, dźwig | tow truck, crane |
| mandat, pościg | fine, chase |
| kurier, paczka | courier, parcel |
| poziom, cel | level, goal |
| kraksa, rachunek | crash, bill |
| tragarz, wózek | porter, trolley |
| taśma, pojemnik, bramka | conveyor, crate, gate |
| bramki na autostradzie, opłata za przejazd | toll gates, toll |
| przepust, krata | culvert, grate |
| rampa (towarowa), zakład | loading bay, works |
| ropa, paliwo | oil, fuel |
| ryby, paprykarz | fish, paprikash |
| zbiornik (stacji) | tank |
| platforma, rafineria | oil rig, refinery |
| przystań, pirs | pier, jetty |
| budynek na palach | building on stilts |
| Wieża Ajfla | Eyeful Tower |
| Burdż Halina | Burj Karen |
| Spodek od Filiżanki | Lost Saucer |
