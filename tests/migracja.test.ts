import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach, describe, expect, it} from 'vitest'
import {carriedMoney, WORLD_VERSION} from '../src/server/migracja.ts'
import {Store} from '../src/server/store.ts'
import {TestGame} from './pomoc.ts'

const folders: string[] = []
afterEach(() => {
  for (const f of folders.splice(0)) rmSync(f, {recursive: true, force: true})
})

describe('nowa mapa', () => {
  it('gracze zostają z poziomem i wyglądem, a stary świat leży obok', () => {
    const folder = mkdtempSync(join(tmpdir(), 'rogatki-'))
    folders.push(folder)
    const path = join(folder, 'swiat.db')
    const store = new Store(path)
    const old = new TestGame(store, 5)
    const p = old.join('ala')
    old.put(p, 40, 40)
    Object.assign(p, {level: 9, xp: 1234, money: 1_000_000, titles: ['grzybiarz'], stats: {tory: 90}})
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
    expect(g.game.canStand(back.x, back.y)).toBe(true)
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
