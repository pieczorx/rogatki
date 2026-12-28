import {createSSRApp, h} from 'vue'
import {renderToString} from 'vue/server-renderer'
import {type LangId, language} from '../shared/i18n/jezyki.ts'
import {install} from '../shared/i18n/tlumacz.ts'
import en from '../shared/i18n/en/index.ts'
import {headOf} from './glowa.ts'
import {HERE, hereOf} from './strona.ts'
import {allPages} from './strony/index.ts'
import type {Asset, Page} from './typy.ts'
import Uklad from './Uklad.vue'

install('en', en)

export {staticFiles} from './pliki.ts'

export const pages: ReadonlyMap<string, Page> = new Map(allPages().map(p => [p.id, p]))

/** Style i skrypty strony: na produkcji style są w środku HTML, a w pracy nad stroną podaje je Vite */
export type Tags = (assets: readonly Asset[], lang: LangId) => string

/** Gotowy dokument. W miejsca `<!--wstaw:nazwa-->` serwer wkłada to, co zna dopiero on: pasek języka, ranking i liczby. */
export async function render(page: Page, lang: LangId, tags: Tags): Promise<string> {
  const here = hereOf(pages, page, lang)
  const app = createSSRApp({render: () => h(Uklad, null, {default: () => h(page.component!, page.props)})})
  app.provide(HERE, here)
  const body = await renderToString(app)
  return `<!doctype html>
<html lang="${language(lang).id}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    ${headOf(pages, page, lang)}
    <meta name="theme-color" content="#101f3c">
    <link rel="icon" href="/favicon.ico" sizes="32x32">
    <link rel="icon" href="/ikona.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/ikona-180.png">
    ${tags(['podstawa', ...(page.assets ?? [])], lang)}
  </head>
  <body class="s-${page.id.split('/')[0]}">
    <!--wstaw:pasek-->
    ${body}
  </body>
</html>
`
}
