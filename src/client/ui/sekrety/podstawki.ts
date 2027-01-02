import {Euler, Matrix4, Quaternion, Vector3} from 'three'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {Shape} from '../../render/kit.ts'
import {BODIES} from '../../render/models/zwierzeta.ts'
import {type Rekwizyt, rekwizyt} from '../../render/sekrety/modele.ts'
import {vehicleSection} from '../../render/vehicles/index.ts'
import {partShape} from '../../render/wildlife.ts'
import {podstawka} from '../bryly.ts'

/** Wspólny warsztat obrazków w dzienniku: kolory podstawek, tory i ustawianie modeli */

export const TRAWA = '#7fae4a'
export const PERON = '#c9c2b4'
export const ASFALT = '#565c6e'
export const ZWIR = '#a29a92'
export const SNIEG = '#f2f6fb'
export const NOC = '#3b4a78'
export const WODA = '#4b9fd2'
export const SZYNA = '#aeb6c2'

export const na = (gora: string, w = 0.56, d = 0.5): Shape => podstawka(new Shape().look({season: 'czysty'}), gora, w, d)
export type Rzecz = readonly [name: Rekwizyt, x: number, y: number, z: number, skala: number, obrot?: number]
export const z = (gora: string, ...rzeczy: readonly Rzecz[]): Shape => {
  const s = na(gora)
  for (const [name, x, y, zz, skala, obrot = 0] of rzeczy) s.add(rekwizyt(name), x, y, zz, obrot, skala)
  return s
}
/** Dwie szyny w poprzek podstawki */
export const tory = (s: Shape): Shape => {
  for (const x of [-0.36, -0.12, 0.12, 0.36]) s.box(x, 0, 0, 0.09, 0.025, 0.56, '#7a5a40')
  for (const zz of [-0.17, 0.17]) s.box(0, 0.025, zz, 1.04, 0.045, 0.035, SZYNA)
  return s
}
/** Wagon krótszy niż naprawdę i to, co siedzi mu na dachu */
export const naDachu = (co: readonly Rzecz[]): Shape => {
  const s = tory(na(ZWIR)).add(vehicleSection(vehicle('en57'), 1), 0, 0.06, 0, 0, 0.62)
  for (const [name, x, y, zz, skala, obrot = 0] of co) s.add(rekwizyt(name), x, y, zz, obrot, skala)
  return s
}
export const krople = (s: Shape): Shape => {
  for (const [x, y, zz, r] of [
    [-0.4, 0.28, 0.2, 0.05],
    [-0.28, 0.5, 0.28, 0.04],
    [0.36, 0.34, 0.26, 0.05],
    [0.42, 0.56, 0.02, 0.035],
    [-0.44, 0.56, -0.05, 0.04],
    [0.14, 0.16, 0.36, 0.045]
  ] as const)
    s.ico(x, y, zz, r, '#7cc3ea', {squash: 1.3})
  return s
}

/** Obroty w radianach: `kat` wokół pionu, `bok` na lewo, `przod` na patrzącego */
interface Ulozenie {
  kat?: number
  bok?: number
  przod?: number
  skala?: number
}
/** Stawia model pochylony; `add` umie tylko obracać wokół pionu */
export const poloz = (
  s: Shape,
  co: Shape,
  x: number,
  y: number,
  zz: number,
  {kat = 0, bok = 0, przod = 0, skala = 1}: Ulozenie = {}
): Shape =>
  s.place(
    co,
    new Matrix4().compose(
      new Vector3(x, y, zz),
      new Quaternion().setFromEuler(new Euler(przod, kat, bok, 'YXZ')),
      new Vector3(skala, skala, skala)
    )
  )

/** Zwierzę złożone z tych samych części co w lesie */
export const czworonog = (s: Shape, name: 'bizon' | 'bobr' | 'renifer', x: number, y: number, skala: number, obrot: number): Shape => {
  const b = BODIES[name]
  const zwierz = new Shape().add(partShape(name)).add(partShape(`${name}Glowa`), b.neck[0], b.neck[1], 0)
  for (const k of [1, -1]) for (const m of [1, -1]) zwierz.add(partShape(`${name}Noga`), k * b.long * 0.62, b.legs, m * b.wide * 0.6)
  return s.add(zwierz, x, y, 0, obrot, skala)
}
