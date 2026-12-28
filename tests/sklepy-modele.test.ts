import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {buildingModel, partsOf} from '../src/client/render/models/index.ts'
import {MODELE_SKLEPY} from '../src/client/render/models/budynki/sklepy.ts'
import {SKLEPY} from '../src/shared/catalog/budynki/sklepy.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {PERSON_TALL} from '../src/shared/skala.ts'

const SEEDS = Array.from({length: 200}, (_, i) => i * 7919 + 13)
const kinds = (id: string): Shape[] => [...new Set(SEEDS.map(seed => buildingModel(id, seed)))]
/** Po tych nazwach szuka ich cennik; kiosk na stacji paliw stoi w osobnym pliku */
const CENNIK = [
  'kram',
  'targ-krainy',
  'odziezowy',
  'kapelusznik',
  'optyk',
  'elektronika',
  'cukiernia',
  'sportowy',
  'zabawki',
  'pamiatki',
  'jubiler-lux',
  'zegarmistrz',
  'dom-mody',
  'delikatesy',
  'komis',
  'salon',
  'salon-lux',
  'salon-prad',
  'magazyn',
  'poczta-paczki'
]

describe('sklepy', () => {
  it('każdy wpis ma model, a każdy model wpis', () => {
    expect(SKLEPY.map(b => b.id).toSorted()).toEqual(Object.keys(MODELE_SKLEPY).toSorted())
    for (const id of CENNIK) expect(MODELE_SKLEPY[id], id).toBeDefined()
  })

  it('od lady z desek po salon za miliony: im wyższy poziom, tym drożej', () => {
    expect(SKLEPY[0]).toMatchObject({id: 'kram', price: 400, level: 1})
    for (const [i, b] of SKLEPY.entries()) {
      expect(b.group, b.id).toBe('sklep')
      expect(b.jobs, b.id).toBeGreaterThan(0)
      expect(b.level).toBeLessThanOrEqual(25)
      if (i) {
        expect(b.price!, b.id).toBeGreaterThan(SKLEPY[i - 1]!.price!)
        expect(b.level, b.id).toBeGreaterThanOrEqual(SKLEPY[i - 1]!.level)
      }
      if (b.price! >= 30_000) expect(Object.keys(b.materials ?? {}).length, b.id).toBeGreaterThan(0)
      for (const goods of Object.keys(b.materials ?? {})) expect(goods in GOODS, goods).toBe(true)
    }
  })

  it.each(SKLEPY.map(b => [b.id, b.size] as const))('%s mieści się w budżecie i wejdzie tam człowiek', (id, size) => {
    for (const s of kinds(id)) {
      const moving = partsOf(MODELE_SKLEPY[id]!(SEEDS[0]!)).reduce((n, p) => n + p.shape.vertices / 3, 0)
      expect(s.vertices / 3 + moving).toBeLessThanOrEqual(size === 1 ? 1800 : 4000)
      let top = 0
      for (let i = 1; i < s.position.length; i += 3) top = Math.max(top, s.position[i]!)
      expect(top).toBeGreaterThan(PERSON_TALL * 2)
    }
  })
})
