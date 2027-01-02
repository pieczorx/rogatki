import {describe, expect, it} from 'vitest'
import {bit, type Dir, dirTo, opposite, type Point, turnBetween} from '../src/shared/geo.ts'
import {checkTrack, chooseExit, crossesCleanly, exits, planTrack, RAIL_COST, type TileView, type TrackLimits} from '../src/shared/rail.ts'
import {bridgeType} from '../src/shared/catalog/mosty.ts'
import {Terrain} from '../src/shared/worldgen.ts'

const ALL: TrackLimits = {tunnels: true}
const EW = bit(2) | bit(6)
const NS = bit(0) | bit(4)

/** Mała plansza: każdy znak to pole. ~ rzeka, = most kolejowy ze wschodu na zachód, O ocean, ^ góra, # dom, | droga na północ i południe */
function board(rows: string[]): TileView & {lay(path: Point[]): void} {
  const at = (x: number, y: number): string => rows[y]?.[x] ?? '.'
  const rail = new Map<string, number>()
  return {
    kind: (x, y) => ({'~': Terrain.RIVER, '=': Terrain.RIVER, O: Terrain.OCEAN, '^': Terrain.MOUNTAIN})[at(x, y)] ?? Terrain.GRASS,
    rail: (x, y) => rail.get(`${x},${y}`) ?? 0,
    tram: () => 0,
    bridge: (x, y) => (at(x, y) === '=' ? {type: bridgeType('kozlowy'), dir: 2} : undefined),
    road: (x, y) => (at(x, y) === '|' ? NS : 0),
    blocked: (x, y) => at(x, y) === '#',
    lay(path) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1]!
        const b = path[i]!
        const d = dirTo(a.x, a.y, b.x, b.y)!
        rail.set(`${a.x},${a.y}`, (rail.get(`${a.x},${a.y}`) ?? 0) | bit(d))
        rail.set(`${b.x},${b.y}`, (rail.get(`${b.x},${b.y}`) ?? 0) | bit(opposite(d)))
      }
    }
  }
}

const line = (n: number, y = 0): Point[] => Array.from({length: n}, (_, x) => ({x, y}))

describe('budowa torów', () => {
  it('wycenia tunel osobno, a po moście kładzie jak po ziemi', () => {
    const view = board(['..=^..'])
    const check = checkTrack(view, 'rail', line(6), ALL)
    expect(check).toMatchObject({error: null, added: 6, bridges: 1, tunnels: 1})
    expect(check.cost).toBe(RAIL_COST.ziemia * 5 + RAIL_COST.tunel)
  })

  it('pilnuje poziomu gracza i głębokości', () => {
    expect(checkTrack(board(['..~.']), 'rail', line(4), ALL)).toMatchObject({error: 'potrzebny-most', at: 2})
    expect(checkTrack(board(['..^.']), 'rail', line(4), {tunnels: false})).toMatchObject({error: 'brak-tuneli', at: 2})
    expect(checkTrack(board(['..O.']), 'rail', line(4), ALL)).toMatchObject({error: 'za-gleboko', at: 2})
  })

  it('nie każe płacić drugi raz za tor, który już leży', () => {
    const view = board(['......'])
    view.lay(line(4))
    expect(checkTrack(view, 'rail', line(6), ALL)).toMatchObject({error: null, added: 2, cost: RAIL_COST.ziemia * 2})
  })

  it('odrzuca przeskok, dom i pojedyncze pole', () => {
    expect(
      checkTrack(
        board(['....']),
        'rail',
        [
          {x: 0, y: 0},
          {x: 2, y: 0}
        ],
        ALL
      ).error
    ).toBe('nie-sasiad')
    expect(checkTrack(board(['.#..']), 'rail', line(4), ALL)).toMatchObject({error: 'zajete', at: 1})
    expect(checkTrack(board(['....']), 'rail', line(1), ALL).error).toBe('za-krotki')
  })

  it('przecina drogę na wprost i tworzy przejazd, ale nią nie jedzie', () => {
    const view = board(['..|..', '..|..', '..|..'])
    expect(checkTrack(view, 'rail', line(5, 1), ALL)).toMatchObject({error: null, crossings: [{x: 2, y: 1}]})
    expect(
      checkTrack(
        view,
        'rail',
        [
          {x: 2, y: 0},
          {x: 2, y: 1},
          {x: 2, y: 2}
        ],
        ALL
      ).error
    ).toBe('wzdluz-drogi')
    // Tor urwany na środku drogi też nie jest przejazdem
    expect(checkTrack(view, 'rail', line(3, 1), ALL).error).toBe('koniec-na-drodze')
    expect(
      checkTrack(
        view,
        'tram',
        [
          {x: 2, y: 0},
          {x: 2, y: 1},
          {x: 2, y: 2}
        ],
        ALL
      ).error
    ).toBeNull()
  })

  it('nie krzyżuje dwóch skosów między polami', () => {
    const view = board(['....', '....'])
    view.lay([
      {x: 0, y: 0},
      {x: 1, y: 1}
    ])
    expect(
      checkTrack(
        view,
        'rail',
        [
          {x: 1, y: 0},
          {x: 0, y: 1}
        ],
        ALL
      ).error
    ).toBe('skos-na-skos')
  })

  it('czyste przecięcie wymaga dwóch prostych', () => {
    expect(crossesCleanly(EW, NS)).toBe(true)
    expect(crossesCleanly(bit(1) | bit(5), NS)).toBe(true)
    expect(crossesCleanly(EW, EW)).toBe(false)
    expect(crossesCleanly(EW | bit(3), NS)).toBe(false)
    expect(crossesCleanly(bit(2) | bit(4), NS)).toBe(false)
  })
})

