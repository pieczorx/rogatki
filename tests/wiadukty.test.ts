import {describe, expect, it} from 'vitest'
import {postawWiadukt} from '../src/server/do/wiadukty.ts'
import {Store} from '../src/server/store.ts'
import {armadaOf} from '../src/server/sim/statki.ts'
import {keysUnder, relocate, specOf} from '../src/server/sim/trains.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {cenaWiaduktu, WIADUKT_LIST, wiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {bit, type Dir, dirsOf, DX, DY, PIETRO_TORU, type Point, tileKey} from '../src/shared/geo.ts'
import {type Motion, tileAt, tilesIn} from '../src/shared/motion.ts'
import {naPrzeciw} from '../src/shared/przystanki.ts'
import {bezDrutu, checkTrack, planujGora, tileCost, WIRE_COST} from '../src/shared/rail.ts'
import {sequence} from '../src/shared/random.ts'
import {filary, GORA, type PlanWiaduktu, SPOD, wysokosc} from '../src/shared/wiadukty.ts'
import {trasaNaSkos} from '../src/shared/skosy.ts'
import {clearance} from '../src/shared/zegluga.ts'
import {NAD_TOREM, WYSOKO} from '../src/shared/wezly.ts'
import {planujDroge} from '../src/shared/ukladanie.ts'
import {gruntDla, gruntPodTor, plotAt} from '../src/shared/ziemia.ts'
import {isBuildable, isWater, Terrain} from '../src/shared/worldgen.ts'
import {Plac as Tory} from './plac.ts'
import {TestGame} from './pomoc.ts'

const ALL = {tunnels: true}
const EW = bit(2) | bit(6)
const NS = bit(0) | bit(4)

/** Płaski, pusty prostokąt w okolicy startu */
function laka(g: TestGame, w: number, h: number): Point {
  const home = g.world.towns.get(g.world.spawnTown!)!
  const ok = (x: number, y: number): boolean =>
    isBuildable(g.world.kind(x, y)) && !g.world.stok(x, y) && !g.world.blocked(x, y) && !g.world.road(x, y)
  for (let r = 0; r < 160; r++)
    for (let i = 0; i < 32; i++) {
      const x = Math.round(home.x + Math.cos((i / 32) * 6.283) * r * 5)
      const y = Math.round(home.y + Math.sin((i / 32) * 6.283) * r * 5)
      let good = true
      for (let dx = 0; dx < w && good; dx++) for (let dy = 0; dy < h && good; dy++) good = ok(x + dx, y + dy)
      if (good) return {x, y}
    }
  throw new Error('Nigdzie nie ma tak dużej łąki')
}

const odcinek = (x: number, y: number, d: Dir, n: number): Point[] =>
  Array.from({length: n}, (_, i) => ({x: x + DX[d] * i, y: y + DY[d] * i}))
const para = (path: readonly Point[]): [number, number][] => path.map(q => [q.x, q.y])

interface Plac {
  g: TestGame
  p: Player
  x: number
  y: number
}

function plac(w = 40, h = 24, store?: Store): Plac {
  const g = new TestGame(store)
  const p = g.join('ala')
  p.level = 30
  p.money = 1e8
  const {x, y} = laka(g, w, h)
  g.put(p, x + Math.floor(w / 2), y + Math.floor(h / 2))
  for (const t of g.world.trains.values()) g.do(p, {t: 'sprzedaj-pociag', train: t.id})
  return {g, p, x, y}
}

/** Tor z zachodu na wschód górą nad torem z północy na południe; zwraca wiersz i kolumnę, w których się mijają */
function krzyz(
  {g, p, x, y}: Plac,
  type = 'krata',
  layer: 'rail' | 'tram' = 'rail'
): {row: number; col: number; plan: PlanWiaduktu; path: Point[]} {
  const [row, col] = [y + 12, x + 20]
  g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(col, y, 4, 24))})
  const path = odcinek(x, row, 2, 40)
  const {rampa} = wiaduktType(type)
  const plan = {type, at: 20 - rampa, n: rampa * 2 + 1}
  g.do(p, {t: 'tor', layer, path: para(path), wiadukty: [plan]})
  return {row, col, plan, path}
}

const pociag = (g: TestGame, p: Player, s: Station, type = 'sa133'): Train => {
  g.put(p, s.x, s.y)
  return g.world.trains.get(g.do(p, {t: 'kup-pociag', vehicle: type, station: s.id}).id!)!
}

const stacja = ({g, p}: Plac, x: number, y: number, layer: 'rail' | 'tram' = 'rail'): Station => {
  g.put(p, x, y)
  return g.world.stations.get(g.do(p, {t: 'stacja', layer, x, y}).id!)!
}

const kraksy = (g: TestGame): number => g.events('efekt').filter(([, e]) => e.t === 'czolowka').length

describe('wiadukt jako taki', () => {
  it('wznosi się łagodnie, a pod przęsłem mieści się pociąg z drutem', () => {
    expect(GORA).toBe(WYSOKO)
    expect(SPOD).toBeCloseTo(NAD_TOREM)
    for (const type of WIADUKT_LIST) {
      const w = {type: type.id, n: type.rampa * 2 + type.max}
      expect(wysokosc(w, 0)).toBe(0)
      expect(wysokosc(w, w.n)).toBe(0)
      let last = 0
      for (let s = 0.05; s <= type.rampa; s += 0.05) {
        const now = wysokosc(w, s)
        expect(now).toBeGreaterThanOrEqual(last)
        expect((now - last) / 0.05).toBeLessThan(0.28)
        last = now
      }
      for (let s = type.rampa; s <= w.n - type.rampa; s += 0.5) expect(wysokosc(w, s)).toBeCloseTo(GORA)
    }
  })

  it('każdy rodzaj ma swój charakter: inną cenę, długość i prędkość', () => {
    for (const pick of ['cost', 'max', 'speed', 'level'] as const)
      expect(new Set(WIADUKT_LIST.map(w => w[pick])).size).toBe(WIADUKT_LIST.length)
  })
})

