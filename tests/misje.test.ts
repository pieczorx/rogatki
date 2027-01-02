import {beforeAll, describe, expect, it, vi} from 'vitest'
import {droga, podloga} from '../src/server/misje/droga.ts'
import {RODZAJ_IDS, RODZAJE} from '../src/server/misje/katalog.ts'
import {nowicjusz, promien} from '../src/server/misje/okolica.ts'
import {OFERTA_MS, uloz} from '../src/server/misje/uklad.ts'
import {fleetOf, own, parkingNear, placeAuto} from '../src/server/sim/auta.ts'
import {stepMisje} from '../src/server/sim/misje.ts'
import {krokOf} from '../src/server/sim/pogoda.ts'
import {armadaOf, dropStatek, getOn, ownStatek, placeStatek} from '../src/server/sim/statki.ts'
import {Store} from '../src/server/store.ts'
import type {Auto, Player, Statek} from '../src/server/types.ts'
import {PAGES, pageStamps, stampOfFamily} from '../src/shared/album.ts'
import {RUN_SPEED, SWIM_SPEED, WALK_SPEED} from '../src/shared/balance.ts'
import type {GearId} from '../src/shared/characters.ts'
import {DAY_MS, SEASON_MS} from '../src/shared/climate.ts'
import {findOf, findsIn} from '../src/shared/finds.ts'
import {CALM, PULL_STEP, replayPull, startPull, stepPull, waterNear} from '../src/shared/fish.ts'
import {distance, DX, DY, type Point, SIDES, tileKey, tileOf} from '../src/shared/geo.ts'
import {goalAt, GOALS} from '../src/shared/goals.ts'
import {msg, say} from '../src/shared/i18n/tlumacz.ts'
import {taskLimit} from '../src/shared/limity.ts'
import {celKroku, krokTeraz, type Misja, type MisjaKrok, RODZINA_IDS, rywalTeraz} from '../src/shared/misje.ts'
import {sequence} from '../src/shared/random.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'
import {onTheWay} from './poczatek.ts'
import {layLine, TestGame} from './pomoc.ts'

/** Miejsca, do których nie da się dojść ani dopłynąć. Rozlewa się po mapie, zamiast szukać drogi jak gra. */
function niedostepne(g: TestGame, od: Point, cele: readonly Point[]): string[] {
  const [sx, sy] = [Math.floor(od.x), Math.floor(od.y)]
  const r = 150
  const seen = new Set([tileKey(sx, sy)])
  const queue = [...seen]
  const left = new Set(cele.map(q => tileKey(Math.floor(q.x), Math.floor(q.y))))
  for (let i = 0; i < queue.length && left.size; i++) {
    left.delete(queue[i]!)
    const {x, y} = tileOf(queue[i]!)
    for (const d of SIDES) {
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const key = tileKey(nx, ny)
      if (Math.abs(nx - sx) > r || Math.abs(ny - sy) > r || seen.has(key) || !podloga(g.game, nx, ny)) continue
      seen.add(key)
      queue.push(key)
    }
  }
  return [...left].map(key => Object.values(tileOf(key)).join(','))
}

/** Kroki, w których trzeba stanąć dokładnie tam, a nie gdzieś w kole */
const DOKLADNE = new Set<MisjaKrok['co']>(['idz', 'rozmowa', 'akcja', 'gest', 'czekaj', 'prowadz'])
const miejsca = (m: Misja): Point[] => [
  m.giver!,
  ...m.steps.flatMap(k => [
    ...(k.warunek === 'statek' || !DOKLADNE.has(k.co) ? [] : (k.punkty ?? (k.at && k.warunek !== 'pociag' ? [k.at] : []))),
    ...(k.kto ? [k.kto] : [])
  ])
]

/** Czy to, co ma się liczyć, w ogóle jest w zasięgu */
function starczy(g: TestGame, p: Player, k: MisjaKrok, co: string): void {
  if (k.licznik?.co === 'znalezisko') {
    const {grupa} = k.licznik
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    const all = findsIn(g.world, g.world.gen.seed, x - 70, y - 70, x + 70, y + 70, g.now)
    expect(all.filter(f => !grupa || findOf(f.find).group === grupa).length, co).toBeGreaterThanOrEqual(k.need!)
  }
  if (k.licznik?.co === 'ryba')
    expect(
      waterNear((x, y) => g.world.kind(x, y), k.at!.x, k.at!.y),
      co
    ).not.toBeNull()
  if (k.co === 'rozmowa' || k.co === 'akcja' || k.co === 'czekaj') expect(k.at!.r, co).toBeGreaterThanOrEqual(2)
  if (k.czas) expect(k.czas, co).toBeGreaterThan(4000)
}

/** Cel, przy którym jeździ już pierwsza linia: propozycji jest wtedy tyle, co zawsze */
const PO_STARCIE = goalAt('pasazerowie') + 1

