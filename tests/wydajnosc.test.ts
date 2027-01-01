import {mkdtempSync, rmSync, statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {packChunk} from '../src/server/raw.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {MOST, POCIAG, PRZEJAZD, semaforNa, TLOK} from '../src/server/znaki.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {chunkAt, chunkKey, DIRS, tileKey, tileOf} from '../src/shared/geo.ts'
import {headTile, reaches, roomAhead} from '../src/shared/motion.ts'
import {openChunk} from '../src/shared/wire.ts'
import {layLine, TestGame} from './pomoc.ts'

/** Wieś z trzema ruchliwymi liniami i tuzinem przechodniów */
function busy(store = new Store(':memory:')): {g: TestGame; people: Player[]} {
  const g = new TestGame(store, 2026)
  const home = g.world.towns.get(g.world.spawnTown!)!
  const boss = g.join('kolejarz')
  boss.level = 30
  const fast = VEHICLE_LIST.filter(v => v.class === 'zespol' && v.traction !== 'elektryczny' && v.traction !== 'reczny')
  for (let i = 0; i < 3; i++) layLine(g, boss.id, home.id, home.x - 20, home.y + 12 + i * 3, [fast[i]!.id, fast[i + 1]!.id])
  const people = Array.from({length: 12}, (_, i) => {
    const p = g.join(`gracz ${i}`)
    g.put(p, home.x + i - 6, home.y + 10)
    return p
  })
  return {g, people}
}

function stroll(g: TestGame, people: readonly Player[], ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    people.forEach((p, n) => g.game.walk(p.id, p.x + Math.cos(n + i / 40) * 0.3, p.y + Math.sin(n + i / 40) * 0.3, false))
    g.run(0.1)
  }
}

describe('spisy, w których szuka się co takt', () => {
  it('po chwili ruchu mówią to samo co świat', () => {
    const {g, people} = busy()
    const {world, game} = g
    for (let round = 0; round < 12; round++) {
      stroll(g, people, 25)
      for (const [key, trains] of game.track.on) {
        const {x, y} = tileOf(key)
        expect(world.znaki.at(x, y) & (POCIAG | TLOK)).toBe(trains.length > 1 ? POCIAG | TLOK : POCIAG)
      }
      for (const t of world.trains.values()) {
        const {x, y} = headTile(t.motion)
        expect([...world.trainGrid.in(chunkAt(x, y))]).toContain(t.id)
        for (const need of [0, 3, 12, 40]) expect(reaches(t.motion, need)).toBe(roomAhead(t.motion) >= need)
      }
      for (const s of world.signals.values()) expect(world.znaki.at(s.x, s.y) & semaforNa(s.dir)).toBeTruthy()
      for (const s of game.sessions.values()) {
        const seen = game.chunkInfo(chunkAt(s.player.x, s.player.y)).players.map(p => p.id)
        expect(seen).toContain(s.player.id)
        expect(new Set(seen).size).toBe(seen.length)
      }
    }
    const home = world.towns.get(world.spawnTown!)!
    for (let x = home.x - 60; x < home.x + 60; x++)
      for (let y = home.y - 30; y < home.y + 40; y++) {
        const here = world.znaki.at(x, y)
        expect((here & POCIAG) !== 0).toBe(game.track.on.has(tileKey(x, y)))
        expect((here & PRZEJAZD) !== 0).toBe(world.crossings.has(tileKey(x, y)))
        expect((here & MOST) !== 0).toBe(world.bridgeAt.has(tileKey(x, y)))
        for (const d of DIRS) expect((here & semaforNa(d)) !== 0).toBe(world.signals.has(tileKey(x, y) * 8 + d))
      }
  })

  it('kawałek spakowany i rozpakowany to ten sam kawałek', () => {
    const {g} = busy()
    const home = g.world.towns.get(g.world.spawnTown!)!
    const info = g.game.chunkInfo(chunkAt(home.x, home.y))
    const bytes = packChunk(info)
    expect(packChunk(info)).toBe(bytes)
    const back = openChunk(bytes)
    expect(JSON.stringify(back.players)).toBe(JSON.stringify(info.players))
    expect(JSON.stringify(back.stations)).toBe(JSON.stringify(info.stations))
    expect(back.road).toEqual(info.road)
    expect(back.rail).toEqual(info.rail)
    expect(Object.keys(back).sort()).toEqual(Object.keys(info).sort())
  })
})

