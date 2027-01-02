import type {BiomeId, BiomeView} from './biomy.ts'
import {type Season, SEASON_MS, weatherAt, yearAt} from './climate.ts'
import {type Dir, DX, DY, inWorld, SIDES, tileKey} from './geo.ts'
import type {TileView} from './rail.ts'
import {chance, hash} from './random.ts'
import {isRock, Terrain} from './worldgen.ts'

/**
 * Znaleziska: co leży w trawie, wynika z ziarna i zegara, więc nic nie trzeba wysyłać.
 * Serwer pamięta tylko, co kto już podniósł, i sprawdza to tą samą funkcją, którą klient rysuje.
 */

export type FindGroup = 'grzyby' | 'owoce' | 'kwiaty' | 'las' | 'plaza' | 'swieta' | 'zguby'

interface FindSpec {
  name: string
  group: FindGroup
  price: number
  joke: string
}

export const FINDS = {
  borowik: {name: 'Borowik', group: 'grzyby', price: 14, joke: 'Miejsca nie zdradzamy nawet rodzinie.'},
  kurka: {name: 'Kurka', group: 'grzyby', price: 9, joke: 'Nie gdacze. Sprawdzone.'},
  maslak: {name: 'Maślak', group: 'grzyby', price: 7, joke: 'Śliski typ.'},
  muchomor: {name: 'Muchomor', group: 'grzyby', price: 3, joke: 'Ładny. Do zupy tylko raz.'},
  truskawka: {name: 'Truskawka', group: 'owoce', price: 8, joke: 'Kaszubska, jak każda.'},
  jagody: {name: 'Jagody', group: 'owoce', price: 9, joke: 'Teraz zęby pasują do munduru.'},
  jablko: {name: 'Jabłko', group: 'owoce', price: 6, joke: 'Spadło niedaleko od jabłoni.'},
  krokus: {name: 'Krokus', group: 'kwiaty', price: 10, joke: 'Obok stoi zakaz zrywania. Tamten zostaje.'},
  tulipan: {name: 'Tulipan', group: 'kwiaty', price: 8, joke: 'Na przeprosiny za spóźnienie.'},
  chaber: {name: 'Chaber', group: 'kwiaty', price: 7, joke: 'Rolnik mówi, że to chwast. Poeta milczy.'},
  szyszka: {name: 'Szyszka', group: 'las', price: 6, joke: 'Sosna rzuciła pierwsza.'},
  kasztan: {name: 'Kasztan', group: 'las', price: 6, joke: 'Brakuje tylko zapałek i będzie konik.'},
  muszla: {name: 'Muszla', group: 'plaza', price: 7, joke: 'Słychać morze i komunikat o opóźnieniu.'},
  bursztyn: {name: 'Bursztyn', group: 'plaza', price: 45, joke: 'W środku komar z biletem miesięcznym.'},
  jajko: {name: 'Pisanka', group: 'swieta', price: 20, joke: 'Zając twierdzi, że to nie jego.'},
  prezent: {name: 'Prezent', group: 'swieta', price: 28, joke: 'Pewnie skarpety.'},
  parasol: {name: 'Parasol', group: 'zguby', price: 16, joke: 'Zgubiony w dniu, gdy przestało padać.'},
  walizka: {name: 'Walizka', group: 'zguby', price: 26, joke: 'W środku druga walizka.'},
  szczeka: {name: 'Sztuczna szczęka', group: 'zguby', price: 22, joke: 'Właściciel nic nie mówi.'},
  rekawiczka: {name: 'Rękawiczka', group: 'zguby', price: 9, joke: 'Lewa. Zawsze lewa.'},
  kanapka: {name: 'Kanapka', group: 'zguby', price: 12, joke: 'Z jajkiem. Przedział był pusty nie bez powodu.'},
  zoladz: {name: 'Żołądź', group: 'las', price: 6, joke: 'Dąb w wersji demo.'},
  zurawina: {name: 'Żurawina', group: 'owoce', price: 8, joke: 'Kwaśna jak mina kontrolera.'},
  kalosz: {name: 'Kalosz', group: 'zguby', price: 11, joke: 'Bagno oddaje tylko połowę pary.'},
  wrzos: {name: 'Wrzos', group: 'kwiaty', price: 8, joke: 'Jesień w wersji doniczkowej.'},
  lawenda: {name: 'Bukiet lawendy', group: 'kwiaty', price: 9, joke: 'Mole już pakują walizki.'},
  podkowa: {name: 'Podkowa', group: 'zguby', price: 13, joke: 'Szczęście w komplecie z gwoździem.'},
  strusie: {name: 'Strusie jajo', group: 'plaza', price: 19, joke: 'Jajecznica dla całego wagonu.'},
  maska: {name: 'Drewniana maska', group: 'zguby', price: 20, joke: 'Straszy tylko w poniedziałki.'},
  daktyl: {name: 'Daktyle', group: 'owoce', price: 8, joke: 'Owoce, nie randka.'},
  roza: {name: 'Róża pustyni', group: 'plaza', price: 24, joke: 'Nie podlewać. Ona naprawdę tak ma.'},
  geoda: {name: 'Geoda', group: 'plaza', price: 22, joke: 'Z wierzchu ziemniak, w środku dyskoteka.'},
  moroszka: {name: 'Moroszka', group: 'owoce', price: 10, joke: 'Złota malina, ale bez wstydu.'},
  poroze: {name: 'Poroże', group: 'las', price: 18, joke: 'Renifer zrzucił. Nowe w drodze.'},
  sopel: {name: 'Wieczny sopel', group: 'plaza', price: 12, joke: 'Nie liżemy.'},
  kiel: {name: 'Kieł mamuta', group: 'plaza', price: 48, joke: 'Mamut już nie używa.'},
  pioro: {name: 'Pióro papugi', group: 'las', price: 9, joke: 'Papuga prosi o zwrot.'},
  mango: {name: 'Mango', group: 'owoce', price: 8, joke: 'Sok do łokci w cenie.'},
  orchidea: {name: 'Orchidea', group: 'kwiaty', price: 14, joke: 'W domu by zwiędła. U każdego.'},
  ped: {name: 'Pęd bambusa', group: 'las', price: 8, joke: 'Trzeba zdążyć, zanim urośnie.'},
  wisnia: {name: 'Gałązka wiśni', group: 'kwiaty', price: 10, joke: 'Kwitnie, chociaż nikt nie prosił.'},
  moneta: {name: 'Moneta z dziurką', group: 'plaza', price: 17, joke: 'Dziurka wliczona w cenę.'},
  obsydian: {name: 'Obsydian', group: 'plaza', price: 21, joke: 'Lawa, która postanowiła się ogarnąć.'},
  sol: {name: 'Kryształ soli', group: 'plaza', price: 12, joke: 'Do jajka wystarczy na sto lat.'},
  kokos: {name: 'Kokos', group: 'owoce', price: 9, joke: 'Spadł sam. Na szczęście obok.'},
  rozgwiazda: {name: 'Rozgwiazda', group: 'plaza', price: 9, joke: 'Pięć ramion, a machać nie umie.'},
  perla: {name: 'Perła', group: 'plaza', price: 46, joke: 'Ostryga nie złożyła zażalenia.'},
  butelka: {name: 'List w butelce', group: 'plaza', price: 34, joke: 'Ktoś prosi o zwrot butelki.'},
  dynia: {name: 'Dynia', group: 'owoce', price: 10, joke: 'Karoca w promocji.'},
  szarotka: {name: 'Szarotka', group: 'kwiaty', price: 24, joke: 'Rośnie tam, gdzie kończy się zasięg.'},
  krysztal: {name: 'Kryształ górski', group: 'plaza', price: 36, joke: 'Przezroczysty, czego nie da się powiedzieć o cenie.'},
  kijek: {name: 'Kijek trekkingowy', group: 'zguby', price: 15, joke: 'Drugi dalej idzie z właścicielem.'},
  // Leży tylko w kraterze po meteorycie, więc nie ma go na żadnej liście szans
  meteoryt: {name: 'Kamień z kosmosu', group: 'plaza', price: 900, joke: 'Leciał cztery miliardy lat. Wylądował w kieszeni.'}
} as const satisfies Record<string, FindSpec>

