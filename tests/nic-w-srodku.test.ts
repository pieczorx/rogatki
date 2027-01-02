import {expect, it} from 'vitest'
import {minalKase, skrajPlacu, srodekPlacu} from '../src/shared/myto.ts'
import {przodyNa, wBudynku} from '../src/shared/naSkosie.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {szerokaRura} from '../src/shared/tunele.ts'
import {placNa} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import {dajMaterialy} from './pomoc.ts'
import {nawierzchnia, type Ulice, ulice} from './ulice.ts'

/** Dwie rzeczy w jednym miejscu: tor w betonie, jezdnia w dachu, krasnal w ścianie i brama na przystanku */

const przekroj = (key: string): number => PRZEKROJE.find(p => p.key === key)!.id
const AUTOSTRADA = przekroj('2+2-bariera')
const wzdluz = (x: number, y0: number, n: number): [number, number][] => Array.from({length: n}, (_, i) => [x, y0 + i])
const ukos = (m: Ulice): void => m.ulica({x: 10, y: 10}, {x: 30, y: 30})
const DOM = {x: 20, y: 18, turn: 4}
function dom(m: Ulice): void {
  m.g.put(m.p, DOM.x, DOM.y)
  dajMaterialy(m.g, m.p, 'chalupa')
  m.g.do(m.p, {t: 'budynek', type: 'chalupa', ...DOM})
}

/** Góra ze szczeliną od x = 18, szeroką na jedno albo dwa pola */
function zeSzczelina(ile = 1): Ulice {
  const m = ulice(60)
  m.g.world.kind = (x, y) => (y > 5 && y < 35 && x >= 15 && x < 23 && (x < 18 || x >= 18 + ile) ? Terrain.MOUNTAIN : Terrain.GRASS)
  return m
}

it('tor nie przejdzie przez ściany szerokiego tunelu, także w szczelinie między skałami', () => {
  const m = zeSzczelina()
  m.ulica({x: 5, y: 20}, {x: 33, y: 20}, AUTOSTRADA, 'autostrada')
  expect(szerokaRura(m.g.world, 18, 20)).not.toBeNull()
  m.g.put(m.p, 18, 20)
  for (const layer of ['rail', 'tram'] as const)
    expect(m.g.refusal(m.p, {t: 'tor', layer, path: wzdluz(18, 12, 17)})).toBe('W skale jest już droga, a dwa tunele się nie skrzyżują')
})

it.each([1, 2])('droga nie przykryje dachem toru, który leży w szczelinie na %i', ile => {
  const m = zeSzczelina(ile)
  m.g.put(m.p, 18, 20)
  m.g.do(m.p, {t: 'tor', layer: 'rail', path: wzdluz(18, 12, 17)})
  const droga = (od: number, n: number) => ({
    t: 'droga' as const,
    path: Array.from({length: n}, (_, i): [number, number] => [od + i, 20]),
    kind: nawierzchnia('autostrada'),
    przekroj: AUTOSTRADA
  })
  expect(m.g.refusal(m.p, droga(5, 29))).toBe('W skale jest już tor, a dwa tunele się nie skrzyżują')
  if (ile < 2) return
  // Dopóki droga kończy się w szczelinie, dachu nie ma, a zamknąłby go dopiero następny kawałek
  m.g.do(m.p, droga(5, 15))
  expect(m.g.refusal(m.p, droga(19, 11))).toBe('W skale jest już tor, a dwa tunele się nie skrzyżują')
})

it('cofnięcie rozbiórki nie stawia bramek na torze, który ktoś tam położył', () => {
  const m = ulice(60)
  m.ulica({x: 0, y: 20}, {x: 60, y: 20}, AUTOSTRADA, 'autostrada')
  m.g.put(m.p, 30, 20)
  const {id} = m.g.do(m.p, {t: 'myto', x: 30, y: 20})
  const {x} = srodekPlacu(placNa(m.g.world.spis.all.get(id!)!), m.g.world.spis.all.get(id!)!)
  m.g.do(m.p, {t: 'zburz-wezel', id: id!})
  m.g.do(m.p, {t: 'tor', layer: 'tram', path: wzdluz(Math.floor(x), 12, 17)})
  expect(m.g.refusal(m.p, {t: 'cofnij-droge'})).toBe('Ktoś już coś tu zmienił, więc cofnąć się nie da')
  expect(m.g.world.spis.all.size).toBe(0)
})

it('estakada nie staje nad przodem domu, który stoi na skos', () => {
  const m = ulice(60)
  ukos(m)
  dom(m)
  let prob = 0
  for (const q of przodyNa(DOM))
    for (const turn of [0, 1]) {
      const at = turn ? {x: q.x - 1, y: q.y - 12} : {x: q.x - 12, y: q.y - 1}
      const r = m.g.refusal(m.p, {
        t: 'wezel',
        type: 'estakada',
        ...at,
        turn,
        n: 24,
        przekroj: przekroj('2+2'),
        kind: nawierzchnia('asfalt')
      })
      expect(r).toMatch(/Nie zmieści się/)
      prob++
    }
  expect(prob).toBeGreaterThan(0)
  expect(m.g.world.spis.all.size).toBe(0)
})

it('dom na skos zabiera drobiazgi, na których staje jego ściana', () => {
  const m = ulice(60)
  ukos(m)
  m.g.put(m.p, DOM.x, DOM.y)
  for (const q of [DOM, ...przodyNa(DOM)])
    if (!m.g.world.parcel(plotAt(q.x, q.y))) m.g.do(m.p, {t: 'kup-dzialke', plot: plotAt(q.x, q.y), price: 1e6})
  let ile = 0
  for (const q of przodyNa(DOM))
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const at = {x: q.x + i / 8, y: q.y + j / 8}
        if (wBudynku(DOM, at.x, at.y) && m.g.game.act(m.p.id, {t: 'postaw', type: 'krasnal', ...at, turn: 0}).ok) ile++
      }
  expect(ile).toBeGreaterThan(0)
  dom(m)
  expect(m.g.world.ozdoby.size).toBe(0)
})

it('brama nie staje na przystanku, bo pierwszy remont ulicy by ją zabrał', () => {
  const m = ulice(60)
  m.ulica({x: 0, y: 20}, {x: 30, y: 20}, 0, 'polna')
  m.g.put(m.p, 12, 20)
  m.g.do(m.p, {t: 'stacja', layer: 'bus', x: 12, y: 20})
  expect(m.g.refusal(m.p, {t: 'postaw', type: 'brama', x: 12.5, y: 20.5, turn: 2})).toBe('Na przystanku brama tylko by przeszkadzała')
})

it('za barierką placu bramek nikt nie płaci', () => {
  const m = ulice(60)
  m.ulica({x: 0, y: 20}, {x: 60, y: 20}, AUTOSTRADA, 'autostrada')
  m.g.put(m.p, 30, 20)
  const {id} = m.g.do(m.p, {t: 'myto', x: 30, y: 20})
  const pl = placNa(m.g.world.spis.all.get(id!)!)
  const skraj = skrajPlacu(pl, 0)
  expect(minalKase(pl, {s: -1, o: skraj - 0.1}, {s: 1, o: skraj - 0.1})).toBe(1)
  expect(minalKase(pl, {s: -1, o: skraj + 0.1}, {s: 1, o: skraj + 0.1})).toBe(0)
})
