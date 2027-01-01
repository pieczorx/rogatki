import {randomInt} from 'node:crypto'
import {czytajKod, KOD_ZNAKI, zapiszKod} from '../shared/moj-bilet.ts'
import {podaruj} from './bilet.ts'
import type {Game} from './game.ts'
import type {Player} from './types.ts'

/** Kod na bilet za darmo: do rozdania na streamie, w nagrodę albo na przeprosiny */
export interface Kod {
  id: number
  code: string
  months: number
  /** Tyle osób może go użyć */
  most: number
  /** Po tej chwili już nie działa */
  until?: number
  /** Dla właściciela gry: komu i za co */
  note?: string
  /** Kiedy go wyłączono; kto zdążył, temu bilet zostaje */
  revoked?: number
  made: number
  used: Uzyty[]
}
export interface Uzyty {
  player: number
  at: number
}

const save = (g: Game, k: Kod): void => g.world.touch('kod', k)

const losowy = (): string => zapiszKod(Array.from({length: 8}, () => KOD_ZNAKI[randomInt(KOD_ZNAKI.length)]).join(''))

export function zrobKody(g: Game, ile: number, about: {months: number; most: number; until?: number; note?: string}): Kod[] {
  const taken = new Set([...g.world.kody.values()].map(k => k.code))
  return Array.from({length: ile}, () => {
    let code = losowy()
    while (taken.has(code)) code = losowy()
    taken.add(code)
    const k: Kod = {id: g.world.newId(), code, ...about, made: Date.now(), used: []}
    g.world.kody.set(k.id, k)
    save(g, k)
    return k
  })
}

export function wylaczKod(g: Game, id: number): boolean {
  const k = g.world.kody.get(id)
  if (!k || k.revoked !== undefined) return false
  k.revoked = Date.now()
  save(g, k)
  return true
}

/** Powód, dla którego nikt już nie użyje tego kodu */
export const martwy = (k: Kod, now = Date.now()): string | null =>
  k.revoked !== undefined
    ? 'Ten kod już nie działa'
    : k.until !== undefined && k.until < now
      ? 'Ten kod stracił ważność'
      : k.used.length >= k.most
        ? 'Ten kod ktoś już wykorzystał'
        : null

/** `zgadl`: taki kod istnieje, więc nie liczy się to jako zgadywanie */
export function uzyjKodu(g: Game, p: Player, text: unknown): {months: number} | {error: string; zgadl: boolean} {
  const code = czytajKod(text)
  const k = code ? [...g.world.kody.values()].find(one => one.code === code) : undefined
  if (!k) return {error: 'Nie ma takiego kodu. Sprawdź, czy wszystko się zgadza.', zgadl: false}
  if (k.used.some(u => u.player === p.id)) return {error: 'Ten kod już u ciebie zadziałał', zgadl: true}
  const why = martwy(k)
  if (why) return {error: why, zgadl: true}
  k.used.push({player: p.id, at: Date.now()})
  save(g, k)
  podaruj(g, p.id, 'kod', `kod-${k.id}`, k.months)
  return {months: k.months}
}
