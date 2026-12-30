import type {Cecha} from '../cechy.ts'
import type {Body, Pattern, Vehicle, VehicleLook} from './types.ts'

// Autobusy i trolejbusy. Różnią się charakterem, a nie tylko miejscem w tabelce: jeden wozi dzieci, drugi turystów, trzeci wjedzie
// tam, gdzie nikt. Co który dodatek robi, mówi shared/cechy.ts.

type Opis = Omit<Vehicle, 'class' | 'traction' | 'pull' | 'price' | 'cargo' | 'operator'> & {traction?: Vehicle['traction']}

/** Ile warty jest dodatek przy kupnie */
const DODATEK: Record<Cecha, number> = {
  pietrowy: 0.25,
  nocny: 0.12,
  szkolny: 0.12,
  tlok: 0.15,
  maly: 0.1,
  gorski: 0.12,
  daleki: 0.18,
  wesoly: 0.15,
  zastepczy: 0.12,
  niska: 0.1,
  szczudla: 0.35
}

/**
 * Cena wychodzi z tego, co autobus umie, i rośnie z poziomem tak jak u pociągów: za tyle samo miejsc, prędkości i wygody płaci
 * się podobnie, więc bez kosztu torów autobus nie przebija kolei, tylko zaczyna się od niego łatwiej.
 */
const cena = ({level, seats, comfort, speed, cechy = []}: Opis, razy = 1): number => {
  const raw = razy * (8 + 2.8 * level) * seats * comfort * speed * (1 + cechy.reduce((sum, c) => sum + DODATEK[c], 0))
  const step = raw < 1000 ? 10 : raw < 5000 ? 50 : 100
  return Math.round(raw / step) * step
}

export const autobus = (v: Opis): Vehicle => ({class: 'autobus', traction: 'spalinowy', pull: 0, price: cena(v), ...v})
/** Tańszy od spalinowego, bo drut trzeba powiesić samemu */
const trolejbus = (v: Opis): Vehicle => ({class: 'trolejbus', traction: 'elektryczny', pull: 0, price: cena(v, 0.8), ...v})

export const kolory = (body: string, accent: string, front: string, roof: string): VehicleLook['colors'] => ({body, accent, front, roof})
export const look = (
  body: Body,
  length: number,
  sections: number,
  colors: VehicleLook['colors'],
  pattern: Pattern,
  more: Pick<VehicleLook, 'extras' | 'sign'> & {nose?: VehicleLook['nose']} = {}
): VehicleLook => ({body, nose: 'plaski', length, sections, colors, pattern, ...more})

