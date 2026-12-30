import {type InstancedMesh, Matrix4, Scene, Vector3} from 'three'
import {describe, expect, it} from 'vitest'
import {BUILDINGS, buildingType} from '../src/shared/catalog/buildings.ts'
import {STOPS} from '../src/shared/catalog/przystanki.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {type Goods, GOODS} from '../src/shared/catalog/types.ts'
import {miejsceNa, PLAC, rampaOf} from '../src/shared/surowce.ts'
import type {BuildingInfo} from '../src/shared/protocol.ts'
import type {Frame} from '../src/client/render/diorama.ts'
import type {Shape} from '../src/client/render/kit.ts'
import {type Pole, ROZMIARY, type Sklad, SKLADY} from '../src/client/render/models/sklady.ts'
import {stationModel} from '../src/client/render/models/stations.ts'
import {most, naHaku, obrotnica} from '../src/client/render/models/suwnice.ts'
import {kupki, NA_ZDJECIU, partie, zapasNaZdjeciu} from '../src/client/render/models/zapas.ts'
import {LADOWNIE, ladunekStatku} from '../src/client/render/statki/ladownie.ts'
import {zapelnij} from '../src/client/render/vehicles/bryla.ts'
import {Zapasy} from '../src/client/render/zapasy.ts'
import {world} from '../src/client/world.ts'

/** Towar na składach, rampach i statkach: widać go tyle, ile jest, i mieści się tam, gdzie leży */

const WSZYSTKO = Object.keys(GOODS) as Goods[]
const wpisy = Object.entries(SKLADY) as [string, Sklad][]
const trojkaty = (s: Shape): number => s.position.length / 9

/** Czy to ma jakikolwiek trójkąt w skrajni toru: tam jeździ pociąg */
function wSkrajni(s: Shape, dx = 0, dz = 0): boolean {
  const {position: p} = s
  for (let i = 0; i < p.length; i += 9) {
    const [z, y] = [2, 1].map(k => (p[i + k]! + p[i + 3 + k]! + p[i + 6 + k]!) / 3) as [number, number]
    const x = (p[i]! + p[i + 3]! + p[i + 6]!) / 3 + dx
    if (Math.abs(z + dz) < 0.3 && y > 0.07 && y < 1.1 && Number.isFinite(x)) return true
  }
  return false
}

