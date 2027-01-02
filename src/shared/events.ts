import {DAY_MS, type Weather, weatherAt, weatherOf, yearAt} from './climate.ts'
import {hash} from './random.ts'

/**
 * Wydarzenia świata: jedno na dobę. Co i kiedy, wynika z zegara, więc kalendarz zna przyszłość bez pytania serwera.
 * Serwer dokłada tylko miejsce i to, co zależy od graczy (WorldEvent).
 */

export type EventKind = 'festyn' | 'widmo' | 'zlot' | 'golebie' | 'kometa' | 'stulecia' | 'punktualnie'

interface EventType {
  name: string
  /** Co z tego ma gracz, w kilku słowach */
  what: string
  /** Początek i koniec jako część doby; doba zaczyna się o 5:00 */
  hours: readonly [number, number]
  /** Zapowiedź; `{miejsce}` zamienia się na nazwę miejscowości */
  soon: string
  start: string
  end: string
}

export const EVENTS: Record<EventKind, EventType> = {
  festyn: {
    name: 'Festyn',
    what: 'Bilety za podwójną cenę',
    hours: [0.469, 0.92],
    soon: 'Festyn: {miejsce}. Kiełbasa już się kończy.',
    start: '{miejsce}: festyn otwarty! Tam bilety liczą się podwójnie.',
    end: 'Koniec festynu. Zaginął jeden wójt.'
  },
  widmo: {
    name: 'Pociąg widmo',
    what: 'Zrób mu zdjęcie',
    hours: [0.78, 0.97],
    soon: '{miejsce}: ktoś słyszy pociąg, którego nie ma w rozkładzie.',
    start: '{miejsce}: widmo wjeżdża na tor, którego nie ma.',
    end: 'Widmo odjechało. Punktualnie, więc na pewno nie nasze.'
  },
  zlot: {
    name: 'Zlot parowozów',
    what: 'Parowozy zarabiają podwójnie',
    hours: [0.1875, 0.66],
    soon: 'Zlot parowozów: {miejsce}. Proszę zdjąć pranie.',
    start: '{miejsce}: zlot trwa. Para w gwizdek i podwójny zarobek.',
    end: 'Koniec zlotu. Dym zostanie do wtorku.'
  },
  golebie: {
    name: 'Strajk gołębi',
    what: 'Podejdź i krzycz albo trąb, aż wszystkie ustąpią',
    hours: [0.094, 0.5625],
    soon: 'Gołębie zbierają się: {miejsce}. Mają transparent.',
    start: '{miejsce}: gołębie siadły na torach. Podejdź i krzycz albo trąb, a odlecą.',
    end: 'Gołębie rozeszły się do domów.'
  },
  kometa: {
    name: 'Kometa',
    what: 'Podwójne doświadczenie',
    hours: [0.766, 0.985],
    soon: 'W nocy przeleci kometa. Opóźnienie: 76 lat.',
    start: 'Kometa nad nami! Doświadczenie liczy się podwójnie.',
    end: 'Kometa pojechała dalej. Biletu nie miała.'
  },
  stulecia: {
    name: 'Zamieć stulecia',
    what: 'Bez pługa jedzie się powoli',
    hours: [0.28, 0.81],
    soon: 'Idzie zamieć stulecia. Druga w tym roku.',
    start: 'Zamieć stulecia! Pługi w cenie złota.',
    end: 'Zamieć minęła. Znaleziono peron trzeci.'
  },
  punktualnie: {
    name: 'Dzień Bez Opóźnień',
    what: 'Bez wypadku bilety droższe o połowę',
    hours: [0.047, 0.75],
    soon: 'Dziś Dzień Bez Opóźnień. Nikt nie wie, jak to się stało.',
    start: 'Dzień Bez Opóźnień! Kto jedzie bez wypadku, zarabia o połowę więcej.',
    end: 'Dzień Bez Opóźnień dobiegł końca. Trochę po czasie.'
  }
}

