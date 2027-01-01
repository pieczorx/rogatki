import {readFile} from 'node:fs/promises'
import type {Plugin} from 'vite'
import type {LangId} from '../src/shared/i18n/jezyki.ts'
import type {Asset} from '../src/strona/typy.ts'

type Render = typeof import('../src/strona/render.ts')
type Banner = typeof import('../src/strona/pasek.ts')
type Site = typeof import('../src/strona/strona.ts')
type GameDoc = typeof import('../src/strona/gra.ts')
type Addresses = typeof import('../src/shared/i18n/adresy.ts')
type Adverts = typeof import('../src/strona/reklamy.ts')

/** W pracy nad stroną składa dokumenty na żywo, tak samo jak na produkcji robi to `scripts/strona.ts` */
export const strony = (game: string): Plugin => ({
  name: 'strony',
  apply: 'serve',
  configureServer(server) {
    const load = <T>(file: string): Promise<T> => server.ssrLoadModule(file) as Promise<T>
    const tags = (assets: readonly Asset[]): string =>
      assets
        .map(
          a => `<link rel="stylesheet" href="/src/strona/style/${a}.css"><script type="module" src="/src/strona/klient/${a}.ts"></script>`
        )
        .join('')
    server.middlewares.use((req, res, next) => {
      void (async () => {
        const url = (req.url ?? '/').split('?')[0]!
        if (req.method !== 'GET' || /^\/(?:@|api|socket\.io|banery\/|admin)/.test(url)) return next()
        if (/\.(json|xml)$/.test(url)) {
          const {staticFiles} = await load<Render>('/src/strona/render.ts')
          const file = staticFiles().find(f => f.path === url)
          if (file) return void res.setHeader('content-type', url.endsWith('.xml') ? 'application/xml' : 'application/json').end(file.body)
        }
        // Bez index.html Vite nie podaje żadnych dokumentów, a studio ma własne
        if (/^\/studio\/[\w-]+\.html$/.test(url)) {
          res.setHeader('content-type', 'text/html; charset=utf-8')
          return void res.end(await server.transformIndexHtml(url, await readFile(`.${url}`, 'utf8')))
        }
        if (/\.\w+$/.test(url)) return next()
        const {pages, render} = await load<Render>('/src/strona/render.ts')
        const {LANGUAGES, pathOf} = await load<Site>('/src/strona/strona.ts')
        const {banner, fill, marksIn, offerFor} = await load<Banner>('/src/strona/pasek.ts')
        const path = url.replace(/\/+$/, '') || '/'
        const all = [...pages.values()].flatMap(page => LANGUAGES.map(l => ({page, lang: l.id as LangId, path: pathOf(page, l.id)})))
        const found = all.find(a => a.path === path)
        const {movedTo} = await load<Addresses>('/src/shared/i18n/adresy.ts')
        const moved = found ? null : movedTo(path, p => all.some(a => a.path === p))
        if (moved) return void res.writeHead(301, {location: moved + (req.url ?? '').slice(url.length)}).end()
        const lost = all.find(a => a.page.id === '404' && (a.lang === 'en') === /^\/en(\/|$)/.test(url))
        const at = found ?? lost
        if (!at) return next()
        let html: string
        if (at.page.component) {
          html = await render(at.page, at.lang, tags)
          const offer = offerFor(at.lang, req.headers)
          const {wstawkiReklam} = await load<Adverts>('/src/strona/reklamy.ts')
          // Pytanie o zgodę jest tu takie jak na serwerze bez reklam
          const parts: Record<string, string> = {
            ...wstawkiReklam(at.lang, null, null, pathOf(pages.get('cookies')!, at.lang)),
            pasek: offer ? banner(offer, pathOf(at.page, offer)) : ''
          }
          for (const name of marksIn(html).filter(n => !(n in parts)))
            parts[name] = await fetch(`${game}/api/wstawka/${name}/${at.lang}`).then(
              r => (r.ok ? r.text() : ''),
              () => ''
            )
          html = fill(html, parts)
        } else {
          const {gameDocument} = await load<GameDoc>('/src/strona/gra.ts')
          html = gameDocument(await readFile('gra.html', 'utf8'), at.lang)
        }
        res.statusCode = at === lost ? 404 : 200
        res.setHeader('content-type', 'text/html; charset=utf-8')
        res.end(await server.transformIndexHtml(url, html))
      })().catch(next)
    })
  }
})
