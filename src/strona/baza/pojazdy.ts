import {TOOL_LEVEL} from '../../shared/balance.ts'
import type {Body, Traction, Vehicle} from '../../shared/catalog/types.ts'
import {GOODS, vehicleLength} from '../../shared/catalog/types.ts'
import {UPGRADES, upgradePrice} from '../../shared/catalog/upgrades.ts'
import {VEHICLE_LIST} from '../../shared/catalog/vehicles.ts'
import {CECHY} from '../../shared/cechy.ts'
import {SZYBCIEJ} from '../../shared/wagony.ts'
import {cenaPojazdu, zZajezdni} from '../../shared/zajezdnie.ts'
import type {Texts} from '../typy.ts'
import type {Say} from './slowa.ts'
import type {Fact, Item, Section} from './typy.ts'

/** Pociąg i statek: 14 pól na sekundę to 140 km/h. Auta i znaki przy drodze liczy `shared/licznik.ts`. */
export const kmh = (speed: number): number => Math.round((speed * 10) / 5) * 5

const POWER: Record<Traction, Texts> = {
  reczny: {en: 'Your own arms', pl: 'Mięśnie'},
  para: {en: 'Steam', pl: 'Para'},
  spalinowy: {en: 'Diesel', pl: 'Diesel'},
  elektryczny: {en: 'Overhead wire', pl: 'Prąd z drutu'},
  hybryda: {en: 'Wire and diesel', pl: 'Prąd i diesel'},
  wodor: {en: 'Hydrogen', pl: 'Wodór'}
}
const OPERATORS: Record<NonNullable<Vehicle['operator']>, Texts> = {
  polregio: {en: 'Polregio', pl: 'Polregio'},
  regionalne: {en: 'Regional railways', pl: 'Koleje regionalne'},
  intercity: {en: 'Long-distance', pl: 'Dalekobieżne'},
  muzeum: {en: 'Museum', pl: 'Muzeum'},
  towarowe: {en: 'Freight', pl: 'Towarowe'}
}

function kindOf(v: Vehicle): Texts {
  if (v.wozi) return {en: 'wagon for one kind of goods', pl: 'wagon na jeden towar'}
  if (v.class === 'towarowy') {
    switch (v.look.body) {
      case 'weglarka':
        return {en: 'open wagon', pl: 'wagon węglarka'}
      case 'cysterna':
        return {en: 'tank wagon', pl: 'wagon cysterna'}
      case 'kryty':
        return {en: 'covered wagon', pl: 'wagon kryty'}
      default:
        return {en: 'flat wagon', pl: 'wagon platforma'}
    }
  }
  if (v.class === 'wagon')
    return v.look.body === 'wagon-pietrowy' ? {en: 'double-deck carriage', pl: 'wagon piętrowy'} : {en: 'carriage', pl: 'wagon osobowy'}
  if (v.class === 'lokomotywa') {
    if (v.traction === 'para') return {en: 'steam locomotive', pl: 'parowóz'}
    if (v.traction === 'elektryczny') return {en: 'electric locomotive', pl: 'elektrowóz'}
    if (v.traction === 'hybryda') return {en: 'hybrid locomotive', pl: 'lokomotywa hybrydowa'}
    return v.traction === 'wodor'
      ? {en: 'hydrogen locomotive', pl: 'lokomotywa na wodór'}
      : {en: 'diesel locomotive', pl: 'lokomotywa spalinowa'}
  }
  switch (v.look.body) {
    case 'drezyna':
      return {en: 'handcar', pl: 'drezyna'}
    case 'szybki':
      return {en: 'express train', pl: 'pociąg ekspresowy'}
    case 'szynobus':
      return {en: 'railbus', pl: 'szynobus'}
    default:
      return v.traction === 'hybryda' ? {en: 'hybrid unit', pl: 'zespół hybrydowy'} : {en: 'electric unit', pl: 'zespół elektryczny'}
  }
}

const upgrades =
  (v: Vehicle) =>
  (say: Say): Fact[] =>
    UPGRADES.map(u => ({name: say.game(u.name), value: `${say.game(u.what)}, ${say.zl(upgradePrice(u, v.price))}`}))

