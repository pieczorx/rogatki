import {describe, expect, it} from 'vitest'
import type {Shape} from '../src/client/render/kit.ts'
import {MODELE_CHATY} from '../src/client/render/models/budynki/chaty.ts'
import {MODELE_DOMY} from '../src/client/render/models/budynki/domy.ts'
import {MODELE_WIEZOWCE} from '../src/client/render/models/budynki/wiezowce.ts'
import {buildingModel} from '../src/client/render/models/index.ts'
import {BUILDINGS, type BuildingType} from '../src/shared/catalog/buildings.ts'
import {CHATY, VILLAGE_HOMES} from '../src/shared/catalog/budynki/chaty.ts'
import {DOMY} from '../src/shared/catalog/budynki/domy.ts'
import {WIEZOWCE} from '../src/shared/catalog/budynki/wiezowce.ts'
import {GOODS} from '../src/shared/catalog/types.ts'
import {cellsOf} from '../src/shared/obrys.ts'
import {FLOOR, TALLEST} from '../src/shared/skala.ts'

const ALL = [...CHATY, ...DOMY, ...WIEZOWCE]
const SEEDS = Array.from({length: 200}, (_, i) => i * 7919 + 13)
const shapes = (id: string): Shape[] => [...new Set(SEEDS.map(seed => buildingModel(id, seed)))]
const height = (s: Shape): number => {
  let top = 0
  for (let i = 1; i < s.position.length; i += 3) top = Math.max(top, s.position[i]!)
  return top
}
/** Ile miejsc naraz: etat zajmuje biurko, więc liczy się trochę mniej niż łóżko */
const places = (b: BuildingType): number => (b.housing ?? 0) + (b.jobs ?? 0) * 0.8

