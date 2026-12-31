import {describe, expect, it} from 'vitest'
import {polaPod} from '../src/server/sim/autobusy.ts'
import {chasesOf} from '../src/server/sim/policja.ts'
import {relocate} from '../src/server/sim/trains.ts'
import {naPeronie, peronyAt, wezwaniaOf} from '../src/server/sim/tramwaje.ts'
import {reachOf} from '../src/server/sim/zasieg.ts'
import {trackLimits} from '../src/shared/balance.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {ozdobaType} from '../src/shared/catalog/ozdoby.ts'
import {ROADS, WALKWAYS} from '../src/shared/drogi.ts'
import {countDirs, type Dir, DX, DY, type Point, tileKey} from '../src/shared/geo.ts'
import {headTile, poseAt} from '../src/shared/motion.ts'
import {
  gotowe,
  kreska,
  naWysepce,
  odOsi,
  podPrad,
  przepuszczaPieszego,
  slepyKoniec,
  stajePrzyPrzystanku,
  swiatlo,
  tempoAt,
  type Uczestnik,
  ukladAt,
  ustepuje,
  type Wezwanie,
  Wezwania
} from '../src/shared/pierwszenstwo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {onTram, placeError} from '../src/shared/ozdoby.ts'
import {PRZEKROJE, swiatloDla, toSkrzyzowanie, type Zapis, zapisz} from '../src/shared/pasy.ts'
import {checkTrack} from '../src/shared/rail.ts'
import {naSrodek, planujPetle, planujTramwaj, planujZajezdnie, type PlanZajezdni, ZAJEZDNIA} from '../src/shared/tramwaj.ts'
import type {Auto, Ozdoba, Player, Station, Train} from '../src/server/types.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {dajMaterialy, TestGame} from './pomoc.ts'

const auto = (z: Dir, na: Dir = z, more: Partial<Uczestnik> = {}): Uczestnik => ({kto: 'auto', z, do: na, ...more})
const tram = (z: Dir, na: Dir = z, more: Partial<Uczestnik> = {}): Uczestnik => ({kto: 'tramwaj', z, do: na, ...more})

/** Ta sama para z obu stron: dokładnie jeden ustępuje */
function first(a: Uczestnik, b: Uczestnik): Uczestnik | null {
  const [x, y] = [ustepuje(a, b), ustepuje(b, a)]
  expect(x && y).toBe(false)
  return x ? b : y ? a : null
}

describe('pierwszeństwo', () => {
  it('na skrzyżowaniu równorzędnym tramwaj jedzie pierwszy, z której strony by nie nadjechał', () => {
    for (const side of [2, 6] as const) expect(first(auto(0), tram(side))).toMatchObject({kto: 'tramwaj'})
    // Auto z prawej wygrałoby z autem, ale nie z tramwajem
    expect(first(auto(0), auto(6))).toMatchObject({z: 6})
  })

  it('auto skręcające przez torowisko czeka na tramwaj z tyłu i z przeciwka', () => {
    expect(first(auto(0, 6), tram(0))).toMatchObject({kto: 'tramwaj'})
    expect(first(auto(0, 2), tram(0))).toMatchObject({kto: 'tramwaj'})
    expect(first(auto(0, 6), tram(4))).toMatchObject({kto: 'tramwaj'})
    expect(first(auto(0), tram(0))).toBeNull()
  })

  it('znaki i światła są ważniejsze od szyn', () => {
    expect(first(auto(0, 0, {znak: 'pierwszenstwo'}), tram(2, 2, {znak: 'ustap'}))).toMatchObject({kto: 'auto'})
    expect(first(auto(0, 0, {znak: 'pierwszenstwo'}), tram(0, 2, {znak: 'pierwszenstwo'}))).toMatchObject({kto: 'tramwaj'})
    expect(first(auto(0, 0, {swiatlo: 'zielone'}), tram(2, 2, {swiatlo: 'czerwone'}))).toMatchObject({kto: 'auto'})
    // Przy zielonym dla obu skręcający tramwaj przepuszcza jadących prosto, a jadący prosto jest pierwszy
    expect(first(auto(4, 4, {swiatlo: 'zielone'}), tram(0, 2, {swiatlo: 'zielone'}))).toMatchObject({kto: 'auto'})
    expect(first(auto(4, 2, {swiatlo: 'zielone'}), tram(0, 0, {swiatlo: 'zielone'}))).toMatchObject({kto: 'tramwaj'})
  })

  it('na rondo tramwaj wjeżdża po ustąpieniu, a zjeżdża z pierwszeństwem', () => {
    expect(first(tram(0, 0, {znak: 'ustap'}), auto(6, 6, {naRondzie: true}))).toMatchObject({kto: 'auto'})
    expect(first(tram(0, 0, {naRondzie: true}), auto(6, 6, {naRondzie: true}))).toMatchObject({kto: 'tramwaj'})
    expect(first(tram(0), auto(6, 6, {naRondzie: true}))).toMatchObject({kto: 'tramwaj'})
  })

  it('z pętli włącza się do ruchu', () => {
    expect(first(tram(0, 2, {zPetli: true}), auto(2))).toMatchObject({kto: 'auto'})
  })

  it('pieszego, który dopiero wchodzi na pasy, przepuszcza auto, ale nie tramwaj', () => {
    expect(przepuszczaPieszego('auto', 'wchodzi')).toBe(true)
    expect(przepuszczaPieszego('tramwaj', 'wchodzi')).toBe(false)
    expect(przepuszczaPieszego('tramwaj', 'na-pasach')).toBe(true)
  })

  it('przy przystanku bez wysepki auto czeka, aż wszyscy zejdą z jezdni', () => {
    expect(stajePrzyPrzystanku({wyspa: true, tramwaj: 'stoi', ludzie: true})).toBe('jedzie')
    expect(stajePrzyPrzystanku({wyspa: false, tramwaj: 'dojezdza', ludzie: false})).toBe('stoi')
    expect(stajePrzyPrzystanku({wyspa: false, tramwaj: 'stoi', ludzie: true})).toBe('stoi')
    expect(stajePrzyPrzystanku({wyspa: false, tramwaj: 'stoi', ludzie: false})).toBe('powoli')
    expect(stajePrzyPrzystanku({wyspa: false, tramwaj: 'jedzie', ludzie: false})).toBe('jedzie')
  })
})

