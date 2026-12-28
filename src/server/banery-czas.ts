import {GRAFIKA_CZEKA_DNI} from '../shared/banery.ts'
import {msg} from '../shared/i18n/tlumacz.ts'
import {zaDni} from '../shared/terminy.ts'
import {type Baner, endOf, finish, hang, log, notLonger, paying, save, standing, sync, tell, undoable} from './banery.ts'
import {dropOzdoba, putOzdoba} from './do/ozdoby.ts'
import {type Game, Refusal} from './game.ts'
import type {Player} from './types.ts'
import {giveBack, onAsk, onBack, onPaid} from './zakupy.ts'

/** Czas banera: koniec, uprzedzenie o nim, przedłużenie i odstąpienie od umowy */

const DAY = 24 * 60 * 60_000
const SOON_MS = 3 * DAY
const TICK_MS = 60_000

const over = (b: Baner): boolean => !b.ended && (!b.paid.length || (endOf(b) ?? Infinity) <= Date.now())

/** Baner znika z drogi, a grafika i miejsce czekają na przedłużenie */
function end(g: Game, b: Baner): void {
  const o = standing(g, b)
  b.ended = Date.now()
  b.ozdoba = null
  delete b.told
  if (o) {
    b.spot = {...o}
    dropOzdoba(g, o)
  }
  save(g, b)
}

/** Co minutę i zaraz po uruchomieniu serwera: wszystko liczy się od zapisanych chwil, więc przerwa w działaniu nic nie zmienia */
export function tick(g: Game): void {
  const now = Date.now()
  /** Gracz i to, co ma usłyszeć -> jego banery; jeden dymek, choćby skończyło się dziesięć naraz */
  const news = new Map<string, {player: Player; what: NonNullable<Baner['told']>; list: Baner[]; days: number}>()
  for (const b of g.world.banery.values()) {
    if (!b.bought || (b.gone && b.gone !== 'koniec')) continue
    const until = endOf(b)
    if (over(b)) end(g, b)
    // W sporze bank może jeszcze oddać pieniądze, a wtedy baner wraca
    if (b.ended && !b.gone && !b.frozen && zaDni(b.ended, GRAFIKA_CZEKA_DNI) < now && !paying(g, b)) finish(g, b, 'koniec')
    const what = b.ended ? 'koniec' : until !== null && until - now < SOON_MS ? 'blisko' : null
    const player = g.world.players.get(b.player)
    if (!what || b.told === what || !player || !g.isOnline(player.id)) continue
    b.told = what
    save(g, b)
    const key = `${player.id} ${what}`
    const some = news.get(key) ?? {player, what, list: [], days: Infinity}
    some.list.push(b)
    if (until !== null) some.days = Math.min(some.days, Math.max(1, Math.ceil((until - now) / DAY)))
    news.set(key, some)
  }
  for (const {player, what, list, days} of news.values()) {
    const text =
      what === 'blisko'
        ? msg('Za {dni} {dni|dzień|dni|dni} {n|znika twój baner|znikają twoje banery|znikają twoje banery}', {
            dni: days,
            n: list.length
          })
        : msg(
            '{n|Twój baner zniknął, bo minął jego czas|Twoje banery zniknęły, bo minął ich czas|Twoje banery zniknęły, bo minął ich czas}',
            {n: list.length}
          )
    g.out.player(player.id, 'dymek', {text, tone: 'info', baner: list.length === 1 ? list[0]!.id : 0})
  }
}

export function tickOften(game: () => Game): void {
  tick(game())
  setInterval(() => tick(game()), TICK_MS).unref()
}

// --- Przedłużenie ---

onAsk('baner-dalej', (g, p, ref) => {
  const b = g.world.banery.get(Number(ref))
  if (!b || String(b.id) !== ref || b.player !== p.id) return 'Nie ma takiego banera'
  return notLonger(g, b)
})

onPaid('baner-dalej', (g, p, z) => {
  const b = g.world.banery.get(Number(z.ref))
  // Między otwarciem kasy a wpłatą ktoś mógł go zdjąć w panelu
  if (!b?.bought || b.gone) return 'bez-banera'
  if (b.paid.includes(z.nr)) return
  delete b.told
  if (!b.ended) {
    b.paid.push(z.nr)
    save(g, b)
    return
  }
  b.paid = [z.nr]
  const {spot} = b
  delete b.ended
  delete b.start
  delete b.spot
  save(g, b)
  if (!spot) return
  try {
    hang(g, b, putOzdoba(g, p, spot))
  } catch (error) {
    if (!(error instanceof Refusal)) throw error
    tell(g, p.id, 'Baner przedłużony, ale jego dawne miejsce jest już zajęte. Postaw go od nowa.', 'dobrze')
  }
})

/** Zwrot i spór zabierają dokładnie ten miesiąc, a wygrany spór dokłada go z powrotem */
onBack('baner-dalej', (g, _p, z) => {
  const b = g.world.banery.get(Number(z.ref))
  if (!b?.paid.includes(z.nr)) return
  b.paid = b.paid.filter(nr => nr !== z.nr)
  sync(g, b)
  tick(g)
})

// --- Odstąpienie od umowy ---

/** Cofa ostatnią wpłatę. Kto kupił dwa miesiące, najpierw oddaje ten drugi, a baner znika dopiero z pierwszym. */
export function withdraw(g: Game, p: Player, id: number): string | null {
  const b = g.world.banery.get(id)
  if (b?.player !== p.id) return 'Nie ma takiego banera'
  const last = undoable(g, b)
  if (!last) return 'Od tej wpłaty nie da się już odstąpić'
  b.paid.pop()
  log('wycofany', b)
  if (last.z.product === 'baner') finish(g, b, 'zwrot')
  else {
    if (over(b)) end(g, b)
    // Kto sam odstąpił, tego nie trzeba pytać, czy nie przedłuży
    if (b.ended) b.told = 'koniec'
    save(g, b)
  }
  giveBack(g, last.z, 'odstapienie', last.back)
  return null
}
