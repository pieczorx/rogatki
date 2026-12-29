import {type BiomeId, yearIn} from './biomy.ts'
import {hourAt, type Season, yearAt} from './climate.ts'
import {BRAKE} from './consist.ts'
import {planNow, weatherNow} from './events.ts'
import {type BridgeType, isWalkable} from './catalog/mosty.ts'
import type {CarInfo} from './protocol.ts'
import {isRock, isWater, Terrain} from './worldgen.ts'

/**
 * Co pora roku robi z grą. Jak wszystko w climate.ts wynika z zegara, więc serwer i klient liczą to samo,
 * a przez sieć idzie tylko zmieniona prędkość i hamulec pociągu.
 */

/** Od tej grubości lód trzyma postać */
const ICE_HOLDS = 0.6

/** Pogoda zmienia się powoli, a pytają o nią setki pociągów i każdy krok: wystarczy liczyć ją raz na sekundę */
function everySecond<T>(make: (time: number) => T): (time: number) => T {
  let at = Number.NaN
  let last: T
  return time => {
    const second = Math.floor(time / 1000)
    if (second !== at) {
      at = second
      last = make(second * 1000)
    }
    return last
  }
}

/** Jeziora i rzeki zamarzają, morze nie */
export const frozenAt = everySecond(time => yearAt(time).ice >= ICE_HOLDS)

/** To samo w konkretnej krainie: na lodowcu trzyma zawsze, a na pustyni nigdy */
export const frozenIn = (biome: BiomeId, time: number): boolean => yearIn(biome, yearAt(time)).ice >= ICE_HOLDS
/** Śnieg leży na tyle gruby, że da się z niego lepić i po nim zjeżdżać */
export const snowyIn = (biome: BiomeId, time: number): boolean => yearIn(biome, yearAt(time)).snow > 0.45

/** Czy na polu da się stanąć suchą nogą. Jedna reguła dla serwera (`canStand`) i klienta (`walkable`). */
export function standable(kind: Terrain, track: number, road: number, frozen: boolean, bridge?: BridgeType, planks = false): boolean {
  if (planks) return true
  // O tym, czy most trzyma, mówi on sam, a nie to, co na nim leży
  if (isWater(kind))
    return (bridge ? isWalkable(bridge) : (track | road) !== 0) || (frozen && (kind === Terrain.LAKE || kind === Terrain.RIVER))
  // Na zbocze trzeba się wspiąć, a to osobna sprawa (gory.ts); tu liczy się tylko tunel
  return !isRock(kind) || (track | road) !== 0
}

/** Woda bez lodu i bez pomostu, po którym da się iść: tu się płynie. Serwer ma `canSwim`, a klient `swims`. */
export const swimmable = (...under: Parameters<typeof standable>): boolean => isWater(under[0]) && !standable(...under)

// --- Tory ---

export type RailTrouble = 'snieg' | 'zamiec' | 'stulecia' | 'liscie' | 'mokre-liscie' | 'mgla' | 'upal' | 'brak'

/** Mnożniki prędkości, ruszania i hamowania */
export interface RailState {
  speed: number
  acc: number
  brake: number
}

const STATES: Record<RailTrouble, RailState> = {
  brak: {speed: 1, acc: 1, brake: 1},
  snieg: {speed: 0.86, acc: 0.8, brake: 0.92},
  zamiec: {speed: 0.7, acc: 0.7, brake: 0.86},
  stulecia: {speed: 0.55, acc: 0.6, brake: 0.82},
  liscie: {speed: 1, acc: 0.88, brake: 0.74},
  'mokre-liscie': {speed: 1, acc: 0.8, brake: 0.62},
  // Maszynista jedzie tak, żeby widzieć semafor, zanim go minie
  mgla: {speed: 0.88, acc: 1, brake: 1},
  upal: {speed: 0.82, acc: 1, brake: 1}
}
const PLOWED: Partial<Record<RailTrouble, RailState>> = {
  snieg: {speed: 1, acc: 1, brake: 0.97},
  zamiec: {speed: 0.95, acc: 0.95, brake: 0.95},
  stulecia: {speed: 0.88, acc: 0.9, brake: 0.92}
}

/** Kłopot na szynach. Zmienia się skokami, bo każda zmiana to wiadomość o każdym jadącym pociągu. */
export const troubleAt = everySecond((time): RailTrouble => {
  if (planNow(time)?.kind === 'stulecia') return 'stulecia'
  const weather = weatherNow(time)
  const {season, autumn, snow} = yearAt(time)
  if (snow > 0.5) return weather.snowfall > 0.8 ? 'zamiec' : 'snieg'
  if (autumn > 0.5) return weather.rain > 0.35 ? 'mokre-liscie' : 'liscie'
  if (weather.fog > 0.7) return 'mgla'
  const hour = hourAt(time)
  if (season === 'lato' && hour > 11.5 && hour < 15.5 && weather.clouds < 0.5) return 'upal'
  return 'brak'
})

export const hasPlow = (cars: readonly CarInfo[]): boolean => cars[0]?.upgrades?.includes('plug') ?? false

export const railState = (trouble: RailTrouble, plow: boolean): RailState => (plow && PLOWED[trouble]) || STATES[trouble]

/** Hamulec, na jaki może dziś liczyć ten skład. Z niego trzeba liczyć drogę hamowania, a nie z samego `BRAKE`. */
export const brakeOf = (cars: readonly CarInfo[], time: number): number => BRAKE * railState(troubleAt(time), hasPlow(cars)).brake

// --- Ludzie ---

/** Ilu ludziom chce się ruszyć z domu */
export const WANDERLUST: Record<Season, number> = {wiosna: 1.25, lato: 1.1, jesien: 1, zima: 0.9}
/** Jak mocno ciągną kurorty */
export const RESORT_PULL: Record<Season, number> = {wiosna: 1, lato: 2.2, jesien: 0.8, zima: 0.6}

// --- Megafon ---

/** Zapowiedzi, gdy coś się zmienia. Jedna z listy, żeby co rok nie było tak samo. */
export const TROUBLE_NEWS: Record<RailTrouble, readonly string[]> = {
  brak: ['Tory wolne. Prosimy o zachowanie spokoju.', 'Utrudnienia zakończone. Następne już w drodze.'],
  snieg: ['Zima zaskoczyła wszystkich. Znowu.', 'Śnieg na torach. Kto ma pług, ten jedzie.'],
  zamiec: ['Zamieć. Opóźnienia ulegną opóźnieniu.', 'Zamieć. Semafory widać tylko z pamięci.'],
  // Ogłasza ją wydarzenie
  stulecia: [],
  liscie: ['Liście na torach. Prosimy hamować wcześniej.', 'Spadł liść. Kolej prosi o wyrozumiałość.'],
  'mokre-liscie': ['Mokre liście na torach. Hamujcie wczoraj.', 'Deszcz i liście. Pociągi przepraszają i jadą dalej.'],
  mgla: ['Mgła. Pociąg zapewne jedzie.', 'Mgła na torach. Następny przystanek: chyba ten sam.'],
  upal: ['Upał. Szyny dłuższe, cierpliwość krótsza.', 'W południe jedziemy wolniej. Szyny się opalają.']
}
export const SEASON_NEWS: Record<Season, string> = {
  wiosna: 'Wiosna. Krokusy kwitną, remonty też.',
  lato: 'Lato. Klimatyzacja działa w sąsiednim wagonie.',
  jesien: 'Jesień. Grzyby w lesie, liście na torach.',
  zima: 'Zima. Rozkład jazdy zapada w sen.'
}
