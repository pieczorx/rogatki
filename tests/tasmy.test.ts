import {describe, expect, it} from 'vitest'
import {wDrodze} from '../src/server/sim/przewozy.ts'
import type {Building, Player} from '../src/server/types.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {DX, DY, hasDir, type Point, SIDES} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {CENA_BRAMKI, CENA_PRZEPUSTU, CENA_TASMY, planujTasme, podlozeTasmy, przySciane, ulozTasme} from '../src/shared/tasmy.ts'
import {polaBudynku, type StanTransportu} from '../src/shared/transport.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

function laka(): Kraina {
  const g = new Kraina()
  g.dopinaj = false
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  g.put(g.p, X + 10, Y + 1)
  return g
}
/** Trasa taka, jaką ułoży narzędzie na ekranie */
function trasa(g: Kraina, a: Building, b: Building): Point[] {
  const od = przySciane(g.world, g.p.id, polaBudynku(a))
  const dokad = przySciane(g.world, g.p.id, polaBudynku(b))
  return ulozTasme(g.world, g.p.id, od, dokad)!
}
const kladz = (g: Kraina, path: readonly Point[], z: {id: number} | null, cel: {id: number} | null, p: Player = g.p): void =>
  void g.do(p, {t: 'tasma', path: path.map(q => [q.x, q.y]), z: z?.id ?? null, do: cel?.id ?? null})
const polacz = (g: Kraina, a: Building, b: Building): Point[] => {
  const path = trasa(g, a, b)
  kladz(g, path, a, b)
  return path
}
const stan = (g: Kraina, b: {id: number}): StanTransportu => g.do(g.p, {t: 'transport', id: b.id}).transport!
const droga = (g: Kraina, x: number, rodzaj: number, y0 = -10, y1 = 20): void => {
  for (let y = y0; y < y1; y++) {
    g.world.setTile('road', X + x, Y + y, (1 << 0) | (1 << 4))
    g.world.setTile('surface', X + x, Y + y, rodzaj)
  }
}

