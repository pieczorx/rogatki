import {beforeEach, describe, expect, it} from 'vitest'
import {driveRoute} from '../src/server/sim/trasa.ts'
import type {Player} from '../src/server/types.ts'
import {carMask, drogaPod, obokSkosu, scina, WALKWAYS} from '../src/shared/drogi.ts'
import {bit, countDirs, type Dir, DIRS, dirsOf, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey, turn} from '../src/shared/geo.ts'
import {footing, onZebra, paceAt} from '../src/shared/jazda.ts'
import {czytaj, type Odcinek, naLinii, type Plyta, podPrad, PRZEKROJE, swiatloDla} from '../src/shared/pasy.ts'
import {linkError} from '../src/shared/rail.ts'
import {obrys, postoje} from '../src/shared/przystanki.ts'
import {sequence} from '../src/shared/random.ts'
import {bladSkosu, trasaNaSkos} from '../src/shared/skosy.ts'
import {planujDroge} from '../src/shared/ukladanie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

// Droga na skos: gdzie wolno, gdzie nie i czy pasy na każdym załamaniu schodzą się tak samo gładko jak na prostej

const O = {x: 120, y: 80}
const ASFALT = 4
const CHODNIK = WALKWAYS[0]!.id
const ROWEROWA = WALKWAYS.find(r => r.kolka)!.id
let g: TestGame
let p: Player

type Trasa = [number, number][]
/** Trasa z początku i kroków: „2333” to jeden na wschód i trzy na południowy wschód */
function kroki(x: number, y: number, dirs: string): Trasa {
  const out: Trasa = [[O.x + x, O.y + y]]
  for (const c of dirs) {
    const [px, py] = out.at(-1)!
    out.push([px + DX[Number(c)]!, py + DY[Number(c)]!])
  }
  return out
}
const droga = (path: Trasa, kind = ASFALT, przekroj = 0): void => {
  g.put(p, path[path.length >> 1]![0], path[path.length >> 1]![1])
  g.do(p, {t: 'droga', path, kind, przekroj})
}
const odmowa = (path: Trasa, kind = ASFALT, przekroj = 0): string => {
  g.put(p, path[path.length >> 1]![0], path[path.length >> 1]![1])
  return g.refusal(p, {t: 'droga', path, kind, przekroj})
}
const road = (x: number, y: number): number => g.world.road(O.x + x, O.y + y)
const plyta = (x: number, y: number): Plyta => g.world.mapa.ziemia(O.x + x, O.y + y)!
const wszystkie = (): Plyta[] => {
  const out = new Set<Plyta>()
  for (let x = -30; x < 50; x++) for (let y = -30; y < 50; y++) for (const q of g.world.mapa.na(O.x + x, O.y + y)) out.add(q)
  return [...out]
}
const at = (o: Odcinek, s: number): {x: number; y: number; angle: number} => naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
const kat = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** Każdy pas ma dokąd prowadzić, a na styku nie ma ani skoku, ani załamania */
function gladkie(): void {
  const {mapa} = g.world
  for (const q of wszystkie())
    for (const o of q.odcinki) {
      const gdzie = `${q.x - O.x},${q.y - O.y} ${o.wjazd}→${o.wyjazd}`
      const next = mapa.dalej(o)
      expect(next.length, gdzie).toBeGreaterThan(0)
      const [a, z] = [at(o, 0), at(o, o.linia.long)]
      for (const k of next) {
        const b = at(k, 0)
        expect(Math.hypot(z.x - b.x, z.y - b.y), gdzie).toBeLessThan(1e-6)
        expect(kat(z.angle, b.angle), gdzie).toBeLessThan(1e-6)
      }
      expect(mapa.przed(o), gdzie).not.toBeNull()
      expect(kat(a.angle, Math.atan2(DY[o.wjazd], DX[o.wjazd])), gdzie).toBeLessThan(1e-6)
      // Żaden łuk nie jest ciaśniejszy niż zawracanie na końcu ulicy
      const {p: pts, s} = o.linia
      for (let i = 1; i < s.length; i++)
        expect(kat(pts[i * 4 + 3]!, pts[i * 4 - 1]!) / (s[i]! - s[i - 1]!), gdzie).toBeLessThan(
          countDirs(carMask(g.world, q.x, q.y)) === 1 ? 7.5 : 3
        )
    }
}

