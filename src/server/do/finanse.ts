import {pustaKsiega} from '../sim/ksiega.ts'
import type {Doer} from './wejscie.ts'

/** Księga jedzie w całości, ale tylko na żądanie otwartego panelu */
export const doFinanse: Doer = (g, p, a) => {
  if (a.t !== 'finanse') return undefined
  const ksiega = p.ksiega ?? pustaKsiega()
  if (!ksiega.zKim) return {ok: true, finanse: ksiega}
  const zKim = Object.fromEntries(Object.entries(ksiega.zKim).map(([id, z]) => [id, {...z, kto: g.nameOf(Number(id))}]))
  return {ok: true, finanse: {...ksiega, zKim}}
}
