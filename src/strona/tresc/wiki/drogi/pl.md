---
adres: drogi
tytul: Drogi w Wykolejce: nawierzchnie, ceny i ograniczenia
nazwa: Drogi
opis: Nawierzchnie od błota po autostradę i chodniki dla pieszych. Ile kosztuje pole, ile wolno jechać i jak ulepszyć starą drogę bez zrywania.
grupa: auta
kolejnosc: 10
obrazek: /obrazy/wiki/drogi.webp
zmiana: 2026-12-30
---

Na początek najlepsza jest szutrówka: tańsza od kocich łbów, a i tak szybsza. Droga robi zresztą tylko dwie rzeczy. Dzięki niej auto jedzie szybciej, niż ktoś idzie obok, a policja wie, od kiedy jest za szybko. O jednym i drugim decyduje nawierzchnia.

## Jaką nawierzchnię wybrać?

Ceny są za jedno pole, a ograniczenie takie, jak na znaku poza miejscowością. Od białej tablicy z nazwą wolno najwyżej 50 km/h, choćby przez środek wsi biegła autostrada.

| Nawierzchnia                                         | Za pole                       | Poziom                     | Ograniczenie              |
| ---------------------------------------------------- | ----------------------------- | -------------------------- | ------------------------- |
| [{nazwa:drogi/polna}](@baza/drogi/polna)             | {cena-pola:drogi/polna}       | {poziom:drogi/polna}       | {limit:drogi/polna}       |
| [{nazwa:drogi/szutrowa}](@baza/drogi/szutrowa)       | {cena-pola:drogi/szutrowa}    | {poziom:drogi/szutrowa}    | {limit:drogi/szutrowa}    |
| [{nazwa:drogi/kamienna}](@baza/drogi/kamienna)       | {cena-pola:drogi/kamienna}    | {poziom:drogi/kamienna}    | {limit:drogi/kamienna}    |
| [{nazwa:drogi/plyty}](@baza/drogi/plyty)             | {cena-pola:drogi/plyty}       | {poziom:drogi/plyty}       | {limit:drogi/plyty}       |
| [{nazwa:drogi/asfalt}](@baza/drogi/asfalt)           | {cena-pola:drogi/asfalt}      | {poziom:drogi/asfalt}      | {limit:drogi/asfalt}      |
| [{nazwa:drogi/ekspresowka}](@baza/drogi/ekspresowka) | {cena-pola:drogi/ekspresowka} | {poziom:drogi/ekspresowka} | {limit:drogi/ekspresowka} |
| [{nazwa:drogi/autostrada}](@baza/drogi/autostrada)   | {cena-pola:drogi/autostrada}  | {poziom:drogi/autostrada}  | {limit:drogi/autostrada}  |

Do tego jest [dylówka z bali](@baza/drogi/bale) ({cena-pola:drogi/bale}, {limit:drogi/bale}, masaż pleców gratis) i dwie nawierzchnie miejskie od {poziom:drogi/trylinka} poziomu: [trylinka](@baza/drogi/trylinka) po {cena-pola:drogi/trylinka} i [kostka z dotacji](@baza/drogi/kostka) po {cena-pola:drogi/kostka}, obie do {limit:drogi/kostka}.

Po szutrówce rozsądnie wypadają betonowe płyty, które robią „tu-dum, tu-dum” bez dopłaty. A gdy jeden pas w każdą stronę to za mało, zajrzyj do [rond i szerokich dróg](@wiki/wezly).

## Czy na lepszej drodze auto jedzie szybciej?

Tak, i to bardzo. Pełną prędkość wyciąga się tylko na autostradzie. Na asfalcie jest większość, a na polnej szybkie auto traci połowę tego, co obiecywał folder. [Maluch](@baza/auta/maluch) jedzie po polnej {jedzie:maluch/polna} km/h, po asfalcie {jedzie:maluch/asfalt}, a po autostradzie {jedzie:maluch/autostrada}. Poza drogą wlecze się jakieś {jedzie:maluch/pole} km/h, więc skrót przez pole jest skrótem tylko na mapie. W deszcz i na lodzie jest wolniej wszędzie, o czym więcej w [pogodzie](@wiki/pogoda).

Z tego samego powodu supersamochód we wsi bez asfaltu to głównie bardzo głośna ozdoba.

## Jak zbudować albo ulepszyć drogę

