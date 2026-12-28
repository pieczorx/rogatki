import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {craneBoom, craneHook, craneRope, craneTruck, craneTurret} from '../src/client/render/models/dzwig.ts'
import {craneShift, hoisted, lying} from '../src/client/render/wrak.ts'
import {bryla} from '../src/client/ui/bryly.ts'
import {NARZEDZIA} from '../src/client/ui/narzedzia.ts'
import {CRANE_MS} from '../src/shared/semafory.ts'

describe('kraksa na ekranie', () => {
  it('wagony leżą w harmonijkę obok toru, u wszystkich tak samo', () => {
    for (let id = 1; id < 40; id++)
      for (let i = 0; i < 8; i++) {
        const a = lying(id, i, 1.6)
        expect(a).toEqual(lying(id, i, 1.6))
        expect(Math.sign(a.yaw)).toBe(i % 2 ? -1 : 1)
        expect(Math.abs(a.side)).toBeLessThan(0.6)
        expect(a.along).toBeGreaterThanOrEqual(0)
      }
  })

  it('dźwig zabiera wagony po kolei i kończy razem ze sprzątaniem', () => {
    expect(craneShift(CRANE_MS + 1, 5)).toBeNull()
    expect(craneShift(0, 5)).toBeNull()
    let gone = 0
    for (let left = CRANE_MS - 1; left > 0; left -= 50) {
      const shift = craneShift(left, 5)!
      const now = [0, 1, 2, 3, 4].filter(i => hoisted(shift, i).size < 0.02).length
      expect(now).toBeGreaterThanOrEqual(gone)
      gone = now
    }
    expect(gone).toBe(5)
  })

  it('dźwig jest zbudowany z całych ścianek', () => {
    for (const s of [craneTruck(), craneTurret(), craneBoom(), craneRope(), craneHook()] as Shape[]) {
      expect(s.vertices / 3).toBeLessThan(1500)
      expect(s.position.every(Number.isFinite)).toBe(true)
    }
  })

  it('semafor i mijanka mają na pasku własne figurki', () => {
    for (const id of ['semafor', 'mijanka']) expect(bryla(NARZEDZIA.find(n => n.id === id)!.ikona)).not.toBeNull()
  })
})
