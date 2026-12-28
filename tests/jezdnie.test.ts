import {beforeEach, describe, expect, it} from 'vitest'
import {fleetOf, own, steerAuto} from '../src/server/sim/auta.ts'
import type {Auto, Player} from '../src/server/types.ts'
import {WALKWAYS} from '../src/shared/drogi.ts'
import {bit, type Dir, DX, DY, opposite, type Point, SIDES, tileKey, turn} from '../src/shared/geo.ts'
import {czytaj, type Odcinek, type Plyta, podPrad, type Przekroj, PRZEKROJE} from '../src/shared/pasy.ts'
import {czesci, kolumna, planujDroge, polaLuku} from '../src/shared/ukladanie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

let g: TestGame
let p: Player
const O = {x: 120, y: 80}
const CHODNIK = WALKWAYS.find(r => r.key !== 'deptak')!.id
const po = (key: string): Przekroj => PRZEKROJE.find(k => k.key === key)!
const at = (x: number, y: number): [number, number] => [O.x + x, O.y + y]

/** Łamana przez podane rogi */
function trasa(...rogi: [number, number][]): [number, number][] {
  const out = [at(...rogi[0]!)]
  for (let i = 1; i < rogi.length; i++) {
    const [x, y] = at(...rogi[i]!)
    let [cx, cy] = out.at(-1)!
    while (cx !== x || cy !== y) out.push([(cx += Math.sign(x - cx)), (cy += cx === x ? Math.sign(y - cy) : 0)])
  }
  return out
}
const droga = (path: [number, number][], przekroj = 0, kind = 4, who = p): void => {
  g.put(who, path[0]![0], path[0]![1])
  g.do(who, {t: 'droga', path, kind, przekroj})
}
const odmowa = (path: [number, number][], przekroj = 0, kind = 4, who = p): string => {
  g.put(who, path[0]![0], path[0]![1])
  return g.refusal(who, {t: 'droga', path, kind, przekroj})
}
const plyty = (): Set<Plyta> => {
  const out = new Set<Plyta>()
  for (let x = -20; x <= 40; x++) for (let y = -20; y <= 40; y++) for (const q of g.world.mapa.na(...at(x, y))) out.add(q)
  return out
}
/** Zapis i maski muszą sobie nie przeczyć: połączenia są obustronne, a kawałki całe */
function zdrowe(): void {
  const w = g.world
  for (let x = O.x - 20; x <= O.x + 40; x++)
    for (let y = O.y - 20; y <= O.y + 40; y++) {
      const z = czytaj(w.pasy(x, y))
      if (z) expect(w.road(x, y), `zapis bez drogi ${x - O.x},${y - O.y}`).not.toBe(0)
      for (const d of SIDES)
        if (w.road(x, y) & bit(d)) expect(w.road(x + DX[d], y + DY[d]) & bit(opposite(d)), `${x - O.x},${y - O.y} → ${d}`).not.toBe(0)
      if (z?.rola === 'prosta' && z.przekroj.wide > 1) {
        const r = turn(z.dir, 2)
        for (let k = 0; k < z.przekroj.wide; k++) {
          const s = czytaj(w.pasy(x + DX[r] * (k - z.kol), y + DY[r] * (k - z.kol)))
          expect(s, `plaster ${x - O.x},${y - O.y}`).toMatchObject({rola: 'prosta', dir: z.dir, kol: k})
        }
      }
      if (z?.rola === 'skrzyzowanie')
        for (let i = 0; i < z.w * z.h; i++)
          expect(czytaj(w.pasy(x - z.dx + (i % z.w), y - z.dy + Math.floor(i / z.w)))).toMatchObject({w: z.w, h: z.h, dx: i % z.w})
    }
}
/** Każdy pas prowadzi dalej, chyba że to koniec świata zbudowanego w teście */
function ciagle(luzem = 0): void {
  const konce: Odcinek[] = []
  for (const q of plyty()) for (const o of q.odcinki) if (!g.world.mapa.dalej(o).length) konce.push(o)
  expect(konce.map(o => [o.linia.p.at(-4)! - O.x, o.linia.p.at(-3)! - O.y, o.wyjazd])).toHaveLength(luzem)
}

beforeEach(() => {
  g = new TestGame()
  for (const w of [g.world]) {
    const {kind, blocked} = Object.getPrototypeOf(w) as typeof w
    const land = (x: number, y: number): boolean => x > O.x - 40 && x < O.x + 60 && y > O.y - 40 && y < O.y + 60
    w.kind = (x, y) => (land(x, y) ? Terrain.GRASS : kind.call(w, x, y))
    w.blocked = (x, y) => (land(x, y) ? w.occupied.has(tileKey(x, y)) : blocked.call(w, x, y))
  }
  // Czysta kartka bez dróg z generatora
  for (let x = -40; x < 60; x++)
    for (let y = -40; y < 60; y++) {
      const [tx, ty] = at(x, y)
      if (g.world.road(tx, ty)) g.world.setTile('road', tx, ty, 0)
    }
  p = g.join('ala')
  p.level = 30
  p.money = 1e8
})

