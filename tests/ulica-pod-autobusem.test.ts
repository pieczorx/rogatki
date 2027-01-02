import {describe, expect, it} from 'vitest'
import {ruchOf} from '../src/server/sim/autobusy.ts'
import type {Auto, Station, Train} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {type Motion, poseAt} from '../src/shared/motion.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {pasOf, Szlak} from '../src/shared/szlak.ts'
import {dajMaterialy, dokoncz} from './pomoc.ts'
import {type Ulice, ulice} from './ulice.ts'

const przekroj = (nazwa: string): number => PRZEKROJE.find(p => p.name === nazwa)!.id
const JEDNOKIERUNKOWA = przekroj('Jednokierunkowa')
/** Zwykła jezdnia ma po jednym pasie w każdą stronę */
const ZWYKLA = 0

const AUTO = {type: 'maluch', color: '#c33', plate: 'X', angle: 0, v: 0, fuel: 1, driver: null, siren: false}

const naPasie = (m: Ulice, t: Train): boolean => ruchOf(m.g.game).nawi.istnieje(pasOf(t.motion.szlak!.odc[t.motion.seg]!))

/** Obwodnica dookoła, żeby z każdego przystanku było którędy wrócić, a w niej ulica, którą się przebudowuje */
function miasteczko(pod: number): Ulice & {a: Station; b: Station; przebuduj(na: number): void} {
  const m = ulice(50)
  const przebuduj = (na: number): void => m.ulica({x: 4, y: 10}, {x: 30, y: 10}, na)
  przebuduj(pod)
  m.ulica({x: 30, y: 10}, {x: 30, y: 20})
  m.ulica({x: 30, y: 20}, {x: 4, y: 20})
  m.ulica({x: 4, y: 20}, {x: 4, y: 10})
  return {...m, a: m.przystanek(12, 10, 2, 4), b: m.przystanek(18, 20, 2, 4), przebuduj}
}

/** Autobus na placu zajezdni, która stoi frontem do przebudowywanej ulicy */
function zPlacu(pod: number): ReturnType<typeof miasteczko> & {t: Train} {
  const m = miasteczko(pod)
  const {size} = buildingType('zajezdnia-autobusowa')
  m.g.put(m.p, 20, 10)
  dajMaterialy(m.g, m.p, 'zajezdnia-autobusowa')
  const {id} = m.g.do(m.p, {t: 'budynek', type: 'zajezdnia-autobusowa', x: 18, y: 10 - size, turn: 0})
  dokoncz(m.g)
  const t = m.g.world.trains.get(m.g.do(m.p, {t: 'kup-pociag', vehicle: 'volvo-hybryda', depot: id!}).id!)!
  m.g.run(1)
  expect(poseAt(t.motion).y).toBeLessThan(10)
  return {...m, t}
}
const ruszaWKurs = ({g, kurs, a, b, t}: ReturnType<typeof zPlacu>): void => {
  kurs(t, a, b)
  expect(g.run(180, () => t.status === 'stacja')).toBe(true)
}