describe('zapis po kawałku', () => {
  const folders: string[] = []
  afterEach(() => {
    vi.restoreAllMocks()
    for (const f of folders.splice(0)) rmSync(f, {recursive: true, force: true})
  })
  const fresh = (): string => {
    const folder = mkdtempSync(join(tmpdir(), 'wykolejka-'))
    folders.push(folder)
    return join(folder, 'swiat.db')
  }
  const saved = (store: Store, p: Player): Player | undefined => store.all<Player>('gracz').find(q => q.id === p.id)

  it('do ostatniego kroku baza nie zna niczego z tej tury, a potem zna wszystko z jednej chwili', () => {
    const path = fresh()
    const store = new Store(path)
    const {g, people} = busy(store)
    g.world.save()
    const [ala, ola] = people as [Player, Player]
    g.game.earn(ala, 500)
    g.game.earn(ola, 700)
    const was = [ala.money, ola.money]
    const reader = new Store(path)
    const before = saved(reader, ala)!.money
    expect(g.world.saveSome(0)).toBe(false)
    // Wydane już po rozpoczęciu zapisu trafi dopiero do następnego
    g.game.earn(ala, -300)
    let steps = 1
    while (!g.world.saveSome(0)) {
      expect(saved(reader, ala)!.money).toBe(before)
      steps++
    }
    expect(steps).toBeGreaterThan(2)
    expect([saved(reader, ala)!.money, saved(reader, ola)!.money]).toEqual(was)
    while (!g.world.saveSome(0));
    expect(saved(reader, ala)!.money).toBe(was[0]! - 300)
    reader.close()
    store.close()
  })

  it('dziennik bazy przepisuje osobny wątek, więc nie rośnie bez końca, a po zamknięciu nic nie ginie', async () => {
    const path = fresh()
    const store = new Store(path)
    const sizes: number[] = []
    for (let k = 0; k < 8; k++) {
      const people = new Map(Array.from({length: 3000}, (_, id) => [id, {id, k, name: 'x'.repeat(200)}]))
      store.save({meta: {}, chunks: new Map(), put: new Map([['gracz', people]]), remove: new Map()})
      sizes.push(statSync(`${path}-wal`).size)
      await new Promise(done => setTimeout(done, 250))
    }
    expect(sizes.at(-1)!).toBeLessThan(sizes[0]! * 5)
    store.close()
    const again = new Store(path)
    expect(again.all<{k: number}>('gracz').filter(p => p.k === 7)).toHaveLength(3000)
    again.close()
  })

  it('zapis na już kończy ten zaczęty i nie zostawia niczego na później', () => {
    const store = new Store(':memory:')
    const {g, people} = busy(store)
    stroll(g, people, 10)
    expect(g.world.saveSome(0)).toBe(false)
    g.game.earn(people[0]!, 123)
    g.world.save()
    expect(g.world.unsaved).toBe(0)
    for (const p of people) expect(saved(store, p)).toMatchObject({x: p.x, y: p.y, money: p.money})
  })

  it('samo chodzenie trafia do bazy najdalej po kilku turach', () => {
    const store = new Store(':memory:')
    const {g, people} = busy(store)
    g.world.save()
    stroll(g, people, 5)
    const spots = people.map(p => p.x)
    for (let turn = 0; turn < 12 && g.world.unsaved; turn++) while (!g.world.saveSome(0));
    expect(g.world.unsaved).toBe(0)
    expect(people.map(p => saved(store, p)!.x)).toEqual(spots)
  })

  it('przerwany zapis nie gubi ani pieniędzy, ani położenia, a skasowane nie wraca', () => {
    const store = new Store(':memory:')
    const {g, people} = busy(store)
    g.world.save()
    stroll(g, people, 5)
    g.game.earn(people[0]!, 250)
    const s = [...g.world.signals.values()][0]!
    g.world.touch('semafor', s)
    const waiting = g.world.unsaved
    const write = store.write.bind(store)
    vi.spyOn(store, 'write').mockImplementation(function* (changes, later) {
      const job = write(changes, later)
      for (let i = 0; i < 4; i++) yield void job.next()
      job.return(undefined)
      throw new Error('dysk pełny')
    })
    expect(() => {
      while (!g.world.saveSome(0));
    }).toThrow('dysk pełny')
    expect(g.world.unsaved).toBe(waiting)
    g.world.removeSignal(s)
    vi.restoreAllMocks()
    g.world.save()
    expect(saved(store, people[0]!)).toMatchObject({money: people[0]!.money, x: people[0]!.x})
    expect(store.all<{id: number}>('semafor').some(one => one.id === s.id)).toBe(false)
  })

  it('nowy teren powstaje na raty, a gotowy trafia do wszystkich, którzy na niego czekają', () => {
    const {g, people} = busy()
    const [a, b] = people as [Player, Player]
    const daleko = {x: a.x + 640, y: a.y}
    const kawalki = (p: Player): number[] =>
      g.sent.flatMap(({to, event}) => (to === `gracz:${p.id}` && event[0] === 'kawalek' ? [chunkKey(event[1].cx, event[1].cy)] : []))
    const srodek = chunkAt(daleko.x, daleko.y)
    g.sent.length = 0
    // Kto jedzie, widzi ziemię dopiero wtedy, gdy powstanie, i nikt inny na nią nie czeka
    g.game.carry(a, daleko.x, daleko.y)
    expect(kawalki(a)).not.toContain(srodek)
    // Kto się zjawia nagle, dostaje wszystko od razu, a przy okazji ci, którzy już czekali
    g.game.teleport(b, daleko.x, daleko.y)
    expect(kawalki(b)).toHaveLength(25)
    expect(new Set(kawalki(a))).toEqual(new Set(kawalki(b)))
    expect(kawalki(a)).toHaveLength(25)

    g.sent.length = 0
    g.game.carry(a, daleko.x + 640, daleko.y)
    expect(g.run(60, () => kawalki(a).length === 25)).toBe(true)
    expect(new Set(kawalki(a)).size).toBe(25)
  })

  it('przed otwarciem drzwi wczytuje się okolica tych, którzy grali ostatnio', () => {
    const {g, people} = busy()
    const seen = vi.spyOn(g.world, 'chunk')
    g.game.warm(0)
    expect(seen).not.toHaveBeenCalled()
    for (const p of g.world.players.values()) p.seen = 0
    people[0]!.seen = g.now
    g.game.time = g.now
    g.game.warm()
    const {x, y} = people[0]!
    expect(seen.mock.calls.some(([cx, cy]) => cx === Math.floor(x / 32) && cy === Math.floor(y / 32))).toBe(true)
    expect(seen.mock.calls.length).toBeLessThanOrEqual(49)
  })
})
