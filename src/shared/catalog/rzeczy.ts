import {type Msg, msg} from '../i18n/tlumacz.ts'
import {GEAR_PRICE} from '../balance.ts'
import type {BiomeId} from '../biomy.ts'
import {
  type AnimalLook,
  type GearId,
  GEARS,
  GLASSES,
  type GlassesId,
  type HatId,
  HATS,
  isHuman,
  type Look,
  type OutfitId,
  OUTFITS
} from '../characters.ts'
import {type HumanLook, putOn, SLOTS, type Wear} from '../ludzie.ts'
import {garment, GARMENT_LIST, type Garment, WIESZAKI} from './ubrania.ts'
import {DOSTAWA, NOWE_POLKI, NOWE_RZECZY} from './rzeczy-nowe.ts'

/** Co leży w sklepach. Ubrania mają `id` postaci `hat:korona`, żeby szafa wiedziała, gdzie je powiesić. */
export type ItemKind = 'ubranie' | 'jedzenie' | 'sprzet' | 'pamiatka' | 'luksus' | 'zabawka' | 'pojazd'

/** Co da się w sobie poprawić: bieg, zasięg rąk, branie ryb, nauka, plecak, wzrok, światło latarki, głos, pływanie, bieg w słotę i to, jak długo trzyma jedzenie */
export type Trait = 'bieg' | 'rece' | 'branie' | 'nauka' | 'worek' | 'wzrok' | 'swiatlo' | 'glos' | 'plywanie' | 'slota' | 'sytosc'

export interface ItemType {
  id: string
  name: string
  kind: ItemKind
  price: number
  level?: number
  /** Kupisz tylko w sklepie stojącym w tej krainie */
  biome?: BiomeId
  /** Znika po użyciu */
  once?: boolean
  /** Używa się wiele razy, ale najwyżej raz na tyle sekund */
  co?: number
  /** Zużywa się samo, gdy przyjdzie pora: nie ma czego naciskać */
  sama?: boolean
  /** Co z tego jest, w kilku słowach; bez tego zostaje sam żart */
  what?: string
  /** Działa przez chwilę po użyciu: `k` to mnożnik, `s` sekundy */
  buff?: {trait: Trait; k: number; s: number}
  /** Działa samo, dopóki się to ma: mnożnik, a w plecaku liczba sztuk */
  perk?: {trait: Trait; k: number}
  /** Można się tym chwalić: krąży nad głową i widzą to wszyscy */
  show?: boolean
  joke: string
}

type Extra = Omit<ItemType, 'id' | 'name' | 'kind' | 'price' | 'joke'>

const hat = (id: HatId, price: number, joke: string, o: Extra = {}): ItemType => ({
  id: `hat:${id}`,
  name: HATS[id],
  kind: 'ubranie',
  price,
  joke,
  ...o
})
const glasses = (id: GlassesId, price: number, joke: string, o: Extra = {}): ItemType => ({
  id: `glasses:${id}`,
  name: GLASSES[id],
  kind: 'ubranie',
  price,
  joke,
  ...o
})
const outfit = (id: OutfitId, price: number, joke: string, o: Extra = {}): ItemType => ({
  id: `outfit:${id}`,
  name: OUTFITS[id],
  kind: 'ubranie',
  price,
  joke,
  ...o
})
const gear = (id: GearId, what: string, joke: string): ItemType => ({
  id: `gear:${id}`,
  name: GEARS[id].name,
  kind: 'pojazd',
  price: GEAR_PRICE[id],
  ...(GEARS[id].level && {level: GEARS[id].level}),
  what,
  joke
})
const food = (id: string, name: string, price: number, trait: Trait, k: number, s: number, joke: string, o: Extra = {}): ItemType => ({
  id,
  name,
  kind: 'jedzenie',
  price,
  once: true,
  buff: {trait, k, s},
  joke,
  ...o
})
const souvenir = (biome: BiomeId, name: string, price: number, joke: string): ItemType => ({
  id: `z-${biome}`,
  name,
  kind: 'pamiatka',
  price,
  biome,
  show: true,
  joke
})
const luxury = (id: string, name: string, price: number, level: number, joke: string): ItemType => ({
  id,
  name,
  kind: 'luksus',
  price,
  level,
  show: true,
  joke
})

