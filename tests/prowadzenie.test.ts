import {beforeAll, describe, expect, it} from 'vitest'
import {AUTA, plansza, przejedz, type Trasa} from '../scripts/jazda.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {type Pedals, type Rig, roll, RUN_OVER} from '../src/shared/jazda.ts'
import {naLiczniku, zLicznika} from '../src/shared/licznik.ts'
import {naLinii, type Plyta} from '../src/shared/pasy.ts'
import {krawedz} from '../src/shared/prowadzenie.ts'
import type {PlytaWezla} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import type {World} from '../src/server/world.ts'
import {losoweMiasto, nawierzchnia, ulice, type Ulice} from './ulice.ts'

const FPS = 60
const golf = autoType('golf')
const PROSTO: Pedals = {gas: 1, brake: 0, wheel: 0, hand: false}

/** Długa prosta na wschód w wierszu 10 i jedna autostrada w wierszu 30 */
let m: Ulice
let w: World
beforeAll(() => {
  m = ulice(80)
  w = m.g.world
  w.townAt = () => null
  m.ulica({x: 0, y: 10}, {x: 60, y: 10})
  m.ulica({x: 0, y: 30}, {x: 60, y: 30}, 5, 'autostrada')
})

/** Jedzie, aż minie czas, i mówi, gdzie i jak szybko przekroczyło krawędź; `bok` liczy się od osi prawego pasa w prawo */
function jazda(r: Rig, p: Partial<Pedals> | ((t: number) => Partial<Pedals>), s: number, os: number, half: number, view = w) {
  let zjazd: {t: number; v: number} | null = null
  const boki: number[] = []
  for (let n = 0; n < s * FPS; n++) {
    roll(r, {...PROSTO, ...(typeof p === 'function' ? p(n / FPS) : p)}, golf, view, 1 / FPS)
    boki.push(r.y - os)
    if (!zjazd && r.y - os > half) zjazd = {t: n / FPS, v: Math.hypot(r.v, r.side)}
  }
  return {zjazd, boki}
}
const naUlicy = (v: number, kat = 0): Rig => ({x: 5, y: 10.638, angle: kat, v, side: 0, wheel: 0})
/** Środek auta za tą linią to już całe koło na chodniku */
const KRAWEZNIK = 0.152

