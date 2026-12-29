import {expect, it} from 'vitest'
import {TOWN_RANKS} from '../src/shared/balance.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {BRIDGE_LIST} from '../src/shared/catalog/mosty.ts'
import {UPGRADES} from '../src/shared/catalog/upgrades.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {WIADUKT_LIST} from '../src/shared/catalog/wiadukty.ts'
import {GEARS} from '../src/shared/characters.ts'
import {ROADS} from '../src/shared/drogi.ts'
import budynki from '../src/shared/i18n/en/budynki.ts'
import en from '../src/shared/i18n/en/index.ts'
import pojazdy from '../src/shared/i18n/en/pojazdy.ts'
import publiczne from '../src/shared/i18n/en/publiczne.ts'
import tory from '../src/shared/i18n/en/tory.ts'
import uslugi from '../src/shared/i18n/en/uslugi.ts'
import type {Dict} from '../src/shared/i18n/tlumacz.ts'
import {FUELS} from '../src/shared/jazda.ts'

/** Port ma własny słownik, en/flota.ts, i własny test */
const BUILDINGS = BUILDING_LIST.filter(b => b.shelf !== 'port')

const names = (list: readonly {name: string}[]): string[] => list.map(x => x.name)
const jokes = (list: readonly {joke: string}[]): string[] => list.map(x => x.joke)
const given = (texts: readonly (string | undefined)[]): string[] => texts.filter(t => t !== undefined)

/** Nowsze części gry trzymają swoje wpisy we własnych plikach */
const wszystko: Dict = en
/** Nazwy, które stoją obok siebie w jednym spisie, więc muszą się od siebie różnić */
const VEHICLE_NAMES = [names(VEHICLE_LIST), names(AUTO_LIST), names(UPGRADES), names(Object.values(GEARS)), names(Object.values(FUELS))]
const BUILDING_NAMES = [names(BUILDINGS), names(BRIDGE_LIST), names(ROADS), TOWN_RANKS.map(([, rank]) => rank)]

/** `more` to słowniki, w których obok katalogu leżą też napisy z paneli i z serwera, więc nie pyta się tam o zbędne */
const PARTS: readonly {dict: Dict; more?: Dict; lists: string[][]; rest: string[]}[] = [
  {
    dict: pojazdy,
    lists: VEHICLE_NAMES,
    rest: [
      ...jokes([...VEHICLE_LIST, ...AUTO_LIST, ...UPGRADES]),
      ...given(VEHICLE_LIST.flatMap(v => [v.model, v.city])),
      ...UPGRADES.map(u => u.what),
      ...Object.values(FUELS).map(f => f.verb)
    ]
  },
  {
    dict: budynki,
    more: publiczne,
    lists: BUILDING_NAMES,
    rest: [...jokes([...BUILDINGS, ...BRIDGE_LIST, ...ROADS]), ...given([...BUILDINGS, ...BRIDGE_LIST].map(b => b.real))]
  },
  {dict: {}, more: tory, lists: [names(WIADUKT_LIST)], rest: [...jokes(WIADUKT_LIST), ...given(WIADUKT_LIST.map(w => w.real))]}
]

it('każdy napis z katalogów ma angielski wpis i żaden wpis nie jest zbędny', () => {
  for (const {dict, lists, rest} of PARTS) {
    const wanted = new Set([...lists.flat(), ...rest])
    expect([...wanted].filter(text => !wszystko[text]?.trim())).toEqual([])
    expect(Object.keys(dict).filter(key => !wanted.has(key))).toEqual([])
  }
})

it('angielskie nazwy w jednym spisie się nie powtarzają', () => {
  for (const {lists} of PARTS) {
    for (const list of lists) {
      const polish = [...new Set(list)]
      const english = polish.map(name => wszystko[name]!.toLowerCase())
      expect(polish.filter((_, i) => english.indexOf(english[i]!) !== i)).toEqual([])
    }
  }
})

it('polskie litery zostają tylko w nazwach własnych', () => {
  const PROPER =
    /Łódź|Kraków|Gdańsk|Poznań|Wrocław|Toruń|Częstochowa|Gorzów Wielkopolski|Grudziądz|Elbląg|Mińsk|Świebodzin|Świętokrzyski|Kościuszko|Stańczyki/g
  for (const {dict, more} of [...PARTS, {dict: uslugi, more: undefined}]) {
    for (const [key, text] of Object.entries({...dict, ...more})) expect(text.replaceAll(PROPER, ''), key).not.toMatch(/[ąćęłńóśźż]/i)
  }
})
