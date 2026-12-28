import {autoModel, autoOff} from '../src/client/render/auta/index.ts'
import {Shape} from '../src/client/render/kit.ts'
import {buildingShape} from '../src/client/render/models/index.ts'
import {figure} from '../src/client/render/models/miasto/klocki.ts'
import {still} from '../src/client/render/vehicles/bryla.ts'
import {vehicleSections} from '../src/client/render/vehicles/index.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {VEHICLE_LIST} from '../src/shared/catalog/vehicles.ts'
import {PERSON_TALL} from '../src/shared/skala.ts'

export interface Rzecz {
  shape: Shape
  x: number
  z: number
  y?: number
  turn?: number
  name?: string
  /** Wysokość podpisu; brak = pod spodem */
  high?: number
  /** Nie liczy się do kadru */
  tlo?: boolean
}

const auto = (id: string, x: number, z: number, turn = 0, color = 0, off = false): Rzecz => {
  const s = autoModel(id, autoType(id).colors[color]!)
  return {shape: off ? autoOff(s) : s, x, z, y: 0.03, turn}
}
/** Budynek na polach od (x, z) w prawo i w dół, jak na mapie */
const dom = (id: string, x: number, z: number, seed = 1): Rzecz => {
  const n = buildingType(id).size
  return {shape: buildingShape(id, seed), x: x + n / 2, z: z + n / 2}
}
function droga(x0: number, x1: number, z: number, wzdluz = true): Rzecz {
  const s = new Shape()
  const [l, m] = [x1 - x0, (x0 + x1) / 2]
  const box = (cx: number, y: number, cz: number, w: number, h: number, d: number, c: string): Shape =>
    wzdluz ? s.box(cx, y, cz, w, h, d, c) : s.box(cz, y, cx, d, h, w, c)
  box(m, 0, z + 0.5, l, 0.03, 0.58, '#5d5f6b')
  for (const k of [-0.395, 0.395]) box(m, 0, z + 0.5 + k, l, 0.055, 0.21, '#c9c2b4')
  for (let i = 0; i < l * 2; i++) box(x0 + 0.25 + i * 0.5, 0.03, z + 0.5, 0.2, 0.002, 0.02, '#e9e6dc')
  return {shape: s, x: 0, z: 0, tlo: true}
}
const czlowiek = (x: number, z: number, color = '#c4392c', y = 0): Rzecz => ({shape: figure(new Shape(), 0, 0, PERSON_TALL, color, {y: 0}), x, z, y})
function pojazd(id: string, x: number, z: number, ile = 1): Rzecz {
  const v = VEHICLE_LIST.find(q => q.id === id)!
  const s = new Shape()
  const all = vehicleSections(v)
  for (let i = 0; i < Math.min(ile, all.length); i++) still(s, all[i]!, -i * v.look.length, i ? 0 : 1, 0)
  const l = v.look.length * Math.min(ile, all.length)
  const mid = v.look.length / 2 - l / 2
  for (let t = -l / 2 - 0.2; t < l / 2 + 0.2; t += 0.19) s.box(mid + t, -0.105, 0, 0.07, 0.02, 0.47, '#6b4a33')
  for (const k of [-0.155, 0.155]) s.box(mid, -0.09, k, l + 0.5, 0.09, 0.034, '#6f6a70', {top: '#c3c9d2'})
  return {shape: s, x, z, y: 0.11}
}

