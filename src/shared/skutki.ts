import {BIOME, type BiomeId, weatherIn, yearIn} from './biomy.ts'
import type {Fuel} from './catalog/auta.ts'
import type {BuildingType} from './catalog/buildings.ts'
import {garment} from './catalog/ubrania.ts'
import {type GearId, GEARS} from './characters.ts'
import {DAY_MS, darkAt, hourAt, SEASONS, type Weather, type Year, yearAt} from './climate.ts'
import {weatherNow} from './events.ts'
import {clamp, smooth} from './geo.ts'
import type {Wear} from './ludzie.ts'
import {chance, hash} from './random.ts'

/**
 * Co pogoda robi z grą. Wszystko wynika z krainy i zegara, więc serwer i klient liczą to samo i nic nie idzie przez sieć.
 * Nowy skutek to jeden wiersz w ZJAWISKA: kiedy działa, co mnoży i co o nim powiedzieć graczowi.
 */

// --- Stan nieba i ziemi ---

export interface Aura {
  land: BiomeId
  year: Year
  weather: Weather
  hour: number
  /** Stopnie Celsjusza */
  temp: number
  /** Woda na jezdni, 0-1; kałuże schną jeszcze ponad dwie minuty po deszczu */
  wet: number
  /** Świeży śnieg na drodze, 0-1 */
  drift: number
  /** Jak dawno przestało padać: 1 = przed chwilą, 0 = dawno albo jeszcze pada */
  after: number
}

/** Po tylu sekundach od deszczu tyle wody jeszcze stoi */
const PUDDLES = [0, 40, 80, 120, 160] as const
const DRYING = 0.2

/** Najcieplej jest w połowie lata, najzimniej w połowie zimy, a kraina przesuwa wszystko w górę albo w dół */
function tempAt(land: BiomeId, year: Year, weather: Weather, hour: number): number {
  const {warm, wet} = BIOME[land]
  const phase = SEASONS.indexOf(year.season) + year.progress
  const swing = wet < -0.6 ? 9 : 5
  const day = Math.cos(((hour - 15) / 12) * Math.PI)
  const base = 10 + 16 * Math.cos(((phase - 1.5) * Math.PI) / 2) + warm * 11
  const sky = day > 0 ? (0.4 - weather.clouds) * 4 : 0
  const temp = base + day * swing + sky - weather.rain * 3
  // Śnieg nie może padać w plus pięć, a deszcz w minus dziesięć
  if (weather.snowfall > 0.1) return Math.min(temp, -1)
  if (weather.rain > 0.2) return Math.max(temp, 0.5)
  return year.snow > 0.6 ? Math.min(temp, 1) : temp
}

function count(land: BiomeId, time: number): Aura {
  const year = yearIn(land, yearAt(time))
  const weather = weatherIn(land, weatherNow(time))
  const hour = hourAt(time)
  let wet = 0
  let drift = 0
  let rained = 0
  PUDDLES.forEach((ago, i) => {
    const w = i ? weatherIn(land, weatherNow(time - ago * 1000)) : weather
    wet = Math.max(wet, w.rain * (1 - i * DRYING))
    drift = Math.max(drift, w.snowfall * (1 - i * DRYING * 0.6))
    rained = Math.max(rained, w.rain)
  })
  for (const ago of [230, 300]) rained = Math.max(rained, weatherIn(land, weatherNow(time - ago * 1000)).rain)
  return {
    land,
    year,
    weather,
    hour,
    temp: tempAt(land, year, weather, hour),
    wet,
    drift: year.snow * (0.4 + drift * 0.6),
    after: clamp(rained * 1.4, 0, 1) * (1 - smooth(0.05, 0.4, weather.rain))
  }
}

interface Policzone {
  aura: Aura
  sily: Readonly<Record<ZjawiskoId, number>>
  mnozniki: Readonly<Record<Dziedzina, number>>
  jazda: Map<number, Jazda>
}

