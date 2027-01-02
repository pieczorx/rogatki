import {afterEach, describe, expect, it, vi} from 'vitest'
import {zabierze} from '../src/client/cechy/podwozka.ts'
import {podKolem, sizeOf} from '../src/client/render/auta/flota.ts'
import {jezdnia} from '../src/client/render/autobusy.ts'
import {odRazu} from '../src/client/render/batch.ts'
import {natureLayer} from '../src/client/render/nature.ts'
import {ileAut} from '../src/client/render/traffic.ts'
import {phone} from '../src/client/state.ts'
import {world} from '../src/client/world.ts'
import {getIn} from '../src/server/sim/auta.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {clearWay} from '../src/server/sim/trasa.ts'
import {runOver} from '../src/server/sim/wypadki.ts'
import type {Auto, Player} from '../src/server/types.ts'
import {AUTO_LIST, autoType} from '../src/shared/catalog/auta.ts'
import {CAR_ROADS, roadType} from '../src/shared/drogi.ts'
import {CHUNK, chunkAt, DIRS, DX, DY} from '../src/shared/geo.ts'
import {footing, overLimit, type Rig, roll, topAt} from '../src/shared/jazda.ts'
import {doPelnej, doSetki, naLiczniku, naZnaku, zLicznika} from '../src/shared/licznik.ts'
import {odPni, type Pien} from '../src/shared/pnie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {cars} from '../src/strona/baza/auta.ts'
import {TestGame} from './pomoc.ts'
import {nawierzchnia, type Ulice, ulice} from './ulice.ts'

// Drobne uwagi graczy o autach: las, licznik, słabe drogi, autobus z boku, auto po wypadku i podwózka

vi.mock('../src/client/ui/uklad.ts', () => ({uklad: {ciasno: false, lezy: false}}))

const BODY = {front: 0.27, back: -0.27, half: 0.12}