describe('tor nad torem', () => {
  it('na polu pod przęsłem spotykają się dwie osobne sieci', () => {
    const at = plac()
    const {g, x, y} = at
    const {row, col} = krzyz(at)
    expect(g.world.rail(col, row)).toBe(EW | NS)
    expect(g.world.mask('rail', col, row, 2)).toBe(EW)
    expect(g.world.mask('rail', col, row, 4)).toBe(NS)
    const {network} = g.game
    expect(network.component('rail', x, row)).toBe(network.component('rail', x + 39, row))
    expect(network.component('rail', x, row)).not.toBe(network.component('rail', col, y))
    expect(network.component('rail', col, y)).toBe(network.component('rail', col, y + 23))
    expect(network.route('rail', {x, y: row}, null, {x: col, y}, false)).toBeNull()
    expect(network.route('rail', {x, y: row}, null, {x: x + 39, y: row}, false)).toEqual(Array(39).fill(2))
    expect(network.route('rail', {x: col, y}, null, {x: col, y: y + 23}, false)).toEqual(Array(23).fill(4))
  })

  it('dawne skrzyżowanie w poziomie działa po staremu', () => {
    const {g, p, x, y} = plac()
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + 20, y, 4, 24))})
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x, y + 12, 2, 40))})
    const {network} = g.game
    expect(network.component('rail', x, y + 12)).toBe(network.component('rail', x + 20, y))
    // Na krzyżu w poziomie wciąż da się skręcić
    expect(network.route('rail', {x, y: y + 12}, null, {x: x + 20, y}, false)).toHaveLength(32)
    expect(g.world.wiadukty.all.size).toBe(0)
  })

  it('dwa pociągi mijają się na dwóch poziomach w tej samej chwili', () => {
    const at = plac()
    const {g, p, x, y} = at
    const {row, col} = krzyz(at)
    const [w, e, n, s] = [stacja(at, x + 2, row), stacja(at, x + 37, row), stacja(at, col, y + 2), stacja(at, col, y + 21)]
    const [a, b] = [pociag(g, p, w), pociag(g, p, n)]
    const stand = (t: Train, m: Pick<Motion, 'x' | 'y' | 'dirs'>): void =>
      relocate(g.game, t, {...m, seg: m.dirs.length, d: 0.5, v: 0, target: 0, acc: 1, brake: 3})
    // Oba stają środkiem dokładnie nad tym samym polem
    stand(a, {x: col - 3, y: row, dirs: Array<Dir>(4).fill(2)})
    stand(b, {x: col, y: row - 3, dirs: Array<Dir>(4).fill(4)})
    const [up, down] = [keysUnder(g.game, a), keysUnder(g.game, b)]
    expect(up.some(key => down.includes(key))).toBe(false)
    expect(down).toContain(tileKey(col, row))
    for (const [t, stops] of [
      [a, [w.id, e.id]],
      [b, [n.id, s.id]]
    ] as const) {
      g.put(p, x + 20, y + 8)
      g.do(p, {t: 'zatrudnij', train: t.id, stops: [...stops]})
    }
    const seen = new Set<string>()
    g.run(180, () => {
      p.seen = g.now
      const both = [a, b].map(t => keysUnder(g.game, t).some(key => key % PIETRO_TORU === tileKey(col, row)))
      if (both[0] && both[1]) seen.add('razem')
      for (const t of [a, b]) if (t.status === 'stacja' && t.earned >= 0) seen.add(`${t.id} ${t.next}`)
    })
    expect(kraksy(g)).toBe(0)
    expect(seen.has('razem')).toBe(true)
    for (const t of [a, b]) for (const next of [0, 1]) expect(seen.has(`${t.id} ${next}`)).toBe(true)
  })

  it('zwalnia do tego, co wiadukt wytrzyma, a pod nim jedzie się normalnie', () => {
    const at = plac()
    const {g, p, x} = at
    const {row, col} = krzyz(at, 'bale')
    expect(g.world.tempoMostu('rail', col, row, 2)).toBe(0.5)
    expect(g.world.tempoMostu('rail', col, row, 4)).toBe(1)
    const s = stacja(at, x + 2, row)
    const t = pociag(g, p, s)
    relocate(g.game, t, {x, y: row, dirs: Array<Dir>(4).fill(2), seg: 4, d: 0.5, v: 0, target: 0, acc: 1, brake: 3})
    t.driver = {kind: 'gracz', id: p.id}
    t.throttle = 1
    let most = 0
    g.run(60, () => {
      const {w} = g.world.wiadukt(col, row)!
      const head = tileAt(t.motion, t.motion.seg)
      if (head.y === row && head.x > w.x + 1 && head.x < w.x + w.n - 1) most = Math.max(most, t.motion.v)
    })
    expect(most).toBeGreaterThan(1)
    expect(most).toBeLessThanOrEqual(specOf(t).speed * 0.5 + 0.3)
  })

  it('kto wysiada na wiadukcie albo na rampie, ląduje obok niego, na ziemi', () => {
    const at = plac()
    const {g, p, x} = at
    const {row, col} = krzyz(at)
    const t = pociag(g, p, stacja(at, x + 2, row))
    for (const head of [col, col - 5, col + 5]) {
      relocate(g.game, t, {x: head - 4, y: row, dirs: Array<Dir>(4).fill(2), seg: 4, d: 0.5, v: 0, target: 0, acc: 1, brake: 3})
      p.riding = t.id
      g.game.stepOff(p)
      expect(p.riding).toBeNull()
      expect(p.z ?? 0).toBe(0)
      expect(Math.floor(p.y)).not.toBe(row)
      expect(g.world.blocked(Math.floor(p.x), Math.floor(p.y))).toBe(false)
      expect(g.game.canStand(p.x, p.y)).toBe(true)
    }
  })

  it('przeżywa zapis i odczyt razem z drutem i właścicielem', () => {
    const store = new Store(':memory:')
    const at = plac(40, 24, store)
    const {g, p} = at
    const {row, col} = krzyz(at)
    g.do(p, {t: 'trakcja', tiles: para(odcinek(at.x, row, 2, 40))})
    g.world.save()
    const again = new TestGame(store)
    const [w] = again.world.wiadukty.all.values()
    expect(w).toMatchObject({type: 'krata', layer: 'rail', y: row, dir: 2, n: 13, owner: p.id})
    expect(again.world.drut('rail', col, row, 2)).toBe(true)
    expect(again.world.drut('rail', col, row, 4)).toBe(false)
    expect(again.game.network.route('rail', {x: at.x, y: row}, null, {x: col, y: at.y}, false)).toBeNull()
  })
})

