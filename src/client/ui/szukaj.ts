import {BUILDING_LIST, buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {NAJWIECEJ_TYPOW} from '../../shared/szukanie.ts'
import {actions, phone} from '../state.ts'
import {world} from '../world.ts'
import type {IKONY} from './ikony.ts'
import {mojeMiejsce, znaneStacje} from './pamiec.ts'

export interface Wynik {
  klucz: string
  nazwa: string
  /** Co to jest, małymi literami pod nazwą */
  co: string
  ikona: keyof typeof IKONY
  x: number
  y: number
  /** Bok budynku, a przy reszcie zero */
  rozmiar: number
  far: number
  /** Osoba, a nie miejsce: cel idzie za nią */
  znajomy?: number
}

/** „Łódź” znajdzie też ktoś, kto pisze „lodz”: telefon i cudza klawiatura nie mają polskich liter */
export const bezOgonkow = (s: string): string =>
  s
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** Każde słowo pytania ma zaczynać któreś słowo nazwy, w dowolnej kolejności */
export function pasuje(fraza: string, nazwa: string): boolean {
  const slowa = bezOgonkow(nazwa).split(' ')
  return bezOgonkow(fraza)
    .split(' ')
    .every(f => slowa.some(s => s.startsWith(f)))
}

const WARSTWY = {
  rail: {co: tr('przystanek kolejowy'), ikona: 'stacja'},
  tram: {co: tr('przystanek tramwajowy'), ikona: 'tramwaj'},
  bus: {co: tr('przystanek autobusowy'), ikona: 'autobus'},
  woda: {co: tr('przystań'), ikona: 'kotwica'}
} as const

/** Nieodkryte ma zostać niespodzianką, więc wyniki są tylko z miejsc, które gracz ma już na mapie */
const znam = (x: number, y: number): boolean => world.explored.has(chunkAt(x, y))

/** Rodzaje budynków o takiej nazwie. Gdzie stoją, wie serwer, bo przeglądarka zna tylko okolicę. */
export const typyO = (fraza: string): string[] =>
  BUILDING_LIST.filter(b => pasuje(fraza, tr(b.name)))
    .slice(0, NAJWIECEJ_TYPOW)
    .map(b => b.id)

export const budynkiO = async (fraza: string): Promise<readonly PlaceInfo[]> => {
  const types = typyO(fraza)
  if (!types.length) return []
  const wynik = await actions.act({t: 'szukaj', types})
  return (wynik.ok && wynik.znalezione) || []
}

/** Znajomi, miejscowości, przystanki i budynki, od najbliższego */
export function wyniki(fraza: string, budynki: readonly PlaceInfo[], ile = 14): Wynik[] {
  if (!bezOgonkow(fraza)) return []
  const tu = mojeMiejsce()
  const out: Omit<Wynik, 'far'>[] = []
  for (const z of phone.state?.friends ?? [])
    if (z.at && pasuje(fraza, z.name))
      out.push({klucz: `z${z.id}`, nazwa: z.name, co: tr('teraz w grze'), ikona: 'osoba', x: z.at.x, y: z.at.y, rozmiar: 0, znajomy: z.id})
  for (const t of world.towns.values())
    if (znam(t.x, t.y) && pasuje(fraza, t.name))
      out.push({klucz: `m${t.id}`, nazwa: t.name, co: tr('miejscowość'), ikona: 'miasto', x: t.x, y: t.y, rozmiar: 0})
  for (const s of znaneStacje().values())
    if (znam(s.x, s.y) && pasuje(fraza, s.name))
      out.push({klucz: `s${s.id}`, nazwa: s.name, ...WARSTWY[s.layer], x: s.x + 0.5, y: s.y + 0.5, rozmiar: 0})
  for (const b of budynki) {
    const {name, size} = buildingType(b.type)
    if (pasuje(fraza, tr(name))) {
      const wsi = world.townAt(Math.floor(b.x), Math.floor(b.y))?.name
      out.push({klucz: `b${b.id}`, nazwa: tr(name), co: wsi ?? tr('budynek'), ikona: 'budynki', x: b.x, y: b.y, rozmiar: size})
    }
  }
  return out
    .map(w => Object.assign(w, {far: Math.hypot(w.x - tu.x, w.y - tu.y)}))
    .sort((a, b) => a.far - b.far)
    .slice(0, ile)
}
