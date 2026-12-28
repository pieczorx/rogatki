import {type LangId, LANGUAGES} from '../../shared/i18n/jezyki.ts'
import {NAME, ORIGIN} from '../adres.ts'
import Poradnik from '../Poradnik.vue'
import {WIKI} from '../tresc/wiki.ts'
import type {Page, Texts} from '../typy.ts'
import {toArticle} from '../wiki/markdown.ts'
import {cardOf} from '../wiki/odnosniki.ts'
import {GUIDES, type Guide, pageId} from '../wiki/poradniki.ts'
import Wiki from '../Wiki.vue'

const texts = (of: (lang: LangId) => string): Texts => Object.fromEntries(LANGUAGES.map(l => [l.id, of(l.id)])) as Record<LangId, string>

/** Artykuł, a gdy poradnik prowadzi krok po kroku, to instrukcja */
function schemaOf(guide: Guide, lang: LangId, address: (id: string) => string): object {
  const {steps} = toArticle(guide.body[lang], () => null)
  const url = address(pageId(guide))
  const maker = {'@type': 'Organization', name: NAME, url: address('start')}
  const common = {
    description: guide.description[lang],
    image: ORIGIN + guide.image,
    inLanguage: lang,
    url,
    mainEntityOfPage: url,
    author: maker,
    publisher: maker,
    dateModified: guide.updated
  }
  return steps.length
    ? {
        '@type': 'HowTo',
        name: guide.title[lang],
        ...common,
        step: steps.map((text, i) => ({'@type': 'HowToStep', position: i + 1, text}))
      }
    : {'@type': 'Article', headline: guide.title[lang], ...common, articleSection: WIKI[lang].groups[guide.group].name}
}

/** Wiki: strona zbiorcza i poradniki z `tresc/wiki` */
export const wiki = (): Page[] => [
  {
    id: 'wiki',
    path: {en: '/wiki', pl: '/wiki'},
    title: texts(l => WIKI[l].title),
    name: texts(l => WIKI[l].name),
    description: texts(l => WIKI[l].description),
    image: {en: '/og/wiki-en.jpg', pl: '/og/wiki-pl.jpg'},
    assets: ['wiki'],
    component: Wiki,
    priority: 0.9,
    ld: (lang, address) => [
      {
        '@type': 'CollectionPage',
        name: WIKI[lang].title,
        description: WIKI[lang].description,
        inLanguage: lang,
        url: address('wiki'),
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: GUIDES.map((g, i) => ({'@type': 'ListItem', position: i + 1, name: g.name[lang], url: address(pageId(g))}))
        }
      }
    ]
  },
  ...GUIDES.map((guide): Page => ({
    id: pageId(guide),
    path: guide.path,
    title: guide.title,
    name: guide.name,
    description: guide.description,
    keywords: texts(l =>
      toArticle(guide.body[l], () => null)
        .sections.map(s => s.text)
        .join(' ')
    ),
    image: cardOf(guide.image),
    kind: 'article',
    component: Poradnik,
    props: {guide},
    assets: ['wiki'],
    parents: ['wiki'],
    updated: guide.updated,
    priority: 0.7,
    ld: (lang, address) => [schemaOf(guide, lang, address)]
  }))
]