describe('ruch na dwóch poziomach', () => {
  /** Tor z zachodu na wschód przez (0, 0) wiaduktem nad torem z północy na południe; każdy ma `ile` pól w obie strony */
  function dwaPoziomy(ile: number): {g: Tory; gora: number; dol: number} {
    const g = new Tory()
    const [{x, y}] = g.tor([
      [0, 0],
      [ile, 0]
    ]) as [Point]
    for (const [a, b] of [
      [
        [-ile, 0],
        [0, 0]
      ],
      [
        [0, -ile],
        [0, ile]
      ]
    ] as [number, number][][])
      g.tor([a!, b!])
    postawWiadukt(g.game, {id: 0, type: 'krata', layer: 'rail', x: x - 6, y, dir: 2, n: 13, owner: g.p.id})
    return {g, gora: tileKey(x, y) + PIETRO_TORU, dol: tileKey(x, y)}
  }
  const naDole = (g: Tory, t: Train, y: number): void => {
    const {x: x0, y: y0} = g.stop('zero', 0, 0)
    relocate(g.game, t, {x: x0, y: y0 + y - 4, dirs: Array<Dir>(4).fill(4), seg: 4, d: 0.5, v: 0, target: 0, acc: 1, brake: 3})
    g.world.removeStation([...g.world.stations.values()].find(s => s.name === 'zero')!)
  }

  it.each(['na dole', 'na górze'])('pociąg porzucony %s nie zatrzymuje tego na drugim poziomie', gdzie => {
    const {g} = dwaPoziomy(40)
    const [stoi, jedzie] = [g.pociag('sa133', 0, 0, {name: 'Stoi'}), g.pociag('sa133', -30, 0, {name: 'Jedzie'})]
    const pod = gdzie === 'na dole'
    if (pod) naDole(g, stoi, 1)
    else {
      relocate(g.game, stoi, {...stoi.motion, x: stoi.motion.x + 2, dirs: Array<Dir>(4).fill(2)})
      naDole(g, jedzie, -30)
    }
    const axis = pod ? 2 : 4
    const stops = [-34, 34].map((at, i) => g.stop(`s${i}`, pod ? at : 0, pod ? 0 : at, {axis}))
    g.zatrudnij(jedzie, stops, 'wahadlo')
    const [x, y] = [stoi.motion.x, stoi.motion.y]
    const byl = new Set<number>()
    g.run(120, () => {
      g.p.seen = g.now
      expect(g.game.track.trip(jedzie).wait).toBeNull()
      if (jedzie.status === 'stacja') byl.add(jedzie.next)
    })
    expect(byl.size).toBe(2)
    expect([stoi.motion.x, stoi.motion.y]).toEqual([x, y])
  })

  it('na obu poziomach naraz rezerwują drogę hamowania i ustępują, ale tylko sobie nawzajem', () => {
    const {g, gora, dol} = dwaPoziomy(44)
    // Po jednej mijance na każdej linii, daleko od środka, więc spotkania wypadają na wiadukcie i pod nim
    g.tor([
      [-30, 0],
      [-29, 1],
      [-14, 1],
      [-13, 0]
    ])
    g.tor([
      [0, 13],
      [1, 14],
      [1, 29],
      [0, 30]
    ])
    const linia = (dolna: boolean): Train[] => {
      const stops = [-40, 40].map((at, i) => g.stop(`${dolna ? 'd' : 'g'}${i}`, dolna ? 0 : at, dolna ? at : 0, {axis: dolna ? 4 : 2}))
      return [-34, 38].map((at, i) => {
        const t = g.pociag('sa133', dolna ? 0 : at, 0, {name: `${dolna ? 'dół' : 'góra'} ${i}`})
        if (dolna) naDole(g, t, at)
        g.zatrudnij(t, i ? [...stops].reverse() : stops, 'wahadlo')
        return t
      })
    }
    const [gorne, dolne] = [linia(false), linia(true)]
    const {track} = g.game
    const byl = new Set<string>()
    g.run(600, () => {
      g.p.seen = g.now
      const [a, b] = [track.hamuje.get(gora), track.hamuje.get(dol)]
      if (a) expect(gorne).toContain(a)
      if (b) expect(dolne).toContain(b)
      if (a && b) byl.add('rezerwacja na obu poziomach')
      for (const [nazwa, swoi] of [
        ['góra', gorne],
        ['dół', dolne]
      ] as const)
        for (const t of swoi) {
          const {wait, yields} = track.trip(t)
          if (wait) expect(swoi).toContain(wait.by)
          if (yields) byl.add(`${nazwa} ustępuje`)
          if (t.status === 'stacja') byl.add(`${t.name} na ${t.next}`)
        }
    })
    expect(kraksy(g)).toBe(0)
    for (const co of ['rezerwacja na obu poziomach', 'góra ustępuje', 'dół ustępuje']) expect([...byl]).toContain(co)
    for (const t of [...gorne, ...dolne]) for (const next of [0, 1]) expect([...byl]).toContain(`${t.name} na ${next}`)
  })

  it('cofa się na mijankę wiaduktem, choć pod spodem ktoś stoi, i jemu toru nie zajmuje', () => {
    const {g, gora, dol} = dwaPoziomy(44)
    g.tor([
      [-30, 0],
      [-29, 1],
      [-14, 1],
      [-13, 0]
    ])
    naDole(g, g.pociag('sa133', 0, 0, {name: 'Stoi pod spodem'}), 1)
    const stops = [g.stop('zachód', -40), g.stop('wschód', 40)]
    const [t, foe] = [g.pociag('sa133', 10), g.pociag('sa133', 30)]
    const {x, y} = foe.motion
    relocate(g.game, foe, {...foe.motion, x: x - 4, y, dirs: Array<Dir>(4).fill(6)})
    g.zatrudnij(t, [...stops].reverse(), 'wahadlo')
    g.zatrudnij(foe, stops, 'wahadlo')
    const {track} = g.game
    let cofal = false
    let dojechal = false
    g.run(150, () => {
      g.p.seen = g.now
      expect(track.held.get(dol)).toBeUndefined()
      cofal ||= track.trip(t).yields !== null && track.held.get(gora) === t
      dojechal ||= foe.status === 'stacja' && foe.motion.x < x - 40
    })
    expect(cofal).toBe(true)
    expect(dojechal).toBe(true)
    expect(kraksy(g)).toBe(0)
  })

  it('kurs, który układa się sam, wie, że z wiaduktu nie zjeżdża się na tor pod nim', () => {
    const {g} = dwaPoziomy(20)
    // Wschodni koniec górnej linii zawija i staje się północnym końcem dolnej
    g.tor([
      [20, 0],
      [30, -10],
      [30, -20],
      [20, -30],
      [10, -30],
      [0, -20]
    ])
    g.stop('A', -17)
    g.stop('B', 17)
    g.stop('C', 0, -17, {axis: 4})
    g.stop('D', 0, 17, {axis: 4})
    const t = g.pociag('sa133', -12)
    expect(g.nazwy(t)).toBe('wahadlo: A B C D')
  })
})