/** Czego tu nie ma, to nosi się za darmo: podstawowe czapki, okulary i ubrania nie są towarem */
const LIST: readonly ItemType[] = [
  hat('wianek', 60, 'Pszczoły w cenie.'),
  hat('garnek', 80, 'Babcia szuka go od niedzieli.'),
  hat('kucharz', 120, 'Wyższa od umiejętności.'),
  hat('pacholek', 150, 'Kierowcy omijają szerokim łukiem.'),
  hat('goralski', 180, 'Halny go nie zdejmie. Rachunek tak.'),
  hat('mikolaj', 190, 'Ważna cały rok, jeśli się nie wstydzić.'),
  hat('sloik', 220, 'Ogórki własne, wstyd własny.'),
  hat('smiglo', 260, 'Prawie lata. Prawie.'),
  hat('czako', 340, 'Pióropusz z prawdziwego koguta. Kogut nie wie.'),
  hat('pierog', 420, 'Nadziewany dumą.'),
  hat('gniazdo', 480, 'Lokator płaci czynsz w robakach.'),
  hat('kogut', 900, 'Radiowóz jeszcze nie zauważył.', {level: 4}),
  hat('rondo', 1100, 'Pierwszeństwo ma ten na głowie.', {level: 5}),
  hat('semafor', 1400, 'Pokazuje, czy wolno podejść.', {level: 6}),
  hat('cylinder', 2600, 'Królik sprzedawany osobno.', {level: 7}),
  hat('korona', 3900, 'Puszka po szprotkach, ale robota jubilerska.', {level: 9}),

  glasses('drzemka', 90, 'Widać w nich tylko sny.'),
  glasses('kino', 110, 'Świat i tak jest już trójwymiarowy.'),
  glasses('serca', 160, 'Wszystko wygląda lepiej, nawet rozkład.'),
  glasses('opaska', 210, 'Arr. Drugie oko działa.'),
  glasses('lotnik', 320, 'Iskry z komina niestraszne.'),
  glasses('nurek', 380, 'Rurka sięga dokładnie do dna.'),
  glasses('gwiazdy', 640, 'Dyskoteka jest tam, gdzie patrzysz.', {level: 3}),
  glasses('monokl', 3200, 'Jedno szkło w cenie dziesięciu.', {level: 8}),

  outfit('muszka', 90, 'Przysięga, że nie odleci.'),
  outfit('ponczo', 140, 'Koc, który zrobił karierę.'),
  outfit('pizama', 170, 'Do pracy zdalnej i na nocny pociąg.'),
  outfit('sweter', 240, 'Renifery gryzą, wełna też.'),
  outfit('kapok', 280, 'W razie powodzi i nudnych rozmów.'),
  outfit('goralski', 390, 'Pachnie owcą i sukcesem.'),
  outfit('mundur', 750, 'Pociągi stają na baczność.', {level: 4}),
  outfit('pszczola', 820, 'Żądło atrapa, godność też.', {level: 4}),
  outfit('peleryna', 2400, 'Powiewa nawet bez wiatru.', {level: 7}),
  outfit('garnitur', 4800, 'Szyty na miarę portfela.', {level: 8}),
  outfit('lancuch', 7500, 'Zapięcie od krowy, próba od jubilera.', {level: 10}),

  food('kawa', 'Kawa z termosu', 12, 'bieg', 1.35, 60, 'Mocna jak lokomotywa.'),
  food('paczek', 'Pączek z różą', 9, 'nauka', 1.2, 150, 'Lukier wchodzi w kołnierz.'),
  food('pierogi-talerz', 'Pierogi ruskie', 24, 'bieg', 1.15, 300, 'Siedem sztuk i jeden na szczęście.'),
  food('zapiekanka', 'Zapiekanka', 18, 'bieg', 1.25, 120, 'Pół metra szczęścia, ćwierć keczupu.'),
  food('lody', 'Lody trzy gałki', 16, 'rece', 1.5, 180, 'Trzecia gałka zawsze spada.'),
  food('burger', 'Burger Kolejarza', 32, 'bieg', 1.2, 240, 'Wyższy niż rozwarcie szczęki.'),
  food('pizza', 'Pizza z oscypkiem', 36, 'rece', 1.6, 300, 'Włosi prosili, żeby przestać.'),
  food('energetyk', 'Energetyk „Prąd”', 28, 'bieg', 1.55, 30, 'Trzy tysiące woltów w puszce.'),
  food('kremowka', 'Kremówka', 22, 'nauka', 1.4, 180, 'Jedna, no dobrze, trzy.'),
  food('sernik', 'Sernik cioci', 45, 'nauka', 1.6, 300, 'Z rodzynkami. Trudno.'),
  food('kompot', 'Kompot z suszu', 8, 'rece', 1.25, 120, 'Śliwka pilnuje dna.'),
  food('homar', 'Homar w bułce', 520, 'bieg', 1.6, 180, 'Szczypie do ostatniego kęsa.', {level: 6}),
  food('trufle', 'Trufle z budy', 780, 'nauka', 2, 240, 'Dzik wycenił je osobiście.', {level: 8}),
  food('kawior', 'Kawior łyżką', 1200, 'rece', 2.2, 600, 'Słoik mniejszy od rachunku.', {level: 10}),

  {
    id: 'telefon',
    name: 'Telefon',
    kind: 'sprzet',
    price: 900,
    what: 'Znajomi, wiadomości i zakupy z dostawą',
    joke: 'Bateria trzyma dwa dni, jeśli nie włączać.'
  },
  {
    id: 'kanister',
    name: 'Kanister benzyny',
    kind: 'sprzet',
    price: 60,
    once: true,
    what: 'Dla auta, które stanęło',
    joke: 'Dziesięć litrów dumy na poboczu.'
  },
  {
    id: 'powerbank',
    name: 'Powerbank do auta',
    kind: 'sprzet',
    price: 90,
    once: true,
    what: 'Dla auta na prąd',
    joke: 'Waży tyle co pasażer.'
  },
  {
    id: 'butla',
    name: 'Butla wodoru',
    kind: 'sprzet',
    price: 120,
    once: true,
    what: 'Dla auta na wodór',
    joke: 'Nie rzucać. Naprawdę.'
  },
  {
    id: 'latarka',
    name: 'Latarka czołowa',
    kind: 'sprzet',
    price: 70,
    perk: {trait: 'swiatlo', k: 1},
    what: 'Nocą świeci daleko przed siebie',
    joke: 'Ćmy bardzo dziękują.'
  },
  {
    id: 'reflektor',
    name: 'Reflektor z parowozu',
    kind: 'sprzet',
    price: 1600,
    level: 5,
    perk: {trait: 'swiatlo', k: 2},
    what: 'Noc przestaje być problemem',
    joke: 'Parowóz jeździ teraz po omacku.'
  },
  {
    id: 'kompas',
    name: 'Kompas',
    kind: 'sprzet',
    price: 340,
    what: 'Pokazuje drogę do znajomych, do domu i na przystanek',
    joke: 'Północ też zna, ale kogo tam obchodzi północ.'
  },
  {
    id: 'lornetka',
    name: 'Lornetka',
    kind: 'sprzet',
    price: 480,
    perk: {trait: 'wzrok', k: 1.5},
    what: 'Mapa odkrywa się z dalszej odległości',
    joke: 'Sąsiad już pomachał.'
  },
  {
    id: 'wedka',
    name: 'Wędka z karbonu',
    kind: 'sprzet',
    price: 650,
    perk: {trait: 'branie', k: 0.55},
    what: 'Ryby biorą prawie dwa razy szybciej',
    joke: 'Lżejsza od wymówki.'
  },
  {
    id: 'zaneta',
    name: 'Zanęta waniliowa',
    kind: 'sprzet',
    price: 25,
    once: true,
    buff: {trait: 'branie', k: 0.5, s: 300},
    joke: 'Ryby pytają o przepis.'
  },
  {
    id: 'stelaz',
    name: 'Plecak ze stelażem',
    kind: 'sprzet',
    price: 260,
    perk: {trait: 'worek', k: 6},
    what: 'Mieści 6 sztuk towaru więcej',
    joke: 'Trzynaście kieszeni i w żadnej nie ma kluczy.'
  },
  {
    id: 'wozek',
    name: 'Wózek babci',
    kind: 'sprzet',
    price: 1400,
    level: 4,
    perk: {trait: 'worek', k: 14},
    what: 'Mieści 14 sztuk towaru więcej',
    joke: 'W tramwaju ma pierwszeństwo.'
  },
  {
    id: 'trampki',
    name: 'Trampki z bazaru',
    kind: 'sprzet',
    price: 220,
    perk: {trait: 'bieg', k: 1.06},
    what: 'Zawsze trochę szybciej',
    joke: 'Cztery paski, żeby nikt się nie czepiał.'
  },
  {
    id: 'kolce',
    name: 'Buty mistrza',
    kind: 'sprzet',
    price: 2800,
    level: 7,
    perk: {trait: 'bieg', k: 1.14},
    what: 'Zawsze dużo szybciej',
    joke: 'Rekord w biegu na odjeżdżający pociąg.'
  },
  {
    id: 'gasnica',
    name: 'Gaśnica',
    kind: 'sprzet',
    price: 85,
    once: true,
    what: 'Chmura piany przegania krowy, gapiów i gołębie',
    joke: 'Legalizacja ważna do wczoraj.'
  },

  gear('rolki', 'Tylko po równym', 'Hamulec jest. Zwykle to czyjś płot.'),
  gear('deskorolka', 'Tylko po równym', 'Trik nazywa się „karetka”.'),
  gear('hulajnoga', 'Wolno nią startować w wyścigach', 'Zostaw na środku chodnika, jak wszyscy.'),
  gear('kon', 'Nie boi się błota', 'Owsa nie je, za to skrzypi z głodu.'),
  gear('monocykl', 'Szybki na drodze', 'Drugie koło kupisz, gdy dorośniesz.'),
  gear('rower', 'Dużo szybciej na drodze', 'Dzwonek działa lepiej od hamulców.'),
  gear('miejski', 'Wszędzie da się dojechać', 'Pierwsze dwadzieścia minut gratis. Mija zawsze dwudzieste pierwsze.'),
  gear('sanki', 'Szybkie, ale tylko na śniegu', 'Silnik z kosiarki, rozum z domu.'),
  gear('traktorek', 'Zbiera z dwa razy większej okolicy', 'Prawo jazdy: chęci.'),
  gear('tandem', 'Szybki, bo ma cztery pedały', 'Ten z tyłu nigdy nie pedałuje.'),
  gear('riksza', 'Szeroka i dostojna', 'Klient z tyłu zna skrót. Zawsze.'),
  gear('hulajnoga-pro', 'Szybciej, niż wypada w kasku', 'Bije rekordy ciszy i ubezpieczalni.'),
  gear('segway', 'Równy na drodze i na trawie', 'Po lewej ratusz, po prawej rozsądek.'),
  gear('kolarka', 'Na drodze nie do dogonienia, na trawie do dopchania', 'Waży mniej niż paragon.'),
  gear('komarek', 'Szybki, choć brzęczy', 'Dwa takty, z czego jeden na zachętę.'),
  gear('wespa', 'Szybka i ładna', 'Rzymskie wakacje, radomski przegląd.'),
  gear('quad', 'Na polu szybki tak samo jak na drodze', 'Sąsiad już dzwoni po leśniczego.'),
  gear('skuter-sniezny', 'Najszybszy, ale tylko na śniegu', 'Bałwany schodzą z drogi same.'),
  gear('motocykl', 'Najszybszy na dwóch kołach', 'Skóra w komplecie. Twoja.'),

  {id: 'konfetti', name: 'Tuba konfetti', kind: 'zabawka', price: 15, once: true, joke: 'Zamiata ten, kto stoi obok.'},
  {id: 'banki', name: 'Bańki mydlane', kind: 'zabawka', price: 12, once: true, joke: 'Jedna zawsze pęka na nosie.'},
  {id: 'fajerwerk', name: 'Rakieta „Hukowa”', kind: 'zabawka', price: 45, once: true, joke: 'Psy z okolicy złożyły skargę.'},
  {id: 'balon', name: 'Balon w kształcie dzika', kind: 'zabawka', price: 55, show: true, joke: 'Hel robi z niego sopran.'},
  {id: 'kaczka', name: 'Gumowa kaczka', kind: 'zabawka', price: 70, show: true, joke: 'Wysłucha każdego problemu.'},
  {id: 'latawiec', name: 'Latawiec', kind: 'zabawka', price: 95, show: true, joke: 'Trakcja prosi o rozwagę.'},
  {id: 'pluszak', name: 'Pluszowy żubr', kind: 'zabawka', price: 160, show: true, joke: 'Większy od niejednego mieszkania.'},

  {id: 'magnes', name: 'Magnes na lodówkę', kind: 'pamiatka', price: 25, show: true, joke: 'Lodówka sprzedawana osobno.'},
  {id: 'kula', name: 'Śnieżna kula', kind: 'pamiatka', price: 80, show: true, joke: 'W środku zawsze jest styczeń.'},
  {id: 'rogatka', name: 'Mała rogatka', kind: 'pamiatka', price: 140, show: true, joke: 'Też się zamyka w najgorszym momencie.'},
  souvenir('laki', 'Krowa z porcelany', 60, 'Muczy, gdy nikt nie patrzy.'),
  souvenir('puszcza', 'Róg żubra', 120, 'Żubr zgubił go w kartach.'),
  souvenir('bor', 'Szyszka na sznurku', 45, 'Prognoza pogody bez abonamentu.'),
  souvenir('bagna', 'Żaba w kaloszach', 75, 'Kalosze przeciekają do środka.'),
  souvenir('wrzosowiska', 'Miotła wiedźmy', 110, 'Przegląd techniczny ma do marca.'),
  souvenir('lawenda', 'Woreczek lawendy', 50, 'Mole wyprowadzają się same.'),
  souvenir('step', 'Koń na patyku', 90, 'Nie je, nie pije, nie dowozi.'),
  souvenir('sawanna', 'Maska z sawanny', 150, 'Patrzy się pierwsza.'),
  souvenir('pustynia', 'Butelka piasku', 65, 'Zostało jeszcze trochę na miejscu.'),
  souvenir('kanion', 'Kaktus w doniczce', 85, 'Podlewać raz na wnuka.'),
  souvenir('tundra', 'Renifer z rogu', 130, 'Nos świeci tylko w reklamach.'),
  souvenir('tajga', 'Niedźwiadek z drewna', 140, 'Wyrzeźbiony piłą i cierpliwością.'),
  souvenir('lodowiec', 'Pingwin podróżnik', 170, 'Wie, że to nie ten biegun.'),
  souvenir('dzungla', 'Papuga gaduła', 180, 'Zna trzy słowa i żadnego nie wypada.'),
  souvenir('bambus', 'Panda z bambusem', 190, 'Je drugie śniadanie od rana.'),
  souvenir('sakura', 'Kot machający łapą', 160, 'Macha na szczęście albo na taksówkę.'),
  souvenir('wulkan', 'Mały wulkan', 210, 'Drzemie. Zwykle.'),
  souvenir('solnisko', 'Solna lampa', 95, 'Nie lizać. Każdy próbuje.'),
  souvenir('tropiki', 'Kokos z parasolką', 105, 'Urlop w skorupie.'),
  souvenir('jesienny', 'Dynia z uśmiechem', 70, 'Szczerbata, ale szczera.'),

  luxury('zegar-kieszonkowy', 'Zegarek na dewizce', 6500, 5, 'Spóźnia się tyle co ekspres.'),
  luxury('zloty-gwizdek', 'Złoty gwizdek', 12_000, 6, 'Gwiżdże w tonacji E-dur.'),
  luxury('sygnet', 'Sygnet rodowy', 18_000, 8, 'Ród założony w zeszły wtorek.'),
  luxury('zegarek', 'Zegarek „Rolechs”', 28_000, 10, 'Dwa ch, żeby było drożej.'),
  luxury('zloty-ziemniak', 'Złoty ziemniak', 33_000, 10, 'Ugotowany nie był. Na szczęście.'),
  luxury('torebka', 'Torebka mniejsza od paragonu', 45_000, 12, 'Paragon nie wszedł.'),
  luxury('zlota-rogatka', 'Złota rogatka', 75_000, 14, 'Nikt jej nie wyłamie. Szkoda.'),
  luxury('diament', 'Diament „Węgielek”', 90_000, 16, 'Kiedyś jechał w węglarce.'),
  luxury('jajo', 'Jajo Fabrykanta', 140_000, 18, 'W środku mniejsze jajo i faktura.'),
  luxury('korona-prawdziwa', 'Korona, tym razem prawdziwa', 250_000, 20, 'Uwiera, ale tylko z zazdrości innych.'),

  ...NOWE_RZECZY
]

