import {nacisnij, porzuc, wez} from '../sim/misje.ts'
import {type Doer, int} from './wejscie.ts'

export const doMisje: Doer = (g, p, a) => {
  switch (a.t) {
    case 'wez-misje':
      wez(g, p, int(a.id))
      return {ok: true}
    case 'porzuc-misje':
      porzuc(g, p, int(a.id))
      return {ok: true}
    case 'misja-krok':
      nacisnij(g, p, int(a.id))
      return {ok: true}
    default:
      return undefined
  }
}
