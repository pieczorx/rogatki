import {describe, expect, it} from 'vitest'
import {sizeOf} from '../src/client/render/auta/flota.ts'
import {parkingNear} from '../src/server/sim/auta.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {doSkosu} from '../src/shared/drogi.ts'
import {bit, type Dir, DX, DY, opposite, tileKey} from '../src/shared/geo.ts'
import {type Body, type DriveView, footing, type Rig, roll} from '../src/shared/jazda.ts'
import {sequence} from '../src/shared/random.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

/** Osiedle: ulice co cztery pola, a między nimi domy z przerwami, zaułkami i dziedzińcami */
const osiedle = {
  kind: () => Terrain.GRASS,
  road: (x: number, y: number) => (x % 4 === 0 || y % 4 === 0 ? 0b1010101 : 0),
  blocked: (x: number, y: number) => x % 4 !== 0 && y % 4 !== 0 && (x * 7 + y * 13) % 5 !== 0,
  bridgeInfo: () => undefined,
  surface: () => 4
} as unknown as DriveView

/** Jak głęboko w ścianie siedzi najgorszy róg auta */
function wSciance(r: Rig, b: Body, view = osiedle): number {
  let worst = 0
  for (const along of [b.front, b.back])
    for (const side of [-b.half, b.half]) {
      const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)]
      const [x, y] = [r.x + c * along - s * side, r.y + s * along + c * side]
      const [tx, ty] = [Math.floor(x), Math.floor(y)]
      if (footing(view, x, y) !== 'stop') continue
      const skos = doSkosu(view, x, y)
      const open = [
        [x - tx, tx - 1, ty],
        [tx + 1 - x, tx + 1, ty],
        [y - ty, tx, ty - 1],
        [ty + 1 - y, tx, ty + 1]
      ].flatMap(([far, nx, ny]) => (footing(view, nx! + 0.5, ny! + 0.5) === 'stop' ? [] : [far!]))
      if (skos) open.push(Math.hypot(skos.x, skos.y))
      worst = Math.max(worst, open.length ? Math.min(...open) : 1)
    }
  return worst
}

/** Kierowca bez prawa jazdy: gaz do dechy, a kierownica gdzie popadnie */
function szalej(
  id: string,
  seed: number,
  body?: Body,
  view = osiedle,
  [x, y, angle] = [40.5, 42.5, Math.PI / 2]
): {worst: number; often: number; stuck: number; far: number} {
  const random = sequence(seed)
  const type = autoType(id)
  const size = sizeOf(id)
  const r: Rig = {x: x!, y: y!, angle: angle!, v: 0, side: 0, wheel: 0}
  let [worst, deep, still, stuck, far] = [0, 0, 0, 0, 0]
  let p = {gas: 1, brake: 0, wheel: 0, hand: false}
  const n = 60 * 60
  for (let i = 0; i < n; i++) {
    if (i % 40 === 0) {
      const back = random() < 0.3
      p = {gas: back ? 0 : 1, brake: back ? 1 : 0, wheel: Math.round(random() * 2 - 1), hand: random() < 0.1}
    }
    const {moved} = roll(r, p, type, view, 1 / 60, false, body)
    far += moved
    still = moved > 0.002 ? 0 : still + 1
    stuck = Math.max(stuck, still / 60)
    const w = wSciance(r, size, view)
    worst = Math.max(worst, w)
    if (w > 0.05) deep++
  }
  return {worst, often: deep / n, stuck, far}
}

/** Zwykły kierowca: jedzie ulicami od skrzyżowania do skrzyżowania i zwalnia przed zakrętem. Ile pól dalej był po minucie. */
function jedz(id: string, seed: number, body?: Body): {pola: number; worst: number} {
  const random = sequence(seed)
  const type = autoType(id)
  const r: Rig = {x: 40.5, y: 40.5, angle: 0, v: 0, side: 0, wheel: 0}
  let [cx, cy, dir] = [44, 40, 0]
  let [pola, worst] = [0, 0]
  for (let i = 0; i < 60 * 60; i++) {
    const [tx, ty] = [cx + 0.5, cy + 0.5]
    if (Math.hypot(tx - r.x, ty - r.y) < 0.55) {
      pola += 4
      dir = (dir + [0, 0, 1, 3][Math.floor(random() * 4)]!) % 4
      cx += [4, 0, -4, 0][dir]!
      cy += [0, 4, 0, -4][dir]!
    }
    const way = Math.atan2(ty - r.y, tx - r.x)
    const off = Math.atan2(Math.sin(way - r.angle), Math.cos(way - r.angle))
    const near = Math.hypot(tx - r.x, ty - r.y) < 1.6
    const most = Math.abs(off) > 0.5 ? 1.2 : near ? 2 : 5
    const p = {gas: r.v < most ? 1 : 0, brake: r.v > most + 0.5 ? 0.7 : 0, wheel: Math.max(-1, Math.min(1, off * 2.5)), hand: false}
    roll(r, p, type, osiedle, 1 / 60, false, body)
    worst = Math.max(worst, wSciance(r, sizeOf(id)))
  }
  return {pola, worst}
}

