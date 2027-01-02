import {statekType} from '../../shared/catalog/statki.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Statek} from '../types.ts'
import {ruchOf} from './ruchwodny.ts'

// „Odpływaj”: kto stoi na pokładzie promu, może poprosić kapitana, żeby nie czekał na resztę kolejki. Prośba tylko skraca
// postój, nigdy go nie wydłuża i nie zmienia trasy, więc cudzej linii nie da się nią zatrzymać ani wygonić z przystani.

/** Rampa musi opaść, a furta się otworzyć, choćby pasażer bardzo się spieszył */
const RAMPA_MS = 3200
const FURTA_MS = 1800
/** Obcy pasażerowie poganiają jeden statek najwyżej raz na tyle, żeby na brzegu zdążył wsiąść też ktoś inny */
const ODDECH_MS = 75_000
/** Gdy nie ma jak odbić, kapitan próbuje znowu co tyle */
const PROBA_MS = 600

interface Postoj {
  od: number
  /** Kiedy kapitan ma znowu spróbować; brak = nikt go nie pogania */
  ruszaj?: number
}
const postoje = new WeakMap<Statek, Postoj>()
const poganiany = new WeakMap<Statek, number>()

/** Statek właśnie stanął w przystani: poprzednia prośba jest już spełniona */
export const przycumowal = (g: Game, s: Statek): void => void postoje.set(s, {od: g.time})

/** Czy kapitan ma teraz odbić, choć normalnie jeszcze by czekał */
export function ponaglony(g: Game, s: Statek): boolean {
  const p = postoje.get(s)
  if (p?.ruszaj === undefined || g.time < p.ruszaj) return false
  p.ruszaj = g.time + PROBA_MS
  return true
}

export function odplywaj(g: Game, p: Player, id: number): void {
  const s = g.world.statki.get(id) ?? refuse('Nie ma takiego statku')
  if (p.statek !== s.id && p.id !== s.owner) refuse('Kapitan słucha tylko tych, którzy są na pokładzie')
  const k = ruchOf(g).kursy.get(s.id)
  const t = s.kurs
  if (!k || t?.driver?.kind !== 'maszynista') return refuse('Ten statek nie ma kapitana')
  if (k.rejs || k.przy === null) refuse('Już płyniemy!')
  // Gdy nie ma dokąd popłynąć, pośpiech nic nie da, a powód kapitan zna
  if (t.status === 'bocznica' || t.status === 'brak-trasy')
    refuse(g.track.trip(t).powod?.text ?? 'Kapitan nie ma teraz dokąd płynąć')
  if (p.id !== s.owner) {
    if (g.time < (poganiany.get(s) ?? -Infinity) + ODDECH_MS) refuse('Kapitan dopiero co kogoś posłuchał. Zaraz i tak odbija.')
    poganiany.set(s, g.time)
  }
  let postoj = postoje.get(s)
  if (!postoj) postoje.set(s, (postoj = {od: g.time}))
  postoj.ruszaj ??= Math.max(g.time, postoj.od + (statekType(s.type).auta ? RAMPA_MS : FURTA_MS))
}