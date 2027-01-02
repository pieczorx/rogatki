import {msg} from '../../shared/i18n/tlumacz.ts'
import {srodekPlacu, toMyto} from '../../shared/myto.ts'
import {MYTO_MAX, MYTO_NA_START, mytoZ, naTablicy, ZMIANA_MS} from '../../shared/oplaty.ts'
import {planujMyto} from '../../shared/ukladanieMyta.ts'
import {placNa, typWezla, type Wezel} from '../../shared/wezly.ts'
import {type Game, refuse} from '../game.ts'
import {cennik, kasaOf, oglosMyto, zgodzSie} from '../sim/myto.ts'
import type {Player} from '../types.ts'
import {type Doer, int, needLevel, needNear, tile} from './wejscie.ts'
import {zbudujWezel} from './wezly.ts'

const ZLA_CENA = msg('Przejazd może kosztować od zera do {ile:zl}', {ile: MYTO_MAX})

function postaw(g: Game, p: Player, x: unknown, y: unknown): number {
  const at = tile(x, y)
  const {wezel, plan} = planujMyto(g.world, at, p.id)
  if (plan.error || !wezel) return refuse(plan.error ?? 'Nie ma takiego węzła')
  needLevel(p, typWezla(wezel.type)!)
  const {x: sx, y: sy} = srodekPlacu(placNa(wezel), wezel)
  needNear(p, sx, sy)
  // `od` z przeszłości: cenę, z którą bramki stanęły, wolno od razu poprawić
  wezel.myto = {zl: MYTO_NA_START, od: g.time - ZMIANA_MS}
  return zbudujWezel(g, p, wezel, plan, 0)
}

const bramki = (g: Game, id: unknown): Wezel => {
  const w = g.world.spis.all.get(int(id))
  return w && toMyto(w) ? w : refuse('Tych bramek już tu nie ma')
}
const moje = (g: Game, p: Player, id: unknown): Wezel => {
  const w = bramki(g, id)
  return w.owner === p.id ? w : refuse('Cenę ustala właściciel bramek')
}

function ustaw(g: Game, w: Wezel, ile: unknown, placaZnajomi: boolean): void {
  const zl = mytoZ(ile) ?? refuse(ZLA_CENA)
  const m = cennik(g, w)
  if (zl !== m.zl) {
    const czeka = m.od + ZMIANA_MS - g.time
    if (czeka > 0) refuse(msg('Cenę można zmienić raz na kilka minut. Następny raz za {n} min.', {n: Math.ceil(czeka / 60_000)}))
    Object.assign(m, {bylo: m.zl, zl, od: g.time})
  }
  if (placaZnajomi) m.znajomi = true
  else delete m.znajomi
  oglosMyto(g, w)
}

/** Bramki na autostradzie: budowa, cennik i zgoda kierowcy. Rozbiera się je tak samo jak każdy węzeł. */
export const doMyto: Doer = (g, p, a) => {
  switch (a.t) {
    case 'myto':
      return {ok: true, id: postaw(g, p, a.x, a.y)}
    case 'myto-cena':
      ustaw(g, moje(g, p, a.id), a.zl, a.znajomi === true)
      return {ok: true}
    case 'myto-kasa':
      return {ok: true, kasa: {...kasaOf(g, moje(g, p, a.id))}}
    case 'myto-zgoda': {
      const w = bramki(g, a.id)
      const zl = mytoZ(a.zl) ?? refuse(ZLA_CENA)
      // Zgoda dotyczy kwoty, którą ktoś miał przed oczami, a nie tej, która pojawiła się w międzyczasie
      if (!naTablicy(cennik(g, w), zl, g.time)) refuse(msg('Cena właśnie się zmieniła: {ile:zl}', {ile: cennik(g, w).zl}))
      zgodzSie(g, p, w, zl)
      return {ok: true}
    }
    default:
      return undefined
  }
}