describe('planowanie trasy', () => {
  const turns = (path: Point[]): number[] => {
    const dirs = path.slice(1).map((p, i) => dirTo(path[i]!.x, path[i]!.y, p.x, p.y)!)
    return dirs.slice(1).map((d, i) => Math.abs(turnBetween(dirs[i]!, d)))
  }

  it('omija domy, skręca łagodnie, a plan przechodzi sprawdzenie', () => {
    const view = board(['..........', '....##....', '....##....', '....##....', '..........'])
    const path = planTrack(view, 'rail', {x: 0, y: 2}, {x: 9, y: 2}, ALL)!
    expect(path[0]).toEqual({x: 0, y: 2})
    expect(path.at(-1)).toEqual({x: 9, y: 2})
    expect(Math.max(...turns(path))).toBeLessThanOrEqual(1)
    expect(checkTrack(view, 'rail', path, ALL).error).toBeNull()
  })

  it('szuka brodu albo mostu, a gdy ich nie ma, mówi, że się nie da', () => {
    const wall = Array.from({length: 30}, () => '.....~....')
    const view = board([...wall.slice(0, 15), '..........', ...wall.slice(0, 14)])
    const path = planTrack(view, 'rail', {x: 0, y: 12}, {x: 9, y: 12}, ALL)!
    expect(path.some(p => p.x === 5 && p.y === 15)).toBe(true)
    const closed: TileView = {...view, kind: x => (x === 5 ? Terrain.RIVER : Terrain.GRASS)}
    expect(planTrack(closed, 'rail', {x: 0, y: 12}, {x: 9, y: 12}, ALL)).toBeNull()
    const crossed = board([...wall.slice(0, 15), '.....=....', ...wall.slice(0, 14)])
    expect(planTrack(crossed, 'rail', {x: 0, y: 12}, {x: 9, y: 12}, ALL)?.some(p => p.x === 5 && p.y === 15)).toBe(true)
  })

  it('przez drogę przechodzi na wprost', () => {
    const view = board(['....|....', '....|....', '....|....', '....|....', '....|....'])
    const path = planTrack(view, 'rail', {x: 0, y: 0}, {x: 8, y: 4}, ALL)!
    expect(checkTrack(view, 'rail', path, ALL)).toMatchObject({error: null, crossings: [expect.objectContaining({x: 4})]})
  })
})

describe('zwrotnice', () => {
  it('daje tylko skręty do 90 stopni, najpierw najprostszy', () => {
    expect(exits(EW | bit(3) | bit(0), 2)).toEqual([2, 3, 0])
    expect(exits(bit(6), 2)).toEqual([])
  })

  it('słucha maszynisty, a gdy nie ma toru w tę stronę, wybiera najbliższy', () => {
    const options: Dir[] = [2, 3, 1]
    expect(chooseExit(options, 2, 0)).toBe(2)
    expect(chooseExit(options, 2, 1)).toBe(3)
    expect(chooseExit(options, 2, -1)).toBe(1)
    expect(chooseExit([2, 3], 2, -1)).toBe(2)
    expect(chooseExit([], 2, 1)).toBeNull()
  })
})