const CYKL = 15_000

describe('światła', () => {
  const [x, y] = [10, 20]
  /** Chwila, w której jadący w stronę 0 mają takie światło */
  const moment = (color: string): number => {
    for (let t = 1e12; t < 1e12 + CYKL; t += 50) if (swiatloDla(x, y, 0, t) === color && swiatloDla(x, y, 0, t - 50) !== color) return t
    throw new Error(color)
  }
  const call = (od: number, more: Partial<Wezwanie> = {}): Wezwanie => ({kto: 1, d: 0, skret: false, od, do: null, ostatnio: od, ...more})

  it('nigdy nie świecą na zielono w obie strony naraz, także gdy wtrąci się tramwaj', () => {
    for (let od = 1e12; od < 1e12 + CYKL; od += 700)
      for (const skret of [false, true])
        for (let t = od; t < od + 30_000; t += 100) {
          const w = call(od, {skret, do: od + 6000})
          const [a, b] = [swiatlo(x, y, 0, t, w), swiatlo(x, y, 2, t, w)]
          expect(a !== 'czerwone' && b !== 'czerwone').toBe(false)
          if (skret && kreska(x, y, 0, t, w) === 'jedz' && t < od + 6000) expect([a, b]).toEqual(['czerwone', 'czerwone'])
        }
  })

  it('tramwaj skraca sobie czekanie z pół minuty do dwóch sekund', () => {
    const od = moment('czerwone')
    expect(gotowe(call(od), x, y) - od).toBeLessThan(2000)
    expect(kreska(x, y, 0, od + 100, call(od))).toBe('stoj')
    expect(kreska(x, y, 0, od + 1800, call(od))).toBe('jedz')
    const zielone = moment('zielone')
    expect(gotowe(call(zielone), x, y)).toBe(zielone)
    // Zielone czeka, aż tramwaj zjedzie, choćby plan mówił co innego
    expect(swiatlo(x, y, 0, zielone + 9000, call(zielone))).toBe('zielone')
  })

  it('tramwaj, który utknął, w końcu oddaje skrzyżowanie innym', () => {
    const all = new Wezwania()
    let t = moment('czerwone')
    const end = t + 40_000
    let free = 0
    for (; t < end; t += 100) {
      all.prosi(x, y, 7, 0, 0, t)
      if (!all.at(x, y, t)) free++
    }
    expect(free).toBeGreaterThan(20)
  })
})

/** Płaska łąka z ulicami położonymi wprost na mapie */
interface Miasto {
  g: TestGame
  p: Player
  x: number
  y: number
  street(from: Point, to: Point): void
}
function miasto(size = 34): Miasto {
  const g = new TestGame()
  const p = g.join('motorniczy')
  p.level = 20
  p.money = 5e6
  const w = g.world
  const empty = (x0: number, y0: number): boolean => {
    for (let x = x0; x < x0 + size; x++)
      for (let y = y0; y < y0 + size; y++) if (!isBuildable(w.kind(x, y)) || w.blocked(x, y) || w.road(x, y) || w.townAt(x, y)) return false
    return true
  }
  for (let r = 0; r < 60; r++)
    for (let i = -r; i <= r; i++)
      for (const [a, b] of [
        [i, -r],
        [i, r],
        [-r, i],
        [r, i]
      ] as const) {
        const [x, y] = [a * 12, b * 12]
        if (!empty(x, y)) continue
        g.put(p, x + size / 2, y + size / 2)
        const street = (from: Point, to: Point): void => {
          const d = ([0, 2, 4, 6] as const).find(k => Math.sign(to.x - from.x) === DX[k] && Math.sign(to.y - from.y) === DY[k])!
          for (let {x: qx, y: qy} = from; qx !== to.x || qy !== to.y; qx += DX[d], qy += DY[d]) {
            w.link('road', x + qx, y + qy, d)
            w.setTile('surface', x + qx, y + qy, 4)
            w.setTile('surface', x + qx + DX[d], y + qy + DY[d], 4)
          }
        }
        return {g, p, x, y, street}
      }
  throw new Error('Nie ma łąki')
}

const lay = (m: Miasto, tory: readonly Point[][]): void => {
  for (const path of tory) m.g.do(m.p, {t: 'tor', layer: 'tram', path: path.map(q => [q.x, q.y])})
}
const at = (m: Miasto, x: number, y: number): Point => ({x: m.x + x, y: m.y + y})
const plan = (m: Miasto, from: Point, to: Point, para = true): Point[][] =>
  planujTramwaj(m.g.world, from, to, trackLimits(m.p.level), para)!.tory.map(t => t.path)
const stop = (m: Miasto, x: number, y: number): Station =>
  m.g.world.stations.get(m.g.do(m.p, {t: 'stacja', layer: 'tram', ...at(m, x, y)}).id!)!

