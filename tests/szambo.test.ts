import {describe, expect, it} from 'vitest'
import {fleetOf, getIn, own} from '../src/server/sim/auta.ts'
import {stepSzambo, szamboPrzy} from '../src/server/sim/szambo.ts'
import type {Auto, Building, Player} from '../src/server/types.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {dolej, podSciana, SZAMBIARKA, SZAMBO_CENA, SZAMBO_MS, SZAMBO_NAJDLUZEJ} from '../src/shared/szambo.ts'
import {type Ulice, ulice} from './ulice.ts'

interface Ulica extends Ulice {
  a: Auto
  dom: Building
  sasiad: Player
  /** Zegar idzie, a świat stoi: liczy się tylko schnięcie */
  mija(ms: number): void
}

/** Szambiarka przy ulicy, a obok niej dom kogoś innego */
function ulica(type = SZAMBIARKA): Ulica {
  const m = ulice(40)
  m.ulica({x: 0, y: 10}, {x: 30, y: 10})
  const sasiad = m.g.join('sasiad')
  const dom = {id: 9001, type: 'papowka', x: 10, y: 11, town: null, owner: sasiad.id, stock: {}, staff: 0} as Building
  m.g.world.addBuilding(dom)
  const a: Auto = {
    id: m.g.world.newId(),
    type,
    color: '#fff',
    plate: 'KR SZ 1',
    owner: m.p.id,
    x: 10.5,
    y: 10.6,
    angle: 0,
    v: 0,
    fuel: 1,
    driver: null,
    siren: false
  }
  m.g.world.addAuto(a)
  own(fleetOf(m.g.game), a)
  m.p.money = 10 * SZAMBO_CENA
  m.g.put(m.p, 10, 10)
  getIn(m.g.game, m.p, a)
  return {...m, a, dom, sasiad, mija: ms => ((m.g.now += ms), (m.g.game.time += ms), stepSzambo(m.g.game))}
}

const wylej = (m: Ulica, dom = m.dom.id) => m.g.game.act(m.p.id, {t: 'wylej-szambo', dom})
const sprzataj = (m: Ulica, p: Player) => m.g.game.act(p.id, {t: 'sprzataj-szambo', dom: m.dom.id})
const dymki = (m: Ulica, p: Player): string => JSON.stringify(m.g.sent.filter(s => s.to === `gracz:${p.id}` && s.event[0] === 'dymek'))

describe('szambiarka', () => {
  it('jest w katalogu i jest ciężarówką', () => {
    expect(autoType(SZAMBIARKA).body).toBe('ciezarowka')
  })

  it('wylewa pod cudzym domem za pieniądze, a właściciel dowiaduje się, kto to zrobił', () => {
    const m = ulica()
    const przed = m.p.money
    expect(wylej(m)).toMatchObject({ok: true})
    expect(m.p.money).toBe(przed - SZAMBO_CENA)
    expect(szamboPrzy(m.g.game, m.dom.id)).toMatchObject({kto: m.p.id, imie: m.p.name})
    expect(m.g.game.buildingInfo(m.dom).szambo).toBeDefined()
    expect(dymki(m, m.sasiad)).toContain(m.p.name)
    expect(m.p.stats.szamba).toBe(1)
  })

  it('każda beczka kosztuje i nie ma limitu, ale kałuża jest jedna i tylko dłużej śmierdzi', () => {
    const m = ulica()
    const przed = m.p.money
    wylej(m)
    const {until, x, y} = szamboPrzy(m.g.game, m.dom.id)!
    for (let i = 0; i < 4; i++) {
      m.mija(4000)
      expect(wylej(m)).toMatchObject({ok: true})
    }
    expect(m.p.money).toBe(przed - 5 * SZAMBO_CENA)
    const potem = szamboPrzy(m.g.game, m.dom.id)!
    expect(potem).toMatchObject({x, y})
    expect(potem.until).toBeGreaterThan(until + 3 * SZAMBO_MS)
    expect(dolej(0, SZAMBO_NAJDLUZEJ)).toBe(SZAMBO_NAJDLUZEJ)
  })

  it('odmawia pod własnym domem, pod niczyim, z daleka, bez szambiarki i bez pieniędzy', () => {
    const m = ulica()
    const nie = (): void => {
      const przed = m.p.money
      expect(wylej(m)).toMatchObject({ok: false})
      expect(m.p.money).toBe(przed)
      expect(szamboPrzy(m.g.game, m.dom.id)).toBeUndefined()
    }
    m.dom.owner = m.p.id
    nie()
    m.dom.owner = null
    nie()
    m.dom.owner = m.sasiad.id
    m.a.x = 20
    nie()
    m.a.x = 10.5
    m.p.money = SZAMBO_CENA - 1
    nie()
    const maluch = ulica('maluch')
    expect(wylej(maluch)).toMatchObject({ok: false})
  })

  it('właściciel sprząta jednym kliknięciem skądkolwiek, a obcy musi podejść', () => {
    const m = ulica()
    wylej(m)
    m.g.put(m.sasiad, 30, 30)
    expect(sprzataj(m, m.sasiad)).toMatchObject({ok: true})
    expect(szamboPrzy(m.g.game, m.dom.id)).toBeUndefined()
    expect(sprzataj(m, m.sasiad)).toMatchObject({ok: false})
    m.mija(4000)
    wylej(m)
    const obcy = m.g.join('obcy')
    m.g.put(obcy, 30, 30)
    expect(sprzataj(m, obcy)).toMatchObject({ok: false})
    m.g.put(obcy, 10, 10)
    expect(sprzataj(m, obcy)).toMatchObject({ok: true})
  })

  it('wysycha samo, a zburzony dom zabiera kałużę ze sobą', () => {
    const m = ulica()
    wylej(m)
    m.mija(SZAMBO_MS - 1000)
    expect(szamboPrzy(m.g.game, m.dom.id)).toBeDefined()
    m.mija(2000)
    expect(szamboPrzy(m.g.game, m.dom.id)).toBeUndefined()
    expect(m.g.events('szambo').at(-1)![1]).toEqual({dom: m.dom.id, szambo: null})
  })

  it('kałuża leży na zewnątrz, od strony ulicy', () => {
    const at = podSciana({type: 'papowka', x: 10, y: 11}, {x: 10.5, y: 10.4})
    expect(at.y).toBeLessThan(11)
    expect(at.y).toBeGreaterThan(10.4)
  })
})