describe('przebudowa ulicy, na której stoi autobus', () => {
  for (const [z, na] of [
    [JEDNOKIERUNKOWA, ZWYKLA],
    [ZWYKLA, JEDNOKIERUNKOWA]
  ] as const)
    it(`autobus bez kierowcy przesiada się na nowy pas i dostaje kurs (${z} na ${na})`, () => {
      const m = miasteczko(z)
      const t = m.autobus('volvo-hybryda', m.a)
      m.g.run(1)
      const was = poseAt(t.motion)
      m.przebuduj(na)
      m.g.run(1)
      expect(naPasie(m, t)).toBe(true)
      const teraz = poseAt(t.motion)
      expect(Math.hypot(teraz.x - was.x, teraz.y - was.y)).toBeLessThan(0.5)
      expect(Math.cos(teraz.angle - was.angle)).toBeGreaterThan(0.99)
      m.kurs(t, m.a, m.b)
      expect(m.g.run(120, () => t.status === 'stacja' && t.next === 0 && Math.abs(poseAt(t.motion).y - 20.5) < 1)).toBe(true)
    })

  it('gracz za kierownicą dalej może ruszyć', () => {
    const m = miasteczko(JEDNOKIERUNKOWA)
    const t = m.autobus('volvo-hybryda', m.a)
    m.g.put(m.p, 12, 10)
    m.g.do(m.p, {t: 'wsiadz', train: t.id})
    m.g.run(1)
    m.przebuduj(ZWYKLA)
    // Budowa przenosi gracza w świecie testu, a za kierownicą siedzi dalej
    expect(m.p.riding).toBe(t.id)
    m.g.run(1)
    expect(naPasie(m, t)).toBe(true)
    const {x} = poseAt(t.motion)
    m.g.game.drive(m.p.id, {throttle: 1, steer: 0})
    m.g.run(4)
    expect(poseAt(t.motion).x).toBeGreaterThan(x + 4)
  })

  it('autobus, który utknął w zapisie sprzed poprawki, wraca na pas sam', () => {
    const m = miasteczko(JEDNOKIERUNKOWA)
    const t = m.autobus('volvo-hybryda', m.a)
    m.g.run(1)
    const stary = JSON.parse(JSON.stringify(t.motion)) as Omit<Motion, 'szlak'>
    const {odc} = t.motion.szlak!
    m.przebuduj(ZWYKLA)
    t.motion = {...stary, szlak: new Szlak([...odc])}
    expect(naPasie(m, t)).toBe(false)
    m.g.run(1)
    expect(naPasie(m, t)).toBe(true)
  })

  it('robota na innej ulicy nie rusza autobusu z miejsca', () => {
    const m = miasteczko(ZWYKLA)
    const t = m.autobus('volvo-hybryda', m.a)
    m.g.run(1)
    const {motion} = t
    const was = poseAt(motion)
    m.ulica({x: 14, y: 10}, {x: 14, y: 4})
    m.ulica({x: 30, y: 20}, {x: 40, y: 20}, JEDNOKIERUNKOWA)
    m.g.run(1)
    expect(t.motion).toBe(motion)
    expect(poseAt(t.motion)).toEqual(was)
  })

  it('jadący autobus dojeżdża do przebudowanego kawałka i jeździ dalej', () => {
    const m = miasteczko(JEDNOKIERUNKOWA)
    const t = m.autobus('volvo-hybryda', m.a)
    m.kurs(t, m.a, m.b)
    m.g.run(30, () => t.motion.v > 2 && Math.abs(poseAt(t.motion).y - 10.5) < 0.5)
    expect(t.motion.v).toBeGreaterThan(2)
    m.przebuduj(ZWYKLA)
    let kursy = 0
    let {next} = t
    m.g.run(240, () => {
      if (t.next !== next) kursy++
      next = t.next
    })
    expect(kursy).toBeGreaterThan(3)
    expect(t.garaz).toBeUndefined()
  })

  it('z placu zajezdni da się wyjechać także na przebudowaną ulicę', () => {
    const m = zPlacu(JEDNOKIERUNKOWA)
    const was = poseAt(m.t.motion)
    m.przebuduj(ZWYKLA)
    m.g.run(1)
    // Stoi na placu tam, gdzie stał, tylko wyjazd prowadzi już na nowy pas
    expect(poseAt(m.t.motion)).toEqual(was)
    ruszaWKurs(m)
  })

  it('zburzona i położona na nowo ulica przed zajezdnią też wypuszcza autobus', () => {
    const m = zPlacu(ZWYKLA)
    const was = poseAt(m.t.motion)
    m.g.put(m.p, 20, 10)
    m.g.do(m.p, {t: 'zburz-droge', tiles: Array.from({length: 12}, (_, i): [number, number] => [15 + i, 10])})
    m.g.run(5)
    expect(poseAt(m.t.motion)).toEqual(was)
    m.przebuduj(ZWYKLA)
    m.g.run(1)
    ruszaWKurs(m)
  })

  it('gdy na nowym pasie nie ma miejsca, autobus czeka i przesiada się, jak tylko się zrobi', () => {
    const m = miasteczko(JEDNOKIERUNKOWA)
    const t = m.autobus('volvo-hybryda', m.a)
    m.g.run(1)
    const was = poseAt(t.motion)
    // Oba krawężniki zastawione, jak pod stadionem
    const auta = Array.from({length: 108}, (_, i): Auto => {
      const a: Auto = {...AUTO, id: m.g.world.newId(), owner: m.p.id, x: 4 + (i >> 1) / 2, y: i % 2 ? 10.25 : 10.75}
      m.g.world.addAuto(a)
      return a
    })
    m.przebuduj(ZWYKLA)
    m.g.run(5)
    expect(poseAt(t.motion)).toEqual(was)
    for (const a of auta) m.g.world.removeAuto(a)
    m.g.run(5)
    expect(naPasie(m, t)).toBe(true)
  })
})
