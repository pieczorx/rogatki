import {gladko} from './klocki.ts'
import {mieszaj, type Nastroj, NOC, ZLOTA} from './plan.ts'
import type {Budowa, Klatka, Stan} from './rezyser.ts'
import {swiat} from './swiat.ts'

const {sin, cos, max, min, PI} = Math

/** Kamera kręci się wokół celu: azymut (0 = od morza), kąt w górę, odległość, cel x, y, z i kąt widzenia */
type Klucz = readonly [azymut: number, wzwyz: number, dal: number, x: number, y: number, z: number, kat: number]

function okoZ([az, wzwyz, dal, x, y, z]: Klucz, {mx, my}: Stan, kolysze: number): [number, number, number] {
  const a = ((az + mx * 4 + kolysze) * PI) / 180
  const w = ((wzwyz - my * 2) * PI) / 180
  return [x + sin(a) * cos(w) * dal, max(0.3, y + sin(w) * dal), z + cos(a) * cos(w) * dal]
}

const NAD_MORZEM: Nastroj = {...ZLOTA, azymut: -64, wysokosc: 17, gora: '#5b8fd8', dol: '#ffd3a2'}

/** Jeden slajd na statki i ciuchy: gość w wybranym stroju stoi na wybranym statku */
export const port: Budowa = function* (pion) {
  const w = yield* swiat(pion)
  return {
    scene: w.scene,
    rozbieg: 0.4,
    klatka(s) {
      const lampy = w.ustaw(s, false)
      const {x, y, z} = w.postac
      const dal = (pion ? 4.6 : 3.3) + w.statek.dlugosc * 0.11
      const k: Klucz = pion ? [40, 8, dal, x - 0.4, y + 0.1, z, 40] : [40, 7, dal, x - 1.2, y + 0.36, z, 32]
      const [, , , cx, cy, cz, kat] = k
      return {
        ujecie: {
          oko: okoZ(k, s, sin(s.t * 0.13) * 1.1),
          cel: [cx, cy, cz],
          kat,
          ostrosc: dal,
          rozmycie: 0.5,
          przed: dal * 0.55,
          za: dal * 1.4 + 4,
          mgla: [dal + 30, dal + 130],
          cien: [cx, 0, cz - dal * 0.12, max(6, min(36, dal * 0.86))]
        },
        nastroj: NAD_MORZEM,
        lampy
      } satisfies Klatka
    }
  }
}

const PRZED_SWITEM: Nastroj = {
  ...mieszaj(NOC, ZLOTA, 0.4),
  azymut: 118,
  wysokosc: 16,
  slonce: '#ffb58e',
  moc: 2.6,
  niebo: '#a9b4ee',
  ziemia: '#9a86a8',
  tlo: 1.75,
  gora: '#3a5fc8',
  dol: '#ffc7a0',
  noc: 0.72,
  ekspozycja: 1.14
}

/** To samo miasto przed świtem: szlaban jest w górze i nikt między rogatkami nie stoi */
export const final: Budowa = function* (pion) {
  const w = yield* swiat(pion)
  const klucz: Klucz = pion ? [6, 7, 7.6, 0.95, 1.05, 0.6, 44] : [6, 5, 7, 0.5, 1.12, 0.6, 34]
  return {
    scene: w.scene,
    rozbieg: 0.5,
    klatka(s) {
      const lampy = w.ustaw(s, true)
      const [az, wzwyz, dal, x, y, z, kat] = klucz
      const k: Klucz = [az, wzwyz, dal * (1.16 - gladko(0.1, 0.8, s.p) * 0.16), x, y, z, kat]
      return {
        ujecie: {
          oko: okoZ(k, s, 0),
          cel: [x, y, z],
          kat,
          ostrosc: k[2],
          przed: 2.4,
          za: 18,
          rozmycie: 0.55,
          mgla: [24, 90],
          cien: [0, 0, 0, 12]
        },
        nastroj: PRZED_SWITEM,
        lampy
      } satisfies Klatka
    }
  }
}
