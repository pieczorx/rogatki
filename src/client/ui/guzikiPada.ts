import {ref} from 'vue'
import {pad} from '../input/pad.ts'

/** Na padzie Xboxa „X” to kwadrat, więc krzyżyk PlayStation na przycisku wysyłał gracza pod zły palec */
const XBOX: Readonly<Record<string, string>> = {
  krzyzyk: 'A',
  kolko: 'B',
  '×': 'A',
  '○': 'B',
  '□': 'X',
  '△': 'Y',
  L1: 'LB',
  R1: 'RB',
  L2: 'LT',
  R2: 'RT',
  R3: 'RS',
  Create: 'View',
  Options: 'Menu'
}

/** Czy ostatnio podłączony pad ma znaczki PlayStation */
export const sony = ref(true)
pad.on('polaczono', p => (sony.value = p.model !== 'inny'))

export const guzik = (znak: string): string => (sony.value ? znak : (XBOX[znak] ?? znak))
