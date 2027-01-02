import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {shallowRef} from 'vue'
import {bramkaPod} from '../src/client/bramki.ts'
import {zKimWymieni} from '../src/client/plany/obok.ts'
import type {Idea, PlanContext} from '../src/client/plany/plan.ts'
import {planTasma, razeTasme} from '../src/client/plany/tasma.ts'
import {ui} from '../src/client/state.ts'
import {stany, wPromieniu} from '../src/client/transport.ts'
import {strumienie} from '../src/client/ui/transport/stan.ts'
import {world} from '../src/client/world.ts'
import type {Building} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {CHUNK, chunkAt, DX, DY, type Point} from '../src/shared/geo.ts'
import {polaBudynku} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

// Taśma i tragarze po stronie gracza: to, co pokazuje ekran, ma się zgadzać z tym, co zrobi serwer

let g: Kraina

beforeEach(() => {
  g = new Kraina()
  g.dopinaj = false
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
  vi.spyOn(world, 'kind').mockReturnValue(Terrain.GRASS)
  g.put(g.p, X + 10, Y + 1)
})
afterEach(() => {
  stany.clear()
  vi.restoreAllMocks()
})

/** Klient widzi to samo co serwer, a kursor idzie od `start` do `hover` */
function wskaz(hover: Point, start: Point | null = null): PlanContext {
  world.reset(g.world.gen.seed)
  for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK)
    for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) world.addChunk(g.game.chunkInfo(chunkAt(X + dx, Y + dy)))
  ui.me = {id: g.p.id, level: 30, money: 1e8, stats: {}} as unknown as typeof ui.me
  const fail = (draft: Idea['draft'], error: string): Idea => ({draft, plan: {error}, actions: null}) as unknown as Idea
  return {start, hover, exact: {x: hover.x + 0.5, y: hover.y + 0.5}, near: () => true, fail} as unknown as PlanContext
}
const srodek = (b: Building): Point => polaBudynku(b)[0]!
const zrob = (idea: Idea): void => {
  for (const a of idea.actions ?? []) g.do(g.p, a)
}

describe('taśma w ręku', () => {
  it('od budynku do budynku kosztuje dokładnie tyle, ile pokazuje cena, a zdjęta oddaje tyle, ile obiecuje', () => {
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100}})
    const huta = g.budynek('huta', 16, 2)
    const idea = planTasma({kind: 'tasma'}, wskaz(srodek(huta), srodek(halda)))
    expect(idea.plan?.error).toBeFalsy()
    expect(idea.actions).toMatchObject([{t: 'tasma', z: halda.id, do: huta.id}])
    // Strzałka na każdym końcu: z hałdy na taśmę i z taśmy do huty
    expect(idea.draft.ways).toHaveLength(2)
    let kasa = g.p.money
    zrob(idea)
    expect(kasa - g.p.money).toBe(idea.plan!.cost)

    const pola = [...g.world.tasmy.values()]
    const [od, dokad] = [pola[0]!, pola.at(-1)!]
    const zdjeta = razeTasme(od, dokad, wskaz(dokad, od).fail)
    kasa = g.p.money
    zrob(zdjeta)
    expect(g.world.tasmy.size).toBe(0)
    const oddane = Math.round(g.p.money - kasa)
    expect(zdjeta.draft.text!.text.replace(/\s/g, '')).toContain(`zwrot${oddane}zł`)
  })

  it('wzięta z panelu zaczyna się w tym budynku bez klikania w niego', () => {
    const halda = g.budynek('halda', 0, 0)
    const huta = g.budynek('huta', 16, 0)
    expect(planTasma({kind: 'tasma', z: halda.id}, wskaz(srodek(huta))).actions).toMatchObject([{z: halda.id, do: huta.id}])
  })

  it('mówi, skąd zacząć i dokąd dociągnąć, zanim ktokolwiek kliknie', () => {
    const halda = g.budynek('halda', 0, 0)
    expect(planTasma({kind: 'tasma'}, wskaz({x: X + 9, y: Y + 9})).plan?.error).toContain('Zacznij od')
    const wPolu = planTasma({kind: 'tasma'}, wskaz({x: X + 9, y: Y + 9}, srodek(halda)))
    expect(wPolu.plan?.error).toContain('Doprowadź taśmę')
    expect(wPolu.actions).toBeNull()
  })
})

describe('klikanie w bramkę', () => {
  it('trafia i w jej podstawę, i w strzałkę na daszku, za którą widać już tylko ziemię', () => {
    const halda = g.budynek('halda', 0, 0)
    const huta = g.budynek('huta', 16, 0)
    zrob(planTasma({kind: 'tasma'}, wskaz(srodek(huta), srodek(halda))))
    wskaz(srodek(huta))
    const t = [...g.world.tasmy.values()].find(one => one.bramki?.some(b => b.wy))!
    const {dir} = t.bramki![0]!
    const portal = {x: t.x + 0.5 + DX[dir] * 0.37, y: t.y + 0.5 + DY[dir] * 0.37}
    const jest = {x: t.x, y: t.y, dir}
    expect(bramkaPod(portal.x, portal.y)).toEqual(jest)
    // Kamera stoi na południowym wschodzie i patrzy pod kątem 40 stopni, więc wzrok przez daszek ląduje pół pola dalej
    const oko = {x: portal.x + 20, y: portal.y + 20, h: 24}
    const za = (wys: number): [number, number] => [portal.x - (20 * wys) / (oko.h - wys), portal.y - (20 * wys) / (oko.h - wys)]
    expect(bramkaPod(...za(0.37))).toBeNull()
    expect(bramkaPod(...za(0.37), oko)).toEqual(jest)
    expect(bramkaPod(...za(1.2), oko)).toBeNull()
  })
})

describe('stawianie obok', () => {
  it('pokazuje tylko tych, do których dojdą tragarze i z którymi jest czym handlować', () => {
    const halda = g.budynek('halda', 12, 0)
    g.budynek('huta', 40, 0)
    g.budynek('hotel', 0, 8)
    const pola = [{x: X, y: Y}]
    wskaz(pola[0]!)
    expect(wPromieniu(pola).map(o => o.id)).toEqual([halda.id])
    const obok = zKimWymieni(pola, buildingType('kopalnia'))
    expect(obok.ktos).toBe(true)
    expect(obok.text).toContain('Hałda')
    expect(obok.text).toContain('tragarzy')
  })
})

describe('lista „Transport”', () => {
  it('ma tragarzy i obie strony bramki osobno, a nowa trasa jest na niej od razu', () => {
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 200, ruda: 50}})
    const hala = g.budynek('hala-magazyn', 10, 0)
    zrob(planTasma({kind: 'tasma'}, wskaz(srodek(hala), srodek(halda))))
    g.do(g.p, {t: 'tragarze', z: halda.id, do: hala.id, ile: 4, towary: ['ruda'], zostaw: 20})
    const stan = g.do(g.p, {t: 'transport', id: halda.id}).transport!
    const {stad, tu} = strumienie(shallowRef(stan)).value
    expect(stad).toMatchObject([
      {co: 'tragarz', ustaw: {towary: ['ruda'], zostaw: 20}, trasa: {ile: 4}, drugie: [{id: hala.id}]},
      {co: 'tasma', drugie: [{id: hala.id}]}
    ])
    // Taśma jest dwustronna, więc drugi pas stoi na liście, gdy tylko bramka coś przyjmuje
    expect(tu).toHaveLength(stan.bramki[0]!.bramka.we ? 1 : 0)
  })
})
