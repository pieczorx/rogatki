import {Shape} from '../kit.ts'
import * as K from './stations-czesci.ts'

/** Szkic ramp towarowych: rampa, tablica i lampa */
const szkic =
  (long: number, deep: number) =>
  (w: K.Work): void => {
    K.apron(w, long - 0.04, deep + 0.46, K.WORN)
    w.s.add(new Shape().look({season: 'odsniezany'}).box(0, 0, 0, long * 0.4, 0.5, 0.4, '#a5563f'), 0, w.top, deep + 0.1)
    K.posted(w, 0, w.top + 0.5, 1.0, 0.7, 0.14)
    K.lampAt(w, K.newLamp(), long / 2 - 0.3, 0.9)
  }

export const RAMPY: Record<string, (w: K.Work) => void> = {
  'rail-ladownia': szkic(7, 2),
  'rail-terminal': szkic(11, 3),
  'bus-rampa': w => {
    K.apron(w, 0.96, 0.5, K.WORN)
    K.posted(w, 0, w.top + 0.42, 0.44, 0.44, 0.11)
    w.lamps.push({x: 0, z: 0.4, r: 1.2, color: '#ffce86', power: 0.7})
  },
  'bus-baza': szkic(3, 2),
  'woda-nabrzeze': szkic(3, 2),
  'woda-kontenery': szkic(5, 3)
}