/** Sceny z kawałków: porównanie wielkości i stacje, jakie ułoży gracz */
export const SCENY: Record<string, () => Rzecz[]> = {
  skala: () => {
    const names = (r: Rzecz, name: string): Rzecz => ({...r, name})
    return [
      names(dom('dom', -0.4, -1.6, 3), 'dom'),
      names(dom('papowka', 0.8, -1.6, 3), 'chata'),
      names(dom('kamienica', 2, -1.6, 3), 'kamienica'),
      names(pojazd('en57', 5, -1), 'wagon'),
      names(pojazd(VEHICLE_LIST.find(v => v.class === 'tramwaj')!.id, 7.4, -1), 'tramwaj'),
      names(czlowiek(-0.3, 0), 'człowiek 0.34'),
      ...(['maluch', 'mini', 'duzyfiat', 'porszak', 'gklasa', 'f150', 'rolls', 'nyska', 'sprinterek'] as const).map((id, i) =>
        names(auto(id, 0.35 + i * 0.86, 0), autoType(id).name)
      ),
      ...[0.35, 2.05, 3.7, 5.5, 7.4].map((x, i) => czlowiek(x + 0.42, 0.12, ['#2f78b0', '#6fa53c', '#e5822c', '#a8629c', '#c4392c'][i])),
      names(auto('autobus', 0.4, 0.9), 'autobus'),
      czlowiek(1.2, 1, '#2f78b0'),
      names(auto('ogorek', 2.1, 0.9), 'ogórek'),
      names(auto('strazak', 3.6, 0.9), 'straż'),
      names(auto('smieciarka', 5, 0.9), 'śmieciarka'),
      names(auto('tirowicz', 6.7, 0.9), 'tir'),
      czlowiek(7.65, 1, '#6fa53c')
    ]
  },
  benzyna: () => [
    droga(-1, 9, 4),
    dom('kiosk-stacja', 1, 0, 1),
    dom('kompresor', 2, 0, 5),
    dom('kompresor', 3, 0, 3),
    dom('myjnia-zetony', 4.6, 0, 1),
    dom('myjnia-zetony', 5.6, 0, 1),
    dom('wiata-2', 0, 2, 1),
    dom('dystrybutor', 2, 2, 2),
    dom('dystrybutor', 2, 3, 5),
    dom('wiata-2', 3, 2, 4),
    dom('dystrybutor-prl', 6.2, 2.3, 2),
    dom('dystrybutor-prl', 7.3, 2.3, 7),
    dom('szybki-slupek', 7.2, 0.7, 3),
    dom('pylon', -1.2, 2.9, 2),
    {...auto('porszak', 1.45, 2.5, Math.PI), y: 0.01},
    {...auto('golf', 3.6, 2.5), y: 0.01},
    {...auto('maluch', 3.55, 3.5, Math.PI), y: 0.01},
    {...auto('syrena', 6.75, 3.65, Math.PI, 1), y: 0.05},
    {...auto('tajkun', 5.1, 0.6, -Math.PI / 2, 2), y: 0.02},
    {...auto('tirowicz', 5.2, 4.64), y: 0.03},
    {...auto('duzyfiat', 1, 4.64), y: 0.03},
    {...auto('kamper', 2.6, 4.36, Math.PI), y: 0.03},
    czlowiek(4.3, 2.9, '#a8629c', 0.01),
    czlowiek(1.9, 1.35, '#e5822c')
  ],
  prad: () => [
    droga(-1, 8, 3.2),
    dom('superladowajka', 0, 1, 1),
    dom('superladowajka', 1, 1, 2),
    dom('superladowajka', 2, 1, 4),
    dom('megapasek', 3.4, 1, 1),
    dom('megapasek', 4.4, 1, 2),
    dom('slupek-miejski', 5.8, 1, 1),
    dom('slupek-miejski', 6.8, 1, 3),
    dom('gniazdko', 7.9, 1.6, 2),
    dom('wiata-solarna', 0, -1.2, 1),
    dom('wiata-solarna', 2, -1.2, 2),
    {...auto('teslunia-3', 0.5, 1.78, Math.PI / 2), y: 0.012},
    {...auto('teslunia-x', 2.5, 1.8, Math.PI / 2), y: 0.012},
    {...auto('cyberklocek', 4.24, 2.0, Math.PI / 2), y: 0.012},
    {...auto('wulinek', 6.3, 1.72, Math.PI / 2), y: 0.018},
    {...auto('rimak', 1.6, 3.84), y: 0.03},
    {...auto('meleks', 8.3, 2.55, 0.3), y: 0.0},
    {...auto('tajkun', 0.6, -0.4, 0, 1), y: 0.01},
    {...auto('teslunia-s', 2.8, -0.6, Math.PI, 0), y: 0.01},
    czlowiek(1.5, 1.95, '#2f78b0', 0.012)
  ],
  wodor: () => [
    droga(-1, 6, 3.4),
    dom('wodor-kule', 0, 0, 1),
    dom('wodor-slupek', 2.2, 1.4, 1),
    dom('wodor-slupek', 3.2, 1.4, 3),
    dom('wodor-slupek', 4.2, 1.4, 4),
    dom('wiata-chmura', 2.2, -0.7, 1),
    dom('wiata-chmura', 4.2, -0.7, 4),
    {...auto('mirajka', 0.8, 2.45), y: 0.01},
    {...auto('neksio', 3.2, 0.3), y: 0.015},
    {...auto('wodnik', 3.0, 2.75, 0.15), y: 0.01},
    czlowiek(1.45, 2.6, '#e5822c', 0.01)
  ],
  kawalki: () =>
    [
      'dystrybutor-prl',
      'dystrybutor',
      'szybki-slupek',
      'pylon',
      'kiosk-stacja',
      'kompresor',
      'myjnia-zetony',
      'wiata-1',
      'gniazdko',
      'slupek-miejski',
      'superladowajka',
      'megapasek',
      'wodor-slupek',
      'wodor-kule'
    ].map((id, i) => ({...dom(id, (i % 7) * 1.5, Math.floor(i / 7) * 1.9, 3), name: buildingType(id).name}))
}
