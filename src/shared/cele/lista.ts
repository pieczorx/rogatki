import {STAMP_IDS} from '../album.ts'
import {BIOME_IDS} from '../biomy.ts'
import {GOODS} from '../catalog/types.ts'
import {SIGHT_KINDS} from '../cudanatury.ts'
import {FISH_IDS} from '../fish.ts'
import type {Stat} from '../goals.ts'
import {RODZINY} from '../misje.ts'
import type {CelDalej, Dziedzina} from './typy.ts'

/** Tyle misji jednego rodzaju trzeba, żeby ten rodzaj się liczył */
export const MISJI_Z_RODZAJU = 3
/** Uczelnie z katalogu budynków */
export const UCZELNIE: readonly string[] = ['uniwersytet', 'politechnika']

/**
 * Cele po głównej liście, każdy do zrobienia raz. Gra losuje z nich po trzy i pomija to, co gracz już ma.
 * Nie ma tu nic za zderzenia, mandaty, potrącenia ani cudzą szkodę, i nic, do czego trzeba biletu miesięcznego.
 */
export const CELE: readonly CelDalej[] = [
  // --- Przewozy ---
  {
    id: 'milion-ludzi',
    text: 'Przewieź milion pasażerów',
    hint: 'Liczą się wszyscy od początku. Dłuższe składy i gęstsze kursy zbiorą resztę.',
    stat: 'pasazerowie',
    count: 1_000_000,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'pasazerowie-100k',
    text: 'Przewieź 100 000 pasażerów',
    hint: 'To stutysięczne miasto na wycieczce. Ktoś musi sprzedać im bilety.',
    stat: 'pasazerowie',
    count: 100_000,
    dziedzina: 'kolej'
  },
  {
    id: 'zarobek-50m',
    text: 'Zarób na przewozach 50 milionów',
    hint: 'Bilety i towary razem. Najwięcej płacą za długą drogę.',
    stat: 'zarobek',
    count: 50_000_000,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'zarobek-5m',
    text: 'Zarób na przewozach 5 milionów',
    hint: 'Bilety i towary razem. Najwięcej płacą za długą drogę.',
    stat: 'zarobek',
    count: 5_000_000,
    dziedzina: 'kolej'
  },
  {
    id: 'towary-50k',
    text: 'Przewieź 50 000 sztuk towaru',
    hint: 'Kilka składów towarowych między kopalnią, zakładem i miastem robi to samo, gdy śpisz.',
    stat: 'towary',
    count: 50_000,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'towary-5k',
    text: 'Przewieź 5000 sztuk towaru',
    hint: 'Im większe wagony i szybsza rampa, tym krótszy postój.',
    stat: 'towary',
    count: 5000,
    dziedzina: 'kolej'
  },
  {
    id: 'kazdy-towar',
    text: 'Przewieź każdy towar w grze',
    hint: 'Każdy wagonem, statkiem albo ciężarówką. Towary krain kupisz w kramie w ich krainie.',
    stat: 'rodzaje-towarow',
    count: Object.keys(GOODS).length,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'pelny-kurs',
    text: 'Zrób kurs pełnym składem',
    hint: 'Z każdego przystanku kursu pojazd ma ruszyć bez wolnego miejsca. Od 20 miejsc wzwyż.',
    stat: 'pelne-kursy',
    count: 1,
    dziedzina: 'kolej'
  },
  {
    id: 'pojazd-10m',
    text: 'Zarób 10 milionów jednym pojazdem',
    hint: 'Liczy się jeden pojazd przez całe życie, więc nie sprzedawaj najlepszego.',
    stat: 'zarobek-pojazdu',
    count: 10_000_000,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'pojazd-1m',
    text: 'Zarób milion jednym pojazdem',
    hint: 'Długa trasa, duży skład i maszynista, który nie bierze wolnego.',
    stat: 'zarobek-pojazdu',
    count: 1_000_000,
    dziedzina: 'kolej'
  },

  // --- Sieć ---
  {
    id: 'tory-10k',
    text: 'Połóż 10 000 pól toru',
    hint: 'Kolejowe i tramwajowe razem. Starczyłoby do sąsiedniej planety, gdyby była blisko.',
    stat: 'tory',
    count: 10_000,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'trakcja-10k',
    text: 'Zelektryfikuj 10 000 pól',
    hint: 'Gotowy tor pociągniesz drutem jednym narzędziem. Wróble dziękują za miejsca siedzące.',
    stat: 'trakcja',
    count: 10_000,
    dziedzina: 'kolej',
    duzy: true
  },
  {
    id: 'tunele-50',
    text: 'Przebij 50 tuneli',
    hint: 'Każdy tor przez skałę to tunel. Kret patrzy z uznaniem.',
    stat: 'tunele',
    count: 50,
    dziedzina: 'kolej'
  },
  {
    id: 'mosty-60',
    text: 'Postaw 60 mostów',
    hint: 'Liczą się mosty i wiadukty, także te małe nad strumykiem.',
    stat: 'mosty',
    count: 60,
    dziedzina: 'kolej'
  },
  {
    id: 'stacje-100',
    text: 'Postaw 100 przystanków',
    hint: 'Tramwajowe, autobusowe i przystanie też się liczą.',
    stat: 'stacje',
    count: 100,
    dziedzina: 'miasto',
    duzy: true
  },
  {
    id: 'tramwaje-25',
    text: 'Kup 25 tramwajów',
    hint: 'Miasto, w którym tramwaj nie jedzie zaraz po tramwaju, ma jeszcze zapas.',
    stat: 'tramwaje',
    count: 25,
    dziedzina: 'miasto'
  },
  {
    id: 'wagony-50',
    text: 'Dokup 50 wagonów',
    hint: 'Wagony dokupuje się na przystanku, w panelu pociągu.',
    stat: 'wagony',
    count: 50,
    dziedzina: 'kolej'
  },
  {
    id: 'siec-300',
    text: 'Rozwieś 300 pól sieci trolejbusowej',
    hint: 'Trolejbus to autobus, który nie lubi oddalać się od gniazdka.',
    stat: 'siec',
    count: 300,
    dziedzina: 'miasto',
    level: 3
  },
  {
    id: 'drogi-10k',
    text: 'Zbuduj 10 000 pól dróg',
    hint: 'Węzły i skrzyżowania też się liczą.',
    stat: 'drogi',
    count: 10_000,
    dziedzina: 'miasto',
    duzy: true
  },
  {
    id: 'modele-50',
    text: 'Miej 50 różnych modeli pojazdów',
    hint: 'Liczy się każdy model, który kiedyś był twój. Wagony też.',
    stat: 'modele',
    count: 50,
    dziedzina: 'kolej',
    level: 8
  },

  // --- Trasy ---
  {
    id: 'linia-200',
    text: 'Poprowadź linię na 200 pól',
    hint: 'Dwa przystanki daleko od siebie, maszynista i jeden pełny kurs, żeby dało się go zmierzyć.',
    stat: 'dluga-linia',
    count: 200,
    dziedzina: 'kolej'
  },
  {
    id: 'linia-1000',
    text: 'Poprowadź linię na 1000 pól',
    hint: 'Jeden kurs z końca świata na koniec świata. Bufet pojedzie z przodu, to nie ostygnie.',
    stat: 'dluga-linia',
    count: 1000,
    dziedzina: 'kolej',
    duzy: true,
    po: 'linia-200'
  },
  {
    id: 'ekspres-5',
    text: 'Poprowadź linię przez 5 krain',
    hint: 'Jeden kurs, pięć krain za oknem. Mapa pokazuje, gdzie która leży.',
    stat: 'ekspres',
    count: 5,
    dziedzina: 'wyprawa'
  },
  {
    id: 'ekspres-10',
    text: 'Poprowadź ekspres przez 10 krain',
    hint: 'Od śniegu po palmy, bez przesiadki. Szalik można zostawić w połowie drogi.',
    stat: 'ekspres',
    count: 10,
    dziedzina: 'wyprawa',
    duzy: true,
    po: 'ekspres-5'
  },
  {
    id: 'morze-morze',
    text: 'Poprowadź kolej od morza do morza',
    hint: 'Oba końce jednego kursu mają stać nad morzem, co najmniej 300 pól od siebie.',
    stat: 'morza',
    count: 1,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'lod-palmy',
    text: 'Poprowadź linię od lodu do palm',
    hint: 'Jeden przystanek na lodowcu albo w tundrze, drugi w tropikach, dżungli albo na pustyni.',
    stat: 'lod-palmy',
    count: 1,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'miasta-linii-8',
    text: 'Połącz jedną linią 8 miejscowości',
    hint: 'Konduktor będzie znał wszystkie ciocie po imieniu.',
    stat: 'miasta-linii',
    count: 8,
    dziedzina: 'kolej'
  },

  // --- Węzły i punktualność ---
  {
    id: 'wezel-4',
    text: 'Zbuduj węzeł ze wszystkim',
    hint: 'Pociąg, tramwaj, autobus i prom mają stawać o kilka kroków od siebie.',
    stat: 'wezel',
    count: 4,
    dziedzina: 'miasto',
    duzy: true
  },
  {
    id: 'linie-5',
    text: 'Zatrzymaj 5 linii na jednym przystanku',
    hint: 'Pięć różnych kursów, jeden peron. Megafon poprosi o podwyżkę.',
    stat: 'linie-przystanku',
    count: 5,
    dziedzina: 'miasto'
  },
  {
    id: 'spokoj-60',
    text: 'Przegraj godzinę bez zderzenia',
    hint: 'Co najmniej trzy twoje pojazdy mają być w trasie. Semafory i mijanki zrobią resztę.',
    stat: 'spokoj',
    count: 60,
    dziedzina: 'kolej'
  },
  {
    id: 'gwiazdki-1',
    text: 'Miej linię na trzy gwiazdki',
    hint: 'Gwiazdki są za tłok, zarobek i punktualność. Listę linii widać niżej, w tym panelu.',
    stat: 'gwiazdki',
    count: 1,
    dziedzina: 'kolej'
  },
  {
    id: 'gwiazdki-5',
    text: 'Miej naraz 5 linii na trzy gwiazdki',
    hint: 'Gwiazdki są za tłok, zarobek i punktualność. Tu już trzeba pilnować rozkładu.',
    stat: 'gwiazdki',
    count: 5,
    dziedzina: 'kolej',
    duzy: true,
    po: 'gwiazdki-1'
  },

  // --- Miasto ---
  {
    id: 'budynki-250',
    text: 'Postaw 250 budynków',
    hint: 'Od szopy po wieżowiec. Kurnik też jest budynkiem, spytaj kury.',
    stat: 'budynki',
    count: 250,
    dziedzina: 'miasto',
    duzy: true
  },
  {
    id: 'rodzaje-100',
    text: 'Miej 100 rodzajów budynków',
    hint: 'Liczą się różne budynki, które stoją teraz. Katalog ma ich kilkaset.',
    stat: 'rodzaje-budynkow',
    count: 100,
    dziedzina: 'miasto',
    duzy: true,
    level: 8
  },
  {
    id: 'wiezowce-20',
    text: 'Postaw 20 wieżowców',
    hint: 'Własna stal przyda się bardziej niż winda.',
    stat: 'wiezowce',
    count: 20,
    dziedzina: 'miasto',
    duzy: true,
    level: 10
  },
  {
    id: 'cuda-5',
    text: 'Postaw 5 cudów świata',
    hint: 'Katalog mówi, jakich materiałów brakuje. Pięć cudów to już wycieczka objazdowa.',
    stat: 'cuda',
    count: 5,
    dziedzina: 'miasto',
    duzy: true,
    level: 10
  },
  {
    id: 'turysci-1000',
    text: 'Przywieź 1000 turystów pod własny cud',
    hint: 'Przystanek do 14 pól od twojego cudu świata i pociąg z daleka. Turyści lubią długą drogę.',
    stat: 'turysci',
    count: 1000,
    dziedzina: 'miasto'
  },
  {
    id: 'kurorty-15',
    text: 'Otwórz 15 kurortów',
    hint: 'Leżaki rozkłada się o świcie. Ręcznik rezerwuje miejsce.',
    stat: 'kurorty',
    count: 15,
    dziedzina: 'miasto'
  },
  {
    id: 'czynsz-10m',
    text: 'Zbierz 10 milionów czynszu',
    hint: 'Park, sklep i przystanek pod domem podnoszą czynsz bez remontu.',
    stat: 'czynsz',
    count: 10_000_000,
    dziedzina: 'miasto',
    duzy: true
  },
  {
    id: 'czynsz-1m',
    text: 'Zbierz milion czynszu',
    hint: 'Park, sklep i przystanek pod domem podnoszą czynsz bez remontu.',
    stat: 'czynsz',
    count: 1_000_000,
    dziedzina: 'miasto'
  },
  {
    id: 'burmistrz-10',
    text: 'Zostań burmistrzem 10 miejscowości',
    hint: 'Załóż własne osady albo miej najwięcej tam, gdzie urząd jest wolny.',
    stat: 'miasta',
    count: 10,
    dziedzina: 'miasto',
    duzy: true
  },
  {
    id: 'unie-5',
    text: 'Połącz miejscowości 5 razy',
    hint: 'Gdy granice się zetkną, zgodę daje się w panelu miejscowości.',
    stat: 'unie',
    count: 5,
    dziedzina: 'miasto'
  },
  {
    id: 'miasto-2000',
    text: 'Rozbuduj miasto do 2000 mieszkańców',
    hint: 'Domy, praca i przystanki. Kto przyjedzie i znajdzie wolny dom, zostaje.',
    stat: 'mieszkancy',
    count: 2000,
    dziedzina: 'miasto'
  },
  {
    id: 'metropolia',
    text: 'Zrób z miasta metropolię',
    hint: '8000 mieszkańców w jednej miejscowości. Łączenie sąsiadów też pomaga.',
    stat: 'mieszkancy',
    count: 8000,
    dziedzina: 'miasto',
    duzy: true,
    po: 'miasto-2000'
  },
  {
    id: 'uczelnia',
    text: 'Otwórz własną uczelnię',
    hint: 'Uniwersytet albo Politechnika. Domy przy szkole dają więcej punktów z czynszu.',
    stat: 'uczelnie',
    count: 1,
    dziedzina: 'miasto',
    level: 13
  },

  // --- Wyprawy ---
  {
    id: 'odkryte-1000',
    text: 'Odkryj 1000 kawałków mapy',
    hint: 'Autem i statkiem idzie szybciej, a ze szczytu widać pół okolicy.',
    stat: 'odkryte',
    count: 1000,
    dziedzina: 'wyprawa'
  },
  {
    id: 'szczyty-15',
    text: 'Zdobądź 15 szczytów',
    hint: 'Krzyż albo schronisko na górze znaczy, że to tu. Widok gratis.',
    stat: 'szczyty',
    count: 15,
    dziedzina: 'wyprawa'
  },
  {
    id: 'krainy-20',
    text: 'Odwiedź wszystkie krainy',
    hint: 'Jest ich 20. Nowa kraina przedstawia się sama, gdy tylko w nią wejdziesz.',
    stat: 'krainy',
    count: BIOME_IDS.length,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'krainy-stacje-10',
    text: 'Miej przystanki w 10 krainach',
    hint: 'Jeden przystanek na krainę wystarczy. Pingwin też czasem chce do miasta.',
    stat: 'krainy-stacje',
    count: 10,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'cuda-natury-16',
    text: 'Zobacz wszystkie cuda natury',
    hint: 'Jest ich 16 rodzajów: gejzer, wulkan, rafa i inne. Podejdź tak, żeby było je dobrze widać.',
    stat: 'cuda-natury',
    count: SIGHT_KINDS.length,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'album-pelny',
    text: 'Zapełnij cały album',
    hint: 'Pusty stempel w albumie mówi, gdzie szukać. Te górskie przybijają się same na szczytach.',
    stat: 'stemple',
    count: STAMP_IDS.length,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'ryby-50',
    text: 'Złów 50 ryb',
    hint: 'O zmierzchu biorą inne niż w południe. Kalosz się nie liczy.',
    stat: 'ryby',
    count: 50,
    dziedzina: 'wyprawa'
  },
  {
    id: 'okazy-20',
    text: 'Złów każdy rodzaj połowu',
    hint: 'Ryby z rzeki, jeziora i morza, o każdej porze. Śmieci z dna też mają swoją rubrykę.',
    stat: 'okazy',
    count: FISH_IDS.length,
    dziedzina: 'wyprawa',
    duzy: true
  },
  {
    id: 'znaleziska-250',
    text: 'Znajdź 250 rzeczy',
    hint: 'Co kilka minut rosną nowe, a każda pora roku ma swoje.',
    stat: 'znaleziska',
    count: 250,
    dziedzina: 'wyprawa'
  },
  {
    id: 'grzyby-50',
    text: 'Zbierz 50 grzybów',
    hint: 'Najwięcej rośnie jesienią w lesie. Muchomor też jest grzybem, tylko z charakterem.',
    stat: 'grzyby',
    count: 50,
    dziedzina: 'wyprawa'
  },
  {
    id: 'rejsy-10',
    text: 'Zrób 10 rejsów z gośćmi',
    hint: 'Weź gości na własny statek przy przystani i pokaż im widoki.',
    stat: 'rejsy',
    count: 10,
    dziedzina: 'wyprawa'
  },
  {
    id: 'ucieczki-3',
    text: 'Zgub pościg 3 razy',
    hint: 'Schowaj się, poczekaj, aż syrena ucichnie, i udawaj krzak.',
    stat: 'ucieczki',
    count: 3,
    dziedzina: 'wyprawa'
  },
  {
    id: 'handel-100',
    text: 'Sprzedaj 100 towarów w innych krainach',
    hint: 'Im dalej od domu towaru, tym więcej za niego dają.',
    stat: 'handel',
    count: 100,
    dziedzina: 'wyprawa'
  },

  // --- Ludzie ---
  {
    id: 'misje-50',
    text: 'Zrób 50 misji',
    hint: 'Kto ma wykrzyknik nad głową, ten ma sprawę. Zwykle dziwną.',
    stat: 'misje',
    count: 50,
    dziedzina: 'ludzie'
  },
  {
    id: 'misje-z-kazdej',
    text: 'Zrób po 3 misje z każdego rodzaju',
    hint: 'Rodzajów jest 11, a telefon pokazuje, których jeszcze brakuje.',
    stat: 'trojki',
    count: Object.keys(RODZINY).length,
    dziedzina: 'ludzie',
    duzy: true
  },
  {
    id: 'zlecenia-25',
    text: 'Wykonaj 25 zleceń',
    hint: 'Tablica zleceń wisi na każdym przystanku, a kartki zmieniają się same.',
    stat: 'zlecenia',
    count: 25,
    dziedzina: 'ludzie'
  },
  {
    id: 'uratowani-20',
    text: 'Uratuj 20 kierowców na przejazdach',
    hint: 'Trąb, aż wyłamią szlaban, albo podejdź i krzyknij.',
    stat: 'uratowani',
    count: 20,
    dziedzina: 'ludzie'
  },
  {
    id: 'sensacje-10',
    text: 'Sfotografuj 10 sensacji',
    hint: 'Megafon zapowiada je na minutę wcześniej. Aparat w dłoń i biegiem.',
    stat: 'sensacje',
    count: 10,
    dziedzina: 'ludzie'
  },
  {
    id: 'wyczyny-5',
    text: 'Zrób 5 misji sportowych',
    hint: 'Ludzie w dresach mają wyzwania. Rozgrzewka nie jest obowiązkowa.',
    stat: 'misje:wyczyny',
    count: 5,
    dziedzina: 'ludzie'
  },
  {
    id: 'wyscigi-3',
    text: 'Wygraj 3 wyścigi',
    hint: 'Wyścig ogłasza się przy przystanku. Konkurencja też ma kalosze.',
    stat: 'wygrane',
    count: 3,
    dziedzina: 'ludzie'
  },
  {
    id: 'golebie-50',
    text: 'Przekonaj 50 gołębi, żeby poszły',
    hint: 'Gdy megafon mówi o gołębiach na torach, podejdź i krzyknij.',
    stat: 'golebie',
    count: 50,
    dziedzina: 'ludzie'
  },
  {
    id: 'znajomi-10',
    text: 'Miej 10 znajomych',
    hint: 'Podejdź do kogoś i zaproś. Działa też machanie na drugi peron.',
    stat: 'znajomi',
    count: 10,
    dziedzina: 'ludzie'
  },
  {
    id: 'gminy-3',
    text: 'Wykonaj 3 zamówienia gminy',
    hint: 'Gmina pokazuje dwie miejscowości, a ty puszczasz między nimi kurs. Zamówienia są niżej, w tym panelu.',
    stat: 'gminy',
    count: 3,
    dziedzina: 'ludzie'
  },
  {
    id: 'wyzwania-5',
    text: 'Wygraj 5 wyzwań na czas',
    hint: 'Zegar rusza dopiero wtedy, gdy naciśniesz start.',
    stat: 'wyzwania',
    count: 5,
    dziedzina: 'ludzie'
  },

  // --- Dla dwojga ---
  {
    id: 'wspolna-linia',
    text: 'Puść linię do przystanku znajomego',
    hint: 'Kurs z twojego przystanku na przystanek znajomego. Bilety dzielicie po sąsiedzku.',
    stat: 'wspolne-linie',
    count: 1,
    dziedzina: 'ludzie'
  },
  {
    id: 'wspolna-linia-3',
    text: 'Połącz się liniami z 3 znajomymi',
    hint: 'Trzech znajomych, trzy kursy. Kto pierwszy, ten przynosi ciasto.',
    stat: 'wspolne-linie',
    count: 3,
    dziedzina: 'ludzie',
    duzy: true,
    po: 'wspolna-linia'
  },
  {
    id: 'podwozka-500',
    text: 'Przewieź znajomego 500 pól',
    hint: 'Niech wsiądzie do twojego pojazdu i zostanie na trochę. Okno jest jego.',
    stat: 'podwozka',
    count: 500,
    dziedzina: 'ludzie'
  }
]

