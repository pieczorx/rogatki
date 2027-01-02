import {AUTOBUSY_MIAST} from './autobusy-miast.ts'
import {AUTOBUSY_POLSKIE, AUTOBUSY_SWIATA, TROLEJBUSY} from './autobusy.ts'
import {CIEZAROWKI} from './ciezarowki.ts'
import {EKSPRESY} from './ekspresy.ts'
import {ludziNa, STATKI} from './statki.ts'
import type {Body, Nose, Pattern, Vehicle, VehicleLook} from './types.ts'
import {WAGONY_NA_TOWAR} from './wagony-na-towar.ts'

type Colors = VehicleLook['colors']

const kolory = (body: string, accent: string, front: string, roof: string): Colors => ({body, accent, front, roof})

const look = (
  body: Body,
  nose: Nose,
  length: number,
  sections: number,
  colors: Colors,
  pattern: Pattern,
  more: Pick<VehicleLook, 'extras' | 'sign'> = {}
): VehicleLook => ({body, nose, length, sections, colors, pattern, ...more})

const zespol = (v: Omit<Vehicle, 'class' | 'cargo'>): Vehicle => ({class: 'zespol', ...v})
const lokomotywa = (v: Omit<Vehicle, 'class' | 'seats' | 'comfort' | 'cargo'>): Vehicle => ({
  class: 'lokomotywa',
  seats: 0,
  comfort: 1,
  ...v
})
const wagon = (v: Omit<Vehicle, 'class' | 'traction' | 'pull' | 'cargo'>): Vehicle => ({class: 'wagon', pull: 0, ...v})
const towarowy = (
  v: Omit<Vehicle, 'class' | 'traction' | 'operator' | 'pull' | 'seats' | 'comfort' | 'cargo'> & {cargo: number}
): Vehicle => ({class: 'towarowy', operator: 'towarowe', pull: 0, seats: 0, comfort: 1, ...v})
const tramwaj = (v: Omit<Vehicle, 'class' | 'traction' | 'operator' | 'pull' | 'cargo'> & {pull?: 0 | 1}): Vehicle => ({
  class: 'tramwaj',
  traction: 'elektryczny',
  pull: 0,
  ...v
})

// --- Malowania używane przez więcej niż jeden pojazd ---

const POLREGIO = kolory('#f3f1ec', '#dc2a1c', '#f08019', '#8a8f94')
const POLREGIO_SZARE = kolory('#c9ccce', '#d8291d', '#f08019', '#5d6166')
const INTERCITY = kolory('#d5d9dd', '#16468c', '#10284f', '#5c636b')
const MAZOWIECKIE = kolory('#f3ead0', '#2e8b3d', '#f4c81c', '#2f6b38')
const ZIELEN_PKP = kolory('#3c6b3f', '#f2c230', '#3c6b3f', '#4a4f4c')
const PARA = kolory('#1d1d20', '#b3261e', '#1d1d20', '#2b2b2f')
const LODZ_DAWNA = kolory('#f1e3c0', '#c1272d', '#c1272d', '#6b5a4a')
const LODZ = kolory('#f6c21a', '#c8202d', '#1d1d1f', '#3b3d41')
const WARSZAWA = kolory('#c8202d', '#f6dc8c', '#c8202d', '#55585c')
const KRAKOW = kolory('#f2f4f6', '#1c5fa8', '#1c5fa8', '#6a7076')
const POZNAN = kolory('#2f8a3e', '#f4d21f', '#2f8a3e', '#4b514d')
const WROCLAW = kolory('#1d4f9c', '#c3c9cf', '#15181d', '#3a4048')
const GDANSK = kolory('#c4242b', '#f3ead6', '#c4242b', '#54575b')
const SLASK = kolory('#d01f26', '#e6e7e8', '#d01f26', '#5a5d61')
const SZCZECIN = kolory('#1c2f63', '#e4e7ea', '#c8232b', '#4d525a')

// 110 km/h to około 7 pól na sekundę, a cena rośnie z miejscami, prędkością i komfortem.
// Dzięki temu żaden droższy pojazd nie jest po prostu gorszy, a pilnuje tego tests/vehicles.test.ts.

const POCZATEK: readonly Vehicle[] = [
  zespol({
    id: 'drezyna',
    name: 'Drezyna Ręczna',
    model: 'drezyna z wahaczem',
    operator: 'muzeum',
    traction: 'reczny',
    level: 1,
    price: 0,
    speed: 5,
    seats: 4,
    pull: 0,
    comfort: 0.7,
    joke: 'Jedyny pojazd na sieci, w którym siłownia jest w cenie biletu.',
    look: look('drezyna', 'plaski', 0.9, 1, kolory('#d9a13b', '#7a4a24', '#d9a13b', '#5b3a1f'), 'gladki', {extras: ['dzwonek']})
  }),
  zespol({
    id: 'kosiarka',
    name: 'Drezyna z Silnikiem od Kosiarki',
    traction: 'spalinowy',
    level: 1,
    price: 210,
    speed: 6.5,
    seats: 7,
    pull: 0,
    comfort: 0.8,
    joke: 'Po drodze kosi nasyp, więc zarządca torów dopłaca uśmiechem.',
    look: look('drezyna', 'plaski', 1.1, 1, kolory('#d9402b', '#2c2c2e', '#f2c230', '#3a3a3c'), 'pas', {extras: ['komin', 'flaga']})
  }),
  zespol({
    id: 'maluch',
    name: 'Maluch na Szynach',
    traction: 'spalinowy',
    level: 2,
    price: 150,
    speed: 8.5,
    seats: 5,
    pull: 0,
    comfort: 0.7,
    joke: 'Cztery osoby, pies i lodówka turystyczna, a kolana jadą osobno.',
    look: look('szynobus', 'oply', 1.3, 1, kolory('#e8d9a0', '#4a4a4a', '#e8d9a0', '#cbbd86'), 'gladki', {extras: ['zderzaki']})
  }),
  zespol({
    id: 'zastepczy',
    name: 'Autobus Zastępczy na Szynach',
    traction: 'spalinowy',
    level: 4,
    price: 1400,
    speed: 8.5,
    seats: 20,
    pull: 0,
    comfort: 0.7,
    joke: 'Zastępuje pociąg, który zastępował autobus, który nie przyjechał.',
    look: look('szynobus', 'plaski', 1.5, 1, kolory('#f4f4f0', '#e0701c', '#2b3a55', '#9a9d9f'), 'pas', {
      extras: ['reklama'],
      sign: 'ZA POCIĄG'
    })
  })
]

const TABOR_POLREGIO: readonly Vehicle[] = [
  zespol({
    id: 'sa103',
    name: 'Partner na Etat',
    model: 'Pesa 214Ma (SA103)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 3,
    price: 1600,
    speed: 10,
    seats: 12,
    pull: 1,
    comfort: 0.9,
    joke: 'Jeden wagon, dwie kabiny i cała szkoła o siódmej rano.',
    look: look('szynobus', 'skosny', 1.7, 1, POLREGIO, 'skos', {extras: ['klimatyzator'], sign: 'Chełm'})
  }),
  zespol({
    id: 'sa109',
    name: 'Regiovan',
    model: 'Kolzam 212M (SA109)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 3,
    price: 2700,
    speed: 9,
    seats: 22,
    pull: 0,
    comfort: 0.85,
    joke: 'Brzmi jak dostawczak i z grubsza tak samo resoruje.',
    look: look('szynobus', 'plaski', 1.4, 2, POLREGIO, 'dol', {sign: 'Nysa'})
  }),
  zespol({
    id: 'sa108',
    name: 'Żelazko',
    model: 'ZNTK Poznań 215M (SA108)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 4,
    price: 3900,
    speed: 9,
    seats: 24,
    pull: 1,
    comfort: 0.9,
    joke: 'Latem grzeje jak każde żelazko, zimą trzeba poprosić.',
    look: look('szynobus', 'szpic', 1.5, 2, POLREGIO, 'skos', {sign: 'Wolsztyn'})
  }),
  zespol({
    id: 'lint27',
    name: 'Krótki Lint',
    model: 'Alstom Coradia LINT 27',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 4,
    price: 3800,
    speed: 10,
    seats: 14,
    pull: 1,
    comfort: 1.2,
    joke: 'Kupiony z drugiej ręki i od razu opóźniony, więc szybko się zadomowił.',
    look: look('szynobus', 'oply', 1.8, 1, POLREGIO_SZARE, 'skos', {extras: ['klimatyzator'], sign: 'Olsztyn'})
  }),
  zespol({
    id: 'sa133',
    name: 'Dwuczłonowa Nadzieja',
    model: 'Pesa 218Mc (SA133)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 5,
    price: 6600,
    speed: 10,
    seats: 25,
    pull: 1,
    comfort: 1,
    joke: 'Cała linia patrzy na zegarek i wierzy, że dziś nie autobus.',
    look: look('szynobus', 'skosny', 1.6, 2, POLREGIO, 'pas', {extras: ['klimatyzator'], sign: 'Jasło'})
  }),
  zespol({
    id: 'sa134',
    name: 'Szynobus Widmo',
    model: 'Pesa 218Md (SA134)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 5,
    price: 8500,
    speed: 10,
    seats: 26,
    pull: 1,
    comfort: 1.1,
    joke: 'Jest w rozkładzie, jest na tablicy, a na peronie jest nadzieja.',
    look: look('szynobus', 'skosny', 1.6, 2, POLREGIO_SZARE, 'fala', {extras: ['klimatyzator'], sign: 'Chojnice'})
  }),
  zespol({
    id: 'en57',
    name: 'Kibelek',
    model: 'Pafawag 5B/6B (EN57)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 5,
    price: 5800,
    speed: 9.5,
    seats: 36,
    pull: 1,
    comfort: 0.75,
    joke: 'Ogrzewanie ma dwa stopnie: Syberia pod oknem i sauna pod siedzeniem.',
    look: look('kibel', 'plaski', 1.6, 3, POLREGIO, 'dwa-pasy', {extras: ['pantograf', 'graffiti'], sign: 'Kutno'})
  }),
  zespol({
    id: 'sa139',
    name: 'Brakujące Ogniwo',
    model: 'Pesa Link (SA139)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 6,
    price: 12_000,
    speed: 10,
    seats: 26,
    pull: 1,
    comfort: 1.3,
    joke: 'Łączy powiaty, o ile akurat nie łączy warsztatu z bocznicą.',
    look: look('szynobus', 'oply', 1.7, 2, POLREGIO, 'fala', {extras: ['klimatyzator'], sign: 'Gorzów'})
  }),
  zespol({
    id: 'en71',
    name: 'Kibelek Czteropak',
    model: 'Pafawag 5Bg/6Bg (EN71)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 6,
    price: 8500,
    speed: 9.5,
    seats: 50,
    pull: 1,
    comfort: 0.7,
    joke: 'O jeden wagon więcej, żeby było gdzie szukać działającej toalety.',
    look: look('kibel', 'plaski', 1.6, 4, POLREGIO_SZARE, 'dwa-pasy', {extras: ['pantograf', 'graffiti'], sign: 'Sucha B.'})
  }),
  zespol({
    id: '14we',
    name: 'Kibelek po Liftingu',
    model: 'Newag 14WE',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 6,
    price: 10_000,
    speed: 9.5,
    seats: 33,
    pull: 1,
    comfort: 1.05,
    joke: 'Nowa twarz, stare stawy i ta sama trasa do Żywca.',
    look: look('zespol-nowy', 'skosny', 1.6, 3, POLREGIO, 'pas', {extras: ['pantograf'], sign: 'Żywiec'})
  }),
  zespol({
    id: 'en57al',
    name: 'Tygrys',
    model: 'ZNTK Mińsk Maz. EN57AL',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 7,
    price: 13_000,
    speed: 10,
    seats: 34,
    pull: 1,
    comfort: 1.1,
    joke: 'Paski ma po to, żeby biletu nikt nie głaskał pod włos.',
    look: look('kibel', 'skosny', 1.6, 3, kolory('#f07d1a', '#1f2f5c', '#f07d1a', '#6f7479'), 'dwa-pasy', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Skierniewice'
    })
  }),
  zespol({
    id: 'ed72',
    name: 'Kibelek Dalekobieżny',
    model: 'Pafawag 5Bs/6Bs (ED72)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 7,
    price: 14_000,
    speed: 9.5,
    seats: 46,
    pull: 1,
    comfort: 0.95,
    joke: 'Miękkie fotele z myślą o trasach, na których zdąży się polubić sąsiadów.',
    look: look('kibel', 'plaski', 1.7, 4, POLREGIO, 'pas', {extras: ['pantograf'], sign: 'Zakopane'})
  }),
  zespol({
    id: 'sa136',
    name: 'Atrybut Cierpliwości',
    model: 'Pesa Atribo (SA136)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 7,
    price: 17_000,
    speed: 10,
    seats: 38,
    pull: 1,
    comfort: 1.15,
    joke: 'Trzy człony, dwie toalety i jedna kartka „nieczynne” krążąca między nimi.',
    look: look('szynobus', 'skosny', 1.6, 3, POLREGIO, 'fala', {extras: ['klimatyzator'], sign: 'Kartuzy'})
  }),
  zespol({
    id: 'sa138',
    name: 'Parawan Ekspres',
    model: 'Newag 221M (SA138)',
    operator: 'polregio',
    traction: 'spalinowy',
    level: 8,
    price: 18_000,
    speed: 10,
    seats: 37,
    pull: 1,
    comfort: 1.2,
    joke: 'Na Hel wiezie sto osób, sto parawanów i dmuchanego flaminga bez biletu.',
    look: look('szynobus', 'oply', 1.7, 3, POLREGIO_SZARE, 'skos', {extras: ['klimatyzator'], sign: 'Hel'})
  }),
  zespol({
    id: 'en96',
    name: 'Elf Kieszonkowy',
    model: 'Pesa 34WE (EN96)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 8,
    price: 18_000,
    speed: 14,
    seats: 22,
    pull: 1,
    comfort: 1.35,
    joke: 'Mały, zwinny i pełny już na drugim przystanku.',
    look: look('zespol-nowy', 'skosny', 1.6, 2, POLREGIO, 'skos', {extras: ['pantograf', 'klimatyzator'], sign: 'Kielce'})
  }),
  zespol({
    id: 'en63a',
    name: 'Impuls Zakupowy',
    model: 'Newag 36WEa (EN63A)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 9,
    price: 32_000,
    speed: 14,
    seats: 30,
    pull: 1,
    comfort: 1.4,
    joke: 'Miał być rozsądny kompromis, ale akurat świecił na wystawie.',
    look: look('zespol-nowy', 'oply', 1.6, 3, POLREGIO_SZARE, 'fala', {extras: ['pantograf', 'klimatyzator'], sign: 'Skarżysko'})
  }),
  zespol({
    id: 'en62a',
    name: 'Elf po Awansie',
    model: 'Pesa ELF 2 21WEa (EN62A)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 10,
    price: 37_000,
    speed: 14,
    seats: 31,
    pull: 1,
    comfort: 1.45,
    joke: 'Dostał dwójkę w nazwie, gniazdka przy fotelach i trudniejsze pytania o Wi-Fi.',
    look: look('zespol-nowy', 'skosny', 1.6, 3, POLREGIO_SZARE, 'skos', {extras: ['pantograf', 'klimatyzator'], sign: 'Rzeszów'})
  }),
  zespol({
    id: 'en63h',
    name: 'Impulsik',
    model: 'Newag 36WEh (EN63H)',
    operator: 'polregio',
    traction: 'hybryda',
    level: 11,
    price: 37_000,
    speed: 14,
    seats: 30,
    pull: 1,
    comfort: 1.5,
    joke: 'Gdy kończą się druty, udaje, że tak miało być, i jedzie dalej.',
    look: look('zespol-nowy', 'oply', 1.6, 3, kolory('#eaf3f6', '#1c86b8', '#12344d', '#5f7480'), 'fala', {
      extras: ['pantograf', 'komin', 'klimatyzator'],
      sign: 'Kołobrzeg'
    })
  }),
  zespol({
    id: 'en76',
    name: 'Elf',
    model: 'Pesa 22WEc (EN76)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 11,
    price: 49_000,
    speed: 14,
    seats: 41,
    pull: 1,
    comfort: 1.35,
    joke: 'Klimatyzację ma magiczną: nikt nie widział, a wszyscy marzną.',
    look: look('zespol-nowy', 'skosny', 1.6, 4, POLREGIO, 'skos', {extras: ['pantograf', 'klimatyzator'], sign: 'Toruń'})
  }),
  zespol({
    id: 'ed78',
    name: 'Impuls Nadmorski',
    model: 'Newag 31WE (ED78)',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 12,
    price: 55_000,
    speed: 14,
    seats: 42,
    pull: 1,
    comfort: 1.4,
    joke: 'Szeroko otwiera drzwi, przy których i tak wszyscy stoją.',
    look: look('zespol-nowy', 'oply', 1.6, 4, kolory('#f2f2ee', '#d8291d', '#23262b', '#7b8086'), 'fala', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Szczecin'
    })
  }),
  lokomotywa({
    id: 'ep07p',
    name: 'Siódemka od Kamieńczyka',
    model: 'EP07P',
    operator: 'polregio',
    traction: 'elektryczny',
    level: 7,
    price: 14_000,
    speed: 10.5,
    pull: 6,
    joke: 'Co weekend pcha się w góry, chociaż kondycję ma już nizinną.',
    look: look('skrzynia', 'plaski', 1.5, 1, POLREGIO, 'dol', {extras: ['pantograf', 'zderzaki'], sign: 'Karkonosze'})
  }),
  wagon({
    id: 'wagon-120a',
    name: 'Wagon Stójcie Państwo',
    model: 'Pafawag 120A',
    operator: 'polregio',
    level: 3,
    price: 1100,
    speed: 10.5,
    seats: 18,
    comfort: 0.8,
    joke: 'Miejsca siedzące są w środku, ale wszyscy wolą przedsionek.',
    look: look('wagon', 'plaski', 1.8, 1, POLREGIO, 'dol', {extras: ['graffiti'], sign: 'Poznań'})
  }),
  wagon({
    id: 'wagon-caferegio',
    name: 'Kawa z Widokiem na Pole',
    model: 'Wagon barowy 113Aa',
    operator: 'polregio',
    level: 5,
    price: 1800,
    speed: 12.5,
    seats: 8,
    comfort: 1.5,
    joke: 'Jajecznica dojeżdża w góry szybciej niż narty.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#f08019', '#dc2a1c', '#f3f1ec', '#8a8f94'), 'okna', {
      extras: ['klimatyzator'],
      sign: 'BAR'
    })
  })
]