export const AUTOBUSY_POLSKIE: readonly Vehicle[] = [
  autobus({
    id: 'autosan-h9',
    name: 'Sanok na Słowo Honoru',
    model: 'Autosan H9-21',
    city: 'Sanok',
    level: 1,
    speed: 6,
    seats: 8,
    comfort: 0.75,
    cechy: ['maly'],
    joke: 'Drzwi zamyka ostatni pasażer, najlepiej z rozbiegu.',
    look: look('autobus-kanciasty', 1, 1, kolory('#f3ecd8', '#c8372b', '#f3ecd8', '#d9d2bf'), 'dol', {sign: 'GMINA'})
  }),
  autobus({
    id: 'nysa',
    name: 'Nyska z Kiełbasą',
    model: 'ZSD Nysa 522',
    city: 'Nysa',
    level: 1,
    speed: 6.5,
    seats: 5,
    comfort: 0.7,
    cechy: ['maly'],
    joke: 'Po kursie zamienia się w grill, a pasażerowie w kolejkę.',
    look: look('busik', 0.9, 1, kolory('#4f8fb5', '#f2ede0', '#4f8fb5', '#f2ede0'), 'dol', {sign: 'Z ROŻNA'})
  }),
  autobus({
    id: 'ogorek',
    name: 'Ogórek z Demobilu',
    model: 'Jelcz 043',
    city: 'Jelcz-Laskowice',
    level: 2,
    speed: 5.5,
    seats: 10,
    comfort: 1,
    cechy: ['daleki'],
    joke: 'Zielony tylko z nazwy, za to kiszony od środka każdego lipca.',
    look: look('ogorek', 1.2, 1, kolory('#c33a2c', '#f3e6c4', '#f3e6c4', '#f3e6c4'), 'dol', {extras: ['bagaznik'], sign: 'WCZASY'})
  }),
  autobus({
    id: 'gimbus',
    name: 'Gimbus Wagarowicz',
    model: 'Autosan H9-20S',
    level: 2,
    speed: 6,
    seats: 9,
    comfort: 0.8,
    cechy: ['szkolny'],
    joke: 'Rano wiezie całą klasę, o ósmej wypuszcza już tylko pół.',
    look: look('autobus-kanciasty', 1, 1, kolory('#f28c1b', '#2b2b30', '#f28c1b', '#f6ede0'), 'pas', {sign: 'SZKOŁA'})
  }),
  autobus({
    id: 'ikarus-260',
    name: 'Kwadratowy Madziar',
    model: 'Ikarus 260',
    level: 3,
    speed: 5.5,
    seats: 14,
    comfort: 0.75,
    joke: 'Grzeje w lipcu, wieje w styczniu, a drzwi mówią „pssst” wszystkim naraz.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#c9302a', '#f2dfa6', '#c9302a', '#d8d2c4'), 'gladki')
  }),
  autobus({
    id: 'ikarus-280',
    name: 'Harmonia bez Harmonisty',
    model: 'Ikarus 280',
    level: 4,
    speed: 5.5,
    seats: 22,
    comfort: 0.72,
    cechy: ['tlok'],
    joke: 'Na zakrętach gra przegub, a w środku śpiewa cała linia.',
    look: look('autobus-kanciasty', 0.95, 2, kolory('#c9302a', '#f2dfa6', '#c9302a', '#d8d2c4'), 'gladki', {extras: ['harmonia']})
  }),
  autobus({
    id: 'jelcz-pr110',
    name: 'Licencjat z Francji',
    model: 'Jelcz PR110U',
    level: 4,
    speed: 6,
    seats: 15,
    comfort: 0.85,
    joke: 'Licencję ma francuską, a maniery już nasze.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#e9e2cf', '#2f6db0', '#2f6db0', '#d8d2c4'), 'dol')
  }),
  autobus({
    id: 'jelcz-120m',
    name: 'Klekot Klasy Średniej',
    model: 'Jelcz 120M',
    level: 5,
    speed: 6.5,
    seats: 15,
    comfort: 0.95,
    joke: 'Każda śrubka gra inną melodię, a szyby robią za basy.',
    look: look('autobus-kanciasty', 1.25, 1, kolory('#f4f1ea', '#3a9a4a', '#3a9a4a', '#c9cdc9'), 'dwa-pasy')
  }),
  autobus({
    id: 'za-pociag',
    name: 'Zamiast Pociągu',
    level: 5,
    speed: 7,
    seats: 14,
    comfort: 0.8,
    cechy: ['zastepczy'],
    joke: 'Odjeżdża spod dworca, tylko nikt nie wie, z której strony.',
    look: look('autokar', 1.2, 1, kolory('#f6f6f2', '#d4322a', '#f6f6f2', '#dcdcd6'), 'pas', {sign: 'ZA POCIĄG'})
  }),
  autobus({
    id: 'autosan-h10',
    name: 'Ekspres do Cioci',
    model: 'Autosan H10-10',
    level: 6,
    speed: 8,
    seats: 13,
    comfort: 1.15,
    cechy: ['daleki'],
    joke: 'Staje przy każdym krzyżu, a przy cioci dwa razy.',
    look: look('autokar', 1.25, 1, kolory('#f2ede0', '#d0702a', '#d0702a', '#e6e0d0'), 'skos', {sign: 'POSPIESZNY'})
  }),
  autobus({
    id: 'nocny-marek',
    name: 'Nocny Marek',
    level: 6,
    speed: 6.5,
    seats: 14,
    comfort: 1,
    cechy: ['nocny'],
    joke: 'W dzień śpi na zajezdni i prosi, żeby nie trzaskać drzwiami.',
    look: look('autobus-niski', 1.25, 1, kolory('#20264a', '#f3d25a', '#20264a', '#2d3562'), 'fala', {sign: 'N44'})
  }),
  autobus({
    id: 'solaris-9',
    name: 'Jamnik Szczeniak',
    model: 'Solaris Urbino 9 LE',
    city: 'Bolechowo',
    level: 7,
    speed: 7,
    seats: 11,
    comfort: 1.2,
    cechy: ['maly', 'niska'],
    joke: 'Wciśnie się wszędzie i na każdym rogu musi się zatrzymać.',
    look: look('autobus-niski', 0.95, 1, kolory('#f3f5f4', '#3fae49', '#23282c', '#dfe4e2'), 'fala', {nose: 'skosny'})
  }),
  autobus({
    id: 'dyskobus',
    name: 'Dyskoteka na Kołach',
    level: 7,
    speed: 6,
    seats: 12,
    comfort: 1.05,
    cechy: ['wesoly', 'nocny'],
    joke: 'Kula lustrzana jest z tyłu, a kierowca puszcza tylko lata osiemdziesiąte.',
    look: look('ogorek', 1.15, 1, kolory('#7a2f8f', '#f7c948', '#e2589b', '#5b2070'), 'fala', {extras: ['latarnia'], sign: 'HIT ZA HITEM'})
  }),
  autobus({
    id: 'man-ng',
    name: 'Lew z Bawarii',
    model: 'MAN NG 313',
    level: 8,
    speed: 6.5,
    seats: 26,
    comfort: 0.95,
    cechy: ['tlok'],
    joke: 'Przyjechał jako używany i nikomu nie powiedział, ile miał w paszporcie.',
    look: look('autobus-niski', 1, 2, kolory('#e4e6e8', '#c8202d', '#c8202d', '#c4c8cc'), 'dol', {extras: ['harmonia', 'klimatyzator']})
  }),
  autobus({
    id: 'solaris-12',
    name: 'Jamnik Miejski',
    model: 'Solaris Urbino 12',
    city: 'Bolechowo',
    level: 9,
    speed: 7,
    seats: 17,
    comfort: 1.25,
    cechy: ['niska'],
    joke: 'Klęka przed babcią na każdym przystanku i nie marudzi.',
    look: look('autobus-niski', 1.25, 1, kolory('#f6c81f', '#c8202d', '#23282c', '#e9e2c8'), 'dol', {
      nose: 'skosny',
      extras: ['klimatyzator']
    })
  }),
  autobus({
    id: 'weselny',
    name: 'Autobus Weselny',
    level: 10,
    speed: 7.5,
    seats: 18,
    comfort: 1.3,
    cechy: ['wesoly', 'daleki'],
    joke: 'Wraca o świcie, wolniej i z całą kapelą na tylnym siedzeniu.',
    look: look('autokar', 1.3, 1, kolory('#fbf7f2', '#e58fa3', '#fbf7f2', '#f3e4e4'), 'fala', {extras: ['flaga'], sign: 'GORZKO!'})
  }),
  autobus({
    id: 'solaris-18',
    name: 'Jamnik z Dłuższym Tułowiem',
    model: 'Solaris Urbino 18',
    city: 'Bolechowo',
    level: 12,
    speed: 7,
    seats: 27,
    comfort: 1.2,
    cechy: ['tlok', 'niska'],
    joke: 'Przód jest już na placu, a tył jeszcze myśli o poprzednim przystanku.',
    look: look('autobus-niski', 1, 2, kolory('#d0252c', '#f6f1e6', '#23282c', '#e7e3da'), 'dol', {
      nose: 'skosny',
      extras: ['harmonia', 'klimatyzator']
    })
  }),
  autobus({
    id: 'solaris-e',
    name: 'Jamnik na Baterie',
    model: 'Solaris Urbino 12 electric',
    city: 'Bolechowo',
    traction: 'elektryczny',
    level: 13,
    speed: 7.5,
    seats: 17,
    comfort: 1.5,
    cechy: ['niska'],
    joke: 'Podjeżdża tak cicho, że gołębie składają skargi.',
    look: look('autobus-niski', 1.25, 1, kolory('#f3f5f4', '#1fa39a', '#1c2226', '#1fa39a'), 'fala', {nose: 'skosny', extras: ['baterie']})
  }),
  autobus({
    id: 'solaris-h2',
    name: 'Jamnik na Wodę',
    model: 'Solaris Urbino 18 hydrogen',
    city: 'Bolechowo',
    traction: 'wodor',
    level: 17,
    speed: 7.5,
    seats: 26,
    comfort: 1.55,
    cechy: ['tlok', 'niska'],
    joke: 'Z rury kapie sama woda, więc zimą zostawia za sobą lodowisko.',
    look: look('autobus-niski', 1, 2, kolory('#e8f4f8', '#2d7fc4', '#1c2226', '#2d7fc4'), 'skos', {
      nose: 'skosny',
      extras: ['harmonia', 'baterie'],
      sign: 'H2O'
    })
  })
]

