import {LANGUAGES, type LangId} from '../../shared/i18n/jezyki.ts'
import {translate} from '../../shared/i18n/tlumacz.ts'
import Baza from '../Baza.vue'
import BazaDzial from '../BazaDzial.vue'
import BazaRzecz from '../BazaRzecz.vue'
import {descriptionOf, imageOf, nameOf, SECTIONS, slugOf, titleOf, TOTAL} from '../baza/dzialy.ts'
import {sayIn} from '../baza/slowa.ts'
import {DEPARTMENTS, LABELS} from '../tresc/baza.ts'
import type {Page, Texts} from '../typy.ts'

const ROOT: Texts = {en: '/items', pl: '/przedmioty'}
const CARD: Texts = {en: '/og/baza-en.jpg', pl: '/og/baza-pl.jpg'}
const inEach = (make: (lang: LangId) => string): Texts => Object.fromEntries(LANGUAGES.map(l => [l.id, make(l.id)])) as Texts
const counted = (texts: Texts, n: number): Texts => inEach(lang => translate(lang, texts[lang], {n}))

const list = (name: string, ids: readonly {name: string; url: string}[]): object => ({
  '@type': 'ItemList',
  name,
  numberOfItems: ids.length,
  itemListElement: ids.map((i, at) => ({'@type': 'ListItem', position: at + 1, ...i}))
})

/** Baza: wejście, działy i strona każdej większej rzeczy. Wszystko powstaje z katalogów gry. */
export const baza = (): Page[] => [
  {
    id: 'baza',
    path: ROOT,
    title: LABELS.title,
    name: {en: 'Item database', pl: 'Baza przedmiotów'},
    description: counted(LABELS.description, TOTAL),
    image: CARD,
    assets: ['baza'],
    component: Baza,
    priority: 0.8,
    ld: (lang, address) => [
      list(
        LABELS.title[lang],
        SECTIONS.map(s => ({name: DEPARTMENTS[s.id].name[lang], url: address(`baza/${s.id}`)}))
      )
    ]
  },
  ...SECTIONS.flatMap((section): Page[] => {
    const {name, title, description} = DEPARTMENTS[section.id]
    const id = `baza/${section.id}`
    const path = inEach(lang => `${ROOT[lang]}/${section.slug[lang]}`)
    return [
      {
        id,
        path,
        title,
        name,
        description: counted(description, section.items.length),
        image: CARD,
        assets: ['baza'],
        component: BazaDzial,
        props: {section},
        parents: ['baza'],
        priority: 0.7,
        ld: (lang, address) => [
          list(
            title[lang],
            section.items.map(item => ({
              name: nameOf(sayIn(lang), item),
              url: section.pages ? address(`${id}/${item.id}`) : `${address(id)}#${item.id}`
            }))
          )
        ]
      },
      ...(section.pages ? section.items : []).map((item): Page => ({
        id: `${id}/${item.id}`,
        path: inEach(lang => `${path[lang]}/${slugOf(section, item, lang)}`),
        title: inEach(lang => titleOf(sayIn(lang), section, item)),
        name: inEach(lang => nameOf(sayIn(lang), item)),
        description: inEach(lang => descriptionOf(sayIn(lang), section, item)),
        image: imageOf(section, item),
        assets: ['baza'],
        component: BazaRzecz,
        props: {section, item},
        parents: ['baza', id],
        priority: 0.5
      }))
    ]
  })
]