const TABOR_INTERCITY: readonly Vehicle[] = [
  zespol({
    id: 'ed74',
    name: 'Bydgostia',
    model: 'Pesa 16WEk (ED74)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 10,
    price: 39_000,
    speed: 14,
    seats: 40,
    pull: 0,
    comfort: 1.3,
    joke: 'Pierwsze fotele uczyły pokory, następne już tylko cierpliwości.',
    look: look('zespol-nowy', 'skosny', 1.7, 4, INTERCITY, 'okna', {extras: ['pantograf', 'klimatyzator'], sign: 'Bydgoszcz'})
  }),
  zespol({
    id: 'ed160',
    name: 'Długi Flirt',
    model: 'Stadler FLIRT 3 (ED160)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 18,
    price: 170_000,
    speed: 14,
    seats: 71,
    pull: 0,
    comfort: 1.7,
    joke: 'Osiem członów, a do gniazdka i tak ustawia się kolejka.',
    look: look('zespol-nowy', 'oply', 1.6, 8, INTERCITY, 'okna', {extras: ['pantograf', 'klimatyzator'], sign: 'Olsztyn'})
  }),
  zespol({
    id: 'ed161',
    name: 'Dart',
    model: 'Pesa Dart (ED161)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 18,
    price: 175_000,
    speed: 14,
    seats: 70,
    pull: 0,
    comfort: 1.75,
    joke: 'Celuje w rozkład jazdy, ale tarcza ciągle się przesuwa.',
    look: look('zespol-nowy', 'szpic', 1.6, 8, INTERCITY, 'skos', {extras: ['pantograf', 'klimatyzator'], sign: 'Białystok'})
  }),
  zespol({
    id: 'ed250',
    name: 'Pędolino',
    model: 'Alstom Pendolino (ED250)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 26,
    price: 420_000,
    speed: 22,
    seats: 80,
    pull: 0,
    comfort: 2,
    joke: 'Tak szybki, że kawa z wózka dogania dopiero w Zawierciu.',
    look: look('szybki', 'szpic', 1.8, 7, kolory('#cfd4d9', '#1a4fa0', '#22304a', '#8b9198'), 'okna', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Gdynia'
    })
  }),
  lokomotywa({
    id: 'eu07',
    name: 'Siódemka',
    model: 'Pafawag 4E (EU07)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 8,
    price: 19_000,
    speed: 10.5,
    pull: 7,
    joke: 'Psuje się wyłącznie tam, gdzie każdy umie ją naprawić.',
    look: look('skrzynia', 'plaski', 1.5, 1, kolory('#3f7a4a', '#a9c08a', '#3f7a4a', '#4a4f4c'), 'dol', {
      extras: ['pantograf', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'ep07',
    name: 'Siódemka w Garniturze',
    model: 'EP07',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 8,
    price: 22_000,
    speed: 11,
    pull: 7,
    joke: 'Nowy lakier na wierzchu, a pod spodem wspomnienia z Bohumina.',
    look: look('skrzynia', 'plaski', 1.5, 1, INTERCITY, 'dol', {extras: ['pantograf', 'zderzaki']})
  }),
  lokomotywa({
    id: 'ep08',
    name: 'Świnka',
    model: 'Pafawag 102E (EP08)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 9,
    price: 29_000,
    speed: 12.5,
    pull: 7,
    joke: 'Pomarańczowa od zawsze, bo wtedy wstyd było jej nie zauważyć.',
    look: look('skrzynia', 'plaski', 1.5, 1, kolory('#ee7a1b', '#f3e6cf', '#ee7a1b', '#5b5f63'), 'pas', {
      extras: ['pantograf', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'sp45',
    name: 'Duży Fiat',
    model: 'Cegielski 301Db (SP45)',
    operator: 'intercity',
    traction: 'spalinowy',
    level: 8,
    price: 23_500,
    speed: 10,
    pull: 8,
    joke: 'Silnik włoski, buda polska, a apetyt na ropę międzynarodowy.',
    look: look('skrzynia', 'skosny', 1.6, 1, kolory('#23694a', '#f3c52c', '#f3c52c', '#5a5f5c'), 'pas', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'su160',
    name: 'Gama',
    model: 'Pesa Gama (SU160)',
    operator: 'intercity',
    traction: 'spalinowy',
    level: 11,
    price: 40_000,
    speed: 12.5,
    pull: 8,
    joke: 'Od basu silnika po sopran hamulców, a do Chełma cały koncert.',
    look: look('maska', 'skosny', 1.6, 1, INTERCITY, 'skos', {extras: ['komin', 'zderzaki', 'klimatyzator']})
  }),
  lokomotywa({
    id: 'ep09',
    name: 'Epoka',
    model: 'Pafawag 104E (EP09)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 12,
    price: 56_000,
    speed: 14,
    pull: 8,
    joke: 'Sto sześćdziesiąt na godzinę i maniery z poprzedniego stulecia.',
    look: look('skrzynia', 'skosny', 1.5, 1, kolory('#f1ece0', '#8f2a35', '#8f2a35', '#5d6166'), 'pas', {
      extras: ['pantograf', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'eu160',
    name: 'Gryf',
    model: 'Newag Griffin (EU160)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 14,
    price: 94_000,
    speed: 14,
    pull: 10,
    joke: 'Pół lew, pół orzeł, a całość stoi pod semaforem w Koluszkach.',
    look: look('skrzynia', 'skosny', 1.6, 1, INTERCITY, 'skos', {extras: ['pantograf', 'zderzaki', 'klimatyzator']})
  }),
  lokomotywa({
    id: 'vectron',
    name: 'Wektor',
    model: 'Siemens Vectron MS (193)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 16,
    price: 122_000,
    speed: 18,
    pull: 10,
    joke: 'Kierunek i zwrot zna na pamięć, a o wartości przypomina faktura.',
    look: look('skrzynia', 'skosny', 1.6, 1, kolory('#eef1f3', '#0fa3a3', '#eef1f3', '#565c64'), 'skos', {
      extras: ['pantograf', 'zderzaki', 'klimatyzator']
    })
  }),
  lokomotywa({
    id: 'eu44',
    name: 'Husarz',
    model: 'Siemens EuroSprinter (EU44)',
    operator: 'intercity',
    traction: 'elektryczny',
    level: 18,
    price: 150_000,
    speed: 20.5,
    pull: 10,
    joke: 'Skrzydła zdjęto na bramce, reszta przeszła kontrolę.',
    look: look('skrzynia', 'skosny', 1.6, 1, kolory('#e7eaee', '#1a3f86', '#1a3f86', '#7a8087'), 'skos', {
      extras: ['pantograf', 'zderzaki', 'klimatyzator']
    })
  }),
  wagon({
    id: 'wagon-111a',
    name: 'Osiem Osób i Sałatka',
    model: 'Pafawag 111A',
    operator: 'intercity',
    level: 5,
    price: 1800,
    speed: 12.5,
    seats: 16,
    comfort: 0.95,
    joke: 'Przedział, w którym kotlet otwiera się zaraz za semaforem.',
    look: look('wagon', 'plaski', 1.8, 1, INTERCITY, 'pas', {sign: 'kl. 2'})
  }),
  wagon({
    id: 'wagon-112a',
    name: 'Firanka Pierwszej Klasy',
    model: 'Pafawag 112A',
    operator: 'intercity',
    level: 6,
    price: 2400,
    speed: 12.5,
    seats: 12,
    comfort: 1.3,
    joke: 'Dopłata obejmuje firankę, popielniczkę z pamiątką i ciszę do Radomia.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#d5d9dd', '#f0b51f', '#10284f', '#5c636b'), 'pas', {sign: 'kl. 1'})
  }),
  wagon({
    id: 'wagon-kuszetka',
    name: 'Kuszetka',
    model: 'Pafawag 110A',
    operator: 'intercity',
    level: 7,
    price: 3400,
    speed: 12.5,
    seats: 12,
    comfort: 1.5,
    joke: 'Sześć półek, jeden chrapiący i pięć osób liczących słupy.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#1c3f7d', '#e3e6ea', '#10284f', '#4d545c'), 'pas', {sign: 'Przemyśl'})
  }),
  wagon({
    id: 'wagon-wars',
    name: 'Schabowy w Biegu',
    model: 'WARS WRmnouz',
    operator: 'intercity',
    level: 8,
    price: 3600,
    speed: 14,
    seats: 7,
    comfort: 2,
    joke: 'Kotlet rozbijany w rytmie szyn słychać trzy wagony dalej.',
    look: look('wagon', 'plaski', 1.9, 1, kolory('#c9252b', '#d5d9dd', '#c9252b', '#5c636b'), 'okna', {
      extras: ['klimatyzator'],
      sign: 'WARS'
    })
  }),
  wagon({
    id: 'wagon-sypialny',
    name: 'Pobudka pod Tczewem',
    model: 'Cegielski 305Ad',
    operator: 'intercity',
    level: 9,
    price: 4000,
    speed: 14,
    seats: 8,
    comfort: 1.9,
    joke: 'Kołdra jak w domu, a budzik ma mundur i puka dwa razy.',
    look: look('wagon', 'plaski', 1.9, 1, kolory('#1a2c57', '#c9ced4', '#1a2c57', '#4d545c'), 'gladki', {
      extras: ['klimatyzator'],
      sign: 'Kołobrzeg'
    })
  }),
  wagon({
    id: 'wagon-154a',
    name: 'Bezprzedziałowiec',
    model: 'Wagon 154A',
    operator: 'intercity',
    level: 10,
    price: 6900,
    speed: 14,
    seats: 16,
    comfort: 1.5,
    joke: 'Ścianek nie ma, więc cały wagon wie, o której Halina wstawia ziemniaki.',
    look: look('wagon', 'plaski', 1.8, 1, INTERCITY, 'okna', {extras: ['klimatyzator'], sign: 'Lublin'})
  }),
  wagon({
    id: 'wagon-152a',
    name: 'Jedynka bez Tłoku',
    model: 'Cegielski 152A',
    operator: 'intercity',
    level: 13,
    price: 9200,
    speed: 20.5,
    seats: 11,
    comfort: 1.9,
    joke: 'Tu nawet opóźnienie podaje się na ciepło i z serwetką.',
    look: look('wagon', 'plaski', 1.9, 1, kolory('#cfd4d9', '#f0b51f', '#14171c', '#8b9198'), 'okna', {
      extras: ['klimatyzator'],
      sign: 'kl. 1'
    })
  })
]

const TABOR_REGIONALNY: readonly Vehicle[] = [
  zespol({
    id: 'sa105',
    name: 'Małe Żelazko',
    model: 'ZNTK Poznań 213M (SA105)',
    operator: 'regionalne',
    traction: 'spalinowy',
    level: 2,
    price: 900,
    speed: 9,
    seats: 11,
    pull: 0,
    comfort: 0.85,
    joke: 'Wyprasuje każdą trasę, na której jeździło pięć osób dziennie.',
    look: look('szynobus', 'szpic', 1.6, 1, kolory('#f4f3ee', '#c8232b', '#f1c21d', '#8d9195'), 'skos', {sign: 'Wągrowiec'})
  }),
  zespol({
    id: 'sa106',
    name: 'Partner',
    model: 'Pesa 214M (SA106)',
    operator: 'regionalne',
    traction: 'spalinowy',
    level: 3,
    price: 2400,
    speed: 10,
    seats: 14,
    pull: 1,
    comfort: 0.95,
    joke: 'Związek na odległość: widuje się go dwa razy dziennie, w weekendy wcale.',
    look: look('szynobus', 'skosny', 1.7, 1, kolory('#e9ecec', '#1aa3b8', '#1aa3b8', '#8d9195'), 'dol', {
      extras: ['klimatyzator'],
      sign: 'Brodnica'
    })
  }),
  zespol({
    id: 'en81',
    name: 'Solista',
    model: 'Pesa 308B (EN81)',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 5,
    price: 3000,
    speed: 11,
    seats: 12,
    pull: 1,
    comfort: 1.1,
    joke: 'Zespół trakcyjny, w którym reszta zespołu nie przyszła na próbę.',
    look: look('szynobus', 'skosny', 1.8, 1, kolory('#f4f3ee', '#d42a2f', '#f1c21d', '#8d9195'), 'fala', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Balice'
    })
  }),
  zespol({
    id: 'en57akm-skm',
    name: 'Kibelek z Jodem',
    model: 'EN57AKM SKM Trójmiasto',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 7,
    price: 12_000,
    speed: 10,
    seats: 35,
    pull: 1,
    comfort: 1.05,
    joke: 'Co kilka minut morze, klify i ktoś z rowerem w drzwiach.',
    look: look('kibel', 'skosny', 1.6, 3, kolory('#f3c613', '#1f3f8f', '#1f3f8f', '#6a6f75'), 'dol', {
      extras: ['pantograf'],
      sign: 'Wejherowo'
    })
  }),
  zespol({
    id: 'lka-flirt',
    name: 'Flirt Łódzki',
    model: 'Stadler FLIRT 3 (L-4268)',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 9,
    price: 26_000,
    speed: 14,
    seats: 24,
    pull: 1,
    comfort: 1.5,
    joke: 'Podrywa się z Widzewa, a do Kutna już planuje wspólne wakacje.',
    look: look('zespol-nowy', 'oply', 1.8, 2, kolory('#c7cbcf', '#d4202a', '#1a1b1e', '#7e8388'), 'skos', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Łódź'
    })
  }),
  zespol({
    id: 'en99',
    name: 'Acatus z Widokiem na Tatry',
    model: 'Pesa Acatus Plus (EN99)',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 9,
    price: 28_000,
    speed: 14,
    seats: 30,
    pull: 1,
    comfort: 1.3,
    joke: 'Widok na Tatry jest w cenie, mgła też.',
    look: look('zespol-nowy', 'skosny', 1.6, 3, kolory('#b9bec3', '#1f5fae', '#17191d', '#6d7278'), 'okna', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Tarnów'
    })
  }),
  zespol({
    id: '35we',
    name: 'Metro na Powietrzu',
    model: 'Newag Impuls 35WE',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 12,
    price: 44_000,
    speed: 11,
    seats: 56,
    pull: 0,
    comfort: 1.3,
    joke: 'Ma sześć członów, a cały peron i tak biegnie do pierwszego.',
    look: look('zespol-nowy', 'oply', 1.5, 6, kolory('#c8202d', '#f3e6c4', '#c8202d', '#65696e'), 'dol', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'S2'
    })
  }),
  zespol({
    id: 'kd-45we',
    name: 'Impuls Karkonoski',
    model: 'Newag Impuls 45WE',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 13,
    price: 81_000,
    speed: 14,
    seats: 51,
    pull: 1,
    comfort: 1.45,
    joke: 'Żółty jak przecena, więc na peronie robi się tłok.',
    look: look('zespol-nowy', 'oply', 1.6, 5, kolory('#f7c81e', '#1c1c1e', '#1c1c1e', '#6d6f72'), 'skos', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Szklarska P.'
    })
  }),
  zespol({
    id: 'km-flirt',
    name: 'Słoneczny Flirt',
    model: 'Stadler FLIRT 3 (ER160)',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 14,
    price: 95_000,
    speed: 14,
    seats: 54,
    pull: 1,
    comfort: 1.5,
    joke: 'Słoneczko na boku, a w środku klimatyzacja z ustawieniem „listopad”.',
    look: look('zespol-nowy', 'oply', 1.6, 5, MAZOWIECKIE, 'fala', {extras: ['pantograf', 'klimatyzator'], sign: 'Radom'})
  }),
  zespol({
    id: 'ks-27web',
    name: 'Elf na Szychcie',
    model: 'Pesa 27WEb (EN75)',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 15,
    price: 91_000,
    speed: 14,
    seats: 62,
    pull: 0,
    comfort: 1.4,
    joke: 'Sześć członów i jeden wspólny cel: usiąść przed Zabrzem.',
    look: look('zespol-nowy', 'skosny', 1.5, 6, kolory('#f2f3f1', '#1d5fae', '#f6c417', '#73787e'), 'skos', {
      extras: ['pantograf', 'klimatyzator'],
      sign: 'Katowice'
    })
  }),
  lokomotywa({
    id: 'eu47',
    name: 'Hetman',
    model: 'Bombardier TRAXX P160 DC (EU47)',
    operator: 'regionalne',
    traction: 'elektryczny',
    level: 13,
    price: 73_000,
    speed: 14,
    pull: 9,
    joke: 'Dowodzi piętrusami i nie znosi, gdy ktoś trzyma drzwi.',
    look: look('skrzynia', 'skosny', 1.6, 1, MAZOWIECKIE, 'fala', {extras: ['pantograf', 'zderzaki']})
  }),
  wagon({
    id: 'wagon-bohun',
    name: 'Bohun',
    model: 'Waggonbau Görlitz Bdhpumn',
    operator: 'regionalne',
    level: 4,
    price: 1700,
    speed: 10.5,
    seats: 26,
    comfort: 0.75,
    joke: 'Na górze widoki, na dole nogi pasażerów z peronu.',
    look: look('wagon-pietrowy', 'plaski', 1.8, 1, kolory('#f2b632', '#e0701c', '#f2b632', '#77726a'), 'dwa-pasy', {
      sign: 'Skierniewice'
    })
  }),
  wagon({
    id: 'wagon-twindexx',
    name: 'Piętrus Dojazdowy',
    model: 'Bombardier Twindexx',
    operator: 'regionalne',
    level: 11,
    price: 9300,
    speed: 14,
    seats: 27,
    comfort: 1.2,
    joke: 'Schody są po to, żeby spóźnieni mieli gdzie dobiec.',
    look: look('wagon-pietrowy', 'plaski', 1.9, 1, MAZOWIECKIE, 'dol', {extras: ['klimatyzator'], sign: 'Dęblin'})
  }),
  wagon({
    id: 'wagon-sundeck',
    name: 'Słoneczne Piętro',
    model: 'Pesa Sundeck',
    operator: 'regionalne',
    level: 12,
    price: 11_000,
    speed: 14,
    seats: 26,
    comfort: 1.3,
    joke: 'Taras bez leżaków, za to z kontrolą biletów.',
    look: look('wagon-pietrowy', 'plaski', 1.9, 1, MAZOWIECKIE, 'fala', {extras: ['klimatyzator'], sign: 'Działdowo'})
  })
]

