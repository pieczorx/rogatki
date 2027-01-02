import {liniowy, ludziNa, NA_PRZYSTANI, STATEK_LIST, type StatekGroup, type StatekType, statkiIn} from '../../shared/catalog/statki.ts'
import {BUILDING_LIST} from '../../shared/catalog/buildings.ts'
import {rzekaDla} from '../../shared/glebokosc.ts'
import {FUELS} from '../../shared/jazda.ts'
import type {Texts} from '../typy.ts'
import {kmh} from './pojazdy.ts'
import type {Item, Ref, Section} from './typy.ts'

const GROUPS: Record<StatekGroup, {name: Texts; kind: Texts}> = {
  drewno: {name: {en: 'Small boats', pl: 'Łódki'}, kind: {en: 'small boat', pl: 'łódka'}},
  zagiel: {name: {en: 'Sail', pl: 'Żaglowce'}, kind: {en: 'sailing boat', pl: 'statek pod żaglami'}},
  motor: {name: {en: 'Motorboats', pl: 'Motorówki'}, kind: {en: 'motorboat', pl: 'łódź z silnikiem'}},
  jacht: {name: {en: 'Yachts', pl: 'Jachty'}, kind: {en: 'motor yacht', pl: 'jacht motorowy'}},
  praca: {name: {en: 'Working ships', pl: 'Do pracy'}, kind: {en: 'working ship', pl: 'statek do pracy'}},
  pasazer: {name: {en: 'Passenger ships', pl: 'Pasażerskie'}, kind: {en: 'passenger ship', pl: 'statek pasażerski'}},
  wojenny: {name: {en: 'Warships', pl: 'Okręty'}, kind: {en: 'warship', pl: 'okręt wojenny'}},
  mem: {name: {en: 'Floating jokes', pl: 'Pływające żarty'}, kind: {en: 'floating joke', pl: 'pływający żart'}}
}
/** Im głębiej statek siedzi w wodzie i im jest szerszy, tym szerszej rzeki potrzebuje */
const waters = (s: StatekType): Texts => {
  const n = rzekaDla(s)
  if (n === null) return {en: 'Open sea only', pl: 'Tylko morze'}
  if (s.poduszka)
    return {
      en: 'Rivers at least {n} tiles wide, lakes, the sea, ice and flat shores',
      pl: 'Rzeki od {n} {n|pola|pól|pól} szerokości, jeziora, morze, lód i płaski brzeg'
    }
  if (n === 1) return {en: 'Any river, lakes and the sea', pl: 'Każda rzeka, jezioro i morze'}
  return {en: 'Rivers at least {n} tiles wide, lakes and the sea', pl: 'Rzeki od {n} {n|pola|pól|pól} szerokości, jeziora i morze'}
}

/** Które stocznie budują który statek */
const yards = (): Map<string, Ref[]> => {
  const out = new Map<string, Ref[]>()
  for (const b of BUILDING_LIST) for (const s of statkiIn(b.id)) out.set(s.id, [...(out.get(s.id) ?? []), `sklepy/${b.id}`])
  return out
}

function ship(s: StatekType, builders: readonly Ref[]): Item {
  const goods = Object.keys(s.materials ?? {}).map((id): Ref => `towary/${id}`)
  return {
    id: s.id,
    name: s.name,
    group: s.group,
    joke: s.joke,
    ...(s.real && {real: s.real}),
    measures: {
      cena: s.price,
      poziom: s.level,
      predkosc: kmh(s.speed + (s.sail ?? 0)),
      ...(s.range && {zasieg: Math.round(s.range / 10) / 10}),
      miejsca: liniowy(s) ? Math.max(s.seats, ludziNa(s) + 1) : s.seats,
      ...(s.auta && {auta: s.auta}),
      ...(s.hold && {ladunek: s.hold}),
      dlugosc: s.length
    },
    kind: say => say(GROUPS[s.group].kind),
    facts: say => [
      {
        name: say({en: 'Runs on', pl: 'Napęd'}),
        value: s.fuel ? say.game(FUELS[s.fuel].name) : say(s.sail ? {en: 'Wind', pl: 'Wiatr'} : {en: 'Paddles', pl: 'Wiosła'})
      },
      {name: say({en: 'Floats on', pl: 'Gdzie popłynie'}), value: say(waters(s), {n: rzekaDla(s) ?? 0})},
      {name: say({en: 'Draught', pl: 'Zanurzenie'}), value: `${say.number(s.zanurzenie)} m`},
      {name: say({en: 'Colours', pl: 'Kolory'}), value: say.number(s.colors.length)},
      ...(goods.length ? [{name: say({en: 'Built from', pl: 'Z czego się buduje'}), refs: goods}] : [])
    ],
    marks: say => [
      {text: say({en: 'Fits on most rivers', pl: 'Popłynie większością rzek'}), ok: (rzekaDla(s) ?? 99) <= 4},
      {text: say({en: 'Carries goods', pl: 'Wozi towar'}), ok: !!s.hold},
      {text: say({en: 'Takes passengers', pl: 'Zabierze pasażerów'}), ok: s.seats > 1},
      {text: say({en: 'Can be run by a captain', pl: 'Poprowadzi go kapitan'}), ok: liniowy(s)},
      {text: say({en: 'Free to run', pl: 'Pływa za darmo'}), ok: !s.fuel}
    ],
    how: say => [
      ...(s.level > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: s.level})}] : []),
      ...(goods.length ? [{name: say({en: 'Bring the materials to your depot.', pl: 'Zwieź materiały do składu.'})}] : []),
      {
        name: say({en: 'Find a shipyard and pay {n:zl}:', pl: 'Znajdź stocznię i zapłać {n:zl}:'}, {n: s.price}),
        refs: builders
      },
      ...(NA_PRZYSTANI.includes(s)
        ? [{name: say({en: 'Or buy it at any pier, with delivery.', pl: 'Albo kup go na dowolnej przystani, z dowozem.'})}]
        : [])
    ]
  }
}

export function ships(): Section {
  const builders = yards()
  return {
    id: 'statki',
    slug: {en: 'ships', pl: 'statki'},
    groups: (Object.keys(GROUPS) as StatekGroup[]).map(id => ({id, name: GROUPS[id].name})),
    measures: ['cena', 'poziom', 'predkosc', 'zasieg', 'miejsca', 'auta', 'ladunek', 'dlugosc'],
    card: ['predkosc', 'miejsca'],
    pages: true,
    items: STATEK_LIST.map(s => ship(s, builders.get(s.id) ?? [])),
    guides: ['statki', 'promy', 'porty']
  }
}
