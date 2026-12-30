import type {Goods} from '../../../shared/catalog/types.ts'
import {Shape} from '../kit.ts'
import {Bryla, zapelnij} from '../vehicles/bryla.ts'
import {BARWY, type Loze, wSkrzyni} from '../vehicles/ladunki.ts'
import {stos} from './ladunek.ts'

// Ładownie, do których widać z góry. Statek pływa pusty, a towar kładzie się osobno i rośnie razem z tym, ile go wzięto:
// do barki się sypie, a na kontenerowcu przybywa pięter.

/** Jeden rząd kontenerów w poprzek pokładu: środek, długość i ile pięter ma każda kolumna */
export interface Zatoka {
  x: number
  l: number
  wys: readonly number[]
}
interface Ladownie {
  loza?: readonly Loze[]
  /** Pokład i wymiary kontenera */
  zatoki?: {y: number; w: number; h: number; paleta: readonly string[]; lista: readonly Zatoka[]}
  /** Zbiorniki bez okien: słupek z poziomem przy każdym */
  zbiorniki?: readonly {x: number; y: number; z: number; h: number}[]
  /** Co leży na obrazku w stoczni */
  wzor: Goods
}

const loze = (x: number, half: number, z: number, dno: number, brzeg: number, gora: number): Loze => ({x, half, z, dno, brzeg, gora})
const zatoki = (xs: readonly number[], l: number, wys: (x: number, i: number) => readonly number[]): Zatoka[] =>
  xs.map((x, i) => ({x, l, wys: wys(x, i)}))

const MAJERSK = [
  [3, 4, 4, 4, 4, 4, 4, 3],
  [4, 4, 5, 5, 5, 4, 4, 4],
  [4, 5, 5, 5, 5, 5, 5, 4],
  [5, 5, 5, 4, 4, 5, 5, 5],
  [4, 5, 5, 5, 5, 5, 4, 4],
  [4, 4, 5, 5, 5, 5, 5, 4],
  [3, 4, 4, 5, 5, 4, 4, 3],
  [0, 3, 4, 4, 4, 4, 3, 0],
  [0, 0, 3, 3, 3, 3, 0, 0]
] as const
const ZAKLESZCZONY = [
  [4, 5, 5, 5, 5, 5, 5, 5, 4],
  [5, 5, 6, 6, 6, 6, 5, 5, 5],
  [5, 6, 6, 6, 6, 6, 6, 6, 5],
  [6, 6, 6, 5, 5, 5, 6, 6, 6],
  [5, 5, 6, 6, 6, 5, 5, 4, 4],
  [0, 4, 5, 5, 5, 5, 5, 4, 0],
  [0, 0, 4, 4, 4, 4, 4, 0, 0]
] as const

export const LADOWNIE: Readonly<Record<string, Ladownie>> = {
  barka: {
    loza: [loze(-0.72, 0.48, 0.36, 0.07, 0.31, 0.52), loze(0.4, 0.49, 0.36, 0.07, 0.31, 0.52), loze(1.44, 0.44, 0.35, 0.07, 0.31, 0.52)],
    wzor: 'zboze'
  },
  soltysek: {
    loza: [loze(-1.02, 0.43, 0.31, 0.34, 0.47, 0.8), loze(1.0, 0.29, 0.31, 0.34, 0.47, 0.8), loze(1.68, 0.26, 0.31, 0.34, 0.47, 0.8)],
    wzor: 'wegiel'
  },
  gucio: {loza: [{x: 1.02, half: 0.44, z: 0.36, dno: 0.29, gora: 0.72}], wzor: 'deski'},
  kontenerowiec: {
    zatoki: {
      y: 0.73,
      w: 0.205,
      h: 0.17,
      paleta: ['#f0bf2a', '#5fa8c8', '#e8e4da', '#c4392c', '#2f5f8a', '#d8d2c4'],
      lista: zatoki([-5.05, -4.3, -2.35, -1.6, -0.85, -0.1, 0.65, 1.4, 2.9, 3.65], 0.68, (x, i) =>
        x > 3.5 ? MAJERSK[8] : x > 2.8 ? MAJERSK[7] : MAJERSK[(i * 3 + 1) % 7]!
      )
    },
    wzor: 'meble'
  },
  zakleszczony: {
    zatoki: {
      y: 0.81,
      w: 0.205,
      h: 0.17,
      paleta: ['#2f8a5c', '#c4392c', '#1f7a4f', '#2f78b7', '#e07a2a', '#d8d2c4', '#3f9a6a', '#8a3f5a'],
      lista: zatoki([-6.0, -5.25, -4.5, -2.7, -1.95, -1.2, -0.45, 0.3, 1.05, 1.8, 3.35, 4.1, 4.85], 0.7, (x, i) =>
        x > 4.8 ? ZAKLESZCZONY[6] : x > 4 ? ZAKLESZCZONY[5] : ZAKLESZCZONY[(i * 2 + 1) % 5]!
      )
    },
    wzor: 'herbata'
  },
  gazowiec: {zbiorniki: [-1.95, -0.45, 1.05, 2.5].map(x => ({x, y: 0.8, z: 0.735, h: 0.46})), wzor: 'sol'}
}