/** Wagon mieszany ma przegrody, a wagon na jeden towar swój towar: po tym wybiera się jeden z nich */
const naTowar =
  ({wozi, przegrody}: Vehicle) =>
  (say: Say): Fact[] =>
    wozi
      ? [
          {name: say({en: 'Carries only', pl: 'Wozi tylko'}), value: say.game(GOODS[wozi].name)},
          {
            name: say({en: 'Loading', pl: 'Ładowanie'}),
            value: say({en: '{n} times faster than a mixed wagon', pl: '{n} razy szybsze niż w wagonie mieszanym'}, {n: SZYBCIEJ})
          }
        ]
      : przegrody
        ? [
            {
              name: say({en: 'Compartments', pl: 'Przegrody'}),
              value: say({en: '{n}, one kind of goods in each', pl: '{n}, w każdej jeden towar'}, {n: przegrody})
            }
          ]
        : []

function train(v: Vehicle): Item {
  const alone = v.traction !== undefined
  return {
    id: v.id,
    name: v.name,
    group: v.wozi ? 'na-towar' : v.class,
    joke: v.joke,
    ...(v.model && {real: v.model}),
    measures: {
      cena: v.price,
      poziom: v.level,
      ...(alone && {predkosc: kmh(v.speed)}),
      ...(v.seats && {miejsca: v.seats, bilet: v.comfort}),
      ...(v.pull && {uciag: v.pull}),
      ...(v.cargo && {ladunek: v.cargo}),
      dlugosc: Math.round(vehicleLength(v) * 10) / 10
    },
    kind: say => say(kindOf(v)),
    facts: say => [
      ...(v.traction ? [{name: say({en: 'Runs on', pl: 'Napęd'}), value: say(POWER[v.traction])}] : []),
      ...naTowar(v)(say),
      ...(v.operator ? [{name: say({en: 'Shelf in the shop', pl: 'Półka w sklepie'}), value: say(OPERATORS[v.operator])}] : []),
      ...(v.look.sections > 1 ? [{name: say({en: 'Sections', pl: 'Człony'}), value: say.number(v.look.sections)}] : []),
      ...(alone && v.price ? upgrades(v)(say) : [])
    ],
    marks: say => [
      ...(v.seats ? [{text: say({en: 'Carries passengers', pl: 'Wozi ludzi'}), ok: true}] : []),
      ...(v.cargo ? [{text: say({en: 'Carries goods', pl: 'Wozi towary'}), ok: true}] : []),
      ...(alone && v.traction !== 'reczny' && v.class === 'lokomotywa'
        ? [{text: say({en: 'Carries passengers', pl: 'Wozi ludzi'}), ok: false}]
        : []),
      ...(alone
        ? [{text: say({en: 'Runs without wires', pl: 'Jedzie bez drutu'}), ok: v.traction !== 'elektryczny'}]
        : [{text: say({en: 'Moves by itself', pl: 'Jedzie sam'}), ok: false}]),
      ...(alone ? [{text: say({en: 'Pulls carriages', pl: 'Ciągnie wagony'}), ok: v.pull > 0}] : [])
    ],
    how: say =>
      v.id === 'drezyna'
        ? [
            {name: say({en: 'Lay some track and put a station at each end.', pl: 'Połóż tor i postaw na nim dwie stacje.'})},
            {name: say({en: 'The handcar turns up by itself, free of charge.', pl: 'Drezyna przyjedzie sama i nic nie kosztuje.'})}
          ]
        : [
            ...(v.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: v.level})}] : []),
            ...(v.traction === 'elektryczny'
              ? [
                  {
                    name: say(
                      {
                        en: 'Hang overhead wire above the track. The tool unlocks at level {n}.',
                        pl: 'Powieś drut nad torem. Narzędzie masz od poziomu {n}.'
                      },
                      {n: TOOL_LEVEL.trakcja}
                    )
                  }
                ]
              : []),
            {
              name: alone
                ? say({en: 'Buy it at any railway station for {n:zl}.', pl: 'Kup na dowolnej stacji kolejowej za {n:zl}.'}, {n: v.price})
                : say(
                    {en: 'Stop your train at a station and couple it on for {n:zl}.', pl: 'Zatrzymaj pociąg na stacji i doczep za {n:zl}.'},
                    {n: v.price}
                  )
            }
          ],
    guides: [
      'pociagi-i-wagony',
      ...(v.traction === 'elektryczny' ? ['tunele-i-trakcja'] : []),
      v.cargo ? 'handel-miedzy-krainami' : 'maszynisci'
    ]
  }
}