describe('szeroka droga na mapie', () => {
  it.each(PRZEKROJE.filter(k => k.wide > 1).map(k => [k.key, k] as const))('%s: prosto, w prawo i w lewo bez urwanego pasa', (_, k) => {
    const kind = k.roads.includes('asfalt') ? 4 : k.roads.includes('ekspresowka') ? 5 : 6
    for (const [i, rogi] of (
      [
        [
          [0, 0],
          [16, 0]
        ],
        [
          [0, 0],
          [16, 0],
          [16, 16]
        ],
        [
          [0, 16],
          [16, 16],
          [16, 0]
        ],
        [
          [16, 16],
          [0, 16],
          [0, 0]
        ],
        [
          [0, 0],
          [0, 16],
          [16, 16]
        ]
      ] as [number, number][][]
    ).entries()) {
      const path = trasa(...rogi)
      droga(path, k.id, kind)
      zdrowe()
      // Lewe pasy ślepych końców zawracają; dalsze czekają na ciąg dalszy
      const slepe = [...plyty()].flatMap(q => [...q.odcinki]).filter(o => !g.world.mapa.dalej(o).length)
      expect(slepe.length, `trasa ${i}`).toBeLessThanOrEqual(k.pasy.length * 2)
      g.do(p, {t: 'cofnij-droge'})
      expect(plyty().size).toBe(0)
    }
  })

  it('łuk zajmuje tylko te pola, po których biegnie', () => {
    for (const k of PRZEKROJE.filter(q => q.wide > 1)) {
      const list = polaLuku(
        czesci(
          trasa([0, 0], [12, 0], [12, 12]).map(([x, y]) => ({x, y})),
          k
        ).luki[0]!,
        k
      )
      const n = k.wide + k.luk
      expect(list.length).toBeLessThan(n * n)
      expect(list.length).toBeGreaterThanOrEqual(k.wide * k.wide)
    }
  })

  it('na zbyt ciasny zakręt mówi, ile brakuje', () => {
    expect(odmowa(trasa([0, 0], [1, 0], [1, 12]), po('3+3-bariera').id, 6)).toContain('Za ciasno na łuk')
    expect(odmowa(trasa([0, 0], [6, 0]), po('4+4-bariera').id, 4)).toContain('nie na takiej nawierzchni')
  })

  it('nie zmieści się tam, gdzie coś stoi, i pokazuje te pola', () => {
    const [x, y] = at(5, 1)
    g.world.occupied.set(tileKey(x, y), 1)
    const path = trasa([0, 0], [10, 0]).map(([a, b]): Point => ({x: a, y: b}))
    const plan = planujDroge(g.world, path, 4, po('2+2').id, p.id)
    expect(plan.zle).toEqual([{x, y}])
    expect(odmowa(trasa([0, 0], [10, 0]), po('2+2').id)).toContain('Nie zmieści się')
  })
})

