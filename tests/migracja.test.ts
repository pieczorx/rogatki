import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach, describe, expect, it} from 'vitest'
import {carriedMoney, WORLD_VERSION} from '../src/server/migracja.ts'
import {Store} from '../src/server/store.ts'
import {goalAt, GOALS} from '../src/shared/goals.ts'
import {buyFirst, firstLine, TestGame} from './pomoc.ts'

const folders: string[] = []
afterEach(() => {
  for (const f of folders.splice(0)) rmSync(f, {recursive: true, force: true})
})

describe('nowa mapa', () => {
  it('gracze zostają z poziomem i wyglądem, a stary świat leży obok', () => {
    const folder = mkdtempSync(join(tmpdir(), 'wykolejka-'))
    folders.push(folder)
    const path = join(folder, 'swiat.db')
    const store = new Store(path)
    const old = new TestGame(store, 5)
    const p = old.join('ala')
    old.put(p, 40, 40)
    Object.assign(p, {level: 9, xp: 1234, money: 1_000_000, titles: ['grzybiarz'], stats: {tory: 90}, bezReklam: true})
    old.world.touch('gracz', p)
    old.world.save()
    // Tak wyglądała baza sprzed zmiany zasad: bez numeru świata
    store.save({meta: {swiat: '1'}, chunks: new Map(), put: new Map(), remove: new Map()})
    const towns = store.all('miasto').length
    store.close()

    const again = new Store(path)
    const g = new TestGame(again, 5)
    expect(again.meta('swiat')).toBe(String(WORLD_VERSION))
    expect(again.all('miasto')).toHaveLength(0)
    const back = g.join('ala')
    expect(back).toMatchObject({id: p.id, level: 9, xp: 1234, money: carriedMoney(1_000_000), stats: {}, goal: 0, titles: ['grzybiarz']})
    // Kupione na zawsze, więc nowy świat tego nie zabiera
    expect(back.bezReklam).toBe(true)
    expect(g.game.canStand(back.x, back.y)).toBe(true)
    // Zmiana mapy nie przelicza doświadczenia drugi raz
    g.world.touch('gracz', back)
    g.world.save()
    expect(new TestGame(again, 5).join('ala')).toMatchObject({level: 9, xp: 1234})
    again.close()

    const kept = new Store(`${path}.swiat-1`)
    expect(kept.all('miasto')).toHaveLength(towns)
    kept.close()
  })

  it('świat z tą samą wersją zostaje nietknięty', () => {
    const store = new Store(':memory:')
    const g = new TestGame(store, 5)
    const p = g.join('ala')
    p.money = 77
    g.world.touch('gracz', p)
    g.world.save()
    expect(new TestGame(store, 5).join('ala').money).toBe(77)
  })
})

describe('lista celów, która zaczynała się od kramu i chaty', () => {
  const wraca = (cel: string, stats: Record<string, number>): string => {
    const store = new Store(':memory:')
    const old = new TestGame(store, 5)
    const p = old.join('ala')
    Object.assign(p, {cel, goal: 3, stats})
    old.world.touch('gracz', p)
    old.world.save()
    const back = new TestGame(store, 5).join('ala')
    expect(GOALS[back.goal]!.id).toBe(back.cel)
    return back.cel!
  }

  it('kto był przed pierwszym torem, zaczyna od toru, a nie omija całej linii', () => {
    expect(wraca('kram', {znaleziska: 5})).toBe('pierwszy-tor')
    expect(wraca('czynsz', {znaleziska: 9, skup: 2, gacie: 1, budynki: 1})).toBe('pierwszy-tor')
    // Kto coś już położył sam, idzie dalej
    expect(wraca('szalas', {znaleziska: 9, skup: 2, gacie: 1, tory: 14})).toBe('przystanek')
  })

  it('kto był dalej, zostaje przy swoim, a cele zrobione wcześniej zaliczą się same', () => {
    expect(wraca('pasazerowie', {znaleziska: 9, tory: 60})).toBe('pasazerowie')
    expect(wraca('gest', {})).toBe('gest')
    const g = new TestGame(new Store(':memory:'), 5)
    const p = g.join('ala')
    Object.assign(p, {goal: goalAt('przystanek'), stats: {znaleziska: 9, skup: 2, gacie: 1, budynki: 1, czynsz: 3, tory: 20}})
    g.game.bump(p, 'stacje')
    expect(GOALS[p.goal]!.id).toBe('drugi')
  })

  it('na nowej liście drugi start niczego nie cofa', () => {
    const all = Object.fromEntries(GOALS.slice(0, goalAt('czynsz')).map(g => [g.stat, g.count]))
    expect(wraca('czynsz', all)).toBe('czynsz')
    expect(wraca('szalas', all)).toBe('szalas')
  })
})