export type FindId = keyof typeof FINDS
export const FIND_IDS = Object.keys(FINDS) as FindId[]
export const findOf = (id: FindId): FindSpec => FINDS[id]
/** Ile kram da za wszystko z kieszeni */
export const pocketWorth = (pocket: Partial<Record<FindId, number>>): number =>
  (Object.entries(pocket) as [FindId, number][]).reduce((sum, [id, n]) => sum + (Object.hasOwn(FINDS, id) ? FINDS[id].price * n : 0), 0)

/** Co tyle rosną nowe: cztery razy w ciągu pory roku */
export const FIND_MS = SEASON_MS / 4
export const findEpoch = (time: number): number => Math.floor(time / FIND_MS)

/** Jedno miejsce na znalezisko przypada na kwadrat o takim boku */
export const FIND_CELL = 11
/** Tak daleko sięga łapa */
export const FIND_REACH = 2.1
/** Co które pole toru ma przy sobie zgubę */
const LOST_EVERY = 26

export interface FindSpot {
  x: number
  y: number
  find: FindId
}

type Share = readonly [FindId, number]

/** Co wspólne dla całego rozdania */
interface Deal {
  epoch: number
  season: Season
  quarter: number
  storm: boolean
  rain: boolean
}

/** Co morze wyrzuca po burzy. Bursztyn jest bałtycki, więc ciepłe brzegi oddają coś swojego. */
const FROM_SEA = {tropiki: 'perla', dzungla: 'kokos', sawanna: 'butelka', bambus: 'butelka', sakura: 'butelka'} as const
export type SeaFind = 'bursztyn' | (typeof FROM_SEA)[keyof typeof FROM_SEA]
export const fromSea = (land: BiomeId): SeaFind => (FROM_SEA as Partial<Record<BiomeId, SeaFind>>)[land] ?? 'bursztyn'

