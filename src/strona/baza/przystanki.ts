import {type StopType, stopsFor} from '../../shared/catalog/przystanki.ts'
import {dodatki} from '../../shared/cechy-przystanku.ts'
import type {Layer} from '../../shared/rail.ts'
import type {Texts} from '../typy.ts'
import type {Item, Ref, Section} from './typy.ts'

const GROUPS: Record<Layer, {name: Texts; kind: Texts; tool: Texts}> = {
  rail: {
    name: {en: 'Train stops', pl: 'Kolejowe'},
    kind: {en: 'train stop', pl: 'przystanek kolejowy'},
    tool: {en: 'Take Stop from the toolbar and tap More kinds.', pl: 'Weź Przystanek z paska i kliknij „Inny rodzaj”.'}
  },
  tram: {
    name: {en: 'Tram stops', pl: 'Tramwajowe'},
    kind: {en: 'tram stop', pl: 'przystanek tramwajowy'},
    tool: {en: 'Take Tram from the toolbar, then Stop and More kinds.', pl: 'Weź Tramwaj z paska, potem Przystanek i „Inny rodzaj”.'}
  },
  bus: {
    name: {en: 'Bus stops', pl: 'Autobusowe'},
    kind: {en: 'bus stop', pl: 'przystanek autobusowy'},
    tool: {
      en: 'Take Stop from the toolbar, tap More kinds and choose Bus.',
      pl: 'Weź Przystanek z paska, kliknij „Inny rodzaj” i wybierz Autobus.'
    }
  },
  woda: {
    name: {en: 'Ferry piers', pl: 'Przystanie'},
    kind: {en: 'ferry pier', pl: 'przystań'},
    tool: {
      en: 'Take Ferry from the toolbar and tap More kinds.',
      pl: 'Weź Prom z paska i kliknij „Inny rodzaj”.'
    }
  }
}

function stop(s: StopType): Item {
  const layer = s.layers[0]!
  return {
    id: s.id,
    name: s.name,
    ...(s.dawny && {named: NAMED[layer]}),
    group: layer,
    joke: s.joke,
    ...(s.real && {real: s.real}),
    measures: {
      cena: s.price,
      poziom: s.level ?? 1,
      pojemnosc: s.room,
      dojscie: s.reach,
      ...(layer !== 'woda' && {peron: s.long}),
      ...(s.auta && {auta: s.auta}),
      ...(s.doors > 1 && {wsiadanie: Math.round((s.doors - 1) * 100)})
    },
    kind: say => say(GROUPS[layer].kind),
    facts: say => [
      {name: say({en: 'What it is for', pl: 'Po co go stawiać'}), value: say.game(s.po)},
      {
        name: say({en: 'Takes up', pl: 'Zajmuje'}),
        value: s.deep
          ? say({en: '{a} × {b} tiles', pl: '{a} × {b} {b|pole|pola|pól}'}, {a: s.long, b: s.deep})
          : say({en: 'Only the pavement', pl: 'Sam chodnik'})
      },
      {name: say({en: 'Can be rebuilt into', pl: 'Da się przebudować na'}), refs: s.into.map((id): Ref => `przystanki/${id}`)}
    ],
    marks: say => dodatki(s).map(c => ({text: say.game(c.tekst).replace(/\.$/, ''), ok: true})),
    how: say => [
      ...((s.level ?? 1) > 1 ? [{name: say({en: 'Reach level {n}.', pl: 'Dojdź do poziomu {n}.'}, {n: s.level!})}] : []),
      ...(s.morski
        ? [
            {
              name: say({
                en: 'Put up a building on the open sea. The jetty comes with it.',
                pl: 'Postaw budynek na otwartym morzu. Pirs stanie razem z nim.'
              })
            },
            {name: say({en: 'Pay {n:zl} for it along with the building.', pl: 'Zapłać za niego {n:zl} razem z budynkiem.'}, {n: s.price})}
          ]
        : [
            {name: say(GROUPS[layer].tool)},
            {
              name: say(
                {en: 'Point at a spot near houses and pay {n:zl}.', pl: 'Wskaż miejsce blisko domów i zapłać {n:zl}.'},
                {n: s.price}
              )
            }
          ])
    ],
    ...(s.morski && {guides: ['morze', 'promy', 'transport']})
  }
}

/** Najprostsze nazywają się w grze po prostu „Przystanek” i „Słupek”, a tu stoją obok siebie */
const NAMED: Record<Layer, Texts> = {
  rail: {en: 'Plain stop', pl: 'Zwykły przystanek'},
  tram: {en: 'Tram pole', pl: 'Słupek tramwajowy'},
  bus: {en: 'Bus pole', pl: 'Słupek autobusowy'},
  woda: {en: 'Plain pier', pl: 'Zwykła przystań'}
}

export function stops(): Section {
  return {
    id: 'przystanki',
    slug: {en: 'stops', pl: 'przystanki'},
    groups: (Object.keys(GROUPS) as Layer[]).map(id => ({id, name: GROUPS[id].name})),
    measures: ['cena', 'poziom', 'pojemnosc', 'dojscie', 'peron', 'auta', 'wsiadanie'],
    card: ['pojemnosc', 'dojscie'],
    pages: true,
    items: (['rail', 'tram', 'bus', 'woda'] as const).flatMap(stopsFor).map(stop),
    guides: ['stacje', 'tramwaje', 'promy']
  }
}
