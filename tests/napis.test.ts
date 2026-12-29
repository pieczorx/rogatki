import {expect, it} from 'vitest'
import {bake} from '../src/client/render/vehicles/bryla.ts'
import {vehicleSections} from '../src/client/render/vehicles/index.ts'
import {napis, naWyswietlacz} from '../src/client/render/vehicles/napis.ts'
import {vehicle} from '../src/shared/catalog/vehicles.ts'

it('nazwa przystanku skraca się po kolejowemu i mieści na wyświetlaczu', () => {
  expect(naWyswietlacz('Kutno')).toBe('KUTNO')
  expect(naWyswietlacz('Mokre Łąki')).toBe('MOKRE ŁĄKI')
  expect(naWyswietlacz('Rozjazd Zagajnik')).toBe('R. ZAGAJNIK')
  expect(naWyswietlacz('Skierniewice Zachodnie')).toHaveLength(12)
  expect(naWyswietlacz('')).toBe('')
})

it('model z celem kursu gubi fabryczny napis i nic poza nim, a wierzchołki dzieli z całym', () => {
  // Trzy człony, tabliczki tylko na dwóch czołach
  const kibel = vehicleSections(vehicle('en57')).map(bake)
  expect(kibel.map(b => b.tabliczki.length)).toEqual([1, 0, 1])
  const [czolo, srodek] = kibel
  expect(czolo!.plain.drawRange.count).toBeLessThan(czolo!.full.getIndex()?.count ?? czolo!.full.getAttribute('position').count)
  expect(czolo!.plain.drawRange.count).toBeGreaterThan(czolo!.lite.drawRange.count)
  expect(czolo!.plain.getAttribute('position')).toBe(czolo!.full.getAttribute('position'))
  expect(srodek!.plain.drawRange.count).toBe(srodek!.full.getAttribute('position').count)
})

it('dłuższy cel to więcej kresek, ale nigdy szerszy napis niż tabliczka', () => {
  const [czolo] = vehicleSections(vehicle('en57')).map(bake)
  const t = czolo!.tabliczki[0]!
  for (const cel of ['ŁÓDŹ', 'R. ZAGAJNIK', 'NIEPODLEGŁO.']) {
    const {full} = napis(czolo!.tabliczki, cel)
    const at = full.getAttribute('position')
    let najdalej = 0
    for (let i = 0; i < at.count; i++) {
      const v = [at.getX(i) - t.f.o[0], at.getY(i) - t.f.o[1], at.getZ(i) - t.f.o[2]]
      najdalej = Math.max(najdalej, Math.abs(v[0]! * t.f.r[0] + v[1]! * t.f.r[1] + v[2]! * t.f.r[2]))
    }
    expect(at.count, cel).toBeGreaterThan(60)
    expect(najdalej, cel).toBeLessThanOrEqual(t.w / 2 + 0.01)
  }
})
