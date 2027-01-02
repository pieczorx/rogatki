import {describe, expect, it} from 'vitest'
import {drogaMiedzy} from './woda.ts'
import {statek, zatrudnij} from './promy-pomoc.ts'
import {dajMaterialy, dokoncz, raise, TestGame} from './pomoc.ts'
import {armadaOf, getOn, ownStatek} from '../src/server/sim/statki.ts'
import {jakoPrzystan} from '../src/server/sim/promy.ts'
import {pirsyPrzy} from '../src/server/sim/pirsy.ts'
import {zasob} from '../src/server/sim/paliwo.ts'
import {stanSurowcow} from '../src/server/sim/klopoty.ts'
import {Store} from '../src/server/store.ts'
import type {Building, Player, Statek, Station} from '../src/server/types.ts'
import {przedZlozem} from '../src/shared/brzeg.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {DX, DY, SIDES} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {odstep, polaBudynku, PROMIEN_TRAGARZA} from '../src/shared/transport.ts'
import {isBuildable, isMorze, isWater} from '../src/shared/worldgen.ts'

// Cała droga paliwa, od pola ropy do pełnego zbiornika, rozegrana zwykłymi czynnościami gracza

/** Pole ropy najbliżej lądu: kurs ma być krótki, żeby test nie pływał godzinami */
function przybrzezne(g: TestGame): {x: number; y: number} {
  const {gen} = g.world
  const daleko = ({x, y}: {x: number; y: number}): number => {
    for (let r = 10; r < 60; r += 2)
      for (let a = 0; a < 24; a++)
        if (!isWater(gen.kind(Math.round(x + Math.cos(a / 3.8) * r), Math.round(y + Math.sin(a / 3.8) * r)))) return r
    return 99
  }
  return gen
    .ropaIn(-900, -900, 900, 900)
    .map(d => ({d, r: daleko(d)}))
    .toSorted((a, b) => a.r - b.r)[0]!.d
}

function naPoklad(g: TestGame, p: Player, x: number, y: number): void {
  const lodz: Statek = {
    id: g.world.newId(),
    type: 'lodka',
    name: 'Szalupa',
    color: '#fff',
    owner: p.id,
    x,
    y,
    angle: 0,
    v: 0,
    fuel: 1,
    sail: 0,
    helm: null
  }
  g.world.addStatek(lodz)
  ownStatek(armadaOf(g.game), lodz)
  getOn(g.game, p, lodz)
}

/** Przystań na brzegu, do której ten statek naprawdę dopłynie z pirsu */
function przystan(g: TestGame, p: Player, pirs: Station, typ: string): Station {
  const odmowy = new Set<string>()
  const pola = Array.from({length: 6400}, (_, i) => ({x: pirs.x - 40 + (i % 80), y: pirs.y - 40 + Math.floor(i / 80)})).toSorted(
    (a, b) => Math.hypot(a.x - pirs.x, a.y - pirs.y) - Math.hypot(b.x - pirs.x, b.y - pirs.y)
  )
  for (const {x, y} of pola) {
    if (!isMorze(g.world.kind(x, y))) continue
    const d = SIDES.find(one => isBuildable(g.world.kind(x + DX[one], y + DY[one])))
    if (d === undefined) continue
    g.put(p, x + DX[d], y + DY[d])
    const r = g.game.act(p.id, {t: 'stacja', layer: 'woda', x, y, type: 'woda-pomost'})
    if (!r.ok) {
      odmowy.add(say(r.error))
      continue
    }
    const s = g.world.stations.get(r.id!)!
    if (drogaMiedzy(g, typ, jakoPrzystan(pirs), jakoPrzystan(s))) return s
  }
  throw new Error(`Nie ma przystani: ${[...odmowy].join(' | ')}`)
}

describe('droga paliwa', () => {
  it('od pola ropy, przez statek i rafinerię, aż do zbiornika stacji', () => {
    const g = new TestGame(new Store(':memory:'), 1)
    const p = g.join('nafciarz')
    Object.assign(p, {level: 40, money: 1e8})
    const pole = przybrzezne(g)
    naPoklad(g, p, pole.x + 5, pole.y + 12)

    dajMaterialy(g, p, 'platforma')
    const d = przedZlozem(buildingType('platforma'))
    g.put(p, pole.x, pole.y)
    const platforma: Building = g.world.buildings.get(
      g.do(p, {t: 'budynek', type: 'platforma', x: pole.x - d, y: pole.y - d, turn: 0}).id!
    )!
    dokoncz(g)
    const [pirs] = pirsyPrzy(g.game, platforma)
    p.statek = null

    const port = przystan(g, p, pirs!, 'kuter')
    const rafineria = raise(g, p, 'rafineria', port)
    rafineria.staff = 1
    const stacja = raise(g, p, 'dystrybutor', rafineria)
    g.do(p, {t: 'podlacz', id: rafineria.id})
    // Platforma stoi bliżej niż tragarze chodzą po lądzie, ale między nią a brzegiem jest woda
    expect(odstep(polaBudynku(platforma), polaBudynku(rafineria))).toBeLessThan(PROMIEN_TRAGARZA)
    const trasy = [...g.world.tragarze.values()].map(t => [t.z, t.do])
    expect(trasy).toContainEqual([platforma.id, pirs!.id])
    expect(trasy).toContainEqual([port.id, rafineria.id])
    expect(trasy).toContainEqual([rafineria.id, stacja.id])
    expect(trasy.filter(([z, cel]) => z === platforma.id && cel !== pirs!.id)).toEqual([])
    for (const z of [platforma.id, pirs!.id])
      expect(g.refusal(p, {t: 'tragarze', z, do: rafineria.id, ile: 2, towary: null, zostaw: null})).toContain('po wodzie')

    // Bez statku ropa zostaje na pirsie, a na stacji nic nie przybywa
    const przed = zasob(g.game, stacja)
    g.run(120)
    expect(rafineria.stock.ropa ?? 0).toBe(0)
    expect(pirs!.cargo.ropa).toBeGreaterThan(5)
    expect(zasob(g.game, stacja)).toBeLessThanOrEqual(przed)

    zatrudnij(g, p, statek(g, p, 'kuter', pirs!), [pirs!, port])
    g.run(60 * 20, () => zasob(g.game, stacja) > przed + 20)
    expect(zasob(g.game, stacja)).toBeGreaterThan(przed + 20)
    expect(stanSurowcow(g.game, p).zaklady.find(z => z.id === stacja.id)!.klopot).toBeUndefined()
  })
})
