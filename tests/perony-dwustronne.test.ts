import {describe, expect, it} from 'vitest'
import type {Station} from '../src/server/types.ts'
import {STOPS, stopTypeOf} from '../src/shared/catalog/przystanki.ts'
import {type Dir, DX, DY, isDiagonal, opposite, type Point, stepLength, tileKey, turn} from '../src/shared/geo.ts'
import {naPrzeciw, obrys, polaDrugiego, polaToru, postoje, przeszkadza, polaPeronu} from '../src/shared/przystanki.ts'
import {blizniak} from '../src/shared/tramwaj.ts'
import {TestGame} from './pomoc.ts'
import {Terrain} from '../src/shared/worldgen.ts'

// Dworce w ośmiu kierunkach i drugi tor, który peron dwustronny przynosi ze sobą

interface Pole {
  g: TestGame
  p: ReturnType<TestGame['join']>
  x: number
  y: number
}

/** Pusta łąka, na której nic nikomu nie przeszkadza */
function pole(): Pole {
  const g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  const p = g.join('ala')
  Object.assign(p, {level: 40, money: 1e9})
  g.put(p, 120, 80)
  return {g, p, x: 120, y: 80}
}

const sciezka = (x: number, y: number, d: Dir, n: number): [number, number][] =>
  Array.from({length: 2 * n + 1}, (_, i) => [x + DX[d] * (i - n), y + DY[d] * (i - n)])
const linia = ({g, p, x, y}: Pole, d: Dir, n = 16, layer: 'rail' | 'tram' = 'rail'): void =>
  void g.do(p, {t: 'tor', layer, path: sciezka(x, y, d, n)})

function stawia({g, p, x, y}: Pole, type: string, more: {axis?: Dir; side?: Dir} = {}): Station {
  const layer = STOPS.get(type)!.layers[0]!
  const {id} = g.do(p, {t: 'stacja', layer, x, y, type, ...more})
  return g.world.stations.get(id!)!
}
function sklep({g, p}: Pole, x: number, y: number): void {
  g.world.addBuilding({id: g.world.newId(), type: 'sklepik', x, y, turn: 0, town: null, owner: p.id, stock: {}, staff: 0})
}
const klucze = (pola: readonly Point[]): Set<number> => new Set(pola.map(q => tileKey(q.x, q.y)))
/** Jak daleko w bok od toru leży środek pola, w stronę peronu */
const wGlab = (s: Station, q: Point): number => ((q.x - s.x) * DX[s.side] + (q.y - s.y) * DY[s.side]) / stepLength(s.side)
const wzdluz = (s: Station, q: Point): number => Math.abs((q.x - s.x) * DX[s.axis] + (q.y - s.y) * DY[s.axis]) / stepLength(s.axis)

const OSIE: readonly Dir[] = [0, 1, 2, 3]
const naSzynach = [...STOPS.values()].filter(k => !k.dawny && (k.layers[0] === 'rail' || k.layers[0] === 'tram'))