/** Pytają o to setki aut i domów, a pogoda zmienia się powoli: liczymy raz na sekundę dla każdej krainy */
const ostatnie = new Map<BiomeId, {second: number; all: Policzone}[]>()
/** Serwer pyta też o krok sprzed trzech sekund, więc pamiętamy cztery ostatnie */
const PAMIEC = 4

function policz(land: BiomeId, time: number): Policzone {
  const second = Math.floor(time / 1000)
  let list = ostatnie.get(land)
  if (!list) ostatnie.set(land, (list = []))
  const known = list[second % PAMIEC]
  if (known?.second === second) return known.all
  const all = fresh(land, second * 1000)
  list[second % PAMIEC] = {second, all}
  return all
}

function fresh(land: BiomeId, time: number): Policzone {
  const aura = count(land, time)
  const sily = {} as Record<ZjawiskoId, number>
  const mnozniki = Object.fromEntries(DZIEDZINY.map(d => [d, 1])) as Record<Dziedzina, number>
  for (const id of ZJAWISKO_IDS) {
    const {sila, skutki} = ZJAWISKA[id] as Zjawisko
    const s = clamp(sila(aura), 0, 1)
    sily[id] = s
    if (s) for (const d of Object.keys(skutki) as Dziedzina[]) mnozniki[d] *= 1 + (skutki[d]! - 1) * s
  }
  // Burza z ulewą i wichurą to trzy skutki naraz, a nikt nie ma przez nie stracić wszystkiego
  for (const d of DZIEDZINY) if (!BEZ_DNA.has(d)) mnozniki[d] = Math.max(DNO, mnozniki[d])
  return {aura, sily, mnozniki, jazda: new Map()}
}

export const auraAt = (land: BiomeId, time: number): Aura => policz(land, time).aura

// --- Zjawiska ---

/** Wszystko, co pogoda umie zmienić. 1 = jak w zwykły dzień. */
export const DZIEDZINY = [
  // drogi
  'predkosc',
  'przyczepnosc',
  'hamulec',
  'paliwo',
  'prad',
  'pieszo',
  'jednoslad',
  'sanki',
  'statek',
  'kurier',
  'policja',
  'wyscig',
  // budynki
  'dom',
  'chata',
  'nadwoda',
  'hotel',
  'plaza',
  'stok',
  'turysci',
  'handel',
  'lody',
  'kawa',
  'cieple',
  'myjnia',
  'plony',
  'kopalnia',
  'bursztyn',
  'wiatrak',
  'slonce',
  // reszta
  'ryby'
] as const
export type Dziedzina = (typeof DZIEDZINY)[number]
const DNO = 0.5
/** Panele w nocy naprawdę śpią, a patrol w zamieci naprawdę nic nie widzi */
const BEZ_DNA: ReadonlySet<Dziedzina> = new Set(['slonce', 'policja', 'wiatrak'])

interface Zjawisko {
  nazwa: string
  /** Rysunek z Ikona.vue */
  ikona: string
  /** Jedno zdanie dla gracza */
  zdanie: string
  /** Na czym da się na tym zarobić; zapowiedź pokazuje to przed czasem */
  szansa?: string
  /** 0 = nie ma, 1 = najmocniej. Próg jest w pierwszej liczbie `smooth`. */
  sila: (a: Aura) => number
  /** Mnożnik przy sile 1 */
  skutki: Partial<Record<Dziedzina, number>>
  /** Oczywiste, więc nie trafia na listę */
  cicho?: boolean
}

const sucho = (a: Aura): boolean => BIOME[a.land].sky === 'sucho'
const day = (a: Aura): number => 1 - darkAt(a.hour)