const auto = (m: Pick<Ulice, 'g'>, owner: Player, x: number, y: number, type = 'maluch'): Auto => {
  const a: Auto = {
    id: m.g.world.newId(),
    type,
    color: '#fff',
    plate: 'KR OWA 2',
    owner: owner.id,
    x,
    y,
    angle: 0,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  m.g.world.addAuto(a)
  return a
}

describe('wysokość pod kołami', () => {
  afterEach(() => {
    jezdnia.rise = () => 0
    vi.restoreAllMocks()
    world.reset(1)
  })

  it('auto na wiadukcie nad torami stoi na jezdni, a nie w środku wiaduktu', () => {
    const m = ulice(40)
    m.ulica({x: 2, y: 20}, {x: 36, y: 20})
    vi.stubGlobal('window', {setTimeout: () => 0, clearTimeout: () => undefined})
    world.reset(m.g.world.gen.seed)
    for (let dx = 0; dx <= CHUNK; dx += CHUNK) world.addChunk(m.g.game.chunkInfo(chunkAt(dx, 20)))
    const nisko = podKolem(20.5, 20.7, 0, 0)
    jezdnia.rise = x => (x > 18 && x < 23 ? 0.6 : 0)
    expect(podKolem(20.5, 20.7, 0, 0) - nisko).toBeCloseTo(0.6)
    expect(podKolem(10.5, 20.7, 0, 0)).toBeCloseTo(nisko, 1)
    vi.unstubAllGlobals()
  })
})

describe('ruch nocą', () => {
  it('po zmroku jeździ o dwie trzecie mniej aut, także tam, gdzie obcina je limit', () => {
    for (const duzo of [false, true])
      for (const chce of [10, 40, 90, 500]) {
        const [dzien, noc] = [ileAut(chce, duzo, 0), ileAut(chce, duzo, 1)]
        expect(dzien).toBe(Math.min(chce, duzo ? 130 : 40))
        expect(noc / dzien).toBeGreaterThan(0.25)
        expect(noc / dzien).toBeLessThan(0.45)
      }
  })
})

describe('las', () => {
  afterEach(() => world.reset(1))

  it('zahaczone rogiem drzewo przepuszcza, a trafione środkiem zatrzymuje', () => {
    const pien: Pien = {x: 1.5, y: 1.5, r: 0.08}
    const view = {pnie: (x: number, y: number) => (x === 1 && y === 1 ? [pien] : undefined)}
    const jedz = (y: number): {r: Rig; hit: number} => {
      const r: Rig = {x: 0.8, y, angle: 0, v: 3, side: 0, wheel: 0}
      let hit = 0
      for (let i = 0; i < 60; i++) {
        r.x += Math.cos(r.angle) * r.v * (1 / 60)
        r.y += Math.sin(r.angle) * r.v * (1 / 60)
        hit = Math.max(
          hit,
          odPni(r, BODY, view, () => true, 0.08)
        )
      }
      return {r, hit}
    }
    const srodkiem = jedz(1.49)
    expect(srodkiem.hit).toBeGreaterThan(2)
    expect(srodkiem.r.x).toBeLessThan(1.2)
    const rogiem = jedz(1.36)
    expect(rogiem.hit).toBeLessThan(1.5)
    expect(rogiem.r.x).toBeGreaterThan(1.9)
  })

  it('między drzewami da się przejechać, a pnie stoją tam, gdzie je widać', () => {
    const g = new TestGame()
    const w = g.world
    const las = (x: number, y: number): boolean => w.kind(x, y) === Terrain.FOREST
    // Największy las w okolicy: same drzewa na pięć pól w każdą stronę
    const miejsca: {x: number; y: number}[] = []
    for (let x = -200; x < 200 && miejsca.length < 12; x += 9)
      for (let y = -200; y < 200 && miejsca.length < 12; y += 9) {
        let same = true
        for (let d = 0; same && d <= 7; d++) same = DIRS.every(k => las(x + DX[k] * d, y + DY[k] * d) && !w.road(x + DX[k] * d, y + DY[k] * d))
        if (same) miejsca.push({x, y})
      }
    expect(miejsca.length).toBeGreaterThan(5)
    world.reset(w.gen.seed)
    let przejechal = 0
    let drzew = 0
    let stuk = 0
    for (const {x, y} of miejsca) {
      for (const dx of [-CHUNK, 0, CHUNK])
        for (const dy of [-CHUNK, 0, CHUNK]) {
          const key = chunkAt(x + dx, y + dy)
          if (!world.chunks.has(key)) world.addChunk(g.game.chunkInfo(key))
        }
      for (const c of world.chunks.values()) if (!world.lasy.has(c.key)) odRazu(natureLayer(c))
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) drzew += world.pnie(x + dx, y + dy)?.length ?? 0
      const r: Rig = {x: x + 0.5, y: y + 0.5, angle: 0.4, v: 0, side: 0, wheel: 0}
      const start = {x: r.x, y: r.y}
      let cofa = 0
      let kat = 0.4
      /** Ile pól przed maską jest wolne w tym kierunku; tyle widzi kierowca */
      const wolne = (kier: number): number => {
        for (let d = 0.3; d < 2; d += 0.1) {
          const [px, py] = [r.x + Math.cos(kier) * d, r.y + Math.sin(kier) * d]
          // W lesie bywa też złoże albo kapliczka: tego nie da się objechać bokiem pnia
          if (footing(world, px, py) !== 'jedzie') return d
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++)
              for (const p of world.pnie(Math.floor(px) + dx, Math.floor(py) + dy) ?? [])
                if (Math.hypot(p.x - px, p.y - py) < p.r + 0.15) return d
        }
        return 2
      }
      for (let i = 0; i < 60 * 20 && Math.hypot(r.x - start.x, r.y - start.y) < 6; i++) {
        const przed = {x: r.x, y: r.y}
        if (i % 10 === 0) {
          const ocena = (o: number): number => wolne(r.angle + o) - Math.abs(r.angle + o - 0.4) * 0.25
          const o = [-1.2, -0.9, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.9, 1.2].toSorted((m, n) => ocena(n) - ocena(m))[0]!
          kat = r.angle + o
        }
        const {hit} = roll(
          r,
          cofa > 0 ? {gas: 0, brake: 1, wheel: 1, hand: false} : {gas: 1, brake: 0, wheel: Math.max(-1, Math.min(1, (kat - r.angle) * 3)), hand: false},
          autoType('maluch'),
          world,
          1 / 60,
          false,
          BODY
        )
        cofa--
        // Jedno uderzenie trwa ze dwie klatki, a liczy się raz
        if (hit > 0.5 && cofa < 0) {
          stuk++
          cofa = 35
        }
        // Serwer zna las, ale nie pnie, więc niczego tu nie cofa
        expect(clearWay(w, przed, r, false, true)).toBe(true)
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (const p of world.pnie(Math.floor(r.x) + dx, Math.floor(r.y) + dy) ?? [])
              if (i > 30) expect(Math.hypot(p.x - r.x, p.y - r.y)).toBeGreaterThan(0.1)
      }
      if (Math.hypot(r.x - start.x, r.y - start.y) >= 6) przejechal++
    }
    expect(drzew / miejsca.length).toBeGreaterThan(20)
    // Sześć pól gęstego lasu, a po drodze średnio mniej niż dwa porządne stuknięcia
    expect(przejechal).toBe(miejsca.length)
    expect(stuk / miejsca.length).toBeLessThan(2)
    // Kto jedzie sam albo szuka miejsca do parkowania, temu las dalej zamyka drogę
    const {x, y} = miejsca[0]!
    expect(footing(w, x + 0.5, y + 0.5)).toBe('stop')
    expect(footing(world, x + 0.5, y + 0.5)).toBe('jedzie')
  })
})