1. Weź narzędzie Droga (klawisz 4) i wybierz nawierzchnię.
2. Kliknij początek, potem koniec. Droga ma co najmniej dwa pola i sama pójdzie na skos, gdy tak krócej.
3. Sprawdź rachunek. Cudza albo gminna ziemia jest już doliczona.
4. Kliknij jeszcze raz i gotowe.

Jeśli pociągniesz drogę po starej, stara się ulepszy. Płacisz różnicę między nawierzchniami, ale nie mniej niż jedną czwartą ceny nowej. Gorsza nigdy nie przykryje lepszej, więc nikt złośliwie nie zamieni ci autostrady w kałużę.

Pomyłkę cofa **Z**, dopóki nie odłożysz narzędzia. Drogi gminne może ulepszać każdy. To najszlachetniejszy wydatek w grze: płacisz ty, jeżdżą wszyscy, a dziękuje nikt.

## Czy droga może iść na skos?

Każda: polna, ekspresówka i aleja z tramwajem, a z nimi chodnik i ścieżka rowerowa. Klawisz **R** z drogą w ręku przełącza trzy sposoby: skos, gdy krócej, zawsze na skos i bez skosów. Skos nie jest droższy, bo płaci się za pola, a tych wychodzi mniej.

Jest za to szeroki w ramionach i ścina rogi pól po bokach. Obok musi więc być wolne miejsce, a do innej drogi dochodzi się prosto albo pod kątem prostym. Z przystanków autobusowych staną przy nim tylko te, które mieszczą się na samym chodniku.

[Aleje i inne szerokie drogi](@wiki/wezly) mają trzy zasady więcej. Przed zakrętem i za nim potrzebują kilku pól prosto, i gra mówi, ilu. Boczne ulice i przystanki przyjmują tylko tam, gdzie biegną prosto. A szerokość zmienia się im na całym skosie naraz, bo w połowie nikt nie wiedziałby, na którym jest pasie.

## Przejazdy, mosty i domy

Przez tory droga przechodzi prosto albo na ukos, byle nie skręcała na szynach. Tylko szeroka na skosie chce toru, który biegnie prosto. Powstaje wtedy [przejazd kategorii D](@wiki/przejazdy), czyli krzyż świętego Andrzeja i dużo zaufania. Nad wodą droga sama bierze ze sobą najtańszy [most](@wiki/mosty), który udźwignie auto. Cena jest jedna, a inny most wybierzesz strzałkami.

Przez [górę](@wiki/gory) droga idzie tunelem, który robi się sam od {narzedzie:tunel} poziomu i kosztuje {tunel-droga} za pole. Domy nie robią dla niej miejsca. Za to asfalt, trylinka i kostka w mieście same dostają chodniki, latarnie i pasy.

## Czy da się stanąć przy drodze?

Tak, także w lesie. Drzewa trzymają się o kawałek od jezdni, więc zawsze jest pobocze, na które da się zjechać i z którego da się wrócić. W mieście jego rolę gra chodnik, ku rozpaczy pieszych.

## A co z pieszymi?

Dla nich są chodniki, z tego samego narzędzia. Idzie się po nich szybciej niż po trawie, najszybciej po [deptaku](@baza/drogi/deptak) ({cena-pola:drogi/deptak} za pole), a rowery i hulajnogi najbardziej lubią [ścieżkę rowerową](@baza/drogi/rowerowa) ({cena-pola:drogi/rowerowa}). Najtańsza jest [ścieżka żwirowa](@baza/drogi/zwirek) za {cena-pola:drogi/zwirek}. Kilka chodników położonych obok siebie zrasta się w plac, a chodnik w poprzek ulicy maluje na niej pasy. Na skrzyżowaniach pasy są i bez tego, i nikt na nich nie ginie.

## Czy da się zerwać drogę?

Tylko na własnej ziemi albo na własnym moście, a wraca {odkup}% ceny. Gminnej zerwać nie można, choćby ruch pod oknem doprowadzał do szału.

> Zanim ulepszysz wszystko, ulepsz trasę od domu do najbliższej stacji paliw. Nią jeździ się najczęściej, i to zwykle z lampką rezerwy.

Jest już po czym jeździć, więc czas na [auta](@wiki/auta). A ile wolno ponad znak, zanim ktoś włączy koguta, opisuje [policja](@wiki/policja).
