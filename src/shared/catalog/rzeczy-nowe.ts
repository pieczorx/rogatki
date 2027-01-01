import type {ItemType, Trait} from './rzeczy.ts'

type Extra = Partial<Omit<ItemType, 'id' | 'name' | 'price' | 'joke'>>

/** Coś na ząb: działa przez `s` sekund */
const jedzenie = (id: string, name: string, price: number, trait: Trait, k: number, s: number, joke: string, o: Extra = {}): ItemType => ({
  id,
  name,
  kind: 'jedzenie',
  price,
  once: true,
  buff: {trait, k, s},
  joke,
  ...o
})
/** Sprzęt, który działa sam, dopóki leży w plecaku */
const sprzet = (id: string, name: string, price: number, trait: Trait, k: number, what: string, joke: string, o: Extra = {}): ItemType => ({
  id,
  name,
  kind: 'sprzet',
  price,
  perk: {trait, k},
  what,
  joke,
  ...o
})
/** Zabawka na raz albo, z `co`, do używania bez końca */
const zabawka = (id: string, name: string, price: number, what: string, joke: string, o: Extra = {once: true}): ItemType => ({
  id,
  name,
  kind: 'zabawka',
  price,
  what,
  joke,
  ...o
})
const pamiatka = (id: string, name: string, price: number, joke: string): ItemType => ({
  id,
  name,
  kind: 'pamiatka',
  price,
  show: true,
  joke
})
const luksus = (id: string, name: string, price: number, level: number, joke: string): ItemType => ({
  id,
  name,
  kind: 'luksus',
  price,
  level,
  show: true,
  joke
})

