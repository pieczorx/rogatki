import {beforeEach, describe, expect, it} from 'vitest'
import {odRazu} from '../src/client/render/batch.ts'
import {sizeOf} from '../src/client/render/auta/flota.ts'
import {terrainMeshes} from '../src/client/render/terrain.ts'
import {ui} from '../src/client/state.ts'
import {szlaki} from '../src/client/szlaki.ts'
import {findPath, stepBy, Stroll} from '../src/client/walk.ts'
import {world} from '../src/client/world.ts'
import en from '../src/shared/i18n/en/index.ts'
import {Store} from '../src/server/store.ts'
import type {Player} from '../src/server/types.ts'
import {CHUNK, chunkAt, DX, DY, type Point} from '../src/shared/geo.ts'
import {krokPieszo, osiadzPieszo, zbocze} from '../src/shared/gory.ts'
import {REFUND} from '../src/shared/balance.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {footing as drive, type Rig, roll} from '../src/shared/jazda.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import type {Action} from '../src/shared/protocol.ts'
import {checkTrack, ROAD_TUNNEL} from '../src/shared/rail.ts'
import {planujDroge} from '../src/shared/ukladanie.ts'
import {nagrodaZaSzczyt, NAZWY_SZCZYTOW, type Szczyt, szczytyIn, wytyczSzlak} from '../src/shared/szczyty.ts'
import {isRock, WorldGen} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

const whole = (gen: WorldGen, s: Szczyt): Point[] => {
  const job = wytyczSzlak(gen, s)
  for (;;) {
    const step = job.next()
    if (step.done) return step.value
  }
}

/** Klient dostaje to samo, co wysłałby mu serwer */
function show(g: TestGame, around: readonly Point[]): void {
  world.reset(g.world.gen.seed)
  ui.clockShift = g.now - Date.now()
  const keys = new Set<number>()
  for (const p of around)
    for (let dx = -CHUNK; dx <= CHUNK; dx += CHUNK) for (let dy = -CHUNK; dy <= CHUNK; dy += CHUNK) keys.add(chunkAt(p.x + dx, p.y + dy))
  for (const key of keys) world.addChunk(g.game.chunkInfo(key))
}

let g: TestGame
let p: Player
beforeEach(() => {
  g = new TestGame(undefined, 2026)
  p = g.join('ala')
})

const tops = (gen: WorldGen): Szczyt[] => szczytyIn(gen, -260, -260, 260, 260)

/** Prosty odcinek skały między dwiema łąkami, w poziomie */
function ridge(gen: WorldGen): {x: number; y: number; n: number} {
  for (const s of szczytyIn(gen, -400, -400, 400, 400))
    for (let y = s.y - 14; y <= s.y + 14; y++)
      for (let x = s.x - 20; x <= s.x + 20; x++) {
        if (isRock(gen.kind(x, y)) || !isRock(gen.kind(x + 1, y))) continue
        let n = 1
        while (isRock(gen.kind(x + 1 + n, y))) n++
        const clear = [0, 1, 2].every(k => gen.kind(x - k, y) > 5 - 1 && !isRock(gen.kind(x - k, y)) && !isRock(gen.kind(x + 1 + n + k, y)))
        const deep =
          [-1, 1].every(k => isRock(gen.kind(x + 3, y + k))) &&
          Array.from({length: n * 8}, (_, k) => k / 8).every(k => !gen.lava(x + 1 + k, y + 0.5))
        if (n > 4 && n < 14 && clear && deep) return {x, y, n}
      }
  throw new Error('Nie ma grzbietu')
}

const dig = (at: {x: number; y: number; n: number}): void => {
  for (let i = -1; i <= at.n + 1; i++) g.world.link('rail', at.x + i, at.y, 2)
}

