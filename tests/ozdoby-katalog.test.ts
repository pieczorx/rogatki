import {describe, expect, it} from 'vitest'
import {hasModel, obrazOzdoby, ozdobaModel} from '../src/client/render/models/ozdoby/index.ts'
import {OZDOBA_LIST, type OzdobaType} from '../src/shared/catalog/ozdoby.ts'
import en from '../src/shared/i18n/en/index.ts'
import {EFEKTY, SCENY} from '../src/shared/swiatlo.ts'

const dict = en as Record<string, unknown>
const names = (list: readonly OzdobaType[]): string[] => list.map(o => o.id)

describe('katalog drobiazgów', () => {
  it('ma dość światła i dość wszystkiego innego', () => {
    expect(OZDOBA_LIST.filter(o => o.light).length).toBeGreaterThanOrEqual(90)
    expect(OZDOBA_LIST.filter(o => !o.light).length).toBeGreaterThanOrEqual(90)
    expect(new Set(names(OZDOBA_LIST)).size).toBe(OZDOBA_LIST.length)
    expect(new Set(OZDOBA_LIST.map(o => o.name)).size).toBe(OZDOBA_LIST.length)
    expect(new Set(OZDOBA_LIST.map(o => o.joke)).size).toBe(OZDOBA_LIST.length)
  })

  it('każda rzecz ma sensowne liczby', () => {
    for (const o of OZDOBA_LIST) {
      // Baner jest zapłacony w kasie, więc w grze nie kosztuje już nic
      if (o.image) expect(o.price, o.id).toBe(0)
      else expect(o.price, o.id).toBeGreaterThan(0)
      if (o.light) {
        expect(o.light.color, o.id).toMatch(/^#[0-9a-f]{6}$/)
        // Dalej niż siedem pól światło zalewałoby pół miasta za cenę jednej latarni
        expect(o.light.r, o.id).toBeLessThanOrEqual(7)
        expect(o.light.power, o.id).toBeLessThanOrEqual(1.8)
      }
      if (o.color) expect(o.color, o.id).toMatch(/^#[0-9a-f]{6}$/)
      if (o.mount) expect(o.solid, o.id).toBeUndefined()
      // Przez resztę się przechodzi, więc musi być niska jak trawa
      else if (!o.solid && !o.image) expect(ozdobaModel(o.id).tall, o.id).toBeLessThan(0.2)
    }
  })

  it('wszystko ma model, który stoi na ziemi, mieści się w swoim polu i nie zje karty graficznej', () => {
    for (const o of OZDOBA_LIST) {
      expect(hasModel(o), o.id).toBe(true)
      const {shape, bulbs, screens} = ozdobaModel(o.id)
      const p = shape.position
      expect(p.length / 9, `${o.id}: trójkąty`).toBeLessThanOrEqual(1000)
      expect(p.length, o.id).toBeGreaterThan(0)
      let [low, wide] = [Infinity, 0]
      for (let i = 0; i < p.length; i += 3) {
        expect(Number.isFinite(p[i]! + p[i + 1]! + p[i + 2]!), o.id).toBe(true)
        low = Math.min(low, p[i + 1]!)
        wide = Math.max(wide, Math.abs(p[i]!), Math.abs(p[i + 2]!))
      }
      // Kamień i kupa liści wchodzą trochę w ziemię, ale nic nie wisi nad nią
      if (!o.mount) {
        expect(low, `${o.id}: wisi`).toBeLessThanOrEqual(0.02)
        expect(low, `${o.id}: wpada pod ziemię`).toBeGreaterThan(-0.12)
      }
      if (!o.image) expect(wide, `${o.id}: szerokość`).toBeLessThanOrEqual(0.56)
      // Podświetlany baner świeci całą grafiką
      if (o.light && !o.image) expect(bulbs.length, `${o.id}: żarówka`).toBeGreaterThan(0)
      if (o.text) expect(screens.length, `${o.id}: miejsce na napis`).toBeGreaterThan(0)
      expect(obrazOzdoby(o.id).vertices, o.id).toBeGreaterThanOrEqual(shape.vertices)
    }
  })

  it('kolor gracza naprawdę coś zmienia, a bez niego nic nie udaje, że się zmienia', () => {
    const painted = (id: string, c: string): string => obrazOzdoby(id, c).color.join(',')
    for (const o of OZDOBA_LIST) {
      const same = painted(o.id, '#112233') === painted(o.id, '#ffeedd')
      expect(same, o.id).toBe(!o.tint)
    }
  })

  it('mówi też po angielsku', () => {
    const words = OZDOBA_LIST.flatMap(o => [o.name, o.joke, ...ozdobaModel(o.id).screens.flatMap(e => e.empty ?? [])])
    words.push(...Object.values(EFEKTY), ...Object.values(SCENY).map(s => s.name))
    expect(words.filter(w => !(w in dict))).toEqual([])
  })
})