/** Skos ma wolne rogi, a ramiona schodzą się najwyżej pod kątem prostym */
function porzadne(): void {
  const w = g.world
  for (let x = O.x - 30; x < O.x + 50; x++)
    for (let y = O.y - 30; y < O.y + 50; y++) {
      const mask = w.road(x, y)
      for (const d of dirsOf(mask)) {
        expect(hasDir(w.road(x + DX[d], y + DY[d]), opposite(d)), `${x - O.x},${y - O.y} → ${d}`).toBe(true)
        expect(hasDir(mask, turn(d, 1)), `kąt ${x - O.x},${y - O.y}`).toBe(false)
        if (isDiagonal(d)) for (const q of obokSkosu(x, y, d)) expect(w.road(q.x, q.y) || Number(w.blocked(q.x, q.y))).toBe(0)
      }
    }
}

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = O.x - 50; x < O.x + 60; x++)
    for (let y = O.y - 50; y < O.y + 60; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      w.occupied.delete(tileKey(x, y))
    }
  p = g.join('ala')
  Object.assign(p, {level: 30, money: 1e9})
})

describe('układanie na skos', () => {
  it('skos kosztuje tyle co prosta o tylu samych polach, a maska ma po obu stronach ten sam krok', () => {
    droga(kroki(0, 0, '3333'))
    expect(road(0, 0)).toBe(bit(3))
    expect(road(2, 2)).toBe(bit(3) | bit(7))
    expect(road(1, 0)).toBe(0)
    expect(carMask(g.world, O.x + 2, O.y + 2)).toBe(bit(3) | bit(7))
    porzadne()
    gladkie()
    g.do(p, {t: 'cofnij-droge'})
    expect(road(2, 2)).toBe(0)
  })

  it('zburzone pole odczepia sąsiadów, a cofnięcie oddaje skos', () => {
    droga(kroki(0, 0, '3333'))
    const m = p.money
    g.do(p, {t: 'zburz-droge', tiles: [[O.x + 2, O.y + 2]]})
    expect(p.money).toBeGreaterThan(m)
    expect([road(1, 1), road(2, 2), road(3, 3)]).toEqual([bit(7), 0, bit(3)])
    g.do(p, {t: 'cofnij-droge'})
    expect(road(2, 2)).toBe(bit(3) | bit(7))
    gladkie()
  })

  it.each([
    ['załamanie o 45 stopni', ['2233']],
    ['zakręt o 90 stopni między skosami', ['3311']],
    ['krzyż dwóch skosów', ['3333', [4, 0, '5555']]],
    ['dojście skosu do skosu', ['333333', [3, 3, '1112']]],
    ['widełki', ['4433', [0, 2, '55']]],
    ['skos schodzi się z prostą pod kątem prostym', ['222222', [3, 0, '433']]],
    ['ślepy koniec po skosie', ['33']]
  ] as [string, [string, ...[number, number, string][]]][])('%s', (_, [pierwsza, ...reszta]) => {
    droga(kroki(0, 0, pierwsza))
    for (const [x, y, dirs] of reszta) droga(kroki(x, y, dirs))
    porzadne()
    gladkie()
  })

  it('odmawia z powodem: za ostro, za blisko, przez ścianę, w poprzek toru między polami', () => {
    droga(kroki(0, 0, '222222'))
    expect(odmowa(kroki(3, 0, '333'))).toContain('Za ostro')
    expect(odmowa(kroki(0, 10, '225'))).toContain('Za ostro')
    droga(kroki(0, 10, '3333'))
    expect(odmowa(kroki(-3, 11, '222'))).toContain('ścina róg')
    g.world.occupied.set(tileKey(O.x + 21, O.y), 1)
    expect(odmowa(kroki(20, 0, '33'))).toContain('stoi obok')
    g.world.setTile('rail', O.x + 21, O.y + 10, bit(5))
    g.world.setTile('rail', O.x + 20, O.y + 11, bit(1))
    expect(odmowa(kroki(20, 10, '33'))).toContain('Dwa skosy')
    expect(
      odmowa([
        [O.x, O.y + 20],
        [O.x + 2, O.y + 22]
      ])
    ).toContain('przeskakiwać')
  })

  it('każdy przekrój idzie na skos, ale z szeroką drogą łączy się tylko tam, gdzie biegnie prosto', () => {
    for (const k of PRZEKROJE) {
      const kind = k.roads.includes('asfalt') ? ASFALT : k.roads.includes('ekspresowka') ? 5 : 6
      droga(kroki(-20, 20, '33333333'), kind, k.id)
      expect(czytaj(g.world.pasy(O.x - 16, O.y + 24)), k.key).toMatchObject({rola: k.wide > 1 ? 'skos' : 'prosta', dir: 3})
      if (k.wide > 1) expect(odmowa(kroki(-16, 12, '444444444444')), k.key).toContain('tylko tam, gdzie biegnie prosto')
      for (let x = O.x - 25; x < O.x; x++)
        for (let y = O.y + 8; y < O.y + 35; y++) {
          g.world.setTile('road', x, y, 0)
          g.world.setPasy(x, y, 0)
        }
    }
    const aleja = PRZEKROJE.find(k => k.key === '2+2')!
    droga(kroki(0, 10, '22222222'), ASFALT, aleja.id)
    expect(odmowa(kroki(2, 7, '333'))).toContain('na wprost')
    droga(kroki(20, 0, '3333'))
    expect(odmowa(kroki(18, 2, '22222222'), ASFALT, aleja.id)).toContain('na wprost')
  })

  it('rogów ściętych przez skos pilnuje także ten, kto stawia dom albo kładzie tor', () => {
    droga(kroki(0, 0, '333'))
    expect(scina(g.world, O.x + 1, O.y)).not.toBeNull()
    expect(scina(g.world, O.x + 3, O.y)).toBeNull()
    expect(g.world.vacant(O.x + 1, O.y)).toBe(false)
    g.put(p, O.x, O.y)
    expect(g.refusal(p, {t: 'budynek', type: 'dom', x: O.x + 1, y: O.y})).toContain('ścina róg')
    // Skos toru przeciąłby skos drogi w samym rogu, gdzie nie ma pola na przejazd
    expect(linkError(g.world, 'rail', O.x + 1, O.y, 5, {tunnels: false})).toBe('skos-na-skos')
    expect(linkError(g.world, 'tram', O.x + 1, O.y, 5, {tunnels: false})).toBe('skos-na-skos')
    expect(linkError(g.world, 'rail', O.x + 5, O.y, 5, {tunnels: false})).toBeNull()
  })

  it('tor przecina skos na wprost i na ukos, a przejazd ma linię zatrzymania w bezpiecznej odległości', () => {
    droga(kroki(0, 0, '33333333'))
    const tor = (path: Trasa): void => {
      g.put(p, path[1]![0], path[1]![1])
      g.do(p, {t: 'tor', layer: 'rail', path})
    }
    tor(kroki(-3, 4, '22222222222'))
    expect(g.world.crossings.has(tileKey(O.x + 4, O.y + 4))).toBe(true)
    tor(kroki(8, 4, '5555'))
    expect(g.world.crossings.has(tileKey(O.x + 6, O.y + 6))).toBe(true)
    for (const [x, d] of [
      [3, 3],
      [5, 7],
      [5, 3],
      [7, 7]
    ] as [number, Dir][]) {
      const o = plyta(x, x).odcinki.find(k => k.wyjazd === d)!
      const przod = at(o, o.stop!)
      const srodek = x === 3 || (x === 5 && d === 7) ? 4.5 : 6.5
      const far = Math.hypot(przod.x - O.x - srodek, przod.y - O.y - srodek)
      expect(far, `${x} ${d}`).toBeGreaterThan(0.6)
      expect(far, `${x} ${d}`).toBeLessThan(1.4)
    }
    gladkie()
  })

  it('cudzej działki skos nie ruszy nawet rogiem', () => {
    const other = g.join('ola')
    Object.assign(other, {level: 30, money: 1e9})
    const {x, y} = {x: O.x + 1, y: O.y}
    g.put(other, x, y)
    const v = {...widok(), parcel: () => ({owner: other.id})}
    expect(bladSkosu(v, O.x, O.y, 3, p.id)?.text).toContain('cudzej')
    expect(bladSkosu(v, O.x, O.y, 3, other.id)).toBeNull()
    // Znajomy ze zgodą na budowanie może ściąć ten róg
    expect(bladSkosu({...v, zgoda: (czyja, kto) => czyja === other.id && kto === p.id}, O.x, O.y, 3, p.id)).toBeNull()
    // Znajomy ze zgodą na budowanie może ściąć ten róg
    expect(bladSkosu({...v, zgoda: (czyja, kto) => czyja === other.id && kto === p.id}, O.x, O.y, 3, p.id)).toBeNull()
  })
})