describe('świat, w którym jechało się do miejscowości, a nie do przystanku', () => {
  it('czekający, jadący, kurs i cel działają dalej, a nikt nie ginie po drodze', () => {
    const store = new Store(':memory:')
    const old = new TestGame(store, 5)
    const p = old.join('ala')
    const line = firstLine(old, p)
    const {a, b} = line
    const t = buyFirst(old, p, line)
    p.level = 30
    old.do(p, {t: 'zatrudnij', train: t.id, stops: [a.id, b.id]})
    // Dawny zapis: celem jest numer miejscowości, a cel gry to sam numer na starej liście
    a.waiting = {[b.town!]: 3}
    b.waiting = {[a.town!]: 2}
    t.groups = [{from: a.id, to: b.town!, count: 1}]
    p.goal = 10
    delete p.cel
    const people = old.world.towns.get(b.town!)!.population
    old.world.touch('gracz', p)
    old.world.touch('pociag', t)
    for (const s of [a, b]) old.world.touch('stacja', s)
    old.world.save()

    const g = new TestGame(store, 5)
    const back = g.join('ala')
    expect(GOALS[back.goal]!.id).toBe('pasazerowie')
    const train = g.world.trains.get(t.id)!
    const [from, to] = [g.world.stations.get(a.id)!, g.world.stations.get(b.id)!]
    // Każdy dostaje przystanek w miejscowości, do której się wybierał, więc nikt nie zajmuje peronu na zawsze
    expect([from.waiting, to.waiting]).toEqual([{[b.id]: 3}, {[a.id]: 2}])
    expect(train.groups).toEqual([{from: a.id, to: b.id, count: 1}])
    expect(g.world.towns.get(b.town!)!.population).toBe(people)
    expect(g.world.townAt(b.x, b.y)?.id ?? null).toBe(old.world.townAt(b.x, b.y)?.id ?? null)

    const money = back.money
    expect(
      g.run(400, () => (back.stats.pasazerowie ?? 0) >= 6),
      'wszyscy z dawnego zapisu dojechali'
    ).toBe(true)
    expect(back.money).toBeGreaterThan(money)
    // Drugi start niczego już nie rusza
    g.world.save()
    const waits = JSON.stringify([...g.world.stations.values()].map(s => s.waiting))
    expect(JSON.stringify([...new TestGame(store, 5).world.stations.values()].map(s => s.waiting))).toBe(waits)
  })

  it('goście ze zlecenia dalej jadą do swojej miejscowości, bo zlecenie liczy według niej', () => {
    const store = new Store(':memory:')
    const old = new TestGame(store, 5)
    const p = old.join('ala')
    const {a, b} = firstLine(old, p)
    a.waiting = {[b.town!]: 8}
    p.orders = [
      {id: 'x', kind: 'goscie', title: '', task: '', need: 8, done: 0, reward: 100, time: 1e6, until: old.now + 1e6, town: b.town!} as never
    ]
    old.world.touch('gracz', p)
    old.world.touch('stacja', a)
    old.world.save()
    expect(new TestGame(store, 5).world.stations.get(a.id)!.waiting).toEqual({[b.town!]: 8})
  })
})