/** Druga dostawa do sklepów: kuchnie świata, sprzęt na każdą pogodę, zabawki i rzeczy, których nikt nie potrzebuje */
export const NOWE_RZECZY: readonly ItemType[] = [
  // --- Za grosze, żeby na śniadanie stać było i jaskiniowca ---
  jedzenie('jablko', 'Jabłko z sadu', 2, 'bieg', 1.1, 60, 'Sad nie wie. Jabłko też nie powie.'),
  jedzenie('guma', 'Guma balonowa', 2, 'nauka', 1.05, 120, 'Pod ławką smakuje inaczej.'),
  jedzenie('jagody', 'Garść jagód', 3, 'rece', 1.15, 90, 'Dowody zostają na zębach.'),
  jedzenie('banan', 'Banan', 3, 'bieg', 1.12, 90, 'Skórkę proszę zostawić konkurencji.'),
  jedzenie('oranzada', 'Oranżada w woreczku', 3, 'bieg', 1.2, 40, 'Słomka zawsze przebija na wylot.'),
  jedzenie('woda-ogorki', 'Woda z ogórków', 3, 'nauka', 1.1, 120, 'W sobotę rano cenniejsza od złota.'),
  jedzenie('lemoniada-szklanka', 'Szklanka lemoniady', 3, 'bieg', 1.15, 80, 'Cukru dwie łyżki. Na łyk.'),
  jedzenie('mleko', 'Mleko od krowy', 4, 'rece', 1.15, 120, 'Krowa prosi o zwrot butelki.'),
  jedzenie('kefir', 'Kefir', 4, 'branie', 0.9, 120, 'Śniadanie mistrzów drzemki.'),
  jedzenie('ogorek', 'Ogórek kiszony', 4, 'nauka', 1.12, 120, 'Beczka pamięta jego dziadka.'),
  jedzenie('lizak', 'Lizak kogucik', 5, 'nauka', 1.1, 150, 'Pieje, gdy się skończy.'),
  jedzenie('obwarzanek', 'Obwarzanek', 6, 'rece', 1.2, 120, 'Dziurka gratis.'),
  jedzenie('chleb-smalec', 'Pajda ze smalcem', 7, 'bieg', 1.15, 150, 'Kardiolog patrzy w okno.'),
  jedzenie('udko-mamuta', 'Udko z mamuta', 8, 'bieg', 1.25, 120, 'Termin ważności: epoka lodowcowa.'),
  jedzenie('zelki', 'Żelki miśki', 8, 'rece', 1.2, 150, 'Zielone zostają na końcu. Zawsze.'),
  jedzenie('bagietka', 'Bagietka', 9, 'rece', 1.3, 100, 'Najdłuższa ręka Francji.'),
  jedzenie('herbata', 'Herbata z prądem', 9, 'bieg', 1.2, 120, 'Prąd dolewa dziadek.'),
  // --- Kuchnia polska ---
  jedzenie('kielbasa', 'Kiełbasa z ogniska', 16, 'bieg', 1.2, 180, 'Z wierzchu węgiel, w środku jeszcze zima.'),
  jedzenie('oscypek', 'Oscypek z żurawiną', 18, 'nauka', 1.2, 180, 'Skrzypi w zębach, znaczy świeży.'),
  jedzenie('placki', 'Placki ziemniaczane', 20, 'rece', 1.35, 180, 'Połowę zjada ten, kto smaży.'),
  jedzenie('barszcz', 'Barszcz z uszkami', 21, 'nauka', 1.25, 180, 'Uszka wszystko słyszą.'),
  jedzenie('rosol', 'Rosół niedzielny', 22, 'nauka', 1.3, 240, 'Leczy wszystko oprócz poniedziałku.'),
  jedzenie('knedle', 'Knedle ze śliwką', 23, 'rece', 1.35, 210, 'Pestka to niespodzianka.'),
  jedzenie('golabki', 'Gołąbki', 24, 'bieg', 1.18, 270, 'Żaden gołąb nie ucierpiał.'),
  jedzenie('bigos', 'Bigos trzydniowy', 26, 'bieg', 1.3, 180, 'Czwartego dnia sam wychodzi z garnka.'),
  jedzenie('zurek', 'Żurek w chlebie', 28, 'nauka', 1.3, 240, 'Naczynia zmywa się zębami.'),
  jedzenie('schabowy', 'Schabowy poza talerz', 34, 'bieg', 1.22, 300, 'Ziemniaki mają zostać. Mięso zjedz.'),
  jedzenie('nalewka', 'Nalewka babci', 48, 'nauka', 1.5, 150, 'Na trawienie, na gardło i na sąsiada.', {level: 3}),
  jedzenie('tort', 'Tort urodzinowy', 85, 'nauka', 1.5, 420, 'Świeczek mniej niż w dowodzie.', {level: 3}),
  // --- Z budki ---
  jedzenie('czekolada', 'Tabliczka czekolady', 10, 'nauka', 1.18, 150, 'Jedna kostka. Czyli tabliczka.'),
  jedzenie('kakao', 'Kakao z pianką', 10, 'nauka', 1.15, 180, 'Wąsy w komplecie.'),
  jedzenie('croissant', 'Croissant', 10, 'nauka', 1.15, 150, 'Połowa idzie na sweter.'),
  jedzenie('wata', 'Wata cukrowa', 11, 'rece', 1.25, 120, 'Większa od głowy, lżejsza od wyrzutów sumienia.'),
  jedzenie('hotdog', 'Hot dog z Ropuchy', 12, 'bieg', 1.22, 120, 'Sosy trzy, serwetek zero.'),
  jedzenie('arbuz', 'Ćwiartka arbuza', 12, 'bieg', 1.15, 180, 'Zawody w pluciu pestkami wliczone.'),
  jedzenie('popcorn', 'Popcorn', 13, 'rece', 1.25, 150, 'Kończy się przed reklamami.'),
  jedzenie('ananas', 'Ananas nie na pizzę', 14, 'rece', 1.25, 150, 'Podpisał umowę z Włochami.'),
  jedzenie('frytki', 'Frytki belgijskie', 14, 'bieg', 1.18, 150, 'Mewy już wiedzą.'),
  jedzenie('izotonik', 'Izotonik niebieski', 14, 'bieg', 1.3, 60, 'Smak: niebieski.'),
  jedzenie('gofr', 'Gofr ze wszystkim', 19, 'rece', 1.3, 180, 'Bita śmietana zmienia właściciela przy pierwszym wietrze.'),
  jedzenie('papryczka', 'Papryczka Wścieklica', 21, 'bieg', 1.9, 15, 'Pali dwa razy.', {level: 2}),
  jedzenie('nalesniki', 'Naleśniki z syropem', 24, 'nauka', 1.25, 240, 'Wieża stoi, bo się klei.'),
  jedzenie('kebab-rollo', 'Kebab w cienkim', 26, 'bieg', 1.28, 210, 'Sos zna drogę do rękawa.'),
  jedzenie('ser', 'Ser z dziurami', 28, 'rece', 1.35, 240, 'Za dziury policzono osobno.'),
  jedzenie('piwo', 'Piwo kraftowe', 17, 'rece', 1.45, 60, 'Nuty sosny, grejpfruta i brody.', {level: 3}),
  jedzenie('miod', 'Słoik miodu', 32, 'nauka', 1.35, 300, 'Pszczoły robiły nadgodziny.'),
  // --- Kuchnie świata ---
  jedzenie('samosa', 'Samosy', 14, 'bieg', 1.2, 120, 'Trójkąt, w którym każdy jest szczęśliwy.'),
  jedzenie('onigiri', 'Onigiri', 15, 'nauka', 1.2, 150, 'Ryż w krótkich spodenkach.'),
  jedzenie('sledz', 'Śledź pod pierzynką', 15, 'branie', 0.8, 240, 'Śpi. Nie budzić widelcem.'),
  jedzenie('hummus', 'Hummus', 16, 'rece', 1.25, 180, 'Znika razem z miseczką.'),
  jedzenie('sajgonki', 'Sajgonki', 16, 'bieg', 1.2, 150, 'Zwinięte szybciej niż parasol.'),
  jedzenie('currywurst', 'Currywurst', 17, 'bieg', 1.22, 150, 'Berlin na tekturowej tacce.'),
  jedzenie('mochi', 'Mochi', 17, 'nauka', 1.22, 150, 'Ściska się lepiej niż piłeczka od terapeuty.'),
  jedzenie('churros', 'Churros', 18, 'rece', 1.3, 150, 'Maczać do oporu.'),
  jedzenie('falafel', 'Falafel', 18, 'bieg', 1.2, 180, 'Ciecierzyca po awansie.'),
  jedzenie('langosz', 'Langosz', 19, 'bieg', 1.2, 180, 'Ręce tłuste do środy.'),
  jedzenie('yerba', 'Yerba mate', 19, 'nauka', 1.35, 120, 'Smakuje jak łąka, budzi jak kosiarka.'),
  jedzenie('chinczyk', 'Chińczyk na wynos', 20, 'nauka', 1.25, 180, 'Pałeczki na szczęście, widelec na serio.'),
  jedzenie('baklawa', 'Baklawa', 20, 'nauka', 1.28, 180, 'Cukier trzymany w ryzach przez ciasto.'),
  jedzenie('bubbletea', 'Herbata z kulkami', 22, 'rece', 1.4, 150, 'Kulka w słomce to też sport.'),
  jedzenie('taco', 'Taco', 22, 'bieg', 1.25, 180, 'Pęka zawsze od spodu.'),
  jedzenie('nachos', 'Nachos z guacamole', 24, 'rece', 1.35, 180, 'Ostatni chrupek łamie się w sosie.'),
  jedzenie('pulpety', 'Pulpety z instrukcją', 25, 'rece', 1.35, 210, 'Zostały dwa i jedna śrubka.'),
  jedzenie('szakszuka', 'Szakszuka', 26, 'nauka', 1.28, 210, 'Jajko wpadło i postanowiło zostać.'),
  jedzenie('matcha', 'Matcha', 26, 'nauka', 1.4, 120, 'Zdjęcie smakuje najlepiej.'),
  jedzenie('fishchips', 'Ryba z frytkami', 27, 'branie', 0.7, 240, 'Podana w gazecie z wynikami ligi.'),
  jedzenie('tiramisu', 'Tiramisu', 29, 'nauka', 1.35, 210, 'Podnosi na duchu i na wadze.'),
  jedzenie('dimsum', 'Dim sum', 30, 'nauka', 1.32, 240, 'Koszyczek pełen odpowiedzi.'),
  jedzenie('koktajl', 'Drink z palemką', 30, 'rece', 1.55, 90, 'Palemka nie jest jadalna. Drugi raz przypominamy.', {level: 3}),
  jedzenie('szaszlyk', 'Szaszłyk', 30, 'bieg', 1.28, 240, 'Warzywa są dla ozdoby.'),
  jedzenie('gulasz', 'Gulasz w kociołku', 34, 'bieg', 1.25, 300, 'Papryka odróżnia go od zupy. Podobno.'),
  jedzenie('makaroniki', 'Makaroniki', 35, 'nauka', 1.4, 180, 'Sześć kolorów, jeden smak, cztery przelewy.', {level: 3}),
  jedzenie('burrito', 'Burrito XXL', 36, 'bieg', 1.25, 330, 'Śpiwór z fasolą.'),
  jedzenie('spaghetti', 'Spaghetti bolognese', 38, 'rece', 1.5, 300, 'Biała koszula przyciąga sos.'),
  jedzenie('wino', 'Wino z piwnicy', 40, 'nauka', 1.4, 210, 'Rocznik: któryś.', {level: 4}),
  jedzenie('curry', 'Curry', 40, 'bieg', 1.35, 240, 'Łagodne. Dla tych, co je gotują.'),
  jedzenie('padthai', 'Pad thai', 42, 'bieg', 1.3, 270, 'Limonka nie jest ozdobą. Trochę jest.'),
  jedzenie('ramen', 'Ramen', 44, 'nauka', 1.4, 300, 'Siorbanie to pochwała dla kucharza.'),
  jedzenie('sushi-zestaw', 'Zestaw sushi', 48, 'branie', 0.6, 300, 'Wasabi wygląda jak awokado. Raz.'),
  jedzenie('tadzin', 'Tadżin', 52, 'nauka', 1.4, 360, 'Kapelusz trzyma ciepło i tajemnicę.', {level: 4}),
  jedzenie('paella', 'Paella', 56, 'rece', 1.55, 360, 'Patelnia wielkości ronda.', {level: 4}),
  jedzenie('fondue', 'Fondue', 72, 'rece', 1.6, 420, 'Kto zgubi chleb, ten płaci.', {level: 5}),
  jedzenie('indyk', 'Pieczony indyk', 75, 'bieg', 1.3, 420, 'Lodówka zajęta do czwartku.', {level: 5}),
  jedzenie('kaczka-pekinska', 'Kaczka po pekińsku', 88, 'bieg', 1.35, 420, 'Kwacze tylko cena.', {level: 5}),
  jedzenie('stek', 'Stek krwisty', 90, 'bieg', 1.4, 360, 'Krowa jeszcze mruga. Żart. Chyba.', {level: 5}),
  jedzenie('slimaki', 'Ślimaki', 95, 'nauka', 1.5, 360, 'Uciekały cztery dni. Pół metra.', {level: 5}),
  // --- Dla portfela, który nie boli ---
  jedzenie('szampan-butelka', 'Szampan', 160, 'nauka', 1.6, 300, 'Korek szuka szyby.', {level: 6}),
  jedzenie('ostrygi', 'Ostrygi', 320, 'branie', 0.4, 480, 'Drogi sposób na łyk morza.', {level: 7}),
  jedzenie('wagyu', 'Wołowina po masażu', 690, 'bieg', 1.5, 480, 'Krowa wyszła odprężona. Portfel nie.', {level: 9}),
  jedzenie('fugu', 'Ryba fugu', 950, 'bieg', 1.7, 240, 'Kucharz zdawał egzamin. Dwa razy.', {level: 11}),
  jedzenie('zloty-burger', 'Burger w złocie', 2400, 'nauka', 2.2, 480, 'Jutro będzie widać, dokąd poszło złoto.', {level: 13}),
  {
    id: 'kiszony-sledz',
    name: 'Kiszony śledź w puszce',
    kind: 'jedzenie',
    price: 60,
    once: true,
    what: 'Zapach przegania wszystko, co stoi na torach i obok',
    joke: 'Otwierać na dworze. Cudzym.'
  },

  // --- Sprzęt, który naprawdę coś robi ---
  sprzet('pochodnia', 'Pochodnia', 8, 'swiatlo', 0.4, 'Trochę światła za grosze', 'Pierwszy smartfon ludzkości.'),
  sprzet('lampa-naftowa', 'Lampa naftowa', 28, 'swiatlo', 0.7, 'Nocą widać, w co się wchodzi', 'Pachnie babciną piwnicą.'),
  sprzet('czolowka-gornika', 'Kask górnika z lampą', 420, 'swiatlo', 1.5, 'Świeci dalej niż zwykła latarka', 'Pod ziemią to jest słońce.', {
    level: 3
  }),
  sprzet(
    'latarka-uv',
    'Latarka UV',
    540,
    'swiatlo',
    1.2,
    'Świeci na fioletowo, a znaleziska błyszczą nocą z daleka',
    'Do hotelu lepiej nie zabierać.',
    {
      level: 4
    }
  ),
  sprzet('sandaly', 'Łapcie z łyka', 30, 'bieg', 1.03, 'Zawsze odrobinę szybciej', 'Drzewo oddało korę, stopy oddały godność.'),
  // Id zostało po rolkach, które sprzedają teraz salony: kto je miał, ma teraz sprężyny
  sprzet('rolki', 'Buty na sprężynach', 1200, 'bieg', 1.1, 'Zawsze wyraźnie szybciej', 'Sąsiad z dołu prosi o litość.', {level: 5}),
  sprzet(
    'buty-odrzutowe',
    'Buty odrzutowe',
    48_000,
    'bieg',
    1.25,
    'Zawsze o jedną czwartą szybciej',
    'Instrukcja lądowania w osobnym zakupie.',
    {
      level: 15
    }
  ),
  sprzet(
    'kalosze',
    'Kalosze w kaczuszki',
    45,
    'slota',
    1.1,
    'Błoto, deszcz i śnieg mniej spowalniają',
    'Każda kałuża jest teraz zaproszeniem.'
  ),
  sprzet(
    'parasol-groszki',
    'Parasol w groszki',
    75,
    'slota',
    1.16,
    'Otwiera się w deszczu i oddaje ponad połowę prędkości',
    'Wywija się tylko przy ludziach.'
  ),
  sprzet('raki', 'Raki na buty', 380, 'slota', 1.25, 'Błoto, deszcz i śnieg w ogóle nie spowalniają', 'Szczypią wyłącznie lód.', {
    level: 4
  }),
  sprzet('kolo-flaming', 'Koło ratunkowe Flaming', 65, 'plywanie', 1.2, 'Pływa się trochę szybciej', 'Patrzy na wszystkich z góry.'),
  sprzet('pletwy', 'Płetwy', 190, 'plywanie', 1.5, 'Pływa się o połowę szybciej', 'Na lądzie chód królewski.'),
  sprzet('silniczek', 'Silniczek do pływania', 2600, 'plywanie', 2.2, 'Pływa się ponad dwa razy szybciej', 'Foki proszą o autograf.', {
    level: 7
  }),
  sprzet('gwizdek', 'Gwizdek kolejowy', 35, 'glos', 1.6, 'Krzyk działa o połowę dalej', 'Sędzia, konduktor i sąsiadka w jednym.'),
  sprzet('wuwuzela', 'Wuwuzela', 140, 'glos', 2, 'Krzyk działa dwa razy dalej', 'Jedna nuta, za to cały mecz.'),
  sprzet('megafon', 'Megafon', 760, 'glos', 3, 'Krzyk słychać trzy razy dalej', 'Pociąg opóźniony. Teraz wiedzą wszyscy.', {level: 4}),
  sprzet(
    'termos',
    'Termos dziadka',
    260,
    'sytosc',
    1.5,
    'Jedzenie i picie działa o połowę dłużej',
    'Herbata z dziewięćdziesiątego czwartego nadal gorąca.'
  ),
  sprzet(
    'lodowka-turystyczna',
    'Lodówka turystyczna',
    3400,
    'sytosc',
    2,
    'Jedzenie i picie działa dwa razy dłużej',
    'Plaża składa się z dźwigania.',
    {
      level: 8
    }
  ),
  sprzet(
    'chwytak',
    'Chwytak na śmieci',
    55,
    'rece',
    1.25,
    'Po znaleziska sięga się dalej',
    'Do zdejmowania rzeczy z szafy i szczypania brata.'
  ),
  sprzet('neodym', 'Magnes neodymowy', 1700, 'rece', 1.6, 'Po znaleziska sięga się dużo dalej', 'Klucze sąsiadów też już są.', {level: 6}),
  sprzet(
    'worek-ziemniaki',
    'Worek po ziemniakach',
    25,
    'worek',
    3,
    'Mieści 3 sztuki towaru więcej',
    'Trzy ziemniaki zostały na szczęście.'
  ),
  sprzet(
    'walizka-kolka',
    'Walizka na kółkach',
    620,
    'worek',
    10,
    'Mieści 10 sztuk towaru więcej',
    'Na bruku słychać ją w sąsiednim mieście.',
    {level: 3}
  ),
  sprzet('taczka', 'Taczka', 4200, 'worek', 24, 'Mieści 24 sztuki towaru więcej', 'Bez niej ani dnia bez niej.', {level: 8}),
  sprzet(
    'luneta',
    'Luneta pirata',
    1900,
    'wzrok',
    1.9,
    'Mapa odkrywa się z dużo większej odległości',
    'Ziemia na horyzoncie. Jak zwykle.',
    {level: 5}
  ),
  sprzet('teleskop', 'Teleskop', 12_500, 'wzrok', 2.6, 'Mapa odkrywa się z ogromnej odległości', 'Widać Saturna i co sąsiad ma na obiad.', {
    level: 10
  }),
  sprzet(
    'notes',
    'Notes konduktora',
    95,
    'nauka',
    1.05,
    'Zawsze trochę więcej doświadczenia',
    'Same mandaty, ale jakim charakterem pisma.'
  ),
  sprzet('encyklopedia', 'Encyklopedia', 1500, 'nauka', 1.12, 'Zawsze więcej doświadczenia', 'Tom czwarty: od kisielu do krokwi.', {
    level: 5
  }),
  sprzet(
    'dyplom',
    'Dyplom z bazaru',
    16_000,
    'nauka',
    1.2,
    'Zawsze dużo więcej doświadczenia',
    'Uczelnia istniała przez całe popołudnie.',
    {level: 11}
  ),
  jedzenie('robaki', 'Pudełko robaków', 6, 'branie', 0.7, 150, 'Pudełko lepiej podpisać, zanim trafi do lodówki.', {kind: 'sprzet'}),
  sprzet('echosonda', 'Echosonda', 5200, 'branie', 0.4, 'Ryby biorą dwa i pół raza szybciej', 'Ryby uważają, że to podsłuch.', {level: 9}),
  {
    id: 'wykrywacz',
    name: 'Wykrywacz metali',
    kind: 'sprzet',
    price: 850,
    level: 3,
    co: 6,
    what: 'Mówi, jak daleko i w którą stronę leży zakopany skarb, a z bliska go wykopuje',
    joke: 'Głównie kapsle. Ale ten jeden raz!'
  },
  {
    id: 'namiot',
    name: 'Namiot dwuosobowy',
    kind: 'sprzet',
    price: 320,
    co: 1200,
    buff: {trait: 'nauka', k: 1.3, s: 600},
    what: 'Drzemka: więcej doświadczenia przez 10 min',
    joke: 'Dwuosobowy, jeśli druga osoba śpi na zewnątrz.'
  },
  {
    id: 'lina',
    name: 'Lina holownicza',
    kind: 'sprzet',
    price: 110,
    co: 60,
    what: 'Wyciąga z wody prosto na brzeg',
    joke: 'Holowała już malucha, traktor i wujka z wesela.'
  },
  {
    id: 'apteczka',
    name: 'Apteczka',
    kind: 'sprzet',
    price: 70,
    once: true,
    sama: true,
    what: 'Zużywa się sama po wypadku, a szpital nie wystawia rachunku',
    joke: 'Plaster w dinozaury leczy szybciej.'
  },
  {
    id: 'polisa',
    name: 'Polisa Na Wszelki',
    kind: 'sprzet',
    price: 2900,
    level: 6,
    what: 'Po wypadku płaci się tylko połowę rachunku',
    joke: 'Czterdzieści stron o tym, czego nie obejmuje.'
  },

  // --- Zabawki: widzą je wszyscy obok ---
  zabawka('serpentyny', 'Serpentyny', 8, 'Kolorowe wstęgi na całą okolicę', 'Z żyrandola schodzą w maju.'),
  zabawka('zimne-ognie', 'Zimne ognie', 14, 'Iskry sypią się przez dłuższą chwilę', 'Zimne tylko z nazwy.'),
  zabawka('petarda', 'Petarda z konfetti', 18, 'Huk i deszcz kolorowych papierków', 'Sprzątanie w cenie. Cudzego czasu.'),
  zabawka('swieca-dymna', 'Świeca dymna', 22, 'Gęsty kolorowy dym', 'Wszyscy znikają, zapach zostaje.'),
  zabawka('lampion', 'Lampion życzeń', 28, 'Odlatuje w niebo i świeci', 'Życzenia rozpatrujemy w ciągu trzydziestu dni.'),
  zabawka('trabka-imprezowa', 'Trąbka urodzinowa', 9, 'Trąbi i sypie konfetti', 'Rozwija się szybciej niż impreza.', {co: 8}),
  zabawka('poduszka', 'Poduszka pierdziuszka', 12, 'Dźwięk, po którym gapie idą do domu', 'Humor z epoki kamienia łupanego.', {co: 10}),
  zabawka('kurczak', 'Gumowy kurczak', 35, 'Piszczy na całą ulicę', 'Kto ściśnie pierwszy, ten przegrywa.', {co: 5}),
  zabawka('pistolet-wodny', 'Pistolet na wodę', 45, 'Chlapie daleko przed siebie', 'Lany poniedziałek siedem dni w tygodniu.', {co: 4}),
  zabawka('serduszkomat', 'Serduszkomat', 60, 'Wypuszcza chmurę serduszek', 'Dla nieśmiałych i dla teściowej.', {co: 6}),
  zabawka('aparat', 'Aparat z błyskiem', 300, 'Błysk na całą okolicę', 'Wszyscy z zamkniętymi oczami. Tradycja.', {co: 6}),
  zabawka(
    'maszyna-banki',
    'Maszyna do baniek',
    240,
    'Setki baniek przez kilka sekund',
    'Pięćset baniek na minutę i ani jednej do zdjęcia.',
    {co: 20}
  ),
  zabawka('kula-disco', 'Kula dyskotekowa', 480, 'Kolorowe światła dookoła', 'Dancing w wersji kieszonkowej.', {co: 45, level: 3}),
  zabawka('glosnik', 'Głośnik Disco Polo', 650, 'Nuty, światła i tańce przez pół minuty', 'Zna jeden utwór. Wszyscy go znają.', {
    co: 60,
    level: 4
  }),
  zabawka('armatka-piana', 'Armatka z pianą', 900, 'Piana po kolana, a gapie się rozchodzą', 'Pranie i impreza za jednym zamachem.', {
    co: 45,
    level: 5
  }),
  zabawka('dron', 'Dron z kamerką', 1200, 'Lata nad głową przez pół minuty', 'Właściciel patrzy w ekran, dron patrzy w drzewo.', {
    co: 40,
    level: 5
  }),
  zabawka('dywan', 'Latający dywan', 9800, 'Przez 25 s niesie prawie dwa razy szybciej', 'Trzepać na postoju.', {
    co: 180,
    level: 9,
    buff: {trait: 'bieg', k: 1.8, s: 25}
  }),
  zabawka('armatka-kasa', 'Armatka na banknoty', 15_000, 'Deszcz banknotów. Niestety z drukarni.', 'Każdy ma na sobie portret żubra.', {
    co: 30,
    level: 10
  }),
  zabawka('jojo', 'Jojo', 16, 'Krąży dookoła głowy, żeby każdy widział', 'Wraca zawsze. Jak rachunki.', {show: true}),
  zabawka('kostka', 'Kostka układanka', 38, 'Krąży dookoła głowy, żeby każdy widział', 'Jedna ściana ułożona. Od liceum.', {show: true}),
  zabawka('jednorozec', 'Dmuchany jednorożec', 130, 'Krąży dookoła głowy, żeby każdy widział', 'Płuca trzeba dokupić.', {show: true}),
  zabawka('dinozaur', 'Dinozaur na baterie', 210, 'Krąży dookoła głowy, żeby każdy widział', 'Ryczy o trzeciej w nocy. Z szafy.', {
    show: true
  }),

  // --- Pamiątki ---
  pamiatka('pocztowka', 'Pocztówka z Wykolejki', 6, 'Pozdrowienia dotrą przed nadawcą. Za rok.'),
  pamiatka('bilet-stary', 'Bilet z dziurką', 18, 'Kontroler wzruszył się i wyszedł.'),
  pamiatka('muszla-szum', 'Muszla z szumem', 28, 'Szumi morze. Albo lodówka obok.'),
  pamiatka('kubek-szef', 'Kubek Najlepszy Szef', 34, 'Kupiony przez szefa.'),
  pamiatka('dzwonek-owcy', 'Dzwonek owcy', 42, 'Owca od tego dnia jest nieuchwytna.'),
  pamiatka('krasnal', 'Krasnal ogrodowy', 65, 'Rano stoi gdzie indziej.'),
  pamiatka('matrioszka', 'Matrioszka', 78, 'W środku mniejsza. W mniejszej pretensje.'),
  pamiatka('wieza-mini', 'Mała wieża z Paryża', 88, 'Pięć za dziesięć pod prawdziwą. Tu uczciwie.'),
  pamiatka('ciupaga', 'Ciupaga', 98, 'Z termometrem, bo góry.'),
  pamiatka('globus', 'Globus Polski', 115, 'Reszta świata się nie zmieściła.'),
  pamiatka('koziolki', 'Koziołki na sprężynie', 125, 'Trykają się od południa do inwentaryzacji.'),
  pamiatka('jamnik-szkatulka', 'Jamnik na długopisy', 135, 'Najdłuższy przyjaciel człowieka.'),
  pamiatka('smok-fontanna', 'Smok na baterie', 155, 'Zieje, gdy przyjdzie esemes.'),
  pamiatka('ryba-spiewa', 'Śpiewająca ryba', 175, 'Jeden przebój, zero litości.'),
  pamiatka('ciuchcia-mini', 'Ciuchcia z mosiądzu', 240, 'Jedyna, która jeszcze się nie spóźniła.'),
  pamiatka('totem', 'Totem przodków', 320, 'Górny to dziadek. Widać po minie.'),

  // --- Luksusy, czyli rzeczy, których nikt nie potrzebuje ---
  luksus('powietrze', 'Powietrze z gór w puszce', 5200, 5, 'Skład: nic, ale jakie.'),
  luksus('mikrofon-zloty', 'Złoty mikrofon', 8800, 6, 'Fałszuje w dwudziestu czterech karatach.'),
  luksus('zloty-paczek', 'Pączek ze złota', 14_000, 7, 'Dentysta przesyła wyrazy wdzięczności.'),
  luksus('butelka-statek', 'Jacht w butelce', 22_000, 9, 'Jedyny, za który nie płaci się w porcie.'),
  luksus('skrzypce', 'Skrzypce Stradivariusza Młodszego', 38_000, 11, 'Starszy robił lepsze. Młodszy tańsze.'),
  luksus('klucz-miasta', 'Klucz do miasta', 52_000, 12, 'Miasto wymieniło zamki.'),
  luksus('czarna-karta', 'Czarna karta', 66_000, 13, 'Terminal kłania się przed zapłatą.'),
  luksus('malpa', 'Obrazek z małpą z internetu', 69_000, 13, 'Każdy może zrobić zrzut ekranu. Nikt nie chce.'),
  luksus('perla-gigant', 'Perła jak pączek', 82_000, 15, 'Małż zmienił nazwisko i wyjechał.'),
  luksus('sztabka', 'Sztabka złota', 99_000, 15, 'Najdroższy przycisk do papieru.'),
  luksus('obraz', 'Dama z borsukiem', 118_000, 16, 'Łasiczka była tego dnia zajęta.'),
  luksus('meteoryt', 'Meteoryt', 160_000, 18, 'Przyleciał sam, faktura przyszła osobno.'),
  luksus('berlo', 'Berło', 210_000, 19, 'Dobrze leży w dłoni i w poddanych.'),
  luksus('tron', 'Tron składany', 290_000, 20, 'Królewski majestat w wersji na ryby.'),
  luksus('jamnik-krysztal', 'Jamnik z kryształu', 370_000, 21, 'Nie gryzie, nie szczeka, nie wolno dotykać.'),
  luksus('kometa', 'Kometa w słoiku', 520_000, 22, 'Wietrzyć raz na siedemdziesiąt sześć lat.'),
  luksus('ksiezyc', 'Akt własności Księżyca', 999_000, 24, 'Sąsiadów brak. Atmosfery też.')
]