/** Tramwaje bez miasta są nasze własne */
const OURS = 'Wykolejka'

function tram(v: Vehicle): Item {
  const {city = OURS} = v
  return {
    ...train(v),
    group: city === OURS ? 'wynalazki' : city === 'Łódź' ? 'lodz' : v.country ? 'swiat' : 'polska',
    ...(city !== OURS && {flag: (v.country ?? 'pl').toLowerCase()}),
    kind: say => {
      const where = say.game(city)
      return city === OURS
        ? say({en: 'tram of our own invention', pl: 'tramwaj naszego pomysłu'})
        : say({en: 'tram, {city}', pl: 'tramwaj, {city}'}, {city: where})
    },
    facts: say => [
      ...(city !== OURS ? [{name: say({en: 'City', pl: 'Miasto'}), value: say.game(city)}] : []),
      ...(v.look.sections > 1 ? [{name: say({en: 'Sections', pl: 'Człony'}), value: say.number(v.look.sections)}] : []),
      ...upgrades(v)(say)
    ],
    marks: say => [
      {text: say({en: 'Carries passengers', pl: 'Wozi ludzi'}), ok: true},
      {text: say({en: 'Couples with its twin', pl: 'Łączy się z takim samym'}), ok: v.pull > 0},
      {text: say({en: 'Double-decker', pl: 'Piętrowy'}), ok: v.look.body === 'tramwaj-pietrowy'}
    ],
    how: say => [
      ...(v.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: v.level})}] : []),
      {name: say({en: 'Lay tram track in town and add a tram stop.', pl: 'Połóż w mieście tory tramwajowe i postaw przystanek.'})},
      kupno(v)(say)
    ],
    guides: ['tramwaje', 'pociagi-i-wagony']
  }
}

/** Do zajezdni trzeba dojść, a na przystanek pojazd przywożą, więc są dwie ceny */
const kupno =
  (v: Vehicle) =>
  (say: Say): Fact => ({
    name: say(
      {
        en: 'Buy it at your own depot for {n:zl}, or at any stop for {m:zl} with delivery.',
        pl: 'Kup we własnej zajezdni za {n:zl} albo na przystanku za {m:zl}, z dowozem.'
      },
      {n: v.price, m: cenaPojazdu(v, false)}
    )
  })

const EUROPA = new Set(['CZ', 'UA', 'CH', 'FR', 'HU', 'MT', 'GB', 'DE', 'IS', 'RU', 'SE', 'NL'])

