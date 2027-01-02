import {describe, expect, it} from 'vitest'
import {merge} from '../src/server/laczenie.ts'
import {stepMyto} from '../src/server/sim/myto.ts'
import {Store} from '../src/server/store.ts'
import type {Auto, Player} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {DAY_MS} from '../src/shared/climate.ts'
import {roadType} from '../src/shared/drogi.ts'
import {type Dir, DX, tileKey} from '../src/shared/geo.ts'
import {AUTO_RADIUS, type Rig, roll} from '../src/shared/jazda.ts'
import {CZUBEK, miedzyWyspami, minalKase, naPlacu, osPasa, plac, polWyspy, SZLABAN, toMyto, zPlacu} from '../src/shared/myto.ts'
import {BILET_MS, MYTO_MAX, MYTO_NA_DZIEN, MYTO_NA_START, MYTO_ODSTEP, mytoDla, mytoZ, NA_TABLICY_MS, ZMIANA_MS} from '../src/shared/oplaty.ts'
import {czytaj, PRZEKROJE} from '../src/shared/pasy.ts'
import type {Effect} from '../src/shared/protocol.ts'
import {planujMyto} from '../src/shared/ukladanieMyta.ts'
import {ograniczenie} from '../src/shared/jazda.ts'
import {naWiadukcie, placNa, przekrojWezla, type Wezel} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const kind = (key: string): number => {
  for (let i = 0; i < 20; i++) if (roadType(i).key === key) return i
  throw new Error(key)
}
const AUTOSTRADA = kind('autostrada')
const [X, Y] = [100, 90]

interface Swiat {
  g: TestGame
  /** Ma autostradę */
  ala: Player
  /** Jeździ po niej */
  olek: Player
}

/** Płaska, pusta okolica i na niej prosta autostrada Ali o tym przekroju; `wzdluz` 2 to na wschód, 4 na południe */
function autostrada(przekroj = 5, wzdluz: Dir = 2, store?: Store): Swiat {
  const g = new TestGame(store)
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = 60; x < 190; x++) for (let y = 50; y < 190; y++) if (w.road(x, y)) w.setTile('road', x, y, 0)
  const [ala, olek] = [g.join('ala'), g.join('olek')]
  for (const p of [ala, olek]) Object.assign(p, {money: 1e7, level: 60})
  const path = Array.from({length: 61}, (_, i): [number, number] => (DX[wzdluz] ? [X + i, Y] : [X, Y + i]))
  g.put(ala, path[30]![0], path[30]![1])
  g.do(ala, {t: 'droga', path, kind: AUTOSTRADA, przekroj})
  return {g, ala, olek}
}
const naDrodze = (i: number, wzdluz: Dir = 2): {x: number; y: number} => (DX[wzdluz] ? {x: X + i, y: Y} : {x: X, y: Y + i})
const postaw = (s: Swiat, i = 30, wzdluz: Dir = 2): Wezel =>
  s.g.world.spis.all.get(s.g.do(s.ala, {t: 'myto', ...naDrodze(i, wzdluz)}).id!)!

/** Auto Olka tuż przed bramkami, na pasie, którym jedzie się w stronę `way` */
function auto({g}: Swiat, p: Player, w: Wezel, way: 1 | -1 = 1): Auto {
  const pl = placNa(w)
  const pas = pl.pasy.find(k => k.way === way)!
  const at = zPlacu(pl, w, -3 * way, osPasa(pl, pas, 3))
  const a: Auto = {
    id: g.world.newId(),
    type: 'maluch',
    plate: 'WY 1',
    color: '#d8322a',
    owner: p.id,
    ...at,
    angle: way > 0 ? 0 : Math.PI,
    v: 0,
    fuel: 1,
    driver: null,
    crew: []
  } as never
  g.world.addAuto(a)
  Object.assign(p, {x: a.x, y: a.y + 0.3})
  g.game.carry(p, p.x, p.y)
  g.do(p, {t: 'wsiadz-auto', auto: a.id})
  g.run(0.5)
  return a
}
/** Przejeżdża przez cały plac tak, jak robi to karta gracza: po kawałku, co takt. Zwraca, czy dojechał na drugą stronę. */
function przejedz({g}: Swiat, p: Player, a: Auto, w: Wezel): boolean {
  const pl = placNa(w)
  const {s, o} = naPlacu(pl, w, a.x, a.y)
  const way = s < 0 ? 1 : -1
  const pas = pl.pasy.reduce((m, k) => (Math.abs(osPasa(pl, k, s) - o) < Math.abs(osPasa(pl, m, s) - o) ? k : m))
  for (let i = 1; i <= 24; i++) {
    const at = zPlacu(pl, w, s + way * i * 0.25, osPasa(pl, pas, s + way * i * 0.25))
    g.run(0.1)
    g.game.steer(p.id, at.x, at.y, way > 0 ? 0 : Math.PI, 2.5)
    if (Math.hypot(a.x - at.x, a.y - at.y) > 0.01) return false
  }
  return true
}
const zgoda = ({g}: Swiat, p: Player, w: Wezel, zl = w.myto!.zl): void => void g.do(p, {t: 'myto-zgoda', id: w.id, zl})
/** Ile razem zeszło z konta za bramki; samo konto rusza się też od nagród za cele */
const zaplacil = (p: Player): number => p.ksiega?.razem.minus.myto ?? 0
const przejazdy = ({g}: Swiat): Extract<Effect, {t: 'myto'}>[] =>
  g.events('efekt').flatMap(([, e]) => (e.t === 'myto' ? [e] : []))

