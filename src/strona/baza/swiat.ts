import {BIOME, BIOME_IDS, type BiomeId, BIOMES, type Climate} from '../../shared/biomy.ts'
import {BRIDGE_LIST, bridgeCost, type BridgeType, type Carry} from '../../shared/catalog/mosty.ts'
import {ITEM_LIST} from '../../shared/catalog/rzeczy.ts'
import {cenaWiaduktu, WIADUKT_LIST, type WiaduktType} from '../../shared/catalog/wiadukty.ts'
import {type SightKind, SIGHT_KINDS, sightType} from '../../shared/cudanatury.ts'
import {type RoadType, ROADS} from '../../shared/drogi.ts'
import {REGION_GOODS} from '../../shared/handel.ts'
import {naZnaku} from '../../shared/licznik.ts'
import {NATURE} from './opisy-natury.ts'
import type {Texts} from '../typy.ts'
import {itemRef} from './drobne.ts'
import type {Item, Section} from './typy.ts'
import {speciesIn} from './zwierzeta.ts'

// --- Mosty ---

const WHO: readonly (readonly [Carry, Texts])[] = [
  ['pieszo', {en: 'People', pl: 'Piesi'}],
  ['auto', {en: 'Cars', pl: 'Auta'}],
  ['pociag', {en: 'Trains', pl: 'Pociągi'}]
]

function bridgeGroup(b: BridgeType): string {
  const [cars, rails] = [b.carries.includes('auto'), b.carries.includes('pociag')]
  return cars && rails ? 'wszyscy' : rails ? 'pociag' : cars ? 'auto' : 'pieszo'
}
const BRIDGE_KINDS: Record<string, Texts> = {
  pieszo: {en: 'footbridge', pl: 'kładka dla pieszych'},
  auto: {en: 'road bridge', pl: 'most drogowy'},
  pociag: {en: 'railway bridge', pl: 'most kolejowy'},
  wszyscy: {en: 'bridge for everyone', pl: 'most dla wszystkich'}
}

const bridge = (b: BridgeType): Item => ({
  id: b.id,
  name: b.name,
  group: bridgeGroup(b),
  joke: b.joke,
  ...(b.real && {real: b.real}),
  measures: {cena: bridgeCost(b, b.min), 'cena-pola': b.cost, poziom: b.level, przeslo: b.max},
  kind: say => say(BRIDGE_KINDS[bridgeGroup(b)]!),
  marks: say => WHO.map(([who, text]) => ({text: say(text), ok: b.carries.includes(who)})),
  facts: say => [
    {
      name: say({en: 'Crosses', pl: 'Przeskoczy'}),
      value: say({en: 'from {a} to {b} {b|tile|tiles} of water', pl: 'od {a} do {b} {b|pola|pól|pól} wody'}, {a: b.min, b: b.max})
    },
    {name: say({en: 'Shortest one', pl: 'Najkrótszy'}), value: say.zl(bridgeCost(b, b.min))},
    {name: say({en: 'Longest one', pl: 'Najdłuższy'}), value: say.zl(bridgeCost(b, b.max))},
    ...(b.speed < 1
      ? [{name: say({en: 'Speed on the bridge', pl: 'Prędkość na moście'}), value: `${say.number(Math.round(b.speed * 100))}%`}]
      : [])
  ],
  how: say => [
    ...(b.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: b.level})}] : []),
    {name: say({en: 'Open Bridges and point at the bank of a river.', pl: 'Wybierz Mosty i wskaż brzeg rzeki.'})},
    {
      name: say(
        {
          en: 'Pay {base:zl} for the bridge and {cost:zl} for every tile of water.',
          pl: 'Zapłać {base:zl} za most i {cost:zl} za każde pole wody.'
        },
        {base: b.base, cost: b.cost}
      )
    }
  ],
  guides: ['mosty', ...(b.carries.includes('auto') ? ['drogi'] : b.carries.includes('pociag') ? ['pierwszy-tor'] : [])]
})

