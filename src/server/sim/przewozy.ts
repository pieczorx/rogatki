import type {Goods} from '../../shared/catalog/types.ts'
import {chunkAt} from '../../shared/geo.ts'
import type {ChunkInfo} from '../../shared/protocol.ts'
import type {Znaki} from '../../shared/surowce.ts'
import {czasDrogi, type PrzewozInfo, type Ruszyl} from '../../shared/transport.ts'
import type {Game} from '../game.ts'
import type {Tasma} from '../types.ts'

/**
 * Towar, który właśnie ktoś niesie albo wiezie taśma. Serwer zna tylko chwilę wyjścia i chwilę dojścia, a całą drogę rysuje
 * klient. Nic stąd nie trafia do bazy: przed wyłączeniem serwera wszystko dochodzi na miejsce (`sim/transport.ts`).
 */

export interface Ladunek {
  przewoz: number
  /** Numery budynków albo przystanków na końcach */
  z: number
  do: number
  /** Kto za to odpowiada: do niego wraca towar, gdy nie ma go już gdzie oddać */
  owner: number
  goods: Goods
  n: number
  znaki: Znaki
  /** Pola, które towar miał już za sobą, gdy tylko przesiada się między rampami */
  przejechal: number
  t0: number
  at: number
}

interface Ruch {
  przewozy: Map<number, PrzewozInfo>
  /** Kawałek, w którym trasa się zaczyna -> trasy */
  tu: Map<number, Set<number>>
  wDrodze: Set<Ladunek>
  /** Miejsce i towar -> ile sztuk już tam idzie: bez tego dziesięciu tragarzy niosłoby to samo na ostatnie wolne miejsce */
  dokad: Map<string, number>
  ruszyly: Map<number, Ruszyl[]>
}

const ruchy = new WeakMap<Game, Ruch>()
function ruchOf(g: Game): Ruch {
  let r = ruchy.get(g)
  if (!r) ruchy.set(g, (r = {przewozy: new Map(), tu: new Map(), wDrodze: new Set(), dokad: new Map(), ruszyly: new Map()}))
  return r
}

const kawalek = ({droga}: PrzewozInfo): number => chunkAt(droga[0]!, droga[1]!)

/** Pokazuje okolicy trasę. Gdy biegnie inaczej niż przed chwilą, klient zaczyna ją od nowa. */
export function pokazPrzewoz(g: Game, p: PrzewozInfo): void {
  const r = ruchOf(g)
  const stary = r.przewozy.get(p.id)
  if (stary && stary.droga.length === p.droga.length && stary.droga.every((v, i) => v === p.droga[i])) return
  if (stary) schowajPrzewoz(g, p.id)
  r.przewozy.set(p.id, p)
  const key = kawalek(p)
  const tu = r.tu.get(key)
  if (tu) tu.add(p.id)
  else r.tu.set(key, new Set([p.id]))
  g.out.chunk(key, 'przewoz', p)
}

export function schowajPrzewoz(g: Game, id: number): void {
  const r = ruchOf(g)
  const p = r.przewozy.get(id)
  if (!p) return
  r.przewozy.delete(id)
  r.tu.get(kawalek(p))?.delete(id)
  g.out.chunk(kawalek(p), 'bez-przewozu', id)
}

export const przewozOf = (g: Game, id: number): PrzewozInfo | undefined => ruchOf(g).przewozy.get(id)
export const wszystkiePrzewozy = (g: Game): Iterable<number> => ruchOf(g).przewozy.keys()

const klucz = (id: number, goods: Goods): string => `${id} ${goods}`

/** Ile sztuk tego towaru dopiero tam idzie */
export const idzieDo = (g: Game, id: number, goods: Goods): number => ruchOf(g).dokad.get(klucz(id, goods)) ?? 0

function policz(r: Ruch, {do: id, goods, n}: Ladunek, znak: 1 | -1): void {
  const key = klucz(id, goods)
  const ile = (r.dokad.get(key) ?? 0) + n * znak
  if (ile > 0) r.dokad.set(key, ile)
  else r.dokad.delete(key)
}

/** Towar rusza w drogę o chwili `t0`. Trasa musi już być pokazana. */
export function wyslij(g: Game, l: Omit<Ladunek, 'at'>): void {
  const r = ruchOf(g)
  const p = r.przewozy.get(l.przewoz)!
  const caly: Ladunek = {...l, at: l.t0 + czasDrogi(p)}
  r.wDrodze.add(caly)
  policz(r, caly, 1)
  const key = kawalek(p)
  if (!g.watched.has(key)) return g.stale(key)
  const ruszyl: Ruszyl = [l.przewoz, l.goods, l.n, l.t0]
  const lista = r.ruszyly.get(key)
  if (lista) lista.push(ruszyl)
  else r.ruszyly.set(key, [ruszyl])
}

/** Jedna wiadomość na kawałek, a nie jedna na wózek */
export function rozeslijRuch(g: Game): void {
  const r = ruchOf(g)
  for (const [key, lista] of r.ruszyly) g.out.chunk(key, 'ruszyly', lista)
  r.ruszyly.clear()
}

/** Zdejmuje z drogi ładunki, które spełniają warunek, i oddaje je: kto pyta, ten ma je gdzieś położyć */
export function zdejmij(g: Game, kiedy: (l: Ladunek) => boolean): Ladunek[] {
  const r = ruchOf(g)
  const out: Ladunek[] = []
  for (const l of r.wDrodze) {
    if (!kiedy(l)) continue
    r.wDrodze.delete(l)
    policz(r, l, -1)
    out.push(l)
  }
  return out
}

export const wDrodze = (g: Game): ReadonlySet<Ladunek> => ruchOf(g).wDrodze

export const tasmaInfo = ({x, y, m, owner, bramki}: Tasma): NonNullable<ChunkInfo['tasmy']>[number] => ({
  x,
  y,
  m,
  owner,
  ...(bramki?.length && {bramki})
})

/** Co o taśmach i jadącym towarze wie ktoś, kto właśnie wczytuje ten kawałek */
export function przewozyIn(g: Game, key: number): Pick<ChunkInfo, 'tasmy' | 'przewozy' | 'wRuchu'> {
  const r = ruchOf(g)
  const tasmy = [...g.world.tasmaGrid.in(key)].map(id => tasmaInfo(g.world.tasmy.get(id)!))
  const tu = r.tu.get(key)
  const przewozy = tu?.size ? [...tu].map(id => r.przewozy.get(id)!) : []
  const wRuchu = tu?.size
    ? [...r.wDrodze].filter(l => tu.has(l.przewoz)).map((l): Ruszyl => [l.przewoz, l.goods, l.n, l.t0])
    : []
  return {...(tasmy.length && {tasmy}), ...(przewozy.length && {przewozy}), ...(wRuchu.length && {wRuchu})}
}
