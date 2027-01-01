import {createHash, randomBytes, timingSafeEqual} from 'node:crypto'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {jestPowodem, POWODY, type Powod} from '../../shared/banery.ts'
import {NOSNIKI} from '../../shared/catalog/tablice.ts'
import {kwotaTekstem, WALUTY} from '../../shared/ceny.ts'
import {approve, type Baner, blocked, diary, endOf, inQuestion, pictureFile, queue, reject, unlock, unproven} from '../banery.ts'
import type {Game} from '../game.ts'
import {KLUCZE} from '../klucze.ts'
import {LIMITY} from '../limity-banerow.ts'
import {refund} from '../zakupy.ts'
import {sendPicture} from './banery.ts'
import {Hamulec, skad} from './hamulec.ts'
import {body, type Prosba} from './index.ts'

/**
 * Panel dla jednej osoby: co wisi, co czeka i ile wpadło. Zwykły HTML z formularzami, bez ani jednego skryptu, więc nazwa
 * gracza ani jego grafika nie mają czego tu uruchomić.
 */

const COOKIE = 'wykolejka_admin'
const HOURS = 12
const SESSION_MS = HOURS * 60 * 60_000
/** Tyle złych haseł na kwadrans z jednego miejsca */
const guesses = new Hamulec(8, 15 * 60_000)
const SLOW_MS = 500

interface Sesja {
  until: number
  /** Drugi żeton, wpisany w formularze: obca strona nie zna go, nawet gdyby ciasteczko jakoś pojechało z jej żądaniem */
  form: string
}
/** Tylko w pamięci: po restarcie trzeba wejść jeszcze raz. Kluczem jest skrót, a nie samo ciasteczko. */
const sessions = new Map<string, Sesja>()

const hashed = (text: string): Buffer => createHash('sha256').update(text).digest()
const same = (a: string, b: string): boolean => timingSafeEqual(hashed(a), hashed(b))

