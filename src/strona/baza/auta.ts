import {AUTO_LIST, type AutoBody, type AutoType, type Fuel} from '../../shared/catalog/auta.ts'
import {BUILDING_LIST} from '../../shared/catalog/buildings.ts'
import type {Said} from '../../shared/i18n/tlumacz.ts'
import {carsAt, fillCost, FUELS, resale, towPrice} from '../../shared/jazda.ts'
import {czasDo, LADOWARKI, trwa} from '../../shared/ladowanie.ts'
import {doPelnej, doSetki, naLiczniku} from '../../shared/licznik.ts'
import type {Texts} from '../typy.ts'
import type {Item, Ref, Section} from './typy.ts'

const BODIES: Record<AutoBody, Texts> = {
  maluch: {en: 'tiny car', pl: 'małe auto'},
  kompakt: {en: 'compact car', pl: 'kompakt'},
  sedan: {en: 'saloon', pl: 'sedan'},
  kombi: {en: 'estate car', pl: 'kombi'},
  suv: {en: 'SUV', pl: 'SUV'},
  pickup: {en: 'pickup', pl: 'pickup'},
  van: {en: 'van', pl: 'van'},
  sportowe: {en: 'sports car', pl: 'auto sportowe'},
  hiper: {en: 'hypercar', pl: 'hiperauto'},
  kabriolet: {en: 'convertible', pl: 'kabriolet'},
  klasyk: {en: 'classic car', pl: 'klasyk'},
  ciezarowka: {en: 'lorry', pl: 'ciężarówka'},
  kanciak: {en: 'boxy car', pl: 'kanciasta terenówka'},
  maszyna: {en: 'heavy machine', pl: 'maszyna robocza'},
  limuzyna: {en: 'limousine', pl: 'limuzyna'}
}
const NOZZLE: Record<Fuel, Texts> = {
  benzyna: {en: 'Petrol', pl: 'Benzyna'},
  prad: {en: 'Electricity', pl: 'Prąd'},
  wodor: {en: 'Hydrogen', pl: 'Wodór'}
}

const [NAJSZYBCIEJ, NAJWOLNIEJ] = [LADOWARKI.megapasek, LADOWARKI.gniazdko].map(l => trwa(czasDo(l, 0))) as [Said, Said]

/** Kto sprzedaje które auto. Placów jest kilka, a aut kilkadziesiąt, więc szukamy od strony placu. */
export const dealers = (): Map<string, Ref[]> => {
  const out = new Map<string, Ref[]>()
  for (const b of BUILDING_LIST) for (const a of carsAt(b.id)) out.set(a.id, [...(out.get(a.id) ?? []), `sklepy/${b.id}`])
  return out
}

function car(a: AutoType, sellers: readonly Ref[]): Item {
  const sold = a.price !== null
  const setka = doSetki(a.speed, a.acc)
  return {
    id: a.id,
    name: a.name,
    group: a.fuel,
    joke: a.joke,
    measures: {
      ...(a.price !== null && {cena: a.price, poziom: a.level}),
      predkosc: naLiczniku(a.speed),
      zryw: Math.round(a.acc * 10),
      ...(sold && {zasieg: Math.round(a.range / 10) / 10}),
      miejsca: a.seats,
      bagaznik: a.trunk
    },
    kind: say => say(BODIES[a.body]),
    facts: say => [
      {name: say({en: 'Fuel', pl: 'Paliwo'}), value: say(NOZZLE[a.fuel])},
      // Do setki liczy się tylko tym, które w ogóle ją osiągają, tak jak w salonie
      setka === null
        ? {
            name: say({en: 'Flat out after', pl: 'Do pełnej prędkości'}),
            value: `${say.number(Math.round(doPelnej(a.speed, a.acc) * 10) / 10)} s`
          }
        : {name: say({en: '0 to 100 km/h', pl: 'Do setki'}), value: `${say.number(Math.round(setka * 10) / 10)} s`},
      ...(sold
        ? [
            {name: say({en: 'Full tank', pl: 'Pełny bak'}), value: say.zl(fillCost(a, 1))},
            a.fuel === 'prad'
              ? {
                  name: say({en: 'Empty to full', pl: 'Ładowanie do pełna'}),
                  value: say({en: '{a} to {b}', pl: 'od {a} do {b}'}, {a: say.game(NAJSZYBCIEJ), b: say.game(NAJWOLNIEJ)})
                }
              : {
                  name: say({en: 'Time at the pump', pl: 'Postój przy dystrybutorze'}),
                  value: say({en: '{n} s', pl: '{n} s'}, {n: FUELS[a.fuel].seconds!})
                },
            {name: say({en: 'Tow truck', pl: 'Laweta'}), value: say.zl(towPrice(a))},
            {name: say({en: 'Second-hand', pl: 'Odsprzedaż'}), value: say.zl(resale(a))},
            {name: say({en: 'Colours', pl: 'Kolory'}), value: say.number(a.colors.length)}
          ]
        : [])
    ],
    marks: say => [
      {text: say({en: 'For sale', pl: 'Do kupienia'}), ok: sold},
      {text: say({en: 'Fits goods in the boot', pl: 'Zmieści towar'}), ok: a.trunk > 0},
      {text: say({en: 'Room for a passenger', pl: 'Miejsce dla pasażera'}), ok: a.seats > 1}
    ],
    how: say =>
      a.price === null
        ? [{name: say({en: 'Not for sale. It is somebody’s job.', pl: 'Nie jest na sprzedaż. Ktoś tym jeździ do pracy.'})}]
        : [
            ...(a.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: a.level})}] : []),
            {
              name: say(
                {en: 'Find a dealer and pay {n:zl}. It is parked right there:', pl: 'Znajdź sprzedawcę i zapłać {n:zl}. Stoi na placu:'},
                {n: a.price}
              ),
              refs: sellers
            }
          ],
    guides: ['auta', 'tankowanie', a.price === null ? 'policja' : 'kradzieze']
  }
}

export function cars(): Section {
  const sellers = dealers()
  return {
    id: 'auta',
    slug: {en: 'cars', pl: 'auta'},
    groups: (['benzyna', 'prad', 'wodor'] as const).map(id => ({id, name: NOZZLE[id]})),
    measures: ['cena', 'poziom', 'predkosc', 'zasieg', 'miejsca', 'bagaznik', 'zryw'],
    card: ['predkosc', 'zasieg'],
    pages: true,
    items: AUTO_LIST.map(a => car(a, sellers.get(a.id) ?? [])),
    guides: ['auta', 'tankowanie', 'policja', 'kradzieze']
  }
}
