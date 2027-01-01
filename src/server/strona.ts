import type {IncomingMessage, ServerResponse} from 'node:http'
import {isLang, type LangId, language} from '../shared/i18n/jezyki.ts'
import {number, translate} from '../shared/i18n/tlumacz.ts'
import {type Board, BOARDS, LIVE, type Live, RANKING} from '../strona/tresc/ranking.ts'
import {ZAMKNIETE} from '../strona/tresc/zamkniete.ts'
import type {Game} from './game.ts'
import {otwarte} from './klucze.ts'
import {totalIncome} from './sim/ziemia.ts'
import type {Player} from './types.ts'
import type {Inserts} from './www.ts'

// --- Kto jest najlepszy ---

const PLACES = 10

interface Row {
  player: Player
  n: number
}
interface Shot {
  boards: Record<Board, Row[]>
  live: Record<Live, number>
}

/** Dostawia wynik do krótkiej listy najlepszych, więc nie trzeba sortować wszystkich graczy świata */
function place(rows: Row[], player: Player, n: number): void {
  if (n <= 0 || (rows.length === PLACES && n <= rows.at(-1)!.n)) return
  const at = rows.findIndex(r => n > r.n)
  rows.splice(at < 0 ? rows.length : at, 0, {player, n})
  rows.length = Math.min(rows.length, PLACES)
}

function look(g: Game): Shot {
  const w = g.world
  const boards: Shot['boards'] = {majatek: [], poziom: [], ludzie: [], dochod: [], miasta: []}
  let carried = 0
  for (const p of w.players.values()) {
    carried += p.stats.pasazerowie ?? 0
    // Kto tylko zajrzał, ma pieniądze na start, ale jeszcze żadnego wyniku
    if (!p.xp) continue
    place(boards.majatek, p, Math.floor(p.money))
    // Przy tym samym poziomie decyduje doświadczenie
    place(boards.poziom, p, p.level + p.xp / 1e9)
    place(boards.ludzie, p, p.stats.pasazerowie ?? 0)
  }
  for (const id of w.estates.keys()) {
    const p = w.players.get(id)
    if (p) place(boards.dochod, p, Math.round(totalIncome(g, id)))
  }
  const ruled = new Map<number, number>()
  for (const t of w.towns.values()) if (t.owner !== null) ruled.set(t.owner, (ruled.get(t.owner) ?? 0) + Math.round(t.population))
  for (const [id, people] of ruled) {
    const p = w.players.get(id)
    if (p) place(boards.miasta, p, people)
  }
  let moving = 0
  for (const t of w.trains.values()) if (t.status === 'jazda') moving++
  return {boards, live: {gracze: g.sessions.size, pociagi: moving, dzialki: w.parcels.size, pasazerowie: Math.floor(carried)}}
}

/** Tyle żyje jeden przegląd świata: o wstawkę może pytać każdy, a policzyć trzeba raz */
const FRESH_MS = 15_000
const shots = new WeakMap<Game, {until: number; shot: Shot}>()
function shotOf(g: Game): Shot {
  let known = shots.get(g)
  if (!known || known.until < Date.now()) shots.set(g, (known = {until: Date.now() + FRESH_MS, shot: look(g)}))
  return known.shot
}

// --- HTML ---

/** Nick to cudzy tekst: bez tego ktoś nazwałby się znacznikiem <script> */
const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')

/** Kraj zapisuje się przy graczu od niedawna, więc starsi mogą go nie mieć */
function flag(p: Player & {country?: string}, lang: LangId): string {
  const code = p.country ?? ''
  if (!/^[a-z]{2}$/.test(code)) return ''
  let name = ''
  try {
    name = new Intl.DisplayNames(language(lang).locale, {type: 'region'}).of(code.toUpperCase()) ?? ''
  } catch {
    // Kodu, którego nie zna nawet Intl, nie ma jak nazwać
  }
  return `<img src="/flagi/${code}.svg" alt="${escape(name)}" title="${escape(name)}" width="24" height="16" loading="lazy">`
}