describe('budowa wiaduktu', () => {
  it('plan górą sam znajduje miejsce na rampy i przeskakuje wszystko naraz', () => {
    const {g, p, x, y} = plac()
    for (const dx of [18, 19, 22]) g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + dx, y, 4, 24))})
    const plan = planujGora(g.world, 'rail', {x, y: y + 12}, {x: x + 39, y: y + 12}, ALL, wiaduktType('ceglany'))!
    expect(plan.wiadukty).toEqual([{type: 'ceglany', at: 11, n: 19}])
    const check = checkTrack(g.world, 'rail', plan.path, ALL, plan.wiadukty)
    expect(check.error).toBeNull()
    expect(check.cost).toBeGreaterThan(cenaWiaduktu(wiaduktType('ceglany'), 19))
    expect(check.crossings).toEqual([])
    const before = p.money
    g.do(p, {t: 'tor', layer: 'rail', path: para(plan.path), wiadukty: plan.wiadukty})
    expect(before - p.money).toBeGreaterThanOrEqual(check.cost)
    expect(g.world.wiadukty.all.size).toBe(1)
  })

  it('podnosi skrzyżowanie, które już leży, razem z drutem i bez płacenia za nowe szyny obok', () => {
    const {g, p, x, y} = plac()
    const [ns, ew] = [odcinek(x + 20, y, 4, 24), odcinek(x, y + 12, 2, 40)]
    g.do(p, {t: 'tor', layer: 'rail', path: para(ns)})
    g.do(p, {t: 'tor', layer: 'rail', path: para(ew)})
    g.do(p, {t: 'trakcja', tiles: para(ew)})
    const plan = planujGora(g.world, 'rail', ew[0]!, ew.at(-1)!, ALL, wiaduktType('krata'))!
    expect(plan.path).toEqual(ew)
    expect(checkTrack(g.world, 'rail', plan.path, ALL, plan.wiadukty)).toMatchObject({
      added: 0,
      cost: cenaWiaduktu(wiaduktType('krata'), 13)
    })
    g.do(p, {t: 'tor', layer: 'rail', path: para(plan.path), wiadukty: plan.wiadukty})
    const {network} = g.game
    expect(network.component('rail', x, y + 12)).not.toBe(network.component('rail', x + 20, y))
    expect(g.world.drut('rail', x + 20, y + 12, 2)).toBe(true)
    expect(g.world.drut('rail', x + 16, y + 12, 2)).toBe(true)
    expect(network.route('rail', {x, y: y + 12}, null, {x: x + 39, y: y + 12}, true)).toHaveLength(39)
  })

  it('pod przęsłem przejdzie droga bez rogatek, a na rampie nie stanie nic', () => {
    const at = plac()
    const {g, p, y} = at
    const {row, col, plan} = krzyz(at)
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: para(odcinek(col, row - 3, 4, 3))})
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: para(odcinek(col, row, 4, 4))})
    expect(g.world.rail(col, row)).toBe(EW)
    g.do(p, {t: 'droga', path: para(odcinek(col, row - 3, 4, 7)), kind: 1})
    expect(g.world.road(col, row)).toBe(NS)
    expect(g.world.crossings.has(tileKey(col, row))).toBe(false)
    const ramp = at.x + plan.at + 2
    expect(planujDroge(g.world, odcinek(ramp, row - 3, 4, 7), 1, 0, p.id).error).not.toBeNull()
    expect(planujDroge(g.world, odcinek(col, row - 2, 4, 3), 1, 0, p.id).error).toBe('Lepszej nie trzeba: taka droga już tu jest')
    g.put(p, ramp, row + 1)
    expect(g.refusal(p, {t: 'budynek', type: 'chata', x: ramp, y: row})).toBeTruthy()
    expect(g.world.blocked(ramp, row)).toBe(true)
    expect(g.world.blocked(col, row)).toBe(false)
    // Wzdłuż osi pod przęsłem nic nie pobiegnie, a z rampy nie ma zjazdu w bok
    expect(
      g.refusal(p, {
        t: 'tor',
        layer: 'rail',
        path: para([
          {x: ramp, y: row - 1},
          {x: ramp, y: row}
        ])
      })
    ).toContain('Rampa')
    expect(g.refusal(p, {t: 'semafor', x: col, y: row, dir: 2})).toContain('semafor')
    expect(g.refusal(p, {t: 'stacja', layer: 'rail', x: col, y: row})).toBeTruthy()
    expect(y).toBeLessThan(row)
  })

  it('nad drogą z rogatkami i nad tramwajem przechodzi bez przejazdu', () => {
    const {g, p, x, y} = plac()
    const col = x + 20
    g.do(p, {t: 'droga', path: para(odcinek(col, y, 4, 24)), kind: 1})
    g.do(p, {t: 'tor', layer: 'tram', path: para(odcinek(col, y, 4, 24))})
    const ew = odcinek(x, y + 12, 2, 40)
    g.do(p, {t: 'tor', layer: 'rail', path: para(ew)})
    expect(g.world.crossings.has(tileKey(col, y + 12))).toBe(true)
    g.do(p, {t: 'tor', layer: 'rail', path: para(ew), wiadukty: [{type: 'beton', at: 12, n: 17}]})
    expect(g.world.crossings.has(tileKey(col, y + 12))).toBe(false)
    expect(g.world.naZiemi('tram', col, y + 12)).toBe(NS)
    expect(g.world.naZiemi('rail', col, y + 12)).toBe(0)
  })

  it('przechodzi nad drogą na skos: rampa nie staje na ściętym rogu, a filar na jezdni', () => {
    const {g, p, x, y} = plac()
    const row = y + 12
    const droga = Array.from({length: 13}, (_, i) => ({x: x + 14 + i, y: y + 6 + i}))
    g.do(p, {t: 'droga', path: para(droga), kind: 1})
    const col = x + 20
    expect(g.world.road(col, row)).toBe(bit(3) | bit(7))
    for (const type of WIADUKT_LIST) {
      const plan = planujGora(g.world, 'rail', {x, y: row}, {x: x + 39, y: row}, ALL, type)!
      expect(plan.wiadukty).toHaveLength(1)
      const [{at, n}] = plan.wiadukty as [PlanWiaduktu]
      // Droga ścina rogi po obu stronach swojego pola, więc rampy zaczynają się dopiero za nimi
      expect(plan.path[at + type.rampa - 1]!.x).toBeLessThan(col - 1)
      expect(plan.path[at + n - type.rampa]!.x).toBeGreaterThan(col + 1)
      const w = {type: type.id, layer: 'rail' as const, x: plan.path[at]!.x, y: row, dir: 2 as Dir, n}
      const filar = col - w.x
      expect(filary(g.world, w)).not.toContain(filar)
      expect(filary(g.world, w)).not.toContain(filar + 1)
    }
    const naRogu = {type: 'krata', at: 20 - wiaduktType('krata').rampa, n: wiaduktType('krata').rampa * 2 + 1}
    expect(checkTrack(g.world, 'rail', odcinek(x, row, 2, 40), ALL, [naRogu]).error).toBe('rog-drogi')
    const {path, wiadukty} = planujGora(g.world, 'rail', {x, y: row}, {x: x + 39, y: row}, ALL, wiaduktType('krata'))!
    g.do(p, {t: 'tor', layer: 'rail', path: para(path), wiadukty})
    expect(g.world.naZiemi('rail', col, row)).toBe(0)
    expect(g.world.crossings.size === 0 || [...g.world.crossings.values()].every(c => c.owner !== p.id)).toBe(true)
  })

  it('droga na skos przechodzi pod gotowym wiaduktem, ale nie zahacza o rampę', () => {
    const {g, p, x, y} = plac()
    const [row, col] = [y + 12, x + 20]
    const {rampa} = wiaduktType('krata')
    const plan = {type: 'krata', at: 20 - rampa - 1, n: rampa * 2 + 3}
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x, row, 2, 40)), wiadukty: [plan]})
    const skos = (at: number): Point[] => Array.from({length: 9}, (_, i) => ({x: at - 4 + i, y: row - 4 + i}))
    expect(planujDroge(g.world, skos(col), 1, 0, p.id).error).toBeNull()
    expect(planujDroge(g.world, skos(col + 1), 1, 0, p.id).error).not.toBeNull()
    const trasa = trasaNaSkos(g.world, {x: col - 9, y: row - 8}, {x: col + 7, y: row + 8}, p.id)!
    expect(planujDroge(g.world, trasa, 1, 0, p.id).error).toBeNull()
    g.do(p, {t: 'droga', path: para(skos(col)), kind: 1})
    expect(g.world.crossings.has(tileKey(col, row))).toBe(false)
  })

  const NIE = 'Na wiadukcie ani pod nim przystanek się nie zmieści'

  it('peron nie stanie pod przęsłem ani na rampie, nawet samym końcem', () => {
    const at = plac()
    const {g, p, x} = at
    const {row, col, plan} = krzyz(at)
    const odmowa = (px: number, py: number): string => {
      g.put(p, px, py)
      return g.refusal(p, {t: 'stacja', layer: 'rail', x: px, y: py, type: 'rail-wiata'})
    }
    expect(odmowa(col, row)).toBe(NIE)
    expect(odmowa(x + plan.at, row)).toBe(NIE)
    expect(odmowa(col, row - 1)).toBe(NIE)
    expect(g.do(p, {t: 'stacja', layer: 'rail', x: col, y: row - 3, type: 'rail-wiata'}).ok).toBe(true)
  })

  it('autobus nie staje pod wiaduktem, a wiadukt nie przechodzi nad przystankiem autobusowym', () => {
    const {g, p, x, y} = plac()
    const [row, col] = [y + 12, x + 20]
    g.do(p, {t: 'droga', path: para(odcinek(col, y, 4, 24)), kind: 1})
    const plan = {type: 'krata', at: 20 - wiaduktType('krata').rampa, n: wiaduktType('krata').rampa * 2 + 1}
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x, row, 2, 40)), wiadukty: [plan]})
    expect(g.refusal(p, {t: 'stacja', layer: 'bus', x: col, y: row, type: 'bus-zadanie'})).toBe(NIE)
    g.do(p, {t: 'stacja', layer: 'bus', x: col, y: row - 6, type: 'bus-zadanie'})
    expect(checkTrack(g.world, 'rail', odcinek(x, row - 6, 2, 40), ALL, [plan]).error).toBe('przeslo')
  })

  it('peron po drugiej stronie znika, gdy drugi tor pójdzie górą', () => {
    const at = plac()
    const {g, p, x, y} = at
    const [row, col] = [y + 10, x + 20]
    for (const dy of [0, 1]) g.do(p, {t: 'tor', layer: 'tram', path: para(odcinek(x, row + dy, 2, 40))})
    const s = stacja(at, col, row, 'tram')
    const twin = naPrzeciw(g.world, s)!
    expect(twin).not.toBeNull()
    const {rampa} = wiaduktType('krata')
    g.do(p, {t: 'tor', layer: 'tram', path: para(odcinek(x, twin.y, 2, 40)), wiadukty: [{type: 'krata', at: 20 - rampa, n: rampa * 2 + 1}]})
    expect(naPrzeciw(g.world, s)).toBeNull()
  })

  it('przechodzi nad szeroką drogą', () => {
    const {g, p, x, y} = plac(46, 24)
    g.do(p, {t: 'droga', path: para(odcinek(x + 22, y + 2, 4, 20)), kind: 5, przekroj: 5})
    const plan = planujGora(g.world, 'rail', {x, y: y + 12}, {x: x + 45, y: y + 12}, ALL, wiaduktType('beton'))!
    expect(plan.wiadukty).toHaveLength(1)
    g.do(p, {t: 'tor', layer: 'rail', path: para(plan.path), wiadukty: plan.wiadukty})
    expect(g.world.crossings.size === 0 || [...g.world.crossings.values()].every(c => c.owner !== p.id)).toBe(true)
  })

  it('nie wierzy klientowi: krzywa ścieżka, za długie przęsło i rampa bez dojazdu odpadają', () => {
    const {g, p, x, y} = plac()
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + 20, y, 4, 24))})
    const path = para(odcinek(x, y + 12, 2, 40))
    const lay = (wiadukty: PlanWiaduktu[], way = path): string => g.refusal(p, {t: 'tor', layer: 'rail', path: way, wiadukty})
    lay([{type: 'krata', at: 0, n: 40}])
    lay([{type: 'krata', at: 14, n: 12}])
    lay([{type: 'bale', at: 10, n: 20}])
    lay([
      {type: 'krata', at: 14, n: 13},
      {type: 'krata', at: 16, n: 13}
    ])
    lay([{type: 'taki-nie-istnieje', at: 14, n: 13}])
    lay([{type: 'krata', at: 14, n: 13}], path.slice(0, 27))
    lay([{type: 'krata', at: 14, n: 13}], [...path.slice(0, 16), [x + 16, y + 13], ...path.slice(17)])
    p.level = 1
    expect(lay([{type: 'krata', at: 14, n: 13}])).toContain('poziomu')
    expect(g.world.wiadukty.all.size).toBe(0)
  })

  it('burzenie zdejmuje najpierw górę, a potem dół', () => {
    const at = plac()
    const {g, p, x} = at
    const {row, col} = krzyz(at)
    const before = p.money
    // Z wiaduktu schodzą najpierw same szyny, a on stoi pusty, dopóki ktoś nie zburzy i jego
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: [[col, row]]})
    expect(p.money - before).toBe(Math.round(13 * tileCost(Terrain.GRASS, 'rail') * 0.5))
    const [pusty] = g.world.wiadukty.all.values()
    expect(pusty!.layer).toBeNull()
    expect(g.world.blocked(col - 3, row)).toBe(true)
    const kasa = p.money
    g.do(p, {t: 'zburz-wiadukt', id: pusty!.id})
    expect(p.money - kasa).toBe(Math.round(cenaWiaduktu(wiaduktType('krata'), 13) * 0.5))
    expect(g.world.wiadukty.all.size).toBe(0)
    expect(g.world.rail(col, row)).toBe(NS)
    expect(g.world.rail(col - 3, row)).toBe(0)
    expect(g.world.blocked(col - 3, row)).toBe(false)
    expect(g.world.rail(col - 7, row)).toBe(bit(6))
    expect(g.world.trackOwner(col - 3, row)).toBe(0)
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: [[col, row]]})
    expect(g.world.rail(col, row)).toBe(0)
    expect(g.game.network.component('rail', x, row)).not.toBe(g.game.network.component('rail', x + 39, row))
  })

  it('zerwany dojazd do rampy da się położyć z powrotem', () => {
    const at = plac()
    const {g, p, x} = at
    const {row, plan} = krzyz(at)
    const foot = x + plan.at
    g.do(p, {t: 'zburz-tor', layer: 'rail', tiles: [[foot - 1, row]]})
    expect(g.world.rail(foot, row)).toBe(bit(2))
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(foot - 2, row, 2, 3))})
    expect(g.game.network.route('rail', {x, y: row}, null, {x: x + 39, y: row}, false)).toHaveLength(39)
  })
})

