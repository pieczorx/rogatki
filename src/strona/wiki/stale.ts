import {OD_KIEDY} from '../../client/odkrywanie.ts'
import {BIOME_IDS} from '../../shared/biomy.ts'
import {
  COW_COST,
  CROSSING_COST,
  DRIVER_SHARE,
  EXPLORE_REWARD,
  fare,
  HIRE_COST,
  hornRange,
  NEXT_VILLAGE,
  OFFLINE_MS,
  OFFLINE_SHARE,
  REFUND,
  SHOP_RANGE,
  SHOUT_RANGE,
  SIGN_COST,
  STATION_SHARE,
  STATION_SPACING,
  SWIM_SPEED,
  stationCost,
  stationReach,
  stationRoom,
  type Tool,
  TOOL_LEVEL,
  TRACK_FEE,
  xpForLevel
} from '../../shared/balance.ts'
import {GRAFIKA_CZEKA_DNI, MIESIECY_MAX} from '../../shared/banery.ts'
import {bridgeType} from '../../shared/catalog/mosty.ts'
import {statekType, statkiIn} from '../../shared/catalog/statki.ts'
import {TABLICE} from '../../shared/catalog/tablice.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {GARMENT_LIST} from '../../shared/catalog/ubrania.ts'
import {CENY, kwotaTekstem, WALUTY} from '../../shared/ceny.ts'
import {type UpgradeType, UPGRADES} from '../../shared/catalog/upgrades.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import type {Season} from '../../shared/climate.ts'
import {BRAKE, consistOf, TOP_SPEED} from '../../shared/consist.ts'
import {APPEAL_REACH, appealOf, RENT_SECONDS} from '../../shared/czynsz.ts'
import {LIMIT} from '../../shared/geo.ts'
import {GOALS} from '../../shared/goals.ts'
import {FAR_AWAY, tradePrice} from '../../shared/handel.ts'
import {language} from '../../shared/i18n/jezyki.ts'
import {ROADS} from '../../shared/drogi.ts'
import {fineFor, overLimit, RUN_OVER} from '../../shared/jazda.ts'
import {KOD_CYFR} from '../../shared/konto.ts'
import {grantFor, MIN_TRIP, minTrip, stopReach} from '../../shared/miasta.ts'
import {MAX_MISJI, MAX_WPADEK, RODZINA_IDS} from '../../shared/misje.ts'
import {brakingDistance} from '../../shared/motion.ts'
import {nameCost} from '../../shared/nazwy.ts'
import {MAX_ORDERS} from '../../shared/orders.ts'
import {PLOT_TRINKETS, SCENE_REACH, trinketLimit} from '../../shared/ozdoby.ts'
import {SWIATLA_OD} from '../../shared/pasy.ts'
import {TEMPO, TEMPO_LUKU} from '../../shared/pierwszenstwo.ts'
import type {Crime, CrossingCategory} from '../../shared/protocol.ts'
import {RAIL_COST, tileCost, TRAM_COST, WIRE_COST} from '../../shared/rail.ts'
import {railState, type RailTrouble, WANDERLUST} from '../../shared/seasons.ts'
import {
  LOOP_MIN,
  LOOP_SIZE,
  REPAIR_LEAST,
  REPAIR_MOST,
  repairCost,
  RIDE_FEE,
  SIGNAL_COST,
  TOURIST_FARE,
  wreckMs
} from '../../shared/semafory.ts'
import {HART, KULIG_LUDZI, KULIG_MS, KULIG_ZA_POLE, ODSNIEZONE_MS, ZA_POLE} from '../../shared/skutki.ts'
import {EFEKTY, SCENY} from '../../shared/swiatlo.ts'
import {ESTAKADA} from '../../shared/wezly.ts'
import {hospitalBill} from '../../shared/wypadek.ts'
import {
  FERRY,
  guestRoom,
  haulMs,
  haulPrice,
  MAX_STATKI,
  PORT_CUT,
  RAIL_PRICE,
  RAIL_REACH,
  RAIL_TIME,
  repairOf,
  RHYTHM,
  SHORT_TRIP,
  tripFare
} from '../../shared/zegluga.ts'
import {plotLimit} from '../../shared/ziemia.ts'
import {Terrain} from '../../shared/worldgen.ts'
import type {Say} from '../baza/slowa.ts'

type Value = (say: Say) => string
const count =
  (n: number): Value =>
  say =>
    say.number(n)
const zl =
  (n: number): Value =>
  say =>
    say.zl(n)
/** `zl` zaokrągla do złotówki, a niektóre stawki to grosze */
const grosze =
  (n: number): Value =>
  say =>
    `${n.toLocaleString(language(say.lang).locale, {maximumFractionDigits: 2})} zł`