/** Pokrywy luków i prowadnice: to widać, gdy kontenerów nie ma */
export function pokrywy(s: Shape, id: string): void {
  const {y, w, h, lista} = LADOWNIE[id]!.zatoki!
  for (const {x, l, wys} of lista) {
    const kolumny = wys.filter(Boolean).length
    s.box(x, y - 0.03, 0, l, 0.026, kolumny * w, '#5b6a78', {top: '#6d7c8a'})
    for (const m of [-1, 1]) s.box(x - l / 2 - 0.02, y - 0.03, (m * kolumny * w) / 2, 0.025, h * 1.6, 0.025, '#c9d1d8')
  }
}

/** Rurki przy zbiornikach, w których stoi poziom */
export function rurki(s: Shape, id: string): void {
  for (const {x, y, z, h} of LADOWNIE[id]!.zbiorniki!)
    for (const m of [-1, 1]) s.box(x, y - 0.02, m * z, 0.09, h + 0.04, 0.03, '#f4f1e8').box(x, y, m * (z + 0.008), 0.05, h, 0.03, '#23252b')
}

/** Towar na tym statku, zapełniany od 0 do 1; null, gdy ładownia jest zamknięta */
export function ladunekStatku(id: string, goods: Goods): Bryla | null {
  const opis = LADOWNIE[id]
  if (!opis) return null
  const s = new Bryla().look({season: 'czysty', gloss: 0.3})
  for (const l of opis.loza ?? []) wSkrzyni(s, goods, l)
  if (opis.zatoki) {
    const {y, w, h, paleta, lista} = opis.zatoki
    // Co drugi kontener jest w barwie towaru, więc z brzegu widać, co płynie
    const barwy = paleta.flatMap((c, i) => [BARWY[goods][i % BARWY[goods].length]!, c])
    const pieter = Math.max(...lista.flatMap(z => z.wys))
    const rzedy = Array.from({length: pieter}, (_, p) => lista.filter(z => z.wys.some(n => n > p)).map(z => ({p, z}))).flat()
    for (const [i, {p, z}] of rzedy.entries())
      s.ruch('sztuka', 0, 0, i ? (i + 0.3) / rzedy.length : 0.004, () =>
        stos(
          s,
          z.x,
          y + p * h,
          0,
          z.l,
          w,
          h,
          z.wys.map(n => (n > p ? 1 : 0)),
          lista.indexOf(z) + p * 3,
          barwy
        )
      )
  }
  for (const {x, y, z, h} of opis.zbiorniki ?? [])
    s.ruch('slupek', 0, y, 0, () =>
      s.as({neon: 0.4}, () => {
        for (const m of [-1, 1]) s.box(x, y, m * (z + 0.014), 0.036, h, 0.03, BARWY[goods][0]!, {top: '#ffffff'})
      })
    )
  return s
}

/** To samo zastygłe, do obrazka w stoczni i w bazie */
export function pelnaLadownia(id: string): Shape | null {
  const opis = LADOWNIE[id]
  return opis ? zapelnij(ladunekStatku(id, opis.wzor)!, 0.85) : null
}
