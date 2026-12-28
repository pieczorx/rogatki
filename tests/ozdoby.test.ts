import {describe, expect, it} from 'vitest'
import {placeOzdoba} from '../src/server/do/ozdoby.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {OZDOBA_LIST, ozdobaType} from '../src/shared/catalog/ozdoby.ts'
import {DX, DY, type Point, SIDES} from '../src/shared/geo.ts'
import {onLane, PLOT_TRINKETS, trinketLimit} from '../src/shared/ozdoby.ts'
import {blaskAt, EFEKTY, type EfektId, isEfekt} from '../src/shared/swiatlo.ts'
import {isBuildable} from '../src/shared/worldgen.ts'
import {plotAt, plotCorner} from '../src/shared/ziemia.ts'
import {raise, TestGame} from './pomoc.ts'

/** Gracz z własną, pustą i płaską działką niedaleko miasta startowego */
function owner(store = new Store(':memory:')): {g: TestGame; p: Player; at: Point} {
  const g = new TestGame(store)
  const p = g.join('ola')
  const home = g.world.towns.get(g.world.spawnTown!)!
  for (let r = 8; r < 60; r += 4)
    for (const [dx, dy] of [
      [r, 0],
      [0, r],
      [-r, 0],
      [0, -r]
    ] as const) {
      const at = plotCorner(plotAt(home.x + dx, home.y + dy))
      const cells = Array.from({length: 16}, (_, i) => ({x: at.x + (i % 4), y: at.y + Math.floor(i / 4)}))
      const free = cells.every(
        c => isBuildable(g.world.kind(c.x, c.y)) && !g.world.blocked(c.x, c.y) && !g.world.road(c.x, c.y) && !g.world.rail(c.x, c.y)
      )
      if (!free) continue
      p.money = 1e6
      p.level = 10
      g.put(p, at.x + 1, at.y + 1)
      if (!g.game.act(p.id, {t: 'kup-dzialke', plot: plotAt(at.x, at.y), price: 1e6}).ok) continue
      p.money = 100_000
      return {g, p, at}
    }
  throw new Error('Nie ma pustej działki')
}

