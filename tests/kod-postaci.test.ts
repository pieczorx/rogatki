import {createHash} from 'node:crypto'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import type {HumanLook} from '../src/shared/ludzie.ts'
import {TestGame} from './pomoc.ts'

/** Pamięć przeglądarki, która przeżywa odświeżenie strony */
const pamiec = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (name: string) => pamiec.get(name) ?? null,
  setItem: (name: string, value: string) => void pamiec.set(name, value),
  removeItem: (name: string) => void pamiec.delete(name)
})

const KOD = 'a1b2c3d4e5f6a7b8c9d0a1b2c3d4e5f6a7b8c9d0'
const skrot = (key: string): string => createHash('sha256').update(key).digest('hex')

let g: TestGame
beforeEach(() => {
  pamiec.clear()
  g = new TestGame()
})

/** Otwarta strona: ekran startowy czyta to, co zostało w przeglądarce */
async function strona() {
  vi.resetModules()
  const p = await import('../src/client/profile.ts')
  const {nextTick} = await import('vue')
  return {
    ...p,
    zapisane: nextTick,
    /** To samo, co robi „Graj”: wejście i powitanie od serwera */
    graj: () => {
      const {name, look, country} = p.profile
      const gracz = g.game.join(skrot(p.secretKey()), {name, look: {...look}, country, edited: p.przebrana()})
      const {profile, me} = g.game.welcome(gracz)
      p.poznaj(profile, me.level)
      return gracz
    }
  }
}

/** Postać, do której ktoś chce wrócić */
function dawna() {
  const p = g.game.join(skrot(KOD), {name: 'Dawna Znajoma', look: null, country: 'pl'})
  p.look = {...(p.look as HumanLook), skin: 9, hairColor: 3}
  p.level = 12
  return {p, jak: structuredClone({name: p.name, look: p.look, country: p.country})}
}

describe('przejęcie postaci kodem', () => {
  it('klucz wklejony w świeżej przeglądarce nie zmienia imienia ani wyglądu', async () => {
    const {p, jak} = dawna()
    const s = await strona()
    s.profile.name = 'Ktoś Nowy'
    s.profile.edited = true
    s.useKey(KOD)
    await s.zapisane()
    const po = await strona()
    expect(po.graj()).toBe(p)
    expect(p).toMatchObject(jak)
    expect(po.profile).toMatchObject(jak)
  })

  it('zmiany zrobione dla poprzedniej postaci zostają przy niej', async () => {
    const {p, jak} = dawna()
    const s = await strona()
    const obca = s.graj()
    s.profile.name = 'Przebrany Ktoś'
    s.profile.edited = true
    s.useKey(KOD)
    expect(s.graj()).toBe(p)
    expect(p).toMatchObject(jak)
    expect(p.id).not.toBe(obca.id)
  })

  it('po wczytaniu kodu na ekranie startowym stoi ta postać i dopiero jej zmiany się liczą', async () => {
    const {p, jak} = dawna()
    const s = await strona()
    expect(s.maPostac()).toBe(false)
    s.useKey(KOD)
    s.poznaj({name: p.name, look: p.look, country: p.country ?? ''}, p.level)
    expect(s.profile).toMatchObject({...jak, edited: false, paid: true})
    expect(s.maPostac()).toBe(true)
    s.profile.name = 'Nowe Imię'
    s.profile.edited = true
    s.graj()
    expect(p.name).toBe('Nowe Imię')
  })

  it('kto grał przed tą wersją, dalej może się przebrać na ekranie startowym', async () => {
    const {p, jak} = dawna()
    pamiec.set('wykolejka-klucz', KOD)
    pamiec.set('wykolejka-profil', JSON.stringify({...jak, edited: false}))
    const s = await strona()
    s.profile.name = 'Po Zmianie'
    s.profile.edited = true
    s.graj()
    expect(p.name).toBe('Po Zmianie')
  })
})
