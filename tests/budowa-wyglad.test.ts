import {describe, expect, it} from 'vitest'
import {type Dzialka, postaw, stopienOf} from '../src/client/render/budowa/plac.ts'
import {obrysPasow, przekroj, przygotuj, wnetrze} from '../src/client/render/budowa/przekroj.ts'
import {Siatka} from '../src/client/render/budowa/siatka.ts'
import {stos} from '../src/client/render/budowa/sprzet.ts'
import {Shape} from '../src/client/render/kit.ts'
import {buildingModel} from '../src/client/render/models/index.ts'
import {materialyNa} from '../src/shared/budowy.ts'
import {BUILDING_LIST, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../src/shared/catalog/types.ts'
import {cellsOf} from '../src/shared/obrys.ts'

function dzialka(type: BuildingType, stary: BuildingType | null = null): Dzialka {
  return {
    type,
    pola: cellsOf(type),
    nowy: przygotuj(buildingModel(type.id, 7), 0),
    stary: stary && przygotuj(buildingModel(stary.id, 7), 0),
    grunt: () => 0,
    low: 0,
    wolne: () => true,
    brama: 4,
    seed: 77,
    towary: materialyNa(type).map(([goods]) => goods)
  }
}

/** Te, których modele dopiero powstają w innych częściach wersji 0.5, nie mają jeszcze czego przycinać */
const zModelem = BUILDING_LIST.filter(b => {
  if (b.price === null) return false
  try {
    return buildingModel(b.id, 7).vertices > 0
  } catch {
    return false
  }
})

const pole = (pasy: ReturnType<typeof wnetrze>): number =>
  pasy.reduce((sum, p) => sum + ((p.r0 - p.l0 + p.r1 - p.l1) / 2) * (p.z1 - p.z0), 0)

describe('przekrój', () => {
  it('wnętrze pudełka z szybą naklejoną na ścianę i windą w środku to całe pudełko', () => {
    const s = new Shape().box(0, 0, 0, 2, 3, 1, '#ffffff').box(0.3, 0, 0, 0.3, 2, 0.3, '#ffffff')
    s.quad([-1.004, 1, 0.2], [-1.004, 1, -0.2], [-1.004, 2, -0.2], [-1.004, 2, 0.2], '#334455')
    const pasy = wnetrze(przekroj(przygotuj(s, 0), 1.5))
    expect(pole(pasy)).toBeCloseTo(2, 1)
    expect(obrysPasow(pasy)).toMatchObject({z0: expect.closeTo(-0.5, 2), z1: expect.closeTo(0.5, 2)})
  })

  it('dwie wieże na wspólnym cokole mają dwa stropy', () => {
    const s = new Shape()
      .box(0, 0, 0, 2.6, 0.5, 1, '#ffffff')
      .box(-0.8, 0.5, 0, 0.8, 3, 0.8, '#ffffff')
      .box(0.8, 0.5, 0, 0.8, 3, 0.8, '#ffffff')
    const b = przygotuj(s, Math.PI / 2)
    expect(pole(wnetrze(przekroj(b, 0.3)))).toBeCloseTo(2.6, 1)
    expect(pole(wnetrze(przekroj(b, 2)))).toBeCloseTo(1.28, 1)
  })
})

describe('plac budowy', () => {
  it('każdy budynek da się zbudować: na żadnym etapie nic się nie rozpada i nie wychodzi za płot', () => {
    expect(zModelem.length).toBeGreaterThan(450)
    const out = new Siatka()
    const zle: string[] = []
    for (const type of zModelem) {
      const d = dzialka(type)
      const half = type.size / 2
      let mury = 0
      for (const postep of [0.03, 0.12, 0.3, 0.6, 0.86, 0.92, 0.98]) {
        const s = stopienOf(postep, d.nowy.top, false)
        const plac = postaw(d, s, out.czysc())
        const g = out.build()
        const box = (g.computeBoundingBox(), g.boundingBox!)
        const gdzie = `${type.id} ${postep}`
        if (![box.min.x, box.max.y, g.boundingSphere!.radius].every(Number.isFinite)) zle.push(`${gdzie}: liczby`)
        // Płot i rusztowanie stoją krok za granicą, a gałęzie i chorągiewki przycina sam model
        if (Math.max(-box.min.x, -box.min.z, box.max.x, box.max.z) > half + 0.2) zle.push(`${gdzie}: za płotem`)
        if (s.faza === 'mury' && !type.plan && box.max.y > Math.max(s.h + 1.1, 1.1)) zle.push(`${gdzie}: za wysoko`)
        // Największy cud ma pół setki pól płotu i rusztowania, a dom cztery
        if (out.n / 3 > d.nowy.dol.length * 1.35 + 2500 + type.size * 1000) zle.push(`${gdzie}: ${out.n / 3} trójkątów`)
        for (const q of plac.ekipa.flat()) if (![q.x, q.y, q.z, q.ku].every(Number.isFinite)) zle.push(`${gdzie}: ekipa`)
        if (s.faza === 'mury') {
          if (s.h < mury) zle.push(`${gdzie}: maleje`)
          mury = s.h
        }
      }
    }
    expect(zle).toEqual([])
  })

  it('mury rosną po kawałku, a etapów jest najwyżej trzydzieści', () => {
    for (const top of [0.5, 2, 9, 24]) {
      const etapy = Array.from({length: 1000}, (_, i) => stopienOf(i / 999, top, false))
      expect(new Set(etapy.map(e => e.nr)).size).toBeLessThanOrEqual(31)
      for (const [i, e] of etapy.entries()) if (i) expect(e.nr).toBeGreaterThanOrEqual(etapy[i - 1]!.nr)
      expect(etapy.at(-1)).toMatchObject({faza: 'gotowe', h: top})
    }
  })

  it('przy przebudowie nad nowymi murami stoi jeszcze stary dom, a okna mają światło', () => {
    const [z, na] = ['dom', 'kamienica'].map(id => BUILDING_LIST.find(b => b.id === id)!) as [BuildingType, BuildingType]
    const d = dzialka(na, z)
    const out = new Siatka()
    const swieci = (postep: number): number => {
      postaw(d, stopienOf(postep, d.nowy.top, true), out.czysc())
      const fx = out.build().getAttribute('fx')
      let n = 0
      for (let i = 0; i < fx.count; i++) if (fx.getX(i) > 0 && fx.getX(i) < 0.5) n++
      return n
    }
    expect(swieci(0.02)).toBeGreaterThan(0)
    expect(swieci(0.02)).toBeGreaterThan(swieci(0.35))
    expect(swieci(0.93)).toBe(0)
  })

  it('stos każdego towaru mieści się na skrzyni ciężarówki', () => {
    for (const goods of Object.keys(GOODS) as Goods[]) {
      const g = stos(goods).build()
      g.computeBoundingBox()
      const {min, max} = g.boundingBox!
      expect(Math.max(max.x - min.x, max.z - min.z), goods).toBeLessThan(0.45)
      expect(max.y, goods).toBeLessThan(0.3)
      expect(stos(goods).vertices / 3, goods).toBeLessThan(420)
    }
  })
})