export const ZJAWISKA = {
  piekny: {
    nazwa: 'Piękny dzień',
    ikona: 'slonce',
    zdanie: 'Wszyscy wyszli z domu i wydają pieniądze.',
    szansa: 'Kurorty i lody zarobią więcej',
    sila: a =>
      day(a) *
      smooth(14, 18, a.temp) *
      (1 - smooth(27, 30, a.temp)) *
      (1 - smooth(0.3, 0.6, a.weather.clouds)) *
      (1 - smooth(0.15, 0.4, a.weather.fog)),
    skutki: {turysci: 1.25, plaza: 1.35, hotel: 1.12, handel: 1.08, lody: 1.25, myjnia: 1.15, dom: 1.03, statek: 1.05}
  },
  upal: {
    nazwa: 'Upał',
    ikona: 'zar',
    zdanie: 'Domy nad wodą płacą więcej, a lody znikają z lady.',
    szansa: 'Lodziarnie i domy nad wodą zarobią więcej',
    // Na pustyni trzydzieści stopni to jeszcze nie temat do rozmowy
    sila: a => smooth(26, 33, a.temp - Math.max(0, BIOME[a.land].warm) * 5),
    skutki: {
      nadwoda: 1.25,
      plaza: 1.35,
      lody: 1.7,
      kawa: 0.8,
      cieple: 0.7,
      chata: 0.88,
      hotel: 1.08,
      paliwo: 1.1,
      prad: 1.1,
      pieszo: 0.96,
      plony: 0.88,
      ryby: 0.9
    }
  },
  mokro: {
    nazwa: 'Mokro',
    ikona: 'deszcz',
    zdanie: 'Ślisko: auta hamują dłużej.',
    sila: a => smooth(0.15, 0.7, a.wet) * (a.temp > 0 ? 1 : 0.4),
    skutki: {hamulec: 0.84, przyczepnosc: 0.86, jednoslad: 0.94, turysci: 0.92, plaza: 0.75, lody: 0.85, handel: 0.97}
  },
  ulewa: {
    nazwa: 'Ulewa',
    ikona: 'kaluza',
    zdanie: 'Kałuże po kostki i mało co widać. Kto nie musi, siedzi w domu.',
    szansa: 'Po deszczu rosną grzyby i biorą ryby',
    sila: a => smooth(0.7, 1, a.weather.rain),
    skutki: {
      predkosc: 0.92,
      hamulec: 0.9,
      pieszo: 0.95,
      jednoslad: 0.92,
      kurier: 0.92,
      policja: 0.7,
      plaza: 0.7,
      turysci: 0.88,
      chata: 0.92,
      kawa: 1.12,
      plony: 1.12,
      kopalnia: 0.92,
      myjnia: 0.5
    }
  },
  bloto: {
    nazwa: 'Błoto',
    ikona: 'bloto',
    zdanie: 'Poza asfaltem grzęzną auta, rowery i dobre chęci.',
    sila: a => smooth(0.25, 0.8, a.wet) * smooth(0, 3, a.temp) * (sucho(a) ? 0 : 1),
    // Auta liczą błoto z nawierzchni, w `jazdaPo`
    skutki: {jednoslad: 0.92, pieszo: 0.97, myjnia: 1.4}
  },
  pogrzyby: {
    nazwa: 'Po deszczu',
    ikona: 'grzyb',
    zdanie: 'Biorą ryby i wyłażą grzyby.',
    szansa: 'Wędka i koszyk',
    sila: a => a.after * smooth(4, 9, a.temp),
    skutki: {ryby: 1.35, plony: 1.12}
  },
  przymrozek: {
    nazwa: 'Przymrozek',
    ikona: 'mroz',
    zdanie: 'Rano ślisko, a szyby same się nie zeskrobią.',
    sila: a => smooth(2, -1.5, a.temp) * (1 - smooth(0.2, 0.5, a.year.snow)) * (a.hour > 21 || a.hour < 9.5 ? 1 : 0.3),
    skutki: {hamulec: 0.84, przyczepnosc: 0.86, plony: 0.88, kawa: 1.15, cieple: 1.12, prad: 1.08, chata: 0.95, wyscig: 1.2}
  },
  gololedz: {
    nazwa: 'Gołoledź',
    ikona: 'poslizg',
    zdanie: 'Szklanka: hamuj, zanim o tym pomyślisz.',
    szansa: 'Wyścigi płacą o połowę więcej',
    sila: a =>
      Math.max(
        smooth(0.1, 0.4, a.wet) * smooth(1, -2, a.temp),
        smooth(0.5, 0.9, a.year.snow) * smooth(-6, -12, a.temp) * darkAt(a.hour) * 0.7
      ) *
      (1 - smooth(0.5, 0.9, a.weather.snowfall) * 0.5),
    skutki: {hamulec: 0.6, przyczepnosc: 0.62, predkosc: 0.96, pieszo: 0.95, jednoslad: 0.82, kurier: 0.94, wyscig: 1.5}
  },
  zaspy: {
    nazwa: 'Śnieg na drogach',
    ikona: 'plug',
    zdanie: 'Boczne drogi zasypane. Ciężarówka albo pikap z pługiem je odkopie.',
    szansa: 'Gmina płaci za odśnieżanie',
    sila: a => smooth(0.2, 0.9, a.drift),
    // Auta liczą śnieg z nawierzchni i pługa, w `jazdaPo`
    skutki: {jednoslad: 0.82, pieszo: 0.95, sanki: 1.12, kurier: 0.92}
  },
  bialo: {
    nazwa: 'Biało',
    ikona: 'snieg',
    zdanie: 'Śnieg leży: sauny, narty i sanki w cenie, plaże na wyprzedaży.',
    szansa: 'Sauny i hotele w górach zarobią więcej',
    sila: a => smooth(0.4, 0.8, a.year.snow) * (1 - smooth(0.7, 0.95, a.weather.snowfall)),
    skutki: {stok: 1.5, plaza: 0.7, lody: 0.75, kawa: 1.15, plony: 0.8, statek: 0.95}
  },
  mroz: {
    nazwa: 'Mróz',
    ikona: 'mroz',
    zdanie: 'Auta na prąd chudną w oczach, a w namiocie nikt nie chce płacić.',
    szansa: 'Kawa i czapki idą jak świeże bułki',
    // Na lodowcu minus piętnaście to zwykły wtorek
    sila: a => smooth(-4, -14, a.temp + Math.max(0, -BIOME[a.land].warm) * 4),
    skutki: {prad: 1.4, paliwo: 1.08, chata: 0.78, kawa: 1.35, cieple: 1.45, lody: 0.6, ryby: 0.85, stok: 1.1, nadwoda: 0.95, turysci: 0.95}
  },
  zamiec: {
    nazwa: 'Śnieżyca',
    ikona: 'snieg',
    zdanie: 'Nic nie widać. Policja też nic nie widzi.',
    sila: a => smooth(0.6, 1, a.weather.snowfall),
    skutki: {
      predkosc: 0.85,
      pieszo: 0.86,
      jednoslad: 0.8,
      kurier: 0.78,
      policja: 0.3,
      chata: 0.8,
      turysci: 0.62,
      handel: 0.88,
      hotel: 1.08,
      stok: 0.7,
      statek: 0.75,
      kopalnia: 0.88,
      paliwo: 1.08,
      prad: 1.08
    }
  },
  mgla: {
    nazwa: 'Mgła',
    ikona: 'mgla',
    zdanie: 'Widać tyle co nic. Fotoradary też mrużą oko.',
    sila: a => (sucho(a) || a.weather.snowfall > 0.4 ? 0 : smooth(0.5, 0.95, a.weather.fog)),
    skutki: {predkosc: 0.92, kurier: 0.9, policja: 0.4, statek: 0.8, turysci: 0.92, slonce: 0.6}
  },
  piasek: {
    nazwa: 'Burza piaskowa',
    ikona: 'mgla',
    zdanie: 'Piasek w silniku, w zębach i w kanapce.',
    sila: a => (sucho(a) ? smooth(0.2, 0.85, a.weather.fog) : 0),
    skutki: {
      predkosc: 0.86,
      pieszo: 0.9,
      jednoslad: 0.84,
      paliwo: 1.12,
      prad: 1.06,
      turysci: 0.75,
      kurier: 0.88,
      policja: 0.4,
      slonce: 0.55,
      myjnia: 1.3
    }
  },
  burza: {
    nazwa: 'Burza',
    ikona: 'burza',
    zdanie: 'Statki do portu, a po niej na plażę: morze wyrzuca bursztyn.',
    szansa: 'Bursztyn na plaży',
    sila: a => smooth(0.45, 0.9, a.weather.storm),
    skutki: {statek: 0.65, plaza: 0.6, turysci: 0.82, bursztyn: 1.7, kopalnia: 0.95, wiatrak: 0.75, lody: 0.8}
  },
  wichura: {
    nazwa: 'Wichura',
    ikona: 'wiatr',
    zdanie: 'Wiatraki zarabiają, a rower jedzie tam, gdzie wieje.',
    szansa: 'Wiatraki i turbiny zarobią więcej',
    sila: a => smooth(0.55, 0.9, a.weather.wind),
    skutki: {wiatrak: 1.6, jednoslad: 0.84, pieszo: 0.96, paliwo: 1.05, prad: 1.05, chata: 0.92, plaza: 0.85, statek: 0.92}
  },
  flauta: {
    nazwa: 'Flauta',
    ikona: 'wiatr',
    zdanie: 'Ani podmuchu. Wiatraki udają pomniki.',
    sila: a => smooth(0.16, 0.08, a.weather.wind),
    skutki: {wiatrak: 0.45}
  },
  slonecznie: {
    nazwa: 'Słońce',
    ikona: 'slonce',
    zdanie: 'Panele słoneczne pracują za dwóch.',
    sila: a => day(a) * (1 - smooth(0.2, 0.8, a.weather.clouds)) * (1 - smooth(0.2, 0.6, a.weather.fog)),
    skutki: {slonce: 2.1},
    cicho: true
  },
  chmury: {
    nazwa: 'Chmury',
    ikona: 'chmury',
    zdanie: 'Panele słoneczne pracują na pół gwizdka.',
    sila: a => smooth(0.45, 0.95, a.weather.clouds),
    skutki: {slonce: 0.5},
    cicho: true
  },
  noc: {
    nazwa: 'Noc',
    ikona: 'ksiezyc',
    zdanie: 'Panele słoneczne śpią.',
    sila: a => darkAt(a.hour),
    skutki: {slonce: 0.12},
    cicho: true
  }
} as const satisfies Record<string, Zjawisko>
export type ZjawiskoId = keyof typeof ZJAWISKA
const ZJAWISKO_IDS = Object.keys(ZJAWISKA) as ZjawiskoId[]
export const zjawisko = (id: ZjawiskoId): Zjawisko => ZJAWISKA[id]

