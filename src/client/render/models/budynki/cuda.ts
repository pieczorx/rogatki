import type {Shape} from '../../kit.ts'
import * as francja from './cuda/francja.ts'
import * as poludnie from './cuda/poludnie.ts'
import * as polnoc from './cuda/polnoc.ts'
import * as polska from './cuda/polska.ts'
import * as polska2 from './cuda/polska2.ts'
import * as srodek from './cuda/srodek.ts'
import {drzazga, duzybenek, korniszon, okolondynu, stolhendz} from './cuda/wyspy.ts'

/** Słynne budowle Europy. Nazwa funkcji to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0). */
export const MODELE_CUDA: Record<string, (seed: number) => Shape> = {
  ...francja,
  ...poludnie,
  ...polnoc,
  ...polska,
  ...polska2,
  ...srodek,
  drzazga,
  duzybenek,
  korniszon,
  okolondynu,
  stolhendz
}