export const ITEM_LIST = LIST
/** Ubranie z katalogu mody jako towar: kupuje się je i wysyła tak samo jak kawę */
const wieszak = ({id, name, price, level, biome, joke}: Garment): ItemType => ({
  id,
  name,
  kind: 'ubranie',
  price,
  ...(level && {level}),
  ...(biome && {biome}),
  joke
})
/** Wszystko, co da się kupić; darmowej skóry mamuta nikt nie sprzedaje */
export const ITEMS: ReadonlyMap<string, ItemType> = new Map(
  [...LIST, ...GARMENT_LIST.filter(g => g.price > 0).map(wieszak)].map(i => [i.id, i])
)

const ids = (...kinds: ItemKind[]): string[] => LIST.filter(i => kinds.includes(i.kind)).map(i => i.id)
const SOUVENIRS = LIST.filter(i => i.biome).map(i => i.id)
const gearsOf = (...list: GearId[]): string[] => list.map(id => `gear:${id}`)

/** Co sprzedaje dany budynek. Klucz to id budynku z katalogu. Pamiątki krain widać tylko w ich krainie. */
const POLKI: Readonly<Record<string, readonly string[]>> = {
  // Wieś: to, bez czego nie da się ruszyć dalej
  kram: [
    'kawa',
    'pierogi-talerz',
    'kompot',
    'latarka',
    'kompas',
    'stelaz',
    'zaneta',
    'konfetti',
    'hat:garnek',
    'hat:wianek',
    'outfit:ponczo'
  ],
  'targ-krainy': ['kompot', 'pierogi-talerz', 'kompas', 'stelaz', 'wozek', 'hat:goralski', 'hat:sloik', 'outfit:goralski', ...SOUVENIRS],
  'kiosk-stacja': ['kawa', 'paczek', 'zapiekanka', 'energetyk', 'kanister', 'powerbank', 'butla', 'latarka', 'kompas', 'magnes'],

  // Miasto: każdy sklep ma coś, czego nie ma obok
  odziezowy: [
    'outfit:muszka',
    'outfit:pizama',
    'outfit:sweter',
    'outfit:kapok',
    'outfit:mundur',
    'outfit:pszczola',
    'outfit:ponczo',
    'trampki'
  ],
  kapelusznik: LIST.filter(i => i.id.startsWith('hat:') && i.id !== 'hat:cylinder' && i.id !== 'hat:korona').map(i => i.id),
  optyk: [...LIST.filter(i => i.id.startsWith('glasses:') && i.id !== 'glasses:monokl').map(i => i.id), 'lornetka', 'latarka'],
  elektronika: ['telefon', 'powerbank', 'latarka', 'reflektor', 'lornetka', 'energetyk'],
  cukiernia: ['paczek', 'kremowka', 'sernik', 'lody', 'kawa'],
  sportowy: ['trampki', 'kolce', 'kompas', 'wedka', 'zaneta', 'stelaz', 'lornetka', 'glasses:nurek', 'outfit:kapok'],
  zabawki: [...ids('zabawka'), 'hat:smiglo', 'glasses:kino', 'outfit:pszczola'],
  obuwniczy: ['trampki', 'kolce'],
  ksiegarnia: ['glasses:drzemka', 'glasses:monokl', 'latarka', 'kawa', 'kula'],
  zoologiczny: ['pluszak', 'kaczka', 'zaneta', 'wedka', 'hat:gniazdo', 'outfit:pszczola'],
  muzyczny: ['konfetti', 'outfit:muszka', 'glasses:gwiazdy', 'hat:czako', 'zloty-gwizdek'],
  magazyn: ['zapiekanka', 'pluszak', 'latarka', 'wozek', 'outfit:pizama', 'glasses:drzemka'],
  pamiatki: ['magnes', 'kula', 'rogatka', ...SOUVENIRS],
  'poczta-paczki': ['telefon', 'magnes', 'wozek', 'gasnica'],

  // Na to trzeba mieć, i na sklep, i na zakupy
  delikatesy: ['homar', 'trufle', 'kawior', 'sernik', 'zloty-ziemniak'],
  zegarmistrz: ['zegar-kieszonkowy', 'zegarek', 'zloty-gwizdek', 'glasses:monokl'],
  'jubiler-lux': ['sygnet', 'zlota-rogatka', 'diament', 'jajo', 'korona-prawdziwa', 'outfit:lancuch', 'hat:korona'],
  'dom-mody': ['outfit:garnitur', 'outfit:peleryna', 'outfit:lancuch', 'hat:cylinder', 'glasses:monokl', 'glasses:gwiazdy', 'torebka'],

  // Salony: tu stoi wszystko, na czym jeździ się samemu. Auta dobiera im `DEALERS` w jazda.ts.
  komis: gearsOf('sanki', 'traktorek', 'komarek'),
  szopa: gearsOf('rolki', 'deskorolka', 'hulajnoga', 'kon', 'rower', 'miejski'),
  gielda: gearsOf('rower', 'riksza', 'komarek'),
  'salon-zimowy': gearsOf('sanki', 'skuter-sniezny', 'quad'),
  'salon-rolniczy': gearsOf('traktorek', 'quad'),
  'salon-klasyk': gearsOf('komarek', 'wespa'),
  'salon-teslunia': gearsOf('hulajnoga-pro', 'segway'),
  jednoslady: LIST.filter(i => i.kind === 'pojazd').map(i => i.id),

  // Budynki z pierwszej wersji też dostają ladę
  sklepik: ['kawa', 'paczek', 'latarka', 'gasnica'],
  zapiekanki: ['zapiekanka', 'kompot'],
  lodziarnia: ['lody'],
  barmleczny: ['pierogi-talerz', 'kompot', 'hat:kucharz'],
  burgerownia: ['burger', 'energetyk'],
  pizzeria: ['pizza', 'kompot'],
  stacjapaliw: ['kanister', 'powerbank', 'butla', 'kawa', 'energetyk', 'gasnica'],
  dyskont: ['kawa', 'pierogi-talerz', 'energetyk', 'stelaz', 'trampki', 'konfetti', 'outfit:pizama'],
  supermarket: ['kawa', 'pizza', 'lody', 'latarka', 'gasnica', 'wozek', 'hat:kucharz', 'hat:mikolaj'],
  galeria: ['telefon', 'trampki', 'kompas', 'lornetka', 'glasses:serca', 'glasses:gwiazdy', 'outfit:sweter', 'hat:rondo', 'hat:semafor']
}

