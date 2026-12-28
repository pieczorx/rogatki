import {createHash, randomBytes} from 'node:crypto'
import type {ServerResponse} from 'node:http'
import {jestPowodem} from '../../shared/banery.ts'
import {GRAFIKA_MAX} from '../../shared/catalog/tablice.ts'
import {banersOf, dropDraft, infoOf, ownPicture, publicPicture, report, takeDown, upload} from '../banery.ts'
import {KLUCZE} from '../klucze.ts'
import {admin} from './admin.ts'
import {Hamulec, skad} from './hamulec.ts'
import {body, json, type Prosba, type Trasa} from './index.ts'

const HOUR = 60 * 60_000
const uploads = new Hamulec(30, HOUR)
const uploadsFrom = new Hamulec(90, HOUR)
const reports = new Hamulec(10, HOUR)
/** Nowa przy każdym uruchomieniu, więc ze skrótu nie da się potem odgadnąć adresu */
const SALT = randomBytes(16)

/**
 * Cudza grafika to cudze bajty: przeglądarka ma je narysować albo wyrzucić, nigdy nie traktować jak strony.
 * `sandbox` i `nosniff` działają też wtedy, gdy ktoś otworzy sam obrazek.
 */
export function sendPicture(res: ServerResponse, data: Buffer, cache: string, head = false): void {
  res
    .writeHead(200, {
      'content-type': 'image/webp',
      'content-length': data.length,
      'cache-control': cache,
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; sandbox",
      'cross-origin-resource-policy': 'same-origin'
    })
    .end(head ? undefined : data)
}

/** /api/banery/…, /banery/<plik> i /admin : wgrywanie, podawanie i zatwierdzanie grafik */
export const banery: Trasa = ask => {
  const {pathname} = ask.url
  if (/^\/admin(?:\/|$)/.test(pathname)) return admin(ask)
  if (pathname.startsWith('/banery/')) return picture(ask)
  // Kto nie może kupić, ten nie ma po co wgrywać; zgłaszać i oglądać swoje można zawsze
  const {method} = ask.req
  if (pathname === '/api/banery/moje' && method === 'GET') return mine(ask)
  if (pathname === '/api/banery/zglos' && method === 'POST') return complain(ask)
  if (pathname === '/api/banery/wgraj' && method === 'POST') return put(ask)
  const [, id, what] = /^\/api\/banery\/(\d{1,15})(?:\/(podglad|zdejmij))?$/.exec(pathname) ?? []
  if (id && what === 'podglad' && method === 'GET') return preview(ask, Number(id))
  if (id && what === 'zdejmij' && method === 'POST') return fetchDown(ask, Number(id))
  if (id && !what && method === 'DELETE') return remove(ask, Number(id))
  return false
}

const no = ({res}: Prosba, status: number, error: string): true => {
  json(res, status, {error})
  return true
}
const NOBODY = 'Najpierw wejdź do gry'

function picture(ask: Prosba): true {
  const {req, res, game, url} = ask
  // Sam skrót i nic więcej: z tego adresu nigdy nie składa się ścieżki z tego, co wpisał gość
  const hash = /^\/banery\/([0-9a-f]{64})\.webp$/.exec(url.pathname)?.[1]
  const data = hash && (req.method === 'GET' || req.method === 'HEAD') ? publicPicture(game, hash) : null
  // Doba, a nie rok: baner zdjęty za coś paskudnego ma zniknąć także z pamięci przeglądarek
  if (data) sendPicture(res, data, 'public, max-age=86400', req.method === 'HEAD')
  else res.writeHead(404, {'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store'}).end('404')
  return true
}

function mine(ask: Prosba): true {
  if (!ask.player) return no(ask, 401, NOBODY)
  json(ask.res, 200, {banery: banersOf(ask.game, ask.player.id)})
  return true
}

async function put(ask: Prosba): Promise<true> {
  const {req, res, game: g, player: p, url} = ask
  if (!p) return no(ask, 401, NOBODY)
  if (!KLUCZE.stripe || !KLUCZE.stripeWebhook || !KLUCZE.admin) return no(ask, 404, 'Banerów na razie nie sprzedajemy')
  if (!uploadsFrom.bierz(skad(req)) || !uploads.bierz(String(p.id))) return no(ask, 429, 'Za dużo prób naraz. Spróbuj za godzinę.')
  if (Number(req.headers['content-length'] ?? 0) > GRAFIKA_MAX) return no(ask, 413, 'Ta grafika nie pasuje. Wgraj ją jeszcze raz.')
  const file = await body(req, GRAFIKA_MAX)
  const id = url.searchParams.get('baner')
  const made = upload(g, p, url.searchParams.get('typ') ?? '', file, id === null ? null : Number(id))
  if (typeof made === 'string') return no(ask, 409, made)
  json(res, 200, {baner: infoOf(g, made)})
  return true
}

function preview(ask: Prosba, id: number): true {
  const data = ask.player && ownPicture(ask.game, ask.player, id)
  if (!data) return no(ask, 404, 'Nie ma takiego banera')
  sendPicture(ask.res, data, 'private, no-store')
  return true
}

function fetchDown(ask: Prosba, id: number): true {
  if (!ask.player || !takeDown(ask.game, ask.player, id)) return no(ask, 409, 'Ten baner nigdzie teraz nie stoi')
  json(ask.res, 200, {ok: true})
  return true
}

function remove(ask: Prosba, id: number): true {
  if (!ask.player || !dropDraft(ask.game, ask.player, id)) return no(ask, 409, 'Tego banera nie da się teraz usunąć')
  json(ask.res, 200, {ok: true})
  return true
}

async function complain(ask: Prosba): Promise<true> {
  const {req, res, game: g, player: p} = ask
  if (!p) return no(ask, 401, NOBODY)
  if (!reports.bierz(String(p.id))) return no(ask, 429, 'Za dużo prób naraz. Spróbuj za godzinę.')
  const {ozdoba, why} = (JSON.parse(String(await body(req, 1024))) ?? {}) as Record<string, unknown>
  if (typeof ozdoba !== 'number' || !jestPowodem(why)) return no(ask, 400, 'Wybierz, co jest nie tak')
  const from = createHash('sha256').update(SALT).update(skad(req)).digest('hex').slice(0, 16)
  const refused = report(g, p, ozdoba, why, from)
  if (refused) return no(ask, 409, refused)
  json(res, 200, {ok: true})
  return true
}