/** Półki sklepów, które otwarto razem z tą dostawą */
export const NOWE_POLKI: Readonly<Record<string, readonly string[]>> = {
  lemoniada: ['lemoniada-szklanka', 'jablko', 'guma'],
  foodtruck: ['kebab-rollo', 'taco', 'burrito', 'nachos', 'currywurst', 'falafel', 'oranzada'],
  rozek: ['gofr', 'wata', 'lizak', 'nalesniki'],
  czajnik: ['herbata', 'matcha', 'yerba', 'bubbletea', 'mochi', 'termos'],
  kebab: ['kebab-rollo', 'falafel', 'hummus', 'baklawa', 'szakszuka', 'papryczka'],
  kwiaciarnia: ['serduszkomat', 'miod', 'pocztowka'],
  pasieka: ['miod', 'hat:gniazdo', 'outfit:pszczola'],
  wrozka: ['herbata', 'kula-disco', 'totem', 'maszyna-banki'],
  lombard: ['mikrofon-zloty', 'sztabka', 'zegar-kieszonkowy', 'dyplom', 'glosnik', 'aparat', 'wuwuzela', 'jamnik-szkatulka'],
  kawiarnia: ['kawa', 'croissant', 'makaroniki', 'tiramisu', 'matcha', 'bubbletea', 'kubek-szef'],
  ropucha: ['hotdog', 'energetyk', 'izotonik', 'zelki', 'czekolada', 'kefir', 'kanister', 'powerbank', 'pocztowka'],
  piekarnia: ['obwarzanek', 'bagietka', 'croissant', 'chleb-smalec', 'zurek', 'knedle'],
  paczkarnia: ['paczek', 'kakao', 'churros', 'zloty-paczek'],
  serwistel: ['telefon', 'powerbank', 'latarka-uv', 'dron', 'glosnik', 'echosonda'],
  sushi: ['sushi-zestaw', 'ramen', 'onigiri', 'mochi', 'matcha', 'fugu'],
  biuropodrozy: ['walizka-kolka', 'pocztowka', 'globus', 'wieza-mini', 'muszla-szum', 'kolo-flaming', 'pletwy', 'polisa', 'aparat'],
  hostel: ['chinczyk', 'kefir', 'namiot', 'sandaly'],
  pub: ['piwo', 'fishchips', 'ogorek', 'sledz', 'woda-ogorki', 'wuwuzela'],
  ogrodniczy: ['krasnal', 'kalosze', 'taczka', 'chwytak', 'robaki', 'lina', 'arbuz', 'maszyna-banki'],
  silownia: ['izotonik', 'banan', 'rolki', 'kolce'],
  pensjonat: ['rosol', 'nalewka', 'kakao', 'termos', 'pocztowka'],
  schronisko: ['herbata', 'czekolada', 'placki', 'ciupaga', 'raki', 'termos', 'namiot', 'dzwonek-owcy'],
  winiarnia: ['wino', 'ser', 'slimaki', 'fondue', 'szampan-butelka'],
  browar: ['piwo', 'kielbasa', 'gulasz', 'indyk'],
  radio: ['megafon', 'glosnik', 'mikrofon-zloty'],
  dyskoteka: ['koktajl', 'kula-disco', 'armatka-piana', 'glasses:gwiazdy'],
  bank: ['sztabka', 'czarna-karta', 'armatka-kasa', 'polisa'],
  hotelmiejski: ['koktajl', 'stek', 'szampan-butelka', 'klucz-miasta'],
  kasyno: ['szampan-butelka', 'zloty-burger', 'armatka-kasa', 'malpa'],
  kosmodrom: ['buty-odrzutowe', 'teleskop', 'meteoryt', 'kometa', 'ksiezyc']
}