describe('propozycje', () => {
  it('jest ponad 60 rodzajów w jedenastu rodzinach, a każda rodzina ma swój stempel', () => {
    expect(RODZAJ_IDS.length).toBeGreaterThanOrEqual(60)
    expect(new Set(Object.values(RODZAJE).map(r => r.rodzina))).toEqual(new Set(RODZINA_IDS))
    expect(pageStamps('misje').toSorted()).toEqual(RODZINA_IDS.map(stampOfFamily).toSorted())
  })

  it('w setkach miejsc, pór i poziomów każda propozycja jest wykonalna', () => {
    const los = sequence(7)
    const widziane = new Set<string>()
    let razem = 0
    for (const seed of [1, 2, 3]) {
      const g = new TestGame(new Store(':memory:'), seed)
      const p = g.join('ala')
      p.stats.misje = 5
      for (let i = 0; i < 90; i++) {
        g.now += Math.floor(los() * SEASON_MS)
        g.game.time = g.now
        const v = g.world.gen.nearestVillage((los() - 0.5) * 3000, (los() - 0.5) * 3000)!
        const spot = Array.from({length: 40}, () => ({
          x: Math.floor(v.x + (los() - 0.5) * 70),
          y: Math.floor(v.y + (los() - 0.5) * 70)
        })).find(q => podloga(g.game, q.x, q.y) === 1)
        if (!spot) continue
        p.level = 1 + Math.floor(los() * 12)
        g.put(p, spot.x, spot.y)
        p.misje = []
        for (let n = 0; n < 4; n++) {
          g.game.tick++
          const m = uloz(g.game, p)
          if (m) p.misje.push(m)
        }
        const near = `ziarno ${seed}, ${spot.x},${spot.y}`
        expect(p.misje.length, near).toBe(4)
        expect(new Set(p.misje.map(m => m.kind)).size, near).toBe(4)
        expect(niedostepne(g, p, p.misje.flatMap(miejsca)), `${near}: ${p.misje.map(m => m.kind).join(', ')}`).toEqual([])
        for (const m of p.misje) {
          razem++
          widziane.add(m.kind)
          const co = `${near}: ${m.kind}`
          expect(m.money, co).toBeGreaterThan(0)
          expect(distance(m.giver!.x, m.giver!.y, p.x, p.y), co).toBeLessThan(promien(g.game, p) * 1.45)
          for (const k of m.steps) starczy(g, p, k, co)
        }
      }
    }
    expect(razem).toBeGreaterThan(700)
    // Losowe miejsca bez torów i aut pokazują większość katalogu
    expect(widziane.size).toBeGreaterThan(45)
  }, 120_000)

  it('trzy propozycje są w każdej krainie, także daleko od domów, wody i lasu', () => {
    const krainy = new Set<string>()
    const los = sequence(11)
    for (let seed = 1; seed <= 6; seed++) {
      const g = new TestGame(new Store(':memory:'), seed)
      g.now += Math.floor(los() * 4 * SEASON_MS)
      g.game.time = g.now
      const p = g.join('ala')
      p.money = 0
      for (let i = 0; i < 24; i++) {
        const [x, y] = [Math.floor(los() * 1800 - 900), Math.floor(los() * 1800 - 900)]
        if (podloga(g.game, x, y) !== 1) continue
        g.put(p, x, y)
        p.stats.misje = i % 2 ? 0 : 5
        p.misje = []
        for (let n = 0; n < 3; n++) {
          g.game.tick++
          const m = uloz(g.game, p)
          if (m) p.misje.push(m)
        }
        const kraina = g.world.biome(x, y)
        krainy.add(kraina)
        expect(new Set(p.misje.map(m => m.kind)).size, `ziarno ${seed}, ${kraina} ${x},${y}`).toBe(3)
      }
    }
    expect(krainy.size).toBeGreaterThan(9)
  }, 60_000)

  it('pierwsze trzy sprawy w życiu są proste, blisko, za darmo i bez pojazdu', () => {
    const widziane = new Set<string>()
    for (let seed = 1; seed <= 12; seed++) {
      const g = new TestGame(new Store(':memory:'), seed)
      g.now += seed * 0.4 * SEASON_MS + seed * 0.13 * DAY_MS
      const p = g.join('ala')
      p.money = 0
      p.goal = PO_STARCIE
      for (let zrobione = 0; zrobione < 3; zrobione++) {
        p.stats.misje = zrobione
        g.run(12)
        const co = `ziarno ${seed}: ${p.misje.map(m => m.kind).join(', ')}`
        expect(p.misje.length, co).toBe(3)
        for (const m of p.misje) {
          widziane.add(m.kind)
          expect(RODZAJE[m.kind]!.start, co).toBe(true)
          expect(distance(m.giver!.x, m.giver!.y, p.x, p.y), co).toBeLessThan(32)
          expect(m.droga, co).toBeLessThanOrEqual(110)
          expect(m.money, co).toBeGreaterThanOrEqual(40)
          expect(m.money, co).toBeLessThanOrEqual(150)
          for (const k of m.steps) {
            expect(k.czas ?? k.warunek ?? k.ukryte, co).toBeUndefined()
            // Znaleziska leżą w trawie, reszta liczników wymaga sklepu, wędki albo pociągu
            if (k.licznik) expect(k.licznik.co, co).toBe('znalezisko')
          }
        }
        p.misje = p.misje.slice(1)
      }
      p.stats.misje = 3
      expect(nowicjusz(p)).toBe(false)
    }
    expect(widziane.size).toBeGreaterThan(9)
  }, 60_000)

  it('pierwsze sprawy pomagają na starcie, ale nie płacą lepiej niż cele', () => {
    const way = onTheWay(1, 0).at.pasazerowie!
    const goals = GOALS.slice(0, GOALS.findIndex(g => g.id === 'pasazerowie') + 1).reduce((sum, g) => sum + g.reward, 0) / way
    const tempo: number[] = []
    for (const seed of [1, 7, 12, 88]) {
      const g = new TestGame(new Store(':memory:'), seed)
      const p = g.join('ala')
      p.money = 0
      let [sekundy, zl] = [0, 0]
      for (let i = 0; i < 6; i++) {
        g.run(12)
        const far = (m: Misja): number => distance(m.giver!.x, m.giver!.y, p.x, p.y)
        const m = p.misje.toSorted((a, b) => far(a) - far(b))[0]!
        const klikow = m.steps.reduce((n, k) => n + (k.need ?? 1), 0)
        sekundy += ((far(m) + m.droga) / RUN_SPEED) * 1.2 + 15 + klikow * 5
        zl += m.money
        p.misje = p.misje.filter(o => o !== m)
        p.misjeLog.push(m.kind)
        g.game.bump(p, 'misje')
      }
      tempo.push(zl / (sekundy / 60))
    }
    const mean = tempo.reduce((x, y) => x + y, 0) / tempo.length
    const co = `cele ${goals.toFixed(0)} zł/min, misje ${tempo.map(t => t.toFixed(0)).join(' ')} zł/min`
    if (process.env.GADAJ) console.log(co)
    expect(mean, co).toBeGreaterThan(goals * 0.4)
    expect(mean, co).toBeLessThan(goals * 1.25)
  }, 60_000)

  it('stare propozycje znikają, gdy gracz pójdzie dalej, a nowe stają obok', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.goal = PO_STARCIE
    g.run(6)
    const before = p.misje.map(m => m.id)
    const v = g.world.gen.villagesIn(-900, -900, 900, 900).find(q => distance(q.x, q.y, p.x, p.y) > 300)!
    g.put(p, v.x, v.y)
    g.run(12)
    expect(p.misje.length).toBe(3)
    for (const m of p.misje) {
      expect(before).not.toContain(m.id)
      expect(distance(m.giver!.x, m.giver!.y, p.x, p.y)).toBeLessThan(80)
    }
    // Sama z siebie też się kiedyś zmieni
    const old = p.misje.map(m => m.id)
    g.now += OFERTA_MS
    g.run(12)
    for (const m of p.misje) expect(old).not.toContain(m.id)
  })

  it('dopóki nie jeździ pierwsza linia, czeka jedna sprawa naraz, a potem trzy', () => {
    const g = new TestGame()
    const p = g.join('ala')
    g.run(12)
    expect(p.misje).toHaveLength(1)
    p.goal = goalAt('pasazerowie')
    g.run(12)
    expect(p.misje).toHaveLength(1)
    p.goal = PO_STARCIE
    g.run(12)
    expect(p.misje).toHaveLength(3)
  })

  it('tysiąc graczy nie zatyka serwera', () => {
    const g = new TestGame()
    const home = g.world.towns.get(g.world.spawnTown!)!
    const los = sequence(3)
    const wzor = structuredClone(g.join('wzór'))
    for (let i = 0; i < 1000; i++) {
      // Każda nowa osoba dostaje własne dwie wsie, a tu mają stać wszyscy w jednej okolicy
      g.world.addPlayer({...structuredClone(wzor), id: g.world.newId(), key: `g${i}`})
      const p = g.join(`g${i}`)
      g.game.carry(p, home.x + 0.5 + Math.floor((los() - 0.5) * 160), home.y + 0.5 + Math.floor((los() - 0.5) * 160))
    }
    const times = Array.from({length: 40}, () => {
      g.now += 1000
      g.game.time = g.now
      const from = performance.now()
      for (let k = 0; k < 10; k++) {
        g.game.tick++
        stepMisje(g.game)
      }
      return performance.now() - from
    })
    const mean = times.reduce((a, b) => a + b, 0) / times.length
    console.log(`misje, tysiąc graczy: średnio ${mean.toFixed(1)} ms na sekundę, najwięcej ${Math.max(...times).toFixed(1)} ms`)
    // Z zapasem na obciążony komputer: to nadal poniżej jednej dziesiątej czasu
    expect(mean).toBeLessThan(100)
  }, 60_000)
})

