import {type BiomeView, weatherIn, yearIn} from './biomy.ts'
import {vehicle} from './catalog/vehicles.ts'
import {hourAt, yearAt} from './climate.ts'
import {ghostAt, planNow, weatherNow, type WorldEvent} from './events.ts'
import type {Rodzina} from './misje.ts'
import type {CarInfo} from './protocol.ts'
import type {TileView} from './rail.ts'
import {frozenIn} from './seasons.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'
/**
 * Album na zdjęcia. Stempel dostaje się raz, za pierwsze zdjęcie danej rzeczy.
 * Klient pyta stampsHere, co podpowiedzieć, a serwer tą samą funkcją sprawdza, czy ta rzecz naprawdę jest obok.
 */

export type PageId = 'zwierzeta' | 'pociagi' | 'miasto' | 'niebo' | 'miejsca' | 'wydarzenia' | 'misje' | 'gory'

export const PAGES: Record<PageId, {name: string; reward: number}> = {
  pociagi: {name: 'Pociągi', reward: 900},
  zwierzeta: {name: 'Zwierzęta', reward: 900},
  miasto: {name: 'Miasto', reward: 1200},
  niebo: {name: 'Niebo', reward: 1200},
  miejsca: {name: 'Miejsca', reward: 1200},
  wydarzenia: {name: 'Sensacje', reward: 2000},
  misje: {name: 'Misje', reward: 2500},
  gory: {name: 'Góry', reward: 2500}
}
export const PAGE_IDS = Object.keys(PAGES) as PageId[]

interface Stamp {
  name: string
  page: PageId
  /** Gdzie i kiedy szukać, najkrócej jak się da */
  hint: string
}