describe('drut od razu', () => {
  it('tor z drutem to jedna czynność i jedna cena, także na wiadukcie', () => {
    const {g, p, x, y} = plac()
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + 20, y, 4, 24))})
    const path = odcinek(x, y + 12, 2, 40)
    const wiadukty = [{type: 'krata', at: 14, n: 13}]
    const check = checkTrack(g.world, 'rail', path, ALL, wiadukty)
    expect(bezDrutu(g.world, path, check.wiadukty)).toHaveLength(40)
    const land = p.money
    g.do(p, {t: 'tor', layer: 'rail', path: para(path), drut: true, wiadukty})
    expect(land - p.money).toBeGreaterThanOrEqual(check.cost + 40 * WIRE_COST)
    expect(g.game.network.route('rail', path[0]!, null, path.at(-1)!, true)).toHaveLength(39)
    expect(g.world.drut('rail', x + 20, y + 12, 4)).toBe(false)
    // Kto ma już tor bez drutu, ten dołoży go tym samym ruchem
    const ns = odcinek(x + 20, y, 4, 24)
    g.do(p, {t: 'tor', layer: 'rail', path: para(ns), drut: true})
    expect(g.world.drut('rail', x + 20, y + 12, 4)).toBe(true)
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: para(ns), drut: true})).toBe('Ten tor już tu leży')
  })

  it('drut ma swój poziom', () => {
    const {g, p, x, y} = plac()
    p.level = 4
    expect(g.refusal(p, {t: 'tor', layer: 'rail', path: para(odcinek(x, y, 2, 5)), drut: true})).toContain('Trakcja')
    expect(g.world.rail(x, y)).toBe(0)
  })
})