/** Ulice przez gęsty las: każda od pola i dalej krokami w podanych kierunkach */
function wLesie(...ulice: [x: number, y: number, kroki: string][]): DriveView {
  const drogi = new Map<number, number>()
  const dodaj = (x: number, y: number, d: Dir): unknown => drogi.set(tileKey(x, y), (drogi.get(tileKey(x, y)) ?? 0) | bit(d))
  for (let [x, y, kroki] of ulice)
    for (const d of [...kroki].map(Number) as Dir[]) {
      dodaj(x, y, d)
      x += DX[d]!
      y += DY[d]!
      dodaj(x, y, opposite(d))
    }
  return {
    kind: () => Terrain.FOREST,
    road: (x: number, y: number) => drogi.get(tileKey(x, y)) ?? 0,
    blocked: () => false,
    bridgeInfo: () => undefined,
    surface: () => 4
  } as unknown as DriveView
}
/** Skos z odnogą na ukos i zakrętem w prostą ulicę */
const widly = wLesie([0, 0, '333333222222'], [3, 3, '55555544444'])

/** Jedzie prawym pasem od pola do pola i mówi, na którym stanęło; null, gdy dojechało */
function przejazd(id: string, view: DriveView, x: number, y: number, kroki: string): string | null {
  const dirs = [...kroki].map(Number)
  const cele = dirs.map(d => {
    const l = 0.138 / Math.hypot(DX[d]!, DY[d]!)
    const cel = [x + 0.5 - DY[d]! * l, y + 0.5 + DX[d]! * l] as const
    x += DX[d]!
    y += DY[d]!
    return cel
  })
  const r: Rig = {x: cele[0]![0], y: cele[0]![1], angle: Math.atan2(DY[dirs[0]!]!, DX[dirs[0]!]!), v: 0, side: 0, wheel: 0}
  let i = 1
  for (let k = 0; k < 60 * 40; k++) {
    if (Math.hypot(cele[i]![0] - r.x, cele[i]![1] - r.y) < 0.45 && ++i === cele.length) return null
    const way = Math.atan2(cele[i]![1] - r.y, cele[i]![0] - r.x)
    const off = Math.atan2(Math.sin(way - r.angle), Math.cos(way - r.angle))
    roll(
      r,
      {gas: r.v < 1.5 ? 1 : 0, brake: 0, wheel: Math.max(-1, Math.min(1, off * 3)), hand: false},
      autoType(id),
      view,
      1 / 60,
      false,
      sizeOf(id)
    )
  }
  return `${r.x.toFixed(1)},${r.y.toFixed(1)}`
}