const LOKOMOTYWY_TOWAROWE: readonly Vehicle[] = [
  lokomotywa({
    id: 'sm03',
    name: 'Pchełka',
    model: 'Fablok Ls150 (SM03)',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 2,
    price: 450,
    speed: 6,
    pull: 3,
    joke: 'Przestawia wagony cztery razy większe od siebie i nie robi z tego sprawy.',
    look: look('maska', 'plaski', 0.95, 1, kolory('#2f8a5e', '#f08a3c', '#2f8a5e', '#4d5450'), 'gladki', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'sm42',
    name: 'Stonka',
    model: 'Fablok Ls800 (SM42)',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 3,
    price: 2200,
    speed: 8,
    pull: 4,
    joke: 'Żółte paski na zielonym ostrzegają ziemniaki w całym powiecie.',
    look: look('maska', 'plaski', 1.3, 1, ZIELEN_PKP, 'dwa-pasy', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'sm48',
    name: 'Tamara',
    model: 'TEM2 (SM48)',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 5,
    price: 5500,
    speed: 9,
    pull: 5,
    joke: 'Nie spieszy się, bo i tak wszyscy na nią czekają.',
    look: look('maska', 'plaski', 1.6, 1, kolory('#2f5f45', '#e8b92c', '#b8322a', '#454a47'), 'pas', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'sm42-6dn',
    name: 'Wodniczka',
    model: 'Pesa SM42-6Dn',
    operator: 'towarowe',
    traction: 'wodor',
    level: 6,
    price: 5700,
    speed: 8,
    pull: 6,
    joke: 'Z komina leci para, więc herbatę można parzyć w biegu.',
    look: look('maska', 'plaski', 1.3, 1, kolory('#eef4f7', '#1f9ed1', '#1f9ed1', '#6f8794'), 'skos', {extras: ['zderzaki'], sign: 'H2'})
  }),
  lokomotywa({
    id: 'et21',
    name: 'Telewizor',
    model: 'Pafawag 3E (ET21)',
    operator: 'towarowe',
    traction: 'elektryczny',
    level: 6,
    price: 12_000,
    speed: 9,
    pull: 8,
    joke: 'Od lat pięćdziesiątych nadaje jeden program: węgiel jedzie nad morze.',
    look: look('skrzynia', 'oply', 1.55, 1, kolory('#2f9e5b', '#f3ead0', '#2f9e5b', '#b9bfc4'), 'pas', {extras: ['pantograf', 'zderzaki']})
  }),
  lokomotywa({
    id: 'st43',
    name: 'Drakula z Krajowej',
    model: 'Electroputere 060DA (ST43)',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 7,
    price: 20_000,
    speed: 9,
    pull: 9,
    joke: 'Pije tylko ropę, ale kierownik na wszelki wypadek nosi czosnek.',
    look: look('skrzynia', 'oply', 1.6, 1, kolory('#a5d8bf', '#23807a', '#23807a', '#75706a'), 'dol', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'st44',
    name: 'Gagarin',
    model: 'M62 (ST44)',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 8,
    price: 27_000,
    speed: 9,
    pull: 10,
    joke: 'Przy rozruchu firanki falują jeszcze w sąsiedniej gminie.',
    look: look('skrzynia', 'skosny', 1.7, 1, kolory('#2f5d3a', '#c8362c', '#c8362c', '#3f4441'), 'pas', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'st40',
    name: 'Nietoperz',
    model: 'Newag 311D (ST40)',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 9,
    price: 33_000,
    speed: 9.5,
    pull: 10,
    joke: 'Po modernizacji wygląda tak groźnie, że szlabany opadają same.',
    look: look('skrzynia', 'szpic', 1.7, 1, kolory('#2a2f36', '#e6b422', '#16181c', '#3b4048'), 'skos', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'et22',
    name: 'Byk',
    model: 'Pafawag 201E (ET22)',
    operator: 'towarowe',
    traction: 'elektryczny',
    level: 10,
    price: 45_000,
    speed: 10.5,
    pull: 10,
    joke: 'Na czerwony semafor reaguje zaskakująco spokojnie.',
    look: look('skrzynia', 'skosny', 1.6, 1, kolory('#4f7f58', '#e8c53a', '#4f7f58', '#474c49'), 'pas', {
      extras: ['pantograf', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'et41',
    name: 'Jamnik',
    model: 'Cegielski 203E (ET41)',
    operator: 'towarowe',
    traction: 'elektryczny',
    level: 11,
    price: 56_000,
    speed: 10.5,
    pull: 11,
    joke: 'Długi, niski i na każdym łuku ogląda własny ogon.',
    look: look('skrzynia', 'plaski', 1.5, 2, kolory('#2f6fae', '#f2c230', '#f2c230', '#4b5158'), 'dol', {
      extras: ['pantograf', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'et42',
    name: 'Dwojaczki',
    model: 'Nowoczerkask 3E (ET42)',
    operator: 'towarowe',
    traction: 'elektryczny',
    level: 11,
    price: 49_000,
    speed: 9,
    pull: 12,
    joke: 'Jedno ciągnie, drugie pcha, a o zasługi kłócą się do samego portu.',
    look: look('skrzynia', 'plaski', 1.55, 2, kolory('#86bd74', '#1f6b57', '#f2bd2c', '#6a6d66'), 'dol', {
      extras: ['pantograf', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'e6act',
    name: 'Stalowy Smok',
    model: 'Newag Dragon (E6ACT)',
    operator: 'towarowe',
    traction: 'elektryczny',
    level: 12,
    price: 59_000,
    speed: 10,
    pull: 12,
    joke: 'Zieje prądem, a zamiast owiec bierze trzy tysiące ton węgla.',
    look: look('skrzynia', 'skosny', 1.7, 1, kolory('#a01f27', '#2b2e33', '#2b2e33', '#54585d'), 'skos', {
      extras: ['pantograf', 'zderzaki', 'klimatyzator']
    })
  }),
  lokomotywa({
    id: 'euro9000',
    name: 'Dziewięciotysięcznik',
    model: 'Stadler Euro9000',
    operator: 'towarowe',
    traction: 'hybryda',
    level: 17,
    price: 128_000,
    speed: 10,
    pull: 14,
    joke: 'Wyższy od Everestu, a na szczyt zabiera jeszcze czternaście wagonów.',
    look: look('skrzynia', 'szpic', 2, 1, kolory('#6a4fb3', '#ff7a4f', '#ff7a4f', '#4a4560'), 'fala', {
      extras: ['pantograf', 'komin', 'zderzaki', 'klimatyzator'],
      sign: 'EURO9000'
    })
  }),
  lokomotywa({
    id: 'traktor',
    name: 'Traktor Szynowy',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 2,
    price: 270,
    speed: 5,
    pull: 3,
    joke: 'Skręca tylko tam, gdzie tor, więc w polu ma trochę mniej wzięcia.',
    look: look('maska', 'plaski', 1.2, 1, kolory('#b8322a', '#2f2f31', '#b8322a', '#3a3a3c'), 'gladki', {extras: ['komin', 'zderzaki']})
  }),
  lokomotywa({
    id: 'halny',
    name: 'Halny',
    traction: 'elektryczny',
    level: 22,
    price: 230_000,
    speed: 20.5,
    pull: 12,
    joke: 'Zrywa czapki na peronie, a dachówki zostawia właścicielom.',
    look: look('skrzynia', 'szpic', 1.7, 1, kolory('#e8ecef', '#5a7f95', '#22323d', '#6c7b84'), 'fala', {
      extras: ['pantograf', 'wasy', 'klimatyzator']
    })
  })
]

const MUZEUM: readonly Vehicle[] = [
  zespol({
    id: 'luxtorpeda',
    name: 'Luxtorpeda',
    model: 'Fablok, lata 30.',
    operator: 'muzeum',
    traction: 'spalinowy',
    level: 6,
    price: 6600,
    speed: 10.5,
    seats: 11,
    pull: 0,
    comfort: 1.9,
    joke: 'Do Zakopanego jechała krócej, niż dziś trwa szukanie parkingu.',
    look: look('szybki', 'oply', 1.7, 1, kolory('#f0e4c8', '#8e2230', '#8e2230', '#6b2630'), 'dol', {
      extras: ['latarnia', 'flaga'],
      sign: 'Zakopane'
    })
  }),
  lokomotywa({
    id: 'px48',
    name: 'Wąska Ciuchcia',
    model: 'Px48',
    operator: 'muzeum',
    traction: 'para',
    level: 2,
    price: 770,
    speed: 5.5,
    pull: 4,
    joke: 'W biegu można zerwać kwiatek, wrócić i jeszcze skasować bilet.',
    look: look('parowoz', 'plaski', 1.2, 1, PARA, 'gladki', {extras: ['komin', 'dzwonek', 'latarnia']})
  }),
  lokomotywa({
    id: 'tkh49',
    name: 'Osiołek z Kopalni',
    model: 'Fablok Ferrum 47 (TKh49)',
    operator: 'muzeum',
    traction: 'para',
    level: 3,
    price: 1800,
    speed: 6,
    pull: 5,
    joke: 'Całe życie woził węgiel, a słońce pierwszy raz zobaczył w skansenie.',
    look: look('parowoz', 'plaski', 1.3, 1, kolory('#1f8f63', '#c9352a', '#1f8f63', '#24262c'), 'gladki', {
      extras: ['komin', 'latarnia', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'tkt48',
    name: 'Tekatka',
    model: 'TKt48',
    operator: 'muzeum',
    traction: 'para',
    level: 3,
    price: 3000,
    speed: 7.5,
    pull: 5,
    joke: 'Tendra nie ma, bo wszystko nosi w kieszeniach.',
    look: look('parowoz', 'plaski', 1.4, 1, kolory('#1d1d20', '#c9a23a', '#1d1d20', '#2b2b2f'), 'gladki', {
      extras: ['komin', 'latarnia', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'ok22',
    name: 'Okejka',
    model: 'Fablok Ok22',
    operator: 'muzeum',
    traction: 'para',
    level: 4,
    price: 3400,
    speed: 9,
    pull: 4,
    joke: 'Na każdy sygnał odpowiada „okej”, tylko trzeba dorzucić węgla.',
    look: look('parowoz', 'plaski', 1.55, 1, kolory('#2b2f4a', '#e8c46a', '#2b2f4a', '#24262c'), 'gladki', {
      extras: ['komin', 'latarnia', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'ol49',
    name: 'Oelka',
    model: 'Fablok Ol49',
    operator: 'muzeum',
    traction: 'para',
    level: 5,
    price: 8400,
    speed: 9,
    pull: 6,
    joke: 'Z Wolsztyna rusza punktualnie, bo inaczej wystygnie.',
    look: look('parowoz', 'plaski', 1.6, 1, kolory('#1f2a24', '#b3261e', '#1f2a24', '#2b2b2f'), 'gladki', {
      extras: ['komin', 'latarnia', 'zderzaki'],
      sign: 'Wolsztyn'
    })
  }),
  lokomotywa({
    id: 'ty2',
    name: 'Tyśka',
    model: 'Ty2',
    operator: 'muzeum',
    traction: 'para',
    level: 5,
    price: 8900,
    speed: 7.5,
    pull: 8,
    joke: 'Pije wodę hektolitrami, a mimo to wciąż ma suchy humor.',
    look: look('parowoz', 'plaski', 1.7, 1, PARA, 'gladki', {extras: ['komin', 'latarnia', 'zderzaki']})
  }),
  lokomotywa({
    id: 'pm36',
    name: 'Piękna Helena',
    model: 'Fablok Pm36',
    operator: 'muzeum',
    traction: 'para',
    level: 7,
    price: 16_000,
    speed: 11,
    pull: 6,
    joke: 'Na każdym przystanku czeka na zdjęcia dłużej niż na sygnał.',
    look: look('parowoz', 'oply', 1.7, 1, kolory('#1f4d3a', '#c9a23a', '#1f4d3a', '#24302b'), 'pas', {
      extras: ['komin', 'latarnia', 'flaga']
    })
  }),
  lokomotywa({
    id: 'pt47',
    name: 'Hrabina Para',
    model: 'Pt47',
    operator: 'muzeum',
    traction: 'para',
    level: 7,
    price: 19_000,
    speed: 9.5,
    pull: 8,
    joke: 'Gwiżdże na wszystkich, ale robi to z klasą.',
    look: look('parowoz', 'plaski', 1.7, 1, kolory('#1d1d20', '#d8d2c2', '#b3261e', '#2b2b2f'), 'pas', {
      extras: ['komin', 'latarnia', 'wasy']
    })
  }),
  lokomotywa({
    id: 'ty51',
    name: 'Siłaczka',
    model: 'Cegielski Ty51',
    operator: 'muzeum',
    traction: 'para',
    level: 9,
    price: 26_500,
    speed: 7.5,
    pull: 11,
    joke: 'Węgiel podaje sobie sama, bo palacz nie nadążał z machaniem.',
    look: look('parowoz', 'plaski', 1.9, 1, kolory('#1d1d20', '#d8372a', '#1d1d20', '#2b2b2f'), 'pas', {
      extras: ['komin', 'latarnia', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'pm36-1',
    name: 'Paryżanka',
    model: 'Fablok Pm36-1',
    operator: 'muzeum',
    traction: 'para',
    level: 10,
    price: 26_000,
    speed: 12.5,
    pull: 6,
    joke: 'Z wystawy w Paryżu wróciła ze złotem i do dziś nie zdjęła sukni.',
    look: look('parowoz', 'szpic', 1.75, 1, kolory('#1f3f86', '#e6e2d4', '#1f3f86', '#1b2c55'), 'pas', {
      extras: ['komin', 'latarnia', 'zderzaki']
    })
  }),
  lokomotywa({
    id: 'ep05',
    name: 'Czesio',
    model: 'Škoda 44E (EP05)',
    operator: 'muzeum',
    traction: 'elektryczny',
    level: 7,
    price: 19_000,
    speed: 14,
    pull: 5,
    joke: 'Emerytowany sprinter, który na zlotach wciąż rozgrzewa silniki.',
    look: look('skrzynia', 'oply', 1.5, 1, kolory('#ea6f1e', '#f3e6cf', '#ea6f1e', '#5b5f63'), 'gladki', {
      extras: ['pantograf', 'latarnia', 'zderzaki']
    })
  }),
  wagon({
    id: 'wagon-ci28',
    name: 'Twarda Trzecia Klasa',
    model: 'Ci 28',
    operator: 'muzeum',
    level: 2,
    price: 270,
    speed: 7.5,
    seats: 12,
    comfort: 0.8,
    joke: 'Drewniana ławka masuje na każdym złączu szyn, bez dopłaty.',
    look: look('wagon', 'plaski', 1.5, 1, kolory('#5a6b3a', '#d9c98f', '#5a6b3a', '#4a4238'), 'gladki', {
      extras: ['balkon', 'latarnia'],
      sign: 'kl. 3'
    })
  }),
  wagon({
    id: 'wagon-ryflak',
    name: 'Ryflak',
    model: 'Wagon 101A',
    operator: 'muzeum',
    level: 3,
    price: 560,
    speed: 9,
    seats: 16,
    comfort: 0.75,
    joke: 'Blacha w prążki, żeby deszcz miał na czym grać.',
    look: look('wagon', 'plaski', 1.7, 1, kolory('#3f6a44', '#2f5234', '#3f6a44', '#555a56'), 'dwa-pasy', {sign: 'Małkinia'})
  }),
  wagon({
    id: 'wagon-bonanza',
    name: 'Bonanza',
    model: 'Wagon 102A',
    operator: 'muzeum',
    level: 3,
    price: 760,
    speed: 9.5,
    seats: 18,
    comfort: 0.75,
    joke: 'W piątkowe popołudnie o miejsce siedzące toczy się prawdziwy western.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#3d7048', '#e4d9b4', '#3d7048', '#555a56'), 'pas', {
      extras: ['graffiti'],
      sign: 'Siedlce'
    })
  })
]

const WAGONY_TOWAROWE: readonly Vehicle[] = [
  towarowy({
    id: 'towarowy-es',
    name: 'Węglareczka',
    model: 'Węglarka dwuosiowa Es',
    level: 2,
    price: 270,
    speed: 7.5,
    cargo: 14,
    przegrody: 2,
    joke: 'Dwie osie, jedna łopata i zapał na trzy zmiany.',
    look: look('weglarka', 'plaski', 1.1, 1, kolory('#7a4630', '#4a2d20', '#7a4630', '#2b2b2f'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-gags',
    name: 'Szafa na Kołach',
    model: 'Wagon kryty Gags',
    level: 2,
    price: 490,
    speed: 8,
    cargo: 18,
    przegrody: 2,
    joke: 'Co wjedzie do środka, wyjedzie dopiero po inwentaryzacji.',
    look: look('kryty', 'plaski', 1.4, 1, kolory('#8a4a34', '#5e3224', '#8a4a34', '#5c5f63'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-mebloscianka',
    name: 'Transport Meblościanki',
    level: 3,
    price: 920,
    speed: 9,
    cargo: 22,
    przegrody: 3,
    joke: 'Kryształy zostały w środku, więc na łukach słychać toast.',
    look: look('platforma', 'plaski', 1.5, 1, kolory('#8b5a2e', '#c98a4b', '#5a3a1e', '#8b5a2e'), 'okna', {
      extras: ['zderzaki', 'flaga'],
      sign: 'OSTROŻNIE'
    })
  }),
  towarowy({
    id: 'towarowy-res',
    name: 'Naleśnik',
    model: 'Platforma Res 424Z',
    level: 3,
    price: 930,
    speed: 8.5,
    cargo: 24,
    przegrody: 3,
    joke: 'Płaski, cierpliwy i zniesie wszystko, co się na nim położy.',
    look: look('platforma', 'plaski', 1.6, 1, kolory('#6e4a35', '#a8703d', '#6e4a35', '#6e4a35'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-eaos',
    name: 'Czarne Złoto Luzem',
    model: 'Węglarka Eaos',
    level: 4,
    price: 1400,
    speed: 8.5,
    cargo: 30,
    przegrody: 3,
    joke: 'Ładunek ma czarny humor i zostawia go na każdym praniu przy torach.',
    look: look('weglarka', 'plaski', 1.4, 1, kolory('#5c3a2e', '#33303b', '#5c3a2e', '#33303b'), 'pas', {extras: ['zderzaki', 'graffiti']})
  }),
  towarowy({
    id: 'towarowy-chlodnia',
    name: 'Lodówka Dziadka',
    model: 'Wagon chłodnia serii I',
    level: 4,
    price: 1000,
    speed: 10,
    cargo: 20,
    przegrody: 3,
    joke: 'Jedyny wagon, w którym klimatyzacja działa zawsze.',
    look: look('kryty', 'plaski', 1.5, 1, kolory('#eef1f2', '#4f9fc4', '#eef1f2', '#c9cfd2'), 'pas', {extras: ['zderzaki', 'klimatyzator']})
  }),
  towarowy({
    id: 'towarowy-laaers',
    name: 'Parking Piętrowy',
    model: 'Wagon na auta Laaers',
    level: 5,
    price: 1600,
    speed: 10,
    cargo: 26,
    przegrody: 4,
    joke: 'Auta jadą koleją, bo na autostradzie był korek.',
    look: look('platforma', 'plaski', 1.3, 2, kolory('#b8c0c6', '#c8232b', '#b8c0c6', '#8a9197'), 'dwa-pasy', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-dumpcar',
    name: 'Wywrotka',
    model: 'Wagon samowyładowczy 418V',
    level: 5,
    price: 1800,
    speed: 8,
    cargo: 38,
    przegrody: 4,
    joke: 'Wysypuje wszystko na bok, zupełnie jak szuflada ze skarpetkami.',
    look: look('weglarka', 'plaski', 1.3, 1, kolory('#d08a24', '#3a3a3c', '#d08a24', '#3a3a3c'), 'skos', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-cysterna',
    name: 'Beczułka',
    model: 'Cysterna Zaes 406R',
    level: 6,
    price: 1900,
    speed: 9,
    cargo: 34,
    przegrody: 4,
    joke: 'Zawartość zna tylko tabliczka, a tabliczkę zna tylko dyspozytor.',
    look: look('cysterna', 'plaski', 1.3, 1, kolory('#c9ced2', '#e8872a', '#c9ced2', '#9aa0a5'), 'pas', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-zboze',
    name: 'Sypki Interes',
    model: 'Zbożowiec Uagps',
    level: 6,
    price: 2300,
    speed: 9,
    cargo: 38,
    przegrody: 4,
    joke: 'Za nim leci stado wróbli i liczy na nieszczelność.',
    look: look('kryty', 'plaski', 1.5, 1, kolory('#d9c98f', '#4f7f3f', '#d9c98f', '#b0a271'), 'dol', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-kompot',
    name: 'Cysterna Kompotu',
    level: 7,
    price: 2900,
    speed: 9.5,
    cargo: 40,
    przegrody: 4,
    joke: 'Susz z zeszłych świąt, trzydzieści tysięcy litrów i ani jednej chochli.',
    look: look('cysterna', 'plaski', 1.4, 1, kolory('#a8324a', '#f0c9a0', '#a8324a', '#7a2436'), 'pas', {
      extras: ['zderzaki'],
      sign: 'KOMPOT'
    })
  }),
  towarowy({
    id: 'towarowy-fals',
    name: 'Talbot',
    model: 'Wagon Fals 411V',
    level: 7,
    price: 3100,
    speed: 9,
    cargo: 45,
    przegrody: 4,
    joke: 'Rozładowuje się w minutę, a potem godzinę kurzy.',
    look: look('weglarka', 'skosny', 1.3, 1, kolory('#6b3f30', '#c9ccce', '#6b3f30', '#33303b'), 'dol', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-sgs',
    name: 'Klocki Spedytora',
    model: 'Platforma kontenerowa Sgs 412Z',
    level: 9,
    price: 4400,
    speed: 10,
    cargo: 48,
    przegrody: 4,
    joke: 'Kontener z krzesłami dojechał, instrukcja płynie następnym.',
    look: look('platforma', 'plaski', 1.6, 1, kolory('#1f6fa8', '#e0701c', '#4a4f55', '#1f6fa8'), 'okna', {extras: ['zderzaki', 'reklama']})
  }),
  towarowy({
    id: 'towarowy-falns',
    name: 'Lej na Szynach',
    model: 'Wagon Falns 441V',
    level: 11,
    price: 5700,
    speed: 10,
    cargo: 56,
    przegrody: 5,
    joke: 'Pusty dudni, pełny stęka, a w obu wersjach budzi cały powiat.',
    look: look('weglarka', 'skosny', 1.5, 1, kolory('#3f4a55', '#f2c230', '#3f4a55', '#33303b'), 'pas', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-pierogi',
    name: 'Pierogowóz Dalekobieżny',
    level: 13,
    price: 7200,
    speed: 10.5,
    cargo: 60,
    przegrody: 5,
    joke: 'Plomba na drzwiach chroni ładunek przed załogą, nie przed złodziejem.',
    look: look('kryty', 'oply', 1.6, 1, kolory('#f4e3bd', '#c8232b', '#f4e3bd', '#d8c08a'), 'fala', {
      extras: ['zderzaki', 'klimatyzator'],
      sign: 'PIEROGI 60 T'
    })
  }),
  towarowy({
    id: 'towarowy-koleba',
    name: 'Dwie Wanny',
    model: 'Wagon z kolebami Ommi',
    level: 3,
    price: 760,
    speed: 7.5,
    cargo: 22,
    przegrody: 2,
    joke: 'W jednej węgiel, w drugiej brygadzista po szychcie.',
    look: look('weglarka', 'plaski', 1.1, 1, kolory('#8a9099', '#d8432f', '#8a9099', '#33363d'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-klonice',
    name: 'Zapałki Olbrzyma',
    model: 'Platforma kłonicowa Rs',
    level: 5,
    price: 1700,
    speed: 9,
    cargo: 32,
    przegrody: 4,
    joke: 'Pudełko się nie zmieściło, więc jadą luzem.',
    look: look('platforma', 'plaski', 1.6, 1, kolory('#4a5a4a', '#8a6a45', '#4a5a4a', '#f2c230'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-akwarium',
    name: 'Akwarium z Karpiem',
    level: 6,
    price: 2100,
    speed: 9.5,
    cargo: 35,
    przegrody: 4,
    joke: 'Karp jeździ gratis i pilnuje ładunku. Do Wigilii.',
    look: look('weglarka', 'plaski', 1.4, 1, kolory('#2f7f9c', '#f0b03a', '#2f7f9c', '#cfe9f2'), 'okna', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-silos',
    name: 'Trzy Garnki',
    model: 'Wagon silosowy Uacs 451V',
    level: 8,
    price: 3500,
    speed: 10,
    cargo: 43,
    przegrody: 3,
    joke: 'W środku kasza dla całego powiatu. Podlewki nie dowieźli.',
    look: look('cysterna', 'plaski', 1.5, 1, kolory('#d9dde0', '#4f8a4a', '#d9dde0', '#8a9197'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-igloo',
    name: 'Igloo na Kołach',
    level: 8,
    price: 3700,
    speed: 12,
    cargo: 36,
    przegrody: 4,
    joke: 'Pingwin sprawdza temperaturę co godzinę. Zawsze mówi, że za ciepło.',
    look: look('kryty', 'oply', 1.4, 1, kolory('#eaf4f9', '#5fb0d6', '#eaf4f9', '#ffffff'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-zwoje',
    name: 'Rolada Śląska',
    model: 'Platforma na zwoje Shmmns',
    level: 10,
    price: 5000,
    speed: 10.5,
    cargo: 50,
    przegrody: 4,
    joke: 'Podawać z kluskami i modrą kapustą. Uwaga, waży dwadzieścia ton.',
    look: look('platforma', 'plaski', 1.4, 1, kolory('#2f4f78', '#c9ced4', '#2f4f78', '#f2c230'), 'gladki', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-maszyny',
    name: 'Laweta Gminna',
    model: 'Platforma niskopodwoziowa Uaai',
    level: 12,
    price: 6300,
    speed: 10,
    cargo: 57,
    przegrody: 5,
    joke: 'Wójt wozi nią koparkę na wszystkie otwarcia wszystkiego.',
    look: look('platforma', 'skosny', 1.6, 1, kolory('#d8a02a', '#2b2d33', '#d8a02a', '#2b2d33'), 'skos', {extras: ['zderzaki']})
  }),
  towarowy({
    id: 'towarowy-pietrowy',
    name: 'Kontener na Barana',
    model: 'Wagon Husky-Stack',
    country: 'US',
    level: 14,
    price: 8200,
    speed: 11,
    cargo: 60,
    przegrody: 4,
    joke: 'Ten na górze płaci za widok, ten na dole za spokój.',
    look: look('platforma', 'skosny', 1.6, 1, kolory('#8a3a2c', '#e6e2d8', '#8a3a2c', '#33363d'), 'okna', {extras: ['zderzaki']})
  })
]

const LODZKIE: readonly Vehicle[] = [
  tramwaj({
    id: 'lodz-herbrand',
    name: 'Elektryczna Prababcia',
    model: 'Herbrand VNB-125',
    city: 'Łódź',
    level: 2,
    price: 660,
    speed: 6,
    seats: 8,
    comfort: 0.95,
    joke: 'Pamięta czasy, gdy opóźnienie zwalano na konia z naprzeciwka.',
    look: look('tramwaj-stary', 'plaski', 0.9, 1, kolory('#ead9ae', '#7a2a22', '#7a2a22', '#5b4a3a'), 'dol', {
      extras: ['balkon', 'dzwonek', 'latarnia'],
      sign: '1898'
    })
  }),
  tramwaj({
    id: 'lodz-5n',
    name: 'Pięć Enek',
    model: 'Konstal 5N',
    city: 'Łódź',
    level: 2,
    price: 560,
    speed: 7.5,
    seats: 8,
    comfort: 0.7,
    pull: 1,
    joke: 'Zimą przeciąg był w cenie, a latem trzeba było dopłacić.',
    look: look('tramwaj-stary', 'plaski', 1, 1, LODZ_DAWNA, 'dol', {extras: ['pantograf', 'dzwonek'], sign: '15'})
  }),
  tramwaj({
    id: 'lodz-sanok',
    name: 'Sanok na Piotrkowskiej',
    model: 'Sanok, 1927',
    city: 'Łódź',
    level: 5,
    price: 680,
    speed: 6.5,
    seats: 9,
    comfort: 0.85,
    pull: 1,
    joke: 'Dzwonek ma głośniejszy niż dzisiejsza aplikacja z rozkładem.',
    look: look('tramwaj-stary', 'plaski', 1, 1, kolory('#f1e3c0', '#a8232a', '#f1e3c0', '#6b5a4a'), 'pas', {
      extras: ['dzwonek', 'latarnia'],
      sign: '4'
    })
  }),
  tramwaj({
    id: 'lodz-lilpop',
    name: 'Lilpop',
    model: 'Lilpop, 1927',
    city: 'Łódź',
    level: 5,
    price: 1250,
    speed: 6.5,
    seats: 9,
    comfort: 0.95,
    pull: 1,
    joke: 'Nazwa jak z cukierni, a w środku drewno, mosiądz i konduktor.',
    look: look('tramwaj-stary', 'plaski', 1, 1, LODZ_DAWNA, 'pas', {extras: ['dzwonek', 'latarnia', 'balkon'], sign: '10'})
  }),
  tramwaj({
    id: 'lodz-805na',
    name: 'Osiemsetpiątka',
    model: 'Konstal 805Na',
    city: 'Łódź',
    level: 5,
    price: 730,
    speed: 8.5,
    seats: 10,
    comfort: 0.75,
    pull: 1,
    joke: 'Rusza tak, że cały wagon poznaje się przed Placem Wolności.',
    look: look('tramwaj-kanciasty', 'plaski', 1.3, 1, LODZ_DAWNA, 'dol', {extras: ['pantograf', 'graffiti'], sign: '11'})
  }),
  tramwaj({
    id: 'lodz-lilpop3',
    name: 'Lilpop Aerodynamiczny',
    model: 'Lilpop III',
    city: 'Łódź',
    level: 6,
    price: 2200,
    speed: 7.5,
    seats: 10,
    comfort: 1.05,
    pull: 1,
    joke: 'Opływowy kształt pozwalał spóźniać się bez oporu powietrza.',
    look: look('tramwaj-stary', 'oply', 1.1, 1, LODZ_DAWNA, 'dol', {extras: ['dzwonek', 'latarnia'], sign: '6'})
  }),
  tramwaj({
    id: 'lodz-805nml',
    name: 'Woltan',
    model: 'Konstal 805N-ML',
    city: 'Łódź',
    level: 6,
    price: 1250,
    speed: 8.5,
    seats: 10,
    comfort: 0.9,
    pull: 1,
    joke: 'Nowa elektronika w starym pudle, czyli zegarek kwarcowy w kredensie.',
    look: look('tramwaj-kanciasty', 'skosny', 1.3, 1, LODZ, 'dol', {extras: ['pantograf'], sign: '12'})
  }),
  tramwaj({
    id: 'lodz-803n',
    name: 'Gąsienica Bałucka',
    model: 'Konstal 803N',
    city: 'Łódź',
    level: 6,
    price: 1150,
    speed: 7.5,
    seats: 18,
    comfort: 0.7,
    joke: 'Przód już w Zgierzu, a tył dopiero kasuje bilet na Bałutach.',
    look: look('tramwaj-stary', 'oply', 1.1, 3, LODZ_DAWNA, 'dol', {extras: ['pantograf', 'harmonia'], sign: '46'})
  }),
  tramwaj({
    id: 'lodz-102naw',
    name: 'Akordeon Zgierski',
    model: 'Konstal 102NaW',
    city: 'Łódź',
    level: 6,
    price: 1950,
    speed: 8,
    seats: 15,
    comfort: 0.75,
    joke: 'Najlepsze miejsce jest na przegubie, o ile ktoś lubi karuzele.',
    look: look('tramwaj-kanciasty', 'skosny', 1.2, 2, LODZ_DAWNA, 'pas', {extras: ['pantograf', 'harmonia'], sign: '45'})
  }),
  tramwaj({
    id: 'lodz-gt6',
    name: 'Emeryt do Lutomierska',
    model: 'Düwag GT6',
    city: 'Łódź',
    level: 6,
    price: 2900,
    speed: 8,
    seats: 15,
    comfort: 0.9,
    joke: 'Przejechał pół Europy, żeby na stare lata oglądać kapustę.',
    look: look('tramwaj-stary', 'oply', 1.2, 2, kolory('#f2ead2', '#c1272d', '#f2ead2', '#73706a'), 'pas', {
      extras: ['pantograf', 'harmonia'],
      sign: '43'
    })
  }),
  tramwaj({
    id: 'lodz-gt8n',
    name: 'Sześćdziesięciolatek',
    model: 'Düwag GT8N',
    city: 'Łódź',
    level: 7,
    price: 3150,
    speed: 8,
    seats: 20,
    comfort: 0.9,
    joke: 'Na emeryturę odszedł późno, bo nie było komu zdać kluczyków.',
    look: look('tramwaj-stary', 'oply', 1.2, 3, kolory('#f6c21a', '#c8202d', '#f6c21a', '#73706a'), 'dol', {
      extras: ['pantograf', 'harmonia'],
      sign: '41'
    })
  }),
  tramwaj({
    id: 'lodz-gt6m',
    name: 'Z Jeny do Centrum',
    model: 'GT6M-ZR',
    city: 'Łódź',
    level: 9,
    price: 8800,
    speed: 9,
    seats: 18,
    comfort: 1.15,
    joke: 'Ma kabinę z obu stron, więc pętla to dla niego fanaberia.',
    look: look('tramwaj-niski', 'skosny', 1.2, 3, kolory('#f2f2ee', '#c8202d', '#f6c21a', '#5c6065'), 'dol', {
      extras: ['pantograf', 'harmonia'],
      sign: '7'
    })
  }),
  tramwaj({
    id: 'lodz-m8c',
    name: 'Emósemka z Wkładką',
    model: 'M8CN',
    city: 'Łódź',
    level: 9,
    price: 6800,
    speed: 9,
    seats: 22,
    comfort: 1.05,
    joke: 'Środek ma niski, boki wysokie, a poglądy na schody zmienne.',
    look: look('tramwaj-kanciasty', 'skosny', 1.2, 3, LODZ, 'okna', {extras: ['pantograf', 'harmonia'], sign: '9'})
  }),
  tramwaj({
    id: 'lodz-nf6d',
    name: 'Druga Młodość',
    model: 'Düwag NF6D',
    city: 'Łódź',
    level: 10,
    price: 9400,
    speed: 9,
    seats: 22,
    comfort: 1.15,
    joke: 'Pierwszą spędził w Zagłębiu Ruhry, drugą spędza na Retkini.',
    look: look('tramwaj-niski', 'skosny', 1.3, 3, LODZ, 'pas', {extras: ['pantograf', 'harmonia'], sign: '16'})
  }),
  tramwaj({
    id: 'lodz-122n',
    name: 'Sto Dwadzieścia Dwa Zakręty',
    model: 'Pesa 122N',
    city: 'Łódź',
    level: 11,
    price: 9650,
    speed: 9.5,
    seats: 21,
    comfort: 1.25,
    joke: 'Wszystkie są po drodze na Chojny i każdy czuć w kolanach.',
    look: look('tramwaj-niski', 'oply', 1.1, 5, LODZ, 'dol', {extras: ['pantograf', 'harmonia', 'klimatyzator'], sign: '3'})
  }),
  tramwaj({
    id: 'lodz-cityrunner',
    name: 'Cityrunner',
    model: 'Bombardier Cityrunner',
    city: 'Łódź',
    level: 12,
    price: 9950,
    speed: 9.5,
    seats: 22,
    comfort: 1.3,
    joke: 'Biegacz miejski, który na Pabianickiej zwalnia do truchtu.',
    look: look('tramwaj-niski', 'szpic', 1.1, 5, kolory('#d8232a', '#f6c21a', '#d8232a', '#55585c'), 'okna', {
      extras: ['pantograf', 'harmonia'],
      sign: '10'
    })
  }),
  tramwaj({
    id: 'lodz-swing',
    name: 'Swing z Manufaktury',
    model: 'Pesa Swing 122NaL',
    city: 'Łódź',
    level: 13,
    price: 13_400,
    speed: 9.5,
    seats: 23,
    comfort: 1.35,
    joke: 'Na zwrotnicy kołysze tak, że kawa zaczyna improwizować.',
    look: look('tramwaj-niski', 'oply', 1.1, 5, LODZ, 'okna', {extras: ['pantograf', 'harmonia', 'klimatyzator'], sign: '2'})
  }),
  tramwaj({
    id: 'lodz-gamma',
    name: 'Promień Gamma',
    model: 'Moderus Gamma',
    city: 'Łódź',
    level: 15,
    price: 22_200,
    speed: 9.5,
    seats: 25,
    comfort: 1.5,
    joke: 'Przenika przez korki, ale przed źle zaparkowanym autem staje.',
    look: look('tramwaj-niski', 'szpic', 1.4, 3, LODZ, 'skos', {extras: ['pantograf', 'harmonia', 'klimatyzator'], sign: '18'})
  })
]

const TRAMWAJE_POLSKIE: readonly Vehicle[] = [
  tramwaj({
    id: 'warszawa-13n',
    name: 'Parówka',
    model: 'Konstal 13N',
    city: 'Warszawa',
    level: 5,
    price: 740,
    speed: 8,
    seats: 11,
    comfort: 0.75,
    pull: 1,
    joke: 'Czerwona, podłużna i w godzinach szczytu ciasno nadziana.',
    look: look('tramwaj-stary', 'oply', 1.3, 1, WARSZAWA, 'pas', {extras: ['pantograf', 'dzwonek'], sign: '36'})
  }),
  tramwaj({
    id: 'warszawa-105n',
    name: 'Akwarium',
    model: 'Konstal 105N',
    city: 'Warszawa',
    level: 5,
    price: 740,
    speed: 8.5,
    seats: 11,
    comfort: 0.7,
    pull: 1,
    joke: 'Wielkie szyby, dużo światła i wyraz twarzy jak u karpia.',
    look: look('tramwaj-kanciasty', 'plaski', 1.3, 1, WARSZAWA, 'okna', {extras: ['pantograf'], sign: '17'})
  }),
  tramwaj({
    id: 'warszawa-swing',
    name: 'Swing Stołeczny',
    model: 'Pesa Swing 120Na',
    city: 'Warszawa',
    level: 13,
    price: 13_500,
    speed: 9.5,
    seats: 24,
    comfort: 1.35,
    joke: 'Kołysze równo wszystkich, od Banacha aż po sam Żerań.',
    look: look('tramwaj-niski', 'oply', 1.2, 5, kolory('#f3d24a', '#c8202d', '#c8202d', '#55585c'), 'dol', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '9'
    })
  }),
  tramwaj({
    id: 'warszawa-140n',
    name: 'Rotemka',
    model: 'Hyundai Rotem 140N',
    city: 'Warszawa',
    level: 17,
    price: 22_900,
    speed: 10,
    seats: 26,
    comfort: 1.55,
    joke: 'Tak cicha, że słychać, co sąsiad ogląda bez słuchawek.',
    look: look('tramwaj-niski', 'szpic', 1.2, 5, kolory('#f3d24a', '#c8202d', '#1b1c1f', '#4d5054'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '16'
    })
  }),
  tramwaj({
    id: 'krakow-e1',
    name: 'Wiedeńczyk',
    model: 'SGP E1',
    city: 'Kraków',
    level: 7,
    price: 4250,
    speed: 8,
    seats: 16,
    comfort: 0.95,
    pull: 1,
    joke: 'Przyjechał na chwilę, usłyszał hejnał i został na lata.',
    look: look('tramwaj-stary', 'oply', 1.3, 2, KRAKOW, 'dol', {extras: ['pantograf', 'harmonia'], sign: '22'})
  }),
  tramwaj({
    id: 'krakow-krakowiak',
    name: 'Krakowiak',
    model: 'Pesa 2014N',
    city: 'Kraków',
    level: 16,
    price: 23_500,
    speed: 9.5,
    seats: 33,
    comfort: 1.4,
    joke: 'Ma blisko 43 metry, więc obwarzanek stygnie w połowie wagonu.',
    look: look('tramwaj-niski', 'oply', 1.4, 4, KRAKOW, 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '50'
    })
  }),
  tramwaj({
    id: 'krakow-lajkonik',
    name: 'Lajkonik',
    model: 'Stadler Tango Kraków',
    city: 'Kraków',
    level: 17,
    price: 23_700,
    speed: 10,
    seats: 28,
    comfort: 1.6,
    joke: 'Harcuje po torach, a na szczęście stuka drzwiami.',
    look: look('tramwaj-niski', 'szpic', 1.4, 3, kolory('#f2f4f6', '#1c5fa8', '#16181c', '#6a7076'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '14'
    })
  }),
  tramwaj({
    id: 'poznan-kanciak',
    name: 'Kanciak',
    model: 'Konstal 102N',
    city: 'Poznań',
    level: 6,
    price: 2050,
    speed: 8,
    seats: 16,
    comfort: 0.8,
    joke: 'Projekt powstał przy linijce, bo cyrkiel ktoś pożyczył.',
    look: look('tramwaj-kanciasty', 'skosny', 1.3, 2, kolory('#2f8a3e', '#f1e6b8', '#2f8a3e', '#4b514d'), 'pas', {
      extras: ['pantograf', 'harmonia'],
      sign: '5'
    })
  }),
  tramwaj({
    id: 'poznan-helmut',
    name: 'Helmut',
    model: 'Düwag GT6',
    city: 'Poznań',
    level: 7,
    price: 4250,
    speed: 8,
    seats: 17,
    comfort: 0.95,
    joke: 'Na emeryturze został gwiazdą linii turystycznej i pozuje do zdjęć.',
    look: look('tramwaj-stary', 'oply', 1.3, 2, POZNAN, 'dol', {extras: ['pantograf', 'harmonia'], sign: '8'})
  }),
  tramwaj({
    id: 'poznan-combino',
    name: 'Kombinator',
    model: 'Siemens Combino',
    city: 'Poznań',
    level: 12,
    price: 10_100,
    speed: 9.5,
    seats: 24,
    comfort: 1.25,
    joke: 'Kombinuje, jak zmieścić wózek, rower i pół klasy z plecakami.',
    look: look('tramwaj-niski', 'oply', 1.1, 5, POZNAN, 'okna', {extras: ['pantograf', 'harmonia', 'reklama'], sign: '15'})
  }),
  tramwaj({
    id: 'poznan-tramino',
    name: 'Tramino',
    model: 'Solaris Tramino S105p',
    city: 'Poznań',
    level: 14,
    price: 13_900,
    speed: 9.5,
    seats: 26,
    comfort: 1.35,
    joke: 'Pestką mknie jak wiatr, a pod dworcem jak przeciąg.',
    look: look('tramwaj-niski', 'szpic', 1.2, 5, POZNAN, 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '16'
    })
  }),
  tramwaj({
    id: 'wroclaw-kartofel',
    name: 'Kartofel',
    model: 'Konstal 105NWr',
    city: 'Wrocław',
    level: 6,
    price: 790,
    speed: 8.5,
    seats: 11,
    comfort: 0.85,
    pull: 1,
    joke: 'Po modernizacji zaokrąglił się tu i ówdzie, jak każdy.',
    look: look('tramwaj-kanciasty', 'oply', 1.3, 1, kolory('#2a68b5', '#e4e7ea', '#2a68b5', '#4d5560'), 'dol', {
      extras: ['pantograf'],
      sign: '7'
    })
  }),
  tramwaj({
    id: 'wroclaw-16t',
    name: 'Škodnik',
    model: 'Škoda 16T',
    city: 'Wrocław',
    level: 13,
    price: 10_400,
    speed: 9.5,
    seats: 25,
    comfort: 1.3,
    joke: 'Torowisko słyszy go z daleka i już zaczyna się martwić.',
    look: look('tramwaj-niski', 'szpic', 1.2, 5, kolory('#e9edf1', '#2a68b5', '#2a68b5', '#6a7076'), 'dol', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '33'
    })
  }),
  tramwaj({
    id: 'wroclaw-beta',
    name: 'Wersja Beta',
    model: 'Moderus Beta MF 24 AC',
    city: 'Wrocław',
    level: 11,
    price: 9700,
    speed: 9.5,
    seats: 22,
    comfort: 1.2,
    joke: 'Testy trwają, a pasażerowie zgłaszają uwagi na bieżąco.',
    look: look('tramwaj-niski', 'skosny', 1.3, 3, WROCLAW, 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '23'
    })
  }),
  tramwaj({
    id: 'gdansk-n8c',
    name: 'Dortmund',
    model: 'Düwag N8C',
    city: 'Gdańsk',
    level: 9,
    price: 5450,
    speed: 9,
    seats: 22,
    comfort: 1,
    joke: 'Zamienił kopalnie na plażę i ani razu nie zatęsknił.',
    look: look('tramwaj-kanciasty', 'skosny', 1.2, 3, GDANSK, 'pas', {extras: ['pantograf', 'harmonia'], sign: '6'})
  }),
  tramwaj({
    id: 'gdansk-swing',
    name: 'Swing z Bryzą',
    model: 'Pesa Swing 120NaG',
    city: 'Gdańsk',
    level: 13,
    price: 10_200,
    speed: 9.5,
    seats: 24,
    comfort: 1.3,
    joke: 'Latem wozi więcej piasku niż niejedna wywrotka.',
    look: look('tramwaj-niski', 'oply', 1.2, 5, GDANSK, 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '8'
    })
  }),
  tramwaj({
    id: 'slask-karlik',
    name: 'Karlik',
    model: 'Alstom Citadis 116Nd',
    city: 'Górny Śląsk',
    level: 10,
    price: 9150,
    speed: 9.5,
    seats: 19,
    comfort: 1.15,
    joke: 'Imię ma na wyrost, bo wozi dwa miasta naraz.',
    look: look('tramwaj-niski', 'oply', 1.2, 3, SLASK, 'okna', {extras: ['pantograf', 'harmonia'], sign: '6'})
  }),
  tramwaj({
    id: 'slask-beta',
    name: 'Jedynaczka',
    model: 'Moderus Beta MF 30 AC',
    city: 'Górny Śląsk',
    level: 9,
    price: 6300,
    speed: 9.5,
    seats: 12,
    comfort: 1.25,
    joke: 'Jeden człon, dwie kabiny i czerwień, na którą nie ma mandatu.',
    look: look('tramwaj-niski', 'skosny', 1.4, 1, SLASK, 'skos', {extras: ['pantograf', 'klimatyzator'], sign: '38'})
  }),
  tramwaj({
    id: 'slask-banek',
    name: 'Banek',
    model: 'Pesa Twist 2017N',
    city: 'Górny Śląsk',
    level: 14,
    price: 13_900,
    speed: 9.5,
    seats: 25,
    comfort: 1.4,
    joke: 'Z Katowic do Bytomia opowie trzy wice, z czego dwa o korkach.',
    look: look('tramwaj-niski', 'szpic', 1.3, 3, kolory('#f6c81e', '#26282c', '#26282c', '#5a5d61'), 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '19'
    })
  }),
  tramwaj({
    id: 'szczecin-105na',
    name: 'Gruchototram',
    model: 'Konstal 105Na',
    city: 'Szczecin',
    level: 5,
    price: 730,
    speed: 9,
    seats: 10,
    comfort: 0.7,
    pull: 1,
    joke: 'Każda śrubka gra inną nutę, a pod Bramą Portową jest finał.',
    look: look('tramwaj-kanciasty', 'plaski', 1.3, 1, SZCZECIN, 'pas', {extras: ['pantograf', 'graffiti'], sign: '5'})
  }),
  tramwaj({
    id: 'szczecin-kt4',
    name: 'Tatra z Przegubem',
    model: 'Tatra KT4Dt',
    city: 'Szczecin',
    level: 8,
    price: 4650,
    speed: 8.5,
    seats: 15,
    comfort: 1,
    joke: 'Prosto z Berlina, a skręca lepiej niż niejeden rozkład.',
    look: look('tramwaj-kanciasty', 'skosny', 1.2, 2, SZCZECIN, 'dol', {extras: ['pantograf', 'harmonia'], sign: '3'})
  }),
  tramwaj({
    id: 'bydgoszcz-swing',
    name: 'Swing Prosto z Fabryki',
    model: 'Pesa Swing 122NaB',
    city: 'Bydgoszcz',
    level: 12,
    price: 10_100,
    speed: 9.5,
    seats: 23,
    comfort: 1.3,
    joke: 'Dowóz do klienta trwał krócej niż podpisywanie protokołu.',
    look: look('tramwaj-niski', 'oply', 1.1, 5, kolory('#e9ebec', '#c8232b', '#1f4f9a', '#666b70'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '5'
    })
  }),
  tramwaj({
    id: 'torun-swing',
    name: 'Katarzynka',
    model: 'Pesa Swing 122NbT',
    city: 'Toruń',
    level: 12,
    price: 13_000,
    speed: 9.5,
    seats: 21,
    comfort: 1.35,
    joke: 'Pachnie piernikiem, zwłaszcza po wycieczce szkolnej.',
    look: look('tramwaj-niski', 'oply', 1.1, 5, kolory('#f4d23c', '#1f5fae', '#1f5fae', '#666b70'), 'dol', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '1'
    })
  }),
  tramwaj({
    id: 'czestochowa-twist',
    name: 'Twist w Alejach',
    model: 'Pesa Twist 129Nb',
    city: 'Częstochowa',
    level: 11,
    price: 9850,
    speed: 9.5,
    seats: 23,
    comfort: 1.2,
    joke: 'Tańczy od pętli do pętli i nigdy nie myli kroków.',
    look: look('tramwaj-niski', 'oply', 1.3, 3, kolory('#cc2229', '#f4f4f2', '#cc2229', '#8b9096'), 'dwa-pasy', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '3'
    })
  }),
  tramwaj({
    id: 'gorzow-twist',
    name: 'Twist na Ławeczkach',
    model: 'Pesa Twist 2015N',
    city: 'Gorzów Wielkopolski',
    level: 11,
    price: 9650,
    speed: 9.5,
    seats: 20,
    comfort: 1.3,
    joke: 'W dzień meczu na żużlu bierze zakręty z większą ambicją.',
    look: look('tramwaj-niski', 'skosny', 1.3, 3, kolory('#f1f3f0', '#3f9a45', '#c8232b', '#6a6f73'), 'fala', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '1'
    })
  }),
  tramwaj({
    id: 'grudziadz-gt8',
    name: 'Spichrzowy Weteran',
    model: 'Düwag GT8',
    city: 'Grudziądz',
    level: 7,
    price: 2250,
    speed: 8,
    seats: 21,
    comfort: 0.85,
    joke: 'W uliczkę mieści się na styk, więc lakier oddaje kamienicom.',
    look: look('tramwaj-stary', 'oply', 1.2, 3, kolory('#cc2a26', '#f4d23c', '#cc2a26', '#6a6a68'), 'dol', {
      extras: ['pantograf', 'harmonia'],
      sign: 'T2'
    })
  }),
  tramwaj({
    id: 'elblag-121n',
    name: 'Kanałek',
    model: 'Pesa 121N',
    city: 'Elbląg',
    level: 9,
    price: 6500,
    speed: 9,
    seats: 18,
    comfort: 1.1,
    joke: 'Statki jeżdżą tu po trawie, więc tramwajem nikt się nie dziwi.',
    look: look('tramwaj-niski', 'skosny', 1.2, 3, kolory('#f4d21f', '#3a9a3f', '#f4d21f', '#6a6f6a'), 'dol', {
      extras: ['pantograf', 'harmonia'],
      sign: '2'
    })
  }),
  tramwaj({
    id: 'olsztyn-tramino',
    name: 'Limonka',
    model: 'Solaris Tramino S111o',
    city: 'Olsztyn',
    level: 13,
    price: 13_300,
    speed: 9.5,
    seats: 22,
    comfort: 1.4,
    joke: 'Miasto czekało na nią pół wieku, czyli jedno porządne opóźnienie.',
    look: look('tramwaj-niski', 'szpic', 1.1, 5, kolory('#a7cf2e', '#f2f4ee', '#2b2f2a', '#5c625a'), 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '2'
    })
  }),
  tramwaj({
    id: 'olsztyn-panorama',
    name: 'Panorama Jezior',
    model: 'Durmazlar Panorama',
    city: 'Olsztyn',
    level: 14,
    price: 20_200,
    speed: 9.5,
    seats: 24,
    comfort: 1.45,
    joke: 'Szyby wielkie, a za nimi jezioro, jezioro i galeria handlowa.',
    look: look('tramwaj-niski', 'oply', 1.2, 5, kolory('#a7cf2e', '#3a403a', '#a7cf2e', '#5c625a'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '4'
    })
  })
]

const TRAMWAJE_ZAGRANICZNE: readonly Vehicle[] = [
  tramwaj({
    id: 'praha-t3',
    name: 'Te Trójka',
    model: 'Tatra T3',
    city: 'Praga',
    country: 'CZ',
    level: 7,
    price: 2350,
    speed: 8.5,
    seats: 11,
    comfort: 1.1,
    pull: 1,
    joke: 'Wyprodukowano ich tyle, że jedna zawsze właśnie odjechała.',
    look: look('tramwaj-stary', 'oply', 1.3, 1, kolory('#c8202d', '#f3e8cf', '#c8202d', '#8a8580'), 'dol', {
      extras: ['pantograf', 'dzwonek'],
      sign: '22'
    })
  }),
  tramwaj({
    id: 'praha-15t',
    name: 'Przegub nad Wełtawą',
    model: 'Škoda 15T ForCity Alfa',
    city: 'Praga',
    country: 'CZ',
    level: 15,
    price: 22_400,
    speed: 9.5,
    seats: 27,
    comfort: 1.45,
    joke: 'Każdy wózek skręca osobno, a mimo to wszystkie trafiają na most.',
    look: look('tramwaj-niski', 'szpic', 1.4, 3, kolory('#c8202d', '#d9dcdf', '#17181b', '#6d7176'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '9'
    })
  }),
  tramwaj({
    id: 'ostrava-nova',
    name: 'Nova Zmiana',
    model: 'Stadler Tango NF2 nOVA',
    city: 'Ostrawa',
    country: 'CZ',
    level: 13,
    price: 13_200,
    speed: 10,
    seats: 20,
    comfort: 1.4,
    joke: 'Zaczyna o szóstej jak huta, tylko dymi znacznie mniej.',
    look: look('tramwaj-niski', 'skosny', 1.3, 3, kolory('#1fa3d8', '#f2f5f7', '#16324a', '#6d7981'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '8'
    })
  }),
  tramwaj({
    id: 'brno-drak',
    name: 'Drak',
    model: 'Škoda 45T',
    city: 'Brno',
    country: 'CZ',
    level: 16,
    price: 22_900,
    speed: 9.5,
    seats: 28,
    comfort: 1.5,
    joke: 'Miejski smok, który zamiast ziać ogniem dmucha klimatyzacją.',
    look: look('tramwaj-niski', 'szpic', 1.4, 3, kolory('#e9e6de', '#c4212a', '#17181b', '#5f6469'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator', 'wasy'],
      sign: '1'
    })
  }),
  tramwaj({
    id: 'bratislava-30t',
    name: 'Dunajska Strzała',
    model: 'Škoda 30T',
    city: 'Bratysława',
    country: 'SK',
    level: 14,
    price: 21_700,
    speed: 9.5,
    seats: 30,
    comfort: 1.25,
    joke: 'Pod zamkiem przyspiesza, żeby nikt nie zdążył wysiąść po magnesik.',
    look: look('tramwaj-niski', 'szpic', 1.2, 5, kolory('#d3262c', '#26282c', '#d3262c', '#5f6469'), 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '4'
    })
  }),
  tramwaj({
    id: 'berlin-flexity',
    name: 'Żółty Makaron',
    model: 'Bombardier Flexity Berlin',
    city: 'Berlin',
    country: 'DE',
    level: 18,
    price: 50_000,
    speed: 9.5,
    seats: 36,
    comfort: 1.45,
    joke: 'Siedem członów wije się przez Alexanderplatz jak dobrze ugotowany.',
    look: look('tramwaj-niski', 'skosny', 1.1, 7, kolory('#f3cf1e', '#26282c', '#f3cf1e', '#5f6469'), 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: 'M4'
    })
  }),
  tramwaj({
    id: 'dresden-ngt',
    name: 'Czterdzieści Pięć Metrów',
    model: 'Bombardier NGT D12DD',
    city: 'Drezno',
    country: 'DE',
    level: 18,
    price: 42_000,
    speed: 9.5,
    seats: 38,
    comfort: 1.4,
    joke: 'Ostatnie drzwi są już na następnym przystanku.',
    look: look('tramwaj-niski', 'skosny', 1.4, 5, kolory('#f5d10f', '#2c2e31', '#f5d10f', '#6d7176'), 'dol', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '7'
    })
  }),
  tramwaj({
    id: 'lwow-kt4',
    name: 'Batiar',
    model: 'Tatra KT4SU',
    city: 'Lwów',
    country: 'UA',
    level: 8,
    price: 5100,
    speed: 8.5,
    seats: 15,
    comfort: 1.05,
    joke: 'Na bruku podskakuje w rytmie, którego nikt go nie uczył.',
    look: look('tramwaj-kanciasty', 'skosny', 1.2, 2, kolory('#e9e4d6', '#b5232c', '#1f4f9a', '#6d6a64'), 'pas', {
      extras: ['pantograf', 'harmonia'],
      sign: '2'
    })
  }),
  tramwaj({
    id: 'lwow-electron',
    name: 'Swobodny Elektron',
    model: 'Electron T5L64',
    city: 'Lwów',
    country: 'UA',
    level: 14,
    price: 13_900,
    speed: 9.5,
    seats: 25,
    comfort: 1.4,
    joke: 'Krąży wokół centrum i nie da się go złapać na przystanku.',
    look: look('tramwaj-niski', 'oply', 1.2, 5, kolory('#1f5fae', '#f4d21f', '#17335c', '#5f6973'), 'fala', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '8'
    })
  }),
  tramwaj({
    id: 'lizbona-remodelado',
    name: 'Żółty z Alfamy',
    model: 'Remodelado',
    city: 'Lizbona',
    country: 'PT',
    level: 10,
    price: 4150,
    speed: 7.5,
    seats: 8,
    comfort: 1.8,
    joke: 'Pranie z balkonów wsiada przez okno i nie kasuje biletu.',
    look: look('tramwaj-stary', 'plaski', 1, 1, kolory('#f4c51c', '#f5f1e6', '#f4c51c', '#8b8578'), 'dol', {
      extras: ['dzwonek', 'latarnia', 'reklama'],
      sign: '28'
    })
  }),
  tramwaj({
    id: 'mediolan-ventotto',
    name: 'Ventotto',
    model: 'Carrelli serii 1500, 1928',
    city: 'Mediolan',
    country: 'IT',
    level: 11,
    price: 6300,
    speed: 7.5,
    seats: 12,
    comfort: 1.6,
    joke: 'Prawie setka na karku, a elegancja jak z wczorajszego pokazu.',
    look: look('tramwaj-stary', 'plaski', 1.3, 1, kolory('#f0b63a', '#f3ead0', '#f0b63a', '#7a756a'), 'pas', {
      extras: ['dzwonek', 'latarnia'],
      sign: '1'
    })
  }),
  tramwaj({
    id: 'melbourne-w',
    name: 'Zielona Wuzetka',
    model: 'Klasa W',
    city: 'Melbourne',
    country: 'AU',
    level: 11,
    price: 6300,
    speed: 8,
    seats: 12,
    comfort: 1.5,
    joke: 'Kangury ma na znakach, bo na stopniach by się nie zmieściły.',
    look: look('tramwaj-stary', 'plaski', 1.3, 1, kolory('#2d6b43', '#eddfae', '#2d6b43', '#6e6a5c'), 'dol', {
      extras: ['dzwonek', 'latarnia', 'balkon'],
      sign: '35'
    })
  }),
  tramwaj({
    id: 'nowy-orlean-900',
    name: 'Jazz po Szynach',
    model: 'Perley Thomas 900',
    city: 'Nowy Orlean',
    country: 'US',
    level: 12,
    price: 5150,
    speed: 7.5,
    seats: 11,
    comfort: 1.8,
    joke: 'Spóźnia się synkopą, więc nikt nie zgłasza pretensji.',
    look: look('tramwaj-stary', 'plaski', 1.3, 1, kolory('#4c5f3a', '#a83226', '#4c5f3a', '#7c3a2b'), 'okna', {
      extras: ['dzwonek', 'latarnia'],
      sign: 'St. Charles'
    })
  }),
  tramwaj({
    id: 'stambul-nostalgiczny',
    name: 'Czerwony z İstiklal',
    model: 'Tramwaj nostalgiczny',
    city: 'Stambuł',
    country: 'TR',
    level: 9,
    price: 2950,
    speed: 6,
    seats: 8,
    comfort: 1.7,
    pull: 1,
    joke: 'Jedzie wolniej niż spacer, ale spacer nie ma takiego dzwonka.',
    look: look('tramwaj-stary', 'plaski', 0.9, 1, kolory('#b5202a', '#f1e6cc', '#b5202a', '#d9cfb8'), 'dol', {
      extras: ['dzwonek', 'latarnia', 'balkon'],
      sign: 'Taksim'
    })
  }),
  tramwaj({
    id: 'budapeszt-uv',
    name: 'Żółty Weteran',
    model: 'Ganz UV',
    city: 'Budapeszt',
    country: 'HU',
    level: 9,
    price: 4200,
    speed: 7.5,
    seats: 12,
    comfort: 1.25,
    pull: 1,
    joke: 'Na emeryturze wychodzi tylko od święta, za to z girlandą.',
    look: look('tramwaj-stary', 'oply', 1.3, 1, kolory('#f1c417', '#f4efe0', '#f1c417', '#8a857a'), 'pas', {
      extras: ['pantograf', 'dzwonek', 'flaga'],
      sign: '2'
    })
  }),
  tramwaj({
    id: 'budapeszt-combino',
    name: 'Najdłuższa Gąsienica',
    model: 'Siemens Combino Supra',
    city: 'Budapeszt',
    country: 'HU',
    level: 20,
    price: 56_000,
    speed: 9,
    seats: 40,
    comfort: 1.5,
    joke: 'Ma 54 metry, więc pogoda z przodu i z tyłu bywa inna.',
    look: look('tramwaj-niski', 'oply', 1.4, 6, kolory('#f1c417', '#2a2c30', '#f1c417', '#62666b'), 'okna', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: '4-6'
    })
  }),
  tramwaj({
    id: 'wieden-ulf',
    name: 'Ultra Niski Walc',
    model: 'Siemens ULF B',
    city: 'Wiedeń',
    country: 'AT',
    level: 16,
    price: 23_100,
    speed: 9.5,
    seats: 32,
    comfort: 1.35,
    joke: 'Podłoga leży tak nisko, że krawężnik patrzy na nią z góry.',
    look: look('tramwaj-niski', 'oply', 1, 7, kolory('#c9242d', '#e3e4e4', '#c9242d', '#8d9195'), 'pas', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: 'D'
    })
  }),
  tramwaj({
    id: 'blackpool-balloon',
    name: 'Balonik',
    model: 'Balloon',
    city: 'Blackpool',
    country: 'GB',
    level: 13,
    price: 15_100,
    speed: 8,
    seats: 19,
    comfort: 1.6,
    joke: 'Z góry widać morze, a z dołu tych, którzy zajęli górę.',
    look: look('tramwaj-pietrowy', 'oply', 1.4, 1, kolory('#f0e8cd', '#2f7d4a', '#2f7d4a', '#d8cfb2'), 'dwa-pasy', {
      extras: ['pantograf', 'dzwonek', 'latarnia'],
      sign: 'Fleetwood'
    })
  }),
  tramwaj({
    id: 'hongkong-ding-ding',
    name: 'Ding Ding',
    model: 'Hong Kong Tramways VI',
    city: 'Hongkong',
    country: 'HK',
    level: 14,
    price: 17_600,
    speed: 7.5,
    seats: 23,
    comfort: 1.6,
    joke: 'Dwa piętra i dwa dzwonki, a imię dostał od tych drugich.',
    look: look('tramwaj-pietrowy', 'plaski', 1, 1, kolory('#1f6b46', '#f0e8cd', '#1f6b46', '#2d5a42'), 'pas', {
      extras: ['dzwonek', 'reklama'],
      sign: 'Shau Kei Wan'
    })
  }),
  tramwaj({
    id: 'helsinki-sparakoff',
    name: 'Pub na Pętli',
    model: 'Spårakoff',
    city: 'Helsinki',
    country: 'FI',
    level: 15,
    price: 5100,
    speed: 7.5,
    seats: 8,
    comfort: 2,
    joke: 'Jedyny tramwaj, w którym przegapienie przystanku jest zaplanowane.',
    look: look('tramwaj-stary', 'plaski', 1.3, 1, kolory('#c2202b', '#e8c877', '#c2202b', '#5a4a44'), 'okna', {
      extras: ['dzwonek', 'latarnia'],
      sign: 'PUB'
    })
  }),
  tramwaj({
    id: 'edynburg-urbos',
    name: 'Tramwaj na Lotnisko',
    model: 'CAF Urbos 3',
    city: 'Edynburg',
    country: 'GB',
    level: 19,
    price: 58_000,
    speed: 10,
    seats: 36,
    comfort: 1.5,
    joke: 'Budowano go tak długo, że bilet dostał kategorię zabytkową.',
    look: look('tramwaj-niski', 'szpic', 1, 7, kolory('#f3f2ee', '#7a2338', '#7a2338', '#777b80'), 'dol', {
      extras: ['pantograf', 'harmonia', 'klimatyzator'],
      sign: 'Airport'
    })
  }),
  tramwaj({
    id: 'san-francisco',
    name: 'Trzymaj się Poręczy',
    model: 'Cable Car Powell',
    city: 'San Francisco',
    country: 'US',
    level: 18,
    price: 6700,
    speed: 6,
    seats: 12,
    comfort: 2,
    joke: 'Pod górę ciągnie go lina, a z góry wspólne wstrzymanie oddechu.',
    look: look('tramwaj-linowy', 'plaski', 0.9, 1, kolory('#7b2230', '#e9d6a3', '#1f4a7a', '#ded3b4'), 'pas', {
      extras: ['balkon', 'dzwonek', 'latarnia'],
      sign: 'Powell'
    })
  })
]

const ZMYSLONE: readonly Vehicle[] = [
  zespol({
    id: 'babel',
    name: 'Bąbel',
    traction: 'wodor',
    level: 8,
    price: 17_000,
    speed: 11,
    seats: 28,
    pull: 0,
    comfort: 1.4,
    joke: 'Napędza go woda gazowana, dlatego na postojach odbija mu się syreną.',
    look: look('szynobus', 'oply', 1.6, 2, kolory('#d8f0f4', '#27a7b8', '#27a7b8', '#8fb6bd'), 'fala', {
      extras: ['klimatyzator'],
      sign: 'H2 i CO2'
    })
  }),
  zespol({
    id: 'opozniony',
    name: 'Opóźniony z Natury',
    traction: 'elektryczny',
    level: 10,
    price: 43_000,
    speed: 7.5,
    seats: 90,
    pull: 2,
    comfort: 1.2,
    joke: 'Przyjeżdża dokładnie wtedy, gdy wszyscy poszli po hot doga.',
    look: look('kibel', 'plaski', 1.7, 6, kolory('#8d99a6', '#f2c230', '#56616c', '#6b757f'), 'dwa-pasy', {
      extras: ['pantograf', 'graffiti', 'wasy'],
      sign: '+40 MIN'
    })
  }),
  zespol({
    id: 'strus',
    name: 'Struś',
    traction: 'hybryda',
    level: 22,
    price: 255_000,
    speed: 19.5,
    seats: 72,
    pull: 0,
    comfort: 1.8,
    joke: 'Pędzi jak szalony, a na widok kontroli chowa dziób w tunelu.',
    look: look('szybki', 'szpic', 1.7, 6, kolory('#2f2b36', '#f3ede2', '#e58fa3', '#4a4453'), 'fala', {
      extras: ['pantograf', 'komin', 'klimatyzator']
    })
  }),
  zespol({
    id: 'kometa',
    name: 'Kometa z Koluszek',
    traction: 'wodor',
    level: 30,
    price: 675_000,
    speed: 22,
    seats: 100,
    pull: 1,
    comfort: 2,
    joke: 'Pojawia się raz na siedemdziesiąt sześć lat i też z innego peronu.',
    look: look('szybki', 'szpic', 1.8, 8, kolory('#1b1f4a', '#ffc72e', '#ff7a2f', '#2c3168'), 'skos', {
      extras: ['klimatyzator', 'flaga', 'latarnia'],
      sign: 'PERON 9'
    })
  }),
  lokomotywa({
    id: 'stalowy-dziadek',
    name: 'Stalowy Dziadek',
    traction: 'para',
    level: 6,
    price: 15_000,
    speed: 8,
    pull: 9,
    joke: 'Zanim ruszy, opowie, jak dawniej się ruszało.',
    look: look('parowoz', 'plaski', 1.7, 1, kolory('#4a4e55', '#c9a23a', '#4a4e55', '#33363b'), 'pas', {
      extras: ['komin', 'wasy', 'latarnia', 'zderzaki']
    })
  }),
  wagon({
    id: 'wagon-kolejka',
    name: 'Kolejka do Toalety',
    level: 4,
    price: 1200,
    speed: 11,
    seats: 22,
    comfort: 0.7,
    joke: 'Ma siedemnaście przedziałów i jedną klamkę, za to bardzo oblężoną.',
    look: look('wagon', 'plaski', 1.9, 1, kolory('#e7e2d3', '#3f86a8', '#e7e2d3', '#8b8a84'), 'okna', {
      extras: ['graffiti'],
      sign: 'ZAJĘTE'
    })
  }),
  wagon({
    id: 'wagon-boazeria',
    name: 'Salonka z Boazerią',
    level: 8,
    price: 2400,
    speed: 13,
    seats: 6,
    comfort: 2,
    joke: 'Paprotka, dywan na ścianie i herbata w szklance z koszyczkiem.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#7a4a24', '#e0b23a', '#7a4a24', '#4a2f1a'), 'okna', {
      extras: ['balkon', 'latarnia', 'flaga']
    })
  }),
  wagon({
    id: 'wagon-ciszy',
    name: 'Wagon Prawie Ciszy',
    level: 9,
    price: 6500,
    speed: 14,
    seats: 14,
    comfort: 1.6,
    joke: 'Wszyscy szepczą, tylko chipsy nie czytały regulaminu.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#dfe3ea', '#7b6fb0', '#4a4270', '#8c92a0'), 'fala', {
      extras: ['klimatyzator'],
      sign: 'CIIII'
    })
  }),
  tramwaj({
    id: 'tramwaj-pralka',
    name: 'Pralka Frania',
    city: 'Wykolejka',
    level: 6,
    price: 1950,
    speed: 7.5,
    seats: 14,
    comfort: 0.95,
    pull: 1,
    joke: 'Na łukach wiruje, a na pętli wypuszcza wodę.',
    look: look('tramwaj-stary', 'oply', 1.1, 1, kolory('#f1f4f4', '#5ab0c4', '#f1f4f4', '#b5bcbd'), 'gladki', {
      extras: ['pantograf', 'dzwonek'],
      sign: '40°C'
    })
  }),
  tramwaj({
    id: 'tramwaj-dzialkowy',
    name: 'Ekspres Działkowy',
    city: 'Wykolejka',
    level: 8,
    price: 6200,
    speed: 8,
    seats: 18,
    comfort: 1.05,
    pull: 1,
    joke: 'W sierpniu na każde miejsce przypada pasażer i wiadro śliwek.',
    look: look('tramwaj-kanciasty', 'plaski', 1.3, 1, kolory('#6fa84a', '#e8553a', '#6fa84a', '#8a5a34'), 'fala', {
      extras: ['pantograf', 'balkon', 'flaga'],
      sign: 'DZIAŁKI'
    })
  }),
  tramwaj({
    id: 'tramwaj-barowy',
    name: 'Bar Mleczny na Szynach',
    city: 'Wykolejka',
    level: 15,
    price: 21_000,
    speed: 8.5,
    seats: 20,
    comfort: 1.7,
    joke: 'Kto pierwszy usłyszy „leniwe raz”, ten wysiada najedzony.',
    look: look('tramwaj-pietrowy', 'plaski', 1.3, 1, kolory('#f7f3e6', '#5aa0c8', '#f7f3e6', '#c8b88a'), 'dol', {
      extras: ['pantograf', 'dzwonek', 'komin'],
      sign: 'BAR'
    })
  }),
  tramwaj({
    id: 'tramwaj-krancowka',
    name: 'Krańcówka Ekspres',
    city: 'Wykolejka',
    level: 25,
    price: 118_000,
    speed: 10.5,
    seats: 40,
    comfort: 2,
    pull: 1,
    joke: 'Jedzie tak szybko, że na końcówkę dojeżdża przed początkiem.',
    look: look('tramwaj-niski', 'szpic', 1.4, 5, kolory('#2b1f4a', '#ffc72e', '#e0483a', '#443566'), 'skos', {
      extras: ['pantograf', 'harmonia', 'klimatyzator', 'flaga'],
      sign: 'KRAŃCÓWKA'
    })
  }),
  zespol({
    id: 'drezyna-rowerowa',
    name: 'Tandem na Szynach',
    traction: 'reczny',
    level: 1,
    price: 90,
    speed: 6,
    seats: 2,
    pull: 0,
    comfort: 0.75,
    joke: 'Ten z tyłu przysięga, że też pedałuje.',
    look: look('drezyna', 'plaski', 0.9, 1, kolory('#3f8fc4', '#f2c230', '#3f8fc4', '#5b3a1f'), 'gladki', {extras: ['dzwonek', 'flaga']})
  }),
  lokomotywa({
    id: 'plug-sniezny',
    name: 'Pług Zaspany',
    operator: 'towarowe',
    traction: 'spalinowy',
    level: 6,
    price: 7000,
    speed: 8.5,
    pull: 6,
    joke: 'Odśnieża tor, a zaspy oddaje kierowcom z drogi obok.',
    look: look('maska', 'plaski', 1.6, 1, kolory('#f08a1c', '#2b2d33', '#f2c230', '#3a3a3c'), 'pas', {extras: ['komin', 'zderzaki']})
  }),
  zespol({
    id: 'swiateczny',
    name: 'Świąteczny Ekspres',
    traction: 'elektryczny',
    level: 9,
    price: 30_000,
    speed: 12,
    seats: 34,
    pull: 1,
    comfort: 1.6,
    joke: 'Staje przy każdym kominie, a rozkład zna tylko renifer.',
    look: look('zespol-nowy', 'oply', 1.6, 3, kolory('#c2262c', '#f4efe2', '#a81e26', '#f2f6fa'), 'fala', {
      extras: ['pantograf'],
      sign: 'HO HO HO'
    })
  }),
  lokomotywa({
    id: 'widmo',
    name: 'Pociąg Widmo',
    traction: 'para',
    level: 11,
    price: 44_000,
    speed: 12,
    pull: 9,
    joke: 'Kursuje codziennie, ale o czasie nie widział go jeszcze nikt.',
    look: look('parowoz', 'plaski', 1.7, 1, kolory('#8fcdb8', '#d8fff0', '#8fcdb8', '#5f9c8c'), 'gladki', {
      extras: ['komin', 'latarnia', 'zderzaki'],
      sign: 'WIDMO'
    })
  }),
  lokomotywa({
    id: 'zimorodek',
    name: 'Zimorodek',
    traction: 'wodor',
    level: 27,
    price: 360_000,
    speed: 22,
    pull: 13,
    joke: 'Nurkuje w tunel bez plusku i wynurza się dwa powiaty dalej.',
    look: look('skrzynia', 'szpic', 2, 1, kolory('#1487c9', '#f28a2b', '#1487c9', '#0f5f96'), 'dol', {
      extras: ['klimatyzator'],
      sign: 'H2 PLUSK'
    })
  }),
  wagon({
    id: 'wagon-koza',
    name: 'Wagon z Kozą',
    level: 3,
    price: 900,
    speed: 8.5,
    seats: 14,
    comfort: 1.1,
    joke: 'Piecyk grzeje trzy miejsca, a czwarte zajmuje kot.',
    look: look('wagon', 'plaski', 1.5, 1, kolory('#8a3f2a', '#e3c98a', '#8a3f2a', '#4a3a30'), 'gladki', {extras: ['balkon', 'latarnia']})
  }),
  wagon({
    id: 'wagon-widokowy',
    name: 'Wagon pod Chmurką',
    level: 11,
    price: 8200,
    speed: 14,
    seats: 13,
    comfort: 1.9,
    joke: 'Szyba na suficie, więc deszcz ogląda się na siedząco.',
    look: look('wagon', 'plaski', 1.8, 1, kolory('#1f5f6b', '#f0c46a', '#1f5f6b', '#dfe6e4'), 'okna', {sign: 'PANORAMA'})
  }),
  tramwaj({
    id: 'tramwaj-szlifierka',
    name: 'Szlifierka Nocna',
    city: 'Wykolejka',
    level: 7,
    price: 710,
    speed: 9,
    seats: 8,
    comfort: 0.8,
    pull: 1,
    joke: 'Szlifuje szyny i nerwy, jedno i drugie na błysk.',
    look: look('tramwaj-kanciasty', 'plaski', 1.3, 1, kolory('#f2b51c', '#23252b', '#f2b51c', '#5a5d61'), 'dol', {
      extras: ['pantograf'],
      sign: 'SERWIS'
    })
  })
]
export const VEHICLE_LIST: readonly Vehicle[] = [
  ...POCZATEK,
  ...TABOR_POLREGIO,
  ...TABOR_REGIONALNY,
  ...TABOR_INTERCITY,
  ...LOKOMOTYWY_TOWAROWE,
  ...MUZEUM,
  ...WAGONY_TOWAROWE,
  ...WAGONY_NA_TOWAR,
  ...LODZKIE,
  ...TRAMWAJE_POLSKIE,
  ...TRAMWAJE_ZAGRANICZNE,
  ...ZMYSLONE,
  ...EKSPRESY,
  ...AUTOBUSY_POLSKIE,
  ...AUTOBUSY_MIAST,
  ...AUTOBUSY_SWIATA,
  ...TROLEJBUSY,
  ...CIEZAROWKI
]

export const VEHICLES: ReadonlyMap<string, Vehicle> = new Map(VEHICLE_LIST.map(v => [v.id, v]))
const statki = new Map<string, Vehicle>()
const STATEK = 'statek:'
/** Pod tym numerem statek z kapitanem jest w spisie pojazdów */
export const jakoPojazd = (type: string): string => STATEK + type

/** Statek z kapitanem ma kurs, pasażerów i bilety jak pociąg, więc kto o niego pyta, dostaje taki sam opis */
function zeStatku(id: string): Vehicle | undefined {
  const t = id.startsWith(STATEK) ? STATKI.get(id.slice(STATEK.length)) : undefined
  if (!t) return undefined
  const ludzi = ludziNa(t)
  const sections = 1 + Math.ceil(ludzi / 45)
  const kolor = t.colors[0]!
  const v: Vehicle = {
    id,
    name: t.name,
    ...(t.real && {model: t.real}),
    class: 'statek',
    level: t.level,
    price: t.price,
    speed: t.speed,
    pull: 0,
    seats: ludzi,
    ...(t.group === 'praca' && t.hold && {cargo: t.hold}),
    comfort: t.komfort ?? 1.3,
    joke: t.joke,
    look: {
      body: 'skrzynia',
      nose: 'plaski',
      length: t.length / sections,
      sections,
      colors: {body: kolor, accent: kolor, front: kolor, roof: '#f4f1e8'},
      pattern: 'gladki'
    }
  }
  statki.set(id, v)
  return v
}

export const vehicle = (id: string): Vehicle => {
  const found = VEHICLES.get(id) ?? statki.get(id) ?? zeStatku(id)
  if (!found) throw new Error(`Nieznany pojazd: ${id}`)
  return found
}