/** Co rośnie na danym terenie: szanse sumują się do mniej niż 1, reszta to puste miejsce */
function sharesFor(kind: Terrain, land: BiomeId, {season, quarter, storm: afterStorm, rain: afterRain}: Deal): readonly Share[] {
  const holiday: Share[] =
    season === 'wiosna' && quarter === 1
      ? [['jajko', 0.3]]
      : season === 'zima' && (quarter === 1 || quarter === 2)
        ? [['prezent', 0.22]]
        : []
  if (kind === Terrain.BEACH) return [[fromSea(land), afterStorm ? 0.75 : 0.03], ...(season === 'zima' ? [] : ([['muszla', 0.2]] as const))]
  if (kind === Terrain.FOREST) {
    if (season === 'jesien')
      return [
        ['borowik', afterRain ? 0.34 : 0.2],
        ['kurka', afterRain ? 0.26 : 0.2],
        ['maslak', 0.16],
        ['muchomor', afterRain ? 0.12 : 0.16],
        ['kasztan', 0.08]
      ]
    if (season === 'lato')
      return [['jagody', afterRain ? 0.34 : 0.5], ['kurka', afterRain ? 0.3 : 0.1], ...(afterRain ? ([['maslak', 0.22]] as const) : [])]
    if (season === 'wiosna' && afterRain) return [...holiday, ['maslak', 0.3], ['szyszka', 0.2]]
    return [...holiday, ['szyszka', season === 'zima' ? 0.35 : 0.25]]
  }
  if (kind === Terrain.GRASS || kind === Terrain.FIELD || kind === Terrain.HILL) {
    if (season === 'wiosna') return [...holiday, ['krokus', quarter < 2 ? 0.3 : 0.05], ['tulipan', quarter < 2 ? 0.2 : 0.3]]
    if (season === 'lato')
      return [
        ['truskawka', 0.34],
        ['chaber', 0.16]
      ]
    if (season === 'jesien')
      return [
        ['jablko', 0.24],
        ['kasztan', 0.16]
      ]
    // Pod śniegiem też coś musi leżeć: kto zaczyna zimą, ma w kieszeni zero i bose stopy
    return [...holiday, ['rekawiczka', 0.14], ['szyszka', 0.14]]
  }
  return []
}

