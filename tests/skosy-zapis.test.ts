import {createHash} from 'node:crypto'
import {expect, it} from 'vitest'
import {Store} from '../src/server/store.ts'
import {bit, type Dir, DX, DY, opposite} from '../src/shared/geo.ts'
import {MapaPasow, type PasyView} from '../src/shared/pasy.ts'
import {sequence} from '../src/shared/random.ts'
import {TestGame} from './pomoc.ts'

// Świat sprzed skosów: ten sam zapis, te same pasy

/** Losowa kratka samych prostych ulic, taka jak w każdym starym zapisie */
function kratka(): {view: PasyView; pola: [number, number][]} {
  const los = sequence(41)
  const road = new Map<string, number>()
  const at = (x: number, y: number): number => road.get(`${x},${y}`) ?? 0
  for (let i = 0; i < 700; i++) {
    const [x, y, d] = [Math.floor(los() * 24), Math.floor(los() * 24), (los() < 0.5 ? 2 : 4) as Dir]
    road.set(`${x},${y}`, at(x, y) | bit(d))
    const [nx, ny] = [x + DX[d], y + DY[d]]
    road.set(`${nx},${ny}`, at(nx, ny) | bit(opposite(d)))
  }
  const zero = (): number => 0
  return {
    view: {road: at, surface: () => 4, pasy: zero, rail: zero, tram: zero, people: () => 900},
    pola: [...road.keys()].map(k => k.split(',').map(Number) as [number, number])
  }
}

it('proste ulice mają pasy co do milimetra takie, jak przed skosami', () => {
  const {view, pola} = kratka()
  const mapa = new MapaPasow(view)
  const pasy = pola.flatMap(([x, y]) =>
    (mapa.ziemia(x, y)?.odcinki ?? []).map(o =>
      [o.wjazd, o.wyjazd, o.skret, o.znak, o.stop?.toFixed(3), [...o.linia.p].map(v => Math.round(v * 1000)), mapa.dalej(o).length].join()
    )
  )
  expect(pasy.length).toBeGreaterThan(1500)
  // Odcisk zdjęty z wersji 0.3. Zmienia się tylko wtedy, gdy ktoś celowo przestawia pasy na zwykłej ulicy.
  expect(createHash('sha256').update(pasy.join('\n')).digest('hex').slice(0, 16)).toBe('8b3cbaab124591b8')
})

it('zapis wraca z tymi samymi drogami, prostymi i na skos', () => {
  const store = new Store(':memory:')
  const g = new TestGame(store)
  const w = g.world
  const zapisane: [number, number, number][] = []
  for (let i = 0; i < 9; i++) {
    const [x, y] = [100 + i, 100 + i]
    w.setTile('road', x, y, (i ? bit(7) : 0) | (i < 8 ? bit(3) : 0))
    w.setTile('road', x, 90, bit(2) | bit(6))
    zapisane.push([x, y, w.road(x, y)], [x, 90, bit(2) | bit(6)])
  }
  w.save()
  const drugi = new TestGame(store).world
  for (const [x, y, mask] of zapisane) expect(drugi.road(x, y), `${x},${y}`).toBe(mask)
})
