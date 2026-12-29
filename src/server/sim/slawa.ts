import {msg, type Msg} from '../../shared/i18n/tlumacz.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'

/** Przegląd wszystkich graczy i miast, więc nie częściej niż raz na minutę */
const CO_MS = 60_000
const MIEJSC = 10
/** Od tylu przewiezionych osób i od takiego majątku jest się czym chwalić */
const LUDZI = 100
const MAJATEK = 20_000

const znane = new WeakMap<Game, {at: number; kto: Map<number, Msg>}>()

/** Z czego słynie ta osoba, jednym zdaniem pod imieniem; undefined, gdy jeszcze z niczego */
export const slawaOf = (g: Game, id: number): Msg | undefined => znane.get(g)?.kto.get(id)

function pierwsi(g: Game, ile: (p: Player) => number, prog: number): Player[] {
  const top: Player[] = []
  for (const p of g.world.players.values()) {
    const n = ile(p)
    if (n < prog || (top.length === MIEJSC && n <= ile(top.at(-1)!))) continue
    top.splice(top.findLastIndex(q => ile(q) >= n) + 1, 0, p)
    if (top.length > MIEJSC) top.pop()
  }
  return top
}

/** Najpierw podium, potem fotel burmistrza, a na końcu reszta pierwszej dziesiątki */
function policz(g: Game): Map<number, Msg> {
  const kto = new Map<number, Msg>()
  const wpisz = (id: number, slawa: Msg): void => void (kto.has(id) || kto.set(id, slawa))
  const tabele = [
    pierwsi(g, p => p.stats.pasazerowie ?? 0, LUDZI).map((p, i) => ({
      p,
      n: i + 1,
      slawa: msg('Pasażerowie: {n}. miejsce w kraju', {n: i + 1})
    })),
    pierwsi(g, p => p.money, MAJATEK).map((p, i) => ({p, n: i + 1, slawa: msg('Majątek: {n}. miejsce w kraju', {n: i + 1})}))
  ]
    .flat()
    .sort((a, b) => a.n - b.n)
  for (const {p, n, slawa} of tabele) if (n <= 3) wpisz(p.id, slawa)
  const miasta = [...g.world.towns.values()].filter(t => t.owner !== null).sort((a, b) => b.population - a.population)
  for (const t of miasta) wpisz(t.owner!, msg('Burmistrz: {miasto}', {miasto: t.name}))
  for (const {p, slawa} of tabele) wpisz(p.id, slawa)
  return kto
}

/** Kto właśnie zasłynął albo spadł z podium, tego sąsiedzi widzą od nowa */
export function stepSlawa(g: Game): void {
  const stare = znane.get(g)
  if (stare && g.time - stare.at < CO_MS) return
  const kto = policz(g)
  znane.set(g, {at: g.time, kto})
  for (const {player} of g.sessions.values())
    if (JSON.stringify(kto.get(player.id)) !== JSON.stringify(stare?.kto.get(player.id))) g.showPlayer(player)
}