/** Krainy, w których od pory roku nic nie zależy, mają stałą listę: w lesie i poza nim. Zarobek jest taki jak na łące. */
const LOCAL: Partial<Record<BiomeId, {open: readonly Share[]; wood?: readonly Share[]; beach?: readonly Share[]}>> = {
  sawanna: {
    open: [
      ['strusie', 0.14],
      ['maska', 0.06],
      ['mango', 0.18]
    ]
  },
  pustynia: {
    open: [
      ['roza', 0.1],
      ['daktyl', 0.24],
      ['podkowa', 0.06]
    ]
  },
  kanion: {
    open: [
      ['geoda', 0.12],
      ['podkowa', 0.12],
      ['roza', 0.04]
    ]
  },
  tundra: {
    open: [
      ['moroszka', 0.3],
      ['poroze', 0.12]
    ]
  },
  lodowiec: {
    open: [
      ['sopel', 0.28],
      ['kiel', 0.035]
    ]
  },
  dzungla: {
    open: [
      ['orchidea', 0.18],
      ['mango', 0.22],
      ['pioro', 0.1]
    ],
    wood: [
      ['pioro', 0.24],
      ['orchidea', 0.14],
      ['mango', 0.12],
      ['maska', 0.05]
    ]
  },
  bambus: {
    open: [
      ['ped', 0.3],
      ['moneta', 0.13]
    ],
    wood: [
      ['ped', 0.45],
      ['moneta', 0.08]
    ]
  },
  sakura: {
    open: [
      ['wisnia', 0.36],
      ['moneta', 0.13]
    ],
    wood: [
      ['wisnia', 0.46],
      ['moneta', 0.05]
    ]
  },
  wulkan: {
    open: [
      ['obsydian', 0.2],
      ['geoda', 0.05]
    ]
  },
  solnisko: {
    open: [
      ['sol', 0.32],
      ['podkowa', 0.06],
      ['roza', 0.03]
    ]
  },
  tropiki: {
    open: [
      ['kokos', 0.3],
      ['mango', 0.16],
      ['pioro', 0.08]
    ],
    beach: [
      ['rozgwiazda', 0.24],
      ['muszla', 0.2],
      ['kokos', 0.1],
      ['perla', 0.03]
    ]
  },
  jesienny: {
    open: [
      ['dynia', 0.24],
      ['jablko', 0.16],
      ['kasztan', 0.16]
    ],
    wood: [
      ['borowik', 0.18],
      ['kurka', 0.16],
      ['zoladz', 0.16],
      ['muchomor', 0.14],
      ['kasztan', 0.12]
    ]
  }
}
/** Krainy ze zwykłym rokiem mają to, co łąki, i coś swojego */
const EXTRA: Partial<Record<BiomeId, readonly Share[]>> = {
  puszcza: [['zoladz', 0.12]],
  bagna: [
    ['zurawina', 0.18],
    ['kalosz', 0.05]
  ],
  wrzosowiska: [['wrzos', 0.2]],
  lawenda: [['lawenda', 0.2]],
  step: [['podkowa', 0.08]],
  tajga: [
    ['poroze', 0.09],
    ['zurawina', 0.1]
  ]
}

/** Czy pole jest wolne: znalezisko nie leży pod domem ani na szynach */
const free = (w: TileView, x: number, y: number): boolean =>
  inWorld(x, y) && !w.blocked(x, y) && !w.rail(x, y) && !w.tram(x, y) && !w.road(x, y)

/** Liczy się rzadko, a pyta o nie każda komórka */
let shared: Deal | null = null
function deal(epoch: number): Deal {
  if (shared?.epoch === epoch) return shared
  const start = epoch * FIND_MS
  const {season, progress} = yearAt(start + FIND_MS / 2)
  const before = [0, 1, 2, 3].map(i => weatherAt(start - i * 3 * 60_000).kind)
  const storm = before.includes('burza')
  return (shared = {epoch, season, quarter: Math.floor(progress * 4), storm, rain: storm || before.includes('deszcz')})
}

function sharesOf(kind: Terrain, land: BiomeId, now: Deal): readonly Share[] {
  const own = LOCAL[land]
  if (kind === Terrain.BEACH) return (now.storm ? null : own?.beach) ?? sharesFor(kind, land, now)
  if (own) return (kind === Terrain.FOREST ? own.wood : null) ?? own.open
  return [...(EXTRA[land] ?? []), ...sharesFor(kind, land, now)]
}

/** Na skale leży mało, ale drogo: kto wszedł po szarotkę, ten na nią zasłużył */
const HIGH_UP: readonly Share[] = [
  ['szarotka', 0.16],
  ['krysztal', 0.09],
  ['kijek', 0.05]
]

function sharesAt(w: BiomeView, x: number, y: number, epoch: number): readonly Share[] {
  const kind = w.kind(x, y)
  if (isRock(kind)) return HIGH_UP
  return kind < Terrain.BEACH || kind > Terrain.HILL ? [] : sharesOf(kind, w.biome(x, y), deal(epoch))
}