// --- Od początku do końca ---

/** Ktoś, kto patrzy na żyłkę i stuka z opóźnieniem człowieka */
function stukaj(seed: number, fight: number): number[] {
  const taps: number[] = []
  const p = startPull()
  let last = -Infinity
  while (!p.end) {
    const tap = p.tension < (CALM[0] + CALM[1]) / 2 - 0.04 && p.time - last >= 200
    if (tap) {
      last = p.time
      taps.push(p.time)
    }
    stepPull(p, seed, fight, tap ? 1 : 0)
  }
  expect(taps.length * PULL_STEP).toBeGreaterThanOrEqual(0)
  return taps
}

/** Prawdziwy spacer przez `walk`, takt po takcie, z prędkością, na jaką pozwala gra */
function idzDo(
  g: TestGame,
  p: Player,
  cel: Point,
  o: {bieg?: boolean; sucho?: boolean; wplaw?: boolean; stop?: number; sekundy?: number} = {}
): boolean {
  const {bieg = true, sucho = false, stop = 0.2, sekundy = 200} = o
  const way = droga(g.game, p, cel, sucho)
  if (!way) throw new Error(`Nie ma drogi do ${cel.x},${cel.y}`)
  // Kto ma przepłynąć, ten nie szuka mostu
  const points = [...(o.wplaw ? [] : way.trasa.slice(1)), [cel.x, cel.y] as [number, number]]
  for (let i = 0; i < sekundy * 10; i++) {
    if (distance(p.x, p.y, cel.x, cel.y) <= stop) return true
    const next = points[0]
    if (!next) return false
    const speed = g.game.canSwim(p.x, p.y) ? SWIM_SPEED : (bieg ? RUN_SPEED : WALK_SPEED) * Math.min(1, krokOf(g.game, p))
    const far = distance(p.x, p.y, next[0], next[1])
    const step = Math.min(far, speed * 0.098)
    if (far <= 0.05) {
      points.shift()
      continue
    }
    g.game.walk(p.id, p.x + ((next[0] - p.x) / far) * step, p.y + ((next[1] - p.y) / far) * step, bieg)
    g.run(0.1)
  }
  return false
}