/** Autobus albo trolejbus. Bez prawdziwego modelu to nasz wynalazek. */
function bus(v: Vehicle): Item {
  const [prad, nasz] = [v.class === 'trolejbus', !v.model]
  const base = train(v)
  return {
    ...base,
    group: nasz ? 'wynalazki' : !v.country ? 'polska' : EUROPA.has(v.country) ? 'europa' : 'swiat',
    ...(!nasz && {flag: (v.country ?? 'pl').toLowerCase()}),
    kind: say => {
      const co = prad ? {en: 'trolleybus', pl: 'trolejbus'} : {en: 'bus', pl: 'autobus'}
      if (nasz) return say(co) + say({en: ' of our own invention', pl: ' naszego pomysłu'})
      return v.city ? `${say(co)}, ${say.game(v.city)}` : say(co)
    },
    facts: say => [
      ...(v.city ? [{name: say({en: 'City', pl: 'Miasto'}), value: say.game(v.city)}] : []),
      ...(v.cechy ?? []).map(c => ({name: say.game(CECHY[c].nazwa), value: say.game(CECHY[c].opis)})),
      ...(v.bateria
        ? [
            {
              name: say({en: 'Battery', pl: 'Bateria'}),
              value: say({en: '{n} {n|tile|tiles} without wires', pl: '{n} {n|pole|pola|pól} bez drutów'}, {n: v.bateria})
            }
          ]
        : []),
      ...(v.look.sections > 1 ? [{name: say({en: 'Sections', pl: 'Człony'}), value: say.number(v.look.sections)}] : []),
      ...upgrades(v)(say)
    ],
    marks: say => [
      {text: say({en: 'Carries passengers', pl: 'Wozi ludzi'}), ok: true},
      {text: say({en: 'Needs no track', pl: 'Nie potrzebuje torów'}), ok: true},
      {text: say({en: 'Runs without wires', pl: 'Jedzie bez drutu'}), ok: !prad || v.bateria !== undefined}
    ],
    how: say => [
      ...(v.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: v.level})}] : []),
      {name: say({en: 'Put up two stops by streets that connect.', pl: 'Postaw dwa przystanki przy ulicach, które się łączą.'})},
      ...(prad
        ? [
            {
              name: say(
                {en: 'Hang wires along the whole route, from level {n}.', pl: 'Powieś druty nad całą trasą, od poziomu {n}.'},
                {n: TOOL_LEVEL.trolejbus}
              )
            }
          ]
        : []),
      kupno(v)(say)
    ],
    guides: ['autobusy', 'stacje']
  }
}

/** Za kabiną: po tym rozróżnia się ciężarówki */
const ZABUDOWY: Partial<Record<Body, Texts>> = {
  skrzyniowa: {en: 'flatbed lorry', pl: 'ciężarówka ze skrzynią'},
  wywrotka: {en: 'tipper lorry', pl: 'wywrotka'},
  plandeka: {en: 'box lorry', pl: 'ciężarówka z zabudową'},
  'cysterna-drogowa': {en: 'tanker lorry', pl: 'cysterna drogowa'},
  klonicowa: {en: 'timber lorry', pl: 'ciężarówka z kłonicami'},
  kontenerowa: {en: 'container lorry', pl: 'ciągnik z kontenerem'},
  betoniarka: {en: 'concrete mixer', pl: 'betoniarka'},
  taczka: {en: 'motorised wheelbarrow', pl: 'taczka z silnikiem'}
}

function lorry(v: Vehicle): Item {
  const nasz = !v.model
  return {
    ...train(v),
    group: nasz ? 'wynalazki' : !v.country ? 'polska' : EUROPA.has(v.country) ? 'europa' : 'swiat',
    ...(!nasz && {flag: (v.country ?? 'pl').toLowerCase()}),
    kind: say => say(ZABUDOWY[v.look.body] ?? {en: 'lorry', pl: 'ciężarówka'}),
    facts: say => [
      ...(v.city ? [{name: say({en: 'City', pl: 'Miasto'}), value: say.game(v.city)}] : []),
      ...(v.look.sections > 1 ? [{name: say({en: 'Sections', pl: 'Człony'}), value: say.number(v.look.sections)}] : []),
      ...upgrades(v)(say)
    ],
    marks: say => [
      {text: say({en: 'Carries goods', pl: 'Wozi towary'}), ok: true},
      {text: say({en: 'Needs no track', pl: 'Nie potrzebuje torów'}), ok: true},
      {text: say({en: 'Carries passengers', pl: 'Wozi ludzi'}), ok: false}
    ],
    how: say => [
      ...(v.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: v.level})}] : []),
      {
        name: say({
          en: 'Put a delivery bay beside a street, near a warehouse or a factory, and another where the goods should go.',
          pl: 'Postaw rampę przy ulicy, blisko magazynu albo zakładu, i drugą tam, dokąd towar ma jechać.'
        })
      },
      {name: say({en: 'Buy it at either bay for {n:zl}.', pl: 'Kup na jednej z ramp za {n:zl}.'}, {n: v.price})}
    ],
    guides: ['handel-miedzy-krainami', 'autobusy']
  }
}

