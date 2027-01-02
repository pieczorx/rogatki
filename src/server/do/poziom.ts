import {poziomOf} from '../sim/rady.ts'
import type {Doer} from './wejscie.ts'

/** Skąd są punkty i jak mieć ich więcej; liczy się tylko wtedy, gdy ktoś ma ten ekran otwarty */
export const doPoziom: Doer = (g, p, a) => (a.t === 'poziom' ? {ok: true, poziom: poziomOf(g, p)} : undefined)