describe('cena i zgoda', () => {
  it('przyjmuje tylko całe złote od zera do granicy', () => {
    expect([0, 1, MYTO_MAX].map(mytoZ)).toEqual([0, 1, MYTO_MAX])
    for (const zla of [-1, -0.5, 1.5, MYTO_MAX + 1, 1_000_000, Number.NaN, Infinity, '8', null, undefined, {}]) expect(mytoZ(zla)).toBeNull()
  })

  it('obniżka działa od razu, a podwyżka pyta od nowa, ale nie tego, kto przed chwilą widział starą cenę', () => {
    const m = {zl: 10, bylo: 6, od: 1000}
    expect(mytoDla(m, undefined, 9e9)).toBeNull()
    expect(mytoDla(m, 12, 9e9)).toBe(10)
    expect(mytoDla(m, 6, 1000 + NA_TABLICY_MS - 1)).toBe(6)
    expect(mytoDla(m, 6, 1000 + NA_TABLICY_MS)).toBeNull()
    expect(mytoDla(m, 5, 1001)).toBeNull()
    expect(mytoDla({zl: 0, od: 0}, undefined, 1)).toBe(0)
  })
})

describe('plac', () => {
  const przekroje = [0, ...PRZEKROJE.filter(p => p.roads.includes('autostrada') || p.roads.includes('ekspresowka')).map(p => p.id)]

  it.each(przekroje)('przekrój %i: pasy mieszczą się między wyspami i na placu, a każdy ma swoje okienko', id => {
    const p = przekrojWezla(id)!
    const pl = plac(p)
    expect(pl.skraj).toBeLessThanOrEqual(pl.wide / 2)
    expect(pl.pasy).toHaveLength(p.pasy.length)
    for (const k of pl.pasy) {
      for (const w of pl.wyspy) expect(Math.abs(w.o - k.o) - polWyspy(w, 0)).toBeGreaterThan(0.2)
      // Okienko od strony kierowcy, czyli z lewej
      const lewa = pl.wyspy.filter(w => w.budki.includes(k.way) && Math.abs(w.o - k.o) < pl.rozstaw * 0.7 && (k.o - w.o) * k.way > 0)
      expect(lewa).toHaveLength(1)
      // Na końcach placu pas trafia dokładnie w pas drogi
      expect(osPasa(pl, k, pl.long / 2)).toBeCloseTo(k.droga, 9)
    }
  })

  it('auto wjeżdżające na wprost w wyspę zjeżdża na pas, a przed wyspami wolno zawrócić', () => {
    const pl = plac(przekrojWezla(5)!)
    const wyspa = pl.wyspy[1]!.o
    expect(miedzyWyspami(pl, 3, 0.1, 0.12).o).toBe(0.1)
    let o = wyspa + 0.001
    for (let s = -3; s < 0; s += 0.05) {
      const na = miedzyWyspami(pl, s, o, 0.12).o
      expect(Math.abs(na - o)).toBeLessThan(0.08)
      o = na
      expect(Math.min(...pl.wyspy.map(w => Math.abs(w.o - o) - polWyspy(w, s)))).toBeGreaterThan(-0.001)
    }
  })

  it('kasę mija się tylko raz i nie da się jej przeskoczyć', () => {
    const pl = plac(przekrojWezla(5)!)
    expect(minalKase(pl, {s: -8, o: 0.4}, {s: 9, o: 0.4})).toBe(1)
    expect(minalKase(pl, {s: 0.5, o: 0.4}, {s: -0.5, o: 0.4})).toBe(-1)
    expect(minalKase(pl, {s: 0.1, o: 0.4}, {s: 0.4, o: 0.4})).toBe(0)
    expect(minalKase(pl, {s: -1, o: 5}, {s: 1, o: 5})).toBe(0)
  })
})