describe('tory w ulicy', () => {
  it('trzymają się jezdni i skręcają na skrzyżowaniu, a nie przez podwórko', () => {
    const m = miasto()
    m.street({x: 2, y: 10}, {x: 30, y: 10})
    m.street({x: 20, y: 10}, {x: 20, y: 30})
    const [path] = plan(m, at(m, 3, 10), at(m, 20, 28), false)
    expect(path!.every(q => m.g.world.road(q.x, q.y))).toBe(true)
    expect(path!.length).toBe(17 + 18 + 1)
    lay(m, [path!])
    expect(ukladAt(m.g.world, m.x + 10, m.y + 10)).toBe('jezdnia')
  })

  it('kładą się parą: drugi tor obok, z przejazdami przy ślepych końcach', () => {
    const m = miasto()
    // Szeroka ulica: dwa pola jezdni obok siebie
    for (const y of [10, 11]) m.street({x: 2, y}, {x: 30, y})
    const tory = plan(m, at(m, 4, 11), at(m, 28, 11))
    expect(tory).toHaveLength(4)
    expect(tory[1]!.every(q => q.y === m.y + 10)).toBe(true)
    lay(m, tory)
    const w = m.g.world
    expect(m.g.game.network.component('tram', m.x + 4, m.y + 10)).toBe(m.g.game.network.component('tram', m.x + 4, m.y + 11))
    // Ruch prawostronny: na wschód dolnym torem, na zachód górnym
    expect(podPrad(w, m.x + 15, m.y + 11, 2)).toBe(false)
    expect(podPrad(w, m.x + 15, m.y + 11, 6)).toBe(true)
    expect(podPrad(w, m.x + 15, m.y + 10, 6)).toBe(false)
    // Dalszy ciąg nie zamienia torów miejscami, z której strony by go nie ciągnąć
    for (const [from, to] of [
      [at(m, 4, 11), at(m, 1, 11)],
      [at(m, 4, 10), at(m, 1, 10)]
    ] as const) {
      const more = plan(m, from, to)
      expect(new Set(more.slice(0, 2).map(t => t[0]!.y))).toEqual(new Set([m.y + 10, m.y + 11]))
    }
  })

  it('para zakręca razem, a tory się nie dotykają', () => {
    const m = miasto()
    for (const turn of [8, 26]) {
      const [a, b] = plan(m, at(m, 5, 17), at(m, 24, turn))
      const mine = new Set(a!.map(q => tileKey(q.x, q.y)))
      expect(b!.some(q => mine.has(tileKey(q.x, q.y)))).toBe(false)
      expect(checkTrack(m.g.world, 'tram', b!, trackLimits(20)).error).toBeNull()
    }
  })

  it('w wąskiej ulicy między domami zostaje jeden tor i gra to mówi', () => {
    const m = miasto()
    m.street({x: 2, y: 10}, {x: 30, y: 10})
    const w = m.g.world
    for (let x = 0; x < 34; x++) for (const y of [9, 11]) w.occupied.set(tileKey(m.x + x, m.y + y), -1)
    const out = planujTramwaj(w, at(m, 4, 10), at(m, 28, 10), trackLimits(20), true)!
    expect(out.ciasno).toBe(true)
    expect(out.tory).toHaveLength(1)
  })

  it('ulicę da się położyć na gotowym torowisku i zerwać spod niego', () => {
    const m = miasto()
    const [path] = plan(m, at(m, 4, 10), at(m, 24, 10), false)
    m.g.do(m.p, {t: 'tor', layer: 'tram', path: path!.map(q => [q.x, q.y]), bed: 2})
    const w = m.g.world
    expect(w.surface(m.x + 10, m.y + 10)).toBe(2)
    const road = Array.from({length: 12}, (_, i): [number, number] => [m.x + 8 + i, m.y + 10])
    m.g.do(m.p, {t: 'droga', path: road, kind: 4})
    expect(ukladAt(w, m.x + 12, m.y + 10)).toBe('jezdnia')
    expect(w.surface(m.x + 12, m.y + 10)).toBe(4)
    expect(w.tram(m.x + 12, m.y + 10)).not.toBe(0)
    m.g.do(m.p, {t: 'zburz-droge', tiles: road})
    expect(ukladAt(w, m.x + 12, m.y + 10)).toBe('wydzielone')
  })

  it('pętla łączy oba tory i da się nią zawrócić', () => {
    const m = miasto()
    lay(m, plan(m, at(m, 4, 14), at(m, 20, 14)))
    const loop = planujPetle(m.g.world, at(m, 20, 14), trackLimits(20))
    if (!('path' in loop)) throw new Error(String(loop.error))
    lay(m, [loop.path])
    const route = m.g.game.network.route('tram', at(m, 18, 14), 2, at(m, 18, 13), false)
    expect(route!.length).toBeLessThan(18)
  })

  it('na ulicy bez torów przystanek przychodzi z trzema polami szyn w jezdni', () => {
    const m = miasto()
    m.street({x: 2, y: 10}, {x: 30, y: 10})
    const s = stop(m, 15, 10)
    expect(s.waski).toBe(true)
    expect([14, 15, 16].map(x => ukladAt(m.g.world, m.x + x, m.y + 10))).toEqual(['jezdnia', 'jezdnia', 'jezdnia'])
    expect(m.g.world.tram(m.x + 13, m.y + 10)).toBe(0)
    // A na polu ten sam przystanek staje obok toru, tak jak kolejowy
    expect(stop(m, 15, 20).waski).toBeUndefined()
  })

  it('przystanek w ulicy nie potrzebuje wolnego pola i obsługuje oba tory', () => {
    const m = miasto()
    for (const y of [10, 11]) m.street({x: 2, y}, {x: 30, y})
    lay(m, plan(m, at(m, 4, 11), at(m, 28, 11)))
    const w = m.g.world
    for (let x = 0; x < 34; x++) for (const y of [9, 12]) w.occupied.set(tileKey(m.x + x, m.y + y), -1)
    const s = stop(m, 15, 11)
    expect(s.waski).toBe(true)
    expect(s.side).toBe(4)
    expect(peronyAt(m.g.game, s)).toEqual([expect.objectContaining(at(m, 15, 11)), at(m, 15, 10)])
    expect(m.g.refusal(m.p, {t: 'stacja', layer: 'tram', ...at(m, 15, 10)})).toContain('oba tory')
  })
})

/** Linia z dwoma przystankami i tramwajem z motorniczym */
function linia(para: boolean, type = 'lodz-5n'): Miasto & {a: Station; b: Station; t: Train} {
  const m = miasto()
  const rows = para ? [15, 16] : [16]
  for (const y of rows) m.street({x: 1, y}, {x: 32, y})
  lay(m, plan(m, at(m, 2, 16), at(m, 31, 16), para))
  const [a, b] = [stop(m, 3, 16), stop(m, 30, 16)]
  m.g.put(m.p, a.x, a.y + 1)
  const id = m.g.do(m.p, {t: 'kup-pociag', vehicle: type, station: a.id}).id!
  const t = m.g.world.trains.get(id)!
  m.g.do(m.p, {t: 'zatrudnij', train: id, stops: [a.id, b.id]})
  return {...m, a, b, t}
}