const widok = (): Parameters<typeof bladSkosu>[0] => {
  const w = g.world
  return {
    kind: (x, y) => w.kind(x, y),
    road: (x, y) => w.road(x, y),
    surface: (x, y) => w.surface(x, y),
    rail: (x, y) => w.rail(x, y),
    tram: (x, y) => w.tram(x, y),
    blocked: (x, y) => w.blocked(x, y),
    pasy: (x, y) => w.pasy(x, y),
    bridge: (x, y) => w.bridge(x, y),
    parcel: () => undefined
  }
}

describe('chodnik i ścieżka na skos', () => {
  it.each([CHODNIK, ROWEROWA])('nawierzchnia %i idzie po skosie i nie robi z ulicy skrzyżowania', kind => {
    droga(kroki(0, 0, '333333'))
    droga(kroki(3, 3, '111'), kind)
    expect(road(3, 3)).toBe(bit(1) | bit(3) | bit(7))
    expect(countDirs(carMask(g.world, O.x + 3, O.y + 3))).toBe(2)
    expect(plyta(3, 3).rodzaj).toBe('pole')
    expect(drogaPod(g.world, O.x + 4.95, O.y + 2.1)).toEqual({x: O.x + 4, y: O.y + 2})
    porzadne()
    gladkie()
  })
})

