import {BALE} from './bale.ts'
import {BAMBUS} from './bambus.ts'
import {BIZUTERIA} from './bizuteria.ts'
import {BOROWIKI} from './borowiki.ts'
import {BURSZTYN} from './bursztyn.ts'
import {CEGLY} from './cegly.ts'
import {DESKI} from './deski.ts'
import {DREWNO} from './drewno.ts'
import {DYNIE} from './dynie.ts'
import {FUTRA} from './futra.ts'
import {HERBATA} from './herbata.ts'
import {JAGODY} from './jagody.ts'
import {KAKAO} from './kakao.ts'
import {KAWA} from './kawa.ts'
import {KOKOSY} from './kokosy.ts'
import {LAWENDA} from './lawenda.ts'
import {LOD} from './lod.ts'
import {MARMUR} from './marmur.ts'
import {MASZYNY} from './maszyny.ts'
import {MEBLE} from './meble.ts'
import {MIOD} from './miod.ts'
import {OBSYDIAN} from './obsydian.ts'
import {PALIWO} from './paliwo.ts'
import {PAPRYKARZ} from './paprykarz.ts'
import {PIEROGI} from './pierogi.ts'
import type {Projekty} from './projekt.ts'
import {ROPA} from './ropa.ts'
import {RUDA} from './ruda.ts'
import {RYBY} from './ryby.ts'
import {SLONECZNIK} from './slonecznik.ts'
import {SOL} from './sol.ts'
import {STAL} from './stal.ts'
import {SZKLO} from './szklo.ts'
import {WEGIEL} from './wegiel.ts'
import {WRZOS} from './wrzos.ts'
import {ZBOZE} from './zboze.ts'
import {ZURAWINA} from './zurawina.ts'

/** Wagony pod jeden towar: po jednym pliku na towar, a w nim wszystkie jego wagony */
export const PROJEKTY: Projekty = {
  ...WEGIEL,
  ...DREWNO,
  ...RUDA,
  ...ZBOZE,
  ...BURSZTYN,
  ...MEBLE,
  ...STAL,
  ...PIEROGI,
  ...BIZUTERIA,
  ...DESKI,
  ...CEGLY,
  ...MASZYNY,
  ...ROPA,
  ...PALIWO,
  ...RYBY,
  ...PAPRYKARZ,
  ...MIOD,
  ...BOROWIKI,
  ...JAGODY,
  ...ZURAWINA,
  ...WRZOS,
  ...LAWENDA,
  ...SLONECZNIK,
  ...KAWA,
  ...SZKLO,
  ...MARMUR,
  ...FUTRA,
  ...BALE,
  ...LOD,
  ...KAKAO,
  ...BAMBUS,
  ...HERBATA,
  ...OBSYDIAN,
  ...SOL,
  ...KOKOSY,
  ...DYNIE
}
