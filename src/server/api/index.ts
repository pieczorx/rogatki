import {createHash} from 'node:crypto'
import type {IncomingMessage, ServerResponse} from 'node:http'
import type {Uslugi} from '../../shared/uslugi.ts'
import type {Game} from '../game.ts'
import {KLUCZE} from '../klucze.ts'
import type {Player} from '../types.ts'
import {banery} from './banery.ts'
import {kasa} from './kasa.ts'
import {konta} from './konta.ts'
import {reklamy} from './reklamy.ts'

export interface Prosba {
  req: IncomingMessage
  res: ServerResponse
  url: URL
  game: Game
  /** Kto pyta: klient przesyła swój klucz w nagłówku `authorization: Bearer …` */
  player: Player | null
  /** Skrót tego klucza, także wtedy, gdy nikt jeszcze nim nie grał */
  key: string | null
}

/** Zwraca true, gdy adres jest jej i odpowiedź już poszła albo pójdzie */
export type Trasa = (p: Prosba) => boolean | Promise<boolean>

const uslugi: Trasa = ({res, url}) => {
  if (url.pathname !== '/api/uslugi') return false
  const list: Uslugi = {
    google: !!(KLUCZE.googleId && KLUCZE.googleSecret),
    facebook: !!(KLUCZE.facebookId && KLUCZE.facebookSecret),
    mail: !!(KLUCZE.resend && KLUCZE.mail),
    kasa: !!(KLUCZE.stripe && KLUCZE.stripeWebhook),
    kasaProbna: /^[rs]k_test_/.test(KLUCZE.stripe ?? ''),
    banery: !!(KLUCZE.stripe && KLUCZE.stripeWebhook && KLUCZE.admin),
    adsense: KLUCZE.adsense,
    adsenseGra: KLUCZE.adsenseGra,
    adsensePrzerwy: KLUCZE.adsensePrzerwy,
    adsenseProba: KLUCZE.adsenseProba
  }
  json(res, 200, list)
  return true
}

const TRASY: readonly Trasa[] = [uslugi, konta, kasa, banery, reklamy]
const OURS = /^\/(?:api\/(?:uslugi|konto|kasa|banery|reklamy|admin)|banery|admin)(?:\/|$)/

export function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}).end(JSON.stringify(body))
}

/** Treść żądania; za duża urywa połączenie, zanim zajmie pamięć */
export async function body(req: IncomingMessage, limit = 64 * 1024): Promise<Buffer> {
  const parts: Buffer[] = []
  let size = 0
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.length
    if (size > limit) throw new Error('Za duże żądanie')
    parts.push(part)
  }
  return Buffer.concat(parts)
}

export const keyHash = (key: string): string => createHash('sha256').update(key).digest('hex')

function keyOf(req: IncomingMessage): string | null {
  const key = /^Bearer (.{16,200})$/.exec(req.headers.authorization ?? '')?.[1]
  return key === undefined ? null : keyHash(key)
}

const playerOf = (key: string | null, game: Game): Player | null =>
  game.world.players.get(game.world.playersByKey.get(key ?? '') ?? -1) ?? null

/** Konta, kasa i banery. False znaczy, że to adres kogoś innego. */
export function api(req: IncomingMessage, res: ServerResponse, game: () => Game): boolean {
  let url: URL
  try {
    url = new URL(req.url ?? '/', 'http://x')
  } catch {
    return false
  }
  if (!OURS.test(url.pathname)) return false
  void (async () => {
    try {
      const key = keyOf(req)
      const ask: Prosba = {req, res, url, game: game(), player: playerOf(key, game()), key}
      for (const run of TRASY) if (await run(ask)) return
      json(res, 404, {error: 'Nie ma takiego adresu'})
    } catch (error) {
      // Bez treści żądania: mogłaby zawierać klucz albo adres e-mail
      console.error('[api]', url.pathname, error instanceof Error ? error.message : error)
      if (!res.headersSent) json(res, 500, {error: 'Coś się zacięło, spróbuj jeszcze raz'})
    }
  })()
  return true
}