describe('przecięcia', () => {
  it.each([
    ['2+2', '2+2'],
    ['2+2', '3+3'],
    ['4+4', '2+2'],
    ['2+t+2', '3+3'],
    ['2+2-bus', '2+2'],
    ['3+3', '4+t+4']
  ])('%s i %s dają skrzyżowanie, przez które da się przejechać', (a, b) => {
    droga(trasa([-12, 0], [14, 0]), po(a).id)
    droga(trasa([1, -12], [1, 16]), po(b).id)
    zdrowe()
    const cross = g.world.mapa.ziemia(...at(1, 0))!
    expect(cross.rodzaj).toBe('skrzyzowanie')
    expect(cross.ramiona).toHaveLength(4)
    expect(cross.ramiona!.every(r => r.znak === 'swiatla')).toBe(true)
    for (const o of cross.odcinki) expect(g.world.mapa.dalej(o)).toHaveLength(1)
    // Z każdego ramienia dojedzie się do każdego innego
    for (const r of cross.ramiona!)
      for (const s of cross.ramiona!) {
        if (r === s) continue
        const byWay = cross.odcinki.filter(o => o.wjazd === opposite(r.d) && o.wyjazd === s.d)
        expect(byWay.length, `${r.d} → ${s.d}`).toBeGreaterThan(0)
      }
  })

  it('drobna droga wpada do dużej jako podporządkowana', () => {
    droga(trasa([-10, 0], [12, 0]), po('2+2').id)
    droga(trasa([2, 1], [2, 8]))
    zdrowe()
    const cross = g.world.mapa.ziemia(...at(2, 0))!
    expect(cross.rodzaj).toBe('skrzyzowanie')
    expect([cross.w, cross.h]).toEqual([1, 2])
    expect(cross.ramiona!.map(r => [r.d, r.znak])).toEqual([
      [2, 'glowna'],
      [4, 'ustap'],
      [6, 'glowna']
    ])
    ciagle(0)
  })

  it('zwykła ulica przecina szeroką na wylot', () => {
    droga(trasa([-10, 0], [12, 0]), po('3+3').id)
    droga(trasa([2, -8], [2, 9]))
    zdrowe()
    expect(g.world.mapa.ziemia(...at(2, 0))!.ramiona).toHaveLength(4)
    // Na ślepych końcach 3+3 zawraca się tylko z lewego pasa
    ciagle(4)
  })

  it('w szczerym polu ulica w przedłużeniu szerokiej po prostu się zwęża', () => {
    droga(trasa([-10, 0], [0, 0]), po('2+2').id)
    droga(trasa([0, 0], [8, 0]))
    zdrowe()
    expect([...plyty()].some(q => q.rodzaj === 'skrzyzowanie')).toBe(false)
    ciagle(0)
  })

  it('stara ulica z boczną daje się poszerzyć w miejscu, a boczna zostaje podłączona', () => {
    droga(trasa([-8, 0], [10, 0]), 0, 1)
    droga(trasa([1, 0], [1, 7]), 0, 0)
    droga(trasa([-8, 0], [10, 0]), po('2+2').id, 4)
    zdrowe()
    expect(g.world.mapa.ziemia(...at(1, 0))!.rodzaj).toBe('skrzyzowanie')
    expect(g.world.surface(...at(4, 0))).toBe(4)
    expect(g.world.surface(...at(1, 5))).toBe(0)
    ciagle(0)
    // A potem jeszcze raz, bo już stoi w niej korek
    droga(trasa([-8, 0], [10, 0]), po('3+3').id, 4)
    zdrowe()
    ciagle(4)
  })

  it('zerwanie bocznej prostuje skrzyżowanie, a zerwanie plastra zabiera całą szerokość', () => {
    droga(trasa([-10, 0], [12, 0]), po('2+2').id)
    const before = g.world.pasy(...at(2, 0))
    droga(trasa([2, 1], [2, 8]))
    g.do(p, {t: 'zburz-droge', tiles: trasa([2, 2], [2, 8])})
    zdrowe()
    expect(g.world.pasy(...at(2, 0))).toBe(before)
    g.do(p, {t: 'zburz-droge', tiles: [at(5, 0)]})
    expect(g.world.road(...at(5, 1))).toBe(0)
    zdrowe()
  })

  it('cudzej drogi nikt nie zwęzi', () => {
    droga(trasa([-8, 0], [8, 0]), po('3+3').id)
    const ola = g.join('ola')
    ola.level = 30
    ola.money = 1e8
    expect(odmowa(trasa([-8, 0], [8, 0]), po('2+2').id, 5, ola)).toContain('nie wolno zabrać pasa')
  })
})

describe('jednokierunkowa', () => {
  it('prowadzi od początku do końca, także przez zakręt', () => {
    droga(trasa([0, 0], [6, 0], [6, 6]), po('jedno').id)
    zdrowe()
    let [o] = g.world.mapa.ziemia(...at(1, 0))!.odcinki
    for (let i = 0; i < 10; i++) [o] = g.world.mapa.dalej(o!)
    expect(o!.wyjazd).toBe(4 satisfies Dir)
  })

  it('odwraca się tylko swoją', () => {
    droga(trasa([0, 0], [6, 0]))
    const ola = g.join('ola')
    ola.level = 30
    ola.money = 1e8
    expect(odmowa(trasa([0, 0], [6, 0]), po('jedno').id, 4, ola)).toContain('nie wolno zabrać pasa')
    droga(trasa([0, 0], [6, 0]), po('jedno').id)
    droga(trasa([6, 0], [0, 0]), po('jedno').id)
    expect(czytaj(g.world.pasy(...at(3, 0)))).toMatchObject({dir: 6})
  })
})

