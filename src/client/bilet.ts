import {naBilet, type Polka} from '../shared/bilet.ts'
import type {MojBilet} from '../shared/moj-bilet.ts'
import {zglos} from '../strona/klient/analityka.ts'
import {openPanel, ui} from './state.ts'
import {uslugi} from './uslugi.ts'

/**
 * Bilet miesięczny po stronie gracza. Tylko ten plik pyta, czy coś jest na bilet: gdy serwer nie ma kasy albo logowania,
 * `uslugi.bilet` jest fałszem i w całej grze nie ma ani kłódek, ani przycisków. Kupowanie jest w `bilet-zakup.ts`.
 */

/** Od tego poziomu gra sama wspomina o bilecie. Wcześniej jest tylko znaczek przy rzeczy, bo do pierwszej i tak daleko. */
const MOWI_OD = 15

export const saBilety = (): boolean => uslugi.bilet
export const mojBilet = (): MojBilet | null => (uslugi.bilet ? (ui.me?.bilet ?? null) : null)
/** Rzecz z listy: stoi przy niej znaczek */
export const zBiletem = (polka: Polka, id: string): boolean => uslugi.bilet && naBilet(polka, id)
/** Rzecz z listy, a biletu nie ma, więc serwer jej nie sprzeda */
export const bezBiletu = (polka: Polka, id: string): boolean => zBiletem(polka, id) && !mojBilet()
export const mowiOBilecie = (): boolean => uslugi.bilet && (!!ui.me?.bilet || (ui.me?.level ?? 1) >= MOWI_OD)
/** Tam, gdzie zwykle stoi cena, stoi droga do biletu. Komuś z niskim poziomem wystarczy zwykła kłódka z poziomem. */
export const zamiastCeny = (polka: Polka, id: string): boolean => bezBiletu(polka, id) && mowiOBilecie()

export const oBilecie = (): void => openPanel({kind: 'bilet'})
/** To samo prosto od rzeczy, której bez biletu się nie kupi: kto zgodził się na statystyki, mówi tym, co go skusiło */
export function oBilecieZ(rzecz: string): void {
  zglos('klik', {co: 'Zobacz bilet', cel: `bilet:${rzecz}`})
  oBilecie()
}