describe('auta i ściany', () => {
  const AUTA = ['maluch', 'polonez', 'teslunia-x', 'autobus', 'autokar', 'tirowicz', 'radiowoz']

  it('zderzak nie wjeżdża w dom, choćby kierowca bardzo się starał', () => {
    for (const id of AUTA) {
      const long = sizeOf(id).front > 0.45
      for (const seed of [1, 2, 3]) {
        const bez = szalej(id, seed)
        const {worst, often, stuck, far} = szalej(id, seed, sizeOf(id))
        // Bez nadwozia ta sama jazda kończy się w cudzym salonie, więc test naprawdę coś mierzy
        expect(bez.often, id).toBeGreaterThan(0.02)
        // Ciężarówka w zaułku nie ma się dokąd odsunąć i wtedy woli zostać w ścianie, niż utknąć
        expect(often, id).toBeLessThan(long ? 0.08 : 0.005)
        if (!long) expect(worst, id).toBeLessThan(0.12)
        expect(stuck, id).toBeLessThan(5)
        expect(far, id).toBeGreaterThan(15)
      }
    }
  })

  it('zwykła jazda ulicami jest tak samo szybka jak bez ścian w zderzaku', () => {
    for (const id of AUTA) {
      const [bez, z] = [undefined, sizeOf(id)].map(b => [1, 2, 3].map(seed => jedz(id, seed, b)))
      const pola = (q: typeof bez): number => q!.reduce((n, j) => n + j.pola, 0)
      expect(pola(z), id).toBeGreaterThan(pola(bez) * 0.88)
      for (const j of z!) expect(j.worst, id).toBeLessThan(0.06)
    }
  })

  it('skosem przez las przejeżdża się w obie strony, przez zakręt i przez skrzyżowanie', () => {
    for (const id of AUTA) {
      expect(przejazd(id, widly, 0, 0, '3333332222'), id).toBeNull()
      expect(przejazd(id, widly, 11, 6, '6666677777'), id).toBeNull()
      expect(przejazd(id, widly, -3, 13, '000011111133322'), id).toBeNull()
      expect(przejazd(id, widly, -3, 13, '000011111177'), id).toBeNull()
    }
  })

  it('na skosie przez las nie ma pułapek, a w drzewa dalej się nie wjeżdża', () => {
    for (const id of AUTA)
      for (const seed of [1, 2, 3]) {
        const {often, stuck, far} = szalej(id, seed, sizeOf(id), widly, [3.5, 3.5, Math.PI / 4])
        // Ciężarówka w poprzek wąskiej drogi opiera się o las z obu stron i tak jak w zaułku nie ma się dokąd odsunąć
        if (sizeOf(id).front <= 0.45) expect(often, id).toBeLessThan(0.005)
        expect(stuck, id).toBeLessThan(5)
        expect(far, id).toBeGreaterThan(25)
      }
  })

  it('przy drodze przez las jest pobocze: zjeżdża się na nie, staje i wraca na jezdnię', () => {
    for (const [view, x, y, angle] of [
      [wLesie([-6, 0, '222222222222']), 0.5, 0.638, 0],
      [widly, 8.5, 6.638, 0],
      [widly, 1.6, 1.8, Math.PI / 4]
    ] as [DriveView, number, number, number][])
      for (const id of AUTA) {
        const size = sizeOf(id)
        const r: Rig = {x, y, angle, v: 0, side: 0, wheel: 0}
        const jedz = (gas: number, brake: number, cel: number, s: number): void => {
          for (let i = 0; i < s * 60; i++) {
            const off = Math.atan2(Math.sin(cel - r.angle), Math.cos(cel - r.angle))
            const wheel = Math.max(-1, Math.min(1, off * 4)) * (r.v < 0 ? -1 : 1)
            roll(r, {gas: r.v < 1.2 ? gas : 0, brake, wheel, hand: false}, autoType(id), view, 1 / 60, false, size)
          }
        }
        /** Jak daleko od osi jezdni, w prawo */
        const bok = (): number =>
          (r.y - (y - 0.138 * Math.cos(angle))) * Math.cos(angle) - (r.x - (x + 0.138 * Math.sin(angle))) * Math.sin(angle)
        jedz(1, 0, angle + 0.7, 1.4)
        jedz(1, 0, angle, 0.8)
        jedz(0, 1, angle, 0.1)
        while (r.v > 0.05) jedz(0, 1, angle, 0.02)
        // Całe auto stoi poza jezdnią i nie siedzi w drzewie
        expect(bok() - size.half, `zjazd ${id}`).toBeGreaterThan(0.3)
        expect(wSciance(r, size, view), id).toBeLessThan(0.1)
        jedz(1, 0, angle - 0.7, 2.2)
        expect(bok() - size.half, `powrót ${id}`).toBeLessThan(0.29)
      }
  })

  it('z pobocza w lesie zawsze da się wyjechać, z której strony by się na nie nie wjechało', () => {
    const prosta = wLesie([-20, 0, '2'.repeat(60)], [6, 0, '4'.repeat(20)])
    for (const id of AUTA)
      for (const seed of [1, 2, 3, 4]) {
        const {stuck, far} = szalej(id, seed, sizeOf(id), prosta, [0.5, 0.6, 0])
        expect(stuck, id).toBeLessThan(5)
        expect(far, id).toBeGreaterThan(25)
      }
  })

  it('zaparkowane auto stoi całe na wolnym polu, także ciężarówka w środku wsi', () => {
    const g = new TestGame()
    const town = g.world.towns.get(g.world.spawnTown!)!
    let ile = 0
    for (const id of ['maluch', 'tirowicz', 'autokar']) {
      const {front} = sizeOf(id)
      for (let i = 0; i < 40; i++) {
        const spot = parkingNear(g.game, town.x + ((i * 5) % 17) - 8, town.y + ((i * 3) % 17) - 8, id)
        if (!spot) continue
        ile++
        for (const l of [front, -front]) {
          const [x, y] = [Math.floor(spot.x + Math.cos(spot.angle) * l), Math.floor(spot.y + Math.sin(spot.angle) * l)]
          expect(g.world.blocked(x, y), `${id} ${x},${y}`).toBe(false)
        }
      }
    }
    expect(ile).toBeGreaterThan(80)
  })
})