describe('jazda w ulicy', () => {
  it('po parze torów motorniczy jeździ prawą stroną w obie strony', () => {
    const m = linia(true)
    const rows = {tam: new Set<number>(), nazad: new Set<number>()}
    let seen = 0
    m.g.run(120, () => {
      const d = m.t.motion.dirs[m.t.motion.seg]
      const head = headTile(m.t.motion)
      if (m.t.motion.v < 1 || head.x < m.x + 12 || head.x > m.x + 21 || (d !== 2 && d !== 6)) return
      rows[d === 2 ? 'tam' : 'nazad'].add(head.y - m.y)
      seen++
    })
    expect(seen).toBeGreaterThan(20)
    expect([...rows.tam]).toEqual([16])
    expect([...rows.nazad]).toEqual([15])
  })

  it('w jezdni jedzie wolniej niż po wydzielonym torowisku', () => {
    const m = miasto()
    m.street({x: 1, y: 16}, {x: 32, y: 16})
    lay(m, plan(m, at(m, 2, 16), at(m, 31, 16), false))
    lay(m, plan(m, at(m, 2, 22), at(m, 31, 22), false))
    const w = m.g.world
    expect(tempoAt(w, m.x + 10, m.y + 16, 2, 2)).toBeLessThan(4)
    expect(tempoAt(w, m.x + 10, m.y + 22, 2, 2)).toBe(Infinity)
    // Środek alei z torowiskiem też jest tylko dla tramwaju, chociaż droga niby na nim leży
    const aleja = PRZEKROJE.find(p => p.srodek === 'torowisko')!
    w.setPasy(m.x + 10, m.y + 16, zapisz({rola: 'prosta', przekroj: aleja, dir: 2, kol: 1}))
    expect(ukladAt(w, m.x + 10, m.y + 16)).toBe('wydzielone')
  })

  /** Auto gracza na środku torów przed jadącym tramwajem */
  function zator(): ReturnType<typeof linia> & {auto: number; driver: Player} {
    const m = linia(false)
    m.g.run(6)
    const driver = m.g.join('kierowca')
    m.g.put(driver, m.x + 20, m.y + 18)
    driver.money = 1000
    const a: Auto = {
      id: m.g.world.newId(),
      type: 'maluch',
      color: '#3f7fb5',
      plate: 'LD 5N',
      owner: driver.id,
      x: m.x + 20.5,
      y: m.y + 16.5,
      angle: 0,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    m.g.world.addAuto(a)
    return {...m, auto: a.id, driver}
  }

  it('zaparkowane auto zatrzymuje tramwaj tylko na chwilę, a właściciel płaci', () => {
    const m = zator()
    const fleet = m.g.world.autos
    const stood = m.g.run(30, () => m.t.motion.v === 0 && m.t.status === 'postoj')
    expect(stood).toBe(true)
    expect(Math.abs(fleet.get(m.auto)!.y - m.y - 16.5)).toBeLessThan(0.3)
    expect(m.g.run(60, () => headTile(m.t.motion).x > m.x + 24)).toBe(true)
    expect(Math.abs(fleet.get(m.auto)!.y - m.y - 16.5)).toBeGreaterThan(0.36)
    expect(m.driver.money).toBeLessThan(1000)
    expect(m.g.events('efekt').some(([, e]) => e.t === 'rozjechany')).toBe(false)
    expect(m.g.events('efekt').some(([, e]) => e.t === 'trabi')).toBe(true)
  })

  it('krowa staje też na szynach tramwaju: ten hamuje, dzwoni, aż zejdzie, i jedzie dalej', () => {
    const m = linia(false)
    m.g.run(6)
    const psotnik = m.g.join('psotnik')
    psotnik.money = 1000
    m.g.put(psotnik, m.x + 20, m.y + 18)
    m.g.do(psotnik, {t: 'krowa', x: m.x + 20, y: m.y + 16})
    const cow = (): boolean => m.g.world.obstacles.has(tileKey(m.x + 20, m.y + 16))
    expect(cow()).toBe(true)
    // Maszynista ma ją z daleka na oku, więc nie wjeżdża w nią, tylko staje i dzwoni
    expect(m.g.run(30, () => !cow())).toBe(true)
    expect(m.t.status).not.toBe('zderzenie')
    expect(m.g.events('efekt').some(([, e]) => e.t === 'wylamany' && e.how === 'zeszla')).toBe(true)
    expect(m.g.run(60, () => headTile(m.t.motion).x > m.x + 24)).toBe(true)
    // A na zwykłej łące nadal nie stanie
    expect(m.g.refusal(psotnik, {t: 'krowa', x: m.x + 20, y: m.y + 19})).toContain('na torach')
  })

  it('autobus zostawiony w poprzek torów laweta odstawia na ulicę bez szyn, a tramwaj jedzie dalej', () => {
    const m = linia(false)
    m.street({x: 14, y: 4}, {x: 14, y: 30})
    const gosc = m.g.join('gosc')
    Object.assign(gosc, {level: 20, money: 50_000})
    m.g.put(gosc, m.x + 14, m.y + 22)
    const przystanek = m.g.do(gosc, {t: 'stacja', layer: 'bus', ...at(m, 14, 22)}).id!
    const bus = m.g.world.trains.get(m.g.do(gosc, {t: 'kup-pociag', vehicle: 'ikarus-280', station: przystanek}).id!)!
    const y = (): number => poseAt(bus.motion).y - m.y
    m.g.put(gosc, m.x + 14, Math.floor(y() + m.y))
    m.g.do(gosc, {t: 'wsiadz', train: bus.id})
    if (Math.sin(poseAt(bus.motion).angle) > 0) m.g.do(gosc, {t: 'zawroc'})
    m.g.game.drive(gosc.id, {throttle: 1, steer: 0})
    expect(m.g.run(40, () => y() < 18.2)).toBe(true)
    m.g.game.drive(gosc.id, {throttle: -1, steer: 0})
    expect(m.g.run(10, () => !bus.motion.v)).toBe(true)
    m.g.do(gosc, {t: 'wysiadz'})
    const tory = (): boolean => polaPod(bus).some(q => m.g.world.tram(q.x, q.y) !== 0)
    expect(tory()).toBe(true)
    expect(m.g.run(120, () => !tory())).toBe(true)
    expect(polaPod(bus).every(q => m.g.world.road(q.x, q.y))).toBe(true)
    expect(m.g.sent.some(s => s.to === `gracz:${gosc.id}` && s.event[0] === 'dymek' && say(s.event[1].text).includes('laweta'))).toBe(true)
    const [a, b] = [headTile(m.t.motion).x < m.x + 14, () => headTile(m.t.motion).x < m.x + 14]
    expect(m.g.run(60, () => b() !== a)).toBe(true)
  })

  it('kto wjedzie tramwajowi przed czoło, wychodzi z tego cały, ale szuka go policja', () => {
    const m = zator()
    const a = m.g.world.autos.get(m.auto)!
    m.g.world.removeAuto(a)
    expect(m.g.run(60, () => m.t.motion.v > 2 && m.t.motion.dirs[m.t.motion.seg] === 2 && headTile(m.t.motion).x < m.x + 24)).toBe(true)
    const head = headTile(m.t.motion)
    // Tuż przed czołem: z daleka tramwaj spokojnie by wyhamował i nie byłoby o co się gniewać
    Object.assign(a, {x: poseAt(m.t.motion).x + 0.8, driver: {kind: 'gracz', id: m.driver.id}})
    m.driver.auto = a.id
    m.g.world.addAuto(a)
    m.g.run(3)
    expect([...(chasesOf(m.g.game).get(m.driver.id)?.crimes ?? [])]).toContain('wymuszenie')
    expect(m.g.events('efekt').some(([, e]) => e.t === 'rozjechany')).toBe(false)
    // Tramwaj jedzie dalej, a nie stoi do wieczora
    expect(m.g.run(40, () => headTile(m.t.motion).x > head.x + 3)).toBe(true)
  })

  it('na skrzyżowaniu ze światłami staje na kresce i sam sobie skraca czekanie', () => {
    const m = linia(false)
    m.street({x: 18, y: 6}, {x: 18, y: 28})
    const w = m.g.world
    const town = [...w.towns.values()][0]!
    town.population = 3000
    const real = w.townAt.bind(w)
    w.townAt = (x, y) => (Math.abs(x - m.x - 18) < 6 && Math.abs(y - m.y - 16) < 6 ? town : real(x, y))
    let waited = 0
    let called = false
    let through = 0
    m.g.run(150, () => {
      if (m.t.status === 'czerwone') waited++
      if (wezwaniaOf(m.g.game).size) called = true
      if (headTile(m.t.motion).x === m.x + 18) through++
    })
    expect(called).toBe(true)
    expect(through).toBeGreaterThan(5)
    // Przez dwie i pół minuty postoje na czerwonym to kilka sekund
    expect(waited).toBeLessThan(100)
  })

  it('między przystankami jednego miasta jeżdżą pasażerowie i płacą mało, ale jest ich dużo', () => {
    const m = linia(true)
    const w = m.g.world
    const town = [...w.towns.values()][0]!
    town.population = 4000
    m.a.town = m.b.town = town.id
    for (const at of [m.a, m.b])
      w.addBuilding({
        id: w.newId(),
        type: 'blok',
        x: at.x,
        y: at.y + 5,
        turn: 0,
        town: town.id,
        owner: m.p.id,
        stock: {},
        staff: 1,
        people: 200
      })
    m.g.run(120)
    expect(m.t.earned).toBeGreaterThan(50)
    expect(Object.keys(m.a.waiting).map(Number)).toContain(m.b.id)
  })
})

/** Motorniczy przejeżdża kurs na sucho, zanim go przyjmie: ma widzieć te same tory i perony, po których potem jeździ */
describe('gotowe elementy', () => {
  const zajezdnia = (m: Miasto, end: Point): PlanZajezdni => {
    const found = planujZajezdnie(m.g.world, end, trackLimits(20))
    if ('error' in found) throw new Error(String(found.error))
    dajMaterialy(m.g, m.p, ZAJEZDNIA)
    m.g.do(m.p, {t: 'budynek', type: ZAJEZDNIA, x: found.x, y: found.y, turn: found.turn})
    const before = m.p.money
    lay(m, found.tory)
    expect(before - m.p.money).toBe(found.cost)
    return found
  }

  it('zajezdnia staje za końcem toru w każdą stronę świata, a tory wchodzą jej do bram', () => {
    for (const d of [0, 2, 4, 6] as const) {
      const m = miasto()
      const mid = at(m, 17, 17)
      const end = {x: mid.x + DX[d] * 3, y: mid.y + DY[d] * 3}
      lay(m, [Array.from({length: 7}, (_, i) => ({x: end.x - DX[d] * (6 - i), y: end.y - DY[d] * (6 - i)}))])
      const {tory, x, y, turn} = zajezdnia(m, end)
      const cells = cellsOf(buildingType(ZAJEZDNIA), turn).map(c => ({...c, x: x + c.x, y: y + c.y}))
      const inside = cells.filter(c => m.g.world.tram(c.x, c.y))
      expect(inside).toHaveLength(12)
      expect(inside.every(c => !c.solid)).toBe(true)
      expect(tory).toHaveLength(3)
    }
  })

  it('tramwaj wjeżdża z linii do zajezdni, a z pary torów trafia do niej z obu', () => {
    const m = miasto(40)
    lay(m, plan(m, at(m, 3, 16), at(m, 20, 16)))
    const end = [at(m, 20, 16), at(m, 20, 15), at(m, 20, 17)].find(p => slepyKoniec(m.g.world.tram(p.x, p.y)) === 2)!
    const {tory} = zajezdnia(m, end)
    expect(tory).toHaveLength(4)
    const {network} = m.g.game
    for (const y of [15, 16, 17]) {
      if (!m.g.world.tram(m.x + 5, m.y + y)) continue
      for (const lane of tory.slice(0, 3)) expect(network.route('tram', at(m, 5, y), 2, lane.at(-1)!, false), `tor ${y}`).not.toBeNull()
    }
  })

  it('zajezdnia mówi, czego jej brakuje: ślepego końca, prostego kawałka albo placu', () => {
    const m = miasto()
    lay(m, [Array.from({length: 7}, (_, i) => at(m, 10 + i, 16))])
    lay(m, [Array.from({length: 5}, (_, i) => at(m, 10 + i, 26 + Math.max(0, i - 2)))])
    const skos = at(m, 14, 28)
    for (const plan of [planujZajezdnie, planujPetle])
      expect(plan(m.g.world, skos, trackLimits(20))).toMatchObject({error: expect.stringContaining('na skos')})
    expect(planujZajezdnie(m.g.world, at(m, 13, 16), trackLimits(20))).toMatchObject({error: expect.stringContaining('ślepy koniec')})
    m.street({x: 20, y: 5}, {x: 20, y: 25})
    expect(planujZajezdnie(m.g.world, at(m, 16, 16), trackLimits(20))).toMatchObject({error: expect.stringContaining('pięć na pięć')})
  })

  it('torowisko obok ulicy biegnie wzdłuż jezdni, przecina boczne na wprost i daje się rozpędzić', () => {
    const m = miasto()
    m.street({x: 1, y: 16}, {x: 32, y: 16})
    m.street({x: 15, y: 8}, {x: 15, y: 16})
    const {tory: plan, ciasno} = planujTramwaj(m.g.world, at(m, 3, 15), at(m, 30, 15), trackLimits(20), true, true)!
    const tory = plan.map(t => t.path)
    expect(ciasno).toBe(false)
    lay(m, tory)
    const uklady = Array.from({length: 26}, (_, i) => ukladAt(m.g.world, m.x + 4 + i, m.y + 15))
    expect(uklady.filter(u => u === 'jezdnia')).toEqual([])
    expect(uklady.filter(u => u === 'przejazd')).toHaveLength(1)
    // Drugi tor nie wchodzi w jezdnię, tylko odsuwa się od niej
    expect(m.g.world.tram(m.x + 10, m.y + 14)).not.toBe(0)
    expect(m.g.world.tram(m.x + 10, m.y + 16)).toBe(0)
  })

  it('przystanek w alei jest wysepką, a przy zwykłej ulicy nie', () => {
    const m = miasto()
    const w = m.g.world
    const aleja = PRZEKROJE.find(p => p.key === '2+t+2')!
    for (const [kol, y] of [15, 16, 17].entries()) {
      m.street({x: 2, y}, {x: 30, y})
      for (let x = 2; x <= 30; x++) w.setPasy(m.x + x, m.y + y, zapisz({rola: 'prosta', przekroj: aleja, dir: 2, kol}))
    }
    lay(m, [Array.from({length: 26}, (_, i) => at(m, 3 + i, 16))])
    const s = stop(m, 12, 16)
    expect(ukladAt(w, s.x, s.y)).toBe('wydzielone')
    expect(naWysepce(w, s)).toBe(true)
    m.street({x: 2, y: 25}, {x: 30, y: 25})
    expect(naWysepce(w, stop(m, 12, 25))).toBe(false)
  })
})

describe.each(['2+t+2', '4+t+4', '2+tt+2', '4+tt+4'])('aleja z torowiskiem %s', key => {
  const aleja = PRZEKROJE.find(p => p.key === key)!
  const dwa = key.includes('tt')
  /** Pola, na których leżą tory, licząc od góry alei */
  const srodek = dwa ? [aleja.wide / 2 - 1, aleja.wide / 2] : [(aleja.wide - 1) / 2]

  /** Aleja w prawo i za łukiem w dół; pola leżą tak, jak układa je narzędzie drogowe */
  function zakret(): Miasto {
    const m = miasto()
    const w = m.g.world
    const n = aleja.wide + aleja.luk
    const [x, y] = [18, 10]
    const pole = (px: number, py: number, d: Dir, zapis: Zapis): void => {
      w.setTile('surface', m.x + px, m.y + py, 4)
      w.link('road', m.x + px, m.y + py, d)
      w.setPasy(m.x + px, m.y + py, zapisz(zapis))
    }
    for (let kol = 0; kol < aleja.wide; kol++) {
      for (let i = 2; i < x; i++) pole(i, y + kol, 2, {rola: 'prosta', przekroj: aleja, dir: 2, kol})
      for (let i = y + n; i < 30; i++) pole(x + n - 1 - kol, i, 4, {rola: 'prosta', przekroj: aleja, dir: 4, kol})
    }
    for (let dx = 0; dx < n; dx++)
      for (let dy = 0; dy < n; dy++) pole(x + dx, y + dy, dx < n - 1 ? 2 : 4, {rola: 'luk', przekroj: aleja, dir: 2, prawo: true, dx, dy})
    return m
  }

  it('tor idzie środkiem także przez łuk i nigdzie nie wchodzi na pasy', () => {
    const m = zakret()
    const w = m.g.world
    const n = aleja.wide + aleja.luk
    const {tory: plan, ciasno} = planujTramwaj(w, at(m, 3, 10 + srodek[0]!), at(m, 18 + n - 1 - srodek[0]!, 28), trackLimits(20), true)!
    const tory = plan.map(t => t.path)
    expect(ciasno).toBe(!dwa)
    if (!dwa) expect(tory).toHaveLength(1)
    lay(m, tory)
    for (const path of tory) {
      expect(path.map(p => ukladAt(w, p.x, p.y)).filter(u => u !== 'wydzielone')).toEqual([])
      expect(path.every(p => odOsi(w, p.x, p.y)! < 0.5)).toBe(true)
    }
    if (!dwa) return
    // Każdy tor ma swój kierunek, a jedzie się prawym
    const [gora, dol] = srodek.map(kol => at(m, 8, 10 + kol))
    expect(podPrad(w, dol!.x, dol!.y, 2)).toBe(false)
    expect(podPrad(w, gora!.x, gora!.y, 2)).toBe(true)
    expect(podPrad(w, gora!.x, gora!.y, 6)).toBe(false)
  })

  it('tramwaj jeździ nią w kółko, a na przystanku ludzie stoją na wysepce', () => {
    const m = zakret()
    const w = m.g.world
    const n = aleja.wide + aleja.luk
    lay(m, plan(m, at(m, 3, 10 + srodek[0]!), at(m, 18 + n - 1 - srodek[0]!, 28), true))
    const [a, b] = [stop(m, 8, 10 + srodek.at(-1)!), stop(m, 18 + n - 1 - srodek[0]!, 24)]
    for (const s of [a, b]) expect(naWysepce(w, s)).toBe(true)
    // Przy dwóch torach wysepka jest po obu stronach, a przy jednym jedna
    for (const s of [a, b]) expect(peronyAt(m.g.game, s)).toHaveLength(dwa ? 2 : 1)
    m.g.put(m.p, a.x, a.y)
    const t = w.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: 'lodz-5n', station: a.id}).id!)!
    m.g.do(m.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})
    const byl = new Set<number>()
    m.g.run(180, () => {
      expect(['wykolejony', 'brak-trasy']).not.toContain(t.status)
      if (t.status === 'stacja') for (const s of [a, b]) if (naPeronie(m.g.game, s, headTile(t.motion))) byl.add(s.id)
      return byl.size === 2 && t.motion.v > 1 && t.motion.dirs[t.motion.seg] === 0
    })
    expect(byl.size).toBe(2)
  })

  it('wskazany pas alei znaczy jej środek, a zwykła ulica zostaje sobą', () => {
    const m = zakret()
    for (let kol = 0; kol < aleja.wide; kol++)
      expect(naSrodek(m.g.world, at(m, 8, 10 + kol))).toEqual(at(m, 8, 10 + (kol < aleja.wide / 2 ? srodek[0]! : srodek.at(-1)!)))
    m.street({x: 2, y: 25}, {x: 12, y: 25})
    expect(naSrodek(m.g.world, at(m, 8, 25))).toEqual(at(m, 8, 25))
  })
})