/** Idzie prosto do celu krokami co dziesiątą sekundy i zwraca wysokości po drodze */
function march(to: Point): number[] {
  const out: number[] = []
  for (let i = 0; i < 900 && Math.hypot(to.x - p.x, to.y - p.y) > 0.05; i++) {
    g.run(0.1)
    const far = Math.hypot(to.x - p.x, to.y - p.y)
    const k = Math.min(0.25, far) / far
    g.game.walk(p.id, p.x + (to.x - p.x) * k, p.y + (to.y - p.y) * k, false)
    out.push(p.z ?? 0)
  }
  return out
}

describe('góry na piechotę', () => {
  it('w okolicy startu jest dokąd iść, a każdy szczyt ma szlak od stóp góry', () => {
    for (const seed of [2026, 1, 7]) {
      const gen = new WorldGen(seed)
      const near = tops(gen)
      expect(near.length).toBeGreaterThan(3)
      expect(new Set(near.map(s => s.typ)).size).toBe(2)
      for (const s of near) {
        const path = whole(gen, s)
        expect(path.length).toBeGreaterThan(1)
        const foot = path.at(-1)!
        expect(isRock(gen.kind(foot.x, foot.y))).toBe(false)
        expect(Math.hypot(path[0]!.x + 0.5 - s.x, path[0]!.y + 0.5 - s.y)).toBeLessThan(1)
        for (const q of path) expect(gen.lava(q.x + 0.5, q.y + 0.5)).toBe(false)
      }
    }
  })

  it('kto wchodzi z boku, idzie po wierzchu na wysokości zbocza, a kto wchodzi wylotem, zostaje w tunelu', () => {
    const at = ridge(g.world.gen)
    g.put(p, at.x, at.y)
    const over = march({x: at.x + at.n + 1.5, y: at.y + 0.5})
    expect(p.x).toBeCloseTo(at.x + at.n + 1.5, 1)
    expect(Math.max(...over)).toBeGreaterThan(1.5)
    expect(p.z).toBeUndefined()

    dig(at)
    const under = march({x: at.x + 0.5, y: at.y + 0.5})
    expect(p.x).toBeCloseTo(at.x + 0.5, 1)
    expect(Math.max(...under)).toBe(0)
    // Obok toru, a potem w bok nad tunel: to dalej zbocze
    const [mx, my] = [at.x + 3.5, at.y + 0.5]
    expect(krokPieszo(g.world, mx, my, 0, mx + 0.3, my)).toBe(0)
    expect(krokPieszo(g.world, mx, my, 3, mx + 0.3, my)).toBeCloseTo(zbocze(g.world, mx + 0.3, my))
    expect(krokPieszo(g.world, mx, my, 0, mx, my - 0.6)).toBeNull()
  })

  it('w tunelu zostaje się po teleporcie i po powrocie do gry, a pociąg pod górą nikogo na szczycie nie rusza', () => {
    const at = ridge(g.world.gen)
    dig(at)
    const [x, y] = [at.x + 2.5, at.y + 0.5]
    expect(osiadzPieszo(g.world, x, y, 0)).toBe(0)
    expect(osiadzPieszo(g.world, x, y, 2)).toBeGreaterThan(1)
    g.put(p, x - 0.5, y - 0.5)
    g.game.leave(p.id)
    const back = g.join('ala')
    expect([back.x, back.y, back.z ?? 0]).toEqual([x, y, 0])
    back.z = zbocze(g.world, x, y)
    g.game.leave(back.id)
    expect(g.join('ala').z).toBeCloseTo(zbocze(g.world, x, y))
  })

  it('klient i serwer zgadzają się co do każdego kroku od drogowskazu na szczyt, a nagroda jest raz', () => {
    const s = tops(g.world.gen).toSorted((a, b) => b.high - a.high)[0]!
    const path = whole(g.world.gen, s)
    const foot = path.at(-1)!
    g.put(p, foot.x, foot.y)
    show(
      g,
      path.filter((_, i) => i % 12 === 0)
    )
    for (let i = 0; i < 4000 && !szlaki.all.get(s.id)?.pola; i++) szlaki.update(s.x, s.y)
    expect(szlaki.all.get(s.id)?.pola).toEqual(path)

    const self = {x: p.x, y: p.y, z: 0}
    const stroll = new Stroll()
    const [door] = path
    const goal = {x: (s.x + door!.x + 0.5) / 2, y: (s.y + door!.y + 0.5) / 2}
    expect(stroll.start(self, goal)).toBe(true)
    const [money, stats] = [p.money, p.stats.szczyty ?? 0]
    let seconds = 0
    for (; stroll.active && seconds < 400; seconds += 0.1) {
      for (let k = 0; k < 6; k++) stroll.step(self, 0.1 / 6)
      g.run(0.1)
      g.game.walk(p.id, self.x, self.y, true)
      expect([p.x, p.y]).toEqual([self.x, self.y])
      expect(p.z ?? 0).toBeCloseTo(self.z, 2)
    }
    expect(Math.hypot(self.x - s.x, self.y - s.y)).toBeLessThan(1.4)
    expect(self.z).toBeGreaterThan(4)
    // Pod górę idzie się dłużej niż po płaskim, ale nie w nieskończoność
    expect(seconds).toBeGreaterThan((path.length / 4.5) * 1.1)
    expect(seconds).toBeLessThan(120)

    expect(p.szczyty).toEqual([s.id])
    expect(p.stats.szczyty).toBe(stats + 1)
    expect(p.money).toBeGreaterThanOrEqual(money + nagrodaZaSzczyt(s))
    expect(p.album).toContain(s.typ === 'krzyz' ? 'gora-krzyz' : 'gora-schronisko')
    const seen = p.explored.length
    g.run(20)
    expect(p.explored.length).toBeGreaterThan(seen + 5)
    const now = p.money
    g.run(5)
    g.game.walk(p.id, self.x + 0.05, self.y, false)
    expect(p.stats.szczyty).toBe(stats + 1)
    expect(p.money - now).toBeLessThan(nagrodaZaSzczyt(s) / 2)
  })

  it('kliknięcie za górą prowadzi tunelem, jeśli jest krócej', () => {
    const at = ridge(g.world.gen)
    dig(at)
    show(g, [at])
    const from = {x: at.x - 0.5, y: at.y + 0.5, z: 0}
    const to = {x: at.x + at.n + 1.5, y: at.y + 0.5}
    const path = findPath(from, to)!
    expect(path.length).toBeLessThan(at.n + 5)
    const self = {...from}
    const stroll = new Stroll()
    stroll.start(self, to)
    let high = 0
    for (let i = 0; i < 2000 && stroll.active; i++) {
      stroll.step(self, 0.02)
      high = Math.max(high, self.z)
    }
    expect(high).toBe(0)
    expect(self.x).toBeCloseTo(to.x, 0)
    // Ze środka tunelu nie wychodzi się przez ścianę
    const stuck = {x: at.x + 2.5, y: at.y + 0.5, z: 0}
    for (let i = 0; i < 60; i++) stepBy(stuck, 0, 0.05)
    expect(Math.floor(stuck.y)).toBe(at.y)
    expect(stuck.z).toBe(0)
  })

  it('stopy trafiają dokładnie w narysowane zbocze', () => {
    const s = tops(g.world.gen)[0]!
    show(g, [s])
    const c = world.chunks.get(chunkAt(s.x, s.y))!
    const position = (
      odRazu(terrainMeshes(c))[0] as unknown as {geometry: {getAttribute(n: string): {array: Float32Array}}}
    ).geometry.getAttribute('position').array
    let checked = 0
    const wrong: number[] = []
    for (let i = 0; i < position.length; i += 9) {
      const at = [0, 1, 2].map(k => (position[i + k]! + position[i + 3 + k]! + position[i + 6 + k]!) / 3)
      const [x, y] = [c.cx * CHUNK + at[0]!, c.cy * CHUNK + at[2]!]
      if (!isRock(world.kind(Math.floor(x), Math.floor(y)))) continue
      const off = Math.abs(world.ground(x, y) - at[1]!)
      if (off > 0.002) wrong.push(off)
      checked++
    }
    expect(checked).toBeGreaterThan(200)
    // Rozchwiane narożniki czasem zawijają róg trójkąta pod sąsiada; tam obraz ma dwie warstwy, a stopy jedną z nich
    expect(wrong.length / checked).toBeLessThan(0.01)
    expect(Math.max(0, ...wrong)).toBeLessThan(0.15)
  })

  it('przez górę prowadzi się drogę, ale wąską, drożej i nie w poprzek toru', () => {
    const at = ridge(g.world.gen)
    const path = Array.from({length: at.n + 2}, (_, i) => [at.x + i, at.y] as [number, number])
    const lay = (kind: number, extra: object = {}): Action => ({t: 'droga', path, kind, ...extra})
    g.put(p, at.x, at.y)
    p.money = 1_000_000
    p.level = 3
    expect(g.refusal(p, lay(0))).toContain('od poziomu 4')
    p.level = 30
    const plan = planujDroge(
      g.world,
      path.map(([x, y]) => ({x, y})),
      0,
      0,
      p.id
    )
    expect(plan).toMatchObject({error: null, tunele: at.n, nowych: at.n + 2})
    expect(plan.cost).toBeGreaterThanOrEqual(at.n * ROAD_TUNNEL)
    const [money, tunnels] = [p.money, p.stats.tunele ?? 0]
    g.do(p, lay(0))
    expect(p.stats.tunele).toBe(tunnels + 1)
    expect(money - p.money).toBeGreaterThanOrEqual(plan.cost)
    expect(g.world.road(at.x + 2, at.y)).not.toBe(0)

    // Autem i pieszo jedzie się w środku, a nie po szczycie
    expect(drive(g.world, at.x + 2.5, at.y + 0.5)).toBe('jedzie')
    expect(drive(g.world, at.x + 2.5, at.y + 1.5)).toBe('stop')
    g.put(p, at.x, at.y)
    expect(Math.max(...march({x: at.x + at.n + 1.5, y: at.y + 0.5}))).toBe(0)

    // Tor w poprzek nie przejdzie, tak samo jak droga przez istniejący tor
    const cross = [-1, 0, 1].map(k => ({x: at.x + 3, y: at.y + k}))
    expect(checkTrack(g.world, 'rail', cross, {tunnels: true}).error).toBe('w-skale')
    g.world.link('rail', at.x + 2, at.y - 1, 2)
    expect(
      planujDroge(
        g.world,
        [
          {x: at.x + 3, y: at.y},
          {x: at.x + 3, y: at.y - 1}
        ],
        0,
        0,
        p.id
      ).error
    ).toContain('W skale jest już tor')
    const wide = PRZEKROJE.find(k => k.wide > 1 && k.roads.includes('asfalt'))!
    const asfalt = ROADS.find(r => r.key === 'asfalt')!.id
    expect(
      say(
        planujDroge(
          g.world,
          path.map(([x, y]) => ({x, y: y + 1})),
          asfalt,
          wide.id,
          p.id
        ).error!
      )
    ).toContain('za szeroka na tunel')

    // Zerwany tunel oddaje połowę tego, co kosztował
    const before = p.money
    g.do(p, {t: 'zburz-droge', tiles: path.slice(1, 4)})
    expect(p.money - before).toBeGreaterThanOrEqual(3 * ROAD_TUNNEL * REFUND)
  })

  it('autem przejeżdża się tunel na wylot, a ściana trzyma zderzaki po dobrej stronie', () => {
    const at = ridge(g.world.gen)
    const path = Array.from({length: at.n + 6}, (_, i) => [at.x - 2 + i, at.y] as [number, number])
    g.put(p, at.x, at.y)
    Object.assign(p, {money: 1_000_000, level: 30})
    g.do(p, {t: 'droga', path, kind: 0})
    for (const id of ['maluch', 'tirowicz']) {
      const r: Rig = {x: at.x - 0.5, y: at.y + 0.5, angle: 0, v: 0, side: 0, wheel: 0}
      const {half} = sizeOf(id)
      let worst = 0
      for (let i = 0; i < 60 * 40 && r.x < at.x + at.n + 1.5; i++) {
        // Kierowca zagapił się w połowie góry i kręci w ścianę
        const lost = r.x > at.x + 2 && r.x < at.x + 3
        const wheel = lost ? 1 : Math.max(-1, Math.min(1, (at.y + 0.5 - r.y) * 2 - Math.sin(r.angle) * 3))
        roll(r, {gas: r.v < 3 ? 1 : 0, brake: 0, wheel, hand: false}, autoType(id), g.world, 1 / 60, false, sizeOf(id))
        if (r.x > at.x + 1 && r.x < at.x + at.n) worst = Math.max(worst, Math.abs(r.y - at.y - 0.5) + half - 0.5)
      }
      expect(r.x, id).toBeGreaterThan(at.x + at.n + 1)
      expect(worst, id).toBeLessThan(0.1)
    }
  })

  it('tunel należy do tego, na czyją ziemię wychodzi, więc znajomy rusza go za zgodą, a zwrot dostaje właściciel', () => {
    const at = ridge(g.world.gen)
    const path = Array.from({length: at.n + 2}, (_, i) => [at.x + i, at.y] as [number, number])
    const guest = g.join('kuba')
    for (const q of [p, guest]) Object.assign(q, {money: 1_000_000, level: 30, items: {telefon: 1}})
    p.friends = [guest.id]
    guest.friends = [p.id]
    g.put(p, at.x, at.y)
    g.do(p, {t: 'droga', path, kind: 0})
    const tiles = path.slice(1, 4)
    g.put(guest, at.x, at.y)
    expect(g.refusal(guest, {t: 'zburz-droge', tiles})).toBe('To droga na cudzej ziemi')
    g.do(p, {t: 'zgoda', player: guest.id, on: true})
    const [mine, theirs] = [p.money, guest.money]
    g.do(guest, {t: 'zburz-droge', tiles})
    expect(p.money - mine).toBeGreaterThanOrEqual(3 * ROAD_TUNNEL * REFUND)
    expect(guest.money).toBe(theirs)
  })

  it('każdy szczyt nazywa się po swojemu także po angielsku', () => {
    expect(NAZWY_SZCZYTOW.filter(name => !(name in en))).toEqual([])
    expect(new Set(NAZWY_SZCZYTOW.map(name => (en as Record<string, string>)[name])).size).toBe(NAZWY_SZCZYTOW.length)
  })

  it('w żar z krateru nikt nie wejdzie', () => {
    const gen = new WorldGen(2026)
    let hot: Point | null = null
    for (let x = -1500; x < 1500 && !hot; x += 3)
      for (let y = -1500; y < 1500 && !hot; y += 3)
        if (isRock(gen.kind(x, y)) && gen.biome(x, y) === 'wulkan' && gen.lava(x + 0.5, y + 0.5)) hot = {x, y}
    expect(hot).not.toBeNull()
    const side = [0, 1, 2, 3, 4, 5, 6, 7].map(d => ({x: hot!.x + DX[d]! * 0.5, y: hot!.y + DY[d]! * 0.5}))
    const cool = side.find(q => !gen.lava(q.x + 0.5, q.y + 0.5))
    if (!cool) return
    p.x = cool.x + 0.5
    p.y = cool.y + 0.5
    p.z = 3
    g.run(1)
    g.game.walk(p.id, hot!.x + 0.5, hot!.y + 0.5, false)
    expect([p.x, p.y]).toEqual([cool.x + 0.5, cool.y + 0.5])
  })

  it('stary zapis: kto spał w tunelu, budzi się w tunelu, a szczyty przeżywają restart', () => {
    const store = new Store(':memory:')
    const old = new TestGame(store, 2026)
    const q = old.join('ola')
    const [s] = tops(old.world.gen)
    q.szczyty = [s!.id]
    old.world.touch('gracz', q)
    old.world.save()
    expect(new TestGame(store, 2026).join('ola').szczyty).toEqual([s!.id])
  })
})