export const AUTOBUSY_SWIATA: readonly Vehicle[] = [
  autobus({
    id: 'pesero',
    name: 'Kaktus w Doniczce',
    model: 'pesero, mikrobus miejski',
    city: 'Meksyk',
    country: 'MX',
    level: 2,
    speed: 6.5,
    seats: 7,
    comfort: 0.75,
    cechy: ['maly'],
    joke: 'Pieniądze podaje się do przodu, a reszta wraca z pozdrowieniami.',
    look: look('busik', 1, 1, kolory('#f0efe8', '#2f8f4e', '#2f8f4e', '#f0efe8'), 'dol', {sign: 'CENTRO'})
  }),
  autobus({
    id: 'jeepney',
    name: 'Król Drogi z Manili',
    model: 'jeepney Sarao',
    city: 'Manila',
    country: 'PH',
    level: 3,
    speed: 6,
    seats: 9,
    comfort: 0.8,
    cechy: ['wesoly', 'maly'],
    joke: 'Ma więcej lusterek niż pasażerów i konia na masce dla przyczepności.',
    look: look('jeepney', 1.1, 1, kolory('#d5dbe0', '#e0322f', '#f4c430', '#2f6fc0'), 'dwa-pasy', {
      extras: ['bagaznik', 'flaga'],
      sign: 'BUHAY'
    })
  }),
  autobus({
    id: 'karosa',
    name: 'Knedel na Kołach',
    model: 'Karosa B 731',
    city: 'Praga',
    country: 'CZ',
    level: 3,
    speed: 6,
    seats: 13,
    comfort: 0.85,
    joke: 'Prosi o zakończenie wsiadania, jakby zapraszała na bal.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#c8262e', '#f3ead2', '#c8262e', '#e2dac6'), 'dol')
  }),
  autobus({
    id: 'matatu',
    name: 'Głośnik z Nairobi',
    model: 'matatu Isuzu NQR',
    city: 'Nairobi',
    country: 'KE',
    level: 4,
    speed: 7.5,
    seats: 10,
    comfort: 0.85,
    cechy: ['wesoly', 'nocny'],
    joke: 'Najpierw słychać linię basu, a dopiero potem linię autobusową.',
    look: look('busik', 1.15, 1, kolory('#2a1f4d', '#ff3f7f', '#28d3c8', '#1b1433'), 'skos', {
      extras: ['latarnia', 'graffiti'],
      sign: 'BASS'
    })
  }),
  autobus({
    id: 'laz-695',
    name: 'Lwów na Wakacjach',
    model: 'LAZ-695',
    city: 'Lwów',
    country: 'UA',
    level: 4,
    speed: 6,
    seats: 12,
    comfort: 1,
    cechy: ['daleki'],
    joke: 'Wloty powietrza ma jak uszy i naprawdę słucha, co się mówi z tyłu.',
    look: look('ogorek', 1.15, 1, kolory('#e8ecec', '#3aa0b8', '#3aa0b8', '#f4f4ee'), 'pas')
  }),
  autobus({
    id: 'postauto',
    name: 'Żółta Trąbka',
    model: 'Saurer 3 DUK',
    city: 'Berno',
    country: 'CH',
    level: 5,
    speed: 6.5,
    seats: 11,
    comfort: 1.2,
    cechy: ['gorski', 'maly'],
    joke: 'Na serpentynach gra trzy nuty, a owce ustawiają się do zdjęcia.',
    look: look('ogorek', 1.05, 1, kolory('#f5c400', '#2a2a2c', '#f5c400', '#f6f1df'), 'pas', {extras: ['bagaznik'], sign: 'ALPY'})
  }),
  autobus({
    id: 'szkolny-usa',
    name: 'Żółty Postrach Poranka',
    model: 'Blue Bird Vision',
    city: 'Springfield',
    country: 'US',
    level: 5,
    speed: 6.5,
    seats: 16,
    comfort: 0.8,
    cechy: ['szkolny'],
    joke: 'Gdy wysuwa znak stop, staje nawet rozmowa na tylnym siedzeniu.',
    look: look('szkolny', 1.35, 1, kolory('#f6b21b', '#1f1f22', '#f6b21b', '#f8f4ea'), 'dwa-pasy', {sign: 'SCHOOL BUS'})
  }),
  autobus({
    id: 'hipisbus',
    name: 'Pokój, Miłość i Olej',
    model: 'Volkswagen T1',
    city: 'San Francisco',
    country: 'US',
    level: 5,
    speed: 6,
    seats: 6,
    comfort: 1.3,
    cechy: ['wesoly', 'maly'],
    joke: 'Jedzie tam, gdzie wiatr, zwłaszcza z górki.',
    look: look('busik', 0.9, 1, kolory('#59b3a6', '#f7f1e1', '#59b3a6', '#f7f1e1'), 'dol', {
      nose: 'oply',
      extras: ['graffiti'],
      sign: 'PEACE'
    })
  }),
  autobus({
    id: 'indyjski',
    name: 'Trąbić Proszę',
    model: 'Ashok Leyland Viking',
    city: 'Jaipur',
    country: 'IN',
    level: 6,
    speed: 6,
    seats: 18,
    comfort: 0.8,
    cechy: ['wesoly'],
    joke: 'Klakson zużywa się szybciej niż opony i tak ma być.',
    look: look('malowany', 1.25, 1, kolory('#e8542a', '#1f9e8f', '#f5b52e', '#d63a7a'), 'fala', {extras: ['bagaznik'], sign: 'HORN OK'})
  }),
  autobus({
    id: 'karaczi',
    name: 'Dzwoneczek z Karaczi',
    model: 'Bedford Rocket',
    city: 'Karaczi',
    country: 'PK',
    level: 7,
    speed: 6,
    seats: 15,
    comfort: 0.95,
    cechy: ['wesoly', 'gorski'],
    joke: 'Malowano go dłużej, niż budowano, i nadal schnie jeden paw.',
    look: look('malowany', 1.2, 1, kolory('#1f6f5c', '#f2c230', '#d63a3a', '#2a4fa0'), 'dwa-pasy', {
      extras: ['bagaznik', 'dzwonek', 'latarnia'],
      sign: 'PAW'
    })
  }),
  autobus({
    id: 'paryski-balkon',
    name: 'Balkon na Kołach',
    model: 'Renault TN4H',
    city: 'Paryż',
    country: 'FR',
    level: 7,
    speed: 5.5,
    seats: 13,
    comfort: 1.35,
    cechy: ['pietrowy'],
    joke: 'Na tylnym pomoście wszyscy palili, dziś już tylko wzdychają.',
    look: look('ogorek', 1.15, 1, kolory('#2f6b4a', '#f3ead2', '#f3ead2', '#f3ead2'), 'dol', {extras: ['balkon', 'dzwonek'], sign: 'OPÉRA'})
  }),
  autobus({
    id: 'cygaro',
    name: 'Cygaro z Budapesztu',
    model: 'Ikarus 55 Lux',
    city: 'Budapeszt',
    country: 'HU',
    level: 8,
    speed: 7.5,
    seats: 13,
    comfort: 1.35,
    cechy: ['daleki'],
    joke: 'Silnik ma w kufrze, a walizki trzyma w sercu.',
    look: look('ogorek', 1.3, 1, kolory('#2d6fae', '#f1e6c8', '#f1e6c8', '#2d6fae'), 'skos', {nose: 'oply', sign: 'BALATON'})
  }),
  autobus({
    id: 'akwarium',
    name: 'Akwarium z Manhattanu',
    model: 'GM New Look TDH-5303',
    city: 'Nowy Jork',
    country: 'US',
    level: 8,
    speed: 6.5,
    seats: 19,
    comfort: 1.05,
    joke: 'Szyba jest tak wypukła, że widać w niej jutrzejszy korek.',
    look: look('akwarium', 1.3, 1, kolory('#cfd6da', '#2f8f6f', '#2f8f6f', '#f1f1ec'), 'okna', {nose: 'oply', sign: 'BROADWAY'})
  }),
  autobus({
    id: 'maltanczyk',
    name: 'Święty Obrazek',
    model: 'Bedford SB, Malta',
    city: 'Valletta',
    country: 'MT',
    level: 9,
    speed: 6,
    seats: 13,
    comfort: 1.25,
    cechy: ['pietrowy', 'wesoly'],
    joke: 'Kierowca ma obok siebie ołtarzyk i korzysta z niego na zakrętach.',
    look: look('ogorek', 1.15, 1, kolory('#f29a1f', '#c8322a', '#f7e3a8', '#f7f1e1'), 'dol', {extras: ['zderzaki'], sign: 'VALLETTA'})
  }),
  autobus({
    id: 'camello',
    name: 'Wielbłąd z Hawany',
    model: 'Camello M2',
    city: 'Hawana',
    country: 'CU',
    level: 9,
    speed: 5.5,
    seats: 32,
    comfort: 0.7,
    cechy: ['tlok'],
    joke: 'Ma dwa garby i trzystu znajomych, z których każdy wysiada za chwilę.',
    look: look('camello', 1.05, 2, kolory('#e58aa0', '#f4efe2', '#d8697f', '#e58aa0'), 'gladki', {sign: 'GUAGUA'})
  }),
  autobus({
    id: 'routemaster',
    name: 'Czerwony Parasol',
    model: 'AEC Routemaster',
    city: 'Londyn',
    country: 'GB',
    level: 10,
    speed: 6,
    seats: 21,
    comfort: 1.2,
    cechy: ['pietrowy'],
    joke: 'Na górze zawsze pada, nawet jeśli na dole jest tylko pochmurno.',
    look: look('pietrus', 1.05, 1, kolory('#c4161c', '#f2e6c4', '#c4161c', '#c4161c'), 'pas', {extras: ['balkon'], sign: 'PICCADILLY'})
  }),
  autobus({
    id: 'japonski',
    name: 'Ukłon o 7:02',
    model: 'Isuzu Erga Mio',
    city: 'Kioto',
    country: 'JP',
    level: 10,
    speed: 7,
    seats: 13,
    comfort: 1.5,
    cechy: ['niska', 'maly'],
    joke: 'Spóźnił się raz, w 1987 roku, i do dziś przeprasza.',
    look: look('autobus-niski', 1, 1, kolory('#b9d8b0', '#2f7a4a', '#f3f5ee', '#f3f5ee'), 'dol', {extras: ['klimatyzator'], sign: '7:02'})
  }),
  autobus({
    id: 'berlinski',
    name: 'Duży Żółty',
    model: 'MAN SD 202',
    city: 'Berlin',
    country: 'DE',
    level: 12,
    speed: 6.5,
    seats: 26,
    comfort: 1.1,
    cechy: ['pietrowy'],
    joke: 'Z góry widać mur, którego nie ma, i kolejkę po kebab, która jest.',
    look: look('pietrus', 1.2, 1, kolory('#f4c81c', '#2a2a2c', '#f4c81c', '#f4c81c'), 'pas', {sign: 'ZOO'})
  }),
  autobus({
    id: 'islandzki',
    name: 'Autobus po Lodowcu',
    model: 'Neoplan na kołach od ładowarki',
    city: 'Vik',
    country: 'IS',
    level: 13,
    speed: 7,
    seats: 14,
    comfort: 1.6,
    cechy: ['gorski', 'pietrowy'],
    joke: 'Dziury w drodze omijają go same.',
    look: look('lodowiec', 1.15, 1, kolory('#f5f7f8', '#c8262e', '#23282c', '#dfe6ea'), 'skos', {extras: ['bagaznik'], sign: 'ICE'})
  }),
  autobus({
    id: 'hongkonski',
    name: 'Klimatyzacja na Piętrze',
    model: 'Dennis Trident 3',
    city: 'Hongkong',
    country: 'HK',
    level: 15,
    speed: 7,
    seats: 34,
    comfort: 1.3,
    cechy: ['pietrowy', 'niska'],
    joke: 'W środku jest osiemnaście stopni, więc turyści wsiadają w kurtkach.',
    look: look('pietrus', 1.3, 1, kolory('#e9e2d0', '#c8262e', '#c8262e', '#e9e2d0'), 'skos', {extras: ['klimatyzator'], sign: 'PEAK'})
  }),
  autobus({
    id: 'kurytyba',
    name: 'Trzy w Jednym',
    model: 'Volvo B12M, dwa przeguby',
    city: 'Kurytyba',
    country: 'BR',
    level: 16,
    speed: 7.5,
    seats: 40,
    comfort: 1.05,
    cechy: ['tlok', 'niska'],
    joke: 'Kto wsiadł z tyłu, ten na placu jest kwadrans po kierowcy.',
    look: look('autobus-niski', 0.95, 3, kolory('#d6272c', '#f2f0ea', '#1c2226', '#d6272c'), 'gladki', {
      extras: ['harmonia', 'klimatyzator'],
      sign: 'EXPRESSO'
    })
  }),
  autobus({
    id: 'szczudlarz',
    name: 'Autobus na Szczudłach',
    model: 'TEB-1',
    city: 'Qinhuangdao',
    country: 'CN',
    traction: 'elektryczny',
    level: 20,
    speed: 7,
    seats: 38,
    comfort: 1.5,
    cechy: ['szczudla'],
    joke: 'Korek przejeżdża pod nim i macha.',
    look: look('szczudla', 1.4, 2, kolory('#f3f6f8', '#2f7fd0', '#23303c', '#dfe7ee'), 'fala', {nose: 'oply', extras: ['klimatyzator']})
  })
]