/** Część jako procent: 0.175 to 17,5 */
const percent = (part: number): Value => count(Math.round(part * 1000) / 10)
const minutes = (ms: number): Value => count(ms / 60_000)

const kayak = statekType('kajak')
const waterTram = statekType('tramwaj-wodny')

const QUIET = {mood: 0, park: false, sklep: false, stacja: false, cud: false}
const rewards = (goals: readonly {reward: number}[]): number => goals.reduce((sum, goal) => sum + goal.reward, 0)
const passengers = GOALS.findIndex(goal => goal.id === 'pasazerowie')

/** Bilet za jedno pole, gdy trasa jest już dość długa na pełną stawkę */
const PER_TILE = (fare(1000 + NEXT_VILLAGE, 100) - fare(NEXT_VILLAGE, 100)) / 100_000

/** Liczby, które mają tylko nazwę: {max-statkow} */
export const NUMBERS: Readonly<Record<string, Value>> = {
  // Cele i pierwsze pieniądze
  'cele-ile': count(GOALS.length),
  'cele-razem': zl(rewards(GOALS)),
  'cele-kwadrans': zl(rewards(GOALS.slice(0, passengers + 1))),
  'pierwsi-pasazerowie': count(GOALS[passengers]!.count),
  gacie: zl(Math.min(...GARMENT_LIST.filter(g => g.slot === 'nogi' && g.price > 0).map(g => g.price))),
  zwiedzanie: zl(EXPLORE_REWARD),
  plywanie: count(SWIM_SPEED),
  'max-zlecen': count(MAX_ORDERS),
  'szpital-procent': percent(hospitalBill(10_000) / 10_000),
  'szpital-najmniej': zl(hospitalBill(100)),
  'szpital-najwiecej': zl(hospitalBill(1e9)),
  'bez-ciebie': percent(OFFLINE_SHARE),
  'bez-ciebie-godzin': count(OFFLINE_MS / 3_600_000),

  // Czynsz
  'czynsz-co': count(RENT_SECONDS),
  'okolica-pol': count(APPEAL_REACH),
  'okolica-parki': percent(appealOf({...QUIET, mood: 9}) - 1),
  'okolica-sklep': percent(appealOf({...QUIET, sklep: true}) - 1),
  'okolica-przystanek': percent(appealOf({...QUIET, stacja: true}) - 1),
  'okolica-cud': percent(appealOf({...QUIET, cud: true}) - 1),

  // Kolej
  'tor-pole': zl(RAIL_COST.ziemia),
  'tor-las': zl(tileCost(Terrain.FOREST, 'rail')),
  'tor-wzgorze': zl(tileCost(Terrain.HILL, 'rail')),
  'tunel-pole': zl(RAIL_COST.tunel),
  'tunel-szczyt': zl(tileCost(Terrain.PEAK, 'rail')),
  'tramwaj-pole': zl(TRAM_COST.ziemia),
  'tramwaj-tunel': zl(TRAM_COST.tunel),
  'drut-pole': zl(WIRE_COST),
  semafor: zl(SIGNAL_COST),
  'mijanka-od': count(LOOP_MIN),
  'mijanka-do': count(LOOP_SIZE),
  // Po polu zostaje na semafory i zwrotnice
  'mijanka-prosta': count(LOOP_MIN + 3),
  'mijanka-semafory': zl(4 * SIGNAL_COST),
  'mijanka-krotka': zl(4 * SIGNAL_COST + (LOOP_MIN - 1) * RAIL_COST.ziemia),
  'mijanka-cala': zl(4 * SIGNAL_COST + (LOOP_SIZE - 1) * RAIL_COST.ziemia),
  'dzwig-od': count(wreckMs(0) / 1000),
  'dzwig-do': count(wreckMs(TOP_SPEED) / 1000),
  'naprawa-najmniej': zl(REPAIR_LEAST),
  'naprawa-najwiecej': zl(REPAIR_MOST),
  'maszynista-cena': zl(HIRE_COST),
  'maszynista-bierze': percent(DRIVER_SHARE),
  'maszynista-zostawia': zl(100 * (1 - DRIVER_SHARE)),
  'cudzy-pociag': percent(STATION_SHARE),
  'tramwaj-od': count(minTrip('tram')),
  'tramwaj-ulica': count(TEMPO.jezdnia * 10),
  'tramwaj-luk': count(TEMPO_LUKU * 10),
  'cudzy-tor': grosze(TRACK_FEE),
  'pelny-bilet': count(NEXT_VILLAGE),
  'bilet-start': zl(fare(NEXT_VILLAGE, 100) / 100 - NEXT_VILLAGE * PER_TILE),
  'bilet-pole': grosze(PER_TILE),
  'cudzym-20': zl(20 * RIDE_FEE),
  'najkrotszy-kurs': count(MIN_TRIP),
  'turysta-placi': percent(TOURIST_FARE - 1),
  'gmina-doplaca': percent(grantFor(1000) / 1000),
  'gmina-najwiecej': zl(grantFor(1e9)),
  'kasa-pol': count(SHOP_RANGE),
  'przystanki-odstep': count(STATION_SPACING),
  'klakson-pol': count(hornRange(0)),
  'krzyk-pol': count(SHOUT_RANGE),
  'przejazd-razem': zl(Object.values(CROSSING_COST).reduce((sum, cost) => sum + cost, 0)),
  'tabliczka-wylam': zl(SIGN_COST),
  krowa: zl(COW_COST),

  // Handel
  krainy: count(BIOME_IDS.length),
  'daleko-pol': count(FAR_AWAY),

  // Statki
  'max-statkow': count(MAX_STATKI),
  'statki-szopa': count(statkiIn('stocznia-mala').length),
  'statki-stocznia': count(statkiIn('stocznia').length),
  'statki-suwnica': count(statkiIn('stocznia-duza').length),
  'rytm-wiosel': percent(RHYTHM - 1),
  'laweta-kajak': zl(haulPrice(kayak, 400)),
  'laweta-kajak-tor': zl(haulPrice(kayak, 400, true)),
  'laweta-titanik': zl(haulPrice(statekType('titanik'), 400)),
  'laweta-najdluzej': minutes(haulMs(kayak, 1e6)),
  'laweta-stacja': count(RAIL_REACH),
  'tor-cena': percent(RAIL_PRICE),
  'tor-czas': percent(RAIL_TIME),
  'naprawa-titanika': zl(repairOf(statekType('titanik'))),
  'rejs-najblizej': count(SHORT_TRIP),
  'rejs-kajak': zl(tripFare(kayak, 100)),
  'rejs-tramwaj': zl(tripFare(waterTram, 100)),
  'rejs-kajak-daleko': zl(tripFare(kayak, 300)),
  'rejs-tramwaj-daleko': zl(tripFare(waterTram, 300)),
  'rejs-tramwaj-komplet': zl(tripFare(waterTram, 300) * guestRoom(waterTram)),
  'prom-dodatek': percent(FERRY - 1),
  'port-bierze': percent(1 - PORT_CUT),

  // Misje
  'rodziny-misji': count(RODZINA_IDS.length),
  'max-misji': count(MAX_MISJI),
  'max-wpadek': count(MAX_WPADEK),

  // Pogoda
  'plug-pole': zl(ZA_POLE),
  'plug-trzyma': minutes(ODSNIEZONE_MS),
  'kulig-ludzi': count(KULIG_LUDZI),
  'kulig-pole': count(KULIG_ZA_POLE),
  'kulig-przerwa': minutes(KULIG_MS),
  hart: count(HART),

  // Światła, tabliczki i banery
  'drobiazgi-na-dzialce': count(PLOT_TRINKETS),
  'drobiazgi-na-start': count(trinketLimit(1)),
  'drobiazgi-co-poziom': count(trinketLimit(2) - trinketLimit(1)),
  odkup: percent(REFUND),
  'efekty-swiatla': count(Object.keys(EFEKTY).length),
  'sceny-swiatla': count(Object.keys(SCENY).length),
  'scena-zasieg': count(SCENE_REACH),
  'baner-cena': say => {
    const all = WALUTY.map(w => kwotaTekstem(CENY.baner[w], w, language(say.lang).locale))
    return `${all.slice(0, -1).join(', ')} ${say({en: 'or', pl: 'albo'})} ${all.at(-1)}`
  },
  'baner-nosniki': count(TABLICE.length),
  'baner-miesiecy': count(MIESIECY_MAX),
  'baner-czeka': count(GRAFIKA_CZEKA_DNI),

  // Mapa i konto
  'swiat-szerokosc': count(2 * LIMIT),
  'kod-cyfr': count(KOD_CYFR),

  // Drogi
  'potracenie-od': count(RUN_OVER * 10),
  'swiatla-od': count(SWIATLA_OD),
  'estakada-od': count(ESTAKADA.min),
  'estakada-do': count(ESTAKADA.max)
}

