import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {Me} from '../src/shared/protocol.ts'

vi.stubGlobal('window', globalThis)

const {sprawy} = await import('../src/client/misje.ts')
const {ster, ui, wheel} = await import('../src/client/state.ts')
const {trop} = await import('../src/client/trop.ts')
const {DROGOWSKAZ, drogowskaz} = await import('../src/client/ui/drogowskaz.ts')
const {prowadzi} = await import('../src/client/ui/prowadzi.ts')

const ja = (patch: Partial<Me> = {}): void => {
  ui.me = {id: 1, x: 0, y: 0, riding: null, auto: null, statek: null, ...patch} as unknown as Me
}

describe('pasek po „Prowadź”', () => {
  beforeEach(() => {
    ja()
    drogowskaz.cel = {id: 0, type: 'miejsce', x: 50, y: 0, nazwa: 'Festyn'}
    sprawy.cel = DROGOWSKAZ
  })
  afterEach(() => {
    ui.me = ui.drive = drogowskaz.cel = sprawy.cel = trop.znacznik = trop.nawigacja = wheel.auto = ster.statek = null
  })

  it('mówi, co robi strzałka, także wtedy, gdy w świecie jej nie widać', () => {
    expect(prowadzi()).toMatchObject({nazwa: 'Festyn', jak: 'Idź za żółtą strzałką'})
    // W pociągu strzałki przy nogach nie ma, a bez tych słów wyglądało to na zepsuty przycisk
    ja({riding: 7})
    expect(prowadzi()?.jak).toContain('Wysiądź')
    ui.drive = {train: 7} as never
    expect(prowadzi()?.jak).toBe('Kierunek pokazuje ta strzałka')
    ui.drive = null
    ja({auto: 3})
    wheel.auto = {driver: true} as never
    expect(prowadzi()?.jak).toBe('Jedź za żółtą strzałką')
    wheel.auto = {driver: false} as never
    expect(prowadzi()?.jak).toContain('Wysiądź')
  })

  it('w wyścigu strzałka należy do mety, a cel czeka', () => {
    sprawy.cel = 'wyscig'
    expect(prowadzi()).toMatchObject({nazwa: 'Festyn', jak: 'Najpierw meta wyścigu'})
  })

  it('znacznik też ma pasek, a nawigacja ma własny', () => {
    drogowskaz.cel = null
    trop.znacznik = {x: 9, y: 9}
    sprawy.cel = 'znacznik'
    expect(prowadzi()).toMatchObject({nazwa: 'Twój znacznik', at: {x: 9.5, y: 9.5}})
    trop.nawigacja = {nazwa: null, promien: 3}
    expect(prowadzi()).toBeNull()
  })

  it('bez celu nie ma paska', () => {
    drogowskaz.cel = null
    expect(prowadzi()).toBeNull()
  })
})