describe('nad wodą', () => {
  /** Rzeka albo jezioro z płaskimi brzegami, na których zmieszczą się obie rampy */
  function rzeka(g: TestGame): {from: Point; wody: number} {
    const w = g.world
    const home = w.towns.get(w.spawnTown!)!
    const sucho = (x: number, y: number): boolean =>
      isBuildable(w.kind(x, y)) && !w.stok(x, y) && !w.blocked(x, y) && !w.road(x, y) && !w.parcel(plotAt(x, y))
    for (let y = home.y - 260; y < home.y + 260; y++)
      for (let x = home.x - 260; x < home.x + 260; x++) {
        if (!isWater(w.gen.kind(x, y)) || isWater(w.gen.kind(x - 1, y))) continue
        let wody = 1
        while (wody < 9 && isWater(w.gen.kind(x + wody, y))) wody++
        const brzegi = odcinek(x - 9, y, 2, 9).concat(odcinek(x + wody, y, 2, 9))
        if (wody > 3 && wody < 8 && brzegi.every(q => sucho(q.x, q.y))) return {from: {x: x - 9, y}, wody}
      }
    throw new Error('Nie ma rzeki')
  }

  it('przechodzi nad rzeką bez mostu, a statek mieści się między filarami', () => {
    const g = new TestGame()
    const p = g.join('ala')
    Object.assign(p, {level: 30, money: 1e8})
    const {from, wody} = rzeka(g)
    g.put(p, from.x + 8, from.y)
    const path = odcinek(from.x, from.y, 2, 18 + wody)
    expect(checkTrack(g.world, 'rail', path, ALL).error).toBe('potrzebny-most')
    const {rampa} = wiaduktType('ceglany')
    g.do(p, {t: 'tor', layer: 'rail', path: para(path), wiadukty: [{type: 'ceglany', at: 9 - rampa, n: rampa * 2 + wody}]})
    const w = [...g.world.wiadukty.all.values()][0]!
    const srodki = filary(g.world, w)
    expect(srodki.length).toBeGreaterThan(0)
    const sea = armadaOf(g.game).view
    const at = (s: number): [number, number] => [w.x + s, w.y + 0.5]
    for (const s of srodki) expect(clearance(sea, ...at(s))).toBe(0)
    // Pół pola obok filaru jest już całe miejsce pod przęsłem
    expect(clearance(sea, ...at(srodki[0]! + 0.5))).toBeCloseTo(SPOD + 0.22)
    for (let i = 1; i < srodki.length; i++) expect(srodki[i]! - srodki[i - 1]!).toBeGreaterThan(1)
    expect(checkTrack(g.world, 'rail', path, ALL)).toMatchObject({error: null, added: 0})
  })
})

