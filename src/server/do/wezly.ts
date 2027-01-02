import {REFUND} from '../../shared/balance.ts'
import {chunkAt} from '../../shared/geo.ts'
import {PRZEKROJE} from '../../shared/pasy.ts'
import {toMyto} from '../../shared/myto.ts'
import {type PlanWezla, planujWezel, zerwijWezel} from '../../shared/ukladanie.ts'
import {zerwijMyto} from '../../shared/ukladanieMyta.ts'
import {cenaWezla, ESTAKADA, naWiadukcie, polaWezla, przekrojWezla, szkicNaMapie, typWezla, type Wezel, zasieg} from '../../shared/wezly.ts'
import type {Wiadukt} from '../../shared/wiadukty.ts'
import {type Game, refuse} from '../game.ts'
import {wezelInfo} from '../sim/myto.ts'
import type {Player} from '../types.ts'
import {wolno, zwroc} from '../zgody.ts'
import {pilnujAutobusow, stanPol, wpisz, zapamietaj} from './drogi.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {pilnujPrzystankow} from './przystanki.ts'
import {type Doer, int, needLevel, needNear, text, tile} from './wejscie.ts'
import {zajmij} from './wiadukty.ts'
import {needLand, takeLand} from './ziemia.ts'

const kawalki = (w: Wezel): Set<number> => new Set(zasieg(w).map(q => chunkAt(q.x, q.y)))

/** Wiadukt, na którym leży ta jezdnia */
const podJezdnia = (g: Game, w: Wezel): Wiadukt | undefined => (naWiadukcie(w) ? g.world.wiadukt(w.x, w.y)?.w : undefined)

/** Stawia obiekt na mapie i pokazuje go okolicy; pola drogi wpisuje osobno `wpisz` */
export function dodajWezel(g: Game, w: Wezel): void {
  const nosi = podJezdnia(g, w)
  if (nosi) zajmij(g, nosi, 'droga')
  g.world.addWezel(w)
  for (const key of kawalki(w)) g.out.chunk(key, 'wezel', wezelInfo(w))
}

export function usunWezel(g: Game, w: Wezel): void {
  g.world.removeWezel(w)
  for (const key of kawalki(w)) g.out.chunk(key, 'bez-wezla', w.id)
  const nosi = podJezdnia(g, w)
  if (nosi) zajmij(g, nosi, null)
}

export function postawWezel(g: Game, p: Player, w: Wezel): number {
  const type = typWezla(w.type) ?? refuse('Nie ma takiego węzła')
  // Bramki mają własną czynność, która pilnuje, czyja to droga i czy jest prosta
  if (toMyto(w)) refuse('Nie ma takiego węzła')
  needLevel(p, type)
  if (type.id === 'estakada') {
    if (w.n < ESTAKADA.min || w.n > ESTAKADA.max) refuse('Taka estakada się nie utrzyma')
    const profil = przekrojWezla(w.przekroj) ?? refuse('Nie ma takiej drogi')
    needLevel(p, profil)
    // Torowisko na estakadzie byłoby ozdobą: tor nie umie wjechać na górę
    if (profil.srodek === 'torowisko') refuse('Tramwaj na estakadę nie wjedzie')
  }
  const s = szkicNaMapie(w)
  needNear(p, w.x + s.w / 2, w.y + s.h / 2)
  const plan = planujWezel(g.world, w, p.id)
  if (plan.error) refuse(plan.error)
  return zbudujWezel(g, p, w, plan, polaWezla(w).length)
}

/** Buduje to, co wyszło z planu; `nowych` to pola drogi, których tu dotąd nie było */
export function zbudujWezel(g: Game, p: Player, w: Wezel, plan: PlanWezla, nowych: number): number {
  pilnujPrzystankow(g, plan.zmiany)
  pilnujAutobusow(g, plan.zmiany)
  const land = needLand(g, p, plan.pola)
  const przed = stanPol(g, plan.zmiany)
  g.charge(p, plan.cost + land.cost, 'tory')
  takeLand(g, p, land)
  w.id = g.world.newId()
  // Obiekt musi być pierwszy: bez niego klient nie wiedziałby, co narysować na tych polach
  dodajWezel(g, w)
  wpisz(g, p, plan.zmiany)
  sweepOzdoby(g, polaWezla(w))
  if (nowych) g.bump(p, 'drogi', nowych)
  g.experience(p, 10 + plan.cost / 400, 'budowa')
  zapamietaj(g, p, {przed, koszt: plan.cost, nowych, stoi: [w]})
  return w.id
}

export function zburzWezel(g: Game, p: Player, w: Wezel): void {
  if (!wolno(g, p, w.owner)) refuse(naWiadukcie(w) ? 'To cudzy wiadukt' : 'To nie twój węzeł')
  const s = szkicNaMapie(w)
  needNear(p, w.x + s.w / 2, w.y + s.h / 2)
  const zmiany = (toMyto(w) ? zerwijMyto : zerwijWezel)(g.world, w)
  pilnujPrzystankow(g, zmiany)
  pilnujAutobusow(g, zmiany)
  const przed = stanPol(g, zmiany)
  const zwrot = Math.round(cenaWezla(w) * REFUND)
  usunWezel(g, w)
  wpisz(g, p, zmiany)
  zwroc(g, p, w.owner, zwrot, 'tory')
  zapamietaj(g, p, {przed, koszt: -zwrot, nowych: 0, padl: [w]})
}

export const doWezly: Doer = (g, p, a) => {
  if (a.t === 'wezel') {
    const at = tile(a.x, a.y)
    const przekroj = int(a.przekroj ?? 0)
    if (przekroj < 0 || przekroj > PRZEKROJE.length) refuse('Nie ma takiej drogi')
    const w = {id: 0, type: text(a.type), ...at, turn: int(a.turn) & 3, n: int(a.n ?? 0), przekroj, kind: int(a.kind), owner: p.id}
    return {ok: true, id: postawWezel(g, p, w)}
  }
  if (a.t === 'zburz-wezel') {
    zburzWezel(g, p, g.world.spis.all.get(int(a.id)) ?? refuse('Nie ma takiego węzła'))
    return {ok: true}
  }
  return undefined
}
