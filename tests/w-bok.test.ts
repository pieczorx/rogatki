import {describe, expect, it} from 'vitest'
import {zKolka} from '../src/client/ui/wBok.ts'

const kolko = (deltaY: number, reszta: Partial<WheelEvent> = {}): WheelEvent =>
  ({deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, ...reszta}) as WheelEvent

describe('pasek wagonów', () => {
  it('kółko myszy przewija go w bok, a na końcu oddaje kółko panelowi', () => {
    expect(zKolka(kolko(100), 0, 400)).toBe(100)
    expect(zKolka(kolko(100), 350, 400)).toBe(50)
    expect(zKolka(kolko(100), 400, 400)).toBe(0)
    expect(zKolka(kolko(-100), 0, 400)).toBe(0)
    expect(zKolka(kolko(-100), 400, 400)).toBe(-100)
  })

  it('zna gładzik, kółko liczone w wierszach i skład, który mieści się cały', () => {
    expect(zKolka(kolko(2, {deltaX: -30}), 100, 400)).toBe(-30)
    expect(zKolka(kolko(3, {deltaMode: 1}), 0, 400)).toBe(96)
    expect(zKolka(kolko(100), 0, 0)).toBe(0)
    // Ctrl i kółko to powiększanie strony
    expect(zKolka(kolko(100, {ctrlKey: true}), 0, 400)).toBe(0)
  })
})
