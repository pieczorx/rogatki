import {OD_KIEDY} from '../../client/odkrywanie.ts'
import {type PageId, PAGES, pageStamps, PHOTO_RANGE, PHOTO_REWARD, STAMP_IDS} from '../../shared/album.ts'
import {BIOME_IDS} from '../../shared/biomy.ts'
import {
  BUILD_RANGE,
  COW_COST,
  cenaWozu,
  CROSSING_COST,
  DRIVER_SHARE,
  EXPLORE_REWARD,
  fare,
  GEAR_PRICE,
  GIFT_REACH,
  GIFTS,
  GIFTS_A_DAY,
  GOAL_XP,
  HIRE_COST,
  hornRange,
  IMMUNE_MS,
  MAX_MARGIN,
  MAYOR_VALUE,
  NEXT_VILLAGE,
  OFFLINE_MINUTES,
  OFFLINE_MS,
  OFFLINE_SHARE,
  PORZUCONY_MS,
  REFUND,
  SETTLE_SHARE,
  SHOP_RANGE,
  SHOUT_RANGE,
  SIGN_COST,
  SLOW_MS,
  STATION_SHARE,
  STATION_SPACING,
  SWIM_SPEED,
  THROW_MS,
  THROW_RANGE,
  type Tool,
  TOOL_LEVEL,
  TOWN_RANKS,
  TOWN_REACH,
  TRACK_FEE,
  WALK_IN,
  WALK_TOWN,
  xpForLevel
} from '../../shared/balance.ts'
import {GRAFIKA_CZEKA_DNI, MIESIECY_MAX} from '../../shared/banery.ts'
import {BILET_OD, CENA_BILETU, ILE_NA_BILET} from '../../shared/bilet.ts'
import {czasBudowy} from '../../shared/budowy.ts'
import {AUTO_LIST, autoType, type Fuel} from '../../shared/catalog/auta.ts'
import {BUILDINGS, buildingType} from '../../shared/catalog/buildings.ts'
import {BRAND_LIST} from '../../shared/catalog/marki.ts'
import {bridgeType} from '../../shared/catalog/mosty.ts'
import {cenaWiaduktu, wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {STOPS, stopsFor, type StopType} from '../../shared/catalog/przystanki.ts'
import {ludziNa, NA_PRZYSTANI, statekType, statkiIn} from '../../shared/catalog/statki.ts'
import {TABLICE} from '../../shared/catalog/tablice.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {GARMENT_LIST} from '../../shared/catalog/ubrania.ts'
import {type UpgradeType, UPGRADES} from '../../shared/catalog/upgrades.ts'
import {vehicle, VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import {OD_BRZEGU} from '../../shared/brzeg.ts'
import {CENY, kwotaTekstem, type Waluta, WALUTY} from '../../shared/ceny.ts'
import {CHAT_LENGTH, type GearId, GEARS, GESTURES, NAME_LENGTH} from '../../shared/characters.ts'
import {DAY_MS, hourAt, type Season, SEASON_MS, YEAR_MS} from '../../shared/climate.ts'
import {RZECZY_NA_DZIEN, SZTUK} from '../../shared/dary.ts'
import {SIGHT_KINDS} from '../../shared/cudanatury.ts'
import {BRAKE, consistOf, TOP_SPEED} from '../../shared/consist.ts'
import {APPEAL_REACH, appealOf, customersOf, RENT_SECONDS} from '../../shared/czynsz.ts'
import {NOTICE_MS, PIGEONS} from '../../shared/events.ts'
import {FIND_MS} from '../../shared/finds.ts'
import {BITE_GRACE, BITE_MS, CALM, FISH_IDS, type FishId, fishOf, fishPrice, PULL_LIMIT} from '../../shared/fish.ts'
import {LIMIT} from '../../shared/geo.ts'
import {NARAZ, WYMIANA_MS, ZAMOWIENIE_MS} from '../../shared/cele/czasowe.ts'
import {GWIAZDKA_KASA, GWIAZDKA_PUNKTUALNOSC, GWIAZDKA_TLOK} from '../../shared/cele/gwiazdki.ts'
import {CELE} from '../../shared/cele/lista.ts'
import {czescAwansu} from '../../shared/cele/nagrody.ts'
import {ROZDZIALY, W_ROZDZIALE} from '../../shared/cele/rozdzialy.ts'
import {UKRYTE_IDS} from '../../shared/cele/ukryte.ts'
import {GOALS} from '../../shared/goals.ts'
import {POD_GORE} from '../../shared/gory.ts'
import {
  appetite,
  BAG,
  deliveryFee,
  deliveryMs,
  demand,
  FAR_AWAY,
  HUNGER_MS,
  MEET_REACH,
  PARCEL_MS,
  POOR,
  SMS_A_MINUTE,
  SMS_KEPT,
  SMS_LENGTH,
  tradePrice,
  TRADERS,
  TRUNK_REACH
} from '../../shared/handel.ts'
import {language} from '../../shared/i18n/jezyki.ts'
import {OFF_ROAD, ROADS} from '../../shared/drogi.ts'
import {
  burn,
  CAN_FILLS,
  carsAt,
  fillCost,
  fineFor,
  fuelAt,
  FUELS,
  MARGIN,
  overLimit,
  type Pace,
  PICK_MS,
  resale,
  RUN_OVER,
  STOLEN_MS,
  THEFT_PAUSE_MS,
  topAt,
  towPrice,
  tradeIn,
  TRIAL_MS
} from '../../shared/jazda.ts'
import {HASLO, KOD_CYFR} from '../../shared/konto.ts'
import {czasDo, ladowarka, trwa} from '../../shared/ladowanie.ts'
import {naLiczniku} from '../../shared/licznik.ts'
import {NA_POLE, RZEKA_MAX, rzekaDla} from '../../shared/glebokosc.ts'
import {BAR, ESKORTA} from '../../shared/zajecia.ts'
import {grantFor, MAYOR_FEE, mergeCost, MIN_TRIP, minTrip, OFFER_MS} from '../../shared/miasta.ts'
import {MAX_STOPS, MIN_STOPS} from '../../shared/kursy.ts'
import {BEARDS, BODY_FREE_LEVEL, bodyPrice, FACES, HAIR_COLORS, HAIRS, SKINS} from '../../shared/ludzie.ts'
import {friendLimit, garageLimit, stopLimit, taskLimit, vehicleLimit} from '../../shared/limity.ts'
import {MAX_WPADEK, RODZINA_IDS} from '../../shared/misje.ts'
import {brakingDistance} from '../../shared/motion.ts'
import {NAME_FREE_MS, NAME_LIMIT, nameCost} from '../../shared/nazwy.ts'
import {PLOT_TRINKETS, SCENE_REACH, trinketLimit} from '../../shared/ozdoby.ts'
import {BIERZE, cenaPaliwa, DLA_GRACZY, klientow, NA_START, sztukZa, WSPOLNY_ZBIORNIK, Z_GMINY} from '../../shared/paliwo.ts'
import {SWIATLA_OD} from '../../shared/pasy.ts'
import {TEMPO, TEMPO_LUKU} from '../../shared/pierwszenstwo.ts'
import type {Crime, CrossingCategory} from '../../shared/protocol.ts'
import {type Layer, RAIL_COST, ROAD_TUNNEL, tileCost, TRAM_COST, WIRE_COST} from '../../shared/rail.ts'
import {railState, type RailTrouble, RESORT_PULL, WANDERLUST} from '../../shared/seasons.ts'
import {
  LOOP_MIN,
  LOOP_SIZE,
  REPAIR_LEAST,
  REPAIR_MOST,
  repairCost,
  AUTO_ZA,
  RIDE_FEE,
  SIGNAL_COST,
  TOURIST_FARE,
  wreckMs
} from '../../shared/semafory.ts'
import {PUNKTY_ZA_SEKRET, SEKRET_IDS} from '../../shared/sekrety/index.ts'
import {HART, KULIG_LUDZI, KULIG_MS, KULIG_ZA_POLE, ODSNIEZONE_MS, ZA_POLE} from '../../shared/skutki.ts'
import {SIEC_COST} from '../../shared/siec.ts'
import {CZEKA_NA_PELNY_MS, kosztDostawy, PLAC, PODRECZNY} from '../../shared/surowce.ts'
import {SZYBCIEJ} from '../../shared/wagony.ts'
import {EFEKTY, SCENY} from '../../shared/swiatlo.ts'
import {metry, nagrodaZaSzczyt, viewFrom} from '../../shared/szczyty.ts'
import {CENA_BRAMKI, CENA_PRZEPUSTU, CENA_TASMY, MAX_BRAMEK, MAX_PRZEPUST} from '../../shared/tasmy.ts'
import {type TitleId, TITLES} from '../../shared/titles.ts'
import {cenaNoszenia, MAX_TASMY, MAX_TRAGARZY, naMinute, PROMIEN_TRAGARZA, UDZWIG} from '../../shared/transport.ts'
import {ESTAKADA} from '../../shared/wezly.ts'
import {hospitalBill, SAFE_MS, SCENE_MS} from '../../shared/wypadek.ts'
import {
  FERRY,
  guestRoom,
  haulMs,
  haulPrice,
  PORT_CUT,
  RAIL_PRICE,
  RAIL_REACH,
  RAIL_TIME,
  repairOf,
  RHYTHM,
  SHORT_TRIP,
  tripFare
} from '../../shared/zegluga.ts'
import {cenaPojazdu, dowoz} from '../../shared/zajezdnie.ts'
import {DEED_MS, MAX_ASK, plotLimit, RENEW_MS} from '../../shared/ziemia.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {
  NAJWYZEJ_CZESC,
  NAJWYZEJ_RZECZY,
  najwyzejZl,
  ochronaOd,
  OD_POZIOMU,
  OSTRZEZENIE_METEO_MS,
  OSTRZEZENIE_MS,
  PRZERWA_H,
  type RodzajSzkody,
  SAMO_MS,
  STACJA_METEO,
  TESLUNIA_MS,
  type ZywiolId,
  zywiolOf
} from '../../shared/zywioly.ts'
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
/** „10, 50, 100” */
const list =
  (numbers: readonly number[]): Value =>
  say =>
    numbers.map(n => say.number(n)).join(', ')
/** `zl` zaokrągla do złotówki, a niektóre stawki to grosze */
const grosze =
  (n: number): Value =>
  say =>
    `${n.toLocaleString(language(say.lang).locale, {maximumFractionDigits: 2})} zł`
/** Część jako procent: 0.175 to 17,5 */
/** Prawdziwe pieniądze, w każdej walucie, w której da się zapłacić */
const pieniadze =
  (kwoty: Readonly<Record<Waluta, number>>): Value =>
  say => {
    const all = WALUTY.map(w => kwotaTekstem(kwoty[w], w, language(say.lang).locale))
    return `${all.slice(0, -1).join(', ')} ${say({en: 'or', pl: 'albo'})} ${all.at(-1)}`
  }
const percent = (part: number): Value => count(Math.round(part * 1000) / 10)
const minutes = (ms: number): Value => count(ms / 60_000)
/** „56 s” albo „3 min 20 s”, jednakowo w obu językach */
const time =
  (ms: number): Value =>
  () => {
    const [h, min, s] = [Math.floor(ms / 3_600_000), Math.floor(ms / 60_000) % 60, Math.round((ms % 60_000) / 1000)]
    return [h && `${h} h`, min && `${min} min`, s && `${s} s`].filter(Boolean).join(' ')
  }

/** Długi czas bez sekund, tak jak pokazuje go gra */
const trwanie =
  (ms: number): Value =>
  say =>
    say.game(trwa(ms))

const DAY = 24 * 60 * 60_000

const kayak = statekType('kajak')
/** Wysokość skały w polach z metrów na tabliczce */
const wysokosc = (m: number): number => m / metry(1)
const waterTram = statekType('tramwaj-wodny')

/** Zegar gry w nocy pędzi, więc jej długość liczy się po minucie prawdziwego czasu */
const NIGHT = Array.from({length: DAY_MS / 1000}, (_, s) => hourAt(s * 1000)).filter(h => h >= 21 || h < 5).length * 1000
const LITTLE = autoType('maluch')
/** Auta na sprzedaż, od najtańszego */
const CARS = AUTO_LIST.filter(a => a.price !== null).toSorted((a, b) => a.price! - b.price!)
const paceOf = (road: string): Pace => (road === 'pole' ? {road: false, ...OFF_ROAD} : {road: true, ...ROADS.find(r => r.key === road)!})

const QUIET = {mood: 0, park: false, sklep: false, stacja: false, cud: false}
const rewards = (goals: readonly {reward: number}[]): number => goals.reduce((sum, goal) => sum + goal.reward, 0)
const passengers = GOALS.findIndex(goal => goal.id === 'pasazerowie')

/** Bilet za jedno pole, gdy trasa jest już dość długa na pełną stawkę */
const PER_TILE = (fare(1000 + NEXT_VILLAGE, 100) - fare(NEXT_VILLAGE, 100)) / 100_000

/** Taśma na trawie razem z bramkami na obu końcach */
const cenaTasmy = (pol: number): number => pol * CENA_TASMY + 2 * CENA_BRAMKI

/** Ile czego wolno mieć naraz na danym poziomie */
const LIMITY: Readonly<Record<string, (level: number) => number>> = {
  pojazdy: vehicleLimit,
  przystanki: stopLimit,
  auta: garageLimit,
  statki: garageLimit,
  zlecenia: taskLimit,
  znajomi: friendLimit
}

/** Liczby, które mają tylko nazwę: {kod-cyfr} */
export const NUMBERS: Readonly<Record<string, Value>> = {
  // Cele i pierwsze pieniądze
  'cele-ile': count(GOALS.length),
  'cel-punktow': count(GOAL_XP),
  'sekret-punktow': count(PUNKTY_ZA_SEKRET),
  'cele-dalej': count(CELE.length),
  'cele-naraz': count(NARAZ),
  'cele-wymiana': minutes(WYMIANA_MS),
  'cele-rozdzial': count(W_ROZDZIALE),
  'cele-pomniki': count(ROZDZIALY.length),
  'cele-ukryte': count(UKRYTE_IDS.length),
  'cele-gmina': minutes(ZAMOWIENIE_MS),
  'cel-zwykly': percent(czescAwansu('zwykly')),
  'cel-duzy': percent(czescAwansu('duzy')),
  'cel-rozdzial': percent(czescAwansu('rozdzial')),
  'cel-tydzien': percent(czescAwansu('tydzien')),
  'cel-gmina': percent(czescAwansu('gmina')),
  'cel-wyzwanie': percent(czescAwansu('wyzwanie')),
  'cel-pora': percent(czescAwansu('pora')),
  'cel-kamien': percent(czescAwansu('kamien')),
  'cel-ukryty': percent(czescAwansu('ukryty')),
  'gwiazdka-tlok': percent(GWIAZDKA_TLOK),
  'gwiazdka-kasa': zl(GWIAZDKA_KASA),
  'gwiazdka-czas': percent(GWIAZDKA_PUNKTUALNOSC),
  'cele-razem': zl(rewards(GOALS)),
  'cele-kwadrans': zl(rewards(GOALS.slice(0, passengers + 1))),
  'pierwsi-pasazerowie': count(GOALS[passengers]!.count),
  gacie: zl(Math.min(...GARMENT_LIST.filter(g => g.slot === 'nogi' && g.price > 0).map(g => g.price))),
  zwiedzanie: zl(EXPLORE_REWARD),
  plywanie: count(SWIM_SPEED),
  'szpital-procent': percent(hospitalBill(10_000) / 10_000),
  'szpital-najmniej': zl(hospitalBill(100)),
  'szpital-najwiecej': zl(hospitalBill(1e9)),
  'bez-ciebie': percent(OFFLINE_SHARE),
  'bez-ciebie-godzin': count(OFFLINE_MS / 3_600_000),
  'bez-ciebie-minut': count(OFFLINE_MINUTES),

  // Handel, telefon i kurier
  plecak: count(BAG),
  'bagaznik-pol': count(TRUNK_REACH),
  'cena-do-pol': count(FAR_AWAY),
  apetyt: count(appetite(0)),
  'apetyt-osoba': count((appetite(1000) - appetite(0)) / 1000),
  'apetyt-minut': minutes(HUNGER_MS),
  'apetyt-dno': percent(POOR),
  'paczka-godzin': count(PARCEL_MS / 3_600_000),
  'dostawa-najwiecej': zl(deliveryFee(1e6)),
  'dostawa-start': zl(deliveryFee(0)),
  'sms-znakow': count(SMS_LENGTH),
  'sms-minuta': count(SMS_A_MINUTE),
  'sms-zostaje': count(SMS_KEPT),
  'spotkanie-pol': count(MEET_REACH),

  // Postać i zabawy
  karnacji: count(SKINS.length),
  twarzy: count(FACES.length),
  fryzur: count(Object.keys(HAIRS).length),
  zarostow: count(Object.keys(BEARDS).length),
  'kolory-wlosow': count(HAIR_COLORS.length),
  operacja: zl(bodyPrice(99)),
  'operacja-gratis': count(BODY_FREE_LEVEL),
  'imie-znakow': count(NAME_LENGTH),
  marek: count(BRAND_LIST.length),
  'marek-kraje': count(new Set(BRAND_LIST.map(b => b.country)).size),
  'ubran-setek': count(Math.floor(GARMENT_LIST.length / 100)),
  'osobiste-ile': count(Object.keys(GEARS).length),
  tytulow: count(Object.keys(TITLES).length),
  gestow: count(Object.keys(GESTURES).length),
  'czat-znakow': count(CHAT_LENGTH),
  prezenty: list(GIFTS),
  'prezenty-doba': zl(GIFTS_A_DAY),
  'prezenty-pol': count(GIFT_REACH),
  'paczek-doba': count(RZECZY_NA_DZIEN),
  'paczka-sztuk': count(SZTUK),
  'doba-minut': minutes(DAY_MS),
  'rzut-pol': count(THROW_RANGE),
  'rzut-co': count(THROW_MS / 1000),
  'rzut-wolno': count(SLOW_MS / 1000),
  'rzut-spokoj': count(IMMUNE_MS / 1000),

  // Świat, ryby i album
  rok: time(YEAR_MS),
  'pora-dob': count(SEASON_MS / DAY_MS),
  'noc-minut': minutes(NIGHT),
  'kurorty-lato': count(RESORT_PULL.lato),
  'zapowiedz-sekund': count(NOTICE_MS / 1000),
  golebi: count(PIGEONS),
  'nowe-znaleziska': minutes(FIND_MS),
  'cuda-natury': count(SIGHT_KINDS.length),
  stempli: count(STAMP_IDS.length),
  stempel: zl(PHOTO_REWARD),
  sekretow: count(SEKRET_IDS.length),
  'punkty-za-sekret': count(PUNKTY_ZA_SEKRET),
  obiektyw: count(PHOTO_RANGE),
  ryb: count(FISH_IDS.filter(id => !fishOf(id).junk).length),
  smieci: count(FISH_IDS.filter(id => fishOf(id).junk).length),
  'zylka-od': percent(CALM[0]),
  'zylka-do': percent(CALM[1]),
  'hol-sekund': count(PULL_LIMIT / 1000),
  'branie-sekund': count(Math.round((BITE_MS + BITE_GRACE) / 100) / 10),

  // Auta
  'aut-ile': count(CARS.length),
  'prowizja-zwykla': percent(MARGIN),
  'prowizja-najwiecej': percent(MAX_MARGIN),
  'auto-rozliczenie': percent(tradeIn(LITTLE) / LITTLE.price!),
  'auto-sprzedaz': percent(resale(LITTLE) / LITTLE.price!),
  'proba-sekund': count(TRIAL_MS / 1000),
  'gielda-aut': count(carsAt('gielda', 1).length),
  'kanister-daje': percent(CAN_FILLS),
  'pole-pali': percent(burn(LITTLE, 1, 0, paceOf('pole')) / burn(LITTLE, 1, 0, paceOf('polna')) - 1),
  'noga-pali': count(Math.round((burn(LITTLE, 1, LITTLE.speed, paceOf('asfalt')) / burn(LITTLE, 1, 0, paceOf('asfalt'))) * 10) / 10),
  'laweta-najwiecej': zl(towPrice(CARS.at(-1)!)),
  'wytrych-sekund': count(PICK_MS / 1000),
  'kradziez-minut': minutes(STOLEN_MS),
  'kradziez-spokoj': minutes(THEFT_PAUSE_MS),
  'wypadek-sekund': count(Math.round(SCENE_MS / 1000)),
  'wypadek-spokoj': count(SAFE_MS / 1000),

  // Ziemia i miejscowości
  'budowa-pol': count(BUILD_RANGE),
  'akt-dni': count(DEED_MS / DAY),
  'przedluzenie-dni': count(RENEW_MS / DAY),
  'dzialka-najdrozej': zl(MAX_ASK),
  'osada-dzialek': count(TOWN_REACH),
  'burmistrz-majatek': zl(MAYOR_VALUE),
  'burmistrz-bilet': percent(MAYOR_FEE),
  'propozycja-dni': count(OFFER_MS / DAY),
  'nazwa-znakow': count(NAME_LIMIT.miasto),
  'nazwa-gratis': minutes(NAME_FREE_MS),
  piechota: count(WALK_IN),
  'piechota-do': count(WALK_TOWN),
  zostaje: percent(SETTLE_SHARE),

  // Czynsz
  'czynsz-co': count(RENT_SECONDS),
  sklad: count(PODRECZNY),
  'okolica-pol': count(APPEAL_REACH),

  // Surowce
  plac: count(PLAC),
  'pelny-sklad': minutes(CZEKA_NA_PELNY_MS),
  'tragarz-pol': count(PROMIEN_TRAGARZA),
  /** Tyle razy szybciej niż mieszany ładuje się wagon na jeden towar */
  szybciej: count(SZYBCIEJ),
  'tragarzy-najwiecej': count(MAX_TRAGARZY),
  wozek: count(UDZWIG),
  'tasma-pol': count(MAX_TASMY),
  'tasma-cena': zl(CENA_TASMY),
  'przepust-cena': zl(CENA_PRZEPUSTU),
  'przepust-pol': count(MAX_PRZEPUST),
  'bramek-na-tasmie': count(MAX_BRAMEK),
  'bramka-cena': zl(CENA_BRAMKI),

  // Paliwo i morze
  'paliwo-sztuka': zl(cenaPaliwa(1)),
  'zbiornik-razem': count(WSPOLNY_ZBIORNIK),
  'zbiornik-start': count(NA_START),
  'zbiornik-rezerwa': count(DLA_GRACZY),
  'klient-od': count(BIERZE[0]),
  'klient-do': count(BIERZE[1]),
  'gmina-doleje': percent(Z_GMINY),
  'od-brzegu': count(OD_BRZEGU),

  // Okolica domu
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
  'tunel-droga': zl(ROAD_TUNNEL),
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
  'kurs-od': count(MIN_STOPS),
  'kurs-do': count(MAX_STOPS),
  porzucony: count(PORZUCONY_MS / 60_000),
  'maszynista-cena': zl(HIRE_COST),
  'maszynista-bierze': percent(DRIVER_SHARE),
  'maszynista-zostawia': zl(100 * (1 - DRIVER_SHARE)),
  'cudzy-pociag': percent(STATION_SHARE),
  'tramwaj-od': count(minTrip('tram')),
  'autobus-od': count(minTrip('bus')),
  'autobusow-ile': count(VEHICLE_LIST.filter(v => v.class === 'autobus').length),
  'trolejbusow-ile': count(VEHICLE_LIST.filter(v => v.class === 'trolejbus').length),
  'siec-pole': zl(SIEC_COST),
  'tramwaj-ulica': count(TEMPO.jezdnia * 10),
  'tramwaj-luk': count(TEMPO_LUKU * 10),
  'tramwaj-przejazd': count(TEMPO.przejazd * 10),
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

  // Góry
  'szczyt-1200': zl(nagrodaZaSzczyt({high: wysokosc(1200)})),
  'szczyt-2000': zl(nagrodaZaSzczyt({high: wysokosc(2000)})),
  'szczyt-widok': count(Math.round(viewFrom({high: wysokosc(2000)}) / 10) * 10),
  'pod-gore': percent(POD_GORE),

  // Handel
  krainy: count(BIOME_IDS.length),
  'daleko-pol': count(FAR_AWAY),

  // Statki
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
  'prom-od': count(minTrip('woda')),
  'rzeka-pole': count(NA_POLE),
  'rzeka-najglebsza': count(RZEKA_MAX),
  'herbata-cena': zl(BAR.herbata.price),
  'gofr-cena': zl(BAR.gofr.price),
  'mew-eskorta': count(ESKORTA),
  'promow-ile': count(NA_PRZYSTANI.length),
  'prom-auto': zl(cenaWozu(100)),
  'prom-moje-auto': zl(100 * RIDE_FEE * AUTO_ZA),
  'port-bierze': percent(1 - PORT_CUT),

  // Misje
  'rodziny-misji': count(RODZINA_IDS.length),
  'max-wpadek': count(MAX_WPADEK),

  // Pogoda
  'plug-pole': zl(ZA_POLE),
  'plug-trzyma': minutes(ODSNIEZONE_MS),
  'kulig-ludzi': count(KULIG_LUDZI),
  'kulig-pole': count(KULIG_ZA_POLE),
  'kulig-przerwa': minutes(KULIG_MS),
  hart: count(HART),

  // Groźna pogoda
  'zywiol-co-od': count(PRZERWA_H[0]),
  'zywiol-co-do': count(PRZERWA_H[1]),
  'zywiol-ostrzega': minutes(OSTRZEZENIE_MS),
  'zywiol-ostrzega-meteo': minutes(OSTRZEZENIE_METEO_MS),
  'meteo-pola': count(STACJA_METEO.r),
  'zywiol-od-poziomu': count(OD_POZIOMU),
  'zywiol-rzeczy': count(NAJWYZEJ_RZECZY),
  'naprawa-najwyzej': percent(NAJWYZEJ_CZESC),
  'teslunia-pali': minutes(TESLUNIA_MS),

  // Światła, tabliczki i banery
  'awans-drozej': count(xpForLevel(3) - 2 * xpForLevel(2)),
  'drobiazgi-na-dzialce': count(PLOT_TRINKETS),
  'drobiazgi-na-start': count(trinketLimit(1)),
  'drobiazgi-co-poziom': count(trinketLimit(2) - trinketLimit(1)),
  odkup: percent(REFUND),
  'efekty-swiatla': count(Object.keys(EFEKTY).length),
  'sceny-swiatla': count(Object.keys(SCENY).length),
  'scena-zasieg': count(SCENE_REACH),
  'baner-cena': pieniadze(CENY.baner),
  'na-bilet-ile': count(ILE_NA_BILET),
  'na-bilet-cena': pieniadze(CENA_BILETU),
  'na-bilet-od': count(BILET_OD),
  'na-bilet-przed': count(BILET_OD - 1),
  'baner-nosniki': count(TABLICE.length),
  'baner-miesiecy': count(MIESIECY_MAX),
  'baner-czeka': count(GRAFIKA_CZEKA_DNI),

  // Mapa i konto
  'swiat-szerokosc': count(2 * LIMIT),
  'kod-cyfr': count(KOD_CYFR),
  'haslo-min': count(HASLO.min),

  // Drogi
  'potracenie-od': count(naLiczniku(RUN_OVER)),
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

const stop = (id: string): StopType => {
  const found = STOPS.get(id)
  if (!found) throw new Error(`nie ma przystanku ${id}`)
  return found
}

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
  /** Ile punktów dzieli ten poziom od następnego */
  awans: level => count(xpForLevel(Number(level) + 1) - xpForLevel(Number(level))),
  /** Ile godzin gry zajmie awans z tego poziomu przy takim tempie na godzinę: {awans-trwa:30/80000} */
  'awans-trwa'(of) {
    const [level, tempo] = of.split('/').map(Number) as [number, number]
    return time(Math.round(((xpForLevel(level + 1) - xpForLevel(level)) * 60) / tempo) * 60_000)
  },
  'rzecz-od': id => count(ITEMS.get(id)?.level ?? 1),
  'budynek-od': id => count(buildingType(id).level),
  /** Najmniejsza i największa sztuka tej ryby */
  'ryba-od': id => zl(fishPrice(id as FishId, fishOf(id as FishId).size[0])),
  'ryba-do': id => zl(fishPrice(id as FishId, fishOf(id as FishId).size[1])),
  stemple: page => count(pageStamps(page as PageId).length || Number.NaN),
  strona: page => zl(PAGES[page as PageId].reward),
  /** Ile trzeba zrobić, żeby dostać tytuł */
  tytul: id => count(TITLES[id as TitleId]?.count ?? Number.NaN),
  /** Pojazd osobisty: cena i o ile procent szybciej niesie po drodze */
  osobisty: id => zl(GEAR_PRICE[id as GearId]),
  'osobisty-szybciej': id => percent(GEARS[id as GearId].speed - 1),
  /** Ile razy drożej niż w domu płacą tak daleko od krainy towaru */
  drozej: far => count(tradePrice('miod', Number(far)) / tradePrice('miod', 110)),
  dostawa: far => zl(deliveryFee(Number(far))),
  'dostawa-czas': far => time(deliveryMs(Number(far))),
  'lada-miesci': shop => count(TRADERS[shop]?.shelf ?? Number.NaN),
  'lada-dowoz': shop => count(TRADERS[shop]?.rate ?? Number.NaN),
  /** Średnia część ceny za tyle sztuk sprzedanych naraz w miejscowości z tylu mieszkańcami: {srednio:30/100} */
  srednio(of) {
    const [n, people] = of.split('/').map(Number) as [number, number]
    let sum = 0
    for (let i = 0; i < n; i++) sum += demand(i, appetite(people))
    return count(Math.round((sum / n) * 100))
  },
  /** Co daje rzecz noszona przy sobie: miejsce w plecaku w sztukach, a reszta w procentach */
  daje(id) {
    const {perk, buff} = ITEMS.get(id)!
    const {trait, k} = (perk ?? buff)!
    return trait === 'worek' ? count(k) : percent(k - 1)
  },
  'dziala-sekund': id => count(ITEMS.get(id)?.buff?.s ?? Number.NaN),
  'dziala-minut': id => count((ITEMS.get(id)?.buff?.s ?? Number.NaN) / 60),
  rachunek: money => zl(hospitalBill(Number(money))),
  /** Ile km/h naprawdę wyciągnie auto na tej nawierzchni: {jedzie:maluch/asfalt}, a poza drogą {jedzie:maluch/pole} */
  jedzie(of) {
    const [car, road] = of.split('/') as [string, string]
    return count(naLiczniku(topAt(autoType(car), paceOf(road))))
  },
  'pelny-bak': car => zl(fillCost(autoType(car), 1)),
  'w-baku': dealer => percent(fuelAt(dealer)),
  laweta: car => zl(towPrice(autoType(car))),
  'sto-pol': fuel => zl(FUELS[fuel as Fuel].per * 100),
  'do-pelna': fuel => count(FUELS[fuel as Fuel].seconds ?? Number.NaN),
  /** Ładowarki: od zera do pełna, od 10 do 80%, darmowy postój po naładowaniu, potem stawka za minutę i limit */
  laduje: id => trwanie(czasDo(ladowarka(id), 0)),
  'laduje-do-80': id => trwanie(ladowarka(id).do80 * 60_000),
  'postoj-gratis': id => trwanie(ladowarka(id).zapas * 60_000),
  'postoj-stawka': id => zl(ladowarka(id).stawka),
  'postoj-limit': id => zl(ladowarka(id).limit),
  /** Ile razy szybciej leje to stanowisko */
  'leje-szybciej': id => count(buildingType(id).fast ?? Number.NaN),
  /** Ile sztuk paliwa mieści zbiornik stanowiska, a ile bierze puste auto */
  zbiornik: id => count(buildingType(id).zbiornik ?? Number.NaN),
  'sztuk-w-baku': car => count(Math.round(sztukZa(fillCost(autoType(car), 1)))),
  /** Tylu mieszkańców takiej miejscowości przyjeżdża zatankować w dziesięć minut, na wszystkie stacje razem */
  tankujacych: people => count(Math.round(klientow(Number(people)) * 10)),
  /** Ile sztuk na minutę daje zakład z pełną obsadą */
  robi: id => count(buildingType(id).rate ?? Number.NaN),
  /** O ile więcej zarabia lokal, do którego ktoś dowozi ryby */
  premia: id => percent(buildingType(id).premia ?? Number.NaN),
  /** Na tyle pól od latarni pogoda nie spowalnia statków */
  swiatlo: id => count(buildingType(id).swiatlo ?? Number.NaN),
  /** Ile jest w katalogu budynków z tej grupy */
  budynkow: group => count([...BUILDINGS.values()].filter(b => b.group === group).length || Number.NaN),
  /** Ile towaru pójdzie na budynek: {potrzeba:torii/bambus} */
  potrzeba(of) {
    const [id, goods] = of.split('/') as [string, Goods]
    return count(buildingType(id).materials?.[goods] ?? Number.NaN)
  },
  /** Ile trwa sama robota, gdy materiały są pod ręką: {buduje:blok} */
  buduje: id => time(czasBudowy(buildingType(id).price ?? Number.NaN, [])),
  /** Dostawa z własnego magazynu: tyle sztuk na tyle pól, {dowoz-towaru:40/100} */
  'dowoz-towaru'(of) {
    const [n, far] = of.split('/').map(Number) as [number, number]
    return zl(kosztDostawy(far, n))
  },
  /** Ile tragarze biorą na tylu polach za tyle sztuk: {noszenie:8/100}, a ile sztuk przeniesie ich tylu w minutę: {na-minute:8/1} */
  noszenie(of) {
    const [far, n] = of.split('/').map(Number) as [number, number]
    return zl(cenaNoszenia(far, n))
  },
  'na-minute'(of) {
    const [far, ile] = of.split('/').map(Number) as [number, number]
    return count(naMinute(far, ile))
  },
  /** Taśma długa na tyle pól i to, po ilu sztukach wychodzi taniej niż tragarze: {tasma:10} */
  tasma: pol => zl(cenaTasmy(Number(pol))),
  'tasma-zwrot': pol => count(Math.round(cenaTasmy(Number(pol)) / cenaNoszenia(Number(pol), 1))),
  /** Ile sztuk jednego towaru mieści magazyn i ile wozi jeden wagon albo ciężarówka */
  'magazyn-miesci': id => count(buildingType(id).magazyn?.miejsce ?? Number.NaN),
  'wozi-towaru': id => count(vehicle(id).cargo ?? Number.NaN),
  /** Ile przegród ma wagon mieszany */
  przegrody: id => count(vehicle(id).przegrody ?? Number.NaN),
  /** Co usługa robi dla okolicy: jak mocno i na ile pól od ściany */
  moc: id => percent(buildingType(id).effect?.power ?? Number.NaN),
  siega: id => count(buildingType(id).effect?.reach ?? Number.NaN),
  /** Tylu mieszkańców potrzebuje usługa, żeby mieć komplet klientów */
  klientow: id => count(Math.round(customersOf(buildingType(id)))),
  /** Od tylu mieszkańców jest kolejna ranga: 1 to wieś, 5 metropolia */
  ranga: n => count(TOWN_RANKS[Number(n)]![0]),
  laczenie: people => zl(mergeCost(Number(people))),
  'nazwa-miasta': people => zl(nameCost({co: 'miasto', population: Number(people)})),
  dzialek: level => count(plotLimit(Number(level))),
  /** Ile czego wolno mieć na danym poziomie: {ile-wolno:pojazdy/30} */
  'ile-wolno'(of) {
    const [co, level] = of.split('/')
    return count(LIMITY[co!]?.(Number(level)) ?? Number.NaN)
  },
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
  /** Groźna pogoda: ile trwa, na ile pól chroni ta rzecz, po jakim czasie coś naprawi się samo i ile najwięcej zapłaci ten poziom */
  'zywiol-trwa': co => time(zywiolOf(co as ZywiolId).ms),
  chroni: id => count(ochronaOd(id)?.r ?? Number.NaN),
  samo: co => trwanie(SAMO_MS[co as RodzajSzkody]),
  'szkody-najwiecej': level => zl(najwyzejZl(Number(level))),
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
  /** Dopłata za przywiezienie pojazdu na zwykły przystanek */
  dowoz: id => zl(dowoz(vehicle(id))),
  /** Pasażerowie i auta na pokładzie statku z kapitanem */
  'rzeka-od': id => count(rzekaDla(statekType(id)) ?? Number.NaN),
  'prom-ludzi': id => count(ludziNa(statekType(id))),
  'prom-aut': id => count(statekType(id).auta ?? Number.NaN),
  'prom-dowoz': id => zl(cenaPojazdu({class: 'statek', price: statekType(id).price}, false) - statekType(id).price),
  /** Tyle pól trolejbus przejedzie bez drutów */
  bateria: id => count(vehicle(id).bateria ?? Number.NaN),
  /** Rodzaj z katalogu: {przystanek-cena:rail-wiata} */
  'przystanek-cena': id => zl(stop(id).price),
  'przystanek-okolica': id => count(stop(id).reach),
  /** Ile rodzajów da się postawić przy tej drodze */
  'przystanek-rodzajow': layer => count(stopsFor(layer as Layer).length),
  'nazwa-przystanku': level => zl(nameCost({co: 'stacja', level: Number(level), served: 0})),
  /** Cena mostu nad tyloma polami wody: {most:kozlowy/4} */
  most(of) {
    const [id, tiles] = of.split('/') as [string, string]
    const {base, cost} = bridgeType(id)
    return zl(base + cost * Number(tiles))
  },
  /** Jaką część prędkości zachowuje na nim pociąg */
  'most-tempo': id => percent(bridgeType(id).speed),
  /** Cena wiaduktu, który przeskakuje tyle pól: {wiadukt:krata/3} */
  wiadukt(of) {
    const [id, tiles] = of.split('/') as [string, string]
    const type = wiaduktType(id)
    return zl(cenaWiaduktu(type, type.rampa * 2 + Number(tiles)))
  },
  'wiadukt-rampa': id => count(wiaduktType(id).rampa),
  /** Od najkrótszego do najdłuższego, razem z rampami: {wiadukt-dlugosc:krata} */
  'wiadukt-dlugosc': id => () => `${2 * wiaduktType(id).rampa + 1}–${2 * wiaduktType(id).rampa + wiaduktType(id).max}`,
  'wiadukt-tempo': id => percent(wiaduktType(id).speed),
  przejazd: category => zl(CROSSING_COST[category as CrossingCategory]),
  'mandat-staly': crime => zl(fineFor([crime as Crime], 10_000) - 10_000 * shareOf(crime as Crime)),
  'mandat-czesc': crime => percent(shareOf(crime as Crime)),
  'mandat-najwiecej': crime => zl(fineFor([crime as Crime], 1e9)),
  /** Od ilu km/h radar zaczyna się interesować na tej drodze */
  radar(key) {
    const {limit} = ROADS.find(r => r.key === key)!
    return count(naLiczniku(100 - overLimit(100, limit)))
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