/** Stare półki, sklepy otwarte później, dostawa do starych i to, co wisi na wieszakach */
const TOWAR = [POLKI, NOWE_POLKI, DOSTAWA, WIESZAKI]
export const SHELVES: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  [...new Set(TOWAR.flatMap(t => Object.keys(t)))].map(id => [id, [...new Set(TOWAR.flatMap(t => t[id] ?? []))]])
)

/** Co leży na ladzie w tym miejscu świata */
export const shelfOf = (building: string, biome: BiomeId): ItemType[] =>
  (SHELVES[building] ?? []).map(id => ITEMS.get(id)!).filter(i => !i.biome || i.biome === biome)

// --- Szafa ---

const pieces = (look: Look): string[] =>
  isHuman(look) ? Object.values(look.wear) : [`hat:${look.hat}`, `glasses:${look.glasses}`, `outfit:${look.outfit}`]
/** Nosi się to, co wisi w szafie, i to, co ma każdy: skórę mamuta */
export const wearable = (piece: string, wardrobe: readonly string[]): boolean => wardrobe.includes(piece) || garment(piece)?.price === 0

/** Szafa uzupełniona o to, co się ma na sobie: kto nosił koronę, zanim trafiła do sklepu, ma ją dalej */
export const wardrobeWith = (wardrobe: readonly string[], look: Look): string[] => [
  ...new Set([...wardrobe, ...pieces(look).filter(p => ITEMS.has(p))])
]

