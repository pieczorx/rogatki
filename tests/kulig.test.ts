import {beforeEach, describe, expect, it} from 'vitest'
import {fleetOf, own} from '../src/server/sim/auta.ts'
import {peopleOn} from '../src/server/sim/kulig.ts'
import type {Auto, Player} from '../src/server/types.ts'
import {SEASON_MS} from '../src/shared/climate.ts'
import {KULIG_LUDZI, KULIG_MS, silaOf, zasypane} from '../src/shared/skutki.ts'
import {TestGame} from './pomoc.ts'

let g: TestGame
let p: Player
let a: Auto
let home: {x: number; y: number}

/** Chwila, od której przez trzy minuty leży dość śniegu (albo wcale) */
function moment(snow: boolean): number {
  const land = g.world.biome(home.x, home.y)
  for (let t = g.now; t < g.now + SEASON_MS * 8; t += 20_000) {
    const all = Array.from({length: 10}, (_, i) => t + i * 20_000)
    if (all.every(one => (snow ? zasypane(land, one) : silaOf('zaspy', land, one) === 0))) return t
  }
  throw new Error('Nie ma takiej chwili')
}

/** Jedzie prosto tam i z powrotem w granicach miejscowości, po trzy pola na sekundę; `bend` to skręt w radianach na sekundę */
function ride(seconds: number, bend = 0): void {
  let t = 0
  g.run(seconds, () => {
    t += 0.1
    const lap = (t * 3) % 24
    g.world.moveAuto(a, home.x + 0.5 + (lap < 12 ? lap : 24 - lap), home.y + 0.5)
    a.angle += bend * 0.1
    a.v = 3
  })
  a.v = 0
}

beforeEach(() => {
  g = new TestGame()
  p = g.join('kierowca')
  p.money = 0
  home = g.world.towns.get(g.world.spawnTown!)!
  a = {
    id: g.world.newId(),
    type: 'maluch',
    color: '#fff',
    plate: 'KU LIG 1',
    owner: p.id,
    x: home.x + 0.5,
    y: home.y + 0.5,
    angle: 0,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  g.world.addAuto(a)
  own(fleetOf(g.game), a)
  g.put(p, home.x, home.y)
})

describe('kulig', () => {
  it('potrzebuje auta, śniegu i postoju', () => {
    g.now = moment(false)
    g.run(0.2)
    expect(g.refusal(p, {t: 'kulig'})).toMatch(/Nie prowadzisz/)
    g.do(p, {t: 'wsiadz-auto', auto: a.id})
    expect(g.refusal(p, {t: 'kulig'})).toMatch(/Bez śniegu/)
    g.now = moment(true)
    g.run(0.2)
    a.v = 3
    expect(g.refusal(p, {t: 'kulig'})).toMatch(/stań/)
    a.v = 0
    g.do(p, {t: 'kulig'})
    expect(g.game.autoInfo(a).kulig).toBe(KULIG_LUDZI)
  })

  it('goście płacą za pola, na końcu dają napiwek, a potem mają przerwę', () => {
    g.now = moment(true)
    g.run(0.2)
    g.do(p, {t: 'wsiadz-auto', auto: a.id})
    g.do(p, {t: 'kulig'})
    ride(75)
    expect(peopleOn(g.game, a)).toBe(0)
    expect(g.game.autoInfo(a).kulig).toBeUndefined()
    // 160 pól po dwa złote i cztery napiwki, bez zawracania
    expect(p.money).toBeGreaterThan(300)
    expect(p.money).toBeLessThan(420)
    g.world.moveAuto(a, home.x + 0.5, home.y + 0.5)
    expect(g.refusal(p, {t: 'kulig'})).toMatch(/wytrzepują/)
    expect(KULIG_MS).toBeGreaterThan(75_000)
  })

  it('w ostrym zakręcie wypada ostatni, po jednym, aż zostaną puste sanki', () => {
    g.now = moment(true)
    g.run(0.2)
    g.do(p, {t: 'wsiadz-auto', auto: a.id})
    g.do(p, {t: 'kulig'})
    ride(6, 0.4)
    expect(peopleOn(g.game, a)).toBe(KULIG_LUDZI)
    ride(4, 1.8)
    expect(peopleOn(g.game, a)).toBeLessThan(KULIG_LUDZI)
    expect(peopleOn(g.game, a)).toBeGreaterThan(0)
    ride(30, 1.8)
    expect(peopleOn(g.game, a)).toBe(0)
    const fell = g
      .events('efekt')
      .map(e => e[1])
      .filter(e => e.t === 'zaspa')
    expect(fell.map(e => e.index)).toEqual([3, 2, 1, 0])
  })

  it('kto wysiądzie, ten kończy kulig', () => {
    g.now = moment(true)
    g.run(0.2)
    g.do(p, {t: 'wsiadz-auto', auto: a.id})
    g.do(p, {t: 'kulig'})
    g.do(p, {t: 'wysiadz-auto'})
    g.run(1.2)
    expect(peopleOn(g.game, a)).toBe(0)
  })
})