describe('budowa bramek', () => {
  it.each([
    [0, 2],
    [0, 4],
    [5, 2],
    [5, 4],
    [8, 2],
    [11, 4]
  ] as const)('przekrój %i w stronę %i: stają jednym kliknięciem, a po rozbiórce zostaje ta sama droga', (przekroj, dir) => {
    const s = autostrada(przekroj, dir)
    const {world} = s.g
    const stan = (): string =>
      Array.from({length: 81}, (_, i) => Array.from({length: 13}, (_, j) => [i - 10, j - 6] as const))
        .flat()
        .map(([a, b]) => (DX[dir] ? [X + a, Y + b] : [X + b, Y + a]) as [number, number])
        .map(([x, y]) => `${world.road(x, y)} ${world.pasy(x, y)} ${world.surface(x, y)}`)
        .join()
    const przed = stan()
    const w = postaw(s, 30, dir)
    expect(toMyto(w)).toBe(true)
    expect(naWiadukcie(w)).toBe(false)
    expect(w).toMatchObject({przekroj, kind: AUTOSTRADA, owner: s.ala.id, myto: {zl: MYTO_NA_START}})
    // Oba kierunki są przejezdne na wylot: każdy pas ma dwa odcinki i dalszy ciąg za placem
    const {odcinki} = world.spis.plyta(w)
    expect(odcinki).toHaveLength(przekrojWezla(przekroj)!.pasy.length * 2)
    for (const o of odcinki) expect(world.mapa.dalej(o).length).toBe(1)
    expect(stan()).not.toBe(przed)
    s.g.do(s.ala, {t: 'zburz-wezel', id: w.id})
    expect(stan()).toBe(przed)
    expect(world.spis.all.size).toBe(0)
  })

  it('cofnięcie budowy oddaje pieniądze i drogę', () => {
    const s = autostrada()
    const przed = s.ala.money
    const pasy = s.g.world.pasy(X + 30, Y)
    const w = postaw(s)
    expect(s.ala.money).toBeLessThan(przed - 3000)
    s.g.do(s.ala, {t: 'cofnij-droge'})
    expect(s.g.world.spis.all.has(w.id)).toBe(false)
    expect(s.g.world.pasy(X + 30, Y)).toBe(pasy)
  })

  it('same odsuwają się od końca drogi, a na zakręcie, cudzej i zwykłej drodze mówią, o co chodzi', () => {
    const s = autostrada()
    const w = postaw(s, 1)
    expect(w.x).toBe(X)
    s.g.do(s.ala, {t: 'cofnij-droge'})
    expect(s.g.refusal(s.olek, {t: 'myto', ...naDrodze(30)})).toContain('do kogo należy droga')
    expect(s.g.refusal(s.ala, {t: 'myto', x: X + 30, y: Y + 9})).toContain('na autostradzie')
    // Skrzyżowanie tuż obok
    s.g.do(s.ala, {t: 'droga', path: Array.from({length: 12}, (_, i): [number, number] => [X + 40, Y - 6 + i]), kind: AUTOSTRADA, przekroj: 0})
    expect(s.g.refusal(s.ala, {t: 'myto', ...naDrodze(40)})).toContain('7 pól prostej')
    // Zwykły asfalt to nie autostrada
    const asfalt = kind('asfalt')
    s.g.do(s.ala, {t: 'droga', path: Array.from({length: 12}, (_, i): [number, number] => [X + 10 + i, Y + 20]), kind: asfalt})
    expect(s.g.refusal(s.ala, {t: 'myto', x: X + 15, y: Y + 20})).toContain('na autostradzie')
  })

  it('zwykłą czynnością węzła bramek się nie postawi, a jedne od drugich stoją daleko', () => {
    const s = autostrada()
    const w = postaw(s, 10)
    const {type, x, y, turn, n, przekroj} = w
    expect(s.g.refusal(s.ala, {t: 'wezel', type, x: x + 30, y, turn, n, przekroj, kind: AUTOSTRADA})).toBe('Nie ma takiego węzła')
    expect(s.g.refusal(s.ala, {t: 'myto', ...naDrodze(10 + MYTO_ODSTEP - 5)})).toContain('Za blisko')
    postaw(s, 10 + MYTO_ODSTEP + 4)
  })

  it('przebudowa drogi pod bramkami odmawia z powodem i niczego nie psuje', () => {
    const s = autostrada()
    postaw(s)
    const path = Array.from({length: 61}, (_, i): [number, number] => [X + i, Y])
    expect(s.g.refusal(s.ala, {t: 'droga', path, kind: AUTOSTRADA, przekroj: 8})).toContain('Tu stoją bramki')
  })
})