/** Szafa po zwierzęciu: kupione rzeczy, to, co było na grzbiecie, i cała reszta, którą zwierzęta nosiły za darmo */
export const wardrobeOfAnimal = (wardrobe: readonly string[], look: AnimalLook): string[] => {
  const free = [
    ...Object.keys(HATS).map(id => `hat:${id}`),
    ...Object.keys(GLASSES).map(id => `glasses:${id}`),
    ...Object.keys(OUTFITS).map(id => `outfit:${id}`)
  ].filter(id => !ITEMS.has(id))
  return [...new Set([...wardrobe, ...pieces(look), ...free])].filter(id => garment(id))
}

/** Przebranie bez rzeczy, za które nikt nie zapłacił: zamiast nich zostaje to, co było */
export function affordableWear(wear: Wear, wardrobe: readonly string[], now: Wear): Wear {
  let out: Wear = {}
  for (const slot of SLOTS) {
    const id = wear[slot]
    // Komu odmówiono koszulki, ten zostaje w skórze, którą miał, a nie goły
    const before = now[slot] ?? (slot === 'tors' || slot === 'nogi' ? now.calosc : undefined)
    const g = garment(id !== undefined && !wearable(id, wardrobe) ? before : id)
    if (g) out = putOn(out, g)
  }
  return out
}

