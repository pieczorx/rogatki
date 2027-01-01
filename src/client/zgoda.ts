import {reactive} from 'vue'
import type {SposobZgody} from '../shared/analityka.ts'
import {gpc, statystyki, zapiszDecyzje} from '../strona/klient/analityka.ts'
import {pozwala} from '../strona/reklamy.ts'
import type {OReklamach} from '../strona/zgoda.ts'
import {odpowiedz, reklama, wydawca} from './reklamy.ts'

/** Zgoda w grze: ta sama odpowiedź co na stronach. Pyta o nią ekran startowy, a zmienia się ją w ustawieniach. */
export const zgoda = reactive({statystyki: statystyki(), gpc: gpc()})

export const oReklamach = (): OReklamach =>
  wydawca() === null || reklama.zgoda === 'brak' ? null : reklama.zgoda === null ? 'pytaj' : 'znane'

/** Czy jest jeszcze o co zapytać. Przeglądarka z sygnałem GPC odpowiedziała już sama. */
export const pytaOZgode = (): boolean => !zgoda.gpc && (zgoda.statystyki === null || oReklamach() === 'pytaj')

/** `reklamy` bez wartości znaczy, że to pytanie ich nie dotyczyło */
export function zapisz(tak: boolean, reklamy: boolean | undefined, jak: SposobZgody): void {
  const cofa = zgoda.statystyki === true && !tak
  zapiszDecyzje({statystyki: tak, ...(reklamy !== undefined && {reklamy}), jak: cofa ? 'cofniecie' : jak})
  zgoda.statystyki = statystyki()
  // Zgoda na reklamy otwiera grę od nowa, więc idzie ostatnia i tylko wtedy, gdy coś zmienia
  if (reklamy !== undefined && (reklama.zgoda === null || reklamy !== pozwala(reklama.zgoda))) odpowiedz(reklamy)
}