describe('przejazd', () => {
  it('pierwszy raz pyta o zgodę, potem płaci się samo, a obie strony mają to w księdze', () => {
    const s = autostrada()
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(false)
    expect(naPlacu(placNa(w), w, a.x, a.y).s).toBeLessThan(0.1)
    expect(zaplacil(s.olek)).toBe(0)
    zgoda(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(MYTO_NA_START)
    expect(s.ala.ksiega!.razem.plus.myto).toBe(MYTO_NA_START)
    expect(s.olek.ksiega!.zKim![s.ala.id]!.minus.myto).toBe(MYTO_NA_START)
    expect(s.ala.ksiega!.zKim![s.olek.id]!.plus.myto).toBe(MYTO_NA_START)
    expect(przejazdy(s).at(-1)).toMatchObject({id: w.id, player: s.olek.id, zl: MYTO_NA_START, jak: 'zaplacone'})
    expect(s.g.do(s.ala, {t: 'myto-kasa', id: w.id}).kasa).toMatchObject({razem: MYTO_NA_START, dzis: MYTO_NA_START, aut: 1})
  })

  it('powrót na tym samym bilecie jest za darmo, a następnego dnia płaci się znowu, już bez pytania', () => {
    const s = autostrada()
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    zgoda(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(przejazdy(s).at(-1)!.jak).toBe('bilet')
    expect(zaplacil(s.olek)).toBe(MYTO_NA_START)
    s.g.now += BILET_MS
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(2 * MYTO_NA_START)
  })

  it('jeżdżąc w kółko, jedna osoba nie przeleje drugiej więcej niż dzienną granicę', () => {
    const s = autostrada()
    const w = postaw(s)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: MYTO_MAX, znajomi: false})
    const a = auto(s, s.olek, w)
    zgoda(s, s.olek, w)
    // Równo od początku doby gry, żeby cała próba zmieściła się w jednej
    s.g.now = Math.ceil(s.g.now / DAY_MS) * DAY_MS + 1000
    for (let i = 0; i < 12; i++) expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(MYTO_MAX)
    // Sześć bramek jednej osoby po drodze: dalej niż do dziennej granicy się nie zapłaci, a szlaban i tak się podnosi
    for (let i = 0; i < 6; i++) {
      const id = s.g.world.newId()
      s.g.world.spis.remove(w.id)
      w.id = id
      s.g.world.spis.add(w)
      zgoda(s, s.olek, w)
      expect(przejedz(s, s.olek, a, w)).toBe(true)
    }
    expect(zaplacil(s.olek)).toBe(MYTO_NA_DZIEN)
    expect(przejazdy(s).at(-1)!.jak).toBe('dosc')
    s.g.now += DAY_MS
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(MYTO_NA_DZIEN + MYTO_MAX)
  })

  it('właściciel i znajomi jadą za darmo, a znajomy płaci dopiero, gdy właściciel tak ustawi i sam się zgodzi', () => {
    const s = autostrada()
    const w = postaw(s)
    s.ala.friends = [s.olek.id]
    s.olek.friends = [s.ala.id]
    const a = auto(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(przejazdy(s).at(-1)!.jak).toBe('znajomy')
    expect(zaplacil(s.olek)).toBe(0)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: MYTO_NA_START, znajomi: true})
    expect(przejedz(s, s.olek, a, w)).toBe(false)
    zgoda(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(MYTO_NA_START)
  })

  it('kto nie ma pieniędzy, tego kasjerka puszcza ręką, i nikt nie schodzi pod kreskę', () => {
    const s = autostrada()
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    s.olek.money = -50
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(0)
    expect(przejazdy(s).at(-1)!.jak).toBe('reka')
    expect(s.g.do(s.ala, {t: 'myto-kasa', id: w.id}).kasa).toMatchObject({razem: 0, gratis: 1})
  })

  it('podwyżka podczas dojazdu: obowiązuje cena z tablicy, a potem trzeba zgodzić się na nową', () => {
    const s = autostrada()
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    zgoda(s, s.olek, w)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: 25, znajomi: false})
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(MYTO_NA_START)
    s.g.now += BILET_MS
    expect(przejedz(s, s.olek, a, w)).toBe(false)
    expect(zaplacil(s.olek)).toBe(MYTO_NA_START)
    // Zgoda na kwotę, której już nie ma na tablicy, nic nie znaczy
    expect(s.g.refusal(s.olek, {t: 'myto-zgoda', id: w.id, zl: MYTO_NA_START})).toContain('25')
    zgoda(s, s.olek, w, 25)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(zaplacil(s.olek)).toBe(MYTO_NA_START + 25)
  })

  it('obniżka i powrót do starej ceny pyta od nowa', () => {
    const s = autostrada()
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    zgoda(s, s.olek, w)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: 2, znajomi: false})
    expect(przejedz(s, s.olek, a, w)).toBe(true)
    expect(s.olek.myta).toEqual({[w.id]: 2})
    s.g.now += ZMIANA_MS + 1000
    s.g.run(0.1)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: MYTO_NA_START, znajomi: false})
    s.g.now += Math.max(BILET_MS, NA_TABLICY_MS)
    expect(przejedz(s, s.olek, a, w)).toBe(false)
  })

  it('działa w obie strony, a pod prąd przez cudzy pas też się nie prześlizgnie', () => {
    const s = autostrada(5, 4)
    const w = postaw(s, 30, 4)
    const a = auto(s, s.olek, w, -1)
    expect(przejedz(s, s.olek, a, w)).toBe(false)
    const pl = placNa(w)
    const obcy = pl.pasy.find(k => k.way === 1)!
    // Na pas dla tych z naprzeciwka, jeszcze przed wyspami
    for (let i = 0; i < 12; i++) {
      const at = zPlacu(pl, w, 2.6, osPasa(pl, obcy, 2.6) - 0.06 * (11 - i))
      s.g.run(0.1)
      s.g.game.steer(s.olek.id, at.x, at.y, a.angle, 1)
    }
    expect(przejedz(s, s.olek, a, w)).toBe(false)
    zgoda(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
  })

  it('cudzych cen nikt nie ruszy, a własnych nie zmieni częściej niż co kilka minut ani ponad granicę', () => {
    const s = autostrada()
    const w = postaw(s)
    const cena = (p: Player, zl: unknown): string => s.g.refusal(p, {t: 'myto-cena', id: w.id, zl: zl as number, znajomi: false})
    expect(cena(s.olek, 1)).toContain('właściciel')
    expect(s.g.refusal(s.olek, {t: 'myto-kasa', id: w.id})).toContain('właściciel')
    for (const zl of [-5, MYTO_MAX + 1, 1_000_000, Number.NaN, 2.5]) expect(cena(s.ala, zl)).toContain('od zera do 30')
    expect(w.myto!.zl).toBe(MYTO_NA_START)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: 12, znajomi: false})
    expect(cena(s.ala, 13)).toContain('raz na kilka minut')
    for (const zl of [-8, MYTO_MAX + 1]) expect(s.g.refusal(s.olek, {t: 'myto-zgoda', id: w.id, zl})).toContain('od zera')
  })

  it('ile bramki zarabiają, wie tylko właściciel', () => {
    const s = autostrada()
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    zgoda(s, s.olek, w)
    przejedz(s, s.olek, a, w)
    s.g.do(s.ala, {t: 'myto-cena', id: w.id, zl: 3, znajomi: false})
    const wyslane = s.g.events('wezel').map(([, one]) => one)
    expect(wyslane.length).toBeGreaterThan(1)
    for (const one of wyslane) expect(one.myto?.kasa).toBeUndefined()
    expect(w.myto!.kasa!.razem).toBe(MYTO_NA_START)
  })
})

