import {canUse, REFUND} from '../../shared/balance.ts'
import {dirsOf, isDiagonal, type Point, tileKey} from '../../shared/geo.ts'
import {obokSkosu, razeError, roadType, scina, wlasciciel} from '../../shared/drogi.ts'
import {przekroj} from '../../shared/pasy.ts'
import {TRACK_ERRORS} from '../../shared/rail.ts'
import {coPrzecina} from '../../shared/przejazdy.ts'
import {naWiadukcie, pokladWiaduktu, polaWezla, type Wezel, zasieg} from '../../shared/wezly.ts'
import {calyKawalek, planujDroge, torWWezle, wartoscPola, type Zmiana, zerwijDroge} from '../../shared/ukladanie.ts'
import {type Game, refuse} from '../game.ts'
import type {Player} from '../types.ts'
import {autobusyNa, drutyZmienione} from '../sim/autobusy.ts'
import {wolno, zwroc} from '../zgody.ts'
import {closeCrossing, openCrossing} from './build.ts'
import {sweepOzdoby} from './ozdoby.ts'
import {pilnujPrzystankow} from './przystanki.ts'
import {type Doer, int, needLevel, needNear, tiles} from './wejscie.ts'
import {dodajWezel, usunWezel, zburzWezel} from './wezly.ts'
import {needLand, takeLand} from './ziemia.ts'

/** Ostatnia robota drogowa każdej osoby, żeby dało się ją cofnąć. Żyje do restartu serwera. */
interface Robota {
  /** Pola sprzed zmiany i po niej */
  przed: Zmiana[]
  po: Zmiana[]
  /** Ile poszło z kieszeni; przy burzeniu mniej od zera. Za cofnięcie płaci ten, kto burzył, także na cudzej ziemi. */
  koszt: number
  nowych: number
  /** Węzły i jezdnie na wiaduktach, które ta robota postawiła albo zburzyła */
  stoi?: readonly Wezel[]
  padl?: readonly Wezel[]
  do: number
}
const roboty = new WeakMap<Game, Map<number, Robota>>()
const robotyW = (g: Game): Map<number, Robota> => {
  let all = roboty.get(g)
  if (!all) roboty.set(g, (all = new Map()))
  return all
}
const COFNAC_MS = 10 * 60_000

export const stanPol = (g: Game, list: readonly Point[]): Zmiana[] => list.map(q => stan(g, q))
const stan = (g: Game, {x, y}: Point): Zmiana => ({
  x,
  y,
  road: g.world.road(x, y),
  pasy: g.world.pasy(x, y),
  surface: g.world.surface(x, y)
})

/** Drogi spod autobusu nikt nie zabierze. Odmowa musi paść, zanim ruszą pieniądze i zanim cokolwiek zniknie z mapy. */
export function pilnujAutobusow(g: Game, zmiany: readonly Zmiana[]): void {
  if (zmiany.some(z => !z.road && g.world.road(z.x, z.y) && autobusyNa(g, z.x, z.y).length)) refuse('Stoi tu autobus')
}

/** Przepisuje pola na mapę razem z przejazdami, które się przez to otwierają i zamykają */
export function wpisz(g: Game, p: Player, zmiany: readonly Zmiana[]): void {
  const w = g.world
  pilnujAutobusow(g, zmiany)
  const zerwane = zmiany.filter(z => w.road(z.x, z.y) & ~z.road)
  for (const z of zmiany) {
    if (!z.road && w.siec(z.x, z.y)) {
      w.setSiec(z.x, z.y, 0)
      drutyZmienione(g)
    }
    w.setTile('road', z.x, z.y, z.road)
    w.setTile('surface', z.x, z.y, z.road ? z.surface : 0)
    w.setPasy(z.x, z.y, z.pasy)
  }
  g.network.cut('bus', zmiany)
  for (const z of zmiany) {
    if (coPrzecina(w, z.x, z.y)) openCrossing(g, p, z)
    else closeCrossing(g, z.x, z.y)
  }
  if (zerwane.length) g.network.cut('bus', zerwane)
  g.network.joined('bus', zmiany)
  g.sendTiles(zmiany)
}