describe('drobiazgi', () => {
  it('stają na swojej działce, kosztują i oddają połowę', () => {
    const {g, p, at} = owner()
    const before = p.money
    const {id} = g.do(p, {t: 'postaw', type: 'latarnia', x: at.x + 1.5, y: at.y + 1.125, turn: 3})
    expect(p.money).toBe(before - 60)
    expect(g.world.ozdoby.get(id!)).toMatchObject({x: at.x + 1.5, y: at.y + 1.125, turn: 3, owner: p.id})
    expect(g.events('ozdoby').at(-1)![1][0]).toMatchObject({id, type: 'latarnia'})
    g.do(p, {t: 'zabierz-ozdobe', id: id!})
    expect(p.money).toBe(before - 30)
    expect(g.world.ozdoby.size).toBe(0)
    expect(g.world.trinkets.get(p.id)!.size).toBe(0)
  })

  it('brzydkie słowo nie trafia na żadną tablicę i nic nie kosztuje', () => {
    const {g, p, at} = owner()
    const no = 'Tego na tablicy nie napiszemy. Dzieci czytają.'
    const before = p.money
    const put = {t: 'postaw', type: 'tabliczka', x: at.x + 1.5, y: at.y + 1.5, turn: 0} as const
    expect(g.refusal(p, {...put, text: 'ku.rwa mać'})).toBe(no)
    expect(p.money).toBe(before)
    expect(g.world.ozdoby.size).toBe(0)
    const {id} = g.do(p, {...put, text: 'Pszczyna wita'})
    expect(g.refusal(p, {t: 'zmien-ozdobe', id: id!, text: 'k u r w a'})).toBe(no)
    expect(g.world.ozdoby.get(id!)!.text).toBe('Pszczyna wita')
    // Każda rzecz z miejscem na napis idzie tą samą drogą: neon odmawia razem z kolorem, a nie po jego zmianie
    const neon = g.do(p, {t: 'postaw', type: 'neon-stojak', x: at.x + 2.5, y: at.y + 2.5, turn: 0, color: '#112233', text: 'Bar'}).id!
    expect(g.refusal(p, {t: 'zmien-ozdobe', id: neon, color: '#ffffff', text: 'fuck'})).toBe(no)
    expect(g.world.ozdoby.get(neon)).toMatchObject({color: '#112233', text: 'Bar'})
    // Zmiana całej okolicy nie jest tylnym wejściem dla napisów
    g.do(p, {t: 'zmien-ozdoby', id: neon, color: '#445566', text: 'kurwa'} as never)
    expect(g.world.ozdoby.get(neon)).toMatchObject({color: '#445566', text: 'Bar'})
  })

  it('nie wchodzą na cudzą ziemię, poza siatkę ani na siebie', () => {
    const {g, p, at} = owner()
    const put = (x: number, y: number, more = {}): string => g.refusal(p, {t: 'postaw', type: 'latarnia', x, y, turn: 0, ...more})
    expect(put(at.x + 1.3, at.y + 1)).toBe('Złe pole')
    expect(put(Number.NaN, at.y)).toBe('Złe pole')
    expect(put(at.x + 1, at.y + 1, {turn: 9})).toBe('Źle obrócone')
    expect(put(at.x + 1, at.y + 1, {type: 'constructor'})).toBe('Nie ma takiej rzeczy')
    expect(put(at.x + 500, at.y)).toBe('Za daleko, trzeba podejść bliżej')
    g.do(p, {t: 'postaw', type: 'latarnia', x: at.x + 1, y: at.y + 1, turn: 0})
    expect(put(at.x + 1, at.y + 1)).toMatch('Tu już coś stoi')
    const q = g.join('ala')
    q.money = 1000
    g.put(q, at.x + 2, at.y + 2)
    expect(g.refusal(q, {t: 'postaw', type: 'latarnia', x: at.x + 2, y: at.y + 2, turn: 0})).toBe('To nie twoja działka')
    const [id] = [...g.world.ozdoby.keys()]
    expect(g.refusal(q, {t: 'zabierz-ozdobe', id: id!})).toBe('To nie twoje')
    expect(g.refusal(q, {t: 'zmien-ozdobe', id: id!, off: true})).toBe('To nie twoje')
  })

  it('zmieniają kolor, napis i efekt tylko wtedy, gdy rzecz na to pozwala', () => {
    const {g, p, at} = owner()
    const lamp = g.do(p, {t: 'postaw', type: 'hju-kula', x: at.x + 1, y: at.y + 1, turn: 0, color: '#FF0000'}).id!
    const sign = g.do(p, {t: 'postaw', type: 'tabliczka', x: at.x + 2, y: at.y + 1, turn: 0, text: '  Uwaga\u0007  krasnal '}).id!
    const get = (id: number): unknown => g.world.ozdoby.get(id)
    expect(get(lamp)).toMatchObject({color: '#ff0000'})
    expect(get(sign)).toMatchObject({text: 'Uwaga krasnal'})
    g.do(p, {t: 'zmien-ozdobe', id: lamp, color: 'javascript:alert(1)', effect: 'tecza', off: true})
    expect(get(lamp)).toMatchObject({color: '#ff0000', effect: 'tecza', off: true})
    g.do(p, {t: 'zmien-ozdobe', id: lamp, effect: 'toString' as never, off: false, text: 'nie wejdzie'})
    expect(get(lamp)).toEqual({
      id: lamp,
      type: 'hju-kula',
      x: at.x + 1,
      y: at.y + 1,
      turn: 0,
      owner: p.id,
      color: '#ff0000',
      effect: 'tecza'
    })
    g.do(p, {t: 'zmien-ozdobe', id: sign, color: '#00ff00', text: 'a'.repeat(500)})
    expect(g.world.ozdoby.get(sign)!.text).toHaveLength(ozdobaType('tabliczka').text!)
    expect(g.world.ozdoby.get(sign)!.color).toBeUndefined()
  })

  it('scena ustawia wszystkie własne lampki obok naraz', () => {
    const {g, p, at} = owner()
    const ids = [0, 1, 2].map(i => g.do(p, {t: 'postaw', type: 'hju-kula', x: at.x + 1 + i, y: at.y + 1, turn: 0}).id!)
    const sent = g.events('ozdoby').length
    g.do(p, {t: 'zmien-ozdoby', id: ids[0]!, scene: 'impreza'})
    const colors = ids.map(id => g.world.ozdoby.get(id)!.color)
    expect(new Set(colors).size).toBe(3)
    expect(g.world.ozdoby.get(ids[1]!)!.effect).toBe('puls')
    expect(g.events('ozdoby').length - sent).toBeLessThanOrEqual(4)
    g.do(p, {t: 'zmien-ozdoby', id: ids[0]!, off: true})
    expect(ids.every(id => g.world.ozdoby.get(id)!.off)).toBe(true)
  })

  it('mają granicę na działkę i na gracza', () => {
    const {g, p, at} = owner()
    p.money = 1e9
    const spots = Array.from({length: 32 * 32}, (_, i) => ({x: at.x + (i % 32) / 8, y: at.y + Math.floor(i / 32) / 8})).filter(
      (_, i) => i % 3 === 0
    )
    let n = 0
    for (const s of spots) if (g.game.act(p.id, {t: 'postaw', type: 'hju-kula', ...s, turn: 0}).ok) n++
    expect(n).toBe(Math.min(PLOT_TRINKETS, trinketLimit(p.level)))
  })

  it('ustępują domom, a po kupnie ziemi zostają z ziemią', () => {
    const {g, p, at} = owner()
    g.do(p, {t: 'postaw', type: 'latarnia', x: at.x + 1.5, y: at.y + 1.5, turn: 0})
    g.do(p, {t: 'postaw', type: 'latarnia', x: at.x + 3.5, y: at.y + 3.5, turn: 0})
    const b = raise(g, p, 'papowka', {x: at.x + 1, y: at.y + 1})
    expect(b).toMatchObject({x: at.x + 1, y: at.y + 1})
    expect(g.world.ozdoby.size).toBe(1)
    expect(g.events('bez-ozdoby')).toHaveLength(1)
  })

  it('przechodzą na nowego właściciela ziemi', () => {
    const {g, p, at} = owner()
    const {id} = g.do(p, {t: 'postaw', type: 'latarnia', x: at.x + 1.5, y: at.y + 1.5, turn: 0})
    g.do(p, {t: 'wystaw', plot: plotAt(at.x, at.y), price: 500})
    const q = g.join('ala')
    q.money = 1e6
    g.put(q, at.x + 1, at.y + 1)
    g.do(q, {t: 'kup-dzialke', plot: plotAt(at.x, at.y), price: 500})
    expect(g.world.ozdoby.get(id!)!.owner).toBe(q.id)
    expect([g.world.trinkets.get(p.id)!.size, g.world.trinkets.get(q.id)!.size]).toEqual([0, 1])
    g.do(q, {t: 'zmien-ozdobe', id: id!, off: true})
  })

  it('na ulicy stoją na chodniku, a nie na jezdni', () => {
    const g = new TestGame()
    const p = g.join('ola')
    p.money = 1e6
    p.level = 20
    // Pierwsza lepsza działka przy ulicy
    const home = g.world.towns.get(g.world.spawnTown!)!
    const view = g.world
    let done = false
    for (let i = 0; i < 1600 && !done; i++) {
      const [x, y] = [home.x - 20 + (i % 40), home.y - 20 + Math.floor(i / 40)]
      if (!view.road(x, y) || view.rail(x, y) || view.parcel(plotAt(x, y))) continue
      g.put(p, x, y)
      if (!g.game.act(p.id, {t: 'kup-dzialke', plot: plotAt(x, y), price: 1e6}).ok) continue
      expect(onLane(view, x + 0.5, y + 0.5)).toBe(true)
      expect(g.refusal(p, {t: 'postaw', type: 'latarnia', x: x + 0.5, y: y + 0.5, turn: 0})).toMatch('jezdni')
      const side = SIDES.find(d => !(view.road(x, y) & (1 << d)))
      if (side === undefined) continue
      g.do(p, {t: 'postaw', type: 'latarnia', x: x + 0.5 + DX[side] * 0.375, y: y + 0.5 + DY[side] * 0.375, turn: 0})
      done = true
    }
    expect(done).toBe(true)
  })

  it('zostają po ponownym uruchomieniu serwera', () => {
    const store = new Store(':memory:')
    const {g, p, at} = owner(store)
    placeOzdoba(g.game, p, {type: 'hju-kula', x: at.x + 1, y: at.y + 1, turn: 2, color: '#00ff00', effect: 'puls'})
    g.world.save()
    const again = new TestGame(store)
    expect([...again.world.ozdoby.values()]).toEqual([...g.world.ozdoby.values()])
    expect(again.world.trinkets.get(p.id)!.size).toBe(1)
  })
})