describe('cudzy tor', () => {
  const dwoje = (): Plac & {q: Player} => {
    const at = plac()
    const q = at.g.join('olek')
    q.level = 30
    q.money = 1e8
    at.g.put(q, at.x + 20, at.y + 12)
    return {...at, q}
  }

  it('bez zgody mówi, czyj to tor, a górą puszcza każdego', () => {
    const {g, p, q, x, y} = dwoje()
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + 20, y, 4, 24))})
    const path = odcinek(x, y + 13, 2, 40)
    expect(g.refusal(q, {t: 'tor', layer: 'rail', path: para(path.slice(0, 21))})).toContain('cudzy tor: ala')
    expect(g.refusal(q, {t: 'tor', layer: 'rail', path: para(path)})).toContain('tylko znajomi')
    expect(g.refusal(q, {t: 'zburz-tor', layer: 'rail', tiles: [[x + 20, y + 13]]})).toContain('ala')
    const plan = planujGora(g.world, 'rail', path[0]!, path.at(-1)!, ALL, wiaduktType('krata'), {grunt: gruntDla(g.world, q.id)})!
    expect(gruntPodTor(g.world, plan.path, checkTrack(g.world, 'rail', plan.path, ALL, plan.wiadukty).wiadukty)).not.toContainEqual({
      x: x + 20,
      y: y + 13
    })
    g.do(q, {t: 'tor', layer: 'rail', path: para(plan.path), wiadukty: plan.wiadukty})
    expect(g.world.wlascicielToru('rail', x + 20, y + 13, 2)).toBe(q.id)
    expect(g.world.wlascicielToru('rail', x + 20, y + 13, 4)).toBe(p.id)
    // Cudzego wiaduktu też nie zdejmie się bez pytania
    expect(g.refusal(p, {t: 'zburz-tor', layer: 'rail', tiles: [[x + 17, y + 13]]})).toContain('olek')
  })

  it('za zgodą łączy się z cudzym torem, przechodzi przez cudzą działkę i burzy, a zwrot dostaje właściciel', () => {
    const {g, p, q, x, y} = dwoje()
    g.do(p, {t: 'tor', layer: 'rail', path: para(odcinek(x + 20, y, 4, 24))})
    // Działki tuż przed torem należą do gospodarza i nie są na sprzedaż
    for (const at of [x + 13, x + 17]) {
      g.world.setParcel({id: plotAt(at, y + 13), owner: p.id, until: 9e15, price: null})
    }
    p.friends.push(q.id)
    q.friends.push(p.id)
    const path = odcinek(x + 6, y + 13, 2, 15)
    expect(g.refusal(q, {t: 'tor', layer: 'rail', path: para(path)})).toContain('ala ma tu swój tor')
    expect(g.refusal(q, {t: 'tor', layer: 'rail', path: para(path.slice(0, 13))})).toContain('może pozwolić ci tu budować')
    g.do(p, {t: 'zgoda', player: q.id, on: true})
    const kasa = p.money
    g.do(q, {t: 'tor', layer: 'rail', path: para(path)})
    expect(dirsOf(g.world.rail(x + 20, y + 13))).toEqual([0, 4, 6])
    expect(p.money).toBe(kasa)
    expect(g.world.parcel(plotAt(x + 17, y + 13))!.owner).toBe(p.id)
    expect(g.world.trackOwner(x + 20, y + 13)).toBe(p.id)

    const moje = q.money
    g.do(q, {t: 'zburz-tor', layer: 'rail', tiles: [[x + 20, y + 5]]})
    expect(p.money).toBeGreaterThan(kasa)
    expect(q.money).toBe(moje)
  })

  it('pole z własnym torem nie każe kupować ziemi drugi raz', () => {
    const {g, p, x, y} = dwoje()
    const path = odcinek(x, y + 5, 2, 12)
    g.do(p, {t: 'tor', layer: 'rail', path: para(path)})
    for (const plot of g.world.land.get(p.id) ?? []) {
      const deed = g.world.parcel(plot)!
      if (deed.rail) g.world.setParcel({...deed, owner: 999})
    }
    const before = p.money
    g.do(p, {t: 'tor', layer: 'rail', path: para(path), drut: true})
    expect(before - p.money).toBe(12 * WIRE_COST)
  })
})

