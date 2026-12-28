import {describe, expect, it} from 'vitest'
import {bit, type Dir, DX, DY, opposite, tileKey, turn} from '../src/shared/geo.ts'
import {jezdnia, type MapaPasow, naLinii, type Odcinek, PRZEKROJE, rzut} from '../src/shared/pasy.ts'
import {roadType} from '../src/shared/drogi.ts'
import {onLane} from '../src/shared/ozdoby.ts'
import {clearance} from '../src/shared/zegluga.ts'
import {DECK} from '../src/shared/catalog/mosty.ts'
import {planujDroge, planujWezel, przymierzWezel} from '../src/shared/ukladanie.ts'
import {
  cenaWezla,
  ESTAKADA,
  NAD_TOREM,
  nadPolami,
  type PlytaWezla,
  polaWezla,
  PRZESWIT,
  szkicNaMapie,
  typWezla,
  type TypWezla,
  type Wezel,
  WEZLY
} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {quoteLand} from '../src/shared/ziemia.ts'
import type {Player} from '../src/server/types.ts'
import {World} from '../src/server/world.ts'
import {armadaOf} from '../src/server/sim/statki.ts'
import {TestGame} from './pomoc.ts'

const EKSPRESOWKA = roadKind('ekspresowka')
function roadKind(key: string): number {
  for (let i = 0; i < 20; i++) if (roadType(i).key === key) return i
  throw new Error(key)
}

/** Płaski kawałek świata bez niczego, na którym mieści się nawet spaghetti */
function pustkowie(): {g: TestGame; p: Player; x: number; y: number} {
  const g = new TestGame()
  plaskie(g)
  const p = g.join('ala')
  Object.assign(p, {money: 1e9, level: 60})
  g.put(p, 140, 100)
  return {g, p, x: 120, y: 80}
}
function plaskie(g: TestGame): void {
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = (x, y) => w.occupied.has(tileKey(x, y))
  w.gen.height = () => 0
  for (let x = 90; x < 190; x++) for (let y = 50; y < 150; y++) if (w.road(x, y)) w.setTile('road', x, y, 0)
}

const typy = WEZLY.map(t => [t.id, t] as const)
const wezel = (t: TypWezla, x: number, y: number, turnBy = 0): Wezel => ({
  id: 0,
  type: t.id,
  x,
  y,
  turn: turnBy,
  n: 14,
  przekroj: 5,
  kind: t.roads.includes('ekspresowka') ? EKSPRESOWKA : roadKind('asfalt'),
  owner: 1
})

/** Stawia węzeł i doprowadza drogę do każdego portu */
function postaw(t: TypWezla, turnBy = 0): {g: TestGame; w: Wezel; plyta: PlytaWezla; mapa: MapaPasow} {
  const {g, p, x, y} = pustkowie()
  const w = wezel(t, x + 9, y + 9, turnBy)
  const done = g.game.act(p.id, {t: 'wezel', type: t.id, x: w.x, y: w.y, turn: turnBy, n: w.n, przekroj: w.przekroj, kind: w.kind})
  expect(done).toMatchObject({ok: true})
  const stoi = [...g.world.spis.all.values()][0]!
  for (const port of szkicNaMapie(stoi).porty) {
    const wide = port.wide > 1 ? 2 : 1
    const r = turn(port.d, 2)
    const along = port.d === 0 || port.d === 4
    const mid = Math.floor((port.wide - wide) / 2)
    const tiles = Array.from({length: wide}, (_, i) => ({
      x: stoi.x + port.x + (along ? mid + i : 0),
      y: stoi.y + port.y + (along ? 0 : mid + i)
    }))
    // Ścieżka to lewa kolumna drogi, patrząc na zewnątrz
    const start = tiles.toSorted((a, b) => a.x * DX[r] + a.y * DY[r] - b.x * DX[r] - b.y * DY[r])[0]!
    const path = Array.from({length: 6}, (_, i): [number, number] => [start.x + DX[port.d] * i, start.y + DY[port.d] * i])
    expect(g.game.act(p.id, {t: 'droga', path, kind: w.kind, przekroj: wide > 1 ? (w.kind === EKSPRESOWKA ? 5 : 4) : 0})).toMatchObject({
      ok: true
    })
  }
  return {g, w: stoi, plyta: g.world.spis.plyta(stoi), mapa: g.world.mapa}
}