const goal = (id: string): {reward: number; count: number} => {
  const one = GOALS.find(g => g.id === id)
  if (!one) throw new Error('nie ma takiego celu')
  return one
}

/** Jaką część gotówki zabiera mandat, zanim dojdzie do górnej granicy */
const shareOf = (crime: Crime): number => (fineFor([crime], 20_000) - fineFor([crime], 10_000)) / 10_000

const upgrade = (id: string): UpgradeType => {
  const one = UPGRADES.find(u => u.id === id)
  if (!one) throw new Error('nie ma takiego ulepszenia')
  return one
}

/** Liczby zależne od tego, co stoi po dwukropku. Czego gra nie zna, z tego wychodzi NaN i budowanie strony staje. */
export const PARAMS: Readonly<Record<string, (of: string) => Value>> = {
  /** Kilka celów naraz: {nagroda:znaleziska+kram} */
  nagroda: ids => zl(rewards(ids.split('+').map(goal))),
  /** Ile sztuk każe zrobić cel */
  'cel-ile': id => count(goal(id).count),
  doswiadczenie: level => count(xpForLevel(Number(level))),
  dzialek: level => count(plotLimit(Number(level))),
  /** Poziom, na którym narzędzie najpóźniej wchodzi na pasek; cel potrafi je tam dać wcześniej */
  'na-pasku': tool => count(OD_KIEDY[tool]?.poziom ?? Number.NaN),
  narzedzie: tool => count(TOOL_LEVEL[tool as Tool]),
  /** Tyle pól w zwykłym wagonie, a z nazwą pojazdu w nim: {bilet-za:45/drezyna} */
  'bilet-za'(of) {
    const [far, train] = of.split('/')
    return zl(fare(Number(far), train ? vehicle(train).comfort : 1))
  },
  'turysta-za'(of) {
    const [far, train] = of.split('/') as [string, string]
    return zl(fare(Number(far), vehicle(train).comfort) * TOURIST_FARE)
  },
  /** O ile chętniej niż jesienią jeździ się w tej porze roku */
  chec: season => percent(WANDERLUST[season as Season] - 1),
  /** Pola, na których staje pociąg jadący tyle km/h, także na śliskim: {hamowanie:140/mokre-liscie} */
  hamowanie(of) {
    const [speed, trouble = 'brak'] = of.split('/')
    return count(Math.round(brakingDistance(Number(speed) / 10, BRAKE * railState(trouble as RailTrouble, false).brake)))
  },
  /** O ile procent wolniej jeżdżą wtedy pociągi bez pługa */
  'tor-wolniej': trouble => percent(1 - railState(trouble as RailTrouble, false).speed),
  ulepszenie: id => percent(upgrade(id).share),
  'ulepszenie-najmniej': id => zl(upgrade(id).min),
  /** O ile szybciej jedzie albo drożej wozi pociąg z tym ulepszeniem */
  'ulepszenie-daje'(id) {
    const [plain, better] = [[], [upgrade(id).id]].map(upgrades => consistOf([{type: 'sa105', upgrades}], 'rail'))
    return percent((better!.speed / plain!.speed) * (better!.comfort / plain!.comfort) - 1)
  },
  /** Najdroższa naprawa po kraksie, gdy pociąg jest wart tyle, ile w sklepie */
  naprawa: train => zl(repairCost(vehicle(train).price, TOP_SPEED)),
  'przystanek-cena': level => zl(stationCost(Number(level))),
  'przystanek-miejsc': level => count(stationRoom(Number(level))),
  'przystanek-okolica': level => count(stopReach(Number(level))),
  'przystanek-staje': level => count(stationReach(Number(level))),
  'nazwa-przystanku': level => zl(nameCost({co: 'stacja', level: Number(level), served: 0})),
  /** Cena mostu nad tyloma polami wody: {most:kozlowy/4} */
  most(of) {
    const [id, tiles] = of.split('/') as [string, string]
    const {base, cost} = bridgeType(id)
    return zl(base + cost * Number(tiles))
  },
  /** Jaką część prędkości zachowuje na nim pociąg */
  'most-tempo': id => percent(bridgeType(id).speed),
  przejazd: category => zl(CROSSING_COST[category as CrossingCategory]),
  'mandat-staly': crime => zl(fineFor([crime as Crime], 10_000) - 10_000 * shareOf(crime as Crime)),
  'mandat-czesc': crime => percent(shareOf(crime as Crime)),
  'mandat-najwiecej': crime => zl(fineFor([crime as Crime], 1e9)),
  /** Od ilu km/h radar zaczyna się interesować na tej drodze */
  radar(key) {
    const {limit} = ROADS.find(r => r.key === key)!
    return count(Math.round((100 - overLimit(100, limit)) * 10))
  },
  /** Przewinienie i pieniądze w portfelu: {mandat:predkosc/20000} */
  mandat(of) {
    const [crimes, money] = of.split('/') as [string, string]
    return zl(fineFor(crimes.split('+') as Crime[], Number(money)))
  },
  /** Towar i odległość od jego krainy: {sprzedaz:marmur/1900} */
  sprzedaz(of) {
    const [goods, far] = of.split('/') as [Goods, string]
    return zl(Math.round(tradePrice(goods, Number(far))))
  }
}