/** Od tej siły o zjawisku mówi zegar i kalendarz */
export const WIDAC = 0.3

/** Mnożnik dla jednej dziedziny */
export const skutek = (d: Dziedzina, land: BiomeId, time: number): number => policz(land, time).mnozniki[d]
export const silaOf = (id: ZjawiskoId, land: BiomeId, time: number): number => policz(land, time).sily[id]

/** Co teraz działa, od najmocniejszego */
export function trwa(land: BiomeId, time: number): ZjawiskoId[] {
  const {sily} = policz(land, time)
  return ZJAWISKO_IDS.filter(id => !zjawisko(id).cicho && sily[id] >= WIDAC).sort((a, b) => sily[b] - sily[a])
}

/** Zapowiedź na kilka minut: co przyjdzie i za ile. Pogoda wynika z zegara, więc prognoza zawsze się sprawdza. */
export function nadchodzi(land: BiomeId, time: number, ms = 8 * 60_000, step = 20_000): {id: ZjawiskoId; at: number}[] {
  const start = Math.floor(time / step) * step
  const seen = new Set(trwa(land, time))
  const out: {id: ZjawiskoId; at: number}[] = []
  for (let at = start + step; at <= start + ms; at += step) {
    const {sily} = fresh(land, at)
    for (const id of ZJAWISKO_IDS) {
      if (seen.has(id) || zjawisko(id).cicho || sily[id] < WIDAC) continue
      seen.add(id)
      out.push({id, at})
    }
  }
  return out
}