describe('las wiaduktów', () => {
  /** Kratownica linii: rzędy i kolumny przecinają się w poziomie albo górą, a po każdej jeździ kilka pociągów */
  it.each([1, 2, 3, 4])(
    'przez wiele minut nic się nie zderza ani nie klinuje (%i)',
    seed => {
      const at = plac(80, 72)
      const {g, p, x, y} = at
      const random = sequence(seed * 77)
      const cols = [16, 34, 52, 68].map(c => x + c + Math.floor(random() * 3))
      // Bliżej siebie i bliżej brzegu taniej byłoby pojechać dookoła, a planista to wie
      const rows = [18, 35, 52].map(r => y + r + Math.floor(random() * 2))
      const lines: Point[][] = []
      for (const col of cols) {
        const path = odcinek(col, y, 4, 72)
        g.put(p, col, y + 32)
        g.do(p, {t: 'tor', layer: 'rail', path: para(path)})
        lines.push(path)
      }
      for (const row of rows) {
        const type = WIADUKT_LIST[Math.floor(random() * 2)]!
        g.put(p, x + 40, row)
        const plan = planujGora(g.world, 'rail', {x, y: row}, {x: x + 79, y: row}, ALL, type)!
        expect(plan.wiadukty).toHaveLength(cols.length)
        g.do(p, {t: 'tor', layer: 'rail', path: para(plan.path), wiadukty: plan.wiadukty})
        lines.push(plan.path)
      }
      const trains: Train[] = []
      for (const path of lines) {
        const ends = [2, path.length - 3].map(i => stacja(at, path[i]!.x, path[i]!.y))
        const t = pociag(g, p, ends[0]!, random() < 0.5 ? 'sa133' : 'maluch')
        g.do(p, {t: 'zatrudnij', train: t.id, stops: ends.map(s => s.id)})
        trains.push(t)
      }
      const trips = new Map(trains.map(t => [t, 0]))
      const next = new Map(trains.map(t => [t, t.next]))
      g.run(600, () => {
        p.seen = g.now
        const taken = new Map<number, Train>()
        for (const t of trains) {
          if (next.get(t) !== t.next) trips.set(t, trips.get(t)! + 1)
          next.set(t, t.next)
          for (const key of keysUnder(g.game, t)) {
            expect(taken.get(key) ?? t).toBe(t)
            taken.set(key, t)
          }
        }
      })
      expect(kraksy(g)).toBe(0)
      for (const t of trains) expect(trips.get(t)).toBeGreaterThan(5)
      // Nikt nie zjechał ze swojej linii: wiadukt nie jest zwrotnicą
      for (const [i, t] of trains.entries()) {
        const own = new Set(lines[i]!.map(q => tileKey(q.x, q.y)))
        for (let k = 0; k < tilesIn(t.motion); k++) {
          const q = tileAt(t.motion, k)
          expect(own.has(tileKey(q.x, q.y))).toBe(true)
        }
      }
    },
    120_000
  )
})
