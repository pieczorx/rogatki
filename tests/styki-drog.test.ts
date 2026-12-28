import {beforeAll, describe, expect, it} from 'vitest'
import {type Dir, DX, DY, opposite, type Point, tileKey, turn} from '../src/shared/geo.ts'
import {roadType} from '../src/shared/drogi.ts'
import {czytaj, type Port, type Przekroj, PRZEKROJE} from '../src/shared/pasy.ts'
import {kolumna, planujWezel, przymierzWezel} from '../src/shared/ukladanie.ts'
import {szkicNaMapie, typWezla, type TypWezla, type Wezel, WEZLY} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import type {Player} from '../src/server/types.ts'
import {TestGame} from './pomoc.ts'

// Szeroka droga dochodzi do ronda, węzła i zwykłej ulicy: żaden pas nie urywa się w trawie, a odmowa mówi, co zrobić

const [X, Y] = [140, 100]
const kind = (key: string): number => Array.from({length: 20}, (_, i) => i).find(i => roadType(i).key === key)!
const SZEROKIE = PRZEKROJE.filter(p => p.wide > 1)
const SZYBKA = kind('ekspresowka')
const ASFALT = kind('asfalt')
const nawierzchnia = (p: Przekroj, t?: TypWezla): number =>
  [ASFALT, SZYBKA, kind('autostrada')].find(k => [p.roads, t?.roads].every(r => !r || r.includes(roadType(k).key)))!

let g: TestGame
let p: Player
beforeAll(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  p = g.join('ala')
  Object.assign(p, {money: 1e12, level: 60})
})

function czysto(): void {
  const w = g.world
  p.money = 1e12
  g.put(p, X, Y - 40)
  for (const q of Array.from(w.spis.all.values())) g.game.act(p.id, {t: 'zburz-wezel', id: q.id})
  for (let x = X - 40; x < X + 60; x++)
    for (let y = Y - 40; y < Y + 60; y++) {
      if (w.road(x, y)) w.setTile('road', x, y, 0)
      if (w.pasy(x, y)) w.setPasy(x, y, 0)
    }
  w.mapa.zapomnij()
}

type Wynik = {ok: true} | {ok: false; error: {t: string; p?: Record<string, unknown>}}
const zrob = (a: Parameters<TestGame['game']['act']>[1], at: Point): Wynik => {
  g.put(p, at.x, at.y)
  const r = g.game.act(p.id, a) as {ok: boolean; error?: string | {t: string}}
  return r.ok ? {ok: true} : {ok: false, error: typeof r.error === 'string' ? {t: r.error} : (r.error as {t: string})}
}

/** Droga zajmująca pola [k0, k0 + wide) w poprzek, która jedzie w stronę `d` i kończy się na polu `end` */
function droga(q: Przekroj | null, k0: number, end: number, d: Dir, long: number, surface: number): {wynik: Wynik; koniec: Point[]} {
  const wide = q?.wide ?? 1
  const r = turn(d, 2)
  const kol = q ? kolumna(q) : 0
  const w = DX[r] + DY[r] > 0 ? k0 + kol : k0 + wide - 1 - kol
  const poziomo = d === 2 || d === 6
  const path = Array.from({length: long}, (_, i): [number, number] => {
    const at = end - (poziomo ? DX[d] : DY[d]) * (long - 1 - i)
    return poziomo ? [at, w] : [w, at]
  })
  const [x, y] = path[4]!
  const wynik = zrob({t: 'droga', path, kind: surface, przekroj: q?.id ?? 0}, {x, y})
  return {wynik, koniec: Array.from({length: wide}, (_, i) => (poziomo ? {x: end, y: k0 + i} : {x: k0 + i, y: end}))}
}