/** Tak liczyło się to przed wersją 0.14 */
const dawniej = (speed: number, grip: number): number => speed * grip + (1 - grip) * 2.4
const na = (id: string, key: string): number => {
  const r = roadType(nawierzchnia(key))
  return topAt(autoType(id), {road: true, limit: r.limit, grip: r.grip})
}

describe('prędkości', () => {
  it('na słabej drodze jedzie się ciut szybciej, a lepsza dalej jest szybsza', () => {
    for (const a of AUTO_LIST.filter(one => one.price)) {
      for (const key of ['polna', 'bale', 'kamienna']) {
        const zysk = na(a.id, key) / dawniej(a.speed, roadType(nawierzchnia(key)).grip)
        expect(zysk, `${a.id} ${key}`).toBeGreaterThan(1.1)
        expect(zysk, `${a.id} ${key}`).toBeLessThan(1.15)
      }
      expect(na(a.id, 'asfalt') / dawniej(a.speed, 0.82)).toBeLessThan(1.02)
      expect(na(a.id, 'autostrada')).toBeCloseTo(a.speed)
      const po = CAR_ROADS.toSorted((m, n) => m.grip - n.grip).map(r => na(a.id, r.key))
      expect(po).toEqual(po.toSorted((m, n) => m - n))
    }
    // Maluch z gazem w podłodze dalej nie dostaje mandatu na polnej
    for (const key of ['polna', 'bale', 'kamienna', 'szutrowa'])
      expect(overLimit(na('maluch', key), roadType(nawierzchnia(key)).limit), key).toBe(0)
  })

  it('salon, strona i licznik mówią o aucie to samo', () => {
    expect(naLiczniku(7)).toBe(110)
    expect(naZnaku(7)).toBe(110)
    expect(naLiczniku(zLicznika(50))).toBe(50)
    const {items} = cars()
    for (const a of AUTO_LIST) expect(items.find(i => i.id === a.id)!.measures.predkosc, a.id).toBe(naLiczniku(a.speed))
  })

  it('do setki auto rozpędza się tyle, ile obiecuje salon', () => {
    const view = {kind: () => Terrain.GRASS, road: () => 255, surface: () => nawierzchnia('autostrada'), blocked: () => false, bridgeInfo: () => undefined}
    for (const id of ['maluch', 'passerati', 'rimak']) {
      const a = autoType(id)
      const r: Rig = {x: 0.5, y: 0.5, angle: 0, v: 0, side: 0, wheel: 0}
      const setka = doSetki(a.speed, a.acc)
      const cel = setka === null ? a.speed * 0.98 : zLicznika(100)
      let t = 0
      for (; r.v < cel && t < 60; t += 1 / 60) roll(r, {gas: 1, brake: 0, wheel: 0, hand: false}, a, view, 1 / 60)
      expect(Math.abs(t - (setka ?? doPelnej(a.speed, a.acc))), id).toBeLessThan(0.3)
    }
    expect(doSetki(5, 2)).toBeNull()
  })
})

/** Autobus jedzie, a pieszy stoi w takim miejscu względem jego przodu */
const przy = (wzdluz: number, wbok: number): {m: Ulice; p: Player; bok: () => number} => {
  const m = ulice(60)
  m.ulica({x: 2, y: 20}, {x: 50, y: 20})
  const [a, b] = [m.przystanek(6, 20, 2, 4), m.przystanek(46, 20, 2, 4)]
  const t = m.autobus('solaris-12', a)
  m.kurs(t, a, b)
  const p = m.g.join('pieszy')
  m.g.put(p, 30, 26)
  expect(m.g.run(40, () => t.motion.v > 3.5 && osPojazdu(t)[0]!.x > 15)).toBe(true)
  const przod = osPojazdu(t)[0]!
  const s = m.g.game.sessions.get(p.id)!
  s.safeUntil = 0
  m.g.game.carry(p, przod.x + wzdluz, przod.y + wbok)
  s.was = {x: p.x, y: p.y, safe: 0}
  m.g.run(0.1)
  const bok = (): number => Math.min(...osPojazdu(t).map(q => Math.hypot(q.x - p.x, q.y - p.y)))
  return {m, p, bok}
}

