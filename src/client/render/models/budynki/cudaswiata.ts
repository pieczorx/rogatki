import type {Shape} from '../../kit.ts'
import {bialyDom, chichen, holilodz, luk, machu, rio, rushmore, wegas, wolnosc} from './cudaswiata/ameryki.ts'
import {angkor, himeji, merlion, mur, niebo, pagoda, tadz, torii, zakazane} from './cudaswiata/azja.ts'
import {abuSimbel, burdzBarak, burdzHalina, faros, hagia, petra, piramidy, sfinks, zajid} from './cudaswiata/bliskiwschod.ts'
import {donice, moai, opera, pierog, pranie} from './cudaswiata/reszta.ts'
import {cenowa, empir, kanton, krajzler, marina, perla, petronas, szpilka, tajpej, tokio} from './cudaswiata/wieze.ts'

/** Słynne budowle reszty świata. Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_CUDASWIATA: Record<string, (seed: number) => Shape> = {
  'burdz-halina': burdzHalina,
  'burdz-barak': burdzBarak,
  piramidy,
  sfinks,
  petra,
  'abu-simbel': abuSimbel,
  hagia,
  zajid,
  faros,
  tadz,
  mur,
  zakazane,
  'swiatynia-nieba': niebo,
  angkor,
  torii,
  pagoda,
  himeji,
  merlion,
  petronas,
  tajpej,
  marina,
  tokio,
  perla,
  kanton,
  wolnosc,
  empir,
  krajzler,
  'bialy-dom': bialyDom,
  szpilka,
  cenowa,
  luk,
  rushmore,
  wegas,
  holilodz,
  rio,
  machu,
  chichen,
  opera,
  moai,
  pierog,
  donice,
  pranie
}