export const STAMPS = {
  drezyna: {name: 'Drezyna', page: 'pociagi', hint: 'Od niej każdy zaczyna'},
  parowoz: {name: 'Parowóz', page: 'pociagi', hint: 'Widać go po dymie'},
  szynobus: {name: 'Szynobus', page: 'pociagi', hint: 'Mruczy na bocznych liniach'},
  elektryk: {name: 'Elektryk', page: 'pociagi', hint: 'Tylko tam, gdzie wisi drut'},
  towarowy: {name: 'Towarowy', page: 'pociagi', hint: 'Skład z ładunkiem'},
  tramwaj: {name: 'Tramwaj', page: 'pociagi', hint: 'W mieście, na środku ulicy'},
  wbiegu: {name: 'W pełnym biegu', page: 'pociagi', hint: 'Pociąg na długiej prostej'},
  dlugi: {name: 'Długi skład', page: 'pociagi', hint: 'Co najmniej pięć wozów'},

  bocian: {name: 'Bocian', page: 'zwierzeta', hint: 'Łąka, wiosną i latem'},
  sarna: {name: 'Sarna', page: 'zwierzeta', hint: 'Skraj lasu'},
  zajac: {name: 'Zając', page: 'zwierzeta', hint: 'Pole. Szybko.'},
  lis: {name: 'Lis', page: 'zwierzeta', hint: 'Las, najlepiej o zmroku'},
  dzik: {name: 'Dzik', page: 'zwierzeta', hint: 'Las. Z daleka.'},
  kaczka: {name: 'Kaczka', page: 'zwierzeta', hint: 'Jezioro i rzeka'},
  krowa: {name: 'Krowa', page: 'zwierzeta', hint: 'Łąka albo tory'},
  jez: {name: 'Jeż', page: 'zwierzeta', hint: 'Jesienią, nocą, w trawie'},

  kamienica: {name: 'Kamienica', page: 'miasto', hint: 'Ktoś ją musi najpierw postawić'},
  blok: {name: 'Blok w pastelach', page: 'miasto', hint: 'Większe miasto'},
  wiezowiec: {name: 'Wieżowiec', page: 'miasto', hint: 'Widać go z daleka'},
  park: {name: 'Park', page: 'miasto', hint: 'Tam, gdzie kaczki w cenie'},
  targ: {name: 'Targowisko', page: 'miasto', hint: 'Pomidory „z własnej działki”'},
  pomnik: {name: 'Pomnik opóźnienia', page: 'miasto', hint: 'Stoi, jak wszystko'},
  stadion: {name: 'Orlik', page: 'miasto', hint: 'Szukaj po gwizdku'},
  kurort: {name: 'Kurort', page: 'miasto', hint: 'Nad wodą, pod parawanem'},

  wschod: {name: 'Wschód słońca', page: 'niebo', hint: 'Między piątą a siódmą'},
  zachod: {name: 'Zachód słońca', page: 'niebo', hint: 'Między 18:30 a 21'},
  ksiezyc: {name: 'Pogodna noc', page: 'niebo', hint: 'Po 22, bez chmur'},
  mgla: {name: 'Mgła', page: 'niebo', hint: 'Najczęściej jesienią'},
  burza: {name: 'Burza', page: 'niebo', hint: 'Lato, po duszności'},
  sniezyca: {name: 'Pada śnieg', page: 'niebo', hint: 'Zima. Niespodzianka.'},
  zamiec: {name: 'Zamieć', page: 'niebo', hint: 'Zima, i to porządna'},

  szczyt: {name: 'Szczyt', page: 'miejsca', hint: 'Pod najwyższą górą'},
  morze: {name: 'Morze', page: 'miejsca', hint: 'Na końcu lądu'},
  most: {name: 'Most', page: 'miejsca', hint: 'Tor nad wodą'},
  tunel: {name: 'Tunel', page: 'miejsca', hint: 'Tor w skale'},
  rogatka: {name: 'Rogatka', page: 'miejsca', hint: 'Przejazd ze szlabanem'},
  dworzec: {name: 'Przystanek z ambicjami', page: 'miejsca', hint: 'Przystanek rozbudowany do trzeciego poziomu'},
  lodowisko: {name: 'Lodowisko', page: 'miejsca', hint: 'Zimą na środku jeziora'},
  rzepak: {name: 'Pole latem', page: 'miejsca', hint: 'Złote po horyzont'},
  zlotylas: {name: 'Złoty las', page: 'miejsca', hint: 'Las jesienią'},

  utknal: {name: 'Kierowca pod szlabanem', page: 'wydarzenia', hint: 'Najpierw zdjęcie, potem ratunek'},
  festyn: {name: 'Festyn', page: 'wydarzenia', hint: 'Megafon powie, gdzie'},
  widmo: {name: 'Pociąg widmo', page: 'wydarzenia', hint: 'Nocą, bez torów'},
  zlot: {name: 'Zlot parowozów', page: 'wydarzenia', hint: 'Dużo dymu, dużo wąsów'},
  golebie: {name: 'Strajk gołębi', page: 'wydarzenia', hint: 'Siedzą na torach i gruchają'},
  kometa: {name: 'Kometa', page: 'wydarzenia', hint: 'Pogodna noc raz na jakiś czas'},
  stulecia: {name: 'Zamieć stulecia', page: 'wydarzenia', hint: 'Druga w tym roku'},

  // Tych nie robi się aparatem: dostaje się je za pierwszą misję z danej rodziny
  'misja-poslaniec': {name: 'Pierwsza przesyłka', page: 'misje', hint: 'Zanieś coś komuś'},
  'misja-zwierzaki': {name: 'Przyjaciel zagrody', page: 'misje', hint: 'Pomóż zwierzętom'},
  'misja-tropiciel': {name: 'Rozwiązana zagadka', page: 'misje', hint: 'Coś zginęło albo ktoś coś knuje'},
  'misja-kolej': {name: 'Pomoc dla kolei', page: 'misje', hint: 'Pytaj przy torach i na kursie szlabanów'},
  'misja-kuchnia': {name: 'Dodatkowa para rąk', page: 'misje', hint: 'Ktoś coś gotuje'},
  'misja-wyczyny': {name: 'Medal z ziemniaka', page: 'misje', hint: 'Wyścig, pływanie albo rzuty'},
  'misja-towarzyskie': {name: 'Lwia część zabawy', page: 'misje', hint: 'Tańce, podpisy i kalambury'},
  'misja-przyroda': {name: 'Bliżej natury', page: 'misje', hint: 'Las, noc, deszcz i cuda'},
  'misja-kierowca': {name: 'Pierwszy kurs', page: 'misje', hint: 'Przyda się pojazd'},
  'misja-rece': {name: 'Złota rączka', page: 'misje', hint: 'Coś trzeba naprawić'},
  'misja-historie': {name: 'Początek historii', page: 'misje', hint: 'Zaczyna się od drobiazgu'},

  // Te przybija się same na szczycie
  'gora-krzyz': {name: 'Krzyż na szczycie', page: 'gory', hint: 'Idź za biało-czerwonym znakiem'},
  'gora-schronisko': {name: 'Pieczątka ze schroniska', page: 'gory', hint: 'Stoi tam, gdzie nie ma krzyża'},
  'gora-wysoka': {name: 'Dach gminy', page: 'gory', hint: 'Szczyt powyżej 2200 m'},
  'gora-noc': {name: 'Szczyt nocą', page: 'gory', hint: 'Między 22 a 4'},
  'gora-wschod': {name: 'Śniadanie na szczycie', page: 'gory', hint: 'Między 5 a 7'},
  'gora-zima': {name: 'Zimowe wejście', page: 'gory', hint: 'Gdy leży śnieg'},
  'gora-korona': {name: 'Korona gór', page: 'gory', hint: 'Dziesięć różnych szczytów'}
} as const satisfies Record<string, Stamp>

