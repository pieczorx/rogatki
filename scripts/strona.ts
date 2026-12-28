/**
 * Składa gotowe strony po `vite build`: dokument na każdą stronę i język, gra pod swoim adresem, mapa strony, robots
 * i `dist/strony.json`, z którego serwer wie, co stoi pod którym adresem.
 */
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {createServer} from 'vite'
import type {Site} from '../src/server/www.ts'
import type {LangId} from '../src/shared/i18n/jezyki.ts'
import type {Asset} from '../src/strona/typy.ts'

const OUT = 'dist/public'
interface Chunk {
  file: string
  css?: string[]
  imports?: string[]
}
const manifest = JSON.parse(readFileSync(join(OUT, '.vite/manifest.json'), 'utf8')) as Record<string, Chunk>
const read = (file: string): string => readFileSync(join(OUT, file), 'utf8')

const stylesOf = (key: string, seen = new Set<string>()): string[] => {
  if (seen.has(key)) return []
  seen.add(key)
  const chunk = manifest[key]!
  return [...(chunk.imports ?? []).flatMap(i => stylesOf(i, seen)), ...(chunk.css ?? [])]
}
/** Style w środku dokumentu, bo wtedy pierwszy obraz nie czeka na drugi plik */
const tags = (assets: readonly Asset[], lang: LangId): string => {
  const keys = assets.map(a => `src/strona/klient/${a}.ts`)
  const css = [...new Set(keys.flatMap(k => stylesOf(k)))].map(read).join('')
  const js = keys.map(k => manifest[k]!.file).filter(file => read(file).trim().length > 1)
  // Znaki spoza podstawowego alfabetu są w osobnych plikach, a angielski ich nie potrzebuje
  const fonts = [...css.matchAll(/url\(([^)]+-latin-(ext-)?wght-normal[^)]+\.woff2)\)/g)].filter(m => !m[2] || lang !== 'en').map(m => m[1])
  const preload = fonts.map(url => `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin>`).join('')
  return `${preload}<style>${css}</style>${js.map(file => `<script type="module" src="/${file}"></script>`).join('')}`
}

const vite = await createServer({server: {middlewareMode: true, hmr: false, watch: null}, appType: 'custom', logLevel: 'error'})
try {
  const {pages, render, staticFiles} = (await vite.ssrLoadModule('/src/strona/render.ts')) as typeof import('../src/strona/render.ts')
  const {pathOf, LANGUAGES, DEFAULT} = (await vite.ssrLoadModule('/src/strona/strona.ts')) as typeof import('../src/strona/strona.ts')
  const {gameDocument} = (await vite.ssrLoadModule('/src/strona/gra.ts')) as typeof import('../src/strona/gra.ts')
  const {ORIGIN} = (await vite.ssrLoadModule('/src/strona/adres.ts')) as typeof import('../src/strona/adres.ts')
  const game = read('gra.html')
  const site: Record<string, Site> = {}
  for (const page of pages.values()) {
    const paths = Object.fromEntries(LANGUAGES.map(l => [l.id, pathOf(page, l.id)])) as Site['paths']
    for (const {id: lang} of LANGUAGES) {
      const path = paths[lang]
      if (site[path]) throw new Error(`Dwie strony pod jednym adresem: ${path}`)
      const file = path === '/' ? 'index.html' : `${path.slice(1)}.html`
      site[path] = {file, lang, paths}
      mkdirSync(dirname(join(OUT, file)), {recursive: true})
      writeFileSync(join(OUT, file), page.component ? await render(page, lang, tags) : gameDocument(game, lang))
    }
  }
  for (const {path, body} of staticFiles()) {
    mkdirSync(dirname(join(OUT, path)), {recursive: true})
    writeFileSync(join(OUT, path), body)
  }
  rmSync(join(OUT, 'gra.html'))
  rmSync(join(OUT, '.vite'), {recursive: true})
  writeFileSync('dist/strony.json', JSON.stringify(site))

  const open = [...pages.values()].filter(p => !p.hidden)
  const entries = open.flatMap(page =>
    LANGUAGES.map(l => {
      const others = [...LANGUAGES.map(o => [o.id, pathOf(page, o.id)] as const), ['x-default', pathOf(page, DEFAULT)] as const]
      return `  <url>
    <loc>${ORIGIN}${pathOf(page, l.id)}</loc>${page.updated ? `\n    <lastmod>${page.updated}</lastmod>` : ''}
${others.map(([id, path]) => `    <xhtml:link rel="alternate" hreflang="${id}" href="${ORIGIN}${path}"/>`).join('\n')}
    <priority>${page.priority ?? 0.5}</priority>
  </url>`
    })
  )
  writeFileSync(
    join(OUT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`
  )
  if (!existsSync(join(OUT, 'robots.txt')))
    writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`)
  console.log(`Strony: ${Object.keys(site).length}`)
} finally {
  await vite.close()
}