describe('ograniczniki przy krawędzi jezdni', () => {
  it('kto na ulicy jedzie ponad 50 na godzinę i zagapi się w bok, ten zostaje na jezdni', () => {
    for (const kmh of [50, 70, 90, 120])
      for (const kat of [0.05, 0.15, 0.3]) {
        const {zjazd} = jazda(naUlicy(zLicznika(kmh), kat), {wheel: 0}, 1.5, 10.638, KRAWEZNIK)
        expect(zjazd, `${kmh} km/h, ${kat}`).toBeNull()
      }
    // Sama fizyka bez pasów: to samo auto jest na chodniku
    const goly = {
      now: 0,
      spis: w.spis,
      kind: () => Terrain.GRASS,
      road: w.road.bind(w),
      blocked: () => false,
      bridgeInfo: () => undefined,
      surface: w.surface.bind(w)
    }
    expect(jazda(naUlicy(zLicznika(70), 0.15), {}, 1.5, 10.638, KRAWEZNIK, goly as unknown as World).zjazd).not.toBeNull()
  })

  it('wolniej zjeżdża się normalnie, na obie strony i tyłem', () => {
    for (const kmh of [10, 25, 37]) {
      const r = naUlicy(zLicznika(kmh), 0.5)
      const {zjazd} = jazda(r, {gas: 0.2}, 1, 10.638, KRAWEZNIK)
      expect(zjazd?.t, `${kmh} km/h`).toBeLessThan(0.9)
    }
    const r = naUlicy(-1.5, -0.6)
    jazda(r, {gas: 0, brake: 1}, 1.5, 10.638, KRAWEZNIK)
    expect(r.y).toBeGreaterThan(10.9)
  })

  it('kto uparcie skręca, ten zwalnia i zjeżdża, więc nikt nie jest uwięziony, a na chodnik nie wpada z rozpędu', () => {
    for (const kmh of [60, 90, 130]) {
      const {zjazd} = jazda(naUlicy(zLicznika(kmh)), {wheel: 1}, 4, 10.638, KRAWEZNIK + 0.1)
      expect(zjazd, `${kmh} km/h`).not.toBeNull()
      expect(zjazd!.t).toBeLessThan(1.5)
      expect(zjazd!.v).toBeLessThan(RUN_OVER + 0.05)
    }
  })

  it('na autostradzie łapie wcześniej i mocniej, a zjechać da się dopiero powoli', () => {
    const q = naLinii(w.mapa.na(5, 30)[0]!.odcinki.find(o => o.wjazd === 2 && o.nr >= 0)!.linia, 0.5, {x: 0, y: 0, z: 0, angle: 0})
    // Najdalszy pas w prawo i krawędź asfaltu za nim
    const pasy = w.mapa.na(5, 30)[0]!.odcinki.filter(o => Math.cos(o.linia.p[3]!) > 0.9)
    const os = Math.max(...pasy.map(o => o.linia.p[1]!))
    const start = (kmh: number, kat: number): Rig => ({x: q.x, y: os, angle: kat, v: zLicznika(kmh), side: 0, wheel: 0})
    let brzeg = os
    while ((krawedz(w, 5.5, brzeg, 0, 0)?.wystaje ?? 1) < 0) brzeg += 0.01
    for (const kmh of [45, 90, 140])
      for (const kat of [0.1, 0.4]) {
        const r = start(kmh, kat)
        const {boki} = jazda(r, {}, 1.2, brzeg, 9)
        expect(Math.max(...boki), `${kmh} km/h, ${kat}`).toBeLessThan(0.08)
        expect(Math.abs(Math.sin(r.angle))).toBeLessThan(0.12)
      }
    const wolno = jazda(start(20, 0.6), {gas: 0.1}, 2, brzeg, 0.1)
    expect(wolno.zjazd).not.toBeNull()
  })

  it('przy krawędzi auto sunie gładko, bez drżenia', () => {
    for (const [kmh, wheel] of [
      [55, 0.1],
      [70, 0.15],
      [110, 0.3]
    ] as const) {
      const {boki} = jazda(naUlicy(zLicznika(kmh)), {wheel, gas: 0.6}, 2, 10.638, 9)
      const kroki = boki.slice(1).map((b, i) => b - boki[i]!)
      const zwroty = kroki.slice(1).filter((d, i) => d * kroki[i]! < 0 && Math.abs(d - kroki[i]!) > 2e-4).length
      expect(zwroty, `${kmh} km/h`).toBeLessThan(4)
      expect(Math.max(...kroki.slice(1).map((d, i) => Math.abs(d - kroki[i]!)))).toBeLessThan(0.02)
    }
  })

  it('na końcu drogi jedzie się dalej prosto', () => {
    const r: Rig = {x: 57, y: 10.638, angle: 0, v: 5, side: 0, wheel: 0}
    jazda(r, {}, 1.5, 10.638, 9)
    expect(r.x).toBeGreaterThan(62)
    expect(Math.abs(r.angle)).toBeLessThan(0.02)
  })

  it('środek każdego pasa leży na jezdni: na skosach, skrzyżowaniach, rondach, alejach i węzłach', () => {
    const swiaty = [w, plansza().m.g.world, losoweMiasto(1).g.world, losoweMiasto(4).g.world]
    const q = {x: 0, y: 0, z: 0, angle: 0}
    for (const [nr, s] of swiaty.entries()) {
      const plyty = new Set<Plyta>()
      for (let y = -2; y < 110; y++) for (let x = -2; x < 110; x++) for (const p of s.mapa.na(x, y)) plyty.add(p)
      const zle: string[] = []
      for (const p of plyty)
        for (const o of p.rodzaj === 'wezel' ? (p as PlytaWezla).pasy : p.odcinki)
          for (let at = 0.02; at < o.linia.long; at += 0.13) {
            naLinii(o.linia, at, q)
            const k = krawedz(s, q.x, q.y, q.z, q.angle)
            if (!k || k.wystaje > 0) zle.push(`${p.rodzaj} ${q.x.toFixed(2)},${q.y.toFixed(2)}: ${k?.wystaje.toFixed(2)}`)
          }
      expect(plyty.size).toBeGreaterThan(50)
      expect(zle.slice(0, 5), `świat ${nr}`).toEqual([])
    }
  })
})