export type StampId = keyof typeof STAMPS
export const STAMP_IDS = Object.keys(STAMPS) as StampId[]
export const stampOf = (id: StampId): Stamp => STAMPS[id]
export const pageStamps = (page: PageId): StampId[] => STAMP_IDS.filter(id => STAMPS[id].page === page)

export const stampOfFamily = (r: Rodzina): StampId => `misja-${r}`

export const PHOTO_REWARD = 25
/** Tak daleko sięga obiektyw */
export const PHOTO_RANGE = 14
/** Co widać z miejsca, w którym stoi fotograf. Klient i serwer wypełniają to swoimi danymi. */
export interface PhotoScene {
  view: BiomeView
  trains: readonly {x: number; y: number; v: number; cars: readonly CarInfo[]}[]
  /** Rodzaje budynków w zasięgu */
  buildings: ReadonlySet<string>
  /** Poziom najlepszej stacji w zasięgu */
  station: number
  crossing: boolean
  /** Kierowca pod szlabanem */
  driver: boolean
  cow: boolean
  event: WorldEvent | null
}

const RESORTS = ['osrodek', 'smazalnia', 'hotel', 'aquapark']

export function stampsHere(s: PhotoScene, x: number, y: number, time: number): StampId[] {
  const out: StampId[] = []
  const add = (id: StampId, ok: boolean): void => {
    if (ok) out.push(id)
  }
  const {event} = s
  const near = (p: {x: number; y: number}, reach: number): boolean => Math.hypot(p.x - x, p.y - y) <= reach
  const on = (kind: WorldEvent['kind']): boolean => event?.kind === kind && time >= event.from && time < event.until
  // Sensacje pierwsze, bo zaraz znikną
  add('widmo', on('widmo') && near(ghostAt(event!, time), PHOTO_RANGE + 4))
  add('festyn', on('festyn') && near(event!, 20))
  add('zlot', on('zlot') && near(event!, 20))
  add('golebie', on('golebie') && (event!.left ?? 0) > 0 && near(event!, 20))
  add('kometa', on('kometa'))
  add('stulecia', planNow(time)?.kind === 'stulecia')
  add('utknal', s.driver)

  for (const t of s.trains) {
    const lead = vehicle(t.cars[0]!.type)
    const tram = lead.class === 'tramwaj'
    add('drezyna', lead.id === 'drezyna')
    add('parowoz', lead.traction === 'para')
    add('szynobus', lead.class === 'zespol' && lead.traction === 'spalinowy')
    add('elektryk', !tram && lead.traction === 'elektryczny')
    add(
      'towarowy',
      t.cars.some(c => vehicle(c.type).class === 'towarowy')
    )
    add('tramwaj', tram)
    add('wbiegu', t.v > 4.5)
    add('dlugi', t.cars.length >= 5)
  }

  for (const id of ['kamienica', 'blok', 'wiezowiec', 'park', 'targ', 'pomnik', 'stadion'] as const) add(id, s.buildings.has(id))
  add(
    'kurort',
    RESORTS.some(id => s.buildings.has(id))
  )

  const hour = hourAt(time)
  const land = s.view.biome(Math.floor(x), Math.floor(y))
  const weather = weatherIn(land, weatherNow(time))
  const clear = weather.clouds < 0.5
  add('wschod', clear && hour > 5 && hour < 7)
  add('zachod', clear && hour > 18.5 && hour < 21)
  add('ksiezyc', clear && (hour > 22 || hour < 4))
  add('mgla', weather.fog > 0.7)
  add('burza', weather.storm > 0.6)
  add('sniezyca', weather.snowfall > 0.4 && weather.snowfall < 0.8)
  add('zamiec', weather.snowfall > 0.9)

  const kinds = new Set<Terrain>()
  let bridge = false
  let tunnel = false
  let gold = 0
  let field = 0
  for (let tx = Math.floor(x) - 8; tx <= Math.floor(x) + 8; tx++) {
    for (let ty = Math.floor(y) - 8; ty <= Math.floor(y) + 8; ty++) {
      const kind = s.view.kind(tx, ty)
      kinds.add(kind)
      if (kind === Terrain.FOREST) gold++
      if (kind === Terrain.FIELD) field++
      if (!isWater(kind) && !isRock(kind)) continue
      if (!s.view.rail(tx, ty)) continue
      if (isWater(kind)) bridge = true
      else tunnel = true
    }
  }
  const {season, autumn, snow} = yearIn(land, yearAt(time))
  add('szczyt', kinds.has(Terrain.PEAK))
  add('morze', kinds.has(Terrain.SEA) || kinds.has(Terrain.OCEAN))
  add('most', bridge)
  add('tunel', tunnel)
  add('rogatka', s.crossing)
  add('dworzec', s.station >= 3)
  add('lodowisko', frozenIn(land, time) && s.view.kind(Math.floor(x), Math.floor(y)) === Terrain.LAKE)
  add('rzepak', season === 'lato' && field > 60)
  add('zlotylas', autumn > 0.6 && snow < 0.2 && gold > 70)
  add('krowa', s.cow)
  return out
}

export const ANIMAL_STAMPS = ['bocian', 'sarna', 'zajac', 'lis', 'dzik', 'kaczka', 'krowa', 'jez'] as const satisfies readonly StampId[]
type AnimalStamp = (typeof ANIMAL_STAMPS)[number]
export const isAnimal = (id: StampId): id is AnimalStamp => (ANIMAL_STAMPS as readonly string[]).includes(id)

/** Zwierzęta rysuje klient, więc serwer sprawdza tylko, czy takie zwierzę mogło tu być */
export function couldLive(id: AnimalStamp, view: TileView, x: number, y: number, time: number): boolean {
  const {season} = yearAt(time)
  if (id === 'bocian' && (season === 'zima' || season === 'jesien')) return false
  if (id === 'jez' && season === 'zima') return false
  for (let tx = Math.floor(x) - 14; tx <= Math.floor(x) + 14; tx += 2) {
    for (let ty = Math.floor(y) - 14; ty <= Math.floor(y) + 14; ty += 2) {
      const kind = view.kind(tx, ty)
      if (id === 'kaczka' ? isWater(kind) : kind >= Terrain.GRASS && kind <= Terrain.HILL) return true
    }
  }
  return false
}
