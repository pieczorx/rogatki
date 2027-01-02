import type {Goods} from '../../../shared/catalog/types.ts'
import {shade} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {piatka} from './ladunki.ts'
import {axle, beam, both} from './parts.ts'

// Wózek tragarza i otwarty pojemnik z taśmy. Stoją na ziemi środkiem w zerze i jadą w +X, tak jak auta, a towar jest osobną
// bryłą, bo ten sam wózek wozi raz cegły, a raz dynie.

/** Uchwyt wózka: tu leżą dłonie, licząc od środka wózka */
export const UCHWYT = {x: -0.222, y: 0.212, z: 0.07} as const
/** Pół długości pojemnika razem z rantem */
export const POJEMNIK = 0.13
/** Najwyższy ładunek w pojemniku, licząc od gumy: tyle trzeba zmieścić pod kratą */
export const POJEMNIK_WYSOKI = 0.165

const DNO = 0.082

/** Platforma z niskimi burtami z desek na czterech kółkach, z pałąkiem do pchania */
export function wozek(): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty'})
  const rama = '#c9402f'
  s.box(0, DNO - 0.022, 0, 0.35, 0.014, 0.24, shade(rama, 0.8), {bottom: true})
  s.box(0, DNO - 0.008, 0, 0.34, 0.008, 0.232, '#b98a55', {top: '#cfa268'})
  // Burty: bez nich węgiel zostałby pod hutą
  both(side => s.box(0, DNO, side * 0.118, 0.35, 0.05, 0.012, rama, {top: shade(rama, 1.3)}))
  for (const e of [1, -1]) s.box(e * 0.169, DNO, 0, 0.012, 0.05, 0.226, rama, {top: shade(rama, 1.3)})
  for (const x of [-0.105, 0.11]) axle(s, x, {r: 0.036, z: 0.118, n: 8, face: '#f2c21a', tread: '#26282e', hub: '#3a3d45'})
  both(side => {
    beam(s, [-0.17, DNO - 0.01, side * 0.1], [UCHWYT.x, UCHWYT.y, side * 0.1], 0.016, '#4c515b', 4)
    s.drobne(() => beam(s, [-0.12, DNO, side * 0.106], [-0.192, DNO + 0.055, side * 0.104], 0.01, '#4c515b'))
  })
  beam(s, [UCHWYT.x, UCHWYT.y, -0.108], [UCHWYT.x, UCHWYT.y, 0.108], 0.018, '#23252b', 4)
  return s
}

export function towarWozka(goods: Goods): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty'})
  piatka(s, goods, {x: 0, half: 0.158, z: 0.109, dno: DNO, brzeg: DNO + 0.056, gora: 0.3})
  return s
}

/** Otwarta skrzynka z tworzywa: niska, żeby z góry było widać, co jest w środku */
export function pojemnik(): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty', gloss: 0.15})
  const [half, z, h, c] = [POJEMNIK, 0.092, 0.06, '#5f7fa6']
  const [jasny, ciemny] = [shade(c, 1.35), shade(c, 0.62)]
  s.box(0, 0.004, 0, 2 * half - 0.016, 0.006, 2 * z - 0.016, ciemny, {bottom: true})
  both(side => s.box(0, 0.004, side * (z - 0.005), 2 * half - 0.008, h, 0.01, c, {top: jasny}))
  for (const e of [1, -1]) s.box(e * (half - 0.009), 0.004, 0, 0.01, h, 2 * z - 0.02, c, {top: jasny})
  // Rant, za który łapie się ręką
  both(side => s.box(0, h - 0.004, side * (z + 0.001), 2 * half, 0.01, 0.01, jasny, {bottom: true}))
  for (const e of [1, -1]) s.box(e * (half - 0.003), h - 0.004, 0, 0.01, 0.01, 2 * z, jasny, {bottom: true})
  return s
}

export function towarPojemnika(goods: Goods): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty'})
  piatka(s, goods, {x: 0, half: POJEMNIK - 0.015, z: 0.08, dno: 0.011, brzeg: 0.062, gora: 0.16})
  return s
}
