import {describe, expect, it} from 'vitest'
import {wDrodze} from '../src/server/sim/przewozy.ts'
import type {Building, Player} from '../src/server/types.ts'
import {tileKey} from '../src/shared/geo.ts'
import {beltLimit, transportLimit} from '../src/shared/limity.ts'
import {MAX_BRAMEK, przySciane, ulozTasme, zaDuzoBramek} from '../src/shared/tasmy.ts'
import {polaBudynku, type StanTransportu} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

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
const zatrudnij = (g: Kraina, p: Player, z: Building, cel: Building): void =>
  void g.do(p, {t: 'tragarze', z: z.id, do: cel.id, ile: 5, towary: null, zostaw: null})
const stan = (g: Kraina, p: Player, b: Building): StanTransportu => g.do(p, {t: 'transport', id: b.id}).transport!

describe('zgody i cudzy tragarze', () => {
  it('po cofnięciu zgody nikt już stąd nie nosi, a właściciel za nikogo nie płaci', () => {
    const {g, ola} = laka()
    g.p.friends = [ola.id]
    ola.friends = [g.p.id]
    g.do(g.p, {t: 'zgoda', player: ola.id, on: true})
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 500}})
    const huta = g.budynek('huta', 12, 0, {owner: ola})
    huta.staff = 0
    zatrudnij(g, ola, halda, huta)
    expect(g.run(60, () => (huta.stock.wegiel ?? 0) >= 10)).toBe(true)
    const kasa = g.p.money
    g.do(g.p, {t: 'zgoda', player: ola.id, on: false})
    g.run(1)
    const zostalo = g.razem('wegiel') - (huta.stock.wegiel ?? 0)
    g.run(60)
    expect(g.world.tragarze.size).toBe(0)
    expect(halda.stock.wegiel).toBe(zostalo)
    expect(g.p.money).toBe(kasa)
  })
})

describe('limity tras i taśm', () => {
  it('„Podłącz, co trzeba” liczy się do tego samego limitu co zatrudnianie', () => {
    const {g} = laka()
    g.p.level = 1
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const huta = g.budynek('huta', 12, 0)
    for (let i = 0; i < transportLimit(1); i++) g.world.addTragarze({id: g.world.newId(), owner: g.p.id, z: -i, do: -i - 1, ile: 1})
    expect(g.refusal(g.p, {t: 'podlacz', id: huta.id})).toMatch(/Masz już 110 tras tragarzy. Na więcej trzeba 2. poziomu/)
    expect(g.refusal(g.p, {t: 'tragarze', z: halda.id, do: huta.id, ile: 1, towary: null, zostaw: null})).toMatch(/Na więcej trzeba 2/)
    g.p.level = 3
    g.do(g.p, {t: 'podlacz', id: huta.id})
  })

  it('taśm i bramek też nie można mieć bez końca, a ta sama taśma ma ich najwyżej trzydzieści', () => {
    const {g} = laka()
    const [halda, huta] = [g.budynek('halda', 0, 0), g.budynek('huta', 12, 0)]
    const [od, dokad] = [halda, huta].map(b => przySciane(g.world, g.p.id, polaBudynku(b)))
    const path = ulozTasme(g.world, g.p.id, od!, dokad!)!
    const wez = {t: 'tasma', path: path.map(q => [q.x, q.y] as [number, number]), z: halda.id, do: huta.id} as const
    for (let i = 0; i < beltLimit(30); i++)
      g.world.putTasma({id: -i - 1, x: 100 + (i % 500), y: 100 + Math.floor(i / 500), m: 0, owner: g.p.id})
    expect(g.refusal(g.p, wez)).toMatch(/Masz już 4.000 pól taśm/)
    for (const t of g.world.tasmy.values()) g.world.removeTasma(t)
    g.do(g.p, wez)
    // Rząd pól, a na każdym bramka: trzydziesta jeszcze wchodzi
    const rzad = (n: number): {x: number; y: number; m: number; bramki: {dir: 0; wy: object}[]}[] =>
      Array.from({length: n}, (_, i) => ({x: X + i, y: Y + 60, m: 0b1000100, bramki: [{dir: 0, wy: {}}]}))
    expect(zaDuzoBramek(g.world, rzad(MAX_BRAMEK))).toBe(false)
    expect(zaDuzoBramek(g.world, rzad(MAX_BRAMEK + 1))).toBe(true)
  })

  it('kto klika bez opamiętania, ten chwilę poczeka', () => {
    const {g} = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const huta = g.budynek('huta', 12, 0)
    zatrudnij(g, g.p, halda, huta)
    const id = [...g.world.tragarze.keys()][0]!
    const zmien = {t: 'tragarze', id, z: halda.id, do: huta.id, ile: 3, towary: null, zostaw: null} as const
    for (let i = 0; i < 29; i++) g.do(g.p, zmien)
    expect(g.refusal(g.p, zmien)).toMatch(/Nie tak szybko/)
    g.run(1)
    g.do(g.p, zmien)
  })
})

describe('kolejka do szukania dróg', () => {
  it('setki zagrodzonych tras jednej osoby nie zatrzymują tragarzy kogoś innego', () => {
    const {g, ola} = laka()
    const zrodla: Building[] = []
    for (let i = 0; i < 20; i++) zrodla.push(g.budynek('halda', -200 + i * 14, 100, {stock: {wegiel: 50}}))
    const cele = zrodla.map((_, i) => g.budynek('hala-magazyn', -200 + i * 14, 110))
    for (let n = 0; n < 15; n++)
      for (const [i, z] of zrodla.entries())
        g.world.addTragarze({id: g.world.newId(), owner: g.p.id, z: z.id, do: cele[i]!.id, ile: 1, towary: ['wegiel'], zostaw: n})
    // Cudzy mur między nimi: każde szukanie kończy się niczym i trwa najdłużej, jak się da
    const mur = g.budynek('halda', 0, 300, {owner: ola})
    for (let x = -260; x < 140; x++) g.world.occupied.set(tileKey(X + x, Y + 108), mur.id)
    g.run(5)
    const halda = g.budynek('halda', 0, 0, {owner: ola, stock: {wegiel: 100}})
    const huta = g.budynek('huta', 12, 0, {owner: ola})
    huta.staff = 0
    zatrudnij(g, ola, halda, huta)
    expect(g.run(5, () => wDrodze(g.game).size > 0)).toBe(true)
    expect(stan(g, ola, halda).trasy[0]!.stoi).toBeUndefined()
  })
})