describe('składy', () => {
  it('każdy magazyn i każda rampa pokazuje, co na niej leży', () => {
    for (const b of BUILDINGS.values()) if (b.magazyn) expect(SKLADY[b.id], b.id).toBeDefined()
    for (const s of STOPS.values()) if (s.rampa?.tylko) expect(SKLADY[s.id], s.id).toBeDefined()
    for (const [id] of wpisy) {
      expect(BUILDINGS.has(id) || STOPS.has(id), id).toBe(true)
      expect(NA_ZDJECIU[id], id).toBeDefined()
    }
  })

  it('na obrazku leży tylko to, co skład przyjmuje', () => {
    for (const [id, co] of Object.entries(NA_ZDJECIU)) {
      const b = BUILDINGS.get(id)
      if (b?.magazyn) for (const g of co) expect(miejsceNa(b, g), `${id} ${g}`).toBeGreaterThan(0)
      else if (b) for (const g of co) expect([b.makes, ...(b.needs ?? [])], id).toContain(g)
    }
  })

  it.each(wpisy)('%s mieści stanowiska w swoim obrysie i nie kładzie jednego na drugim', (id, sklad) => {
    const stop = STOPS.get(id)
    const pol = stop ? stop.long / 2 : buildingType(id).size / 2
    const [tyl, przod] = stop ? [0.29, stop.deep + 0.52] : [-pol, pol]
    const miejsca = [
      ...(sklad.stosy ?? []).map(s => ({x: s.x, z: s.z, r: ROZMIARY[s.duzy][0] / 2})),
      ...(sklad.haldy ?? []).flat().map(h => ({x: h.x, z: h.z, r: h.r * 0.95}))
    ]
    for (const {x, z, r} of miejsca) {
      expect(Math.abs(x) + r, `${id} ${x}`).toBeLessThanOrEqual(pol)
      expect(z - r).toBeGreaterThanOrEqual(tyl)
      expect(z + r).toBeLessThanOrEqual(przod)
    }
    const stosy = sklad.stosy ?? []
    for (const [i, a] of stosy.entries())
      for (const b of stosy.slice(i + 1)) {
        const obok = (ROZMIARY[a.duzy][0] + ROZMIARY[b.duzy][0]) / 2 - 0.02
        expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)), `${id} ${a.x},${a.z} i ${b.x},${b.z}`).toBeGreaterThanOrEqual(obok)
      }
    for (const p of [...(sklad.swiatla ?? []), ...(sklad.slupki ?? [])] as Pole[]) expect(Math.abs(p.x) + p.w / 2).toBeLessThanOrEqual(pol)
  })

  it('jedna skrzynka to już towar, a pusty skład jest pusty', () => {
    for (const [id] of wpisy) {
      expect(kupki(id, []), id).toEqual([])
      const co = NA_ZDJECIU[id]![0]!
      const jedna = kupki(
        id,
        partie({[co]: 1}, () => 5000)
      )
      expect(jedna.length, id).toBeGreaterThan(0)
      expect(
        jedna.some(k => trojkaty(zapelnij(k.make(), k.pelno)) > 0),
        id
      ).toBe(true)
    }
  })

  it('im więcej towaru, tym więcej go widać, i to po trochu', () => {
    for (const id of ['plac-skladowy', 'hala-magazyn', 'rail-ladownia', 'woda-kontenery']) {
      const widac = [0.02, 0.1, 0.3, 0.6, 1].map(ile => trojkaty(zapasNaZdjeciu(id, ['cegly'], ile)))
      for (let i = 1; i < widac.length; i++) expect(widac[i], `${id} ${i}`).toBeGreaterThan(widac[i - 1]!)
    }
  })

  it('każdy towar da się położyć na każdym składzie, a wspólnych siatek jest mało', () => {
    const siatki = new Set<string>()
    for (const [id] of wpisy) {
      const type = BUILDINGS.get(id)
      const stop = STOPS.get(id)
      const miejsce = (g: Goods): number => (type ? miejsceNa(type, g) || PLAC : rampaOf(stop!)!.miejsce)
      for (const g of WSZYSTKO) for (const k of kupki(id, partie({[g]: miejsce(g)}, miejsce))) siatki.add(k.model)
      const razem = kupki(id, partie(Object.fromEntries(WSZYSTKO.map(g => [g, 100])), miejsce))
      expect(razem.length, id).toBeGreaterThan(0)
      expect(razem.every(k => k.pelno > 0 && k.pelno <= 1)).toBe(true)
    }
    // Sterty w trzech rozmiarach, sześć hałd, trzy słupki i kilka kompletów świateł, a nie osobna siatka na magazyn
    expect(siatki.size).toBeLessThanOrEqual(WSZYSTKO.length * 14 + 12)
  })

  it('nad torem przy rampie zostaje miejsce na pociąg, a suwnica wozi ładunek nad dachem wagonu', () => {
    for (const s of STOPS.values()) {
      if (!s.rampa?.tylko || s.layers[0] !== 'rail') continue
      for (const seed of [0, 1, 2, 3]) expect(wSkrajni(stationModel(s.id, seed).shape), s.id).toBe(false)
      for (const m of SKLADY[s.id]!.maszyny!) {
        if (m.typ !== 'suwnica') continue
        expect(wSkrajni(most(m, 0.17)), s.id).toBe(false)
        const wisi = naHaku('drewno', m.kontener === true)
        const dol = Math.min(...wisi.position.filter((_, i) => i % 3 === 1))
        expect(m.h - 0.16 + dol, `${s.id}: ładunek przejeżdża nad wagonem`).toBeGreaterThan(0.85)
      }
    }
  })

  it('maszyny nie wychodzą z rampy, gdy jeżdżą', () => {
    for (const [id, {maszyny = []}] of wpisy) {
      const stop = STOPS.get(id)
      for (const m of maszyny) {
        if (m.typ === 'suwnica') {
          const szer = Math.max(...most(m, 0.1).position.filter((_, i) => i % 3 === 0))
          expect(Math.max(Math.abs(m.x[0]), Math.abs(m.x[1])) + szer, id).toBeLessThanOrEqual(stop!.long / 2 + 0.02)
        } else if (m.typ === 'wozek') expect(Math.max(...m.x.map(Math.abs)) + 0.3, id).toBeLessThanOrEqual(stop!.long / 2 + 0.02)
        else expect(trojkaty(obrotnica(m)), id).toBeLessThan(900)
      }
    }
  })
})

