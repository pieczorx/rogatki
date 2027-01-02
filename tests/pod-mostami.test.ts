import {describe, expect, it} from 'vitest'
import {czemuZawadza, podMostami} from '../src/client/ui/podMostami.ts'
import type {Placed} from '../src/shared/catalog/mosty.ts'
import {STATEK_LIST, statekType} from '../src/shared/catalog/statki.ts'
import {ciasnoPod} from '../src/shared/przejscie.ts'
import {TestGame} from './pomoc.ts'

const most = (type: string, n: number, x = 0): Placed => ({type, x, y: 0, dir: 2, n})

describe('czy statek zmieści się pod moimi mostami', () => {
  it('liczy każdy most, a te same pokazuje raz', () => {
    const mosty = [most('drewniany', 3), most('drewniany', 3, 20), most('zwodzony', 3, 40)]
    const kuter = podMostami(statekType('kuter'), mosty)
    expect(kuter.razem).toBe(3)
    expect(kuter.zmiesci).toBe(1)
    expect(kuter.zawadza.map(z => [z.b.type, z.ile, z.ciasno.co])).toEqual([['drewniany', 2, 'nisko']])
    expect(czemuZawadza(kuter.zawadza[0]!)).toMatch(/^Most drewniany: wisi na \d+(,\d)? m, a trzeba \d+(,\d)? m$/)
  })

  it('mówi to samo, co potem policzy serwer', () => {
    const mosty = [most('drewniany', 3), most('kamienny', 5), most('zwodzony', 2), most('linowa', 12)]
    for (const t of STATEK_LIST)
      expect(podMostami(t, mosty).zmiesci, t.id).toBe(mosty.filter(b => ciasnoPod(t, b) === null).length)
  })

  it('serwer oddaje tylko mosty tego, kto pyta', () => {
    const g = new TestGame()
    const [p, obcy] = [g.join('armator'), g.join('sąsiad')]
    for (const [owner, x] of [
      [p.id, 40],
      [obcy.id, 60]
    ] as const)
      g.world.addBridge({id: g.world.newId(), owner, ...most('drewniany', 2, x)})
    expect(g.do(p, {t: 'moje-mosty'}).mosty).toEqual([most('drewniany', 2, 40)])
  })
})