/** Które zjawiska ruszają te dziedziny i o ile razem: do panelu budynku i pulpitu auta */
export function powody(dziedziny: readonly Dziedzina[], land: BiomeId, time: number): {id: ZjawiskoId; ile: number}[] {
  const {sily} = policz(land, time)
  const out: {id: ZjawiskoId; ile: number}[] = []
  for (const id of ZJAWISKO_IDS) {
    let ile = 1
    for (const d of dziedziny) ile *= 1 + ((zjawisko(id).skutki[d] ?? 1) - 1) * sily[id]
    if (Math.abs(ile - 1) >= 0.02) out.push({id, ile})
  }
  return out.sort((a, b) => Math.abs(b.ile - 1) - Math.abs(a.ile - 1))
}

// --- Auta ---

export interface Jazda {
  predkosc: number
  /** Trzymanie w zakręcie */
  przyczepnosc: number
  hamulec: number
  /** Ile razy więcej pali */
  spalanie: Readonly<Record<Fuel, number>>
}

/** 0 = asfalt i kostka, 1 = droga gruntowa, 2 = pole */
export type Podloze = 0 | 1 | 2

/**
 * Jak jedzie się po takim podłożu. Główne drogi gmina soli sama, boczne czekają na kogoś z pługiem,
 * a błoto jest tylko tam, gdzie nie ma nawierzchni.
 */
