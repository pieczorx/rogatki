import {Scene, Sprite} from 'three'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {tankowanie} from '../src/client/cechy/tankowanie.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import {PusteStacje} from '../src/client/render/dystrybutory.ts'
import {Floats} from '../src/client/render/floats.ts'
import {Goscie} from '../src/client/render/ladowarki.ts'
import {ui} from '../src/client/state.ts'
import {naleje, zbiornikU} from '../src/client/tankowanie.ts'
import {world} from '../src/client/world.ts'
import {nalej, stacjaOf, zasob} from '../src/server/sim/paliwo.ts'
import type {Building, Player} from '../src/server/types.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {CHUNK, chunkAt} from '../src/shared/geo.ts'
import {fillCost, marginFor} from '../src/shared/jazda.ts'
import {maZbiornik} from '../src/shared/paliwo.ts'
import {TestGame} from './pomoc.ts'

// Paliwo po stronie gracza: ekran ma mówić to samo, co potem zrobi serwer

vi.mock('../src/client/render/labels.ts', async original => ({
  ...(await original<object>()),
  label: (text: string) => Object.assign(new Sprite(), {name: text}),
  setLabel: () => {},
  sizeLabel: () => {}
}))
vi.mock('../src/client/ui/uklad.ts', () => ({uklad: {ciasno: false, dotyk: false, lezy: false}}))
vi.mock('../src/client/reklamy.ts', () => ({reklama: {trwa: false}, przerwa: () => {}}))

const MALUCH = autoType('maluch')
const koszt = (part: number): number => fillCost(MALUCH, part)
let g: TestGame
let p: Player
let gminna: Building

function pokaz(): void {
  world.reset(g.world.gen.seed)
  world.putTowns([...g.world.towns.values()].map(t => g.game.townInfo(t)))
  for (const dx of [-CHUNK, 0, CHUNK])
    for (const dy of [-CHUNK, 0, CHUNK]) world.addChunk(g.game.chunkInfo(chunkAt(gminna.x + dx, gminna.y + dy)))
  ui.me = g.game.welcome(p).me
  ui.clockShift = 0
}
function slupek(owner: number | null, x: number, y: number, paliwo: number): Building {
  const b: Building = {id: g.world.newId(), type: 'dystrybutor', x, y, town: null, owner, stock: {paliwo}, staff: 0}
  g.world.addBuilding(b)
  return b
}
const podpowiedz = (b: Building, bak: number): {text: string; run: () => void} => {
  let out: {text: string; run: () => void} | undefined
  const lej = (): void => {}
  tankowanie((_id, _icon, text, run) => (out = {text, run}), world.buildings.get(b.id)!, bak, koszt, 'Zatankuj', lej)
  return out!
}

beforeEach(() => {
  g = new TestGame(undefined, 1)
  p = g.join('tankujacy')
  Object.assign(p, {level: 30, money: 1e6})
  gminna = [...g.world.buildings.values()].find(b => b.owner === null && maZbiornik(buildingType(b.type)))!
})

describe('zbiornik na ekranie', () => {
  it('liczy się tak samo jak na serwerze', () => {
    const q = g.join('obcy')
    const a = slupek(p.id, gminna.x + 20, gminna.y, 7)
    slupek(p.id, gminna.x + 24, gminna.y, 30)
    slupek(q.id, gminna.x + 22, gminna.y + 2, 99)
    pokaz()
    for (const b of [a, gminna]) {
      const z = zbiornikU(world.buildings.get(b.id)!)!
      const s = stacjaOf(g.game, b)!
      expect(z.stanowiska.map(o => o.id).sort()).toEqual(s.stanowiska.map(o => o.id).sort())
      expect(z.miejsce).toBe(s.miejsce)
      expect(z.jest).toBe(zasob(g.game, b))
    }
  })

  it('obiecuje dokładnie tyle paliwa, ile serwer naleje', () => {
    const moja = slupek(p.id, gminna.x + 20, gminna.y, 0)
    for (const [ile, bak] of [
      [60, 0.1],
      [1, 0.1],
      [0, 0.1],
      [0.4, 0.6]
    ] as const)
      for (const b of [gminna, moja]) {
        b.stock.paliwo = ile
        pokaz()
        const obiecane = naleje(world.buildings.get(b.id)!, bak, koszt)
        // Serwer leje po trochu, dopóki jest co
        let nalane = 0
        for (let i = 0; i < 400 && bak + nalane < 1; i++) {
          const {part} = nalej(g.game, b, p.id, bak + nalane, Math.min(0.01, 1 - bak - nalane), koszt, 0, () => true) as {part: number}
          if (!(part > 0)) break
          nalane += part
        }
        expect(Math.abs(nalane - obiecane), `${b.owner} ${ile} ${bak}`).toBeLessThan(0.02)
      }
  })

  it('u siebie za darmo, u obcych z prowizją, a na suchej stacji bez ceny', () => {
    const q = g.join('obcy')
    const moja = slupek(p.id, gminna.x + 20, gminna.y, 50)
    const cudza = slupek(q.id, gminna.x + 20, gminna.y + 9, 50)
    const sucha = slupek(q.id, gminna.x + 20, gminna.y + 20, 0)
    pokaz()
    expect(podpowiedz(moja, 0.2).text).toMatch(/^Zatankuj: 0\s/)
    const cena = Math.ceil(koszt(0.8) * (1 + marginFor(cudza, p.id)))
    expect(podpowiedz(cudza, 0.2).text).toContain(`${cena}`)
    const pusto = podpowiedz(sucha, 0.2)
    expect(pusto.text).toBe('Brak paliwa')
    pusto.run()
    expect(ui.panel).toMatchObject({kind: 'budynek', id: sucha.id})
  })
})

describe('stacja z ulicy', () => {
  const klatka = (o: Partial<Frame> = {}): Frame => ({dt: 1, x: gminna.x, y: gminna.y, grow: 1, ...o}) as Frame

  it('sucha ma jedną tabliczkę na całą stację, a dolana ją gubi', () => {
    const a = slupek(p.id, gminna.x + 6, gminna.y + 8, 0)
    slupek(p.id, gminna.x + 10, gminna.y + 8, 0)
    pokaz()
    const scena = new Scene()
    const puste = new PusteStacje(scena)
    puste.update(klatka())
    expect(scena.children.map(s => s.name)).toEqual(['Brak paliwa'])
    world.putZbiornik(a.id, 20)
    puste.update(klatka())
    expect(scena.children).toEqual([])
  })

  it('mieszkaniec płaci właścicielowi, a postronny nie widzi cudzych pieniędzy', () => {
    pokaz()
    const scena = new Scene()
    const napisy = new Floats(scena)
    const kwoty = vi.spyOn(napisy, 'add')
    const goscie = new Goscie(scena, napisy)
    vi.useFakeTimers()
    try {
      vi.setSystemTime(1_800_000_000_000)
      const jazda = (): void => {
        for (let i = 0; i < 200; i++) {
          vi.advanceTimersByTime(100)
          goscie.update(klatka({dt: 0.1}))
        }
      }
      world.emit('effect', {t: 'tankuje', id: gminna.id, amount: 9, player: p.id + 1, los: 4})
      jazda()
      expect(kwoty).not.toHaveBeenCalled()
      world.emit('effect', {t: 'tankuje', id: gminna.id, amount: 9, player: p.id, los: 4})
      jazda()
      expect(kwoty).toHaveBeenCalledTimes(1)
      expect(kwoty.mock.calls[0]![3]).toContain('9')
    } finally {
      vi.useRealTimers()
    }
  })
})
