import {DZIALY_SEKRETOW, type DzialSekretow, SEKRET_IDS, type SekretId, sekretOf} from '../../../shared/sekrety/index.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'

/** Działy, w których coś jest, po kolei ze strony dziennika */
export const DZIALY = (Object.keys(DZIALY_SEKRETOW) as DzialSekretow[])
  .map(id => ({id, nazwa: DZIALY_SEKRETOW[id], sekrety: SEKRET_IDS.filter(s => sekretOf(s).dzial === id)}))
  .filter(d => d.sekrety.length)

/** „17 ze 100”, ale „17 z 99”: sto i sto dwadzieścia wymawia się od „st” */
export const ileZIlu = (n: number, z: number): string => (z >= 100 && z < 200 ? tr('{n} ze {z}', {n, z}) : tr('{n} z {z}', {n, z}))

export const odkryteW = (dzial: readonly SekretId[], mam: ReadonlySet<SekretId>): number => dzial.filter(id => mam.has(id)).length