describe('autobus z boku', () => {
  it('przód rozjeżdża, a dotknięcie boku tylko odpycha', () => {
    for (const [wzdluz, wbok] of [
      [-0.9, 0.2],
      [-1.4, -0.22],
      [-0.9, 0.1]
    ] as const) {
      const {m, p, bok} = przy(wzdluz, wbok)
      expect(p.stats.rozjechany ?? 0, `${wzdluz} ${wbok}`).toBe(0)
      expect(bok()).toBeGreaterThan(0.27)
      // Zostaje obok, nikt go nie przenosi do domu
      expect(Math.abs(p.y - 20.5)).toBeLessThan(1.2)
      m.g.run(2)
      expect(p.stats.rozjechany ?? 0).toBe(0)
    }
    for (const wbok of [0, 0.1, -0.12]) expect(przy(0.35, wbok).p.stats.rozjechany, `${wbok}`).toBe(1)
  })
})

describe('auto po wypadku', () => {
  it('kierowca dowiaduje się, które auto zostało na drodze, a pasażer o cudzym nie', () => {
    const m = ulice(40)
    m.ulica({x: 2, y: 20}, {x: 36, y: 20})
    const a = auto(m, m.p, 20.5, 20.6)
    const kolega = m.g.join('kolega')
    m.g.put(m.p, 20, 21)
    m.g.put(kolega, 20, 21)
    getIn(m.g.game, m.p, a)
    getIn(m.g.game, kolega, a)
    for (const p of [m.p, kolega]) {
      m.g.game.sessions.get(p.id)!.safeUntil = 0
      runOver(m.g.game, p, 0, 5)
    }
    const o = (p: Player): number | undefined =>
      m.g
        .events('efekt')
        .flatMap(([, e]) => (e.t === 'rozjechany' && e.player === p.id ? [e.auto] : []))
        .at(-1)
    expect(o(m.p)).toBe(a.id)
    expect(o(kolega)).toBeUndefined()
    // Laweta przywozi je pod dom, choć kierowca budzi się daleko
    expect(m.g.do(m.p, {t: 'laweta', auto: a.id}).ok).toBe(true)
    expect(Math.hypot(a.x - m.p.x, a.y - m.p.y)).toBeLessThan(16)
  })
})

describe('podwózka', () => {
  afterEach(() => void (phone.state = null))

  it('do auta nieznajomego zaprasza dopiero przyjęty numer, a serwer mówi dlaczego', () => {
    const m = ulice(40)
    m.ulica({x: 2, y: 20}, {x: 36, y: 20})
    const a = auto(m, m.p, 20.5, 20.6, 'passerati')
    const obcy = m.g.join('obcy')
    m.g.put(m.p, 20, 21)
    getIn(m.g.game, m.p, a)
    m.g.put(obcy, 20, 21)
    const nie = m.g.game.act(obcy.id, {t: 'wsiadz-auto', auto: a.id})
    expect(nie.ok).toBe(false)
    if (!nie.ok) expect(nie.error).toMatchObject({t: '{kto} wozi tylko znajomych. Najpierw się dodajcie.'})
    const info = m.g.game.autoInfo(a)
    phone.state = {friends: []} as never
    expect(zabierze(info, obcy.id)).toBe(false)
    expect(zabierze(info, m.p.id)).toBe(true)
    phone.state = {friends: [{id: m.p.id}]} as never
    expect(zabierze(info, obcy.id)).toBe(true)
    m.p.friends.push(obcy.id)
    obcy.friends.push(m.p.id)
    expect(m.g.do(obcy, {t: 'wsiadz-auto', auto: a.id}).ok).toBe(true)
  })
})

describe('szerokość', () => {
  it('auto z drzwiami do góry jeździ z zamkniętymi, więc mieści się tam, gdzie każde inne', () => {
    for (const id of ['teslunia-x', 'delorean']) expect(sizeOf(id).half, id).toBeLessThan(0.18)
  })
})