const POOL: readonly EventKind[] = ['festyn', 'golebie', 'widmo', 'zlot', 'kometa', 'punktualnie']

export interface EventPlan {
  /** Numer doby */
  id: number
  kind: EventKind
  from: number
  until: number
}

/** Wydarzenie z serwera: plan i miejsce */
export interface WorldEvent extends EventPlan {
  x: number
  y: number
  town: number | null
  place: string
  /** Ile gołębi trzeba jeszcze przekonać */
  left?: number
}

/** Strajk kończy się, gdy ustąpi ostatni gołąb, a nie dopiero o umówionej godzinie */
export const poWszystkim = (e: WorldEvent): boolean => e.kind === 'golebie' && e.left === 0

export function planFor(day: number): EventPlan {
  const {season, progress} = yearAt((day + 0.5) * DAY_MS)
  const block = Math.floor(day / POOL.length)
  const at = day - block * POOL.length
  // Kolejność w każdej kolejce tasuje się na nowo, ale wszystko pojawia się raz
  const order = POOL.map((kind, i) => ({kind, key: hash(block, i, 41)})).sort((a, b) => a.key - b.key)
  const kind = season === 'zima' && progress > 0.5 ? 'stulecia' : order[at]!.kind
  const [a, b] = EVENTS[kind].hours
  return {id: day, kind, from: (day + a) * DAY_MS, until: (day + b) * DAY_MS}
}

/** Wydarzenie, które trwa albo zacznie się jako następne */
export function nextPlan(time: number): EventPlan {
  const day = Math.floor(time / DAY_MS)
  const today = planFor(day)
  return today.until > time ? today : planFor(day + 1)
}

export function planNow(time: number): EventPlan | null {
  const plan = planFor(Math.floor(time / DAY_MS))
  return time >= plan.from && time < plan.until ? plan : null
}

/** Zapowiedź minutę wcześniej, żeby zdążyć dojechać */
export const NOTICE_MS = 60_000

const BLIZZARD = weatherOf('zamiec')
const FADE_MS = 20_000

/** Pogoda razem z zamiecią stulecia, której climate.ts nie zna */
export function weatherNow(time: number): Weather {
  const weather = weatherAt(time)
  const plan = planNow(time)
  if (plan?.kind !== 'stulecia') return weather
  const t = Math.min(1, (time - plan.from) / FADE_MS, (plan.until - time) / FADE_MS)
  const mix = (key: Exclude<keyof Weather, 'kind'>): number => weather[key] + (BLIZZARD[key] - weather[key]) * t
  return {
    kind: 'zamiec',
    rain: mix('rain'),
    snowfall: mix('snowfall'),
    fog: mix('fog'),
    clouds: mix('clouds'),
    wind: mix('wind'),
    storm: mix('storm')
  }
}

const GHOST_LAP = 46_000
/** Gdzie w tej chwili jest pociąg widmo. Jeździ w kółko, bo nie zna innej drogi. */
export function ghostAt(e: {x: number; y: number}, time: number): {x: number; y: number; angle: number} {
  const at = (t: number): {x: number; y: number} => {
    const a = ((t % GHOST_LAP) / GHOST_LAP) * Math.PI * 2
    const r = 13 + Math.sin(a * 2) * 3.5
    return {x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r}
  }
  const here = at(time)
  const next = at(time + 120)
  return {...here, angle: Math.atan2(next.y - here.y, next.x - here.x)}
}

export const PIGEONS = 14
/** W takim promieniu od stacji gołębie zatrzymują ruch */
export const PIGEON_REACH = 6
/** Z tylu pól krzyk dociera do gołębi: tyle, ile widać z przystanku. Podpowiedź i serwer liczą to tak samo. */
export const PIGEON_HEAR = 12
/** Tyle gołębi ustępuje po jednym krzyku, żeby strajk nie skończył się chrypką */
export const PIGEONS_A_SHOUT = 2
/** Tak szybko wolno jechać między gołębiami */
export const PIGEON_SPEED = 2
