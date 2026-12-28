import {existsSync} from 'node:fs'
import type {Here} from '../strona.ts'
import type {Address} from './markdown.ts'

/**
 * Z `LUZEM=1` brakująca strona albo obrazek tylko się wypisuje: tak buduje się jedną część serwisu, zanim powstaną inne.
 * Bez tej zmiennej zatrzymuje budowanie.
 */
const LOOSE = process.env.LUZEM === '1'

const said = new Set<string>()
function missing(what: string): null {
  if (!LOOSE) throw new Error(what)
  if (!said.has(what)) console.warn(`[wiki] ${what}`)
  said.add(what)
  return null
}

export const addressFrom =
  (here: Here): Address =>
  id => {
    try {
      return here.href(id)
    } catch (error) {
      return missing((error as Error).message)
    }
  }

export function needImage(image: string, page: string): void {
  if (!existsSync(`public${image}`)) missing(`Nie ma obrazka ${image} (na stronie ${page})`)
}

/** Ten sam obrazek jako JPG na kartę w komunikatorze */
export function cardOf(image: string): string {
  const card = image.replace('/obrazy/wiki/', '/og/wiki/').replace('.webp', '.jpg')
  needImage(card, 'karta w komunikatorze')
  return card
}

/** Mały obrazek na kartę; robi go `scripts/obrazki-wiki.mjs`, a bez niego idzie duży */
export function thumbOf(image: string): string {
  const small = image.replace('/obrazy/wiki/', '/obrazy/wiki/male/')
  return existsSync(`public${small}`) ? small : image
}