describe('domy i wieżowce', () => {
  it('każda pozycja katalogu ma model, a każdy model pozycję', () => {
    for (const [list, models] of [
      [CHATY, MODELE_CHATY],
      [DOMY, MODELE_DOMY],
      [WIEZOWCE, MODELE_WIEZOWCE]
    ] as const)
      expect(Object.keys(models).toSorted()).toEqual(list.map(b => b.id).toSorted())
    expect(CHATY.length).toBeGreaterThanOrEqual(10)
    expect(DOMY.length).toBeGreaterThanOrEqual(35)
    expect(WIEZOWCE.length).toBeGreaterThanOrEqual(30)
  })

  it('id, nazwy i żarty się nie powtarzają', () => {
    expect(new Set(ALL.map(b => b.id)).size).toBe(ALL.length)
    expect(new Set(ALL.map(b => b.name)).size).toBe(ALL.length)
    expect(new Set(ALL.map(b => b.joke)).size).toBe(ALL.length)
    // Materiały dolicza dopiero spis budynków, a razem z nimi spada cena; reszta jest dokładnie taka jak w pliku
    for (const b of ALL) expect({...BUILDINGS.get(b.id), wartosc: undefined, price: b.price, materials: b.materials}, b.id).toEqual(b)
  })

  it.each(ALL.map(b => [b.id, b] as const))('%s trzyma się budżetu, swoich pól i wysokości', (id, b) => {
    const tower = b.group === 'wiezowiec'
    const budget = CHATY.includes(b) ? 1200 : b.size === 1 ? 1800 : tower || b.size > 2 ? 6500 : 4700
    const cells = new Map(cellsOf(b).map(c => [`${c.x},${c.y}`, c.solid]))
    for (const s of shapes(id)) {
      expect(s.vertices / 3).toBeLessThanOrEqual(budget)
      const top = height(s)
      expect(top).toBeLessThanOrEqual(TALLEST)
      if (tower) expect(top).toBeGreaterThanOrEqual(5)
      for (let i = 0; i < s.position.length; i += 3) {
        const [x, y, z] = [s.position[i]!, s.position[i + 1]!, s.position[i + 2]!]
        // Punkt cofnięty o 0.1 do środka: okap i gałąź mogą zajrzeć do sąsiada, ściana nie
        const cell = (v: number): number => Math.floor(Math.sign(v) * Math.max(0, Math.abs(v) - 0.1) + b.size / 2)
        const solid = cells.get(`${cell(x)},${cell(z)}`)
        expect(solid, `${id} wychodzi poza rzut w ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeDefined()
        // Pod przejazdem mieści się pociąg i człowiek; próg liczymy od środka pola, bo ściana stoi na jego krawędzi
        const under = cells.get(`${Math.floor(x + b.size / 2)},${Math.floor(z + b.size / 2)}`) === false
        if (under && !solid && y > 0.06) expect(y, `${id} zasłania przejazd`).toBeGreaterThanOrEqual(0.75)
      }
    }
  })

  it('chata ma jedną izbę na człowieka, a wieżowiec więcej niż dziesięć pięter', () => {
    for (const b of CHATY) for (const s of shapes(b.id)) expect(height(s), b.id).toBeLessThan(1.3)
    for (const b of WIEZOWCE) for (const s of shapes(b.id)) expect(height(s), b.id).toBeGreaterThan(10 * FLOOR)
  })

  it('przebudowa prowadzi do droższego budynku tej samej wielkości', () => {
    for (const b of BUILDINGS.values())
      for (const id of b.into ?? []) {
        const next = BUILDINGS.get(id)
        expect(next, `${b.id} → ${id}`).toBeDefined()
        expect(next!.size, `${b.id} → ${id}`).toBe(b.size)
        // Drożej zawsze, więc ścieżki nie mają pętli i kończą się na czymś okazałym
        if (ALL.includes(b)) expect(next!.price!, `${b.id} → ${id}`).toBeGreaterThan(b.price!)
      }
    const reach = new Set<string>()
    const walk = (id: string): void => {
      if (reach.has(id)) return
      reach.add(id)
      for (const next of BUILDINGS.get(id)!.into ?? []) walk(next)
    }
    for (const id of VILLAGE_HOMES) walk(id)
    for (const id of ['kostkaprl', 'kamwarszawska', 'punktowiec', 'igla']) expect(reach.has(id), id).toBe(true)
  })

  it('cena rośnie szybciej niż liczba miejsc', () => {
    for (const b of ALL) {
      const curve = 15.6 * places(b) ** 1.3
      expect(b.price! / curve, b.id).toBeGreaterThan(0.6)
      // Za nastrój i gości dopłaca się osobno, więc droższe od krzywej są tylko domy z charakterem
      if (!b.mood) expect(b.price! / curve, b.id).toBeLessThan(1.45)
    }
    const towers = WIEZOWCE.toSorted((a, b) => a.price! - b.price!)
    for (const [i, b] of towers.entries()) if (i) expect(b.level, b.id).toBeGreaterThanOrEqual(towers[i - 1]!.level - 1)
    const perPlace = (b: BuildingType): number => b.price! / places(b)
    expect(perPlace(BUILDINGS.get('podniebne')!)).toBeGreaterThan(perPlace(BUILDINGS.get('punktowiec')!) * 1.5)
    expect(perPlace(BUILDINGS.get('punktowiec')!)).toBeGreaterThan(perPlace(BUILDINGS.get('papowka')!) * 1.5)
  })

  it('chaty stawia się bez materiałów, a wieżowiec to kilka kursów pociągu', () => {
    for (const b of CHATY) expect(b.materials, b.id).toBeUndefined()
    for (const b of ALL) for (const goods of Object.keys(b.materials ?? {})) expect(Object.keys(GOODS), b.id).toContain(goods)
    for (const b of WIEZOWCE) {
      const all = Object.values(b.materials!).reduce((n, k) => n + k, 0)
      expect(all, b.id).toBeGreaterThanOrEqual(40)
      expect(all, b.id).toBeLessThanOrEqual(400)
      expect(b.materials!.stal, b.id).toBeGreaterThan(0)
    }
  })

  it('wieś zaczyna od najbiedniejszych chat, każda innej', () => {
    expect(VILLAGE_HOMES.length).toBeGreaterThanOrEqual(4)
    for (const id of VILLAGE_HOMES) {
      const b = CHATY.find(c => c.id === id)!
      expect(b.size).toBe(1)
      expect(b.level).toBe(1)
      expect(b.price).toBeLessThanOrEqual(200)
      // Generator wprowadza po pięć osób do chaty; ciaśniejsza zatrzymałaby rozwój wsi, zanim się zacznie
      expect(b.housing).toBeGreaterThanOrEqual(5)
      expect(shapes(id).length, id).toBeGreaterThanOrEqual(4)
    }
  })
})
