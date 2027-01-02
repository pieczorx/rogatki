import {describe, expect, it} from 'vitest'
import {Krawedz, PAS, rolaPoRuchu} from '../src/client/input/krawedz.ts'

describe('mysz z narzędziem w ręku', () => {
  it('lewy przycisk nie obraca kamery, gdy przeciągnięcie niczego nie zaczyna', () => {
    expect(rolaPoRuchu(true, true, false)).toBe('pudlo')
    expect(rolaPoRuchu(true, true, true)).toBe('ciagnie')
  })

  it('bez narzędzia i pod palcem widok obraca się tak jak dotąd', () => {
    expect(rolaPoRuchu(true, false, false)).toBe('kamera')
    expect(rolaPoRuchu(false, true, false)).toBe('kamera')
  })
})

describe('widok jedzie za wskaźnikiem przy brzegu', () => {
  const [W, H] = [1200, 800]
  const po = (k: Krawedz, s: number): {x: number; y: number} => {
    let at = {x: 0, y: 0}
    for (let t = 0; t < s; t += 0.05) at = k.krok(0.05)
    return at
  }

  it('na środku ekranu nic się nie rusza', () => {
    const k = new Krawedz()
    k.ustaw(600, 400, W, H)
    expect(po(k, 2)).toEqual({x: 0, y: 0})
  })

  it('każdy brzeg ciągnie w swoją stronę, a sam róg w obie', () => {
    const k = new Krawedz()
    k.ustaw(0, 400, W, H)
    expect(po(k, 1)).toEqual({x: -1, y: 0})
    k.ustaw(W, H, W, H)
    expect(po(k, 1)).toEqual({x: 1, y: 1})
    k.ustaw(600, PAS / 2, W, H)
    expect(po(k, 1).y).toBeCloseTo(-0.5)
  })

  it('przejazd przez brzeg w drodze do panelu nie szarpie widokiem', () => {
    const k = new Krawedz()
    k.ustaw(0, 400, W, H)
    expect(po(k, 0.1)).toEqual({x: -0, y: 0})
  })

  it('poza oknem i nad panelem staje od razu', () => {
    const k = new Krawedz()
    k.ustaw(0, 400, W, H)
    po(k, 1)
    k.ustaw(-5, 400, W, H)
    expect(k.krok(0.05)).toEqual({x: 0, y: 0})
    k.ustaw(0, 400, W, H)
    po(k, 1)
    k.pusc()
    expect(k.krok(0.05)).toEqual({x: 0, y: 0})
  })
})
