import {describe, expect, it} from 'vitest'
import {stronaPojazdu} from '../src/server/sim/perony.ts'
import type {Station, Train} from '../src/server/types.ts'
import {naPrzeciw, postoje} from '../src/shared/przystanki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Plac} from './plac.ts'

// Przystanek z dwoma torami: pociągi biorą ten wolny, a gracz może w kursie wybrać jeden na stałe

const X = 3000
const Y = 3000

/** Pusta łąka z linią długą na 160 pól, po której środku biegną dwa tory */
function plac(): Plac {
  const g = new Plac()
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  for (let x = -5; x < 170; x++) for (let y = -9; y < 10; y++) if (g.world.road(X + x, Y + y)) g.world.setTile('road', X + x, Y + y, 0)
  for (const b of [...g.world.buildings.values()]) if (Math.abs(b.y - Y) < 20 && b.x > X - 20 && b.x < X + 190) g.world.removeBuilding(b)
  g.tor([
    [0, 0],
    [160, 0]
  ])
  g.tor([
    [34, 0],
    [35, 1],
    [125, 1],
    [126, 0]
  ])
  return g
}
function stacja(g: Plac, type: string, x: number): Station {
  g.put(g.p, X + x, Y + 2)
  return g.world.stations.get(g.do(g.p, {t: 'stacja', layer: 'rail', x: X + x, y: Y, type}).id!)!
}
interface Ruch {
  kursow: number
  /** Ile razy ktoś stanął na pierwszym i na drugim torze stacji B */
  tory: [number, number]
}
function jezdzij(g: Plac, pociagi: readonly Train[], b: Station, sekund: number): Ruch {
  const out: Ruch = {kursow: 0, tory: [0, 0]}
  const byl = new Map<Train, number>()
  const stal = new Map<Train, boolean>()
  g.run(sekund, () => {
    for (const t of pociagi) {
      if (byl.get(t) !== t.next) out.kursow++
      byl.set(t, t.next)
      const stoi = t.status === 'stacja' && Math.abs(t.motion.x - b.x) < 14
      if (stoi && !stal.get(t)) out.tory[stronaPojazdu(t, b, postoje(g.world, b)[1])]++
      stal.set(t, stoi)
    }
  })
  return out
}
const pociagi = (g: Plac, stops: Station[], ile: number): Train[] =>
  Array.from({length: ile}, (_, i) => {
    const t = g.pociag('sa133', [40, 60, 80, 115][i]!, 0, {name: `P${i}`})
    g.zatrudnij(t, stops, 'wahadlo')
    return t
  })

describe('końcowa stacja z dwoma torami', () => {
  it.each(['rail-wyspa', 'rail-kladka'])('%s przyjmuje dwa pociągi naraz, zamiast trzymać drugi w polu', type => {
    const g = plac()
    const [a, b] = [stacja(g, type, 14), stacja(g, type, 146)]
    const {kursow, tory} = jezdzij(g, pociagi(g, [a, b], 4), b, 900)
    // Dawniej wszystkie cztery czekały na ten sam tor i kursów było nie więcej niż 115
    expect(Math.min(...tory)).toBeGreaterThan(Math.max(...tory) * 0.3)
    expect(kursow).toBeGreaterThan(140)
  }, 120_000)
})

describe('wybór toru w kursie', () => {
  it('pociąg staje tylko na wybranym, a po cofnięciu wyboru znowu na wolnym', () => {
    const g = plac()
    const [a, b] = [stacja(g, 'rail-wyspa', 14), stacja(g, 'rail-wyspa', 146)]
    const [t] = pociagi(g, [a, b], 1)
    for (const peron of [1, 0] as const) {
      const {perony} = g.do(g.p, {t: 'ustaw-peron', train: t!.id, station: b.id, peron})
      expect(perony!.find(q => q.station === b.id)!.wybrany).toBe(peron)
      expect(perony!.find(q => q.station === a.id)!.wybrany).toBeUndefined()
      // Ten, do którego już jechał, jeszcze się nie liczy
      jezdzij(g, [t!], b, 60)
      const {tory} = jezdzij(g, [t!], b, 200)
      expect(tory[peron]).toBeGreaterThan(2)
      expect(tory[1 - peron]).toBe(0)
    }
    g.do(g.p, {t: 'ustaw-peron', train: t!.id, station: b.id, peron: null})
    expect(t!.perony).toBeUndefined()
  }, 120_000)

  it('opis mówi, który tor leży z której strony', () => {
    const g = plac()
    const [a, b] = [stacja(g, 'rail-wiata', 14), stacja(g, 'rail-wyspa', 146)]
    const [t] = pociagi(g, [a, b], 1)
    const perony = g.do(g.p, {t: 'perony', train: t!.id}).perony!
    expect(perony.map(q => q.station)).toEqual([b.id])
    const [q, w] = perony[0]!.tory
    expect(w).toMatchObject(naPrzeciw(g.world, b)!)
    expect(new Set([q.strona, w.strona])).toEqual(new Set([0, 4]))
    expect(q.strona).toBe(q.y < w.y ? 0 : 4)
    expect(g.refusal(g.p, {t: 'ustaw-peron', train: t!.id, station: a.id, peron: 1})).toContain('tylko jeden tor')
  })

  it('tor bez rozjazdu odmawia, a gdy rozjazd zniknie później, pociąg staje na drugim', () => {
    const g = plac()
    const [a, b] = [stacja(g, 'rail-wiata', 14), stacja(g, 'rail-wyspa', 146)]
    const [t] = pociagi(g, [a, b], 1)
    g.do(g.p, {t: 'ustaw-peron', train: t!.id, station: b.id, peron: 1})
    // Obie zwrotnice drugiego toru rozebrane
    const drugi = naPrzeciw(g.world, b)!
    for (let x = 126; x < 160; x++)
      for (let y = -6; y <= 6; y++) {
        if (y === 0 || !g.world.rail(X + x, Y + y)) continue
        if (Y + y !== drugi.y || Math.abs(X + x - drugi.x) > 3) g.world.setTile('rail', X + x, Y + y, 0)
      }
    for (let x = 126; x < 159; x++) g.world.setTile('rail', X + x, Y, x === 126 ? g.world.rail(X + x, Y) : 0b1000100)
    g.game.network.joined(
      'rail',
      Array.from({length: 33}, (_, i) => ({x: X + 126 + i, y: Y}))
    )
    const {tory} = jezdzij(g, [t!], b, 200)
    expect(tory[0]).toBeGreaterThan(1)
    expect(tory[1]).toBe(0)
    g.do(g.p, {t: 'ustaw-peron', train: t!.id, station: b.id, peron: null})
    expect(g.refusal(g.p, {t: 'ustaw-peron', train: t!.id, station: b.id, peron: 1})).toContain('Brakuje rozjazdu')
  }, 120_000)

  it('nowy kurs zapomina tor przystanku, którego w nim nie ma', () => {
    const g = plac()
    const [a, b, c] = [stacja(g, 'rail-wiata', 14), stacja(g, 'rail-wyspa', 146), stacja(g, 'rail-wiata', 80)]
    const [t] = pociagi(g, [a, b], 1)
    g.do(g.p, {t: 'ustaw-peron', train: t!.id, station: b.id, peron: 1})
    g.zatrudnij(t!, [a, c, b], 'wahadlo')
    expect(t!.perony).toEqual({[b.id]: 1})
    g.zatrudnij(t!, [a, c], 'wahadlo')
    expect(t!.perony ?? {}).toEqual({})
  })
})