/** Strona świata, z której pas wjeżdża albo w którą wyjeżdża */
const porty = (p: PlytaWezla): {wjazdy: Map<number, string>; wyjazdy: Map<number, string>} => {
  const out = {wjazdy: new Map<number, string>(), wyjazdy: new Map<number, string>()}
  const gdzie = (x: number, y: number, d: Dir): string => {
    const i = p.porty!.findIndex(q => {
      const along = d === 0 || d === 4
      const at = along ? x - q.x : y - q.y
      return q.d === d && at > 0 && at < q.wide
    })
    return `${'NESW'[d / 2]}${i}`
  }
  for (const o of p.odcinki) {
    const {p: l} = o.linia
    if (o.od > 0) out.wjazdy.set(o.od, gdzie(l[0]!, l[1]!, opposite(o.wjazd)))
    if (o.do > 0) out.wyjazdy.set(o.do, gdzie(l.at(-4)!, l.at(-3)!, o.wyjazd))
  }
  return out
}

describe('ronda i węzły', () => {
  it.each(typy)('%s: z każdego wjazdu da się dojechać do każdego wyjazdu', (_, t) => {
    const {plyta} = postaw(t)
    const {wjazdy, wyjazdy} = porty(plyta)
    const strony = new Set(wyjazdy.values())
    expect(strony.size).toBe(plyta.porty!.length)
    expect(new Set(wjazdy.values())).toEqual(strony)
    const dalej = new Map<number, number[]>()
    for (const o of plyta.odcinki) dalej.set(o.od, [...(dalej.get(o.od) ?? []), o.do])
    for (const skad of strony) {
      const kolej = [...wjazdy].filter(([, s]) => s === skad).map(([k]) => k)
      const byl = new Set(kolej)
      while (kolej.length)
        for (const k of dalej.get(kolej.pop()!) ?? []) {
          if (byl.has(k)) continue
          byl.add(k)
          kolej.push(k)
        }
      const dokad = new Set([...byl].flatMap(k => wyjazdy.get(k) ?? []))
      for (const s of strony) if (s !== skad) expect(dokad, `${skad} → ${s}`).toContain(s)
    }
  })

  it.each(typy)('%s: pasy łączą się co do milimetra, bez uskoków i ślepych końców', (_, t) => {
    for (const turnBy of t.grupa === 'rondo' ? [0] : [0, 1, 2, 3]) {
      const {plyta, mapa, g} = postaw(t, turnBy)
      expect(plyta.odcinki.length).toBe(plyta.pasy.length)
      const po = new Map<number, Odcinek[]>()
      for (const o of plyta.odcinki) po.set(o.od, [...(po.get(o.od) ?? []), o])
      const styka = (a: Odcinek, b: Odcinek): void => {
        const [p, q] = [a.linia.p, b.linia.p]
        expect(Math.hypot(p.at(-4)! - q[0]!, p.at(-3)! - q[1]!, p.at(-2)! - q[2]!)).toBeLessThan(0.006)
        expect(Math.cos(p.at(-1)! - q[3]!)).toBeGreaterThan(0.997)
      }
      for (const o of plyta.odcinki) {
        const next = o.do > 0 ? mapa.dalej(o) : (po.get(o.do) ?? [])
        expect(next.length, `ślepy koniec ${o.linia.p.slice(-4).map(v => v.toFixed(2))}`).toBeGreaterThan(0)
        for (const b of next) styka(o, b)
      }
      // Droga za portem wjeżdża prosto na pasy węzła
      const wjazdy = new Set(plyta.odcinki.filter(o => o.od > 0).map(o => o.od))
      for (const port of plyta.porty!)
        for (let i = 0; i < port.wide; i++) {
          const along = port.d === 0 || port.d === 4
          const [x, y] = [port.x + DX[port.d] + (along ? i : 0), port.y + DY[port.d] + (along ? 0 : i)]
          for (const o of mapa.ziemia(x, y)?.odcinki ?? []) if (o.wyjazd === opposite(port.d)) expect(wjazdy).toContain(o.do)
        }
      g.world.save()
    }
  })

  it.each(typy)('%s: pasy na tym samym poziomie nie wpadają na siebie poza zjazdami', (_, t) => {
    if (t.grupa === 'rondo' || t.id === 'swindon') return
    const {plyta} = postaw(t)
    const list = plyta.odcinki
    // Krótki łącznik między zjazdami nie rozdziela pasów, które się nim stykają
    const grupa = new Map<number, number>()
    const kto = (k: number): number => {
      const up = grupa.get(k)
      return up === undefined || up === k ? k : kto(up)
    }
    for (const o of list) if (o.linia.long < 0.7) grupa.set(kto(o.od), kto(o.do))
    const razem = (a: number, b: number): boolean => kto(a) === kto(b)
    const wolne = (o: Odcinek, x: number, y: number): number =>
      Math.min(...[0, -4].map(i => Math.hypot(o.linia.p.at(i)! - x, o.linia.p.at(i + 1)! - y)))
    for (const [i, a] of list.entries())
      for (const b of list.slice(i + 1)) {
        if (a.krzyz || b.krzyz || razem(a.od, b.od) || razem(a.do, b.do) || razem(a.do, b.od) || razem(a.od, b.do)) continue
        for (let k = 0; k < a.linia.s.length; k++) {
          const [x, y, z] = a.linia.p.slice(k * 4, k * 4 + 3) as [number, number, number]
          const hit = rzut(b.linia, x, y, z)
          // Tuż przy zjeździe i na wjeździe na rondo pasy z natury rzeczy leżą na sobie
          if (hit && Math.abs(hit.bok) < 0.2 && Math.min(wolne(a, x, y), wolne(b, x, y)) > 0.45)
            throw new Error(`Za ciasno w ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`)
        }
      }
  })

  it.each(typy)('%s: pod estakadą zmieści się autobus, a najazdy nie są ścianą', (_, t) => {
    const w = wezel(t, 0, 0)
    for (const q of nadPolami(w)) expect(q.z).toBeGreaterThanOrEqual(PRZESWIT)
    for (const {linia: l} of szkicNaMapie(w).pasy)
      for (let i = 1; i < l.s.length; i++)
        expect(Math.abs(l.p[i * 4 + 2]! - l.p[i * 4 - 2]!)).toBeLessThan(0.62 * (l.s[i]! - l.s[i - 1]!) + 1e-3)
  })

  it('estakada przechodzi nad torem i kosztuje dużo więcej niż szlaban', () => {
    const {g, p, x, y} = pustkowie()
    const [cx, cy] = [x + 20, y + 20]
    expect(g.game.act(p.id, {t: 'tor', layer: 'rail', path: Array.from({length: 12}, (_, i) => [cx, cy - 6 + i])})).toMatchObject({
      ok: true
    })
    const w = {...wezel(typWezla('estakada')!, cx - 6, cy), n: 13, przekroj: 0, kind: roadKind('asfalt'), owner: p.id}
    const plan = planujWezel(g.world, w, p.id)
    expect(plan.error).toBeNull()
    expect(plan.zmiany.some(z => z.x === cx)).toBe(false)
    expect(nadPolami(w).find(q => q.x === cx)!.z).toBeGreaterThanOrEqual(NAD_TOREM)
    expect(plan.cost).toBeGreaterThan(5000)
    // Tor pod samym najazdem nie przejdzie
    expect(planujWezel(g.world, {...w, x: cx - 1}, p.id).error).not.toBeNull()
    expect(planujWezel(g.world, {...w, x: cx - 3}, p.id).error).not.toBeNull()
  })

  it('rondo na istniejącym skrzyżowaniu samo podłącza wszystkie ulice', () => {
    const {g, p, x, y} = pustkowie()
    const [cx, cy] = [x + 20, y + 20]
    const asfalt = roadKind('asfalt')
    for (const path of [
      Array.from({length: 13}, (_, i): [number, number] => [cx - 6 + i, cy]),
      Array.from({length: 13}, (_, i): [number, number] => [cx, cy - 6 + i])
    ])
      expect(g.game.act(p.id, {t: 'droga', path, kind: asfalt})).toMatchObject({ok: true})
    const {wezel: w, plan} = przymierzWezel(g.world, {...wezel(typWezla('rondo')!, 0, 0), kind: asfalt}, {x: cx, y: cy}, p.id)
    expect(plan).toMatchObject({error: null, dojazdy: 4})
    // Ziemia pod narożnikami zostaje u gracza także po cofnięciu
    const money = p.money - quoteLand(g.world, p.id, plan.pola).cost
    expect(g.game.act(p.id, {t: 'wezel', type: 'rondo', x: w.x, y: w.y, turn: 0, kind: asfalt})).toMatchObject({ok: true})
    expect(p.money).toBeLessThan(money)
    expect(g.world.road(cx, cy)).toBe(0)
    expect(g.world.spis.plyta([...g.world.spis.all.values()][0]!).odcinki.length).toBeGreaterThan(12)
    // Na wyspie da się postawić ozdobę, bo to zwykła ziemia
    expect(g.world.blocked(cx, cy)).toBe(false)
    // Cofnięcie oddaje skrzyżowanie i pieniądze
    expect(g.game.act(p.id, {t: 'cofnij-droge'})).toMatchObject({ok: true})
    expect(p.money).toBe(money)
    expect(g.world.spis.all.size).toBe(0)
    expect(jezdnia(g.world, cx, cy)).toBe(0b01010101)
  })

  it('nad rzeką aleja idzie estakadą, a mały statek mieści się pod nią', () => {
    const {g, p, x, y} = pustkowie()
    const [cx, cy] = [x + 20, y + 20]
    const [kind, woda] = [g.world.kind, (tx: number): boolean => tx >= cx && tx < cx + 4]
    g.world.kind = (tx, ty) => (woda(tx) ? Terrain.RIVER : kind(tx, ty))
    const aleja = PRZEKROJE.find(k => k.key === '2+2')!
    expect(
      planujDroge(
        g.world,
        Array.from({length: 15}, (_, i) => ({x: cx - 5 + i, y: cy})),
        roadKind('asfalt'),
        aleja.id,
        p.id
      ).error
    ).toContain('po estakadzie')
    const w = {...wezel(typWezla('estakada')!, cx - 5, cy), n: 15, przekroj: aleja.id, kind: roadKind('asfalt'), owner: p.id}
    expect(planujWezel(g.world, w, p.id).error).toBeNull()
    g.do(p, {t: 'wezel', type: 'estakada', x: w.x, y: w.y, turn: 0, n: 15, przekroj: aleja.id, kind: w.kind})
    // Pod zwykłym mostem przejdzie tylko łódka, a pod estakadą także spory jacht
    const nadWoda = clearance(armadaOf(g.game).view, cx + 2.5, cy + 0.5)
    expect(nadWoda).toBeGreaterThan(DECK + 0.6)
    expect(nadWoda).toBeLessThan(2)
    // Pod wiszącą jezdnią mostu już się nie postawi, a nad mostem nie zawiśnie jezdnia
    g.put(p, cx - 1, cy)
    expect(g.refusal(p, {t: 'most', type: 'drewniany', x: cx, y: cy, dir: 2, n: 4})).toContain('estakada')
    g.do(p, {t: 'most', type: 'drewniany', x: cx, y: cy + 8, dir: 2, n: 4})
    expect(planujWezel(g.world, {...w, y: cy + 8}, p.id).error).toContain('stoi most')
  })

  it('latarnia nie stanie na pasie, na łącznicy ani pod wiszącą jezdnią', () => {
    const {g, w} = postaw(typWezla('diament')!)
    for (const o of g.world.spis.plyta(w).odcinki)
      for (let s = 0; s < o.linia.long; s += 0.3) {
        const q = {x: 0, y: 0, z: 0, angle: 0}
        naLinii(o.linia, s, q)
        const [tx, ty] = [Math.floor(q.x), Math.floor(q.y)]
        expect(g.world.spis.nad(tx, ty) < Infinity || onLane(g.world, q.x, q.y), `${q.x} ${q.y}`).toBe(true)
      }
  })

  it('rozbiórka zabiera cały węzeł, a cudzego nikt nie ruszy', () => {
    const {g, p, x, y} = pustkowie()
    const t = typWezla('diament')!
    expect(g.game.act(p.id, {t: 'wezel', type: t.id, x: x + 8, y: y + 8, turn: 1, kind: EKSPRESOWKA})).toMatchObject({ok: true})
    const w = [...g.world.spis.all.values()][0]!
    const obcy = g.join('ola')
    g.put(obcy, Math.floor(p.x), Math.floor(p.y))
    expect(g.game.act(obcy.id, {t: 'zburz-wezel', id: w.id})).toMatchObject({ok: false})
    const ziemia = polaWezla(w)
    expect(g.game.act(p.id, {t: 'zburz-droge', tiles: [[ziemia[0]!.x, ziemia[0]!.y]]})).toMatchObject({ok: true})
    expect(g.world.spis.all.size).toBe(0)
    expect(ziemia.every(q => g.world.road(q.x, q.y) === 0)).toBe(true)
    // Rozbiórkę też da się cofnąć
    expect(g.game.act(p.id, {t: 'cofnij-droge'})).toMatchObject({ok: true})
    expect(g.world.spis.all.size).toBe(1)
    expect(ziemia.every(q => g.world.road(q.x, q.y) !== 0)).toBe(true)
  })

  it('węzły wracają po restarcie', () => {
    const {g, w} = postaw(typWezla('rondo')!)
    g.world.save()
    const znowu = new World(g.world.store, 1)
    expect(znowu.spis.all.get(w.id)).toEqual(w)
    expect(znowu.spis.plyta(w).odcinki.length).toBe(g.world.spis.plyta(w).odcinki.length)
  })

  it('złe dane z sieci nie stawiają niczego', () => {
    const {g, p, x, y} = pustkowie()
    const dobry = {t: 'wezel', type: 'estakada', x: x + 5, y: y + 5, turn: 0, kind: EKSPRESOWKA, n: 12, przekroj: 5} as const
    for (const zly of [
      {type: 'nie-ma'},
      {n: 3},
      {n: ESTAKADA.max + 1},
      {n: 1e9},
      {przekroj: 99},
      {przekroj: 6},
      {kind: 0},
      {kind: 77},
      {x: 1e8},
      {turn: 0.5},
      {x: Number.NaN}
    ])
      expect(g.game.act(p.id, {...dobry, ...zly} as never)).toMatchObject({ok: false})
    expect(g.world.spis.all.size).toBe(0)
    p.level = 1
    expect(g.game.act(p.id, dobry)).toMatchObject({ok: false})
    p.level = 60
    p.money = 10
    expect(g.game.act(p.id, dobry)).toMatchObject({ok: false})
    expect(g.world.spis.all.size).toBe(0)
  })

  it('szeroka droga i zwykła ulica podchodzą do tego samego portu', () => {
    const {g, p, x, y} = pustkowie()
    expect(g.game.act(p.id, {t: 'wezel', type: 'koniczyna', x: x + 10, y: y + 10, turn: 0, kind: EKSPRESOWKA})).toMatchObject({ok: true})
    const w = [...g.world.spis.all.values()][0]!
    // Ulica 1+1 dochodzi do dwupasmowego portu: obie pary pasów zbiegają się w jedną
    const path = Array.from({length: 5}, (_, i): [number, number] => [w.x - 5 + i + 1, w.y + 7])
    expect(
      planujDroge(
        g.world,
        path.map(([a, b]) => ({x: a, y: b})),
        roadKind('asfalt'),
        0,
        p.id
      ).error
    ).toBeNull()
    expect(g.game.act(p.id, {t: 'droga', path, kind: roadKind('asfalt')})).toMatchObject({ok: true})
    const plyta = g.world.spis.plyta(w)
    const konce = plyta.pasy.filter(o => o.do > 0 && Math.abs(o.linia.p.at(-4)! - w.x) < 0.01)
    expect(new Set(konce.map(o => o.do)).size).toBe(1)
  })
})