export const TROLEJBUSY: readonly Vehicle[] = [
  trolejbus({
    id: 'ziu-9',
    name: 'Zina bez Zmartwień',
    model: 'ZiU-9 (ZiU-682)',
    city: 'Saratów',
    country: 'RU',
    level: 4,
    speed: 6,
    seats: 17,
    comfort: 0.72,
    joke: 'Brzęczy jak lodówka, tylko w środku jest cieplej.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#e8e4d8', '#3f7fb8', '#3f7fb8', '#d6d0c2'), 'dol', {extras: ['palaki']})
  }),
  trolejbus({
    id: 'jelcz-pr110e',
    name: 'Dorsz z Odzysku',
    model: 'Jelcz PR110E',
    city: 'Gdynia',
    level: 4,
    speed: 6,
    seats: 14,
    comfort: 0.85,
    joke: 'Był zwykłym autobusem, dopóki ktoś nie podłączył go do prądu.',
    look: look('autobus-kanciasty', 1.2, 1, kolory('#2f62a8', '#f2e6b8', '#f2e6b8', '#d8d2c4'), 'dol', {extras: ['palaki'], sign: 'ORŁOWO'})
  }),
  trolejbus({
    id: 'skoda-9tr',
    name: 'Rogacz z Ostrowa',
    model: 'Škoda 9 Tr',
    city: 'Ostrów nad Ohrzą',
    country: 'CZ',
    level: 5,
    speed: 6,
    seats: 13,
    comfort: 1.05,
    joke: 'Pół świata nim jeździło, a drugie pół właśnie czeka na przystanku.',
    look: look('ogorek', 1.15, 1, kolory('#c8262e', '#f3ead2', '#f3ead2', '#f3ead2'), 'dol', {extras: ['palaki']})
  }),
  trolejbus({
    id: 'babcia-valparaiso',
    name: 'Babcia z Valparaíso',
    model: 'Pullman-Standard 43CX',
    city: 'Valparaíso',
    country: 'CL',
    level: 7,
    speed: 5.5,
    seats: 13,
    comfort: 1.4,
    cechy: ['pietrowy', 'gorski'],
    joke: 'Rocznik 1946, pod górę wchodzi szybciej niż wnuki.',
    look: look('akwarium', 1.15, 1, kolory('#2f7a4a', '#f3ead2', '#f3ead2', '#f3ead2'), 'dol', {
      nose: 'oply',
      extras: ['palaki', 'zderzaki']
    })
  }),
  trolejbus({
    id: 'skoda-15tr',
    name: 'Kanapka z Pilzna',
    model: 'Škoda 15 Tr',
    city: 'Pilzno',
    country: 'CZ',
    level: 8,
    speed: 6.5,
    seats: 26,
    comfort: 0.9,
    cechy: ['tlok'],
    joke: 'Dwa kawałki trolejbusu, a pośrodku ludzie i gumowa harmonia.',
    look: look('autobus-kanciasty', 1, 2, kolory('#f3c51c', '#2f7a3a', '#f3c51c', '#e8e0c8'), 'dol', {extras: ['palaki', 'harmonia']})
  }),
  trolejbus({
    id: 'maz-203t',
    name: 'Krótkie Spięcie',
    model: 'MAZ-203T',
    city: 'Tychy',
    level: 9,
    speed: 7,
    seats: 17,
    comfort: 1.1,
    bateria: 8,
    cechy: ['niska'],
    joke: 'Iskrzy między nim a siecią, ale to poważny związek.',
    look: look('autobus-niski', 1.25, 1, kolory('#d8252c', '#f4d23a', '#23282c', '#f1ece0'), 'skos', {extras: ['palaki', 'klimatyzator']})
  }),
  trolejbus({
    id: 'san-francisco-tr',
    name: 'Górka za Górką',
    model: 'ETI 14 TrSF',
    city: 'San Francisco',
    country: 'US',
    level: 10,
    speed: 7,
    seats: 18,
    comfort: 1.2,
    cechy: ['gorski'],
    joke: 'Pod górę patrzy w niebo, a z górki zamyka oczy.',
    look: look('autobus-niski', 1.25, 1, kolory('#e9e6dc', '#c8502a', '#8f2f22', '#cfcabc'), 'dwa-pasy', {
      extras: ['palaki'],
      sign: 'MARKET ST'
    })
  }),
  trolejbus({
    id: 'ursus-lublin',
    name: 'Koziołek z Rogami',
    model: 'Ursus CS62LT',
    city: 'Lublin',
    level: 11,
    speed: 7,
    seats: 17,
    comfort: 1.3,
    bateria: 14,
    cechy: ['niska'],
    joke: 'Rogi ma na dachu, a upór w papierach.',
    look: look('autobus-niski', 1.25, 1, kolory('#f3f3ee', '#d8252c', '#2f8f3a', '#e4e4dc'), 'fala', {extras: ['palaki', 'baterie']})
  }),
  trolejbus({
    id: 'trollino-12',
    name: 'Śledź pod Prądem',
    model: 'Solaris Trollino 12',
    city: 'Gdynia',
    level: 13,
    speed: 7.5,
    seats: 18,
    comfort: 1.4,
    bateria: 24,
    cechy: ['niska'],
    joke: 'Objeżdża remont na baterii i udaje, że to normalna trasa.',
    look: look('autobus-niski', 1.25, 1, kolory('#2f62a8', '#f4d23a', '#23282c', '#2f62a8'), 'fala', {
      nose: 'skosny',
      extras: ['palaki', 'baterie', 'klimatyzator']
    })
  }),
  trolejbus({
    id: 'meksyk-tr',
    name: 'Sombrero na Drucie',
    model: 'Yutong ZK5120C',
    city: 'Meksyk',
    country: 'MX',
    level: 14,
    speed: 7.5,
    seats: 20,
    comfort: 1.35,
    bateria: 30,
    cechy: ['wesoly', 'niska'],
    joke: 'Jedzie bez hałasu, więc mariachi muszą nadrabiać.',
    look: look('autobus-niski', 1.3, 1, kolory('#2f6fc0', '#f3f5f4', '#1c2226', '#f3f5f4'), 'skos', {
      extras: ['palaki', 'baterie'],
      sign: 'COYOACÁN'
    })
  }),
  trolejbus({
    id: 'trollino-18',
    name: 'Jamnik na Smyczy',
    model: 'Solaris Trollino 18',
    city: 'Bolechowo',
    level: 16,
    speed: 7.5,
    seats: 28,
    comfort: 1.35,
    bateria: 20,
    cechy: ['tlok', 'niska'],
    joke: 'Smycze ma dwie, obie pod napięciem, a i tak ciągnie w swoją stronę.',
    look: look('autobus-niski', 1, 2, kolory('#f3f5f4', '#3fae49', '#23282c', '#3fae49'), 'fala', {
      nose: 'skosny',
      extras: ['palaki', 'harmonia', 'baterie']
    })
  }),
  trolejbus({
    id: 'hess-25',
    name: 'Zegarek z Dwoma Przegubami',
    model: 'Hess lighTram 25',
    city: 'Zurych',
    country: 'CH',
    level: 19,
    speed: 8,
    seats: 38,
    comfort: 1.6,
    bateria: 36,
    cechy: ['tlok', 'niska'],
    joke: 'Spóźnia się o sekundę i wszyscy trzej członkowie przepraszają po kolei.',
    look: look('autobus-niski', 0.95, 3, kolory('#f3f5f4', '#1f5fa8', '#1c2226', '#1f5fa8'), 'dol', {
      nose: 'skosny',
      extras: ['palaki', 'harmonia', 'baterie']
    })
  })
]