describe('efekty', () => {
  it('są takie same dla tej samej chwili i nigdy nie gasną na dobre', () => {
    for (const id of Object.keys(EFEKTY) as EfektId[]) {
      expect(isEfekt(id)).toBe(true)
      let sum = 0
      for (let i = 0; i < 400; i++) {
        const b = blaskAt(id, 1_800_000_000 + i * 0.05, 0.3, false)
        expect(b).toEqual(blaskAt(id, 1_800_000_000 + i * 0.05, 0.3, false))
        expect(b.k).toBeGreaterThanOrEqual(0)
        expect(b.k).toBeLessThan(1.6)
        sum += b.k
      }
      expect(sum / 400).toBeGreaterThan(0.35)
    }
  })

  it('nic nie błyska częściej niż trzy razy na sekundę, a przy prośbie o spokój nie rusza się wcale', () => {
    for (const id of Object.keys(EFEKTY) as EfektId[]) {
      const k = (t: number): number => blaskAt(id, t, 0.4, false).k
      let flashes = 0
      for (let t = 0; t < 10; t += 0.01) if (k(t) < 0.6 && k(t + 0.01) >= 0.6) flashes++
      expect(flashes / 10).toBeLessThan(3)
      expect(blaskAt(id, 5, 0.4, true)).toEqual(blaskAt(id, 9, 0.4, true))
    }
  })
})

describe('katalog', () => {
  it('nie powtarza nazw i trzyma się ziemi', () => {
    expect(new Set(OZDOBA_LIST.map(o => o.id)).size).toBe(OZDOBA_LIST.length)
    expect(new Set(OZDOBA_LIST.map(o => o.name)).size).toBe(OZDOBA_LIST.length)
    for (const o of OZDOBA_LIST) {
      // Nośnik na grafikę jest już opłacony w kasie na prawdziwe pieniądze
      expect(o.price > 0, o.id).toBe(!o.image)
      expect(o.joke, o.id).toMatch(/[.?!”]$/)
      if (o.light) expect(o.light.color, o.id).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})