export const bridges = (): Section => ({
  id: 'mosty',
  slug: {en: 'bridges', pl: 'mosty'},
  groups: [
    {id: 'pieszo', name: {en: 'On foot', pl: 'Na piechotę'}},
    {id: 'auto', name: {en: 'For cars', pl: 'Dla aut'}},
    {id: 'pociag', name: {en: 'For trains', pl: 'Dla pociągów'}},
    {id: 'wszyscy', name: {en: 'For everyone', pl: 'Dla wszystkich'}}
  ],
  measures: ['cena', 'cena-pola', 'poziom', 'przeslo'],
  card: ['przeslo'],
  pages: true,
  items: BRIDGE_LIST.map(bridge),
  guides: ['mosty', 'pierwszy-tor']
})

// --- Wiadukty ---

/** Najkrótszy, jaki ma sens: obie rampy i jedno pole przeszkody */
const najkrotszy = (w: WiaduktType): number => cenaWiaduktu(w, w.rampa * 2 + 1)

const wiadukt = (w: WiaduktType): Item => ({
  id: w.id,
  name: w.name,
  group: w.speed < 0.8 ? 'spokojne' : 'szybkie',
  joke: w.joke,
  ...(w.real && {real: w.real}),
  measures: {cena: najkrotszy(w), 'cena-pola': w.cost, poziom: w.level, przeslo: w.max},
  kind: say => say({en: 'viaduct for track, a road or a pavement', pl: 'wiadukt pod tor, drogę albo chodnik'}),
  marks: say => [
    {text: say({en: 'Room for overhead wire below', pl: 'Pod spodem mieści się drut'}), ok: true},
    {text: say({en: 'Trains keep their full speed', pl: 'Pociąg jedzie pełną prędkością'}), ok: w.speed === 1}
  ],
  facts: say => [
    {
      name: say({en: 'Jumps over', pl: 'Przeskoczy'}),
      value: say({en: 'up to {n} {n|tile|tiles}', pl: 'do {n} {n|pola|pól|pól}'}, {n: w.max})
    },
    {
      name: say({en: 'Ramp on each side', pl: 'Rampa z każdej strony'}),
      value: say({en: '{n} straight {n|tile|tiles}', pl: '{n} {n|proste pole|proste pola|prostych pól}'}, {n: w.rampa})
    },
    {
      name: say({en: 'Length with ramps', pl: 'Długość z rampami'}),
      value: say({en: '{od} to {n} {n|tile|tiles}', pl: 'od {od} do {n} {n|pola|pól|pól}'}, {od: w.rampa * 2 + 1, n: w.rampa * 2 + w.max})
    },
    {name: say({en: 'Shortest one', pl: 'Najkrótszy'}), value: say.zl(najkrotszy(w))},
    {name: say({en: 'Longest one', pl: 'Najdłuższy'}), value: say.zl(cenaWiaduktu(w, w.rampa * 2 + w.max))},
    ...(w.speed < 1
      ? [{name: say({en: 'Speed on the viaduct', pl: 'Prędkość na wiadukcie'}), value: `${say.number(Math.round(w.speed * 100))}%`}]
      : [])
  ],
  how: say => [
    {name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: w.level})},
    {
      name: say({
        en: 'Open the bridges menu, pick the “Viaducts” tab and point at the obstacle.',
        pl: 'Otwórz menu mostów, wybierz zakładkę „Wiadukty” i wskaż przeszkodę.'
      })
    },
    {
      name: say(
        {
          en: 'Pay {base:zl} for the viaduct and {cost:zl} a tile, ramps included, then run track, a road or a pavement across it.',
          pl: 'Zapłać {base:zl} za wiadukt i {cost:zl} za pole, razem z rampami, a potem poprowadź po nim tor, drogę albo chodnik.'
        },
        {base: w.base, cost: w.cost}
      )
    }
  ],
  guides: ['wiadukty', 'przejazdy']
})

export const viaducts = (): Section => ({
  id: 'wiadukty',
  slug: {en: 'viaducts', pl: 'wiadukty'},
  groups: [
    {id: 'spokojne', name: {en: 'Slow and pretty', pl: 'Powoli, ale ładnie'}},
    {id: 'szybkie', name: {en: 'For those in a hurry', pl: 'Dla tych, którym się spieszy'}}
  ],
  measures: ['cena', 'cena-pola', 'poziom', 'przeslo'],
  card: ['przeslo'],
  pages: true,
  items: WIADUKT_LIST.map(wiadukt),
  guides: ['wiadukty', 'przejazdy', 'mosty']
})

// --- Drogi ---

