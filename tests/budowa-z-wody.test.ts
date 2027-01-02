import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {Me} from '../src/shared/protocol.ts'
import {TestGame} from './pomoc.ts'

vi.stubGlobal('window', globalThis)
vi.stubGlobal('matchMedia', () => ({matches: false, addEventListener: () => undefined}))

const {Build, wWodzie} = await import('../src/client/build.ts')
const {ui} = await import('../src/client/state.ts')
const {world} = await import('../src/client/world.ts')

const TU = {x: 5.5, y: 5.5}
const swims = world.swims.bind(world)

describe('budowanie, gdy postać stoi w wodzie', () => {
  beforeEach(() => {
    ui.me = {id: 1, ...TU, money: 1e6, level: 20, riding: null, auto: null, statek: null, pozwalaja: []} as unknown as Me
    world.swims = (x, _y, z = 0) => x < 10 && z <= 0.03
  })
  afterEach(() => {
    world.swims = swims
    ui.me = ui.tool = ui.plan = null
  })

  it('mówi to od razu po wzięciu narzędzia, a po wyjściu na brzeg przestaje', () => {
    const self = {...TU}
    const b = new Build(self, () => undefined)
    ui.tool = {kind: 'stacja', layer: 'rail'}
    b.update()
    expect(ui.plan?.error).toContain('Z wody nie zbudujesz')
    b.hover(8, 8)
    b.update()
    expect(ui.plan?.error).toContain('Z wody nie zbudujesz')
    expect(b.ready).toBe(false)
    expect(b.draft?.text).toMatchObject({text: 'Z wody nie zbudujesz', bad: true})
    self.x = 12
    b.update()
    expect(ui.plan?.error ?? '').not.toContain('Z wody')
  })

  it('ze statku, pociągu i mostu buduje się normalnie, a ziemię kupuje także z wody', () => {
    const tor = {kind: 'tor', layer: 'rail'} as const
    expect(wWodzie(tor, TU)).toBe(true)
    expect(wWodzie({kind: 'dzialka'}, TU)).toBe(false)
    expect(wWodzie(tor, {...TU, z: 0.4})).toBe(false)
    ui.me!.statek = 3
    expect(wWodzie(tor, TU)).toBe(false)
  })

  it('serwer odmawia dokładnie tego samego', () => {
    const g = new TestGame()
    const p = g.join('Ala')
    g.game.canSwim = () => true
    const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
    expect(g.refusal(p, {t: 'stacja', layer: 'rail', x, y, axis: 2})).toContain('brzeg')
    expect(g.game.act(p.id, {t: 'dzialki' as never} as never)).not.toMatchObject({error: 'Najpierw na brzeg. Plany już zamokły.'})
  })
})