export function zapamietaj(g: Game, p: Player, r: Omit<Robota, 'po' | 'do'>): void {
  robotyW(g).set(p.id, {...r, po: stanPol(g, r.przed), do: g.time + COFNAC_MS})
}

/** Pola, którym skosy z tych pól ścinają rogi */
const scieteRogi = (zmiany: readonly Zmiana[]): Point[] =>
  zmiany.flatMap(z =>
    dirsOf(z.road)
      .filter(isDiagonal)
      .flatMap(d => obokSkosu(z.x, z.y, d))
  )

/** Nowa droga, lepsza nawierzchnia na starej albo szerszy przekrój w jej miejscu */
export function layRoad(g: Game, p: Player, path: Point[], kind: number, id = 0): void {
  const type = roadType(kind)
  if (type.id !== kind) refuse('Nie ma takiej drogi')
  needLevel(p, type)
  const profil = id ? (przekroj(id) ?? refuse('Nie ma takiej drogi')) : null
  if (profil) needLevel(p, profil)
  for (const end of [path[0]!, path.at(-1)!]) needNear(p, end.x, end.y)
  const plan = planujDroge(g.world, path, kind, id, p.id)
  if (plan.error) refuse(plan.error)
  if (plan.tunele && !canUse('tunel', p.level)) refuse(TRACK_ERRORS['brak-tuneli'])
  pilnujPrzystankow(g, plan.zmiany)
  pilnujAutobusow(g, plan.zmiany)
  const land = needLand(g, p, plan.pola)
  const przed = stanPol(g, plan.zmiany)
  g.charge(p, plan.cost + land.cost, 'tory')
  takeLand(g, p, land)
  const padl = plan.poklady.flatMap(w => g.world.spis.all.get(w.id) ?? [])
  const stoi = plan.poklady.map(w => (w.id ? w : {...w, id: g.world.newId()}))
  for (const w of padl) usunWezel(g, w)
  for (const w of stoi) dodajWezel(g, w)
  wpisz(g, p, plan.zmiany)
  sweepOzdoby(g, [...plan.pola, ...scieteRogi(plan.zmiany)])
  g.bump(p, 'drogi', plan.nowych)
  if (plan.tunele) g.bump(p, 'tunele')
  zapamietaj(g, p, {przed, koszt: plan.cost, nowych: plan.nowych, stoi, padl})
}

/** Zrywa drogę z własnej ziemi i własnych mostów. Szeroka znika plastrami, a skrzyżowanie w całości. */
export function removeRoad(g: Game, p: Player, list: Point[]): void {
  const w = g.world
  const wezel = w.spis.ziemia(list[0]!.x, list[0]!.y)
  if (wezel) return zburzWezel(g, p, wezel)
  const mine = calyKawalek(
    w,
    list.filter(q => razeError(w, p.id, q.x, q.y) === null && !w.spis.ziemia(q.x, q.y))
  )
  if (!mine.length) refuse(list[0] ? razeError(w, p.id, list[0].x, list[0].y)! : 'Tu nie ma drogi')
  needNear(p, mine[0]!.x, mine[0]!.y)
  const cudze = mine.find(q => razeError(w, p.id, q.x, q.y) !== null)
  if (cudze) refuse(razeError(w, p.id, cudze.x, cudze.y)!)
  const zwroty = new Map<number, number>()
  for (const q of mine) {
    const czyje = wlasciciel(w, q.x, q.y)
    zwroty.set(czyje, (zwroty.get(czyje) ?? 0) + wartoscPola(w, q) * REFUND)
  }
  const zmiany = zerwijDroge(w, mine)
  pilnujPrzystankow(g, zmiany)
  const przed = stanPol(g, zmiany)
  wpisz(g, p, zmiany)
  let refund = 0
  for (const [czyje, ile] of zwroty) {
    zwroc(g, p, czyje, ile, 'tory')
    refund += Math.round(ile)
  }
  zapamietaj(g, p, {przed, koszt: -refund, nowych: 0})
}