export function jazdaPo(land: BiomeId, time: number, podloze: Podloze, odsniezone: boolean): Jazda {
  const all = policz(land, time)
  const key = podloze * 2 + (odsniezone ? 1 : 0)
  const known = all.jazda.get(key)
  if (known) return known
  const {mnozniki: m, sily} = all
  const snow = sily.zaspy * (odsniezone ? 0.1 : podloze === 0 ? 0.45 : 1)
  const mud = sily.bloto * (podloze === 2 ? 1 : podloze === 1 ? 0.45 : 0)
  // Po piasku i soli szklanka jest tylko w połowie szklanką
  const salt = odsniezone ? 0.5 : 1
  const less = (x: number): number => 1 + (x - 1) * salt
  const pije = 1 + snow * 0.15 + mud * 0.15
  const out: Jazda = {
    predkosc: m.predkosc * (1 - snow * 0.28) * (1 - mud * 0.25),
    przyczepnosc: Math.max(0.45, less(m.przyczepnosc) * (1 - snow * 0.28) * (1 - mud * 0.2)),
    hamulec: Math.max(0.45, less(m.hamulec) * (1 - snow * 0.3) * (1 - mud * 0.1)),
    spalanie: {benzyna: m.paliwo * pije, prad: m.prad * pije, wodor: (1 + (m.paliwo - 1) * 0.5) * pije}
  }
  all.jazda.set(key, out)
  return out
}

/** Pługa nie widać po stopniu ani po umowie: zimą montuje go gmina każdemu, kto ma na czym */
export const maPlug = (body: string): boolean => body === 'ciezarowka' || body === 'pickup'
/** Od takiego śniegu jest co odgarniać */
export const zasypane = (land: BiomeId, time: number): boolean => silaOf('zaspy', land, time) > 0.35
/** Tyle trzyma odśnieżona droga, zanim zasypie ją znowu */
export const ODSNIEZONE_MS = 4 * 60_000
/** Złotych za pole */
export const ZA_POLE = 1

// --- Nogi ---

/** Ubranie, które grzeje i nie przemaka; `Garment` może mówić to wprost, a bez tego decyduje krój */
export interface Okrycie {
  cut: string
  /** 0-1, ile z całego marznięcia zabiera ta jedna rzecz */
  warm?: number
  /** 0-1, ile z przemakania */
  wet?: number
}

