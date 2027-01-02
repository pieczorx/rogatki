import {expect, it} from 'vitest'
import {ROADS} from '../src/shared/drogi.ts'
import {chunkAt, tileKey} from '../src/shared/geo.ts'
import type {Podroz} from '../src/shared/podroz.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {zapytaj} from './promy-pomoc.ts'
import {TestGame} from './pomoc.ts'

it('nawigacja autem mówi, ile kosztują bramki, a bez opłat prowadzi objazdem', () => {
  const g = new TestGame()
  const s = g.world
  s.kind = () => Terrain.GRASS
  s.blocked = (x, y) => s.occupied.has(tileKey(x, y))
  s.gen.height = () => 0
  for (let x = 50; x < 250; x++)
    for (let y = 50; y < 160; y++) {
      if (s.road(x, y)) s.setTile('road', x, y, 0)
      s.occupied.delete(tileKey(x, y))
    }
  const [ala, olek] = [g.join('ala'), g.join('olek')]
  for (const p of [ala, olek]) {
    Object.assign(p, {money: 1e7, level: 60})
    const {explored} = g.game.sessions.get(p.id)!
    for (let x = 40; x < 260; x += 16) for (let y = 40; y < 180; y += 16) explored.add(chunkAt(x, y))
  }
  const kind = (key: string): number => ROADS.find(r => r.key === key)!.id
  const droga = (x0: number, y0: number, x1: number, y1: number, k: string, przekroj = 0): void => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
    const path = Array.from({length: n + 1}, (_, i): [number, number] => [x0 + Math.sign(x1 - x0) * i, y0 + Math.sign(y1 - y0) * i])
    g.put(ala, path[n >> 1]![0], path[n >> 1]![1])
    g.do(ala, {t: 'droga', path, kind: kind(k), przekroj})
  }
  droga(80, 90, 100, 90, 'asfalt')
  droga(200, 90, 220, 90, 'asfalt')
  droga(100, 90, 200, 90, 'ekspresowka', 0)
  // Objazd: kawał zwykłej drogi dookoła
  droga(84, 90, 84, 120, 'asfalt')
  droga(84, 120, 216, 120, 'asfalt')
  droga(216, 120, 216, 90, 'asfalt')
  g.put(ala, 150, 90)
  const w = s.spis.all.get(g.do(ala, {t: 'myto', x: 150, y: 90}).id!)!
  const a = {id: s.newId(), type: 'maluch', plate: 'WY 1', color: '#d8322a', owner: olek.id, x: 82.5, y: 90.7, angle: 0, v: 0, fuel: 1}
  s.addAuto({...a, driver: null, crew: []} as never)
  Object.assign(olek, {x: 82.5, y: 91.2})
  g.do(olek, {t: 'wsiadz-auto', auto: a.id})
  g.run(0.5)
  const droge = (unikaj: boolean): NonNullable<Podroz['autem']> =>
    zapytaj(g, () => g.do(olek, {t: 'podroz', x: 219, y: 90, unikaj})).podroz!.autem!
  const wprost = droge(false)
  expect(wprost.myta).toMatchObject([{id: w.id, zl: 8}])
  const bokiem = droge(true)
  expect(bokiem.myta).toEqual([])
  expect(bokiem.pola).toBeGreaterThan(wprost.pola + 30)
})