const SEKUNDA = 0.8

/** Robi jeden krok tak, jak zrobiłby go gracz */
function zrobKrok(g: TestGame, p: Player, drugi: Player, m: Misja, k: MisjaKrok): void {
  const cel = (): Point => celKroku(k, p.x, p.y, g.now)!
  const razem = (): void => {
    if (k.warunek !== 'razem') return
    drugi.x = p.x + 1
    drugi.y = p.y
  }
  const opcje = {bieg: k.warunek !== 'spokojnie', sucho: k.warunek === 'sucho', wplaw: k.warunek === 'wplaw'}
  switch (k.co) {
    case 'idz':
      if (k.warunek === 'auto') {
        const a = g.world.autos.get(p.auto!)!
        const q = cel()
        g.run(distance(a.x, a.y, q.x, q.y) / 6)
        placeAuto(g.game, a, q.x, q.y)
        g.game.carry(p, q.x, q.y)
        g.run(1.1)
      } else if (k.warunek === 'statek') {
        g.run(1.1)
        const s = g.world.statki.get(m.lodka!)!
        if (p.statek === null) {
          expect(s.lent).toBe(true)
          expect(g.refusal(p, {t: 'sprzedaj-statek', statek: s.id})).toMatch(/Pożyczone/)
          idzDo(g, p, s, {stop: 1.2})
          g.do(p, {t: 'wsiadz-statek', statek: s.id})
        }
        const q = cel()
        g.run(distance(s.x, s.y, q.x, q.y) / 2)
        placeStatek(g.game, s, q.x, q.y)
        g.game.carry(p, q.x, q.y)
        g.run(1.1)
      } else if (k.warunek === 'pociag') {
        const t = [...g.world.trains.values()][0]!
        if (p.riding === null) {
          g.run(400, () => t.motion.v === 0 && t.status === 'stacja')
          const at = g.game.trainSpot(t)
          g.game.carry(p, at.x, at.y)
          g.do(p, {t: 'wsiadz', train: t.id})
        }
        g.run(120, () => !p.misje.includes(m))
      } else {
        // Przy brodzie kółka lądują w bagażu, a sanek nikt sam nie wyjmie
        if (k.warunek === 'sanki' && p.gear === null) g.do(p, {t: 'pojazd', gear: 'sanki'})
        idzDo(g, p, cel(), opcje)
        g.run(1.1)
      }
      return
    case 'rozmowa':
    case 'akcja': {
      const q = k.ukryte ? k.punkty![0]! : cel()
      idzDo(g, p, q, {...opcje, stop: 1.5})
      razem()
      const {step} = m
      g.do(p, {t: 'misja-krok', id: m.id})
      if (step === m.step) g.run(0.4)
      return
    }
    case 'gest': {
      if (k.at || k.punkty) idzDo(g, p, cel(), {stop: 1})
      razem()
      const gest = k.punkty ? k.gesty![0]! : k.gesty![k.have!]!
      if (k.warunek === 'razem') g.do(drugi, {t: 'gest', gesture: gest})
      g.do(p, {t: 'gest', gesture: gest})
      g.run(SEKUNDA)
      return
    }
    case 'krzyk':
      idzDo(g, p, cel(), {stop: 1})
      g.do(p, {t: 'krzyknij'})
      g.run(SEKUNDA)
      return
    case 'rzut': {
      const q = k.at!
      idzDo(g, p, q, {stop: 4})
      g.do(p, {t: 'rzuc', x: q.x, y: q.y})
      g.run(1.3)
      return
    }
    case 'czekaj':
      idzDo(g, p, cel(), {stop: 1})
      razem()
      g.run(k.trwa! / 1000 + 2.5)
      return
    case 'sledz': {
      const it = rywalTeraz(k, g.now)
      if (distance(p.x, p.y, it.x, it.y) > 9) idzDo(g, p, it, {stop: 8, sekundy: 1})
      else g.run(0.5)
      return
    }
    case 'prowadz':
      if (k.zwierz!.zgubiony) idzDo(g, p, k.zwierz!, {stop: 2})
      else idzDo(g, p, k.at!, {bieg: false, stop: 0.6, sekundy: 1.5})
      g.run(0.5)
      return
    case 'pociagi':
      if (distance(p.x, p.y, k.at!.x, k.at!.y) > 6) idzDo(g, p, k.at!, {stop: 5})
      g.run(5)
      return
    default:
      policz(g, p, k)
  }
}