const PO_ID = new Map(CELE.map(c => [c.id, c]))
export const celDalej = (id: string): CelDalej | undefined => PO_ID.get(id)

// --- Dokładki: gdy lista się kończy, liczniki rosną dalej ---

interface Dokladka {
  /** `{n}` to liczba, do której trzeba dojść */
  text: string
  hint: string
  dziedzina: Dziedzina
  /** Co najmniej o tyle więcej niż teraz */
  skok: number
}

export const DOKLADKI: Partial<Record<Stat, Dokladka>> = {
  pasazerowie: {
    text: 'Dojedź do {n} pasażerów',
    hint: 'Liczą się wszyscy od początku gry. Więcej miejsc i krótsze przerwy między kursami.',
    dziedzina: 'kolej',
    skok: 1000
  },
  zarobek: {
    text: 'Dojedź do {n:zl} z przewozów',
    hint: 'Liczy się wszystko od początku gry. Najwięcej płacą za długą drogę.',
    dziedzina: 'kolej',
    skok: 100_000
  },
  towary: {
    text: 'Dowieź w sumie {n} sztuk towaru',
    hint: 'Liczy się wszystko od początku gry, każdym pojazdem.',
    dziedzina: 'kolej',
    skok: 500
  },
  czynsz: {
    text: 'Zbierz w sumie {n:zl} czynszu',
    hint: 'Liczy się wszystko od początku gry. Zadbane okolice płacą więcej.',
    dziedzina: 'miasto',
    skok: 100_000
  },
  turysci: {
    text: 'Przywieź {n} turystów pod własne cuda',
    hint: 'Im dalej mieszkają, tym chętniej jadą.',
    dziedzina: 'miasto',
    skok: 500
  },
  odkryte: {
    text: 'Odkryj {n} {n|kawałek|kawałki|kawałków} mapy',
    hint: 'Świat jest większy, niż wygląda z okna pociągu.',
    dziedzina: 'wyprawa',
    skok: 100
  },
  znaleziska: {
    text: 'Znajdź w sumie {n} {n|rzecz|rzeczy|rzeczy}',
    hint: 'Co kilka minut rosną nowe. Kieszenie masz bez dna.',
    dziedzina: 'wyprawa',
    skok: 40
  },
  ryby: {
    text: 'Złów w sumie {n} {n|rybę|ryby|ryb}',
    hint: 'Ryby pamiętają, ale nie chowają urazy.',
    dziedzina: 'wyprawa',
    skok: 15
  },
  handel: {
    text: 'Sprzedaj w innych krainach {n} {n|towar|towary|towarów}',
    hint: 'Im dalej od domu towaru, tym więcej za niego dają.',
    dziedzina: 'wyprawa',
    skok: 50
  },
  misje: {
    text: 'Zrób w sumie {n} {n|misję|misje|misji}',
    hint: 'Ludzie mówią sobie nawzajem, że umiesz słuchać.',
    dziedzina: 'ludzie',
    skok: 10
  },
  zlecenia: {
    text: 'Wykonaj w sumie {n} {n|zlecenie|zlecenia|zleceń}',
    hint: 'Kartki na tablicach zmieniają się same, więc zawsze jest co robić.',
    dziedzina: 'ludzie',
    skok: 8
  },
  uratowani: {
    text: 'Uratuj w sumie {n} {n|kierowcę|kierowców|kierowców}',
    hint: 'Trąb, aż wyłamią szlaban, albo podejdź i krzyknij.',
    dziedzina: 'ludzie',
    skok: 8
  }
}
export const DOKLADKI_STAT = Object.keys(DOKLADKI) as Stat[]
const PRZED = 'dokladka:'
export const idDokladki = (stat: Stat): string => `${PRZED}${stat}`
export const dokladkaZ = (id: string): Dokladka | undefined => (id.startsWith(PRZED) ? DOKLADKI[id.slice(PRZED.length) as Stat] : undefined)

const ROWNE = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
/** Najbliższa okrągła liczba nie mniejsza niż ta */
export function okraglaOd(n: number): number {
  const rzad = 10 ** Math.floor(Math.log10(Math.max(1, n)))
  return Math.round((ROWNE.find(r => r * rzad >= n - 1e-6) ?? 10) * rzad)
}

/** Dokąd ma dojść licznik w następnej dokładce: o jedną czwartą dalej, więc łatwego celu nie da się robić w kółko */
export const iloscDokladki = (stat: Stat, jest: number): number => okraglaOd(Math.max(jest * 1.25, jest + (DOKLADKI[stat]?.skok ?? 1)))
