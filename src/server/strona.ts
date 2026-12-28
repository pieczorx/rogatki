import type {IncomingMessage, ServerResponse} from 'node:http'
import {isLang, type LangId} from '../shared/i18n/jezyki.ts'
import type {Game} from './game.ts'
import type {Inserts} from './www.ts'

/** Kawałki stron, które zna tylko działający świat. Nazwy odpowiadają znacznikom `<!--wstaw:nazwa-->`. */
const PARTS: Readonly<Record<string, (g: Game, lang: LangId) => string>> = {}

export const inserts = (game: () => Game): Inserts =>
  Object.fromEntries(Object.entries(PARTS).map(([name, make]) => [name, (lang: LangId) => make(game(), lang)]))

/** /api/wstawka/<nazwa>/<język>: ten sam kawałek osobno, do odświeżania na stronie i do pracy z Vite */
export function siteApi(req: IncomingMessage, res: ServerResponse, game: () => Game): boolean {
  const [, name = '', lang] = /^\/api\/wstawka\/([\w-]+)\/([a-z-]+)$/.exec((req.url ?? '').split('?')[0]!) ?? []
  const make = PARTS[name]
  if (!make || !isLang(lang)) return false
  res.writeHead(200, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=20'}).end(make(game(), lang))
  return true
}
