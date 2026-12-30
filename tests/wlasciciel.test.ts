import {describe, expect, it} from 'vitest'
import {doGarazu} from '../src/server/sim/garaz.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'

describe('czyj to pojazd', () => {
  it('powód postoju odsyła do pojazdu, który zagradza, i mówi, czyj jest', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0]
    ])
    const a = g.stop('A', 6)
    const b = g.stop('B', 54)
    const olek = g.join('olek')
    const obcy = g.pociag(DIESEL, 30, 0, {owner: olek, name: 'Zawalidroga'})
    const t = g.pociag(DIESEL, 8)
    g.zatrudnij(t, [b, a])
    const powod = () => g.game.trainInfo(t).powod
    expect(g.run(60, () => powod()?.drugi !== undefined)).toBe(true)
    expect(powod()).toMatchObject({drugi: {id: obcy.id, name: 'Zawalidroga', kto: 'olek'}, zawadza: obcy.id})
    // Własny pojazd na drodze też ma odnośnik, ale bez właściciela, bo wiadomo, kto nim jest
    obcy.owner = g.p.id
    expect(g.run(60, () => powod()?.drugi?.kto === undefined && powod()?.drugi !== undefined)).toBe(true)
  })

  it('cudzy pojazd da się obejrzeć z daleka, ale nie ten schowany w garażu', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [60, 0]
    ])
    const olek = g.join('olek')
    const obcy = g.pociag(DIESEL, 30, 0, {owner: olek})
    g.run(0.3)
    expect(g.do(g.p, {t: 'pociag', train: obcy.id}).pociag!.info).toMatchObject({ownerName: 'olek'})
    doGarazu(g.game, obcy, 'Na próbę.', true)
    expect(g.refusal(g.p, {t: 'pociag', train: obcy.id})).toBe('To nie twój pojazd')
    expect(g.do(olek, {t: 'pociag', train: obcy.id}).pociag!.info.garaz).toMatchObject({cena: 0})
  })
})