describe('tramwaj i chodnik', () => {
  const chodnik = (m: Miasto, from: Point, to: Point): void => {
    m.g.put(m.p, m.x + (from.x + to.x) / 2, m.y + (from.y + to.y) / 2)
    const n = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y))
    const path = Array.from({length: n + 1}, (_, i): [number, number] => [
      m.x + from.x + Math.sign(to.x - from.x) * i,
      m.y + from.y + Math.sign(to.y - from.y) * i
    ])
    m.g.do(m.p, {t: 'droga', path, kind: ROADS.indexOf(WALKWAYS[0]!)})
  }

  it('tor woli jezdnię, a chodnik zostawia pieszym', () => {
    const m = miasto()
    m.street({x: 2, y: 10}, {x: 30, y: 10})
    chodnik(m, {x: 2, y: 13}, {x: 30, y: 13})
    chodnik(m, {x: 2, y: 13}, {x: 2, y: 11})
    chodnik(m, {x: 30, y: 13}, {x: 30, y: 11})
    const [path] = plan(m, at(m, 3, 10), at(m, 29, 10), false)
    expect(path!.every(p => p.y === m.y + 10)).toBe(true)
  })

  it('chodnik, który dochodzi do ulicy, nie robi z niej skrzyżowania, a przystanek staje po jego stronie', () => {
    const m = miasto()
    m.street({x: 2, y: 10}, {x: 30, y: 10})
    for (const x of [15, 22]) chodnik(m, {x, y: 11}, {x, y: 15})
    chodnik(m, {x: 15, y: 11}, {x: 15, y: 10})
    chodnik(m, {x: 10, y: 9}, {x: 20, y: 9})
    expect(countDirs(m.g.world.road(m.x + 15, m.y + 10))).toBe(3)
    expect(toSkrzyzowanie(m.g.world, m.x + 15, m.y + 10)).toBe(false)
    lay(m, plan(m, at(m, 3, 10), at(m, 29, 10), false))
    expect(stop(m, 15, 10)).toMatchObject({waski: true, axis: 2})
    // Peron nie zabiera pola chodnika, więc ludzie dalej tędy chodzą
    expect(m.g.world.blocked(m.x + 15, m.y + 9)).toBe(false)
    expect(stop(m, 22, 10)).toMatchObject({waski: true, side: 4})
  })

  it('na szynach nie stanie ani lampa, ani ławka, także w deptaku', () => {
    const m = miasto()
    chodnik(m, {x: 2, y: 10}, {x: 30, y: 10})
    lay(m, [Array.from({length: 20}, (_, i) => at(m, 5 + i, 10))])
    const at0 = {x: m.x + 10.5, y: m.y + 10.5}
    expect(onTram(m.g.world, at0.x, at0.y)).toBe(true)
    expect(onTram(m.g.world, at0.x, at0.y + 0.375)).toBe(false)
    const lampa = ozdobaType('latarnia')
    expect(placeError(m.g.world, m.p.id, lampa, at0.x, at0.y)).toContain('Tędy jeździ pociąg')
    // Co stało na trasie nowego toru, znika, a co przy krawędzi, zostaje
    const second = miasto()
    chodnik(second, {x: 2, y: 10}, {x: 30, y: 10})
    const w = second.g.world
    for (const dy of [0, 0.375])
      w.addOzdoba({id: w.newId(), type: 'latarnia', x: second.x + 10.5, y: second.y + 10.5 + dy, turn: 0, owner: second.p.id} as Ozdoba)
    lay(second, [Array.from({length: 20}, (_, i) => at(second, 5 + i, 10))])
    expect([...w.ozdoby.values()].map(o => o.y - second.y)).toEqual([10.875])
  })
})