/** Znalezisko w komórce siatki albo null */
export function findInCell(w: BiomeView, seed: number, cellX: number, cellY: number, epoch: number): FindSpot | null {
  const h = hash(cellX, cellY, seed ^ Math.imul(epoch, 7919))
  const x = cellX * FIND_CELL + (h % FIND_CELL)
  const y = cellY * FIND_CELL + ((h >>> 8) % FIND_CELL)
  let roll = chance(h, 3, 5)
  for (const [find, share] of sharesAt(w, x, y, epoch)) {
    roll -= share
    if (roll < 0) return free(w, x, y) ? {x, y, find} : null
  }
  return null
}

const LOST: readonly FindId[] = ['parasol', 'rekawiczka', 'kanapka', 'walizka', 'szczeka', 'rekawiczka', 'parasol', 'kanapka']

/** Zguba, która wypadła z pociągu na tym polu toru, albo null */
export function lostAt(w: TileView, seed: number, x: number, y: number, epoch: number): FindSpot | null {
  if (!w.rail(x, y)) return null
  const h = hash(x, y, seed ^ Math.imul(epoch, 104_729))
  if (h % LOST_EVERY) return null
  const d = SIDES[(h >>> 9) & 3]! as Dir
  const at = {x: x + DX[d], y: y + DY[d]}
  const kind = w.kind(at.x, at.y)
  if (kind < Terrain.BEACH || kind > Terrain.HILL || !free(w, at.x, at.y)) return null
  return {...at, find: LOST[(h >>> 12) & 7]!}
}

/** Co leży na tym polu. Tak serwer sprawdza, czy klient naprawdę coś znalazł. */
export function findAt(w: BiomeView, seed: number, x: number, y: number, time: number): FindId | null {
  const epoch = findEpoch(time)
  const grown = findInCell(w, seed, Math.floor(x / FIND_CELL), Math.floor(y / FIND_CELL), epoch)
  if (grown?.x === x && grown.y === y) return grown.find
  for (const d of SIDES) {
    const lost = lostAt(w, seed, x + DX[d], y + DY[d], epoch)
    if (lost?.x === x && lost.y === y) return lost.find
  }
  return null
}

/** Wszystko, co leży w prostokącie pól */
export function findsIn(w: BiomeView, seed: number, x0: number, y0: number, x1: number, y1: number, time: number): FindSpot[] {
  const epoch = findEpoch(time)
  const out = new Map<number, FindSpot>()
  const add = (s: FindSpot | null): void => {
    if (!s || s.x < x0 || s.y < y0 || s.x > x1 || s.y > y1) return
    // Dwa tory mogą zgubić coś na to samo pole: rozstrzyga to samo pytanie, które zada serwer
    const find = findAt(w, seed, s.x, s.y, time)
    if (find) out.set(tileKey(s.x, s.y), {x: s.x, y: s.y, find})
  }
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = y0 - 1; y <= y1 + 1; y++) if (w.rail(x, y)) add(lostAt(w, seed, x, y, epoch))
  for (let cx = Math.floor(x0 / FIND_CELL); cx <= Math.floor(x1 / FIND_CELL); cx++)
    for (let cy = Math.floor(y0 / FIND_CELL); cy <= Math.floor(y1 / FIND_CELL); cy++) add(findInCell(w, seed, cx, cy, epoch))
  return [...out.values()]
}

/** Co leży teraz w tej krainie, do kalendarza */
export function growsNow(land: BiomeId, time: number): FindId[] {
  const now = deal(findEpoch(time))
  return [...new Set([Terrain.FOREST, Terrain.GRASS, Terrain.BEACH].flatMap(k => sharesOf(k, land, now).map(([id]) => id)))]
}

/** Czy po deszczu wylezą tu grzyby: zimą i pod palmami nie ma na co czekać */
export function mushroomsAfterRain(land: BiomeId, time: number): boolean {
  const next = deal(findEpoch(time) + 1)
  const many = (rain: boolean): number =>
    sharesOf(Terrain.FOREST, land, {...next, rain}).reduce((sum, [id, share]) => sum + (FINDS[id].group === 'grzyby' ? share : 0), 0)
  return many(true) > many(false)
}
