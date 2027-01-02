import {describe, expect, it} from 'vitest'
import {expire} from '../src/server/do/ziemia.ts'
import type {Building, Player, Station} from '../src/server/types.ts'
import {stopTypeOf, wartosc} from '../src/shared/catalog/przystanki.ts'
import {CENA_BRAMKI, CENA_TASMY, przySciane, ulozTasme} from '../src/shared/tasmy.ts'
import {polaBudynku} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {DEED_MS, landPrice, plotAt, priceOf} from '../src/shared/ziemia.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

/** Dwa końce na ziemi jednej osoby i ktoś, kto tę ziemię kupuje */
function laka(): {g: Kraina; ola: Player} {
  const g = new Kraina()
  g.dopinaj = false
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  g.put(g.p, X + 10, Y + 1)
  const ola = Object.assign(g.join('ola'), {money: 1e7, level: 30})
  g.put(ola, X + 10, Y + 1)
  return {g, ola}
}
const akt = (g: Kraina, plot: number, until: number, price: number | null = null): void =>
  g.world.setParcel({id: plot, owner: g.p.id, until, price})
const podBudynkiem = (b: Building): number[] => [...new Set(polaBudynku(b).map(q => plotAt(q.x, q.y)))]
const zatrudnij = (g: Kraina, z: {id: number}, cel: {id: number}): void =>
  void g.do(g.p, {t: 'tragarze', z: z.id, do: cel.id, ile: 2, towary: null, zostaw: null})

describe('tragarze i taśmy przy sprzedaży ziemi', () => {
  it('kto kupi działkę z hutą, ten płaci odtąd jej tragarzom', () => {
    const {g, ola} = laka()
    const rampa: Station = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 4, 4)
    for (const plot of podBudynkiem(huta)) akt(g, plot, g.now + DEED_MS, 1000)
    zatrudnij(g, rampa, huta)
    const [plot] = podBudynkiem(huta)
    g.do(ola, {t: 'kup-dzialke', plot: plot!, price: 1e6})
    expect(huta.owner).toBe(ola.id)
    g.run(2)
    expect([...g.world.tragarze.values()].map(t => t.owner)).toEqual([ola.id])
  })

  it('tragarze z rampy, która przeszła z wygasłą działką, zmieniają szefa razem z nią', () => {
    const {g, ola} = laka()
    const rampa: Station = g.stop('Rampa', 0)
    const huta = g.budynek('huta', 4, 4)
    const plot = plotAt(rampa.x, rampa.y)
    akt(g, plot, g.now - 1000)
    expire(g.game, plot)
    expect(priceOf(g.world, plot)).toBeGreaterThanOrEqual(landPrice(g.world.gen, plot) + wartosc(stopTypeOf(rampa)))
    zatrudnij(g, rampa, huta)
    g.do(ola, {t: 'kup-dzialke', plot, price: 1e6})
    expect(rampa.owner).toBe(ola.id)
    g.run(2)
    expect([...g.world.tragarze.values()].map(t => t.owner)).toEqual([ola.id])
  })

  it('taśma idzie z działką i jest w cenie wygasłej, więc na jej rozbiórce nie da się zarobić', () => {
    const {g, ola} = laka()
    const [halda, hala] = [g.budynek('halda', 0, 0), g.budynek('hala-magazyn', 24, 0)]
    const path = ulozTasme(
      g.world,
      g.p.id,
      przySciane(g.world, g.p.id, polaBudynku(halda)),
      przySciane(g.world, g.p.id, polaBudynku(hala))
    )!
    g.do(g.p, {t: 'tasma', path: path.map(q => [q.x, q.y]), z: halda.id, do: hala.id})
    const srodek = path[Math.floor(path.length / 2)]!
    const plot = plotAt(srodek.x, srodek.y)
    const tu = path.filter(q => plotAt(q.x, q.y) === plot)
    akt(g, plot, g.now - 1000)
    expire(g.game, plot)
    const bramek = tu.reduce((sum, q) => sum + (g.world.tasma(q.x, q.y)!.bramki?.length ?? 0), 0)
    expect(priceOf(g.world, plot)).toBe(landPrice(g.world.gen, plot) + tu.length * CENA_TASMY + bramek * CENA_BRAMKI)
    g.do(ola, {t: 'kup-dzialke', plot, price: 1e6})
    for (const q of path) expect(g.world.tasma(q.x, q.y)!.owner).toBe(plotAt(q.x, q.y) === plot ? ola.id : g.p.id)
  })
})
