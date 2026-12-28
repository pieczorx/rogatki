import {type Here, useHere} from '../strona.ts'
import {imageOf, itemOf, nameOf, splitRef} from './dzialy.ts'
import {type Say, sayIn} from './slowa.ts'
import type {Item, Ref, Section} from './typy.ts'

export interface Linked {
  href: string
  name: string
  image: string
  ground: boolean
}

/** To samo co `useHere`, a do tego rzeczy z bazy */
export function useBaza(): Here & {
  say: Say
  /** Strona rzeczy albo jej karta w dziale */
  link: (ref: Ref) => Linked
  hrefTo: (section: Section, item: Item) => string
  guides: (ids: readonly string[]) => {href: string; name: string}[]
} {
  const here = useHere()
  const say = sayIn(here.lang)
  const hrefTo = (section: Section, item: Item): string =>
    section.pages ? here.href(`baza/${section.id}/${item.id}`) : `${here.href(`baza/${section.id}`)}#${item.id}`
  return {
    ...here,
    say,
    hrefTo,
    link: ref => {
      const {section} = splitRef(ref)
      const item = itemOf(ref)
      return {href: hrefTo(section, item), name: nameOf(say, item), image: imageOf(section, item), ground: section.ground === true}
    },
    guides: ids =>
      [...new Set(ids)].flatMap(id => {
        // Poradniki powstają osobno, więc brakujący nie może zatrzymać budowania całej bazy
        try {
          return [{href: here.href(`wiki/${id}`), name: here.titleOf(`wiki/${id}`)}]
        } catch {
          return []
        }
      })
  }
}
