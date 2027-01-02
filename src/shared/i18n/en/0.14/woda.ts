import type {Dict} from '../../tlumacz.ts'

/** Statki, promy, mosty zwodzone i autobusy */
export default {
  // --- Dlaczego statek nie przepłynie ---
  '{n} pola': '{n} tiles',
  'Za wąski most: {most} ma przejście na {a}, a ten statek potrzebuje {b}.':
    'The bridge is too narrow: {most} leaves a gap of {a}, and this ship needs {b}.',
  'Za niski most: {most} wisi {a} nad wodą, a ten statek ma {b}.':
    'The bridge is too low: {most} hangs {a} above the water, and this ship is {b} tall.',
  'Za ciasno przy moście: {most}.': 'Not enough room around the bridge: {most}.',
  'Za nisko. Ten statek nie przepłynie pod tym, co wisi tu nad wodą.': 'Too low. This ship will not fit under what hangs over the water here.',
  'Za wąski most: przejście ma {a}, a {co} {b}': 'Narrow bridge: the gap is {a}, and {co} needs {b}',
  'Przystań {stacja} jest za płytka: woda ma {a} m, a ten statek potrzebuje {b} m.':
    '{stacja} is too shallow: the water is {a} m deep, and this ship needs {b} m.',
  'Przystań {stacja} jest za ciasna: ten statek ma {n} {n|pole|pola|pól} długości.':
    '{stacja} is too tight: this ship is {n} {n|tile|tiles} long.'
} satisfies Dict