const CIEPLE: Readonly<Record<string, number>> = {
  puchowka: 0.7,
  futro: 0.75,
  plaszcz: 0.45,
  kurtka: 0.4,
  ramoneska: 0.25,
  kombinezon: 0.45,
  sweter: 0.3,
  golf: 0.25,
  bluza: 0.2,
  kaptur: 0.22,
  czapka: 0.15,
  szalik: 0.12,
  rekawiczki: 0.12,
  kozaki: 0.15,
  trapery: 0.12,
  skora: 0.1,
  szlafrok: 0.15,
  pizama: 0.1,
  jeansy: 0.08,
  dres: 0.1,
  bojowki: 0.1
}
const SUCHE: Readonly<Record<string, number>> = {
  peleryna: 0.8,
  kalosze: 0.4,
  plaszcz: 0.45,
  kurtka: 0.45,
  puchowka: 0.4,
  kombinezon: 0.4,
  ramoneska: 0.4,
  kapelusz: 0.2,
  trapery: 0.2,
  kozaki: 0.2
}

export interface Ochrona {
  warm: number
  wet: number
}
/** Futro własne: zwierzę nie marznie, najwyżej moknie */
export const SIERSC: Ochrona = {warm: 1, wet: 0.6}

export function ochrona(worn: Iterable<Okrycie>): Ochrona {
  let warm = 0
  let wet = 0
  for (const o of worn) {
    warm += o.warm ?? CIEPLE[o.cut] ?? 0
    wet += o.wet ?? SUCHE[o.cut] ?? 0
  }
  return {warm: Math.min(1, warm), wet: Math.min(1, wet)}
}

/** Ubranie z postaci; zwierzę chodzi we własnym futrze */
export function ochronaOf(look: object): Ochrona {
  const {wear} = look as {wear?: Wear}
  return wear ? ochrona(Object.values(wear).flatMap(id => garment(id) ?? [])) : SIERSC
}

/** Jak bardzo komuś jest zimno, 0-1. Nikt od tego nie umiera, tylko wolniej przebiera nogami. */
export function marznie(land: BiomeId, time: number, o: Ochrona): number {
  const {temp, weather} = auraAt(land, time)
  return smooth(3, -12, temp - weather.wind * 4) * (1 - o.warm)
}

/** Cztery grube koła mają błoto i śnieg gdzieś */
const TERENOWE: ReadonlySet<GearId> = new Set(['traktorek', 'quad'])

/** Mnożnik prędkości na nogach i na dwóch kółkach. Tę samą liczbę bierze klient i serwer. */
export function krok(land: BiomeId, time: number, gear: GearId | null | undefined, o: Ochrona): number {
  const {mnozniki, aura} = policz(land, time)
  const way = !gear ? mnozniki.pieszo : GEARS[gear].snow ? mnozniki.sanki : TERENOWE.has(gear) ? 1 : mnozniki.jednoslad
  return way * (1 - 0.2 * marznie(land, time, o)) * (1 - 0.06 * smooth(0.4, 1, aura.weather.rain) * (1 - o.wet))
}

// --- Budynki ---

/** Ściany z płótna, papy i dobrych chęci */
const DZIURAWE: ReadonlySet<string> = new Set([
  'namiot',
  'domekpalety',
  'szopadeski',
  'blaszak',
  'papowka',
  'barakowoz',
  'kurnachata',
  'slomiany',
  'bambusowy'
])
const ZIMOWE: ReadonlySet<string> = new Set(['sauna', 'goralski', 'kamzakopianska', 'igloo'])
const PLAZOWE: ReadonlySet<string> = new Set(['kemping', 'kajaki', 'smazalnia', 'aquapark', 'basen', 'wesole', 'latarnia'])
const PLENER: ReadonlySet<string> = new Set([
  'park',
  'skwer',
  'skatepark',
  'zoo',
  'cyrk',
  'stadion',
  'boisko',
  'placzabaw',
  'targ',
  'zamek'
])
const WPROST: Readonly<Record<string, Dziedzina>> = {
  lodziarnia: 'lody',
  cukiernia: 'lody',
  kwas: 'lody',
  barmleczny: 'kawa',
  ksiegarnia: 'kawa',
  biblioteka: 'kawa',
  kapelusznik: 'cieple',
  odziezowy: 'cieple',
  obuwniczy: 'cieple',
  myjnia: 'myjnia',
  'myjnia-zetony': 'myjnia',
  wiatrak: 'wiatrak',
  turbina: 'wiatrak',
  farmasloneczna: 'slonce',
  'wiata-solarna': 'slonce',
  polawiacz: 'bursztyn',
  dzialki: 'plony'
}