describe('skrzyżowania skosów', () => {
  it('krzyż jest równy krzyżowi prostych: światła na dwie osie, skręt w prawo, w lewo i prosto', () => {
    droga(kroki(0, 0, '33333333'))
    droga(kroki(8, 0, '55555555'))
    const k = plyta(4, 4)
    expect(k.ramiona!.map(r => r.d)).toEqual([1, 3, 5, 7])
    for (const d of [1, 3, 5, 7] as const)
      expect(
        k.odcinki
          .filter(o => o.wjazd === d)
          .map(o => o.skret)
          .toSorted()
      ).toEqual([-1, 0, 1])
    expect(k.ramiona!.map(r => r.znak)).toEqual(['glowna', 'ustap', 'glowna', 'ustap'])
    expect(swiatloDla(4, 4, 1, 1000)).toBe(swiatloDla(4, 4, 5, 1000))
    expect(swiatloDla(4, 4, 3, 1000)).toBe(swiatloDla(4, 4, 7, 1000))
    expect(new Set([0, 4000, 8000, 12000].map(t => swiatloDla(4, 4, 1, t) === swiatloDla(4, 4, 3, t)))).toContain(false)
    expect(onZebra(g.world, O.x + 5.05, O.y + 4.1)).toBe(true)
  })

  it('w widełkach jedzie pierwszy ten, kto skręca najmniej, i zawsze ktoś ma pierwszeństwo', () => {
    droga(kroki(0, 0, '4433'))
    droga(kroki(0, 2, '55'))
    const k = plyta(0, 2)
    expect(k.ramiona!.map(r => [r.d, r.znak])).toEqual([
      [0, 'glowna'],
      [3, 'glowna'],
      [5, 'ustap']
    ])
    expect(k.odcinki).toHaveLength(6)
  })
})