describe('dworzec w ośmiu kierunkach', () => {
  it.each(naSzynach.map(k => k.id))('%s staje przy torze w każdej osi i po każdej stronie', type => {
    const kind = STOPS.get(type)!
    const {g, p, x, y} = pole()
    for (const axis of OSIE)
      for (const by of [2, -2]) {
        // Każda próba na swoim kawałku łąki
        const m = {g, p, x: x + 50 * axis, y: y + 20 * by}
        g.put(p, m.x, m.y)
        linia(m, axis, 16, kind.layers[0] as 'rail' | 'tram')
        const s = stawia(m, type, {side: turn(axis, by)})
        expect([s.axis, s.side]).toEqual([axis, turn(axis, by)])
        const [pola, tor] = [obrys(s), klucze(polaToru(s))]
        const drugi = naPrzeciw(g.world, s)
        if (drugi) for (const q of polaDrugiego(s, drugi)) tor.add(tileKey(q.x, q.y))
        for (const q of pola) {
          expect(tor.has(tileKey(q.x, q.y)), 'peron na torze').toBe(false)
          expect(g.world.rail(q.x, q.y) | g.world.tram(q.x, q.y)).toBe(0)
          // Model sięga na pół pola za ostatni rząd, a pole na skos może wystawać za niego jeszcze rogiem
          const [w, l] = [wGlab(s, q), wzdluz(s, q)]
          expect(w).toBeLessThan(kind.deep + 0.5 + Math.SQRT1_2)
          expect(l).toBeLessThan(kind.long / 2 + Math.SQRT1_2)
        }
        if (!s.waski && kind.long > 1) {
          // Każdy kawałek modelu stoi na polu, którego nikt inny już nie zajmie
          const moje = klucze(pola)
          for (let u = -kind.long / 2 + 0.2; u < kind.long / 2 - 0.19; u += 0.2)
            for (let v = 0.72; v < kind.deep + 0.3; v += 0.2) {
              const [a, b] = [u / stepLength(axis), v / stepLength(axis)]
              const [px, py] = [s.x + 0.5 + DX[axis] * a + DX[s.side] * b, s.y + 0.5 + DY[axis] * a + DY[s.side] * b]
              expect(moje.has(tileKey(Math.floor(px), Math.floor(py))), `${axis} ${u.toFixed(1)} ${v.toFixed(1)}`).toBe(true)
            }
        }
      }
  })

  it('mały przystanek na skos zajmuje to samo pole co w dawnych zapisach', () => {
    const m = pole()
    linia(m, 1)
    const s = stawia(m, 'rail-zadanie')
    expect(obrys(s)).toEqual([{x: s.x + DX[s.side], y: s.y + DY[s.side]}])
  })

  it('na skos przy peronie leży mniej pól, a prosto tyle, ile ma on długości', () => {
    for (const long of [1, 3, 5, 7, 9, 11]) expect(polaPeronu({long}, 2)).toHaveLength(long)
    expect([1, 3, 5, 7, 9, 11].map(long => polaPeronu({long}, 1).length)).toEqual([1, 3, 5, 5, 7, 9])
    // Drugi tor jest na skos przesunięty o pół pola, więc jego pola leżą po równo z obu stron środka
    for (const long of [3, 7, 9]) {
      const pola = polaPeronu({long}, 3, 0.5)
      expect(pola[0]! + 0.5).toBeCloseTo(-(pola.at(-1)! + 0.5))
    }
  })

  it('w szczerym polu tor biegnie tam, gdzie wskazał gracz, a gdy się nie mieści, gra mówi co przeszkadza', () => {
    const m = pole()
    const {g, p, x, y} = m
    for (const axis of OSIE) {
      const s = stawia(m, 'rail-wiata', {axis, side: turn(axis, -2)})
      expect([s.axis, s.side]).toEqual([axis, turn(axis, -2)])
      g.do(p, {t: 'zburz-stacje', id: s.id})
      g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: sciezka(x, y, axis, 1)})
    }
    sklep(m, x + 1, y - 1)
    expect(g.refusal(p, {t: 'stacja', layer: 'rail', x, y, type: 'rail-wiata', axis: 1, side: 3})).toContain('Stoi tu: ')
    // Kto nie wybierał kierunku, dostaje ten, który się mieści
    expect(stawia(m, 'rail-wiata').axis).not.toBe(1)
  })

  it('długi skład staje przy peronie na skos, a ludzie wiedzą, z której strony odjedzie', () => {
    const m = pole()
    linia(m, 1, 30)
    const s = stawia(m, 'rail-kladka')
    const strony = postoje(m.g.world, s)
    expect(strony).toHaveLength(2)
    expect(strony[0]!.dokad).toBe(opposite(strony[1]!.dokad!))
    const {id} = m.g.do(m.p, {t: 'kup-pociag', vehicle: 'maluch', station: s.id})
    const t = m.g.world.trains.get(id!)!
    expect(t.status).toBe('stacja')
  })

  it('para torów tramwajowych na skos ma jeden przystanek po obu stronach', () => {
    const m = pole()
    const {g, x, y} = m
    linia(m, 3, 12, 'tram')
    const q = {x: x + DX[turn(3, 1)], y: y + DY[turn(3, 1)]}
    g.do(m.p, {t: 'tor', layer: 'tram', path: sciezka(q.x, q.y, 3, 12)})
    const s = stawia(m, 'tram-wysepka')
    const drugi = blizniak(g.world, s)!
    expect(drugi).toEqual(q)
    expect(postoje(g.world, s)).toHaveLength(2)
  })
})

