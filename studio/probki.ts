import {GARMENTS, type CutId, type Garment} from '../src/shared/catalog/ubrania.ts'
import type {Slot} from '../src/shared/ludzie.ts'

/** Po jednej próbce każdego kroju na tors, nogi, całość i wierzch: pod id `k:koszula` można je założyć w arkuszu i w teście. */
const SAMPLES: Partial<Record<Slot, Record<string, string>>> = {
  tors: {
    podkoszulek: '#f7f5ee #24345c #cf352d',
    top: '#f2c21a #f7f5ee #f7f5ee',
    tshirt: '#cf352d #f7f5ee #f7f5ee',
    polo: '#8fd0b4 #f7f5ee #3f7a4a',
    koszula: '#8fc0dc #f7f5ee #24345c',
    bluza: '#8f949c #4a4e58 #f7f5ee',
    kaptur: '#3f7a4a #26242d #f7f5ee',
    sweter: '#c9973a #6f4528 #efe3c8',
    golf: '#7a2433 #7a2433 #26242d'
  },
  nogi: {
    jeansy: '#4a6c9c #8fb0cc #d9a93c',
    dres: '#24345c #f7f5ee #cf352d',
    bojowki: '#83805a #56603a #6f4528',
    eleganckie: '#4a4e58 #26242d #c3c9d2',
    dzwony: '#e8762c #6a4a9a #f2c21a',
    leginsy: '#cf3f86 #26242d #8f949c',
    szorty: '#2fa8a0 #f7f5ee #f2c21a',
    gacie: '#f7f5ee #cf352d #cf352d',
    spodniczka: '#cf352d #26242d #f7f5ee',
    spodnica: '#8fd0b4 #3f7a4a #f7f5ee'
  },
  calosc: {
    skora: '#8a5a33 #5d3a22 #d9c39a',
    sukienka: '#ea8fae #f7f5ee #cf3f86',
    suknia: '#6a4a9a #d9a93c #b49ad0',
    kombinezon: '#e8762c #c3c9d2 #d6f03a',
    ogrodniczki: '#4a6c9c #cf352d #f7f5ee',
    pizama: '#8fc0dc #f7f5ee #24345c',
    szlafrok: '#7a2433 #d9a93c #26242d',
    kostium: '#6f4528 #cdb58f #ea8fae'
  },
  wierzch: {
    kurtka: '#e8762c #24345c #f7f5ee',
    puchowka: '#cf352d #26242d #f7f5ee',
    ramoneska: '#26242d #c3c9d2 #d9a93c',
    marynarka: '#2f6fb0 #26242d #f7f5ee',
    plaszcz: '#cdb58f #a8642f #6f4528',
    futro: '#43291d #dcc79c #efe3c8',
    kamizelka: '#83805a #56603a #6f4528',
    peleryna: '#cf352d #2f6fb0 #f2c21a'
  }
}

export const probki: readonly Garment[] = Object.entries(SAMPLES).flatMap(([slot, list]) =>
  Object.entries(list).map(([cut, colors]): Garment => ({
    id: `k:${cut}`,
    name: cut,
    slot: slot as Slot,
    cut: cut as CutId,
    colors: colors.split(' '),
    price: 0,
    joke: ''
  }))
)
for (const g of probki) (GARMENTS as Map<string, Garment>).set(g.id, g)