/** Pasy na końcu drogi, które donikąd nie prowadzą albo biorą się znikąd */
function urwane(koniec: readonly Point[], d: Dir): string[] {
  const {mapa, spis} = g.world
  const [q] = koniec
  // Na węźle liczy się też pas, który dopiero czeka na drogę po drugiej stronie
  const dalej = koniec.flatMap(({x, y}) => {
    const w = spis.ziemia(x + DX[d], y + DY[d])
    return w ? spis.plyta(w).pasy : (mapa.ziemia(x + DX[d], y + DY[d])?.odcinki ?? [])
  })
  return mapa.ziemia(q!.x, q!.y)!.odcinki.flatMap(o => {
    if (o.rodzaj === 'tramwaj') return []
    if (o.wyjazd === d && !dalej.some(k => k.od === o.do)) return ['donikąd ' + o.nr]
    return o.wjazd === opposite(d) && !dalej.some(k => k.do === o.od) ? ['znikąd ' + o.nr] : []
  })
}

const wezel = (t: TypWezla, surface: number, turnBy = 0): Wezel => ({
  id: 0,
  type: t.id,
  x: X,
  y: Y,
  turn: turnBy,
  n: 14,
  przekroj: 5,
  kind: surface,
  owner: p.id
})
const postaw = (w: Wezel): Wynik =>
  zrob({t: 'wezel', type: w.type, x: w.x, y: w.y, turn: w.turn, n: w.n, przekroj: w.przekroj, kind: w.kind}, {x: w.x - 2, y: w.y - 2})
const zakres = (r: Port): [number, number, number] =>
  r.d === 0 || r.d === 4 ? [X + r.x, Y + r.y + DY[r.d], Y] : [Y + r.y, X + r.x + DX[r.d], X]
const STRONA: Record<string, number> = {'na północ': -1, 'na zachód': -1, 'na południe': 1, 'na wschód': 1}

describe('szeroka droga dochodzi do ronda i węzła', () => {
  it.each(WEZLY.map(t => [t.id, t] as const))(
    '%s: pasy trafiają w pasy, a kto mija wjazd, wie, o ile',
    (_, t) => {
      let polaczone = 0
      for (const q of SZEROKIE) {
        const surface = nawierzchnia(q, t)
        if (surface === undefined) continue
        for (const port of szkicNaMapie(wezel(t, surface)).porty) {
          const [from, end] = zakres(port)
          for (let by = 1 - q.wide; by < port.wide; by++) {
            czysto()
            expect(postaw(wezel(t, surface))).toEqual({ok: true})
            let {wynik, koniec} = droga(q, from + by, end, opposite(port.d), 9, surface)
            if (!wynik.ok) {
              const {n, strona} = (wynik.error.p ?? {}) as {n: number; strona: string}
              expect(wynik.error.t, `${q.key} ${port.d} ${by}`).toContain('Ta droga mija wjazd')
              ;({wynik, koniec} = droga(q, from + by + n * STRONA[strona]!, end, opposite(port.d), 9, surface))
            }
            expect(wynik, `${q.key} ${port.d} ${by}`).toEqual({ok: true})
            expect(urwane(koniec, opposite(port.d)), `${q.key} ${port.d} ${by}`).toEqual([])
            polaczone++
          }
        }
      }
      expect(polaczone).toBeGreaterThan(0)
    },
    60_000
  )

  it.each(WEZLY.filter(t => t.grupa === 'rondo').map(t => [t.id, t] as const))('%s dosuwa się do końca istniejącej drogi', (_, t) => {
    for (const q of SZEROKIE) {
      const surface = nawierzchnia(q, t)
      if (surface === undefined) continue
      for (const d of [0, 2, 4, 6] as const) {
        czysto()
        const {koniec} = droga(q, (d === 0 || d === 4 ? X : Y) - 1, d === 0 || d === 4 ? Y : X, d, 9, surface)
        const pol = Math.floor(t.w / 2)
        const srodek = koniec[Math.floor(q.wide / 2)]!
        const at = {x: srodek.x + DX[d] * (d === 2 ? pol + 1 : t.w - pol), y: srodek.y + DY[d] * (d === 4 ? pol + 1 : t.w - pol)}
        const {wezel: w, plan} = przymierzWezel(g.world, wezel(t, surface), at, p.id)
        expect(plan, `${q.key} ${d}`).toMatchObject({error: null, dojazdy: 1})
        expect(postaw(w)).toEqual({ok: true})
        expect(urwane(koniec, d), `${q.key} ${d}`).toEqual([])
      }
    }
  })
})