/** Postać w tej jednej nowej rzeczy, do przymierzalni */
export function tryOn(look: HumanLook, item: string): HumanLook {
  const g = garment(item)
  return g ? {...look, wear: putOn(look.wear, g)} : look
}
export const isWear = (item: string): boolean => /^(u|hat|glasses|outfit):/.test(item)
/** Sklep, w którym prawie wszystko się nosi: zamiast lady ma przymierzalnię */
export const isBoutique = (building: string): boolean => {
  const all = SHELVES[building] ?? []
  return all.length > 0 && all.filter(isWear).length / all.length > 0.7
}

// --- Działanie ---

export type Buffs = Partial<Record<Trait, {k: number; until: number}>>

/** Rzeczy, które coś poprawiają, według tego co. Serwer pyta o to przy każdym kroku, a w plecaku bywa ich sto. */
const HELPS = new Map<Trait, {id: string; k: number}[]>()
for (const {id, perk} of LIST) if (perk) HELPS.set(perk.trait, [...(HELPS.get(perk.trait) ?? []), {id, k: perk.k}])

/** Najlepsza z posiadanych rzeczy: dwie pary butów naraz nikomu nie pomogły */
export function perkOf(items: Readonly<Record<string, number>>, trait: Trait): number {
  const start = trait === 'worek' || trait === 'swiatlo' ? 0 : 1
  let best = start
  for (const {id, k} of HELPS.get(trait) ?? []) if (items[id]! > 0) best = trait === 'branie' ? Math.min(best, k) : Math.max(best, k)
  return best
}