/** Co z pogody dotyczy tego budynku. Nowy budynek trafia tu sam, po grupie i po tym, co wytwarza. */
export function dziedzinyOf(type: BuildingType, nadWoda: boolean): readonly Dziedzina[] {
  const own = WPROST[type.id]
  if (own) return [own]
  if (type.housing) {
    const out: Dziedzina[] = [DZIURAWE.has(type.id) ? 'chata' : 'dom']
    if (nadWoda) out.push('nadwoda')
    if (ZIMOWE.has(type.id)) out.push('stok')
    return out
  }
  if (ZIMOWE.has(type.id)) return ['stok']
  if (PLAZOWE.has(type.id)) return ['plaza']
  if (type.makes === 'zboze') return ['plony']
  if (type.group === 'wydobycie') return ['kopalnia']
  if (type.group === 'kurort') return type.nearWater ? ['plaza'] : ['hotel']
  if (type.group === 'cud' || PLENER.has(type.id)) return ['turysci']
  return type.group === 'sklep' || type.group === 'uslugi' ? ['handel'] : []
}

export function budynekPogoda(type: BuildingType, land: BiomeId, time: number, nadWoda: boolean): number {
  const {mnozniki} = policz(land, time)
  let out = 1
  for (const d of dziedzinyOf(type, nadWoda)) out *= mnozniki[d]
  return out
}

/** Z tylu pól widać jeszcze wodę z okna */
const WIDOK_NA_WODE = 6
/** Czy z budynku jest blisko nad wodę; zagląda co drugie pole, bo jezioro i tak jest większe */
export function nadWoda(water: (x: number, y: number) => boolean, x: number, y: number, size: number): boolean {
  for (let px = x - WIDOK_NA_WODE; px < x + size + WIDOK_NA_WODE; px += 2)
    for (let py = y - WIDOK_NA_WODE; py < y + size + WIDOK_NA_WODE; py += 2) if (water(px, py)) return true
  return false
}

/** Rzeczy z lady, na które popyt robi pogoda */
const CHODLIWE: Readonly<Record<string, Dziedzina>> = {lody: 'lody', kompot: 'lody', kawa: 'kawa', herbata: 'kawa'}
/** Dopiero prawdziwy upał albo mróz zmienia cenę, i to wolniej niż popyt: cennik nie ma skakać co minutę */
export function cenaPogoda(item: string, land: BiomeId, time: number): number {
  const d = CHODLIWE[item]
  const off = d ? skutek(d, land, time) - 1 : 0
  return Math.abs(off) < 0.25 ? 1 : 1 + off * 0.4
}

// --- Woda ---

/** Wysokość fali, 0 = lustro, 1 = sztorm. Pod lodem fal nie ma. */
export function waves(land: BiomeId, time: number): number {
  const {weather, year} = auraAt(land, time)
  return clamp(weather.wind ** 1.3 * 0.8 + weather.storm * 0.3, 0, 1) * (1 - smooth(0.4, 0.6, year.ice))
}

// --- Prąd ---

const BURZA_MS = DAY_MS / 4
const CIEMNO_MS = 60_000

/** Burza czasem gasi miejscowość na minutę. Wynika z numeru miejscowości i zegara, więc gaśnie u wszystkich naraz. */
export function bezPradu(town: number, land: BiomeId, time: number): boolean {
  const slot = Math.floor(time / BURZA_MS)
  const h = hash(town, slot, 77)
  if (chance(h, 3) > 0.6) return false
  const from = slot * BURZA_MS + 45_000 + chance(h, 5) * 110_000
  return time >= from && time < from + CIEMNO_MS && silaOf('burza', land, time) > 0.5
}