/** Co z tej dostawy trafiło do sklepów, które stały tu już wcześniej */
export const DOSTAWA: Readonly<Record<string, readonly string[]>> = {
  kram: ['jablko', 'udko-mamuta', 'pochodnia', 'sandaly', 'worek-ziemniaki', 'apteczka'],
  'targ-krainy': ['jagody', 'mleko', 'oscypek', 'kielbasa', 'szaszlyk', 'langosz', 'tadzin', 'taczka'],
  'kiosk-stacja': ['obwarzanek', 'guma', 'hotdog', 'apteczka', 'parasol-groszki', 'gwizdek', 'bilet-stary', 'notes'],
  elektronika: ['latarka-uv', 'czolowka-gornika', 'megafon', 'dron', 'aparat', 'glosnik'],
  cukiernia: ['tort', 'baklawa', 'makaroniki', 'czekolada'],
  sportowy: ['kalosze', 'raki', 'pletwy', 'silniczek', 'namiot', 'lina', 'robaki', 'echosonda', 'rolki', 'gwizdek'],
  zabawki: [
    'serpentyny',
    'zimne-ognie',
    'petarda',
    'swieca-dymna',
    'lampion',
    'trabka-imprezowa',
    'poduszka',
    'kurczak',
    'pistolet-wodny',
    'serduszkomat',
    'maszyna-banki',
    'jojo',
    'kostka',
    'jednorozec',
    'dinozaur',
    'dywan'
  ],
  obuwniczy: ['kalosze', 'sandaly', 'raki', 'rolki', 'buty-odrzutowe'],
  ksiegarnia: ['notes', 'encyklopedia', 'globus', 'pocztowka', 'dyplom'],
  optyk: ['luneta', 'teleskop'],
  muzyczny: ['wuwuzela', 'glosnik', 'skrzypce', 'mikrofon-zloty'],
  magazyn: ['pulpety', 'lampa-naftowa', 'lodowka-turystyczna', 'neodym'],
  pamiatki: [
    'pocztowka',
    'muszla-szum',
    'dzwonek-owcy',
    'matrioszka',
    'wieza-mini',
    'ciupaga',
    'koziolki',
    'jamnik-szkatulka',
    'smok-fontanna',
    'ryba-spiewa',
    'ciuchcia-mini',
    'totem'
  ],
  delikatesy: ['ostrygi', 'wagyu', 'kaczka-pekinska', 'powietrze', 'butelka-statek'],
  'jubiler-lux': ['perla-gigant', 'berlo', 'jamnik-krysztal', 'tron', 'obraz'],
  sklepik: ['mleko', 'kefir', 'oranzada', 'jablko', 'banan', 'lampa-naftowa', 'worek-ziemniaki', 'kiszony-sledz'],
  lodziarnia: ['gofr', 'wata'],
  barmleczny: ['nalesniki', 'golabki', 'barszcz', 'rosol', 'bigos', 'schabowy', 'placki'],
  burgerownia: ['frytki', 'nachos', 'stek'],
  pizzeria: ['spaghetti', 'tiramisu', 'wino'],
  stacjapaliw: ['hotdog', 'izotonik', 'kalosze', 'apteczka'],
  dyskont: ['ananas', 'arbuz', 'zelki', 'ser', 'sledz', 'termos', 'chwytak', 'jednorozec', 'kiszony-sledz'],
  supermarket: [
    'sajgonki',
    'dimsum',
    'padthai',
    'curry',
    'samosa',
    'chinczyk',
    'yerba',
    'paella',
    'tort',
    'wykrywacz',
    'lodowka-turystyczna'
  ],
  galeria: ['popcorn', 'bubbletea', 'walizka-kolka', 'parasol-groszki', 'aparat']
}