/** Czy zburzony węzeł ma dokąd wrócić */
function wroci(g: Game, padl: Wezel, stoi: readonly Wezel[]): boolean {
  const w = g.world
  if (stoi.some(s => s.id === padl.id)) return true
  if (!naWiadukcie(padl))
    return !zasieg(padl).some(q => w.spis.na(q.x, q.y).length || (w.blocked(q.x, q.y) && !w.road(q.x, q.y))) && !torWWezle(w, padl).length
  // Jezdnia wraca na ten sam wiadukt, o ile nic innego na niego nie wjechało
  const nosi = w.wiadukt(padl.x, padl.y)?.w
  if (nosi?.layer !== null) return false
  const {type, x, y, turn, n} = pokladWiaduktu(nosi, padl.kind)
  return type === padl.type && x === padl.x && y === padl.y && turn === padl.turn && n === padl.n
}

/** Cofa ostatnią robotę, jeśli nikt inny niczego tam już nie zmienił */
function undoRoad(g: Game, p: Player): void {
  const last = robotyW(g).get(p.id)
  if (!last || last.do < g.time) return refuse('Nie ma czego cofać')
  needNear(p, last.przed[0]!.x, last.przed[0]!.y)
  const w = g.world
  const inaczej = last.po.some(z => {
    const now = stan(g, z)
    return now.road !== z.road || now.pasy !== z.pasy || now.surface !== z.surface
  })
  // Skos wraca tylko tam, gdzie nikt nie zajął mu rogów, a zwykła droga tam, gdzie nikt jej rogu nie ściął
  const po = new Set(last.przed.filter(z => !z.road).map(z => tileKey(z.x, z.y)))
  const rog = ({x, y}: Point): boolean => w.blocked(x, y) || (w.road(x, y) !== 0 && !po.has(tileKey(x, y)))
  const {stoi = [], padl = []} = last
  // Rampa pustego wiaduktu nie jest przeszkodą dla jezdni, która na nią wraca
  const rampy = new Set(
    padl
      .filter(naWiadukcie)
      .flatMap(polaWezla)
      .map(q => tileKey(q.x, q.y))
  )
  const zajete = last.przed.some(
    z =>
      z.road &&
      !rampy.has(tileKey(z.x, z.y)) &&
      (w.blocked(z.x, z.y) || (w.rail(z.x, z.y) & z.road) !== 0 || (!w.road(z.x, z.y) && scina(w, z.x, z.y)))
  )
  if (inaczej || zajete || scieteRogi(last.przed).some(rog)) refuse('Ktoś już coś tu zmienił, więc cofnąć się nie da')
  // Zgoda mogła się w międzyczasie skończyć, a ziemia zmienić właściciela
  const cudze = ({x, y}: Point): boolean => {
    const czyje = wlasciciel(w, x, y)
    return czyje !== 0 && !wolno(g, p, czyje)
  }
  const zmienione = last.przed.filter((z, i) => !z.road !== !last.po[i]!.road)
  if (zmienione.some(cudze) || scieteRogi(zmienione).some(cudze)) refuse('To droga na cudzej ziemi')
  if (stoi.some(s => !w.spis.all.has(s.id))) return refuse('Nie ma czego cofać')
  if (padl.some(k => !wroci(g, k, stoi))) refuse('Ktoś już coś tu zmienił, więc cofnąć się nie da')
  pilnujPrzystankow(g, last.przed)
  pilnujAutobusow(g, last.przed)
  if (last.koszt < 0) g.charge(p, -last.koszt, 'tory')
  else g.earn(p, last.koszt, 'tory')
  for (const s of stoi) usunWezel(g, s)
  for (const k of padl) dodajWezel(g, k)
  wpisz(g, p, last.przed)
  // Droga zbudowana i cofnięta nie liczy się do celów
  if (last.nowych) g.bump(p, 'drogi', -last.nowych)
  robotyW(g).delete(p.id)
}

export const doRoads: Doer = (g, p, a) => {
  if (a.t === 'droga') layRoad(g, p, tiles(a.path), int(a.kind ?? 0), int(a.przekroj ?? 0))
  else if (a.t === 'zburz-droge') removeRoad(g, p, tiles(a.tiles))
  else if (a.t === 'cofnij-droge') undoRoad(g, p)
  else return undefined
  return {ok: true}
}