describe('szukanie trasy ze skosami', () => {
  const szukaj = (x0: number, y0: number, x1: number, y1: number): Point[] | null =>
    trasaNaSkos(g.world, {x: O.x + x0, y: O.y + y0}, {x: O.x + x1, y: O.y + y1}, p.id)
  const kierunki = (path: Point[]): Dir[] =>
    path.slice(1).map((b, i) => DIRS.find(d => path[i]!.x + DX[d] === b.x && path[i]!.y + DY[d] === b.y)!)
  const plan = (path: Point[]): string | null => planujDroge(g.world, path, ASFALT, 0, p.id).error as string | null

  it('w szczerym polu załamuje się raz, a do istniejącej drogi dochodzi pod kątem prostym', () => {
    const wolna = szukaj(0, 0, 14, 9)!
    expect(wolna).toHaveLength(15)
    expect(kierunki(wolna).filter((d, i, all) => i && d !== all[i - 1])).toHaveLength(1)
    droga(kroki(0, 0, '2222222222'))
    const path = szukaj(5, 0, 15, 11)!
    expect(kierunki(path)[0]).toBe(4)
    expect(plan(path)).toBeNull()
    // Przez drogę też przechodzi na wprost
    const przez = szukaj(3, -6, 12, 7)!
    expect(plan(przez)).toBeNull()
  })

  it('omija domy razem z ich rogami', () => {
    for (let x = 3; x < 7; x++) for (let y = 2; y < 6; y++) g.world.occupied.set(tileKey(O.x + x, O.y + y), 1)
    const path = szukaj(0, 0, 9, 8)!
    expect(plan(path)).toBeNull()
    for (const [i, d] of kierunki(path).entries())
      if (isDiagonal(d)) for (const q of obokSkosu(path[i]!.x, path[i]!.y, d)) expect(g.world.blocked(q.x, q.y)).toBe(false)
  })

  it('przez górę idzie prosto tunelem, a na skos dopiero za nią', () => {
    // Pasmo skał w poprzek świata, dwa pola grube
    g.world.kind = x => (x === O.x + 5 || x === O.x + 6 ? Terrain.MOUNTAIN : Terrain.GRASS)
    expect(odmowa(kroki(2, 2, '33333'))).toContain('Tunel idzie tylko prosto')
    const path = szukaj(0, 0, 12, 7)!
    expect(plan(path)).toBeNull()
    for (const [i, d] of kierunki(path).entries())
      if ([path[i]!, path[i + 1]!].some(q => g.world.kind(q.x, q.y) === Terrain.MOUNTAIN)) expect(d).toBe(2)
    expect(kierunki(path).some(isDiagonal)).toBe(true)
    droga(path.map(q => [q.x, q.y]))
    porzadne()
    gladkie()
  })

  it('przystanek autobusowy staje na skosie tylko na samym chodniku, a potem pilnuje swojej ulicy', () => {
    droga(kroki(0, 0, '333333'))
    const stacja = (x: number, y: number, type: string) => ({t: 'stacja', layer: 'bus', x: O.x + x, y: O.y + y, type}) as const
    g.put(p, O.x + 3, O.y + 3)
    for (const type of ['bus-pks', 'bus-zatoka']) expect(g.refusal(p, stacja(3, 3, type)), type).toContain('na samym chodniku')
    g.do(p, stacja(3, 3, 'bus-szklana'))
    const s = [...g.world.stations.values()].at(-1)!
    expect([s.axis & 3, isDiagonal(s.side), s.waski]).toEqual([3, true, true])
    expect(postoje(g.world, s).map(q => [q.x, q.y, q.dokad])).toEqual([
      [s.x, s.y, s.axis],
      [s.x, s.y, opposite(s.axis)]
    ])
    // Drugi skos zrobiłby z przystanku skrzyżowanie, a zburzenie ulicy zostawiłoby go w trawie
    expect(odmowa(kroki(3, 3, '111'))).toContain('stoi przystanek')
    expect(g.refusal(p, {t: 'zburz-droge', tiles: [[O.x + 3, O.y + 3]]})).toContain('stoi przystanek')
    expect(road(3, 3)).toBe(bit(3) | bit(7))
  })

  it('peron nie wchodzi na róg, który ścina skos', () => {
    droga(kroki(0, 0, '3333'))
    // Tor biegnie wzdłuż wschodu dwa pola niżej niż róg, więc peron od północy trafiłby w skos
    g.put(p, O.x + 1, O.y + 4)
    expect(scina(g.world, O.x + 1, O.y + 2)).not.toBeNull()
    g.do(p, {t: 'tor', layer: 'rail', path: kroki(-2, 3, '222')})
    g.do(p, {t: 'stacja', layer: 'rail', x: O.x, y: O.y + 3, type: 'rail-zadanie'})
    const s = [...g.world.stations.values()].at(-1)!
    for (const q of obrys(s)) expect(scina(g.world, q.x, q.y)).toBeNull()
  })

  it('w ćwierć setki pól po przekątnej odpowiada w kilka milisekund', () => {
    szukaj(-40, -40, 40, 30)
    // Najlepszy z pięciu przebiegów mówi o kodzie, a średnia także o tym, czym komputer zajmuje się obok
    const czasy = Array.from({length: 5}, (_, i) => {
      const t = performance.now()
      szukaj(-40, -40, 40, 30 + i)
      return performance.now() - t
    })
    expect(Math.min(...czasy)).toBeLessThan(60)
  })
})