describe('szeroka droga i zwykła ulica', () => {
  it.each(SZEROKIE.map(q => [q.key, q] as const))('%s schodzi się klinem do ulicy, z której strony by nie szła', (_, q) => {
    const surface = nawierzchnia(q)
    for (const d of [0, 2, 4, 6] as const)
      for (let kol = 0; kol < q.wide; kol++) {
        czysto()
        const poziomo = d === 2 || d === 6
        const [k0, end] = poziomo ? [Y, X] : [X, Y]
        const {koniec} = droga(q, k0, end, d, 9, surface)
        const {wynik} = droga(null, k0 + kol, end, opposite(d), 9, surface)
        expect(wynik).toEqual({ok: true})
        expect(urwane(koniec, d), `${d} ${kol}`).toEqual([])
      }
  })
})

describe('odmowa radzi tak, że to pomaga', () => {
  const blad = (w: Wezel): {t: string; p?: {co: {t: string}; rada: {t: string; p?: Record<string, never>}}} =>
    planujWezel(g.world, w, p.id).error as never

  it('minirondo na alei nie każe się przesuwać, tylko podaje rondo, które się tu zmieści', () => {
    for (const q of SZEROKIE) {
      const surface = nawierzchnia(q)
      czysto()
      droga(q, Y, X + 6, 2, 13, surface)
      const {rada} = blad(wezel(typWezla('rondo-mini')!, surface)).p!
      expect(rada.t, q.key).toContain('Tu zmieści się')
      const {co, n} = rada.p as unknown as {co: {t: string}; n: number}
      const inne = WEZLY.find(t => t.name === co.t)!
      expect(n).toBe(inne.level)
      const {wezel: w, plan} = przymierzWezel(g.world, wezel(inne, surface), {x: X, y: Y}, p.id)
      expect(plan.dojazdy, q.key).toBe(2)
      expect(postaw(w)).toEqual({ok: true})
      expect(czytaj(g.world.pasy(X, Y))?.rola ?? 'wyspa').not.toBe('prosta')
    }
  })

  it('przesunięcie i obrót z rady naprawdę wystarczą', () => {
    let rad = 0
    const q = PRZEKROJE.find(k => k.key === '2+2-bariera')!
    for (const id of ['rondo-2', 'diament', 'trabka', 'koniczyna'])
      for (let by = -3; by <= 16; by++) {
        czysto()
        droga(q, Y + by, X + 20, 2, 30, SZYBKA)
        const w = wezel(typWezla(id)!, SZYBKA)
        const error = planujWezel(g.world, w, p.id).error as {p?: {rada?: string | {t: string; p?: {n: number; strona: string}}}} | null
        const co = error?.p?.rada
        const rada = typeof co === 'string' ? {t: co, p: undefined} : co
        if (!rada) continue
        rad++
        const {n, strona} = rada.p ?? {n: 0, strona: ''}
        const po = rada.t.startsWith('Przesuń')
          ? {...w, ...(['na północ', 'na południe'].includes(strona) ? {y: w.y + n * STRONA[strona]!} : {x: w.x + n * STRONA[strona]!})}
          : rada.t.startsWith('Obróć')
            ? {...w, turn: rada.t.includes('pół') ? 2 : rada.t.includes('prawo') ? 1 : 3}
            : null
        if (po) expect(planujWezel(g.world, po, p.id), `${id} ${by} ${rada.t}`).toMatchObject({error: null})
        else expect(rada.t).toContain('zburz')
      }
    expect(rad).toBeGreaterThan(3)
  }, 60_000)
})