describe('chodnik i jezdnia', () => {
  it('jednokierunkowa położona na dawnym chodniku dostaje swój pas', () => {
    droga(trasa([0, 0], [6, 0]), 0, CHODNIK)
    droga(trasa([0, 0], [6, 0]), po('jedno').id)
    expect(czytaj(g.world.pasy(...at(3, 0)))).toMatchObject({rola: 'prosta', dir: 2})
    expect(g.world.mapa.ziemia(...at(3, 0))!.odcinki).toHaveLength(1)
  })

  it('chodnik w poprzek alei nie robi z niej skrzyżowania i nie zrywa pasów', () => {
    droga(trasa([-8, 0], [8, 0]), po('2+2').id)
    droga(trasa([0, -6], [0, -1]), 0, CHODNIK)
    droga(trasa([0, 2], [0, 7]), 0, CHODNIK)
    zdrowe()
    expect(czytaj(g.world.pasy(...at(0, 0)))).toMatchObject({rola: 'prosta'})
    ciagle()
  })
})

describe('przepisy', () => {
  const kat = (x: number, y: number, angle: number): boolean => podPrad(g.world.mapa, O.x + x, O.y + y, 0, angle)

  it('pod prąd jedzie się za wysepką i na jednokierunkowej, a na zwykłej ulicy tylko się wyprzedza', () => {
    droga(trasa([-8, 0], [8, 0]), po('2+2').id)
    // Ruch prawostronny: na wschód jedzie się południową jezdnią
    expect(kat(0.5, 1.7, 0)).toBe(false)
    expect(kat(0.5, 1.7, Math.PI)).toBe(true)
    expect(kat(0.5, 0.3, 0)).toBe(true)
    expect(kat(0.5, 0.3, Math.PI)).toBe(false)
    droga(trasa([-8, 10], [8, 10]), po('jedno').id)
    expect(kat(0.5, 10.5, 0)).toBe(false)
    expect(kat(0.5, 10.5, Math.PI)).toBe(true)
    droga(trasa([-8, 20], [8, 20]))
    for (const y of [20.36, 20.64]) for (const a of [0, Math.PI]) expect(kat(0.5, y, a)).toBe(false)
  })

  it('kto długo jedzie pod prąd, tego ściga policja, a pomyłkę ma wybaczoną', () => {
    droga(trasa([-8, 0], [30, 0]), po('2+2').id)
    const auto: Auto = {
      id: g.world.newId(),
      type: 'maluch',
      color: '#fff',
      plate: 'OL EJ 1',
      owner: p.id,
      x: O.x + 28,
      y: O.y + 1.7,
      angle: Math.PI,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    g.world.addAuto(auto)
    own(fleetOf(g.game), auto)
    g.put(p, ...at(28, 1))
    g.do(p, {t: 'wsiadz-auto', auto: auto.id})
    let x = auto.x
    const jedz = (sekund: number): void =>
      void g.run(sekund, () => {
        x -= 0.25
        steerAuto(g.game, p, x, O.y + 1.7, Math.PI, 2.5)
      })
    jedz(2.5)
    expect(p.wanted).toBeNull()
    jedz(5)
    expect(p.wanted).toMatchObject({crime: 'podprad'})
  })
})

describe('pieniądze i cofanie', () => {
  it('cofnięta robota oddaje, co wzięła za jezdnię, i zostawia mapę jak przedtem', () => {
    droga(trasa([-8, 0], [10, 0]), 0, 1)
    const przed = trasa([-8, 0], [10, 0]).map(([x, y]) => [g.world.road(x, y), g.world.surface(x, y), g.world.pasy(x, y)])
    droga(trasa([-8, 0], [10, 0]), po('2+2').id, 4)
    const plan = Math.round(32 * 1.25)
    const money = p.money
    g.do(p, {t: 'cofnij-droge'})
    expect(p.money - money).toBe(19 * (plan - 8) + 19 * plan)
    expect(trasa([-8, 0], [10, 0]).map(([x, y]) => [g.world.road(x, y), g.world.surface(x, y), g.world.pasy(x, y)])).toEqual(przed)
    expect(g.refusal(p, {t: 'cofnij-droge'})).toContain('Nie ma czego')
  })

  it('nie cofnie, gdy ktoś już coś tam zmienił', () => {
    droga(trasa([-8, 0], [10, 0]), po('2+2').id, 4)
    const ola = g.join('ola')
    ola.level = 30
    ola.money = 1e8
    droga(trasa([-8, 0], [10, 0]), po('2+2').id, 5, ola)
    g.put(p, O.x, O.y)
    expect(g.refusal(p, {t: 'cofnij-droge'})).toContain('Ktoś')
  })

  it('dziwne liczby z sieci nie kładą serwera', () => {
    const path = trasa([0, 0], [6, 0])
    for (const przekroj of [99, -1, 1.5, Number.NaN, 'x' as never]) g.refusal(p, {t: 'droga', path, kind: 4, przekroj})
    expect(kolumna(po('2+2'))).toBe(0)
  })
})