function policz(g: TestGame, p: Player, k: MisjaKrok): void {
  const l = k.licznik!
  if (l.co === 'znalezisko') {
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    const taken = new Set(p.taken.keys)
    const next = findsIn(g.world, g.world.gen.seed, x - 80, y - 80, x + 80, y + 80, g.now)
      .filter(f => findOf(f.find).group === l.grupa && !taken.has(tileKey(f.x, f.y)) && podloga(g.game, f.x, f.y) === 1)
      .sort((a, b) => distance(a.x, a.y, x, y) - distance(b.x, b.y, x, y))
      .find(f => droga(g.game, p, f))!
    idzDo(g, p, {x: next.x + 0.5, y: next.y + 0.5}, {stop: 1})
    g.do(p, {t: 'zbierz', x: next.x, y: next.y})
  } else if (l.co === 'ryba') {
    if (distance(p.x, p.y, k.at!.x, k.at!.y) > 0.3) idzDo(g, p, k.at!)
    g.do(p, {t: 'zarzuc'})
    const before = g.events('branie').length
    if (!g.run(12, () => g.events('branie').length > before)) return
    const {seed, fight} = g.do(p, {t: 'zatnij'}).pull!
    const taps = stukaj(seed, fight)
    g.run(replayPull(seed, fight, taps).time / 1000)
    g.do(p, {t: 'holuj', taps})
  } else if (l.co === 'maszynista') {
    if (distance(p.x, p.y, k.at!.x, k.at!.y) > 6) idzDo(g, p, k.at!, {stop: 5})
    const near = g.run(60, () =>
      [...g.world.trains.values()].some(t => t.motion.v > 1 && distance(g.game.trainSpot(t).x, g.game.trainSpot(t).y, p.x, p.y) < 10)
    )
    if (near) g.do(p, {t: 'gest', gesture: 'macha'})
    g.run(SEKUNDA)
  } else if (l.co === 'zakup') {
    idzDo(g, p, k.at!, {stop: 1})
    const shop = [...g.world.buildingGrid.near(p.x, p.y, 8)]
      .map(id => g.world.buildings.get(id)!)
      .find(b => (b.type === 'kram' || b.type === 'elektronika') && distance(b.x, b.y, p.x, p.y) < 5)!
    g.do(p, {t: 'kup', shop: shop.id, item: shop.type === 'kram' ? 'kawa' : 'energetyk', count: 1})
  } else g.game.bump(p, 'pasazerowie', 4)
}