describe('drugi tor przy peronie dwustronnym', () => {
  it.each(['rail-wyspa', 'rail-kladka'].flatMap(type => OSIE.map(axis => [type, axis] as const)))(
    '%s na linii w osi %i kładzie go razem z wpięciem po obu stronach, za cenę z podglądu',
    (type, axis) => {
      const m = pole()
      const {g, p, x, y} = m
      linia(m, axis)
      const [money, ziemia] = [p.money, g.world.parcels.size]
      const s = stawia(m, type)
      const drugi = naPrzeciw(g.world, s)!
      expect(drugi).not.toBeNull()
      for (const q of polaDrugiego(s, drugi)) expect(g.world.rail(q.x, q.y), 'cały peron ma tor').not.toBe(0)
      const {network} = g.game
      expect(network.component('rail', drugi.x, drugi.y)).toBe(network.component('rail', x, y))
      // Rozjazdy są dwa, po jednym za każdym końcem peronu, i żaden nie leży przy ludziach
      const przy = klucze([...polaToru(s), ...polaDrugiego(s, drugi)])
      const zwrotnice = sciezka(x, y, axis, 16).filter(([a, b]) => g.world.rail(a, b).toString(2).split('1').length - 1 === 3)
      expect(zwrotnice).toHaveLength(2)
      for (const [a, b] of zwrotnice) expect(przy.has(tileKey(a, b))).toBe(false)
      expect(money - p.money).toBeGreaterThan(stopTypeOf(s).price)
      expect(g.world.parcels.size).toBeGreaterThanOrEqual(ziemia)
    }
  )

  it('w szczerym polu przychodzi z obydwoma torami i końcami, od których da się ciągnąć linię', () => {
    for (const type of ['rail-wyspa', 'rail-kladka'])
      for (const axis of OSIE) {
        const m = pole()
        const s = stawia(m, type, {axis, side: turn(axis, 2)})
        const drugi = naPrzeciw(m.g.world, s)
        expect(drugi, `${type} ${axis}`).not.toBeNull()
        const {network} = m.g.game
        expect(network.component('rail', drugi!.x, drugi!.y)).toBe(network.component('rail', s.x, s.y))
      }
  })

  it('przebudowa dokłada go tak samo i nie rusza ludzi ani nazwy', () => {
    const m = pole()
    const {g, p} = m
    linia(m, 2)
    const s = stawia(m, 'rail-dlugi')
    const {name} = s
    expect(stopTypeOf(s).into).toContain('rail-wyspa')
    g.do(p, {t: 'ulepsz-stacje', id: s.id, to: 'rail-wyspa'})
    expect(s.name).toBe(name)
    expect(naPrzeciw(g.world, s)).not.toBeNull()
  })

  it('tor, który już leży po drugiej stronie, zostaje tym drugim i nic nie kosztuje', () => {
    const m = pole()
    const {g, p, x, y} = m
    linia(m, 2)
    g.do(p, {t: 'tor', layer: 'rail', path: sciezka(x, y + 1, 2, 16)})
    // Ziemia pod peronem ma być już kupiona, żeby został sam rachunek za przystanek
    g.do(p, {t: 'zburz-stacje', id: stawia(m, 'rail-kladka').id})
    const przedtem = p.money
    const s = stawia(m, 'rail-kladka')
    expect(przedtem - p.money).toBe(stopTypeOf(s).price)
  })

  it('na końcu linii wystarczy jeden rozjazd, a sam peron bez linii odmawia i mówi, ile brakuje', () => {
    const m = pole()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: sciezka(x, y, 2, 20).slice(0, 25)})
    const s = stawia(m, 'rail-wyspa')
    const drugi = naPrzeciw(g.world, s)!
    expect(g.game.network.component('rail', drugi.x, drugi.y)).toBe(g.game.network.component('rail', x, y))

    const n = pole()
    n.g.do(n.p, {t: 'tor', layer: 'rail', path: sciezka(n.x, n.y, 2, 4)})
    expect(n.g.refusal(n.p, {t: 'stacja', layer: 'rail', x: n.x, y: n.y, type: 'rail-wyspa'})).toContain('Przedłuż go o 4 pola')
  })

  it('omija to, co stoi zaraz za peronem, a gdy nie ma jak, mówi co przeszkadza i nie bierze pieniędzy', () => {
    const m = pole()
    const {g, p, x, y} = m
    linia(m, 2)
    // Po obu stronach toru stoi coś na środku drugiego toru
    for (const dy of [-2, 2]) sklep(m, x + 1, y + dy)
    const przedtem = p.money
    expect(g.refusal(p, {t: 'stacja', layer: 'rail', x, y, type: 'rail-wyspa'})).toContain('Stoi tu: ')
    expect(p.money).toBe(przedtem)

    const n = pole()
    linia(n, 2)
    for (const dy of [-1, 1]) sklep(n, n.x + 6, n.y + dy)
    const s = stawia(n, 'rail-wyspa')
    expect(naPrzeciw(n.g.world, s)).not.toBeNull()
  })

  it('za peronem, przy którym linia skręca, wpina się dopiero za łukiem', () => {
    const m = pole()
    const {g, p, x, y} = m
    const prosto = sciezka(x, y, 2, 12).slice(0, 18)
    const [ex, ey] = prosto.at(-1)!
    g.do(p, {t: 'tor', layer: 'rail', path: [...prosto, ...Array.from({length: 8}, (_, i): [number, number] => [ex + i + 1, ey + i + 1])]})
    const s = stawia(m, 'rail-wyspa')
    const drugi = naPrzeciw(g.world, s)!
    expect(g.game.network.component('rail', drugi.x, drugi.y)).toBe(g.game.network.component('rail', x, y))
  })

  it('na zelektryfikowanej linii od razu ma drut', () => {
    const m = pole()
    const {g, p, x, y} = m
    g.do(p, {t: 'tor', layer: 'rail', path: sciezka(x, y, 2, 16), drut: true})
    const s = stawia(m, 'rail-kladka')
    const drugi = naPrzeciw(g.world, s)!
    for (const q of polaDrugiego(s, drugi)) expect(g.world.wire(q.x, q.y) & 1).toBe(1)
  })

  it('sąsiednie przystanki na skos nie wchodzą sobie w drogę', () => {
    const m = pole()
    linia(m, 1, 30)
    const s = stawia(m, 'rail-kladka')
    expect(isDiagonal(s.axis)).toBe(true)
    const o = {...s, id: 0, x: s.x + 2, y: s.y - 2}
    expect(przeszkadza(m.g.world, s, o)).not.toBeNull()
  })
})