describe('zapasy w świecie', () => {
  /** Środki wszystkich narysowanych stert */
  const sterty = (scene: Scene): Vector3[] =>
    scene.children.flatMap(o => {
      const m = o as InstancedMesh
      return Array.from({length: m.count}, (_, i) => {
        const at = new Matrix4()
        m.getMatrixAt(i, at)
        return new Vector3().setFromMatrixPosition(at)
      })
    })

  it('sterty stoją na placu, jadą z nim, gdy go przestawić, i znikają razem z nim', () => {
    world.reset(5)
    const scene = new Scene()
    const zapasy = new Zapasy(scene)
    const klatka = (dt = 0.1): void => zapasy.update({dt, x: 40, y: 40} as Frame)
    const plac: BuildingInfo = {id: 7, type: 'plac-skladowy', x: 40, y: 40, turn: 0, town: null, owner: 1, stock: {deski: 200}}
    const przy = (x: number, y: number): boolean => sterty(scene).every(s => Math.abs(s.x - x - 1) <= 1.1 && Math.abs(s.z - y - 1) <= 1.1)

    world.putBuilding(plac)
    klatka()
    expect(sterty(scene).length).toBeGreaterThan(1)
    expect(przy(40, 40)).toBe(true)

    world.putBuilding({...plac, x: 50, turn: 2})
    klatka()
    expect(sterty(scene).length).toBeGreaterThan(1)
    expect(przy(50, 40)).toBe(true)

    // Opróżniony schodzi po trochu, a nie w jednej klatce
    world.putBuilding({...plac, x: 50, turn: 2, stock: {}})
    klatka()
    expect(sterty(scene).length).toBeGreaterThan(0)
    for (let i = 0; i < 40; i++) klatka()
    expect(sterty(scene)).toEqual([])

    world.putBuilding({...plac, x: 50, stock: {deski: 200}})
    for (let i = 0; i < 40; i++) klatka()
    expect(sterty(scene).length).toBeGreaterThan(1)
    world.removeBuilding(7)
    klatka()
    expect(sterty(scene)).toEqual([])
  })
})

describe('ładownie statków', () => {
  it.each(Object.keys(LADOWNIE))('%s pokazuje tyle, ile wiezie', id => {
    const {hold, length, width} = statekType(id)
    expect(hold, id).toBeGreaterThan(0)
    for (const g of WSZYSTKO) {
      const pelna = ladunekStatku(id, g)!
      expect(pelna.position.every(Number.isFinite)).toBe(true)
      expect(trojkaty(pelna), `${id} ${g}`).toBeLessThan(4200)
      for (let i = 0; i < pelna.position.length; i += 3) {
        expect(Math.abs(pelna.position[i]!)).toBeLessThanOrEqual(length / 2)
        expect(Math.abs(pelna.position[i + 2]!)).toBeLessThanOrEqual(width / 2 + 0.02)
      }
      expect(trojkaty(zapelnij(pelna, 0))).toBe(0)
      expect(trojkaty(zapelnij(pelna, 0.02)), `${id} ${g}`).toBeGreaterThan(0)
    }
  })
})