function sessionOf(req: IncomingMessage): {key: string; session: Sesja} | null {
  const token = new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{43})(?:;|$)`).exec(req.headers.cookie ?? '')?.[1]
  if (!token) return null
  const key = hashed(token).toString('hex')
  const session = sessions.get(key)
  if (session && session.until > Date.now()) return {key, session}
  sessions.delete(key)
  return null
}

const cookie = (req: IncomingMessage, value: string, seconds: number): string =>
  `${COOKIE}=${value}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${seconds}${
    req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
  }`

export async function admin(ask: Prosba): Promise<boolean> {
  const {req, res, url, game: g} = ask
  if (!KLUCZE.admin) return false
  const path = url.pathname.replace(/\/$/, '')
  const post = req.method === 'POST'
  const now = sessionOf(req)

  if (path === '/admin/wejdz' && post) {
    const from = skad(req)
    if (!guesses.wolno(from)) return page(res, 429, login('Za dużo prób. Odczekaj kwadrans.'))
    const form = await formOf(req)
    if (!same(form.get('haslo') ?? '', KLUCZE.admin)) {
      guesses.bierz(from)
      await new Promise(done => setTimeout(done, SLOW_MS))
      return page(res, 403, login('To nie to hasło.'))
    }
    const token = randomBytes(32).toString('base64url')
    for (const [key, s] of sessions) if (s.until < Date.now()) sessions.delete(key)
    sessions.set(hashed(token).toString('hex'), {until: Date.now() + SESSION_MS, form: randomBytes(24).toString('base64url')})
    return back(res, cookie(req, token, SESSION_MS / 1000))
  }
  if (!now) {
    if (path === '/admin' && req.method === 'GET') return page(res, 200, login())
    return back(res)
  }
  if (req.method === 'GET') {
    if (path === '/admin') return page(res, 200, panel(g, now.session.form))
    const hash = /^\/admin\/obraz\/([0-9a-f]{64})$/.exec(path)?.[1]
    const data = hash ? pictureFile(hash) : null
    if (!data) return false
    sendPicture(res, data, 'private, no-store')
    return true
  }
  if (!post) return false

  const form = await formOf(req)
  if (!same(form.get('zeton') ?? '', now.session.form))
    return page(res, 403, note('Ten formularz jest już nieważny. Otwórz panel od nowa.'))
  if (path === '/admin/wyjdz') {
    sessions.delete(now.key)
    return back(res, cookie(req, '', 0))
  }
  if (path === '/admin/zwrot') {
    const z = g.world.zakupy.get(Number(form.get('zakup')))
    if (z) await refund(g, z)
    return back(res)
  }
  if (path === '/admin/odblokuj') {
    unlock(g, Number(form.get('gracz')))
    g.world.save()
    return back(res)
  }
  if (path === '/admin/decyzja') {
    const b = g.world.banery.get(Number(form.get('baner')))
    const hash = form.get('hash') ?? ''
    const why = form.get('powod')
    const done =
      b &&
      (form.get('co') === 'tak'
        ? approve(g, b, hash)
        : form.get('co') === 'nie' &&
          jestPowodem(why) &&
          reject(g, b, hash, why, (form.get('dopisek') ?? '').trim().slice(0, 200), form.get('blokada') === '1'))
    g.world.save()
    if (!done) return page(res, 409, note('Gracz zdążył zmienić tę grafikę albo ktoś już zdecydował. Obejrzyj ją jeszcze raz.'))
    return back(res)
  }
  return false
}

const formOf = async (req: IncomingMessage): Promise<URLSearchParams> => new URLSearchParams(String(await body(req, 4096)))

function back(res: ServerResponse, setCookie?: string): true {
  res.writeHead(303, {location: '/admin', 'cache-control': 'no-store', ...(setCookie && {'set-cookie': setCookie})}).end()
  return true
}

// --- HTML ---

class Html {
  readonly text: string
  constructor(text: string) {
    this.text = text
  }
}
type Part = string | number | Html | Html[] | null
const ESCAPED: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
const plain = (v: Part): string =>
  v === null
    ? ''
    : v instanceof Html
      ? v.text
      : Array.isArray(v)
        ? v.map(h => h.text).join('')
        : String(v).replaceAll(/[&<>"']/g, c => ESCAPED[c]!)
/** Każda wstawka jest cudzym tekstem, dopóki sama nie jest z `html` */
const html = (parts: TemplateStringsArray, ...values: Part[]): Html =>
  new Html(parts.reduce((out, part, i) => out + plain(values[i - 1] ?? null) + part))

const STYLE = `
:root { color-scheme: light; --granat: #1d3560; --papier: #fbf6ea; --linia: #d3c8b0; }
* { box-sizing: border-box; }
body { margin: 0; background: #e9dfc8; color: #1b2338; font: 16px/1.45 system-ui, sans-serif; }
header { display: flex; align-items: center; gap: 16px; padding: 14px 20px; background: var(--granat); color: #fff; }
header h1 { flex: 1; margin: 0; font-size: 22px; }
main { display: grid; gap: 26px; max-width: 1180px; margin: 0 auto; padding: 20px; }
h2 { margin: 0 0 12px; font-size: 20px; }
.karty { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr)); gap: 16px; }
.karta { display: grid; align-content: start; gap: 10px; padding: 14px; border-radius: 10px; background: var(--papier); box-shadow: 0 3px 0 var(--linia); }
.karta img { display: block; max-width: 100%; max-height: 420px; margin: 0 auto; background: repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 / 20px 20px; }
.karta p, .karta ul { margin: 0; }
.karta ul { padding-left: 18px; }
.stara { opacity: 0.75; font-size: 14px; }
.stara img { max-height: 120px; }
form { display: grid; gap: 8px; margin: 0; }
button, select, input[type='text'], input[type='password'] { min-height: 44px; padding: 8px 14px; border: 1px solid #8d8a80; border-radius: 8px; background: #fff; font: inherit; }
button { border: 0; background: var(--granat); color: #fff; font-weight: 700; cursor: pointer; }
button.tak { background: #226b45; }
button.nie { background: #a8301f; }
button.cicho { background: transparent; color: inherit; text-decoration: underline; }
label.w-wierszu { display: flex; align-items: center; gap: 8px; }
label.w-wierszu input { width: 20px; height: 20px; }
summary { cursor: pointer; font-weight: 600; min-height: 32px; }
small, .male { color: #5c6275; font-size: 14px; }
.zle { color: #a8301f; font-weight: 700; }
table { width: 100%; border-collapse: collapse; background: var(--papier); font-size: 14px; }
td, th { padding: 7px 10px; border-bottom: 1px solid var(--linia); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.okno { max-width: 380px; margin: 12vh auto; }
`

/** Bez skryptów, bez niczego z zewnątrz i bez osadzania w cudzej ramce */
const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'content-security-policy':
    "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'cross-origin-opener-policy': 'same-origin'
}

function page(res: ServerResponse, status: number, inside: Html): true {
  const text = html`<!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Wykolejka: banery</title>
        <style>
          ${new Html(STYLE)}
        </style>
      </head>
      <body>
        ${inside}
      </body>
    </html>`.text
  res.writeHead(status, HEADERS).end(text)
  return true
}

const login = (problem?: string): Html =>
  html`<main class="okno">
    <section class="karta">
      <h2>Banery</h2>
      ${problem ? html`<p class="zle" role="alert">${problem}</p>` : null}
      <form method="post" action="/admin/wejdz">
        <label for="haslo">Hasło</label>
        <input id="haslo" name="haslo" type="password" autocomplete="current-password" required autofocus />
        <button>Wejdź</button>
      </form>
    </section>
  </main>`

const note = (text: string): Html =>
  html`<main class="okno">
    <section class="karta">
      <p>${text}</p>
      <p><a href="/admin">Wróć do panelu</a></p>
    </section>
  </main>`

const WHEN = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Warsaw'})
const token = (form: string): Html => html`<input type="hidden" name="zeton" value="${form}" />`
const who = (g: Game, id: number): string => `${g.world.players.get(id)?.name ?? 'nie ma już tego gracza'} (nr ${id})`
const image = (hash: string, alt: string): Html => html`<img src="/admin/obraz/${hash}" alt="${alt}" />`
const LIVE_SHOWN = 60
const MONTH_MS = 30 * 24 * 60 * 60_000

function decide(b: Baner, hash: string, form: string, label: string): Html {
  const start = html`${token(form)}<input type="hidden" name="baner" value="${b.id}" /><input type="hidden" name="hash" value="${hash}" />`
  const reasons = Object.entries(POWODY).map(([id, text]) => html`<option value="${id}">${text}</option>`)
  return html`<details>
    <summary>${label}</summary>
    <form method="post" action="/admin/decyzja">
      ${start}
      <select name="powod" required aria-label="Powód">
        <option value="">Dlaczego?</option>
        ${reasons}
      </select>
      <input type="text" name="dopisek" maxlength="200" placeholder="Dopisek dla gracza (nie trzeba)" aria-label="Dopisek dla gracza" />
      <label class="w-wierszu"><input type="checkbox" name="blokada" value="1" /> Nie sprzedawaj tej osobie więcej banerów</label>
      <button class="nie" name="co" value="nie">${label}</button>
    </form>
  </details>`
}

const DAY_ONLY = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeZone: 'Europe/Warsaw'})
/** Do kiedy wisi i ile razy ktoś go przedłużył */
function term(g: Game, b: Baner): string {
  const longer = [...g.world.zakupy.values()].filter(
    z => z.product === 'baner-dalej' && z.ref === String(b.id) && z.status === 'zaplacone'
  ).length
  const until = b.ended ?? endOf(b)
  const when =
    until === null ? `miesiąc jeszcze nie ruszył, opłacone: ${b.paid.length}` : `${b.ended ? 'minął' : 'do'} ${DAY_ONLY.format(until)}`
  return `${when}, przedłużenia: ${longer}`
}

function card(g: Game, b: Baner, form: string): Html {
  const {hash} = inQuestion(b)!
  const change = !!(b.next && b.used)
  const reports = b.reports.map(r => html`<li>${POWODY[r.why]}: ${who(g, r.player)}, ${WHEN.format(r.at)}</li>`)
  return html`<article class="karta">
    ${image(hash, `Grafika na baner ${b.id}`)}
    <p>
      <b>${NOSNIKI.get(b.type)?.name ?? b.type}</b>, ${who(g, b.player)}<br />
      <small>Baner ${b.id}, ${WHEN.format(b.at)}${change ? ', zmiana grafiki' : ''}<br />${term(g, b)}</small>
    </p>
    ${b.hidden ? html`<p class="zle">Schowany po zgłoszeniach</p>` : null}
    ${
      reports.length
        ? html`<ul>
            ${reports}
          </ul>`
        : null
    }
    ${b.next && b.live ? html`<div class="stara">Teraz wisi: ${image(b.live.hash, 'Obecna grafika')}</div>` : null}
    <form method="post" action="/admin/decyzja">
      ${token(form)}
      <input type="hidden" name="baner" value="${b.id}" />
      <input type="hidden" name="hash" value="${hash}" />
      <button class="tak" name="co" value="tak">${b.next ? 'Zatwierdź' : 'Jest w porządku'}</button>
    </form>
    ${decide(b, hash, form, change ? 'Odrzuć tylko tę grafikę' : 'Odrzuć i oddaj pieniądze')}
  </article>`
}

function panel(g: Game, form: string): Html {
  const waiting = queue(g)
  const live = [...g.world.banery.values()]
    .filter(b => b.live && b.bought && !b.ended && !b.gone && !waiting.includes(b))
    .sort((a, b) => b.at - a.at)
    .slice(0, LIVE_SHOWN)
  const locked = blocked(g)
  const bought = [...g.world.zakupy.values()]
  const trouble = bought.filter(z => z.status === 'do-zwrotu' || z.trouble || z.status === 'spor')
  // Po odstąpieniu w trakcie miesiąca zostaje zapłata za dni, które minęły
  const paid = bought.flatMap(z =>
    z.test ? [] : z.status === 'zaplacone' ? [z] : z.status === 'zwrot' && z.back !== undefined ? [{...z, amount: z.amount - z.back}] : []
  )
  const income = WALUTY.map(w => {
    const sum = (from: number): string =>
      kwotaTekstem(
        paid.reduce((all, z) => (z.currency === w && z.at > from ? all + z.amount : all), 0),
        w,
        'pl-PL'
      )
    return html`<tr>
      <td>${w.toUpperCase()}</td>
      <td>${sum(Date.now() - MONTH_MS)}</td>
      <td>${sum(0)}</td>
    </tr>`
  })
  return html`<header>
      <h1>Banery</h1>
      <form method="post" action="/admin/wyjdz">${token(form)}<button class="cicho">Wyjdź</button></form>
    </header>
    <main>
      ${
        /^[rs]k_test_/.test(KLUCZE.stripe ?? '')
          ? html`<p class="zle">Kasa ma klucze próbne. Każdy kupi teraz wszystko za darmo, więc nie zostawiaj tak gry.</p>`
          : null
      }
      <section>
        <h2>Do sprawdzenia: ${waiting.length}</h2>
        ${waiting.length ? html`<div class="karty">${waiting.map(b => card(g, b, form))}</div>` : html`<p>Pusto. Można iść spać.</p>`}
        <p class="male">
          Nowe banery, których nikt nie zatwierdził: ${unproven(g).length} z ${LIMITY.naSerwerze} na dobę. Po ostatnim sprzedaż staje.
        </p>
      </section>
      ${
        trouble.length
          ? html`<section>
              <h2>Pieniądze, które czekają</h2>
              <table>
                ${trouble.map(
                  z =>
                    html`<tr>
                      <td>${WHEN.format(z.at)}</td>
                      <td>${z.product}, ${kwotaTekstem(z.amount, z.currency, 'pl-PL')}, ${who(g, z.player)}</td>
                      <td>${z.status}${z.trouble ? `: ${z.trouble}` : ''}<br /><small>${z.intent ?? z.session}</small></td>
                      <td>
                        ${
                          z.status === 'do-zwrotu'
                            ? html`<form method="post" action="/admin/zwrot">
                                ${token(form)}<input type="hidden" name="zakup" value="${z.id}" /><button>Oddaj teraz</button>
                              </form>`
                            : null
                        }
                      </td>
                    </tr>`
                )}
              </table>
            </section>`
          : null
      }
      <section>
        <h2>Wiszą: ${live.length === LIVE_SHOWN ? `ostatnie ${LIVE_SHOWN}` : live.length}</h2>
        <div class="karty">
          ${live.map(
            b =>
              html`<article class="karta">
                ${image(b.live!.hash, `Baner ${b.id}`)}
                <p>
                  <b>${NOSNIKI.get(b.type)?.name ?? b.type}</b>, ${who(g, b.player)}<br />
                  <small>${term(g, b)}</small>
                </p>
                ${decide(b, b.live!.hash, form, 'Zdejmij i oddaj pieniądze')}
              </article>`
          )}
        </div>
      </section>
      ${
        locked.length
          ? html`<section>
              <h2>Nie kupią banera</h2>
              <table>
                ${locked.map(
                  id =>
                    html`<tr>
                      <td>${who(g, id)}</td>
                      <td>
                        <form method="post" action="/admin/odblokuj">
                          ${token(form)}<input type="hidden" name="gracz" value="${id}" /><button>Odblokuj</button>
                        </form>
                      </td>
                    </tr>`
                )}
              </table>
              <p class="male">Po odblokowaniu wystarczy jeden odrzucony baner, żeby blokada wróciła.</p>
            </section>`
          : null
      }
      <section>
        <h2>Wpłaty</h2>
        <table>
          <tr>
            <th>Waluta</th>
            <th>Ostatnie 30 dni</th>
            <th>Razem</th>
          </tr>
          ${income}
        </table>
        <p class="male">Bez zwrotów i zakupów próbnych, przed opłatą Stripe.</p>
      </section>
      <section>
        <h2>Dziennik</h2>
        <table>
          ${diary(40).map(
            w =>
              html`<tr>
                <td>${WHEN.format(new Date(w.at))}</td>
                <td>${w.what}</td>
                <td>${w.baner ? `baner ${w.baner}, ` : ''}gracz ${w.player}</td>
                <td>${w.why ? (POWODY[w.why as Powod] ?? w.why) : ''} ${w.note ?? ''}</td>
              </tr>`
          )}
        </table>
      </section>
    </main>`
}