describe('poziomy', () => {
  const droga = (t: string, turnBy = 0): ReturnType<typeof postaw> => postaw(typWezla(t)!, turnBy)

  it('auto pamięta, czy jedzie górą, czy dołem', () => {
    const {g, w} = droga('koniczyna')
    const {spis} = g.world
    // Na wschód górą
    let z = 0
    const [cx, cy] = [w.x + 8, w.y + 8]
    let top = 0
    for (let x = w.x - 1; x < w.x + 17; x += 0.1) {
      const next = spis.krok(x - 0.1, cy + 0.5, z, x, cy + 0.5, 0.3, 0.1)
      expect(next, `x ${x - cx}`).not.toBeNull()
      z = next!
      top = Math.max(top, z)
    }
    expect(top).toBeGreaterThan(0.7)
    expect(z).toBeLessThan(0.03)
    // Na południe dołem, w poprzek tego samego miejsca
    for (let y = w.y - 1; y < w.y + 17; y += 0.1) {
      z = spis.krok(cx - 0.5, y - 0.1, z, cx - 0.5, y, 0.3, 0.1)!
      expect(z).toBeLessThan(0.03)
    }
  })

  it('z estakady nie da się zejść bokiem, a pod nią da się przejść', () => {
    const {g, w} = droga('estakada')
    const {spis} = g.world
    const mid = {x: w.x + 7, y: w.y + 1}
    const top = nadPolami(w).find(q => q.x === mid.x)!.z
    expect(spis.krok(mid.x, mid.y + 0.4, top, mid.x, mid.y + 1.2)).toBeNull()
    let z: number | null = 0
    for (let y = w.y - 2; y < w.y + 4; y += 0.1) z = z === null ? null : spis.krok(mid.x, y - 0.1, z, mid.x, y)
    expect(z).toBe(0)
    // W murze najazdu nie ma przejścia
    let [ramp, y] = [0 as number | null, w.y - 2]
    for (; y < w.y + 4 && ramp !== null; y += 0.05) ramp = spis.krok(w.x + 1.5, y - 0.05, ramp, w.x + 1.5, y)
    expect(ramp).toBeNull()
  })

  it('spacer po estakadzie nie zrzuca gracza, a serwer zna jego wysokość', () => {
    const {g, w} = droga('estakada')
    const p = [...g.world.players.values()][0]!
    g.put(p, w.x - 1, w.y + 1)
    for (let i = 0; i < 80; i++) {
      g.run(0.2)
      g.game.walk(p.id, p.x + 0.2, p.y, false)
      if (i === 40) expect(p.z).toBeGreaterThan(1)
    }
    expect(p.x).toBeGreaterThan(w.x + 14)
    expect(p.z).toBeUndefined()
  })
})

it('cennik: każdy węzeł kosztuje więcej niż zwykłe skrzyżowanie, a im większy, tym drożej', () => {
  const cena = (id: string): number => cenaWezla(wezel(typWezla(id)!, 0, 0))
  expect(cena('rondo-mini')).toBeLessThan(cena('rondo'))
  expect(cena('rondo')).toBeLessThan(cena('rondo-2'))
  expect(cena('diament')).toBeLessThan(cena('koniczyna'))
  expect(cena('koniczyna')).toBeLessThan(cena('spaghetti'))
  expect(cena('spaghetti')).toBeLessThan(cena('platanina'))
  expect(PRZEKROJE.length).toBeLessThan(32)
  expect(bit(0)).toBe(1)
})
