import {ANIMAL_IDS, FUR_COUNT, type GlassesId, type HatId, type OutfitId} from '../../shared/characters.ts'
import {msg, type Msg} from '../../shared/i18n/tlumacz.ts'
import type {Postac} from '../../shared/misje.ts'
import {hash} from '../../shared/random.ts'

/**
 * Kto prosi o pomoc. Imię i futro wynikają z miejsca, więc pod tym samym domem każdy spotka tę samą osobę,
 * a czapkę daje zawód.
 */

const PANIE = [
  'Halina',
  'Grażyna',
  'Krystyna',
  'Danuta',
  'Jadwiga',
  'Wiesława',
  'Bożena',
  'Irena',
  'Genowefa',
  'Teresa',
  'Lucyna',
  'Helena',
  'Zofia',
  'Stanisława'
]
const PANOWIE = [
  'Zenon',
  'Mietek',
  'Bogdan',
  'Czesław',
  'Ryszard',
  'Stefan',
  'Janusz',
  'Edek',
  'Zdzisław',
  'Waldek',
  'Kazik',
  'Leszek',
  'Henryk',
  'Marian'
]

interface Rola {
  nazwa: Msg
  pani?: true
  hat?: HatId
  glasses?: GlassesId
  outfit?: OutfitId
}

export const ROLE = {
  babcia: {nazwa: msg('babcia'), pani: true, glasses: 'babcia', outfit: 'sweter'},
  dziadek: {nazwa: msg('dziadek'), hat: 'kaszkiet', glasses: 'babcia'},
  sasiadka: {nazwa: msg('sąsiadka'), pani: true, hat: 'beret'},
  sasiad: {nazwa: msg('sąsiad'), hat: 'bejsbolowka', outfit: 'dres'},
  soltys: {nazwa: msg('sołtys'), hat: 'cylinder', outfit: 'garnitur'},
  kucharz: {nazwa: msg('kucharz'), hat: 'kucharz'},
  gospodyni: {nazwa: msg('gospodyni'), pani: true, hat: 'garnek'},
  gospodarz: {nazwa: msg('gospodarz'), hat: 'slomkowy'},
  listonoszka: {nazwa: msg('listonoszka'), pani: true, hat: 'konduktor', outfit: 'plecak'},
  zawiadowca: {nazwa: msg('zawiadowca'), hat: 'konduktor', outfit: 'mundur'},
  drozniczka: {nazwa: msg('dróżniczka'), pani: true, hat: 'kask', outfit: 'kamizelka'},
  kontroler: {nazwa: msg('kontroler'), hat: 'konduktor', glasses: 'sloneczne', outfit: 'garnitur'},
  wedkarz: {nazwa: msg('wędkarz'), hat: 'slomkowy', outfit: 'kapok'},
  lesniczy: {nazwa: msg('leśniczy'), hat: 'goralski', outfit: 'plecak'},
  turystka: {nazwa: msg('turystka'), pani: true, hat: 'bejsbolowka', glasses: 'sloneczne', outfit: 'plecak'},
  trenerka: {nazwa: msg('trenerka'), pani: true, hat: 'smiglo', outfit: 'dres'},
  profesor: {nazwa: msg('profesor'), glasses: 'monokl', outfit: 'muszka'},
  artystka: {nazwa: msg('artystka'), pani: true, hat: 'beret', glasses: 'serca', outfit: 'ponczo'},
  muzyk: {nazwa: msg('muzyk'), glasses: 'gwiazdy', outfit: 'lancuch'},
  geolozka: {nazwa: msg('geolożka'), pani: true, hat: 'czako', outfit: 'kamizelka'},
  astronom: {nazwa: msg('astronom'), glasses: 'drzemka', outfit: 'pizama'},
  narzeczony: {nazwa: msg('narzeczony'), outfit: 'muszka'},
  detektyw: {nazwa: msg('detektyw'), hat: 'kaszkiet', glasses: 'monokl'},
  instruktor: {nazwa: msg('instruktor'), hat: 'pacholek', glasses: 'lotnik', outfit: 'kamizelka'},
  kurierka: {nazwa: msg('kurierka'), pani: true, hat: 'kask', glasses: 'lotnik', outfit: 'plecak'},
  pszczelarz: {nazwa: msg('pszczelarz'), outfit: 'pszczola'},
  dziennikarka: {nazwa: msg('dziennikarka'), pani: true, hat: 'kaszkiet', outfit: 'szalik'},
  majster: {nazwa: msg('majster'), hat: 'kask', outfit: 'maszynista'},
  kapitan: {nazwa: msg('kapitan'), hat: 'czako', glasses: 'opaska', outfit: 'kapok'},
  bobr: {nazwa: msg('bóbr'), hat: 'kask', glasses: 'sloneczne'}
} as const satisfies Record<string, Rola>
export type RolaId = keyof typeof ROLE

export function postac(rola: RolaId, x: number, y: number): Postac {
  const r: Rola = ROLE[rola]
  const h = hash(Math.floor(x), Math.floor(y), 0x3a5)
  const names = r.pani ? PANIE : PANOWIE
  return {
    name: names[h % names.length]!,
    rola: r.nazwa,
    look: {
      animal: rola === 'bobr' ? 'bobr' : ANIMAL_IDS[(h >>> 5) % ANIMAL_IDS.length]!,
      fur: (h >>> 10) % FUR_COUNT,
      hat: r.hat ?? 'brak',
      glasses: r.glasses ?? 'brak',
      outfit: r.outfit ?? 'brak'
    },
    x,
    y
  }
}