describe('taśma', () => {
  it('kładzie się od ściany do ściany, sama robi bramki, kosztuje raz i wozi za darmo', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 300}})
    const huta = g.budynek('huta', 20, 0)
    huta.staff = 0
    const path = trasa(g, halda, huta)
    const plan = planujTasme(g.world, g.p.id, path, halda.id, huta.id)
    expect(plan.error).toBeNull()
    expect(plan.cost).toBe(path.length * CENA_TASMY + 2 * CENA_BRAMKI)
    kladz(g, path, halda, huta)
    expect(g.world.tasmy.size).toBe(path.length)
    const [z, cel] = [stan(g, halda).bramki, stan(g, huta).bramki]
    expect(z).toHaveLength(1)
    expect(z[0]!.bramka.wy).toEqual({})
    expect(z[0]!.dokad.map(m => m.id)).toEqual([huta.id])
    expect(cel[0]!.bramka.we).toEqual({})
    const kasa = g.p.money
    expect(g.run(120, () => (huta.stock.wegiel ?? 0) >= 100)).toBe(true)
    expect(g.p.money).toBe(kasa)
    expect(g.razem('wegiel')).toBe(300)
  })

  it('pojemniki jadą w odstępach i nigdy dwa w tym samym miejscu, także tam, gdzie dwie taśmy się łączą', () => {
    const g = laka()
    const a = g.budynek('halda', 0, 0, {stock: {wegiel: 700}})
    const b = g.budynek('halda', 0, 8, {stock: {wegiel: 700}})
    const cel = g.budynek('hala-magazyn', 24, 0)
    const glowna = polacz(g, a, cel)
    // Druga taśma dochodzi do środka pierwszej
    const srodek = glowna[Math.floor(glowna.length / 2)]!
    const od = przySciane(g.world, g.p.id, polaBudynku(b))
    kladz(g, ulozTasme(g.world, g.p.id, od, [srodek])!, b, null)
    const wjazdy = new Map<number, number[]>()
    g.run(60, () => {
      for (const l of wDrodze(g.game)) {
        const tu = wjazdy.get(l.przewoz) ?? []
        if (!tu.includes(l.t0)) wjazdy.set(l.przewoz, [...tu, l.t0])
      }
    })
    expect(wjazdy.size).toBe(2)
    for (const t0 of wjazdy.values()) {
      t0.sort((x, y) => x - y)
      for (let i = 1; i < t0.length; i++) expect(t0[i]! - t0[i - 1]!).toBeGreaterThanOrEqual(600)
    }
    expect(cel.stock.wegiel).toBeGreaterThan(150)
    expect((a.stock.wegiel ?? 0) < 700 && (b.stock.wegiel ?? 0) < 700).toBe(true)
  })

  it('wozi w obie strony, a każda bramka puszcza tylko to, na co jej pozwolono', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 200, ruda: 200}})
    const hala = g.budynek('hala-magazyn', 16, 0, {stock: {sol: 60}})
    const path = polacz(g, halda, hala)
    const [od, dokad] = [stan(g, halda).bramki[0]!, stan(g, hala).bramki[0]!]
    g.do(g.p, {t: 'bramka', x: od.x, y: od.y, dir: od.bramka.dir, ustaw: {wy: {towary: ['ruda'], zostaw: 50}, we: {towary: ['sol']}}})
    g.do(g.p, {t: 'bramka', x: dokad.x, y: dokad.y, dir: dokad.bramka.dir, ustaw: {wy: {towary: ['sol']}, we: {}}})
    g.run(200)
    expect(halda.stock).toEqual({wegiel: 200, ruda: 50, sol: 60})
    expect(hala.stock).toEqual({ruda: 150})
    // Zdjęta bramka zatrzymuje ruch, a taśma zostaje
    g.do(g.p, {t: 'bramka', x: od.x, y: od.y, dir: od.bramka.dir, ustaw: null})
    expect(stan(g, halda).bramki).toEqual([])
    expect(g.world.tasmy.size).toBe(path.length)
    expect(stan(g, hala).bramki[0]!.stoi).toMatchObject({zle: true})
  })

  it('rozgałęziona wiezie każdy towar tam, gdzie go biorą', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 100, sol: 100}})
    const huta = g.budynek('huta', 20, 0)
    huta.staff = 0
    const spizarnia = g.budynek('silos', 20, 10)
    const path = polacz(g, halda, huta)
    const srodek = path[Math.floor(path.length / 2)]!
    const dokad = przySciane(g.world, g.p.id, polaBudynku(spizarnia))
    kladz(g, ulozTasme(g.world, g.p.id, [srodek], dokad)!, null, spizarnia)
    g.run(120)
    expect(huta.stock.wegiel).toBe(100)
    expect(huta.stock.sol).toBeUndefined()
    expect(spizarnia.stock).toEqual({sol: 100})
  })

  it('pod ulicą idzie przepustem i tylko prosto, a w chodniku pod kratą, i droga zostaje cała', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 50}})
    const huta = g.budynek('huta', 16, 0)
    huta.staff = 0
    droga(g, 9, 0)
    const path = trasa(g, halda, huta)
    const plan = planujTasme(g.world, g.p.id, path, halda.id, huta.id)
    expect(plan.cost).toBe((path.length - 1) * CENA_TASMY + CENA_PRZEPUSTU + 2 * CENA_BRAMKI)
    kladz(g, path, halda, huta)
    const pod = path.find(q => q.x === X + 9)!
    expect(podlozeTasmy(g.world, pod.x, pod.y)).toBe('przepust')
    expect(g.world.road(pod.x, pod.y)).not.toBe(0)
    expect(g.run(120, () => huta.stock.wegiel === 50)).toBe(true)
    // Skręcić pod jezdnią się nie da
    const bok = {x: pod.x, y: pod.y + 1}
    expect(say(planujTasme(g.world, g.p.id, [pod, bok, {x: bok.x + 1, y: bok.y}], null, huta.id).error!)).toMatch(
      /tylko prosto|dotykać ściany/
    )
  })

  it('zajmuje miejsce na dom, ale przejść po niej wolno, a zdjęta oddaje połowę', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 300}})
    const huta = g.budynek('huta', 20, 0)
    huta.staff = 0
    const path = polacz(g, halda, huta)
    const srodek = path[Math.floor(path.length / 2)]!
    expect(g.world.blocked(srodek.x, srodek.y)).toBe(false)
    expect(g.refusal(g.p, {t: 'budynek', type: 'namiot', x: srodek.x, y: srodek.y, turn: 0})).toMatch(/taśma/)
    g.run(20, () => wDrodze(g.game).size > 3)
    const kasa = g.p.money
    g.do(g.p, {t: 'zburz-tasme', tiles: [[srodek.x, srodek.y]]})
    expect(g.p.money - kasa).toBe(CENA_TASMY / 2)
    // Nic nie ginie: pojemniki sprzed przerwy wracają do hałdy
    g.run(2)
    expect(wDrodze(g.game).size).toBe(0)
    expect(g.razem('wegiel')).toBe(300)
    for (const t of g.world.tasmy.values())
      for (const d of SIDES) if (hasDir(t.m, d)) expect(g.world.tasma(t.x + DX[d], t.y + DY[d])).toBeDefined()
    expect(stan(g, halda).bramki[0]!.stoi).toMatchObject({zle: true})
  })

  it('droga położona na taśmie nie podnosi zwrotu, więc na przepuście nie da się zarobić', () => {
    const g = laka()
    const path = polacz(g, g.budynek('halda', 0, 0), g.budynek('huta', 20, 0))
    const srodek = path[Math.floor(path.length / 2)]!
    droga(g, srodek.x - X, 0)
    expect(podlozeTasmy(g.world, srodek.x, srodek.y)).toBe('przepust')
    const kasa = g.p.money
    g.do(g.p, {t: 'zburz-tasme', tiles: [[srodek.x, srodek.y]]})
    expect(g.p.money - kasa).toBe(CENA_TASMY / 2)
  })

  it('cudzej taśmy i cudzego magazynu nikt nie ruszy', () => {
    const g = laka()
    const ola = g.join('ola')
    ola.money = 1e6
    ola.level = 30
    g.put(ola, X + 10, Y + 1)
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 300}})
    const jej = g.budynek('hala-magazyn', 20, 0, {owner: ola})
    const path = trasa(g, halda, jej)
    const wez = {t: 'tasma', path: path.map(q => [q.x, q.y] as [number, number]), z: halda.id, do: jej.id} as const
    expect(g.refusal(g.p, wez)).toMatch(/cudze miejsce/)
    expect(g.refusal(ola, wez)).toMatch(/cudze miejsce/)
    const hala = g.budynek('hala-magazyn', 0, 12)
    polacz(g, halda, hala)
    const [t] = g.world.tasmy.values()
    expect(g.refusal(ola, {t: 'zburz-tasme', tiles: [[t!.x, t!.y]]})).toBe('To cudza taśma')
  })

  it('klient dostaje taśmy i trasy pojemników razem z kawałkiem mapy', () => {
    const g = laka()
    const halda = g.budynek('halda', 0, 0, {stock: {wegiel: 300}})
    const huta = g.budynek('huta', 20, 0)
    huta.staff = 0
    const path = polacz(g, halda, huta)
    g.run(5)
    const tasmy = g.events('tasmy').flatMap(([, lista]) => lista)
    expect(new Set(tasmy.map(t => `${t.x} ${t.y}`)).size).toBe(path.length)
    const [[, przewoz]] = g.events('przewoz') as [['przewoz', {id: number; rodzaj: string; droga: number[]}]]
    expect(przewoz.rodzaj).toBe('tasma')
    expect(przewoz.id).toBeLessThan(0)
    // Trasa zaczyna się i kończy w ścianach
    const mury = (b: Building): string[] =>
      cellsOf(buildingType(b.type), b.turn)
        .filter(c => c.solid)
        .map(c => `${b.x + c.x} ${b.y + c.y}`)
    expect(mury(halda)).toContain(`${przewoz.droga[0]} ${przewoz.droga[1]}`)
    expect(mury(huta)).toContain(`${przewoz.droga.at(-2)} ${przewoz.droga.at(-1)}`)
  })
})