describe('zatrudnianie motorniczego', () => {
  const buy = (m: Miasto, s: Station): Train => {
    m.g.put(m.p, s.x, s.y + 1)
    return m.g.world.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: 'lodz-5n', station: s.id}).id!)!
  }
  const hire = (m: Miasto, t: Train, stops: Station[]): void => void m.g.do(m.p, {t: 'zatrudnij', train: t.id, stops: stops.map(s => s.id)})
  /** Ile razy każdy tramwaj stanął na każdym przystanku kursu */
  const visits = (m: Miasto, trams: Train[], stops: Station[], seconds: number): number[][] => {
    const seen = trams.map(() => stops.map(() => 0))
    const last = trams.map(() => -1)
    m.g.run(seconds, () => {
      for (const [i, t] of trams.entries()) {
        expect(['wykolejony', 'brak-trasy', 'brak-pradu']).not.toContain(t.status)
        const at = t.status === 'stacja' ? stops.findIndex(s => naPeronie(m.g.game, s, headTile(t.motion))) : -1
        if (at >= 0 && at !== last[i]) seen[i]![(last[i] = at)]!++
      }
    })
    return seen
  }

  it('przyjmuje kurs z pętlą, zawracaniem na końcówce i przystankiem po każdej stronie jezdni', () => {
    const m = miasto()
    for (const y of [15, 16]) m.street({x: 1, y}, {x: 24, y})
    lay(m, plan(m, at(m, 2, 16), at(m, 24, 16)))
    const loop = planujPetle(m.g.world, at(m, 24, 16), trackLimits(20))
    if (!('path' in loop)) throw new Error(String(loop.error))
    lay(m, [loop.path])
    const [a, b, c] = [stop(m, 4, 16), stop(m, 12, 15), stop(m, 20, 16)]
    expect([a.side, b.side, c.side]).toEqual([4, 0, 4])
    expect([a, b, c].every(s => s.waski)).toBe(true)
    const t = buy(m, a)
    const known = reachOf(m.g.game, t, [a], 'petla')
    expect(known.why).toBeNull()
    expect(new Set(known.stops.map(s => s.id))).toEqual(new Set([b.id, c.id]))
    hire(m, t, [a, b, c])
    for (const n of visits(m, [t], [a, b, c], 150)[0]!) expect(n).toBeGreaterThan(1)
  })

  it('zna drugi tor przystanku także wtedy, gdy oba tory nigdzie się nie łączą', () => {
    const m = miasto()
    for (const y of [15, 16]) m.street({x: 1, y}, {x: 32, y})
    for (const y of [15, 16]) lay(m, [Array.from({length: 30}, (_, i) => at(m, 2 + i, y))])
    const {network} = m.g.game
    expect(network.component('tram', m.x + 9, m.y + 15)).not.toBe(network.component('tram', m.x + 9, m.y + 16))
    const [a, b] = [stop(m, 5, 16), stop(m, 28, 16)]
    const t = buy(m, a)
    relocate(m.g.game, t, {...t.motion, y: t.motion.y - 1})
    expect(headTile(t.motion).y).toBe(m.y + 15)
    expect(reachOf(m.g.game, t, [a], 'petla').stops.map(s => s.id)).toEqual([b.id])
    hire(m, t, [a, b])
    for (const n of visits(m, [t], [a, b], 90)[0]!) expect(n).toBeGreaterThan(0)
  })

  it('dwa tramwaje mijają się na mijance jednotorowej ulicy', () => {
    const m = miasto()
    m.street({x: 1, y: 16}, {x: 32, y: 16})
    lay(m, plan(m, at(m, 2, 16), at(m, 31, 16), false))
    const side = [at(m, 10, 16), at(m, 11, 15)]
    for (let x = 12; x <= 21; x++) side.push(at(m, x, 15))
    lay(m, [[...side, at(m, 22, 16)]])
    const [a, b] = [stop(m, 4, 16), stop(m, 29, 16)]
    const trams = [buy(m, a), buy(m, b)]
    hire(m, trams[0]!, [a, b])
    hire(m, trams[1]!, [b, a])
    for (const row of visits(m, trams, [a, b], 240)) for (const n of row) expect(n).toBeGreaterThan(1)
  })

  it('gdy staje na zwrotnicy, podjeżdża kawałek dalej, zmienia kabinę i jedzie w bok', () => {
    const m = miasto()
    lay(m, [Array.from({length: 27}, (_, i) => at(m, 2 + i, 16))])
    // W bok da się skręcić tylko od wschodu
    lay(m, [Array.from({length: 11}, (_, i) => at(m, 16 - i, 16 + i))])
    const [a, b, c] = [stop(m, 5, 16), stop(m, 18, 16), stop(m, 8, 24)]
    const t = buy(m, a)
    expect(new Set(reachOf(m.g.game, t, [a, b], 'petla').stops.map(s => s.id))).toEqual(new Set([a.id, c.id]))
    hire(m, t, [a, b, c])
    for (const n of visits(m, [t], [a, b, c], 200)[0]!) expect(n).toBeGreaterThan(1)
    // Za zwrotnicą kończy się tor, więc nie ma gdzie podjechać
    const short = miasto()
    lay(short, [Array.from({length: 17}, (_, i) => at(short, 2 + i, 16))])
    lay(short, [Array.from({length: 11}, (_, i) => at(short, 18 - i, 16 + i))])
    const [d, e, f] = [stop(short, 5, 16), stop(short, 17, 16), stop(short, 10, 24)]
    const other = buy(short, d)
    expect(short.g.refusal(short.p, {t: 'zatrudnij', train: other.id, stops: [d.id, e.id, f.id]})).toContain('nie wjedzie się prosto')
  })

  it('odmawia, gdy tor urywa się przed przystankiem', () => {
    const m = miasto()
    m.street({x: 1, y: 16}, {x: 32, y: 16})
    lay(m, plan(m, at(m, 2, 16), at(m, 14, 16), false))
    lay(m, plan(m, at(m, 18, 16), at(m, 31, 16), false))
    const [a, b] = [stop(m, 4, 16), stop(m, 29, 16)]
    const t = buy(m, a)
    expect(m.g.refusal(m.p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})).toContain(b.name)
    expect(reachOf(m.g.game, t, [], 'petla').why).not.toBeNull()
  })
})