function board(g: Game, id: Board, rows: readonly Row[], lang: LangId): string {
  const {name, what, row} = BOARDS[id]
  const lines = rows.map(({player, n}) => {
    const now = g.isOnline(player.id) ? `<i title="${RANKING.now[lang]}"><span>${RANKING.now[lang]}</span></i>` : ''
    return `<li><span class="kto">${flag(player, lang)}<b>${escape(player.name)}</b>${now}</span><span class="ile">${translate(lang, row[lang], {n: Math.floor(n)})}</span></li>`
  })
  // Trzy miejsca na podium widać zawsze: wolne zachęca bardziej niż brak
  while (lines.length < 3) lines.push(`<li class="wolne"><span class="kto">${RANKING.free[lang]}</span></li>`)
  return `<section class="tablica"><h2>${name[lang]}</h2><p>${what[lang]}</p><ol>${lines.join('')}</ol></section>`
}

function ranking(g: Game, lang: LangId): string {
  const {boards} = shotOf(g)
  if (!Object.values(boards).some(rows => rows.length))
    return `<div class="pustka"><div><h2>${RANKING.emptyTitle[lang]}</h2><p>${RANKING.empty[lang]}</p></div><div class="podium" aria-hidden="true"><b>2</b><b>1</b><b>3</b></div></div>`
  return `<div class="tablice">${(Object.keys(BOARDS) as Board[]).map(id => board(g, id, boards[id], lang)).join('')}</div>`
}

/** Zer nie ma się co chwalić, więc w pustym świecie nie ma też listy */
function live(g: Game, lang: LangId): string {
  const lines = (Object.entries(shotOf(g).live) as [Live, number][])
    .filter(([, n]) => n > 0)
    .map(([id, n]) => `<li><b>${number(lang, n)}</b> <span>${translate(lang, LIVE[id][lang], {n})}</span></li>`)
  return lines.length ? `<ul class="na-zywo">${lines.join('')}</ul>` : ''
}

/** Tabliczka na przycisku „Graj”: ile osób gra w tej chwili. W pustym świecie jej nie ma. */
const online = (g: Game, lang: LangId): string =>
  g.sessions.size ? `<span class="online">${number(lang, g.sessions.size)} online</span>` : ''

/** Serwer bez pola `bilet` to serwer, który biletów jeszcze nie zna */
const sprzedajeBilety = (): boolean => (otwarte() as {bilet?: boolean}).bilet === true
const note = (what: keyof typeof ZAMKNIETE, open: boolean, lang: LangId): string => (open ? '' : `<p>${ZAMKNIETE[what][lang]}</p>`)

/** Kawałki stron, które zna tylko działający świat. Nazwy odpowiadają znacznikom `<!--wstaw:nazwa-->`. */
const PARTS: Readonly<Record<string, (g: Game, lang: LangId) => string>> = {
  ranking,
  online,
  'na-zywo': live,
  kasa: (_, lang) => note('kasa', otwarte().kasa, lang),
  bilet: (_, lang) => note('bilet', sprzedajeBilety(), lang),
  konta: (_, lang) => {
    const {google, facebook, mail} = otwarte()
    return note('konta', google || facebook || mail, lang)
  }
}

export const inserts = (game: () => Game): Inserts =>
  Object.fromEntries(Object.entries(PARTS).map(([name, make]) => [name, (lang: LangId) => make(game(), lang)]))

/** /api/wstawka/<nazwa>/<język>: ten sam kawałek osobno, do odświeżania na stronie i do pracy z Vite */
export function siteApi(req: IncomingMessage, res: ServerResponse, game: () => Game): boolean {
  const [, name = '', lang] = /^\/api\/wstawka\/([\w-]+)\/([a-z-]+)$/.exec((req.url ?? '').split('?')[0]!) ?? []
  const make = Object.hasOwn(PARTS, name) ? PARTS[name] : undefined
  if (!make || !isLang(lang)) return false
  res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=20'}).end(make(game(), lang))
  return true
}