/** Mnożnik z rzeczy i z tego, co właśnie zjedzone */
export function traitOf(items: Readonly<Record<string, number>>, buffs: Buffs, trait: Trait, now: number): number {
  const buff = buffs[trait]
  return perkOf(items, trait) * (buff && buff.until > now ? buff.k : 1)
}

const WHAT: Record<Trait, string> = {
  bieg: 'Szybszy bieg',
  rece: 'Dłuższe ręce',
  branie: 'Ryby biorą szybciej',
  nauka: 'Więcej doświadczenia',
  worek: 'Większy plecak',
  wzrok: 'Lepszy wzrok',
  swiatlo: 'Światło',
  glos: 'Donośniejszy głos',
  plywanie: 'Szybsze pływanie',
  slota: 'Pewny krok w słotę',
  sytosc: 'Dłuższe działanie jedzenia'
}
export const traitName = (trait: Trait): string => WHAT[trait]

/** Paliwo na drogę: używa się go przy aucie, a nie z ręki */
export const FUELS: ReadonlySet<string> = new Set(['kanister', 'powerbank', 'butla'])
/** Czy da się tego użyć od razu, w dowolnym miejscu */
export const usable = (i: ItemType): boolean => (i.once === true || i.co !== undefined) && !i.sama && !FUELS.has(i.id)

/** Co daje rzecz, jednym krótkim zdaniem; null, gdy służy tylko do noszenia */
export function whatFor(i: ItemType): Msg | null {
  if (i.what) return i.what
  if (i.buff) {
    const {trait, s} = i.buff
    const co = msg(WHAT[trait])
    if (s < 60) return msg('{co} przez {s} s', {co, s})
    const m = Math.floor(s / 60)
    return s % 60 ? msg('{co} przez {m} min {s} s', {co, m, s: s % 60}) : msg('{co} przez {m} min', {co, m})
  }
  if (i.show) return 'Krąży dookoła głowy, żeby każdy widział'
  return i.once ? 'Dla wszystkich w okolicy' : null
}
