import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {buildingModel, buildingShape} from '../src/client/render/models/index.ts'
import {spotsOf} from '../src/client/render/models/miasto/klocki.ts'
import {PALIWA} from '../src/shared/catalog/budynki/paliwa.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {ITEMS, SHELVES} from '../src/shared/catalog/rzeczy.ts'

const SEEDS = [1, 2, 3, 4, 5, 6]

/** Czy trójkąt wchodzi w prostopadłościan; wystarczą gęsto rozsiane punkty, bo kawałki stacji są drobne */
function inside(s: Shape, box: readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number]): boolean {
  const p = s.position
  const n = 12
  for (let t = 0; t < p.length; t += 9) {
    // Trójkąt w całości po jednej stronie pudełka nie ma czego szukać w środku
    const out = [0, 1, 2].some(k => {
      const v = [p[t + k]!, p[t + 3 + k]!, p[t + 6 + k]!]
      return Math.max(...v) <= box[k * 2]! || Math.min(...v) >= box[k * 2 + 1]!
    })
    if (out) continue
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const [a, b] = [i / n, j / n]
        const at = [0, 1, 2].map(k => p[t + k]! * (1 - a - b) + p[t + 3 + k]! * a + p[t + 6 + k]! * b)
        if (at.every((v, k) => v > box[k * 2]! && v < box[k * 2 + 1]!)) return true
      }
  }
  return false
}

describe('stacje z kawałków', () => {
  it('każde paliwo ma kilka stanowisk, od taniego do drogiego', () => {
    for (const fuel of ['benzyna', 'prad', 'wodor'] as const) {
      const list = PALIWA.filter(b => b.fuel === fuel)
      expect(list.length).toBeGreaterThanOrEqual(2)
      list.forEach((b, i) => {
        if (!i) return
        expect(b.price!).toBeGreaterThan(list[i - 1]!.price!)
        expect(b.level).toBeGreaterThan(list[i - 1]!.level)
      })
    }
  })

  it('wszystko jest w grupie stacji i nie zabiera nazwy innym budynkom', () => {
    for (const b of PALIWA) {
      expect(b.group).toBe('paliwo')
      expect(BUILDING_LIST.filter(o => o.id === b.id || o.name === b.name).map(o => o.id)).toEqual([b.id])
    }
  })

  it.each(PALIWA.map(b => [b.id, b] as const))('%s mieści się w swoich polach i świeci nocą', (id, b) => {
    for (const seed of SEEDS) {
      const s = buildingShape(id, seed)
      expect(s.position.every(Number.isFinite)).toBe(true)
      let edge = 0
      for (let i = 0; i < s.position.length; i += 3) edge = Math.max(edge, Math.abs(s.position[i]!), Math.abs(s.position[i + 2]!))
      expect(edge).toBeLessThanOrEqual(b.size / 2 + 0.02)
      expect(s.fx.some((v, i) => i % 4 === 0 && v > 127)).toBe(true)
      expect(spotsOf(buildingModel(id, seed)).length).toBeGreaterThan(0)
    }
  })

  it.each(PALIWA.filter(b => b.plan).map(b => [b.id, b] as const))('pod %s przejedzie nawet tir', (id, b) => {
    for (const seed of SEEDS) {
      const s = buildingShape(id, seed)
      for (let x = 0; x < b.size; x++)
        for (let z = 0; z < b.size; z++) {
          const [cx, cz] = [x + 0.5 - b.size / 2, z + 0.5 - b.size / 2]
          expect(inside(s, [cx - 0.3, cx + 0.3, 0.08, 0.75, cz - 0.3, cz + 0.3]), `${id} ${x},${z}`).toBe(false)
        }
    }
  })

  it('daszki tego samego rodzaju stykają się krawędzią na tej samej wysokości', () => {
    const top = (id: string): number[] => {
      const s = buildingShape(id, 1)
      const half = PALIWA.find(b => b.id === id)!.size / 2
      const ys = new Set<number>()
      for (let i = 0; i < s.position.length; i += 3)
        if (Math.abs(s.position[i]! - half) < 1e-4 && s.position[i + 1]! > 0.5) ys.add(Math.round(s.position[i + 1]! * 1000))
      return [Math.min(...ys), Math.max(...ys)]
    }
    expect(top('wiata-1')).toEqual(top('wiata-2'))
    expect(top('wiata-2')).toEqual(top('wiata-3'))
    // Nowy dystrybutor nosi kawałek tego samego dachu
    expect(top('dystrybutor')).toEqual(top('wiata-1'))
  })

  it('kiosk sprzedaje to, bez czego auto nie wróci do domu', () => {
    expect(SHELVES['kiosk-stacja']).toEqual(expect.arrayContaining(['kanister', 'powerbank', 'butla']))
    for (const id of SHELVES['kiosk-stacja']!) expect(ITEMS.has(id)).toBe(true)
  })
})
