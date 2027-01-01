import {createHash, randomBytes, timingSafeEqual} from 'node:crypto'
import type {IncomingMessage, ServerResponse} from 'node:http'
import {pictureFile} from '../banery.ts'
import {KLUCZE} from '../klucze.ts'
import {type Html, html, note, page, plik, rama} from './admin/html.ts'
import {wspolne} from './admin/pulpit.ts'
import {SKRYPT, STYL} from './admin/wykresy.ts'
import {type Zakladka, ZAKLADKI} from './admin/zakladki.ts'
import {sendPicture} from './banery.ts'
import {Hamulec, skad} from './hamulec.ts'
import {body, type Prosba} from './index.ts'

/**
 * Panel dla jednej osoby. Tutaj jest wejście i hasło, a działy leżą w folderze `admin`. Zwykły HTML z formularzami. Na
 * stronach z wykresami działa jeden mały skrypt z tego samego serwera, a wpisanego w stronę nie ma wcale, więc nazwa
 * gracza, adres ani nagłówek przeglądarki nie mają czego tu uruchomić.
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
  const {req, res, url} = ask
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
    if (path === '/admin/panel.js') return plik(res, 'text/javascript', SKRYPT)
    const tu = path === '/admin' ? ZAKLADKI[0] : ZAKLADKI.find(z => path === `/admin/${z.id}`)
    const co = url.searchParams.get('csv')
    if (tu?.csv && co) {
      const csv = await tu.csv(ask, now.session.form, co)
      return csv === null ? false : plik(res, 'text/csv', csv, `wykolejka-${tu.id}-${co.replaceAll(/[^a-z-]/g, '')}.csv`)
    }
    if (tu) {
      const tresc = rama(ZAKLADKI, tu, now.session.form, await tu.widok(ask, now.session.form), wspolne(url))
      return page(res, 200, tresc, tu.wykresy && {styl: STYL, skrypt: '/admin/panel.js', odswiez: tu.odswiez})
    }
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
  const co = path.slice('/admin/'.length)
  for (const z of ZAKLADKI) {
    const done = await z.czynnosc?.(ask, co, form)
    if (typeof done === 'string') return page(res, 409, note(done))
    if (done) return back(res, undefined, z)
  }
  return false
}

const formOf = async (req: IncomingMessage): Promise<URLSearchParams> => new URLSearchParams(String(await body(req, 4096)))

function back(res: ServerResponse, setCookie?: string, tu?: Zakladka): true {
  const location = tu && tu !== ZAKLADKI[0] ? `/admin/${tu.id}` : '/admin'
  res.writeHead(303, {location, 'cache-control': 'no-store', ...(setCookie && {'set-cookie': setCookie})}).end()
  return true
}

const login = (problem?: string): Html =>
  html`<main class="okno">
    <section class="karta">
      <h2>Wykolejka: panel</h2>
      ${problem ? html`<p class="zle" role="alert">${problem}</p>` : null}
      <form method="post" action="/admin/wejdz">
        <label for="haslo">Hasło</label>
        <input id="haslo" name="haslo" type="password" autocomplete="current-password" required autofocus />
        <button>Wejdź</button>
      </form>
    </section>
  </main>`
