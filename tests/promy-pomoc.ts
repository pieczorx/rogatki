import {expect} from 'vitest'
import {armadaOf} from '../src/server/sim/statki.ts'
import type {Player, Statek, Station} from '../src/server/types.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import type {TestGame} from './pomoc.ts'
import {brzegi} from './woda.ts'
interface Linia {
  g: TestGame
  p: Player
  stacje: Station[]
}

/** Przystanie na prawdziwych brzegach jednej wody, postawione zwykłą czynnością */
export function linia(g: TestGame, ile: number, opcje: Parameters<typeof brzegi>[2] = {}, rodzaj = 'woda-pomost'): Linia {
  const p = g.join('ala')
  p.level = 40
  p.money = 1e9
  // Nie na każdym brzegu zmieści się pomost, więc kandydatów jest więcej, niż potrzeba
  const stacje: Station[] = []
  const odmowy: string[] = []
  for (const b of brzegi(g, ile + 2, opcje)) {
    if (stacje.length === ile) break
    g.put(p, b.x + b.lx, b.y + b.ly)
    const result = g.game.act(p.id, {t: 'stacja', layer: 'woda', x: b.x, y: b.y, type: rodzaj})
    if (result.ok) stacje.push(g.world.stations.get(result.id!)!)
    else odmowy.push(say(result.error))
  }
  expect(stacje.length, odmowy.join()).toBe(ile)
  return {g, p, stacje}
}

export function statek(g: TestGame, p: Player, type: string, przy: Station): Statek {
  const s: Statek = {
    id: g.world.newId(),
    type,
    name: 'Próba',
    color: statekType(type).colors[0]!,
    owner: p.id,
    x: przy.x + 0.5,
    y: przy.y + 0.5,
    angle: 0,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(s)
  const set = armadaOf(g.game).owned.get(p.id)
  if (set) set.add(s)
  else armadaOf(g.game).owned.set(p.id, new Set([s]))
  return s
}

/** Pyta o kurs tak jak panel: co chwilę, dopóki serwer liczy */
export function zapytaj<T extends {pending?: true}>(g: TestGame, pytanie: () => T): T {
  for (let i = 0; i < 600; i++) {
    const odp = pytanie()
    if (!odp.pending) return odp
    g.run(0.1)
  }
  throw new Error('Serwer liczy bez końca')
}

export const zatrudnij = (g: TestGame, p: Player, s: Statek, stacje: readonly Station[]): number => {
  const {id} = g.do(p, {t: 'kapitan', statek: s.id})
  g.do(p, {t: 'zatrudnij', train: id!, stops: stacje.map(o => o.id), tryb: 'wahadlo'})
  return id!
}