const road = (r: RoadType): Item => ({
  id: r.key,
  name: r.name,
  group: r.foot ? 'piesze' : r.level < 3 ? 'proste' : 'szybkie',
  joke: r.joke,
  measures: {'cena-pola': r.cost, poziom: r.level, limit: naZnaku(r.limit), przyczepnosc: Math.round(r.grip * 100)},
  kind: say =>
    say(
      r.foot
        ? {en: 'surface for feet', pl: 'nawierzchnia dla pieszych'}
        : r.level < 3
          ? {en: 'simple road surface', pl: 'prosta nawierzchnia'}
          : {en: 'proper road surface', pl: 'porządna nawierzchnia'}
    ),
  marks: say =>
    r.foot
      ? [
          {text: say({en: 'Paints a zebra where it meets a street', pl: 'Na ulicy maluje pasy'}), ok: true},
          {text: say({en: 'Fast lane for bikes and scooters', pl: 'Szybki pas dla rowerów i hulajnóg'}), ok: r.kolka !== undefined}
        ]
      : [
          {text: say({en: 'Pavements and street lamps in town', pl: 'W mieście z chodnikiem i latarniami'}), ok: r.city === true},
          {text: say({en: 'Your car can really go for it', pl: 'Auto pokaże, co umie'}), ok: r.grip > 0.8}
        ],
  facts: say => [
    ...(r.krok ? [{name: say({en: 'Walking pace', pl: 'Krok'}), value: `+${Math.round((r.krok - 1) * 100)}%`}] : []),
    {name: say({en: '100 tiles of it', pl: 'Sto pól'}), value: say.zl(r.cost * 100)},
    {
      name: say({en: 'On an older road', pl: 'Na starej drodze'}),
      value: say({en: 'you pay only the difference', pl: 'płacisz tylko różnicę'})
    }
  ],
  how: say => [
    ...(r.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: r.level})}] : []),
    {
      name: say(
        {en: 'Pick Roads and draw the way. Each tile costs {n:zl}.', pl: 'Wybierz Drogi i narysuj trasę. Każde pole kosztuje {n:zl}.'},
        {n: r.cost}
      )
    }
  ],
  guides: ['drogi', 'auta', 'policja']
})

export const roads = (): Section => ({
  id: 'drogi',
  slug: {en: 'roads', pl: 'drogi'},
  groups: [
    {id: 'proste', name: {en: 'Good enough', pl: 'Byle dojechać'}},
    {id: 'szybkie', name: {en: 'Proper', pl: 'Porządne'}},
    {id: 'piesze', name: {en: 'For feet', pl: 'Dla butów'}}
  ],
  measures: ['cena-pola', 'poziom', 'limit', 'przyczepnosc'],
  card: ['limit', 'przyczepnosc'],
  pages: true,
  items: ROADS.map(road),
  guides: ['drogi', 'auta', 'policja']
})

// --- Krainy ---

const CLIMATES: Record<Climate, {group: string; text: Texts}> = {
  zwykly: {group: 'cztery', text: {en: 'four seasons', pl: 'cztery pory roku'}},
  gorac: {group: 'cieplo', text: {en: 'summer all year', pl: 'lato przez cały rok'}},
  mroz: {group: 'zimno', text: {en: 'frost all year', pl: 'mróz przez cały rok'}},
  chlod: {group: 'zimno', text: {en: 'long winters', pl: 'zima dłuższa niż gdzie indziej'}},
  wiosna: {group: 'bajka', text: {en: 'spring all year', pl: 'wiosna bez końca'}},
  jesien: {group: 'bajka', text: {en: 'autumn all year', pl: 'jesień bez końca'}}
}
const percent = (x: number): number => Math.round((x + 1) * 50)