describe('każdy rodzaj od początku do końca', () => {
  let g: TestGame
  let p: Player
  let drugi: Player
  let obca: Player
  let auto: Auto
  let tor: Point
  let wyplaty: number[]

  beforeAll(() => {
    g = new TestGame()
    p = g.join('ala')
    drugi = g.join('ola')
    obca = g.join('ela')
    const earn = g.game.earn.bind(g.game)
    g.game.earn = (who, amount) => {
      if (who === p) wyplaty.push(amount)
      earn(who, amount)
    }
    const home = g.world.towns.get(g.world.spawnTown!)!
    // Linia pośrodku łąki, z przejazdem i dwoma pociągami, które jeżdżą same
    const flat = [...g.world.towns.values()].sort((a, b) => distance(a.x, a.y, home.x, home.y) - distance(b.x, b.y, home.x, home.y))
    tor = flat
      .flatMap(t => [9, -9, 12, -12].map(dy => ({x: t.x - 28, y: t.y + dy})))
      .find(q =>
        Array.from({length: 57}, (_, i) => q.x + i).every(x => podloga(g.game, x, q.y) === 1 && podloga(g.game, x, q.y + 1) === 1)
      )!
    layLine(g, obca.id, home.id, tor.x, tor.y, ['drezyna', 'drezyna'])
    for (const dx of [12, 40]) g.world.addCrossing({x: tor.x + dx, y: tor.y, category: 'B', sign: false, owner: obca.id, accidents: 0})
    g.run(5)
    const spot = parkingNear(g.game, home.x, home.y, 'maluch') ?? {x: home.x, y: home.y, angle: 0}
    auto = {
      id: g.world.newId(),
      type: 'maluch',
      color: '#fff',
      plate: 'KR OWA 11',
      owner: p.id,
      ...spot,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    g.world.addAuto(auto)
    own(fleetOf(g.game), auto)
  })

  const SPRZET: Partial<Record<string, GearId>> = {slalom: 'hulajnoga', gazety: 'rower', sanki: 'sanki'}

  /** Miejsce i pora, w których ten rodzaj da się ułożyć */
  function znajdz(kind: string): Misja {
    const vs = g.world.gen.villagesIn(-420, -420, 420, 420).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
    const places: Point[] = [{x: tor.x + 12, y: tor.y - 3}, ...vs]
    for (const at of places) {
      for (let i = 0; i < 26; i++) {
        // Czas idzie tylko do przodu, jak na serwerze
        if (i) g.now += Math.floor(0.37 * DAY_MS)
        g.game.time = g.now
        // Pociąg, który stoi na stacji, nie ma jeszcze trasy, więc trzeba dać mu ruszyć
        if (RODZAJE[kind]!.rodzina === 'kolej') g.run(5)
        g.game.tick++
        if (podloga(g.game, at.x, at.y) !== 1) continue
        g.put(p, at.x, at.y)
        g.game.carry(drugi, p.x + 2, p.y)
        const m = uloz(g.game, p, kind)
        if (m) return m
      }
    }
    throw new Error(`Nigdzie nie da się ułożyć: ${kind}`)
  }

  it.each(RODZAJ_IDS)('%s', kind => {
    wyplaty = []
    if (p.riding !== null) g.game.stepOff(p)
    Object.assign(p, {misje: [], riding: null, auto: null, statek: null, gear: null, money: 5000, level: 12, x: 0.5, y: 0.5})
    p.gears = ['hulajnoga', 'rower', 'sanki']
    const r = RODZAJE[kind]!
    if (r.watek) p.watki[r.watek.id] = r.watek.czesc - 1
    const trains = [...g.world.trains.values()]
    for (const t of trains) t.owner = kind === 'deszcz' ? p.id : obca.id
    const kolka = r.rodzina === 'kierowca' && ['prawko', 'taksowka', 'wesele'].includes(kind)
    if (kolka) p.auto = auto.id

    const m = znajdz(kind)
    p.auto = null
    p.misje = [m]
    const before = {misje: p.stats.misje ?? 0, rodzina: p.stats[`misje:${r.rodzina}`] ?? 0}
    // Kto zaczyna „suchą nogą”, stojąc jeszcze w rzece, ten przegrywa od razu, więc do zleceniodawcy podchodzi się całkiem
    idzDo(g, p, m.giver!, {stop: m.steps[0]!.warunek === 'sucho' ? 0.2 : 2})
    g.do(p, {t: 'wez-misje', id: m.id})
    expect(m.offer).toBeUndefined()
    if (kolka) {
      const spot = parkingNear(g.game, p.x, p.y, auto.type)
      if (spot) placeAuto(g.game, auto, spot.x, spot.y)
      g.game.carry(p, auto.x, auto.y)
      g.do(p, {t: 'wsiadz-auto', auto: auto.id})
    }
    const sprzet = SPRZET[kind]
    if (sprzet) g.do(p, {t: 'pojazd', gear: sprzet})

    for (let i = 0; i < 260 && p.misje.includes(m); i++) {
      const k = krokTeraz(m)!
      expect(k, kind).toBeDefined()
      zrobKrok(g, p, drugi, m, k)
    }
    const koniec = g.events('misja').at(-1)![1]
    expect(koniec, `${kind}: krok ${m.step}`).toMatchObject({id: m.id, ok: true, money: m.money})
    // Sam stan portfela nic nie mówi, bo po drodze można zapłacić za potrącenie przez pociąg
    expect(wyplaty, kind).toContain(m.money)
    expect(p.stats.misje).toBe(before.misje + 1)
    expect(p.stats[`misje:${r.rodzina}`]).toBe(before.rodzina + 1)
    expect(p.album).toContain(stampOfFamily(r.rodzina))
    if (r.watek) expect(p.watki[r.watek.id]).toBe(r.watek.czesc)
    // Pożyczona łódka wróciła do kapitana, a gracz stoi na brzegu
    expect([...g.world.statki.values()].filter(s => s.lent)).toEqual([])
    expect(p.statek).toBeNull()
    if (p.auto !== null) g.do(p, {t: 'wysiadz-auto'})
    if (p.riding !== null) g.do(p, {t: 'wysiadz'})
  })

  it('po wszystkich rodzinach strona w albumie jest pełna', () => {
    expect(p.pages).toContain('misje')
    expect(PAGES.misje.reward).toBeGreaterThan(0)
  })
})

describe('zasady', () => {
  it('gest we dwoje woła drugą osobę po imieniu, a samotnemu mówi, że nikogo nie ma', () => {
    const g = new TestGame()
    const [p, q] = [g.join('ala'), g.join('ola')]
    const krok: MisjaKrok = {co: 'gest', text: msg('Zatańczcie z innym graczem przy muzyku'), gesty: ['tanczy'], warunek: 'razem'}
    const title = msg('Tango')
    const misja: Misja = {
      id: 1,
      kind: 'tango',
      rodzina: 'towarzyskie',
      title,
      prosba: title,
      steps: [krok],
      step: 0,
      money: 10,
      xp: 1,
      droga: 0,
      puenta: title
    }
    p.misje = [misja]
    const slyszy = (kto: Player): string[] =>
      g.sent.splice(0).flatMap(s => (s.event[0] === 'dymek' && s.to === `gracz:${kto.id}` ? [say(s.event[1].text)] : []))

    g.put(q, Math.floor(p.x) + 20, Math.floor(p.y))
    slyszy(p)
    g.do(p, {t: 'gest', gesture: 'tanczy'})
    expect(slyszy(p)).toEqual([expect.stringContaining('Stańcie obok siebie')])

    g.put(q, Math.floor(p.x) + 2, Math.floor(p.y))
    g.run(3)
    slyszy(q)
    g.do(p, {t: 'gest', gesture: 'tanczy'})
    expect(slyszy(q)).toEqual(['ala czeka na ten sam gest: Tańcz. Masz 6 sekund!'])
    g.run(3)
    g.do(q, {t: 'gest', gesture: 'tanczy'})
    expect(p.misje).not.toContain(misja)
  })

  it('z daleka bierze się misję z listy, ale najpierw trzeba dojść do zleceniodawcy', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    const m = uloz(g.game, p, 'garnek')!
    p.misje = [m]
    const steps = m.steps.length
    g.do(p, {t: 'wez-misje', id: m.id})
    expect(m.steps.length).toBe(steps + 1)
    expect(g.refusal(p, {t: 'misja-krok', id: m.id})).toMatch(/bliżej/)
    idzDo(g, p, m.giver!, {stop: 2})
    g.do(p, {t: 'misja-krok', id: m.id})
    expect(m.step).toBe(1)
    expect(g.game.playerInfo(p).niesie).toBe('garnek')
  })

  it('zapalona latarnia świeci wszystkim aż do rana, także po misji, a niezapalona nie', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    // Dziesiąta wieczorem: doba w grze zaczyna się o piątej
    g.now = Math.floor(g.now / DAY_MS) * DAY_MS + DAY_MS * (17 / 24)
    g.game.time = g.now
    const m = uloz(g.game, p, 'latarnie')!
    delete m.offer
    p.misje = [m]
    const punkty = krokTeraz(m)!.punkty!
    expect(g.game.playerInfo(p).lampy).toBeUndefined()
    for (const [i, q] of punkty.entries()) {
      g.put(p, Math.floor(q.x), Math.floor(q.y))
      g.run(1)
      g.do(p, {t: 'misja-krok', id: m.id})
      expect(g.game.playerInfo(p).lampy).toEqual(punkty.slice(0, i + 1).map(o => [o.x, o.y]))
    }
    expect(p.misje).not.toContain(m)
    expect(g.game.playerInfo(p).lampy).toHaveLength(4)
    g.now += DAY_MS / 2
    g.run(1)
    expect(g.game.playerInfo(p).lampy).toBeUndefined()
  })

  it('łódka kapitana znika po rezygnacji, po wyjściu z gry i gdy chwyci mróz', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    p.level = 5
    // Tylko tam, gdzie jeziora i rzeki naprawdę zamarzają
    const vs = g.world.gen.villagesIn(-420, -420, 420, 420)
    const zamarza = (m: Misja): boolean => {
      const [x, y] = [Math.floor(m.steps[0]!.at!.x), Math.floor(m.steps[0]!.at!.y)]
      const woda = g.world.kind(x, y)
      return (woda === Terrain.LAKE || woda === Terrain.RIVER) && g.world.biome(x, y) === 'laki'
    }
    const nowa = (): Misja => {
      for (let i = 0; i < 40; i++) {
        for (const v of vs) {
          g.put(p, v.x, v.y)
          g.game.tick++
          const m = uloz(g.game, p, 'rejs')
          if (!m || !zamarza(m)) continue
          g.put(p, Math.floor(m.giver!.x), Math.floor(m.giver!.y))
          p.misje = [m]
          g.do(p, {t: 'wez-misje', id: m.id})
          g.run(1.1)
          expect(g.world.statki.get(m.lodka!)?.lent).toBe(true)
          return m
        }
        g.now += DAY_MS
        g.game.time = g.now
      }
      throw new Error('nie ma wody')
    }
    const lodki = (): number => [...g.world.statki.values()].filter(s => s.lent).length

    const pierwsza = nowa()
    const s = g.world.statki.get(pierwsza.lodka!)!
    idzDo(g, p, s, {stop: 1.2})
    g.do(p, {t: 'wsiadz-statek', statek: s.id})
    placeStatek(g.game, s, pierwsza.steps[0]!.punkty![0]!.x, pierwsza.steps[0]!.punkty![0]!.y)
    g.do(p, {t: 'porzuc-misje', id: pierwsza.id})
    expect(lodki()).toBe(0)
    expect(p.statek).toBeNull()
    expect(podloga(g.game, Math.floor(p.x), Math.floor(p.y))).toBe(1)

    const druga = nowa()
    // Zima przychodzi w pół drogi
    for (let i = 0; i < 40 && p.misje.includes(druga); i++) {
      g.now += 0.1 * SEASON_MS
      druga.until = g.now + 60_000
      g.run(1.1)
    }
    expect(p.misje).not.toContain(druga)
    expect(JSON.stringify(g.events('misja').at(-1))).toContain('Woda zamarzła')
    expect(lodki()).toBe(0)
  }, 60_000)

  it('kto stoi za sterem kolosa, nie dostaje rejsu po rzece', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    p.level = 5
    // Zdarza się rzeka szeroka na dziesięć pól, a po takiej kolos płynie naprawdę, więc liczy się tylko wąska
    const waska = (x: number, y: number): boolean =>
      [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1]
      ].some(([dx, dy]) => {
        const doBrzegu = (k: number): number => {
          let n = 0
          while (n < 9 && isWater(g.world.kind(x + dx! * k * (n + 1), y + dy! * k * (n + 1)))) n++
          return n
        }
        return (doBrzegu(1) + 1 + doBrzegu(-1)) * Math.hypot(dx!, dy!) < 5
      })
    const rzeka = (m: Misja | null): boolean =>
      !!m &&
      m.steps
        .flatMap(k => k.punkty ?? [])
        .map(q => [Math.floor(q.x), Math.floor(q.y)] as const)
        .some(([x, y]) => g.world.kind(x, y) === Terrain.RIVER && waska(x, y))
    let sprawdzone = 0
    for (const v of g.world.gen.villagesIn(-600, -600, 600, 600)) {
      if (sprawdzone === 6) break
      g.put(p, v.x, v.y)
      g.game.tick++
      const m = uloz(g.game, p, 'rejs')
      if (!rzeka(m)) continue
      sprawdzone++
      const boja = m!.steps[0]!.punkty![0]!
      const kolos: Statek = {
        id: g.world.newId(),
        type: 'soltysek',
        name: 'Kolos',
        color: '#fff',
        owner: p.id,
        x: boja.x,
        y: boja.y,
        angle: 0,
        v: 0,
        fuel: 1,
        sail: 0,
        helm: null
      }
      g.world.addStatek(kolos)
      ownStatek(armadaOf(g.game), kolos)
      getOn(g.game, p, kolos)
      expect(kolos.helm).toBe(p.id)
      for (let i = 0; i < 12; i++) {
        g.game.tick++
        expect(rzeka(uloz(g.game, p, 'rejs'))).toBe(false)
      }
      dropStatek(g.game, kolos)
    }
    expect(sprawdzone).toBe(6)
  }, 60_000)

  it('najwyżej trzy naraz, a zmyślony numer nic nie daje', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.goal = PO_STARCIE
    for (let i = 0; i < 60 && p.misje.filter(m => !m.offer).length < taskLimit(1); i++) {
      g.run(1)
      const m = p.misje.find(o => o.offer)
      if (m) g.game.act(p.id, {t: 'wez-misje', id: m.id})
    }
    g.run(4)
    const next = p.misje.find(m => m.offer)!
    expect(g.refusal(p, {t: 'wez-misje', id: next.id})).toMatch(/Masz już 3 misje.*10\. poziomu/)
    expect(g.refusal(p, {t: 'wez-misje', id: -5})).toMatch(/zajął/)
    expect(g.refusal(p, {t: 'misja-krok', id: next.id})).toMatch(/Nie masz/)
    expect(g.refusal(p, {t: 'wez-misje', id: 'x' as unknown as number})).toMatch(/liczba/)
    const taken = p.misje.find(m => !m.offer)!
    g.do(p, {t: 'porzuc-misje', id: taken.id})
    expect(p.misje).not.toContain(taken)
  })

  it('tego samego nie da się robić w kółko', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.misjeLog = ['garnek', 'poczta', 'krowa']
    for (let i = 0; i < 40; i++) {
      g.game.tick++
      p.misje = []
      expect(['garnek', 'poczta', 'krowa']).not.toContain(uloz(g.game, p)?.kind)
    }
  })

  it('bieg z tortem i spóźniony rosół kończą się źle, bez nagrody', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    const tort = uloz(g.game, p, 'tort')!
    p.misje = [tort]
    idzDo(g, p, tort.giver!, {stop: 2})
    g.do(p, {t: 'wez-misje', id: tort.id})
    idzDo(g, p, krokTeraz(tort)!.at!, {stop: 0.5})
    expect(g.events('misja').at(-1)![1]).toMatchObject({ok: false, money: 0})
    const rosol = uloz(g.game, p, 'rosol')!
    p.misje = [rosol]
    idzDo(g, p, rosol.giver!, {stop: 2})
    g.do(p, {t: 'wez-misje', id: rosol.id})
    const {money} = p
    g.run((rosol.until! - g.now) / 1000 + 3)
    expect(p.misje).not.toContain(rosol)
    expect(p.money).toBe(money)
  })

  it('zwierzę na sznurku obchodzi dom, a gdy nie ma którędy przyjść, staje przy graczu', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    const m = uloz(g.game, p, 'krowa')!
    delete m.offer
    m.step = m.steps.findIndex(k => k.co === 'prowadz')
    const k = m.steps[m.step]!
    const z = k.zwierz!
    k.at = {x: p.x + 500, y: p.y, r: 2}
    p.misje = [m]
    const naPolu = (x: number, y: number): boolean => podloga(g.game, x, y) === 1
    const dom = [...g.world.buildings.values()].find(b => naPolu(b.x - 2, b.y) && naPolu(b.x - 1, b.y) && naPolu(b.x + 3, b.y))!
    g.put(p, dom.x + 3.5, dom.y + 0.5)
    ;[z.x, z.y] = [dom.x - 1.5, dom.y + 0.5]
    for (let s = 0; s < 12; s++) {
      g.run(1)
      expect(podloga(g.game, Math.floor(z.x), Math.floor(z.y)), `${s} s`).not.toBe(0)
    }
    expect(distance(z.x, z.y, p.x, p.y)).toBeLessThan(2)

    // Zagroda bez furtki
    ;[z.x, z.y] = [dom.x - 1.5, dom.y + 0.5]
    const [cx, cy] = [Math.floor(z.x), Math.floor(z.y)]
    const blocked = g.world.blocked.bind(g.world)
    const plot = vi
      .spyOn(g.world, 'blocked')
      .mockImplementation((x, y) => (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === 1 ? true : blocked(x, y)))
    g.run(2)
    plot.mockRestore()
    expect(distance(z.x, z.y, p.x, p.y)).toBeLessThan(2.5)
  })

  it('misja zna nową nazwę wsi, gdy ktoś ją przemianuje w trakcie', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.stats.misje = 5
    const m = uloz(g.game, p, 'garnek')!
    const [town] = [...g.world.towns.values()]
    delete m.offer
    m.steps[0]!.text = msg('Zanieś garnek. Wieś: {wies}', {wies: town!.name})
    m.steps[0]!.nazwa = {co: 'wies', id: town!.id}
    p.misje = [m]
    town!.name = 'Nowe Kapcie'
    g.run(7)
    expect(m.steps[0]!.text).toMatchObject({p: {wies: 'Nowe Kapcie'}})
  })

  it('misje przeżywają restart, a zapis sprzed nich się wczytuje', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store)
    const p = g.join('ala')
    g.run(5)
    g.do(p, {t: 'wez-misje', id: p.misje[0]!.id})
    const saved = structuredClone(p.misje)
    const old = g.join('stary') as Partial<Player>
    delete old.misjeLog
    delete old.watki
    g.world.touch('gracz', old as Player)
    g.world.save()
    const again = new TestGame(store)
    expect([...again.world.players.values()].find(q => q.name === 'ala')!.misje).toEqual(saved)
    const back = [...again.world.players.values()].find(q => q.name === 'stary')!
    expect(back.misjeLog).toEqual([])
    expect(back.watki).toEqual({})
  })
})