const bezRak = (r: Rig, s: number, view: World, pomoc = true): Rig => {
  for (let n = 0; n < s * FPS; n++) roll(r, {gas: r.v < 2.5 ? 0.5 : 0, brake: 0, wheel: 0, hand: false, pomoc}, golf, view, 1 / FPS)
  return r
}

/** Prawym pasem od początku trasy na wschód */
const start = (t: Trasa): Rig => ({x: t.od.x, y: t.od.y + 0.638, angle: 0, v: 2, side: 0, wheel: 0})
const xy = (r: Rig): [number, number] => [r.x, r.y]
/** O ile obróciło się auto, gdy ktoś cały czas skręca w lewo */
const kat = (pomoc: boolean, v: number, s: number): number => {
  const r = naUlicy(v)
  for (let n = 0; n < s * FPS; n++) roll(r, {gas: 0.3, brake: 0, wheel: -1, hand: false, pomoc}, golf, w, 1 / FPS)
  return -r.angle
}

describe('wspomaganie skręcania', () => {
  it('bez rąk na kierownicy auto samo trzyma pas na skosie i na łuku', () => {
    const {m: p, trasy} = plansza()
    const skos = trasy.find(t => t.nazwa === 'skos')!
    const r = bezRak(start(skos), 6, p.g.world)
    expect(krawedz(p.g.world, r.x, r.y, 0, r.angle)!.wystaje).toBeLessThan(0)
    expect(r.y).toBeGreaterThan(27)
    expect(krawedz(p.g.world, ...xy(bezRak(start(skos), 6, p.g.world, false)), 0, 0)?.wystaje ?? 1).toBeGreaterThan(0)
  })

  it('kto sam kręci, ten skręca: wyjeżdża z pasa, zawraca i parkuje tak samo jak bez wspomagania', () => {
    for (const v of [0.5, 1.5, 2.5]) expect(kat(true, v, 0.8), `${v}`).toBeGreaterThan(kat(false, v, 0.8) * 0.75)
    expect(kat(true, 1, 1.6)).toBeGreaterThan(Math.PI * 0.9)
  })

  it('wyłączone w ustawieniach nie robi nic', () => {
    const [a, b] = [naUlicy(3, 0.2), naUlicy(3, 0.2)]
    roll(a, {...PROSTO, pomoc: false}, golf, w, 1 / FPS)
    roll(b, PROSTO, golf, w, 1 / FPS)
    expect(a).toEqual(b)
  })

  it('ten sam kierowca wypada z drogi kilka razy rzadziej niż na samej fizyce', () => {
    const {m: p, trasy} = plansza()
    const suma = {surowo: 0, pomoc: 0}
    for (const t of trasy.slice(0, 5))
      for (const a of AUTA) {
        suma.surowo += przejedz(p, t, a, true, 1).groznie
        suma.pomoc += przejedz(p, t, a, false, 1).groznie
      }
    expect(suma.surowo).toBeGreaterThan(60)
    expect(suma.pomoc).toBeLessThan(suma.surowo / 8)
  }, 60_000)
})

it('licznik, znaki i salon liczą tak samo', () => {
  expect(naLiczniku(7)).toBe(110)
  expect(naLiczniku(zLicznika(50))).toBe(50)
  expect(nawierzchnia('autostrada')).toBeGreaterThan(0)
})
