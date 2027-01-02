import {describe, expect, it} from 'vitest'
import {keysUnder} from '../src/server/sim/trains.ts'
import {type Dir, PIETRO_TORU, type Point, tileKey} from '../src/shared/geo.ts'
import {checkTrack, doKoncow, planTrack} from '../src/shared/rail.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {Plac} from './plac.ts'

// Pod wiaduktem tor idzie prosto, na skos i zwykłym łukiem, a kolejność budowania nie ma znaczenia

const X = 3000
const Y = 3000
const ALL = {tunnels: true}

function plac(): Plac {
  const g = new Plac()
  g.world.kind = () => Terrain.GRASS
  g.world.gen.height = () => 0
  return g
}
/** Wiadukt z zachodu na wschód, którego przęsło wisi nad polami od 20 do 22 w wierszu 20 */
function wiadukt(g: Plac): void {
  g.put(g.p, X + 21, Y + 22)
  g.do(g.p, {t: 'wiadukt', type: 'krata', x: X + 14, y: Y + 20, dir: 2, n: 15})
}
const sciezka = (...pola: [number, number][]): [number, number][] => pola.map(([x, y]) => [X + x, Y + y])

/** Z północy na południowy wschód, z łukiem dokładnie pod przęsłem */
const LUK = sciezka([21, 17], [21, 18], [21, 19], [21, 20], [22, 21], [23, 22], [24, 23])
const SKOS = sciezka([18, 17], [19, 18], [20, 19], [21, 20], [22, 21], [23, 22], [24, 23])

describe('tor pod wiaduktem', () => {
  it.each([
    ['na skos', SKOS],
    ['łukiem', LUK]
  ])('%s: najpierw wiadukt, potem tor, i odwrotnie', (_, path) => {
    for (const najpierw of ['wiadukt', 'tor']) {
      const g = plac()
      if (najpierw === 'wiadukt') wiadukt(g)
      g.put(g.p, X + 21, Y + 22)
      g.do(g.p, {t: 'tor', layer: 'rail', path})
      if (najpierw === 'tor') wiadukt(g)
      g.do(g.p, {t: 'tor', layer: 'rail', path: Array.from({length: 25}, (_, i) => [X + 9 + i, Y + 20])})
      const {network} = g.game
      const [gora, dol] = [{x: X + 9, y: Y + 20}, {x: path[0]![0], y: path[0]![1]}]
      expect(network.component('rail', gora.x, gora.y)).not.toBe(network.component('rail', dol.x, dol.y))
      expect(network.route('rail', dol, null, {x: X + 24, y: Y + 23}, false)).toHaveLength(6)
      expect(network.route('rail', gora, null, {x: X + 33, y: Y + 20}, false)).toHaveLength(24)
    }
  })

  it('pociąg przejeżdża łukiem pod spodem w tej samej chwili, gdy drugi stoi na górze', () => {
    const g = plac()
    g.tor([
      [21, 0],
      [21, 20],
      [41, 40]
    ])
    wiadukt(g)
    g.tor([
      [0, 20],
      [45, 20]
    ])
    for (const w of g.world.wiadukty.all.values()) w.layer = 'rail'
    g.game.network.joined('rail', [{x: X + 21, y: Y + 20}])
    const dolny = g.pociag('sa133', 21, 8)
    Object.assign(dolny.motion, {x: X + 21, y: Y + 4, dirs: Array<Dir>(4).fill(4)})
    const gorny = g.pociag('sa133', 23, 20, {name: 'Na górze'})
    Object.assign(dolny, {driver: {kind: 'gracz', id: g.p.id}, throttle: 1})
    const key = tileKey(X + 21, Y + 20)
    let razem = false
    g.run(60, () => {
      const [dol, gora] = [keysUnder(g.game, dolny), keysUnder(g.game, gorny)]
      expect(dol.some(k => gora.includes(k))).toBe(false)
      razem ||= dol.includes(key) && gora.some(k => k % PIETRO_TORU === key)
      return dolny.motion.v === 0 && razem
    })
    expect(razem).toBe(true)
    expect(g.events('efekt').filter(([, e]) => e.t === 'czolowka')).toEqual([])
  })

  it('rozjazd się tam nie zmieści, a odmowa mówi, co zrobić', () => {
    const g = plac()
    wiadukt(g)
    g.put(g.p, X + 21, Y + 22)
    g.do(g.p, {t: 'tor', layer: 'rail', path: sciezka([21, 17], [21, 18], [21, 19], [21, 20], [21, 21], [21, 22])})
    const odmowa = g.refusal(g.p, {t: 'tor', layer: 'rail', path: sciezka([21, 20], [22, 21], [23, 22])})
    expect(odmowa).toContain('rozjazd się nie zmieści')
    expect(odmowa).toContain('Przesuń')
  })

  it('kto wskazał pole pod przęsłem na skos, ten idzie pod spodem, a nie na górę', () => {
    const g = plac()
    wiadukt(g)
    const [od, pod]: [Point, Point] = [
      {x: X + 15, y: Y + 14},
      {x: X + 21, y: Y + 20}
    ]
    expect(doKoncow(g.world, 'rail', od, pod)).toEqual([od, pod])
    const path = planTrack(g.world, 'rail', od, pod, ALL)!
    expect(checkTrack(g.world, 'rail', path, ALL).error).toBeNull()
    // A wzdłuż wiaduktu dalej przechodzi się nim cały
    expect(doKoncow(g.world, 'rail', {x: X + 2, y: Y + 20}, pod)[1]).toEqual({x: X + 28, y: Y + 20})
  })
})