export const trains = (): Section => ({
  id: 'pociagi',
  slug: {en: 'trains', pl: 'pociagi'},
  groups: [
    {id: 'zespol', name: {en: 'Complete trains', pl: 'Całe pociągi'}},
    {id: 'lokomotywa', name: {en: 'Locomotives', pl: 'Lokomotywy'}},
    {id: 'wagon', name: {en: 'Carriages', pl: 'Wagony osobowe'}},
    {id: 'towarowy', name: {en: 'Mixed freight wagons', pl: 'Towarowe mieszane'}},
    {id: 'na-towar', name: {en: 'Wagons for one kind of goods', pl: 'Wagony na jeden towar'}}
  ],
  measures: ['cena', 'poziom', 'predkosc', 'miejsca', 'bilet', 'uciag', 'ladunek', 'dlugosc'],
  card: ['predkosc', 'miejsca', 'ladunek'],
  pages: true,
  items: VEHICLE_LIST.filter(v => !zZajezdni(v) && v.class !== 'ciezarowka').map(train),
  guides: ['pociagi-i-wagony', 'pierwszy-tor', 'maszynisci']
})

export const trams = (): Section => ({
  id: 'tramwaje',
  slug: {en: 'trams', pl: 'tramwaje'},
  groups: [
    {id: 'lodz', name: {en: 'Łódź', pl: 'Łódź'}},
    {id: 'polska', name: {en: 'Rest of Poland', pl: 'Reszta Polski'}},
    {id: 'swiat', name: {en: 'Abroad', pl: 'Zagranica'}},
    {id: 'wynalazki', name: {en: 'Our inventions', pl: 'Wynalazki'}}
  ],
  measures: ['cena', 'poziom', 'predkosc', 'miejsca', 'bilet', 'uciag', 'dlugosc'],
  card: ['predkosc', 'miejsca'],
  pages: true,
  items: VEHICLE_LIST.filter(v => v.class === 'tramwaj').map(tram),
  guides: ['tramwaje', 'pociagi-i-wagony']
})

const SWIAT = [
  {id: 'polska', name: {en: 'Poland', pl: 'Polska'}},
  {id: 'europa', name: {en: 'Europe', pl: 'Europa'}},
  {id: 'swiat', name: {en: 'Rest of the world', pl: 'Reszta świata'}}
] as const

export const buses = (): Section => ({
  id: 'autobusy',
  slug: {en: 'buses', pl: 'autobusy'},
  groups: [...SWIAT, {id: 'wynalazki', name: {en: 'Our inventions', pl: 'Wynalazki'}}],
  measures: ['cena', 'poziom', 'predkosc', 'miejsca', 'bilet', 'dlugosc'],
  card: ['predkosc', 'miejsca'],
  pages: true,
  items: VEHICLE_LIST.filter(v => v.class === 'autobus').map(bus),
  guides: ['autobusy', 'stacje', 'maszynisci']
})

export const trolleybuses = (): Section => ({
  id: 'trolejbusy',
  slug: {en: 'trolleybuses', pl: 'trolejbusy'},
  groups: SWIAT,
  measures: ['cena', 'poziom', 'predkosc', 'miejsca', 'bilet', 'dlugosc'],
  card: ['predkosc', 'miejsca'],
  pages: true,
  items: VEHICLE_LIST.filter(v => v.class === 'trolejbus').map(bus),
  guides: ['autobusy', 'stacje', 'maszynisci']
})

export const lorries = (): Section => ({
  id: 'ciezarowki',
  slug: {en: 'lorries', pl: 'ciezarowki'},
  groups: [...SWIAT, {id: 'wynalazki', name: {en: 'Our inventions', pl: 'Wynalazki'}}],
  measures: ['cena', 'poziom', 'predkosc', 'ladunek', 'dlugosc'],
  card: ['predkosc', 'ladunek'],
  pages: true,
  items: VEHICLE_LIST.filter(v => v.class === 'ciezarowka').map(lorry),
  guides: ['handel-miedzy-krainami', 'autobusy', 'maszynisci']
})
