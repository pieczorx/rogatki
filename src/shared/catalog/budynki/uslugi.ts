import type {BuildingType, Shelf} from '../buildings.ts'

type Extra = Partial<Pick<BuildingType, 'mood' | 'visitors' | 'materials'>>
/** Usługa żyje z mieszkańców miasta, więc zawsze ma kogoś na etacie */
const u = (
  id: string,
  name: string,
  shelf: Shelf,
  size: number,
  price: number,
  level: number,
  jobs: number,
  joke: string,
  o: Extra = {}
): BuildingType => ({id, name, group: 'uslugi', shelf, size, price, level, jobs, ...o, joke})

/** Nocleg żyje z turystów, a tych przywozi kolej */
const nocleg = (
  id: string,
  name: string,
  size: number,
  price: number,
  level: number,
  jobs: number,
  visitors: number,
  joke: string,
  o: Extra = {}
): BuildingType => ({id, name, group: 'kurort', size, price, level, jobs, visitors, ...o, joke})

/** Usługi od straganu z lemoniadą do kosmodromu */
export const USLUGI: readonly BuildingType[] = [
  u('lemoniada', 'Stoisko z lemoniadą', 'handel', 1, 45, 1, 1, 'Pierwszy biznes w życiu. Inwestorem jest mama.', {mood: 0.01}),
  u('paczkomat', 'Paczkomat InKąt', 'handel', 1, 220, 1, 1, 'Skrytka dla niskich jest zawsze na samej górze.', {mood: 0.01}),
  u('foodtruck', 'Food truck', 'handel', 1, 520, 1, 2, 'Restauracja, która w razie kontroli odjeżdża.', {visitors: 2, mood: 0.02}),
  u('rozek', 'Budka w kształcie loda', 'handel', 1, 600, 1, 2, 'Budynek się nie topi. Marża też nie.', {visitors: 3, mood: 0.03}),
  u('kwiaciarnia', 'Kwiaciarnia', 'handel', 1, 640, 2, 2, 'Ósmego marca pracują tu nawet kwiaty.', {mood: 0.05}),
  u('kebab', 'Kebab U Zbycha', 'handel', 1, 690, 2, 3, 'Sos mieszany. Klientela też.', {visitors: 3, mood: 0.02}),
  u('pasieka', 'Pasieka', 'handel', 1, 740, 2, 1, 'Pięćdziesiąt tysięcy etatów, a płacisz za jeden.', {mood: 0.04}),
  u('wrozka', 'Wróżka Sylwetta', 'rozrywka', 1, 790, 2, 1, 'Tej recenzji też się spodziewała.', {visitors: 3, mood: 0.01}),
  u('kantor', 'Kantor', 'handel', 1, 920, 2, 2, 'Kurs jest dobry. Dla kantoru.', {mood: 0.01}),
  u('lombard', 'Lombard', 'handel', 1, 980, 2, 2, 'Skup, sprzedaż i cisza przy ladzie.', {mood: 0.01}),
  u('pralnia', 'Pralnia na żetony', 'handel', 1, 1050, 2, 2, 'Oddaje obie skarpetki. Niekoniecznie z jednej pary.', {mood: 0.02}),
  u('kawiarnia', 'Kawiarnia', 'handel', 1, 1150, 2, 4, 'Jedna kawa, osiem godzin i hasło do sieci.', {visitors: 3, mood: 0.05}),
  u('ropucha', 'Ropucha 24', 'handel', 1, 1250, 3, 3, 'Następna stoi za rogiem. I za następnym też.', {mood: 0.04}),
  u('piekarnia', 'Piekarnia', 'handel', 1, 1350, 3, 5, 'O czwartej rano pachnie. O dziewiątej już nie ma czym.', {visitors: 2, mood: 0.06}),
  u('paczkarnia', 'Pączkarnia', 'handel', 1, 1450, 3, 4, 'Tłusty czwartek obowiązuje tu od poniedziałku.', {visitors: 4, mood: 0.04}),
  u('barber', 'Barber', 'handel', 1, 1550, 3, 3, 'Dawniej fryzjer. Teraz z deską surfingową i dwa razy drożej.', {mood: 0.02}),
  u('tatuaz', 'Studio tatuażu', 'rozrywka', 1, 1650, 3, 2, 'Chińskie znaki znaczą „rosół z makaronem”.', {visitors: 2, mood: 0.01}),
  u('serwistel', 'Serwis telefonów', 'technika', 1, 1750, 3, 2, 'Zbita szybka na poczekaniu. Czekają głównie części.', {mood: 0.02}),
  u('sushi', 'Sushi Suseł', 'handel', 1, 1950, 4, 4, 'Ryba świeża, bo zjeżdża prosto z pociągu.', {visitors: 4, mood: 0.04}),
  u('bania', 'Ruska bania', 'zdrowie', 1, 2050, 4, 2, 'Najpierw gorąco, potem lodowato, na końcu wszystko jedno.', {
    visitors: 5,
    mood: 0.03
  }),
  u('biuropodrozy', 'Biuro podróży', 'handel', 1, 2150, 4, 3, 'Ostatnie miejsca do Egiptu wiszą od marca.', {visitors: 2, mood: 0.02}),
  nocleg('hostel', 'Hostel', 1, 2300, 4, 3, 10, 'Osiem łóżek, jedno gniazdko i siedem ładowarek.'),
  u('pub', 'Pub Pod Semaforem', 'rozrywka', 1, 2450, 4, 5, 'Ostatnia kolejka odjeżdża o drugiej.', {visitors: 5, mood: 0.03}),
  u('ogrodniczy', 'Sklep ogrodniczy', 'handel', 2, 2600, 4, 6, 'Wchodzisz po ziemię, wychodzisz z krasnalem.', {mood: 0.07}),
  u('lichwiarz', 'Chwilówka Uśmiech', 'handel', 1, 2750, 4, 2, 'Raty na dwa pokolenia. Uśmiech w cenie.', {mood: 0.01}),
  u('karaoke', 'Karaoke', 'rozrywka', 1, 2950, 5, 4, 'Każdy dostaje brawa, żeby już zszedł ze sceny.', {visitors: 7, mood: 0.02}),
  u('escape', 'Escape room', 'rozrywka', 1, 3200, 5, 3, 'Godzina na wyjście. Rekord to dwa dni i straż pożarna.', {
    visitors: 7,
    mood: 0.03
  }),
  u('salongier', 'Salon gier', 'rozrywka', 1, 3600, 5, 3, 'Żetony po złotówce, honor bezcenny.', {visitors: 8, mood: 0.04}),
  u('czajnik', 'Wieża ciśnień Czajnik', 'technika', 1, 3900, 5, 2, 'Gwiżdże punktualnie, w przeciwieństwie do kolei.', {
    visitors: 4,
    mood: 0.09
  }),
  nocleg('motel', 'Motel', 2, 4300, 5, 5, 20, 'Widok na parking z każdego pokoju. Gwarantowany.'),
  u('wysypisko', 'Wysypisko z mewami', 'technika', 2, 4500, 5, 8, 'Mewy szukały morza i znalazły coś lepszego.', {mood: 0.02}),
  u('silownia', 'Siłownia', 'zdrowie', 2, 4900, 5, 6, 'Karnet na rok, obecność do piętnastego stycznia.', {visitors: 6, mood: 0.08}),
  u('drukarnia', 'Drukarnia', 'technika', 2, 5300, 6, 14, 'Rozkłady drukują ołówkiem, dla bezpieczeństwa.', {mood: 0.04}),
  nocleg('pensjonat', 'Pensjonat U Haliny', 2, 5700, 6, 6, 26, 'Cisza nocna od osiemnastej. Halina słyszy wszystko.', {mood: 0.04}),
  nocleg('schronisko', 'Schronisko górskie', 2, 6300, 6, 6, 30, 'Podłoga za dwadzieścia złotych, herbata za trzydzieści.', {mood: 0.04}),
  nocleg('glamping', 'Glamping', 2, 7100, 6, 6, 32, 'Namiot, ale przepraszają za brak żyrandola.', {mood: 0.03}),
  u('winiarnia', 'Winiarnia', 'handel', 2, 7700, 7, 10, 'Nuty dębu, wiśni i nieodebranego telefonu z pracy.', {visitors: 14, mood: 0.09}),
  u('minigolf', 'Minigolf', 'rozrywka', 2, 8300, 7, 4, 'Dołek numer siedem przejechał pociąg.', {visitors: 16, mood: 0.12}),
  u('spa', 'Spa Święty Spokój', 'zdrowie', 2, 9000, 7, 12, 'Ogórki na oczach są, bo rachunek leży obok.', {visitors: 16, mood: 0.12}),
  u('kregielnia', 'Kręgielnia', 'rozrywka', 2, 9800, 7, 10, 'Buty pamiętają trzy tysiące stóp.', {visitors: 18, mood: 0.1}),
  u('radio', 'Radio Szlaban FM', 'technika', 2, 11800, 8, 14, 'Trzy piosenki na krzyż i korek na przejeździe.', {visitors: 4, mood: 0.1}),
  u('browar', 'Browar', 'handel', 2, 13200, 8, 24, 'Degustacja trwa od założenia firmy.', {visitors: 16, mood: 0.1}),
  u('nagrania', 'Studio nagrań', 'rozrywka', 1, 15000, 8, 5, 'Tu powstał przebój lata. Nie wiadomo, czyjego.', {visitors: 5, mood: 0.05}),
  u('biogazownia', 'Biogazownia', 'technika', 2, 17500, 9, 10, 'Prąd z bigosu. Sąsiedzi wiedzą, kiedy dostawa.', {mood: 0.06}),
  u('dyskoteka', 'Dyskoteka Manekin', 'rozrywka', 2, 19500, 9, 14, 'Selekcja przy drzwiach. Dresy muszą być wyjściowe.', {
    visitors: 30,
    mood: 0.07
  }),
  u('gokarty', 'Tor gokartowy', 'rozrywka', 3, 24000, 10, 14, 'Prawo jazdy niepotrzebne. Widać.', {visitors: 40, mood: 0.12}),
  u('farmawiatrowa', 'Elektrownia wiatrowa', 'technika', 3, 34000, 11, 8, 'Wieje, więc zarabia. Nie wieje, więc jest ładnie.', {
    mood: 0.15,
    materials: {stal: 200, bale: 60}
  }),
  u('bank', 'Bank', 'handel', 2, 47000, 12, 40, 'Pożyczy parasol, póki nie pada.', {mood: 0.04, materials: {marmur: 250, stal: 60}}),
  u('serwerownia', 'Serwerownia', 'technika', 2, 66000, 13, 18, 'Tu mieszka internet. Wentylatory mają własne wentylatory.', {
    mood: 0.05,
    materials: {stal: 300, szklo: 150}
  }),
  nocleg('hotelmiejski', 'Hotel Gwiazda i Pół', 2, 125000, 15, 90, 160, 'Trzy i pół gwiazdki. Połówkę oddali do naprawy.', {
    materials: {marmur: 300, szklo: 200, meble: 80}
  }),
  u('telewizja', 'Telewizja', 'technika', 3, 220000, 17, 140, 'Trzy kanały, w tym jeden z planszą.', {
    visitors: 30,
    mood: 0.12,
    materials: {szklo: 500, stal: 400}
  }),
  u('wiezasloneczna', 'Słoneczna wieża', 'technika', 3, 390000, 18, 30, 'Trzysta luster i jeden bardzo opalony dozorca.', {
    visitors: 12,
    mood: 0.2,
    materials: {szklo: 900, stal: 500, sol: 300}
  }),
  u('kasyno', 'Kasyno', 'rozrywka', 3, 920000, 20, 180, 'Kasyno zawsze wygrywa, a teraz to twoje kasyno.', {
    visitors: 120,
    mood: 0.08,
    materials: {marmur: 900, szklo: 600, bizuteria: 150}
  }),
  u('atomowka', 'Elektrownia atomowa', 'technika', 3, 2_400_000, 23, 260, 'Bezpieczna. Dozorca świeci dopiero od wtorku.', {
    mood: 0.1,
    materials: {stal: 1800, marmur: 900, obsydian: 300}
  }),
  u('kosmodrom', 'Kosmodrom', 'technika', 3, 7_500_000, 27, 320, 'Start opóźniony o dziesięć minut. Lot na Marsa trwa trochę dłużej.', {
    visitors: 150,
    mood: 0.25,
    materials: {stal: 3000, szklo: 1500, lod: 900}
  })
]