describe('świat dookoła bramek', () => {
  it('wracają z zapisu razem z ceną i kasą, a węzły ze starego zapisu są takie, jak były', () => {
    const store = new Store(':memory:')
    const s = autostrada(5, 2, store)
    const w = postaw(s)
    const a = auto(s, s.olek, w)
    zgoda(s, s.olek, w)
    przejedz(s, s.olek, a, w)
    s.g.world.save()
    const drugi = new World(store, 1)
    expect(drugi.spis.all.get(w.id)).toEqual(w)
    expect(drugi.players.get(s.olek.id)!.myta).toEqual({[w.id]: MYTO_NA_START})
    expect(w.myto!.kasa!.aut).toBe(1)
  })

  it('bramki bez cennika dostają zwykłą cenę, a gracz bez zgód płaci dopiero po zgodzie', () => {
    const s = autostrada()
    const w = postaw(s)
    delete w.myto
    delete s.olek.myta
    const a = auto(s, s.olek, w)
    expect(przejedz(s, s.olek, a, w)).toBe(false)
    zgoda(s, s.olek, w, MYTO_NA_START)
    expect(przejedz(s, s.olek, a, w)).toBe(true)
  })

  it('kto kupi ziemię pod bramkami, ten zbiera opłaty, a na gminnej szlaban stoi otwarty', () => {
    const s = autostrada()
    const w = postaw(s)
    const parcele = [...s.g.world.parcels.values()].filter(p => p.owner === s.ala.id)
    for (const p of parcele) p.owner = s.olek.id
    stepMyto(s.g.game)
    expect(w.owner).toBe(s.olek.id)
    for (const p of parcele) s.g.world.parcels.delete(p.id)
    stepMyto(s.g.game)
    expect(w).toMatchObject({owner: 0, myto: {zl: 0}})
  })

  it('łączenie kont przenosi bramki i zostawia ostrożniejszą zgodę', () => {
    const s = autostrada()
    const w = postaw(s)
    s.ala.myta = {7: 9, 8: 3}
    s.olek.myta = {7: 4}
    for (const p of [s.ala, s.olek]) p.grane = 3600
    merge(s.g.game, s.olek, s.ala, s.olek)
    expect(s.g.world.spis.all.get(w.id)!.owner).toBe(s.olek.id)
    expect(s.olek.myta).toEqual({7: 4, 8: 3})
  })

  it('nie ma tu ukrytego ograniczenia prędkości', () => {
    const s = autostrada()
    const w = postaw(s)
    const pl = placNa(w)
    const at = zPlacu(pl, w, 1, pl.pasy[3]!.o)
    expect(s.g.world.spis.lacznica(at.x, at.y, 0)).toBeNull()
    expect(ograniczenie(s.g.world, Math.floor(at.x), Math.floor(at.y), AUTOSTRADA, null)).toBe(roadType(AUTOSTRADA).limit)
  })

  it('auto nie przejedzie przez wyspę ani przez barierkę obok placu', () => {
    const s = autostrada()
    const w = postaw(s)
    const pl = placNa(w)
    for (const o of [pl.wyspy[1]!.o + 0.02, pl.wyspy[2]!.o - 0.05, pl.skraj - 0.02]) {
      const at = zPlacu(pl, w, -3.4, Math.min(o, pl.droga - 0.15))
      const r: Rig = {...at, angle: 0, v: 5, side: 0, wheel: 0}
      for (let i = 0; i < 120; i++) {
        roll(r, {gas: 0.6, brake: 0, wheel: 0, hand: false}, autoType('maluch'), s.g.world, 1 / 60)
        const {s: wzdluz, o: bok} = naPlacu(pl, w, r.x, r.y)
        if (Math.abs(wzdluz) > pl.long / 2) break
        for (const k of pl.wyspy)
          if (Math.abs(wzdluz) < CZUBEK) expect(Math.abs(k.o - bok), `${o} ${wzdluz} ${bok} ${k.o}`).toBeGreaterThan(polWyspy(k, wzdluz) + AUTO_RADIUS / 2)
      }
      expect(r.x).toBeGreaterThan(zPlacu(pl, w, 2, 0).x)
    }
  })

  it('szlaban jest za linią kasy, więc zatrzymany zderzakiem nie został jeszcze policzony', () => {
    expect(SZLABAN - 0.3).toBeLessThan(0.05)
    expect(czytaj(0)).toBeNull()
    expect(planujMyto(autostrada().g.world, {x: 0, y: 0}, 1).wezel).toBeNull()
  })
})