describe('losowe sieci', () => {
  it.each([1, 2, 3, 4, 5, 6])('sieć %i: pasy bez dziur, rogi wolne, wszędzie da się dojechać', ziarno => {
    const los = sequence(ziarno * 7 + 1)
    const n = (k: number): number => Math.floor(los() * k)
    let zbudowane = 0
    for (let i = 0; i < 90; i++) {
      const start: Point = {x: O.x + n(40) - 10, y: O.y + n(40) - 10}
      let path: Point[] | null
      if (i % 3 === 0) path = trasaNaSkos(g.world, start, {x: O.x + n(40) - 10, y: O.y + n(40) - 10}, p.id)
      else {
        // Spacer z losowymi zakrętami, także takimi, których nie wolno
        path = [start]
        let d = n(8) as Dir
        for (let k = 0; k < 4 + n(12); k++) {
          if (n(4) === 0) d = turn(d, n(5) - 2)
          path.push({x: path.at(-1)!.x + DX[d], y: path.at(-1)!.y + DY[d]})
        }
      }
      if (!path || path.length < 2) continue
      const mid = path[path.length >> 1]!
      g.put(p, mid.x, mid.y)
      if (g.game.act(p.id, {t: 'droga', path: path.map(q => [q.x, q.y] as [number, number]), kind: n(5) ? ASFALT : 0}).ok) zbudowane++
      if (i % 17 === 16) {
        const pola = wszystkie()
        const {x, y} = pola[n(pola.length)]!
        g.put(p, x, y)
        g.do(p, {t: 'zburz-droge', tiles: [[x, y]]})
      }
    }
    expect(zbudowane).toBeGreaterThan(15)
    expect(wszystkie().some(q => road(q.x - O.x, q.y - O.y) & 0b10101010)).toBe(true)
    porzadne()
    gladkie()
    // Auto na każdym pasie ma pod wszystkimi kołami drogę, jedzie z prądem, a mapa zna jego pas
    const w = g.world
    for (const q of wszystkie())
      for (const o of q.odcinki)
        for (let s = 0.05; s < o.linia.long; s += 0.2) {
          const m = at(o, s)
          expect(footing(w, m.x, m.y)).toBe('jedzie')
          expect(paceAt(w, m.x, m.y).road, `${m.x - O.x},${m.y - O.y}`).toBe(true)
          expect(Math.abs(w.mapa.pod(m.x, m.y)!.bok)).toBeLessThan(0.02)
          expect(podPrad(w.mapa, m.x, m.y, 0, m.angle)).toBe(false)
        }
    // Kurier trafi drogą tam, dokąd prowadzą pasy
    const osiagalne = new Set<Plyta>()
    const [pierwsza] = wszystkie()
    const kolejka = [pierwsza!]
    for (const q of kolejka) {
      if (osiagalne.has(q)) continue
      osiagalne.add(q)
      for (const o of q.odcinki) kolejka.push(w.mapa.przed(o)!)
    }
    const cel = [...osiagalne].at(-1)!
    const trasa = driveRoute(w, {x: pierwsza!.x, y: pierwsza!.y}, {x: cel.x, y: cel.y})!
    expect(trasa).not.toBeNull()
    for (const [i, b] of trasa.slice(1).entries()) {
      const a = trasa[i]!
      expect(dirsOf(w.road(a.x, a.y)).some(d => a.x + DX[d] === b.x && a.y + DY[d] === b.y)).toBe(true)
    }
  })
})
