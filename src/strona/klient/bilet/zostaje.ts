import {Scene} from 'three'
import {autoModel} from '../../../client/render/auta/index.ts'
import {Batch} from '../../../client/render/batch.ts'
import {Shape} from '../../../client/render/kit.ts'
import type {Lamp} from '../../../client/render/lamps.ts'
import {buildingShape, propShape, treeShape} from '../../../client/render/models/index.ts'
import {weeds, WEEDS} from '../../../client/render/models/rails.ts'
import {Sky} from '../../../client/render/sky.ts'
import {Fleet} from '../../../client/render/vehicles/fleet.ts'
import {bryla, chmura, droga, gladko, grunt, LAKA, linia, los, Pociag, sklej, szum, tor} from '../landing/klocki.ts'
import {NOC} from '../landing/plan.ts'
import type {Budowa} from '../landing/rezyser.ts'

const {max, abs, floor} = Math

/**
 * Noc po ostatnim dniu biletu: Burdż dalej świeci, Kometa jedzie, auto stoi pod domem. Strona pokazuje z tego tylko gotowy obraz
 * (`studio/landing.ts`), więc ta scena nie trafia do przeglądarki.
 */
export const zostaje: Budowa = function* (pion) {
  const scene = new Scene()
  new Sky(scene)
  const fleet = new Fleet(scene)
  const wysokosc = (x: number, z: number): number =>
    max(0, -z - 30) * 0.3 * (0.6 + szum(x * 0.05, z * 0.05) * 1.4) + gladko(2.5, 7, abs(z)) * szum(x * 0.1, z * 0.1) * 0.25
  scene.add(
    bryla(
      grunt(wysokosc, [-60, 60], [-70, 14], [0, 0], () => ({
        ...LAKA,
        skala: ['#3d3f7a', '#474a86', '#35386e'],
        szczyt: ['#6c6fa8'],
        progi: [3, 10]
      })),
      false
    )
  )
  yield
  const things = new Batch()
  tor(
    things,
    linia([
      [-60, 1.4],
      [-10, 1.4],
      [10, 1.4],
      [60, 1.4]
    ])
  )
  const ulica = new Shape()
  droga(ulica, 'x', -1.2, -60, 60, {pol: 0.34})
  scene.add(bryla(ulica, false))
  const put = (s: Shape, x: number, z: number, turn = 0, scale = 1): void => things.add(s, x, wysokosc(x, z), z, turn, scale)
  const wieza = pion ? [0.5, -13] : [5.8, -13.5]
  put(buildingShape('burdz-halina', 1), wieza[0]!, wieza[1]!, 0.35)
  for (let i = 0; i < 46; i++) {
    const rzad = floor(i / 16)
    const x = -18 + (i % 16) * 2.4 + los(i, 3) * 0.7
    const z = -2.3 - rzad * 3.1 - los(i, 4) * 0.5
    if (abs(x - wieza[0]!) < 4.6 && z < -7.4) continue
    put(buildingShape(rzad === 2 ? 'kamienica' : 'dom', i), x, z, los(i, 5) * 0.3 - 0.15)
  }
  yield
  for (let i = 0; i < 170; i++) {
    const [x, z] = [(los(i, 61) - 0.5) * 60, i % 4 ? -3.6 - los(i, 62) * 30 : 2.6 + los(i, 62) * 5]
    if (abs(x - wieza[0]!) < 4.6 && abs(z - wieza[1]!) < 4.6) continue
    if (z > 0 && abs(x) < 7) continue
    put(treeShape(z < -20 ? 'swierk' : (['lipa', 'dab', 'topola', 'brzoza'] as const)[i % 4]!, i), x, z, i, 0.8 + los(i, 63) * 0.5)
  }
  for (let i = 0; i < 70; i++) put(weeds(i % WEEDS), (los(i, 64) - 0.5) * 24, 2.5 + los(i, 65) * 4, i, 1 + los(i, 66))
  const lampy = [-9, -6, -3, 0, 3, 6, 9]
  for (const x of lampy) put(propShape('latarnia', 1), x, -0.55)
  things.add(autoModel('bugatka', '#3f8fd0', false), pion ? 0.9 : 2.1, 0.04, -1.05, 0)
  yield
  sklej(scene, things)
  const kometa = new Pociag(['kometa'], 7)
  for (let i = 0; i < 7; i++) {
    const m = bryla(chmura(i + 4, 0.02, ['#5a5f9f', '#686db0', '#4d5291']), false)
    m.position.set(i * 13 - 40, 15 + (i % 3) * 3.4, -40)
    m.scale.set(3, 1, 1.6)
    scene.add(m)
  }

  return {
    scene,
    rozbieg: 1,
    klatka: s => {
      fleet.begin()
      kometa.rysuj(fleet, d => ({x: d, y: 0, z: 1.4, kat: 0}), pion ? 3.4 : 6.4, {czas: s.t, pelny: 0.8})
      fleet.end()
      const swiatla: Lamp[] = lampy.map(x => ({x, z: -0.55, r: 2.8, color: '#ffc877', power: 1.7}))
      for (let i = 0; i < 12; i++) swiatla.push({x: -16 + i * 2.9, z: -4 - (i % 3) * 2, y: 0.5, r: 2.6, color: '#ffc877', power: 1.1})
      for (const a of [0, 1.6, 3.1, 4.7])
        swiatla.push({x: wieza[0]! + Math.cos(a) * 4, z: wieza[1]! + Math.sin(a) * 4, y: 0.6, r: 5, color: '#9fc6ff', power: 1.6})
      const oko: [number, number, number] = pion ? [0.4, 1.5, 15] : [0.6, 1.5, 12.6]
      const cel: [number, number, number] = pion ? [0.4, 7, -6] : [0.2, 6.8, -6]
      return {
        ujecie: {
          oko,
          cel,
          kat: pion ? 62 : 50,
          ostrosc: 15,
          przed: 9,
          za: 40,
          rozmycie: 0.4,
          mgla: [26, 130],
          cien: [0, 0, -3, 12]
        },
        nastroj: {...NOC, gora: '#0d1c5c', dol: '#6a63b8'},
        lampy: swiatla
      }
    }
  }
}