function region(id: BiomeId): Item {
  const b = BIOME[id]
  const sights = SIGHT_KINDS.filter(k => sightType(k).biomes.includes(id))
  return {
    id,
    name: BIOMES[id],
    group: CLIMATES[b.climate].group,
    joke: b.motto,
    measures: {cieplo: percent(b.warm), deszcz: percent(b.wet)},
    kind: say => `${say({en: 'region', pl: 'kraina'})}, ${say(CLIMATES[b.climate].text)}`,
    marks: say => [
      {text: say({en: 'Snow in winter', pl: 'Zimą śnieg'}), ok: ['zwykly', 'mroz', 'chlod'].includes(b.climate)},
      {text: say({en: 'Forests', pl: 'Lasy'}), ok: b.relief.wood < 0.2},
      {text: say({en: 'Mountains', pl: 'Góry'}), ok: b.relief.hills >= 0.7 || b.relief.mesa > 0 || b.relief.cone > 0}
    ],
    facts: say => [
      {name: say({en: 'Famous for', pl: 'Słynie z'}), refs: [`towary/${REGION_GOODS[id]}`]},
      {name: say({en: 'Lives here', pl: 'Mieszka tu'}), refs: speciesIn(id).map(k => `zwierzeta/dzikie-${k}` as const)},
      ...(sights.length
        ? [{name: say({en: 'Natural wonders', pl: 'Cuda natury'}), refs: sights.map(k => `cuda-natury/${k}` as const)}]
        : []),
      {name: say({en: 'Souvenir', pl: 'Pamiątka'}), refs: ITEM_LIST.filter(i => i.biome === id).map(i => itemRef(i.id))}
    ],
    how: say => [
      {
        name: say({
          en: 'Walk, drive or lay track until the ground changes colour.',
          pl: 'Idź, jedź albo buduj tor, aż ziemia zmieni kolor.'
        })
      },
      {
        name: say({
          en: 'The map remembers every region you have set foot in.',
          pl: 'Mapa pamięta każdą krainę, w której stanie twoja noga.'
        })
      }
    ],
    guides: ['krainy', 'handel-miedzy-krainami']
  }
}

export const regions = (): Section => ({
  id: 'krainy',
  slug: {en: 'regions', pl: 'krainy'},
  groups: [
    {id: 'cztery', name: {en: 'Four seasons', pl: 'Cztery pory roku'}},
    {id: 'cieplo', name: {en: 'Hot', pl: 'Gorące'}},
    {id: 'zimno', name: {en: 'Cold', pl: 'Zimne'}},
    {id: 'bajka', name: {en: 'One season for ever', pl: 'Jedna pora na zawsze'}}
  ],
  measures: ['cieplo', 'deszcz'],
  card: ['cieplo', 'deszcz'],
  pages: true,
  ground: true,
  items: BIOME_IDS.map(region),
  guides: ['krainy', 'pory-roku-i-wydarzenia']
})

// --- Cuda natury ---

function sight(k: SightKind): Item {
  const s = sightType(k)
  return {
    id: k,
    name: s.what,
    group: s.biomes.length ? 'lad' : 'woda',
    about: NATURE[k],
    measures: {rozmiar: s.size},
    kind: say => say({en: 'natural wonder', pl: 'cud natury'}),
    marks: say => [
      {text: say({en: 'Tourists travel to see it', pl: 'Przyjeżdżają turyści'}), ok: true},
      {text: say({en: 'You can walk right in', pl: 'Da się wejść do środka'}), ok: s.open === true},
      {text: say({en: 'Can be built', pl: 'Da się zbudować'}), ok: false}
    ],
    facts: say => [
      ...(s.biomes.length
        ? [{name: say({en: 'Found in', pl: 'Szukaj w krainach'}), refs: s.biomes.map(b => `krainy/${b}` as const)}]
        : [{name: say({en: 'Found in', pl: 'Szukaj'}), value: say({en: 'shallow sea', pl: 'na płytkim morzu'})}]),
      {name: say({en: 'Goes by the name of', pl: 'Bywa, że nazywa się'}), value: s.names.map(say.game).join(', ')}
    ],
    how: say => [
      {name: say({en: 'It was here before you. Go and find it.', pl: 'Stoi tu dłużej niż ktokolwiek. Trzeba go znaleźć.'})},
      {name: say({en: 'Put a station nearby and charge for the view.', pl: 'Postaw obok stację i zarabiaj na widokach.'})}
    ],
    guides: ['krainy', 'turysci-i-bilety', 'album']
  }
}

export const wonders = (): Section => ({
  id: 'cuda-natury',
  slug: {en: 'natural-wonders', pl: 'cuda-natury'},
  groups: [
    {id: 'lad', name: {en: 'On land', pl: 'Na lądzie'}},
    {id: 'woda', name: {en: 'At sea', pl: 'Na morzu'}}
  ],
  measures: ['rozmiar'],
  card: ['rozmiar'],
  pages: true,
  ground: true,
  items: SIGHT_KINDS.map(sight),
  guides: ['krainy', 'turysci-i-bilety']
})
