import {pustaKsiega} from '../sim/ksiega.ts'
import type {Doer} from './wejscie.ts'

/** Księga jedzie w całości, ale tylko na żądanie otwartego panelu */
export const doFinanse: Doer = (_, p, a) => (a.t === 'finanse' ? {ok: true, finanse: p.ksiega ?? pustaKsiega()} : undefined)
