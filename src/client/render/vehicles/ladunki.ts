import {type Goods, GOODS, type Vehicle} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import {Bryla, zapelnij} from './bryla.ts'
import {DECK, FLOOR, KUBLY, toyCar, tubOf} from './freight.ts'
import {beam, both, circle, flat, frame, GOLD, lumps, pane, rim, slat, STEEL, turned} from './parts.ts'

// Towar w wagonie, na ciężarówce i w stercie na ziemi. Każdy ładunek to jedna siatka na wszystkie zapełnienia: węgiel podnosi
// się razem z wierzchem, a skrzynek przybywa po sztuce (RUCH.poziom i RUCH.sztuka), więc sto wagonów to dalej jedno rysowanie.

/** Barwy towaru, od głównej */
export const BARWY: Readonly<Record<Goods, readonly string[]>> = {
  drewno: ['#8a5a30', '#9a6638', '#7a4e2a'],
  wegiel: ['#26262e', '#33343e', '#1a1a20', '#3d3f4a'],
  ruda: ['#a14f36', '#8a3f2a', '#b9634a', '#6e3a30'],
  zboze: ['#e0b23a', '#f0c95a', '#d19f2c', '#f7d878'],
  bursztyn: ['#f08a1c', '#ffae3a', '#d96f10', '#ffc861'],
  meble: ['#c98a4b', '#a4602c', '#e0ad74'],
  stal: ['#8d9bb0', '#a9b6c8', '#74829a'],
  pierogi: ['#f4e3bd', '#fff0c4', '#e9cf98'],
  bizuteria: ['#ffc72e', '#ffe07a', '#e0a520'],
  deski: ['#d9a866', '#e8bd80', '#cf9a55'],
  cegly: ['#c2553a', '#d0634a', '#b04a31'],
  maszyny: ['#4d7d8c', '#e0a030', '#6b97a5'],
  ropa: ['#3a3340', '#4b4352', '#2a2430'],
  paliwo: ['#d9402f', '#ea5a45', '#b93122'],
  ryby: ['#9fc0d4', '#c4dbe6', '#7fa3bd'],
  paprykarz: ['#d9622b', '#ec7d42', '#b94e1e'],
  miod: ['#f0a81c', '#ffc34d', '#d98f10'],
  borowiki: ['#8a5a33', '#a4713f', '#e8dcc3'],
  jagody: ['#4a4f9c', '#3a3f83', '#6167b5'],
  zurawina: ['#c4283a', '#e0475a', '#a31c2d'],
  wrzos: ['#a8629c', '#c17fb5', '#8b4a80'],
  lawenda: ['#8d78cf', '#a894e0', '#7461b5'],
  slonecznik: ['#f2c21a', '#ffd84d', '#5a4326'],
  kawa: ['#5a3a26', '#6e4a32', '#44291a'],
  szklo: ['#9fd3df', '#c5e8ef', '#7fbccb'],
  marmur: ['#e4dfe6', '#f5f2f6', '#c9c2cd'],
  futra: ['#b59a78', '#cbb392', '#94795a'],
  bale: ['#5f3d25', '#6d472c', '#51331e'],
  lod: ['#bfe6f5', '#e0f4fb', '#9bd3ea'],
  kakao: ['#6b3b22', '#854c2e', '#52290f'],
  bambus: ['#8fbf4d', '#a8d466', '#74a336'],
  herbata: ['#4f8a4a', '#6aa564', '#3b7037'],
  obsydian: ['#2b2636', '#3d3650', '#1b1724'],
  sol: ['#f2f0ea', '#ffffff', '#dcd9d0'],
  kokosy: ['#8c6239', '#a4784b', '#6f4b28'],
  dynie: ['#e8791e', '#f59440', '#c9600f']
}

/** Zapełnienie, od którego widać sztukę `i` z `n`. Pierwsza jest od razu, bo choćby jedna skrzynka to już nie pusty wagon. */
export const prog = (i: number, n: number): number => (i ? (i + 0.3) / n : 0.004)

// --- Sztuki: każda staje środkiem podstawy w (x, y, z) i mieści się w w × h × d ---

export interface Sztuka {
  /** Długość wzdłuż pojazdu; 0 = przez całą skrzynię */
  w: number
  h: number
  d: number
  /** Okrągłe układa się w piramidę: wyższy rząd leży w rowkach niższego */
  okragle?: boolean
  draw: (s: Bryla, x: number, y: number, z: number, i: number, long: number) => void
}

/** Kłoda ze słojami na czole; `r` to promień */
const kloda =
  (goods: Goods, r: number, czolo: readonly [string, string], sides = 7): Sztuka['draw'] =>
  (s, x, y, z, i, long) => {
    const h = hash(i, 77)
    const q = r * (0.92 + ((h & 15) / 15) * 0.1)
    const l = long * (0.965 + ((h >>> 4) & 7) / 230)
    const dx = x + (((h >>> 7) & 7) - 3.5) * 0.002 * long
    s.barrel(dx, y + r, z, q, l, BARWY[goods][h % 3]!, {sides, cap: czolo[0]})
    s.drobne(() => {
      for (const end of [1, -1] as const) flat(s, frame([dx + (end * l) / 2, y + r, z], [end, 0, 0]), circle(q * 0.52, 6), czolo[1], 0.0015)
    })
  }

/** Paczka desek na przekładkach, spięta taśmą */
const deski: Sztuka['draw'] = (s, x, y, z, i) => {
  const [w, h, d] = [0.42, 0.062, 0.19]
  const c = BARWY.deski[i % 3]!
  for (const e of [-0.13, 0.13]) s.box(x + e, y, z, 0.03, 0.014, d, '#8a5a30')
  s.box(x, y + 0.014, z, w, h - 0.016, d, c, {top: shade(c, 1.12)})
  s.drobne(() => {
    const top = frame([x, y + h - 0.002, z], [0, 1, 0], [0, 0, -1])
    for (const k of [-0.05, 0, 0.05]) pane(s, top, 0, k, w, 0.004, shade(c, 0.62), 0.001)
    both(side => {
      const f = frame([x, y + 0.038, z + (side * d) / 2], [0, 0, side])
      for (const k of [-0.008, 0.008]) pane(s, f, 0, k, w, 0.003, shade(c, 0.62), 0.001)
    })
    for (const e of [-0.16, 0.16]) s.box(x + e, y + 0.012, z, 0.01, h - 0.011, d + 0.004, '#3a3d45')
  })
}

/** Paleta cegieł: kostka z fugami i biała taśma */
const cegly: Sztuka['draw'] = (s, x, y, z, i) => {
  const [w, h, d] = [0.17, 0.125, 0.19]
  const c = BARWY.cegly[i % 3]!
  s.box(x, y, z, w + 0.006, 0.018, d + 0.006, '#b98a55')
  s.box(x, y + 0.018, z, w, h - 0.022, d, c, {top: shade(c, 1.14)})
  s.drobne(() => {
    const jasna = shade(c, 1.5)
    both(side => {
      const f = frame([x, y + 0.07, z + (side * d) / 2], [0, 0, side])
      for (const k of [-0.026, 0, 0.026]) pane(s, f, 0, k, w, 0.004, jasna, 0.001)
      for (const [a, k] of [
        [-0.05, 0.013],
        [0.03, 0.013],
        [-0.015, -0.013],
        [0.055, -0.013]
      ] as const)
        pane(s, f, a, k, 0.004, 0.024, jasna, 0.001)
    })
    const top = frame([x, y + h - 0.004, z], [0, 1, 0], [0, 0, -1])
    for (const k of [-0.05, 0, 0.05]) pane(s, top, 0, k, w, 0.004, jasna, 0.001)
    s.box(x, y + 0.016, z, 0.014, h - 0.018, d + 0.004, '#f4f1e8')
  })
}

/** Zwój blachy: błyszczący, z dziurą na wylot; `r` promień, `w` szerokość */
function zwoj(s: Bryla, x: number, y: number, z: number, r: number, w: number, color: string, sides = 9): void {
  s.as({gloss: 0.9}, () => {
    for (const side of [1, -1] as const) {
      const f = frame([x, y + r, z], [0, 0, side])
      turned(
        s,
        f,
        [
          [r, 0],
          [r, w / 2],
          [r * 0.4, w / 2 - 0.006]
        ],
        sides,
        [color, shade(color, 1.3)]
      )
      flat(s, f, circle(r * 0.4, sides), '#23252b', w / 2 - 0.007)
      const zwoje: [number, number][] = [
        [r * 0.74, w / 2 - 0.0014],
        [r * 0.62, w / 2 - 0.0014]
      ]
      s.drobne(() => turned(s, f, zwoje, sides, [shade(color, 0.85)]))
    }
    s.drobne(() => s.box(x, y + r * 0.02, z, 0.02, r * 1.965, w + 0.003, '#3a3d45'))
  })
}
const stal: Sztuka['draw'] = (s, x, y, z, i) => zwoj(s, x, y + 0.01, z, 0.088, 0.17, BARWY.stal[i % 3]!)

/** Maszyna na palecie: tokarka, silnik z kołem zamachowym albo coś w skrzyni, czego nikt nie zamawiał */
const maszyny: Sztuka['draw'] = (s, x, y, z, i) => {
  s.box(x, y, z, 0.25, 0.022, 0.2, '#b98a55', {top: '#cfa268'})
  const at = y + 0.022
  if (i % 3 === 0) {
    s.as({gloss: 0.5}, () => {
      s.bevel(x, at, z, 0.21, 0.07, 0.13, BARWY.maszyny[0]!, {r: 0.01, top: BARWY.maszyny[2]!})
      s.bevel(x - 0.06, at + 0.07, z, 0.075, 0.075, 0.12, BARWY.maszyny[0]!, {r: 0.01, top: BARWY.maszyny[2]!})
      s.barrel(x + 0.035, at + 0.108, z, 0.026, 0.12, '#cfd6de', {sides: 7, cap: '#8d97a5'})
    })
    s.drobne(() => {
      for (const [k, c] of ['#d8322a', '#4fae4a', '#f2c41c'].entries())
        s.box(x - 0.08 + k * 0.02, at + 0.11, z + 0.061, 0.01, 0.01, 0.006, c)
    })
  } else if (i % 3 === 1) {
    s.as({gloss: 0.5}, () => {
      s.bevel(x + 0.02, at, z, 0.15, 0.11, 0.12, BARWY.maszyny[1]!, {r: 0.012, top: shade(BARWY.maszyny[1]!, 1.2)})
      s.barrel(x - 0.075, at + 0.07, z, 0.066, 0.03, '#3a3d45', {sides: 9, cap: '#d8432f'})
      s.cylinder(x + 0.05, at + 0.11, z + 0.02, 0.014, 0.05, '#3a3d45', {sides: 6})
    })
    s.drobne(() =>
      both(side => [-0.035, 0, 0.035].forEach(k => s.box(x + 0.02 + k, at + 0.02, z + side * 0.062, 0.012, 0.075, 0.006, '#b5761c')))
    )
  } else {
    skrzynia(s, x, at, z, 0.22, 0.145, 0.17, '#d0a468')
    // Strzałki „tą stroną do góry”, oczywiście w dół
    s.drobne(() =>
      both(side => {
        const f = frame([x, at + 0.072, z + side * 0.085], [0, 0, side])
        for (const a of [-0.03, 0.03])
          flat(
            s,
            f,
            [
              [a, -0.026],
              [a + 0.02, 0.004],
              [a - 0.02, 0.004]
            ],
            '#c9362b',
            0.0075
          )
      })
    )
  }
}

/** Skrzynia z desek z listwami */
function skrzynia(s: Bryla, x: number, y: number, z: number, w: number, h: number, d: number, color: string): void {
  s.box(x, y, z, w, h, d, color, {top: shade(color, 1.18)})
  s.drobne(() =>
    both(side => {
      const f = frame([x, y + h / 2, z + (side * d) / 2], [0, 0, side])
      for (const b of [-0.4, 0.4]) slat(s, f, 0, b * h, w, h * 0.16, 0.006, shade(color, 0.8))
      for (const a of [-0.43, 0.43]) slat(s, f, a * w, 0, w * 0.1, h, 0.008, shade(color, 0.85))
    })
  )
}

/** Skrzynka z czubem owoców, grzybów albo kwiatów */
const skrzynka =
  (goods: Goods, o: {drewno?: string; duze?: boolean; kwiaty?: boolean} = {}): Sztuka['draw'] =>
  (s, x, y, z, i) => {
    const c = o.drewno ?? (i % 2 ? '#c89a5e' : '#d6ac70')
    s.box(x, y, z, 0.16, 0.066, 0.186, c, {top: shade(BARWY[goods][0]!, 0.7), taper: 1.05})
    s.drobne(() =>
      both(side => {
        const f = frame([x, y + 0.033, z + side * 0.094], [0, 0, side])
        for (const b of [-0.011, 0.012]) pane(s, f, 0, b, 0.158, 0.006, shade(c, 0.5), 0.0035)
      })
    )
    const barwy = o.kwiaty ? [BARWY[goods][0]!, BARWY[goods][1]!, '#6f9a4a'] : BARWY[goods]
    if (o.duze)
      for (const [a, b] of [
        [-0.04, -0.044],
        [0.04, 0.044]
      ] as const)
        s.ico(x + a, y + 0.078, z + b, 0.046, barwy, {seed: i + (a > 0 ? 5 : 0), squash: 0.82, jag: 0.05})
    else s.ico(x, y + 0.062, z, 0.092, barwy, {seed: i, squash: o.kwiaty ? 0.72 : 0.48, jag: o.kwiaty ? 0.2 : 0.12, flat: 0.1})
  }

/** Worek z juty z rozchyloną górą, żeby było widać, co jest w środku */
const worek =
  (goods: Goods): Sztuka['draw'] =>
  (s, x, y, z, i) => {
    const juta = i % 2 ? '#cdb58a' : '#d8c49c'
    s.ico(x, y + 0.055, z, 0.085, [juta, shade(juta, 0.93)], {seed: i, squash: 0.85, jag: 0.06, flat: 0.75})
    s.cylinder(x, y + 0.1, z, 0.046, 0.026, juta, {sides: 6, r2: 0.056, top: BARWY[goods][i % 3]!})
  }

/** Blok kamienia albo lodu */
const blok =
  (goods: Goods, gloss: number): Sztuka['draw'] =>
  (s, x, y, z, i) => {
    const c = BARWY[goods][i % 3]!
    s.as({gloss}, () => s.bevel(x, y, z, 0.215, 0.13, 0.185, c, {r: 0.012, top: shade(c, 1.06), edge: shade(c, 1.12)}))
    s.drobne(() => {
      // Żyłka w marmurze, pęknięcie w lodzie
      both(side => {
        const f = frame([x, y + 0.065, z + side * 0.0925], [0, 0, side])
        flat(
          s,
          f,
          [
            [-0.08, -0.03],
            [0.02, 0.018],
            [0.09, 0.042],
            [0.0, 0.022]
          ],
          shade(c, goods === 'lod' ? 1.3 : 0.76),
          0.0012
        )
      })
    })
  }

/** Beczułka: miód jedzie w drewnie, bo tak się go pamięta */
const beczka: Sztuka['draw'] = (s, x, y, z, i) => {
  const c = i % 2 ? '#c98a3a' : '#b87a30'
  s.lathe(
    x,
    y,
    z,
    [
      [0.056, 0],
      [0.07, 0.06],
      [0.057, 0.118],
      [0, 0.118]
    ],
    [c, shade(c, 1.12), BARWY.miod[i % 3]!],
    8
  )
  s.drobne(() => {
    for (const k of [0.022, 0.09]) s.cylinder(x, y + k, z, 0.0665, 0.01, '#5b6069', {sides: 8})
  })
}

/** Stalowa beczka: ropa w czarnej, paliwo w czerwonej z białym pasem */
const bania =
  (goods: Goods, pas: string): Sztuka['draw'] =>
  (s, x, y, z, i) => {
    const c = BARWY[goods][i % 3]!
    s.as({gloss: 0.55}, () => s.cylinder(x, y, z, 0.064, 0.158, c, {sides: 9, top: shade(c, 1.3)}))
    s.drobne(() => {
      s.cylinder(x, y + 0.06, z, 0.0665, 0.038, pas, {sides: 9})
      for (const k of [0.016, 0.142]) s.cylinder(x, y + k, z, 0.0675, 0.009, shade(c, 0.75), {sides: 9})
      s.cylinder(x + 0.026, y + 0.158, z + 0.012, 0.013, 0.008, pas, {sides: 6, top: pas})
    })
  }

/** Zgrzewka puszek paprykarzu: srebrne wieczka i kremowa etykieta */
const puszki: Sztuka['draw'] = (s, x, y, z, i) => {
  s.box(x, y, z, 0.166, 0.014, 0.192, '#b98a55')
  for (const [a, b] of [
    [-0.04, -0.048],
    [0.04, -0.048],
    [-0.04, 0.048],
    [0.04, 0.048]
  ] as const) {
    s.as({gloss: 0.7}, () => s.cylinder(x + a, y + 0.014, z + b, 0.036, 0.075, BARWY.paprykarz[i % 3]!, {sides: 7, top: '#e6ecf2'}))
    s.drobne(() => s.cylinder(x + a, y + 0.038, z + b, 0.0372, 0.026, '#ffe9b8', {sides: 7}))
  }
}

/** Szyby stoją pionowo w stojaku, bo leżące nie dojechały nigdy */
const szyby: Sztuka['draw'] = (s, x, y, z, i) => {
  s.box(x, y, z, 0.15, 0.03, 0.4, '#8a5a30', {top: '#a8703d'})
  s.as({gloss: 1}, () => {
    for (const [k, a] of [-0.045, 0, 0.045].entries())
      s.box(x + a, y + 0.03, z, 0.016, 0.21 - k * 0.012, 0.36, BARWY.szklo[(k + i) % 3]!, {top: '#e8fbff', taperZ: 0.94, taper: 1})
  })
  s.drobne(() => {
    for (const e of [1, -1]) {
      beam(s, [x - 0.07, y + 0.02, z + e * 0.17], [x + 0.07, y + 0.2, z + e * 0.17], 0.014, '#8a5a30', 4)
      beam(s, [x + 0.07, y + 0.02, z + e * 0.17], [x - 0.07, y + 0.2, z + e * 0.17], 0.014, '#8a5a30', 4)
    }
  })
}

/** Bela kożuchów przewiązana sznurkiem */
const bela: Sztuka['draw'] = (s, x, y, z, i) => {
  const c = BARWY.futra[i % 3]!
  s.ico(x, y + 0.068, z, 0.115, [c, shade(c, 1.1), shade(c, 0.92)], {seed: i, squash: 0.72, jag: 0.16, flat: 0.8})
  s.drobne(() => s.box(x, y + 0.004, z, 0.014, 0.14, 0.19, '#7a2f24', {taper: 0.9}))
}

/** Sztuka mebla: fotel, szafa na leżąco, stół do góry nogami albo komoda */
const mebel: Sztuka['draw'] = (s, x, y, z, i) => {
  const wood = BARWY.meble[i % 3]!
  s.as({gloss: 0.6}, () => {
    if (i % 4 === 0) {
      const cloth = ['#3f8a6a', '#c9553a', '#3f6fa8'][(i >> 2) % 3]!
      s.as({gloss: 0}, () => {
        s.bevel(x, y, z, 0.17, 0.08, 0.2, cloth, {r: 0.014, top: shade(cloth, 1.2)})
        s.bevel(x - 0.075, y + 0.06, z, 0.045, 0.13, 0.2, cloth, {r: 0.014})
        for (const e of [1, -1]) s.box(x + 0.01, y + 0.06, z + e * 0.088, 0.15, 0.055, 0.032, shade(cloth, 0.85))
      })
    } else if (i % 4 === 1) {
      s.bevel(x, y, z, 0.24, 0.15, 0.32, wood, {r: 0.01, top: shade(wood, 1.15)})
      s.drobne(() => {
        const f = frame([x, y + 0.15, z], [0, 1, 0], [1, 0, 0])
        for (const e of [-0.075, 0.075]) rim(s, f, e, 0, 0.12, 0.18, 0.008, 0.006, shade(wood, 0.75))
        for (const e of [-0.012, 0.012]) s.box(x + 0.02, y + 0.15, z + e, 0.03, 0.01, 0.006, GOLD)
      })
    } else if (i % 4 === 2) {
      s.box(x, y, z, 0.24, 0.024, 0.3, wood, {top: shade(wood, 1.2)})
      for (const a of [-0.1, 0.1])
        for (const b of [-0.12, 0.12]) s.box(x + a, y + 0.024, z + b, 0.024, 0.15, 0.024, shade(wood, 0.85), {taper: 0.7})
    } else {
      s.bevel(x, y, z, 0.2, 0.19, 0.26, shade(wood, 1.1), {r: 0.01, top: shade(wood, 1.3)})
      s.drobne(() =>
        both(side => {
          const f = frame([x, y + 0.095, z + side * 0.13], [0, 0, side])
          for (const b of [-0.055, 0, 0.055]) {
            pane(s, f, 0, b, 0.16, 0.042, shade(wood, 0.85), 0.001)
            slat(s, f, 0, b, 0.03, 0.006, 0.01, GOLD)
          }
        })
      )
    }
  })
}

/** Skarb: skrzynia, z której się wysypuje */
const skarb: Sztuka['draw'] = (s, x, y, z, i) => {
  const k = 0.88
  s.as({gloss: 0.9, season: 'czysty'}, () => {
    s.bevel(x, y, z, 0.24 * k, 0.12 * k, 0.24 * k, '#7a4a24', {r: 0.012})
    for (const e of [-0.08, 0.08]) s.box(x + e * k, y, z, 0.03 * k, 0.125 * k, 0.246 * k, GOLD)
    s.as({neon: 0.18}, () => {
      for (let n = 0; n < 5; n++) {
        const h = hash(i, n, 31)
        s.ico(
          x + (((h & 63) / 63) * 0.15 - 0.075) * k,
          y + (0.125 + ((h >>> 6) & 7) * 0.004) * k,
          z + (((h >>> 9) & 63) / 63) * 0.16 * k - 0.08 * k,
          0.042 * k,
          n === 1 ? ['#ff5a7a', '#ff8aa0'] : n === 3 ? ['#4fd0ff', '#9fe6ff'] : BARWY.bizuteria
        )
      }
    })
    // Wieko odchylone do tyłu
    const [a, b, c, d]: Vec[] = [
      [x - 0.12 * k, y + 0.12 * k, z + 0.12 * k],
      [x - 0.12 * k, y + 0.12 * k, z - 0.12 * k],
      [x - 0.17 * k, y + 0.25 * k, z - 0.12 * k],
      [x - 0.17 * k, y + 0.25 * k, z + 0.12 * k]
    ]
    s.quad(a!, b!, c!, d!, '#8a5a30').quad(b!, a!, d!, c!, '#5e3a1c')
  })
}

/** Taca pierogów, jeszcze ciepłych */
const taca: Sztuka['draw'] = (s, x, y, z, i) => {
  s.box(x, y, z, 0.17, 0.034, 0.2, '#dfe5ea', {top: '#c4ccd4', taper: 1.05})
  for (const [k, [a, b]] of (
    [
      [-0.036, -0.048],
      [0.04, 0.004],
      [-0.03, 0.056]
    ] as const
  ).entries()) {
    const c = BARWY.pierogi[(i + k) % 3]!
    s.ico(x + a, y + 0.044, z + b, 0.046, [c, shade(c, 0.94), '#fff6d8'], {squash: 0.62, flat: 0.5, seed: i + k})
  }
}

/** Sypkie, gdy nie ma burt: biały wór z uszami i czubem towaru */
const bigbag =
  (goods: Goods): Sztuka['draw'] =>
  (s, x, y, z, i) => {
    const c = i % 2 ? '#e8e4d8' : '#f2efe4'
    s.box(x, y, z, 0.2, 0.15, 0.19, c, {taper: 0.94, top: BARWY[goods][0]!})
    const gloss = goods === 'bursztyn' ? 0.9 : goods === 'wegiel' || goods === 'obsydian' ? 0.55 : 0.1
    s.as({gloss, neon: goods === 'bursztyn' ? 0.2 : 0}, () =>
      s.ico(x, y + 0.142, z, 0.098, BARWY[goods], {seed: i, squash: 0.52, jag: 0.16, flat: 0.1})
    )
    s.drobne(() => {
      for (const e of [1, -1])
        for (const g of [1, -1]) beam(s, [x + e * 0.092, y + 0.13, z + g * 0.086], [x + e * 0.06, y + 0.2, z + g * 0.06], 0.012, '#2f5f9a')
      both(side => pane(s, frame([x, y + 0.08, z + side * 0.0925], [0, 0, side]), 0, 0, 0.09, 0.06, BARWY[goods][0]!, 0.0035))
    })
  }

/** Towar w sztukach; czego tu nie ma, to się sypie */
const SZTUKI: Partial<Record<Goods, Sztuka>> = {
  drewno: {w: 0, h: 0.1, d: 0.108, okragle: true, draw: kloda('drewno', 0.053, ['#dcae78', '#c08a50'])},
  bale: {w: 0, h: 0.115, d: 0.125, okragle: true, draw: kloda('bale', 0.062, ['#ecd2a6', '#c98f56'])},
  bambus: {w: 0, h: 0.058, d: 0.066, okragle: true, draw: kloda('bambus', 0.032, ['#dfe9b8', '#7c9a45'], 5)},
  deski: {w: 0.44, h: 0.064, d: 0.205, draw: deski},
  cegly: {w: 0.19, h: 0.127, d: 0.205, draw: cegly},
  stal: {w: 0.185, h: 0.17, d: 0.2, draw: stal},
  maszyny: {w: 0.27, h: 0.2, d: 0.212, draw: maszyny},
  meble: {w: 0.25, h: 0.2, d: 0.36, draw: mebel},
  bizuteria: {w: 0.25, h: 0.24, d: 0.42, draw: skarb},
  pierogi: {w: 0.185, h: 0.075, d: 0.212, draw: taca},
  ropa: {w: 0.145, h: 0.172, d: 0.145, draw: bania('ropa', '#8a8394')},
  paliwo: {w: 0.145, h: 0.172, d: 0.145, draw: bania('paliwo', '#fff4ec')},
  ryby: {w: 0.175, h: 0.095, d: 0.2, draw: skrzynka('ryby', {drewno: '#4f8fc0'})},
  paprykarz: {w: 0.175, h: 0.1, d: 0.205, draw: puszki},
  miod: {w: 0.145, h: 0.12, d: 0.145, draw: beczka},
  borowiki: {w: 0.175, h: 0.095, d: 0.2, draw: skrzynka('borowiki')},
  jagody: {w: 0.175, h: 0.095, d: 0.2, draw: skrzynka('jagody', {drewno: '#f0ece0'})},
  zurawina: {w: 0.175, h: 0.095, d: 0.2, draw: skrzynka('zurawina', {drewno: '#f0ece0'})},
  wrzos: {w: 0.175, h: 0.12, d: 0.2, draw: skrzynka('wrzos', {kwiaty: true})},
  lawenda: {w: 0.175, h: 0.12, d: 0.2, draw: skrzynka('lawenda', {kwiaty: true})},
  slonecznik: {w: 0.175, h: 0.12, d: 0.2, draw: skrzynka('slonecznik', {kwiaty: true})},
  dynie: {w: 0.175, h: 0.115, d: 0.2, draw: skrzynka('dynie', {duze: true})},
  kokosy: {w: 0.175, h: 0.115, d: 0.2, draw: skrzynka('kokosy', {duze: true})},
  kawa: {w: 0.17, h: 0.11, d: 0.19, draw: worek('kawa')},
  kakao: {w: 0.17, h: 0.11, d: 0.19, draw: worek('kakao')},
  herbata: {w: 0.17, h: 0.11, d: 0.19, draw: worek('herbata')},
  marmur: {w: 0.23, h: 0.133, d: 0.2, draw: blok('marmur', 0.6)},
  lod: {w: 0.23, h: 0.133, d: 0.2, draw: blok('lod', 1)},
  szklo: {w: 0.17, h: 0.25, d: 0.42, draw: szyby},
  futra: {w: 0.21, h: 0.125, d: 0.21, draw: bela}
}

export const sypki = (goods: Goods): boolean => SZTUKI[goods] === undefined

/** Miejsce na towar w układzie członu: środek, połowa długości i szerokości, dno i brzeg burt */
export interface Loze {
  x: number
  half: number
  z: number
  dno: number
  /** Dotąd sypie się do pełna; brak = nie ma burt, więc sypkie jedzie w workach */
  brzeg?: number
  /** Dotąd układa się sztuki */
  gora: number
  /** O tyle lej jest krótszy przy dnie, z każdej strony */
  skos?: number
  /** Jaka część szerokości zostaje przy dnie */
  dolem?: number
  /** Wiadro, garnek, wanna: towar trzyma się owalu, a nie prostokąta */
  owal?: true
  /** O tyle sypkie wystaje w środku ponad brzeg; domyślnie tyle, ile zwykle sypie się tego towaru */
  czub?: number
  /** Także towar w sztukach sypie się tu luzem: jagody w łubiance, ziarna w młynku */
  luzem?: true
  /** Ściany są ze szkła, więc pod wierzchem widać cały słup towaru */
  szklo?: true
}

/** Punkt kwadratu (-1..1) przeniesiony na koło, tak że brzeg trafia na brzeg */
const naOwal = (u: number, v: number): [number, number] => [u * Math.sqrt(1 - (v * v) / 2), v * Math.sqrt(1 - (u * u) / 2)]

/** Tyle trójkątów wolno mieć całemu towarowi w jednym wagonie; przegrody dzielą się tym po równo */
const BUDZET = 1150

/** Tyle z każdej strony zostaje na przegródkę */
const SZPARA = 0.012
/** Część łoża dla przegrody `k` z `n` */
const kawalek = (l: Loze, k: number, n: number): Loze =>
  n < 2 ? l : {...l, x: l.x - l.half + ((2 * k + 1) * l.half) / n, half: l.half / n - SZPARA}
/** Granice między przegrodami */
const granice = (l: Loze, n: number): number[] => Array.from({length: n - 1}, (_, k) => l.x - l.half + (2 * (k + 1) * l.half) / n)

/** Sztuka dłuższa niż przegroda staje w poprzek albo maleje: inaczej szafa weszłaby sąsiadowi do węgla */
function dopasuj(czym: Sztuka, l: Loze): Sztuka {
  if (!czym.w || czym.w <= 2 * l.half + 0.012) return czym
  const wzdluz = (2 * l.half) / czym.w
  const wpoprzek = Math.min(1, (2 * l.half) / czym.d, (2 * l.z) / czym.w)
  const obrot = wpoprzek > wzdluz
  const k = obrot ? wpoprzek : wzdluz
  return {
    w: (obrot ? czym.d : czym.w) * k,
    h: czym.h * k,
    d: (obrot ? czym.w : czym.d) * k,
    draw: (s, x, y, z, i, long) => {
      const jedna = new Bryla().look({season: 'czysty'})
      czym.draw(jedna, 0, 0, 0, i, long)
      mniejsza(s, jedna, x, y, z, obrot ? Math.PI / 2 : 0, k)
    }
  }
}

/** Układa sztuki warstwami od dna; zwraca, ile się zmieściło */
export function sztuki(s: Bryla, goods: Goods, l: Loze, jakie: Sztuka = SZTUKI[goods]!, limit = BUDZET): number {
  const czym = dopasuj(jakie, l)
  const na = (long: number, step: number): number => Math.max(1, Math.floor((long + 0.012) / step))
  const proba = new Bryla()
  for (let i = 0; i < 4; i++) czym.draw(proba, 0, 0, 0, i, 1)
  const najwyzej = Math.max(1, Math.floor(limit / (proba.vertices / 12)))
  const nz = na(2 * l.z, czym.d)
  const pelne = czym.w ? na(2 * l.half, czym.w) : 1
  // Czego nie da się narysować w całości, to rozkłada się rzadziej po całej podłodze, a nie w jednym końcu
  const nx = Math.min(pelne, Math.max(1, Math.floor(najwyzej / nz)))
  const luz = nx < pelne ? Infinity : 1.12
  const ny = Math.max(1, Math.floor((l.gora - l.dno + 0.02) / czym.h))
  const miejsca: Vec[] = []
  for (let r = 0; r < ny; r++) {
    // Okrągłe w wyższym rzędzie leżą między dwoma z niższego
    const row = czym.okragle ? Math.max(1, nz - (r % 2)) : nz
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < row; k++) {
        const dx = nx === 1 ? 0 : ((i + 0.5) / nx - 0.5) * Math.min(2 * l.half, nx * czym.w * luz)
        const dz = row === 1 ? 0 : (k - (row - 1) / 2) * Math.min((2 * l.z) / nz, czym.d * 1.06)
        miejsca.push([l.x + dx, l.dno + r * czym.h * (czym.okragle ? 0.9 : 1), dz])
      }
  }
  // W owalu rogi są puste, bo sztuka przebiłaby ściankę
  const wOwalu = l.owal
    ? miejsca.filter(([x, , z]) => ((Math.abs(x - l.x) + czym.w * 0.34) / l.half) ** 2 + ((Math.abs(z) + czym.d * 0.34) / l.z) ** 2 < 1.02)
    : miejsca
  if (!wOwalu.length) wOwalu.push([l.x, l.dno, 0])
  const n = Math.min(wOwalu.length, najwyzej)

  for (const [i, [x, y, z]] of wOwalu.slice(0, n).entries())
    s.ruch('sztuka', 0, 0, prog(i, n), () => czym.draw(s, x, y, z, i, 2 * l.half * 0.97))
  return n
}

/** Łagodny kopiec sypkiego towaru: siatka 6 na 4 pola, wyższa w środku */
function kopka(
  s: Bryla,
  cx: number,
  x: number,
  z: number,
  y: number,
  high: number,
  colors: readonly string[],
  seed: number,
  sunk = 0.02,
  owal = false
): void {
  const nx = 7
  const nz = 4
  const at = (i: number, k: number): Vec => {
    const u = (i / nx) * 2 - 1
    const v = (k / nz) * 2 - 1
    const edge = Math.max(Math.abs(u) ** 3, Math.abs(v) ** 2)
    const bump = ((hash(seed, i, k) & 255) / 255 - 0.5) * high * 0.35 * (1 - edge)
    const [a, b] = owal ? naOwal(u, v) : [u, v]
    return [cx + a * x, y + (edge >= 0.999 ? -sunk : high * (1 - edge) + bump), b * z]
  }
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const [a, b, c, d] = [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)]
      const paint = (j: number): string => colors[hash(seed, i * 2 + j, k + 9) % colors.length]!
      if ((i + k) % 2) s.tri(a, b, c, paint(0)).tri(a, c, d, paint(1))
      else s.tri(a, b, d, paint(0)).tri(b, c, d, paint(1))
    }
}

interface Sypkie {
  gloss: number
  neon?: number
  /** Czub nad brzegiem i wielkość brył; ziarno brył nie ma */
  czub: number
  bryly?: number
  /** Kulki zamiast kanciastych brył i ile razy gęściej */
  kulki?: number
}
const SYPKIE: Partial<Record<Goods, Sypkie>> = {
  wegiel: {gloss: 0.55, czub: 0.075, bryly: 0.048},
  ruda: {gloss: 0.2, czub: 0.07, bryly: 0.052},
  zboze: {gloss: 0.1, czub: 0.13},
  bursztyn: {gloss: 0.95, neon: 0.22, czub: 0.06, bryly: 0.05},
  sol: {gloss: 0.35, czub: 0.12},
  obsydian: {gloss: 1, czub: 0.06, bryly: 0.056}
}
const LUZEM: Sypkie = {gloss: 0.1, czub: 0.08}
/** To, co zwykle jedzie w skrzynkach i workach, a w swoim wagonie leży luzem */
const W_NACZYNIU: Partial<Record<Goods, Sypkie>> = {
  miod: {gloss: 1, neon: 0.16, czub: 0.02},
  borowiki: {gloss: 0.25, czub: 0.08, bryly: 0.062, kulki: 1.3},
  jagody: {gloss: 0.6, czub: 0.09, bryly: 0.036, kulki: 2.4},
  zurawina: {gloss: 0.8, czub: 0.09, bryly: 0.036, kulki: 2.4},
  wrzos: {gloss: 0, czub: 0.1, bryly: 0.05},
  lawenda: {gloss: 0, czub: 0.1, bryly: 0.05},
  slonecznik: {gloss: 0.1, czub: 0.1, bryly: 0.045},
  kawa: {gloss: 0.6, czub: 0.1, bryly: 0.03, kulki: 2.2},
  kakao: {gloss: 0.3, czub: 0.1, bryly: 0.036, kulki: 1.6},
  herbata: {gloss: 0.05, czub: 0.11, bryly: 0.034},
  pierogi: {gloss: 0.35, czub: 0.09, bryly: 0.062, kulki: 1.3},
  lod: {gloss: 1, czub: 0.07, bryly: 0.058},
  kokosy: {gloss: 0.15, czub: 0.09, bryly: 0.075, kulki: 1},
  dynie: {gloss: 0.45, czub: 0.09, bryly: 0.085, kulki: 1}
}

/** Sypkie w burtach: wierzch podnosi się i opada razem z zapełnieniem */
function luzem(s: Bryla, goods: Goods, l: Loze): void {
  const {gloss, neon = 0, czub: zwykly, bryly, kulki} = SYPKIE[goods] ?? (l.luzem && W_NACZYNIU[goods]) ?? LUZEM
  const czub = l.czub ?? zwykly
  const colors = BARWY[goods]
  const y = l.brzeg! - 0.045
  const waski = l.skos ? 1 - l.skos / l.half : 1
  const rysuj = (): unknown =>
    s.as({gloss, neon}, () => {
      kopka(s, l.x, l.half, l.z, y, czub, colors, goods.length * 7, 0.02, l.owal)
      const [w, d] = l.owal ? [1.45, 1.35] : [1.75, 1.6]
      if (bryly)
        lumps(s, l.x, y, l.half * w, l.z * d, czub, colors, {
          seed: 5 + goods.length,
          many: Math.round((5 + l.half * 14) * (kulki ?? 1)),
          size: bryly,
          round: kulki !== undefined
        })
      if (goods !== 'zboze') return
      // Szufla wbita w ziarno
      s.drobne(() => {
        const x = l.x + l.half * 0.35
        beam(s, [x, y + 0.08, 0.03], [x + 0.09, y + 0.26, 0.06], 0.016, '#8a5a30', 4)
        s.box(x - 0.01, y + 0.06, 0.025, 0.02, 0.05, 0.07, STEEL)
      })
    })
  // Shader zwęża opadający wierzch wokół środka wagonu, więc lej z boku rośnie jak kopiec: od swojego dna
  if (l.x && l.skos) s.ruch('kopiec', l.x, l.dno, 0, rysuj)
  else s.ruch('poziom', y - l.dno - 0.012, waski, l.dolem ?? 1, rysuj)
}

/** Rozmiar kontenera: na szynach mieści się większy niż na jezdni */
interface Pudlo {
  h: number
  d: number
}
const KOLEJOWY: Pudlo = {h: 0.32, d: 0.42}

function kontener(s: Bryla, x: number, y: number, w: number, color: string, znak: string, {h, d}: Pudlo): void {
  s.as({gloss: 0.4, season: 'czysty'}, () => {
    s.box(x, y, 0, w, h, d, color, {top: shade(color, 1.18), bottom: true})
    const n = Math.round(w / 0.085)
    both(side => {
      const f = frame([x, y + h / 2, (side * d) / 2], [0, 0, side])
      s.drobne(() => {
        for (let i = 0; i < n; i++)
          slat(s, f, (-w * 0.45 + (w * 0.9 * i) / (n - 1)) * side, 0, (w / n) * 0.45, h - 0.05, 0.008, shade(color, i % 2 ? 0.92 : 1.05))
      })
      for (const b of [0.01 - h / 2, h / 2 - 0.01]) slat(s, f, 0, b, w, 0.022, 0.012, shade(color, 0.8))
      // Plakietka w barwie towaru, bo same kontenery niczego nie mówią
      pane(s, f, -w * 0.24 * side, 0.03, w * 0.34, 0.12, '#f4f1e8', 0.013)
      pane(s, f, -w * 0.24 * side, 0.03, w * 0.34 - 0.024, 0.096, znak, 0.0145)
    })
    s.drobne(() => {
      for (const end of [1, -1] as const) {
        const f = frame([x + (end * w) / 2, y + h / 2, 0], [end, 0, 0])
        for (const a of [-0.31, -0.12, 0.12, 0.31]) slat(s, f, a * d, 0, 0.009, h - 0.04, 0.012, '#dfe4ea')
      }
    })
  })
}

/** Kontenery jeden za drugim, a na niskim wagonie także jeden na drugim. `przegroda` rysuje z nich tylko jeden. */
export function kontenery(s: Bryla, goods: Goods, l: Loze, pietra: number, pudlo = KOLEJOWY, przegroda?: {k: number; n: number}): void {
  const paints = ['#d8622a', '#2f8a6a', '#2f6db0', '#c9a22a']
  const n = przegroda ? przegroda.n / pietra : Math.max(1, Math.round(l.half / 0.36))
  const w = (2 * l.half) / n - 0.02
  const ile = n * pietra
  for (const i of przegroda ? [przegroda.k] : Array.from({length: ile}, (_, k) => k))
    s.ruch('sztuka', 0, 0, przegroda ? prog(0, 1) : prog(i, ile), () =>
      kontener(
        s,
        l.x - l.half + ((i % n) + 0.5) * (w + 0.02),
        l.dno + Math.floor(i / n) * (pudlo.h + 0.005),
        w,
        paints[(i + goods.length) % 4]!,
        BARWY[goods][0]!,
        pudlo
      )
    )
}

// --- Wskaźnik na burcie: tam, gdzie towaru nie widać ---

export interface Miernik {
  x: number
  /** Od dołu słupka */
  y: number
  z: number
  h: number
  /** Szerokość; kilka słupków obok siebie ma ją mniejszą */
  w?: number
  /** Na obu burtach w tym samym miejscu; bez tego po obrocie wagonu wskaźnik wypada tam, gdzie był */
  prosto?: true
}
const wzdluz = (m: Miernik, side: number): number => (m.prosto ? m.x : m.x * side)

/** Gdzie zamknięty wagon ma szklany słupek z poziomem; na obu burtach tak samo. Każda przegroda ma swój. */
export function miernikiOf(v: Vehicle): readonly Miernik[] {
  const miejsca = gdzieMiernik(v)
  const [m] = miejsca
  const n = v.przegrody ?? 1
  if (!m || n < 2 || miejsca.length === n) return miejsca
  const w = Math.min(0.05, 0.2 / n)
  return Array.from({length: n}, (_, k) => ({...m, w, x: m.x + (k - (n - 1) / 2) * (w + 0.006)}))
}

function gdzieMiernik(v: Vehicle): readonly Miernik[] {
  const h = v.look.length / 2
  switch (v.id) {
    case 'towarowy-silos':
      return [-0.46, 0, 0.46].map(x => ({x, y: 0.27, z: 0.198, h: 0.25}))
    case 'towarowy-igloo':
      return [{x: -h + 0.24, y: 0.21, z: 0.243, h: 0.17}]
    case 'towarowy-gags':
      return [{x: -0.255, y: 0.2, z: 0.243, h: 0.2}]
  }
  if (v.class === 'ciezarowka') return []
  if (v.look.body === 'cysterna') return [{x: h - 0.27, y: 0.29, z: 0.204, h: 0.17}]
  return v.look.body === 'kryty' ? [{x: -h + 0.26, y: 0.2, z: 0.249, h: 0.2}] : []
}

/** Pusta rurka z podziałką: jest na wagonie zawsze, a towar tylko ją wypełnia */
export function rurka(s: Bryla, m: Miernik): void {
  both(side => {
    const w = m.w ?? 0.05
    s.box(wzdluz(m, side), m.y - 0.014, side * m.z, w, m.h + 0.028, 0.012, '#f4f1e8', {bottom: true})
    s.box(wzdluz(m, side), m.y - 0.004, side * (m.z + 0.003), w * 0.64, m.h + 0.008, 0.012, '#23252b', {bottom: true})
    s.drobne(() => {
      for (const k of [0.25, 0.5, 0.75])
        pane(s, frame([wzdluz(m, side), m.y + m.h * k, side * (m.z + 0.006)], [0, 0, side]), w * 0.42, 0, 0.008, 0.004, '#23252b', 0.001)
    })
  })
}

/** Towar w rurce */
export function slupki(s: Bryla, goods: Goods, list: readonly Miernik[]): void {
  const c = BARWY[goods][0]!
  for (const m of list)
    s.ruch('slupek', 0, m.y, 0, () =>
      s.as({neon: 0.4, gloss: 0.9}, () =>
        // Czarny węgiel na czarnym tle byłby niewidoczny
        both(side =>
          s.box(
            wzdluz(m, side),
            m.y,
            side * (m.z + 0.006),
            (m.w ?? 0.05) * 0.48,
            m.h,
            0.012,
            goods === 'wegiel' || goods === 'obsydian' ? '#6d7080' : c,
            {
              top: '#ffffff'
            }
          )
        )
      )
    )
}

// --- Wagony ---

const L = (v: Vehicle): number => v.look.length / 2 - 0.065

/** Łoże węglarki. Między skośnymi ścianami leja przegrody i sztuki leżą dopiero tam, gdzie jest płasko. */
function lozeWeglarki(v: Vehicle, naPlasko: boolean): Loze {
  const t = tubOf(v)
  const w: Loze = {x: 0, half: t.x - 0.022, z: t.z - 0.022, dno: t.y0 + 0.018, brzeg: t.y1, gora: t.y1 + 0.1}
  if (!t.slope) return w
  return naPlasko ? {...w, half: t.x - t.slope * 0.7, dno: t.y0 + 0.13} : {...w, skos: t.slope}
}

/** Przegródki wagonu mieszanego: po nich widać, że każdy towar ma tu swoje miejsce */
export function przegrodki(s: Bryla, v: Vehicle, kolor: string): void {
  const n = v.przegrody ?? 1
  if (v.class !== 'towarowy' || n < 2 || miernikiOf(v).length || BEZ_PRZEGRODEK.has(v.id)) return
  const burty = v.look.body === 'weglarka'
  const l = burty ? lozeWeglarki(v, true) : lozePlatformy(v)
  const dno = burty ? tubOf(v).y0 + 0.018 : l.dno - 0.012
  const h = burty ? l.brzeg! - dno - 0.03 : 0.13
  for (const x of granice(l, n)) s.box(x, dno, 0, 0.014, h, 2 * l.z, kolor, {top: shade(kolor, 1.35)})
}
/** Te mają osobne miejsca i bez desek: dwie wanny, miejsca na auta, kontenery i półki */
const BEZ_PRZEGRODEK: ReadonlySet<string> = new Set([
  'towarowy-koleba',
  'towarowy-laaers',
  'towarowy-sgs',
  'towarowy-pietrowy',
  'towarowy-mebloscianka'
])

/**
 * Towar w przegrodzie `k` tego wagonu, w tym samym układzie co on. Ile z niego widać, mówi shaderowi zapełnienie, a do zdjęć
 * `cargoLoad`.
 */
export function ladunek(v: Vehicle, goods: Goods, k = 0): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty'})
  if (v.class !== 'towarowy') return s
  const l = L(v)
  const n = v.przegrody ?? 1
  const limit = BUDZET / n
  const mierniki = miernikiOf(v)
  if (mierniki.length) {
    slupki(s, goods, n > 1 ? [mierniki[k]!] : mierniki)
    return s
  }
  if (v.look.body === 'weglarka') {
    const t = tubOf(v)
    if (v.id === 'towarowy-koleba') {
      const x = KUBLY[k]!
      if (sypki(goods)) luzem(s, goods, {x, half: 0.2, z: t.z - 0.03, dno: t.y0, brzeg: t.y1, gora: t.y1, dolem: 0.42})
      else sztuki(s, goods, {x, half: 0.19, z: t.z - 0.05, dno: t.y0 + 0.1, gora: t.y1 + 0.12}, undefined, limit)
      return s
    }
    const w = kawalek(lozeWeglarki(v, n > 1 || !sypki(goods)), k, n)
    if (v.id === 'towarowy-akwarium' && sypki(goods)) {
      // Przez szkło widać cały przekrój, więc pod wierzchem jest jeszcze słup towaru
      const c = BARWY[goods][0]!
      s.ruch('slupek', 0, t.y0, 0, () =>
        s.as({gloss: 0.9}, () => s.box(w.x, t.y0, 0, 2 * w.half, t.y1 - t.y0 - 0.06, 2 * w.z, c, {top: shade(c, 0.8)}))
      )
    }
    if (sypki(goods)) luzem(s, goods, w)
    else sztuki(s, goods, w, undefined, limit)
    return s
  }
  // Platformy
  switch (v.id) {
    case 'towarowy-laaers': {
      // Dół i góra lory to osobne przegrody, a auta są pod kolor towaru
      const gora = k % 2 === 1
      for (let i = 0; i < 3; i++)
        s.ruch('sztuka', 0, 0, prog(i, 3), () =>
          toyCar(s, -0.38 + i * 0.38, gora ? DECK + 0.04 : FLOOR + 0.008, BARWY[goods][i % BARWY[goods].length]!, i % 2 ? -1 : 1)
        )
      return s
    }
    case 'towarowy-sgs':
      kontenery(s, goods, {x: 0, half: l, z: 0.21, dno: FLOOR + 0.05, gora: 1}, 1, KOLEJOWY, {k, n})
      return s
    case 'towarowy-pietrowy':
      kontenery(s, goods, {x: 0, half: 0.52, z: 0.21, dno: 0.12, gora: 1}, 2, KOLEJOWY, {k, n})
      return s
    case 'towarowy-mebloscianka':
      // Na meblościance zawsze jest jeszcze miejsce na parę skrzynek
      for (const i of [2 * k, 2 * k + 1])
        s.ruch('sztuka', 0, 0, prog(i - 2 * k, 2), () => {
          const [x, y] = [-0.5 + (i % 3) * 0.185 + (i > 2 ? 0.63 : 0), FLOOR + 0.445]
          skrzynia(s, x, y, -0.05, 0.16, 0.08, 0.17, i % 2 ? '#c89a5e' : '#d6ac70')
          s.ico(x, y + 0.078, -0.05, 0.075, BARWY[goods], {seed: i, squash: 0.5, jag: 0.12, flat: 0.1})
        })
      return s
  }
  naPlatformie(s, goods, kawalek(lozePlatformy(v), k, n), limit)
  return s
}

/** Słup towaru od dna do wierzchu: widać go przez szkło, więc rośnie razem z zapełnieniem */
export function slup(s: Bryla, goods: Goods, l: Loze): void {
  const c = BARWY[goods]
  const h = l.brzeg! - l.dno - 0.05
  const n = l.owal ? 14 : 4
  const at = (i: number, y: number): Vec => {
    if (!l.owal) return [l.x + (i === 1 || i === 2 ? -1 : 1) * l.half, y, (i > 1 ? 1 : -1) * l.z]
    const a = (i / n) * Math.PI * 2
    return [l.x + Math.cos(a) * l.half, y, -Math.sin(a) * l.z]
  }
  const warstwy = 4
  s.ruch('slupek', 0, l.dno, 0, () =>
    s.as({gloss: 0.8}, () => {
      // Kilka warstw w różnych odcieniach: gładka ściana wyglądałaby jak farba, a nie jak towar
      for (let k = 0; k < warstwy; k++)
        for (let i = 0; i < n; i++) {
          const [a, b] = [l.dno + (h * k) / warstwy, l.dno + (h * (k + 1)) / warstwy]
          const j = (i + 1) % n
          s.quad(at(i, a), at(j, a), at(j, b), at(i, b), c[hash(i, k, goods.length) % c.length]!)
        }
    })
  )
}

/** Towar w wagonie zrobionym pod niego: tam, gdzie projekt zostawił na niego miejsce */
export function wMiejscach(s: Bryla, goods: Goods, loze: readonly Loze[]): void {
  for (const l of loze)
    if (l.brzeg !== undefined && (sypki(goods) || l.luzem)) {
      if (l.szklo) slup(s, goods, l)
      luzem(s, goods, l)
    } else naPlatformie(s, goods, l, BUDZET / loze.length)
}

function lozePlatformy(v: Vehicle): Loze {
  const l = L(v)
  if (v.id === 'towarowy-maszyny') return {x: 0, half: 0.46, z: 0.21, dno: 0.112, gora: 0.52}
  if (v.id === 'towarowy-zwoje') return {x: 0, half: l * 0.9, z: 0.2, dno: FLOOR + 0.035, gora: 0.52}
  return {
    x: 0,
    half: l * 0.94,
    z: v.id === 'towarowy-klonice' ? 0.2 : 0.205,
    dno: FLOOR + 0.022,
    gora: v.id === 'towarowy-klonice' ? 0.66 : 0.48
  }
}

/** Bez burt: sypkie jedzie w worach, a kłody spina się pasami */
export function naPlatformie(s: Bryla, goods: Goods, l: Loze, limit = BUDZET): void {
  if (sypki(goods)) sztuki(s, goods, {...l, gora: l.dno + 0.2}, {w: 0.215, h: 0.2, d: 0.205, draw: bigbag(goods)}, limit)
  else sztuki(s, goods, l, undefined, limit)
}

/** Skrzynia z burtami albo bez nich, na ciężarówce */
export function wSkrzyni(s: Bryla, goods: Goods, l: Loze): void {
  if (l.brzeg !== undefined && sypki(goods)) luzem(s, goods, l)
  // Między skośnymi ścianami sztuki leżą trochę wyżej i krócej, inaczej wystawałyby przez blachę
  else naPlatformie(s, goods, l.skos ? {...l, half: l.half - l.skos * 0.7, z: l.z * 0.85, dno: l.dno + 0.025} : l)
}

/** Kopiec, który rośnie od ziemi: hałda; pełny ma promień `r` i wysokość `h` */
export function halda(goods: Goods, r: number, h: number): Bryla {
  const s = new Bryla()
  const {gloss, neon = 0} = SYPKIE[goods] ?? LUZEM
  const colors = BARWY[goods]
  s.look({season: 'zwykly', gloss, neon})
  s.ruch('kopiec', 0, 0, 0, () => {
    const n = 14
    const rings = [
      [1, -0.04],
      [0.93, 0.05],
      [0.66, 0.36],
      [0.36, 0.71],
      [0.12, 0.95]
    ] as const
    const at = (i: number, k: number): Vec => {
      const j = ((i % n) + n) % n
      const los = (hash(j, k, goods.length) & 255) / 255 - 0.5
      const [q, up] = rings[k]!
      const a = ((j + (k % 2) * 0.5) / n) * Math.PI * 2
      const far = r * q * (1 + los * 0.13)
      return [Math.cos(a) * far, h * (up + (k ? los * 0.05 : 0)), -Math.sin(a) * far]
    }
    for (let k = 0; k < rings.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const c = (o: number): string => colors[hash(i, k, o) % colors.length]!
        if (k % 2) s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), c(1)).tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), c(2))
        else s.tri(at(i, k), at(i + 1, k), at(i, k + 1), c(1)).tri(at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), c(2))
      }
    for (let i = 0; i < n; i++) s.tri(at(i, 4), at(i + 1, 4), [0, h, 0], colors[i % colors.length]!)
    if (goods === 'zboze' || goods === 'sol') return
    // Większe bryły zsuwają się pod nogi
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (hash(i, 5) & 15) / 40
      const far = r * (0.86 + ((hash(i, 6) & 31) / 31) * 0.16)
      s.ico(Math.cos(a) * far, 0.03, Math.sin(a) * far, r * 0.07 + 0.015, colors, {seed: i, jag: 0.24, squash: 0.8})
    }
  })
  return s
}

/** Sterta na ziemi na jednym stanowisku `bok` na `bok`, do wysokości `gora` */
export function sterta(goods: Goods, bok: number, gora: number): Bryla {
  const s = new Bryla()
  s.look({season: 'odsniezany'})
  const l: Loze = {x: 0, half: bok / 2, z: bok / 2, dno: 0.012, gora}
  s.drobne(() => s.box(0, 0, 0, bok * 0.98, 0.012, bok * 0.98, '#8a5a30', {top: '#a8794a'}))
  if (sypki(goods)) sztuki(s, goods, {...l, gora: 0.2}, {w: 0.215, h: 0.2, d: 0.205, draw: bigbag(goods)}, 420)
  else sztuki(s, goods, l, undefined, 620)
  return s
}

// --- Mały ładunek: wózek tragarza i pojemnik na taśmie ---

/** Kopia gotowej bryły zmniejszona `k` razy i obrócona o `turn`. Jej drobiazgi dalej są drobiazgami i giną z daleka. */
function mniejsza(s: Bryla, z: Bryla, x: number, y: number, oz: number, turn: number, k: number): void {
  const {list, coarse} = z.order()
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const przepisz = (from: number, to: number): void => {
    for (let j = from; j < to; j++) {
      const i = list[j]! * 3
      const [px, pz, nx, nz] = [z.position[i]! * k, z.position[i + 2]! * k, z.normal[i]!, z.normal[i + 2]!]
      s.position.push(x + px * cos + pz * sin, y + z.position[i + 1]! * k, oz - px * sin + pz * cos)
      s.normal.push(nx * cos + nz * sin, z.normal[i + 1]!, nz * cos - nx * sin)
      s.color.push(z.color[i]!, z.color[i + 1]!, z.color[i + 2]!)
      const f = (i / 3) * 4
      s.fx.push(z.fx[f]!, z.fx[f + 1]!, z.fx[f + 2]!, z.fx[f + 3]!)
    }
  }
  przepisz(0, coarse)
  s.drobne(() => przepisz(coarse, list.length))
}

/** Sypki towar rysuje się w tyle razy większej skrzyni i zmniejsza, żeby bryły węgla pasowały do wózka, a nie do wagonu */
const SYPKI_RAZY = 1.9

/**
 * Najwyżej pięć sztuk, tyle co UDZWIG: zapełnienie n / 5 pokazuje ich dokładnie n, więc ładunek da się policzyć. Sztuki są te same
 * co w wagonie, tylko mniejsze, a sypkiego przybywa razem z wierzchem. `brzeg` jest potrzebny, bo bez burt sypkie by się wysypało.
 */
export function piatka(s: Bryla, goods: Goods, l: Loze & {brzeg: number}): void {
  const czym = SZTUKI[goods]
  if (!czym) {
    const r = SYPKI_RAZY
    const duzy = new Bryla().look({season: 'czysty'})
    luzem(duzy, goods, {x: 0, half: l.half * r, z: l.z * r, dno: l.dno * r, brzeg: l.brzeg * r, gora: l.gora * r})
    s.ruch('poziom', duzy.moves.at(-1)!.a / r, 1, 1, () => mniejsza(s, duzy, l.x, 0, 0, 0, 1 / r))
    return
  }
  // Długie leżą wzdłuż po dwa, okrągłe w piramidzie trzy i dwa, a reszta w czterech rogach i jedno na wierzchu
  const dlugie = czym.w > 2 * czym.d
  const uklady = czym.okragle
    ? [{k: (2 * l.z) / (3 * czym.d), turn: 0}]
    : dlugie
      ? [{k: Math.min((2 * l.half) / czym.w, l.z / czym.d), turn: 0}]
      : [
          {k: Math.min(l.half / czym.w, l.z / czym.d), turn: 0},
          {k: Math.min(l.half / czym.d, l.z / czym.w), turn: Math.PI / 2}
        ]
  const {k, turn} = uklady.reduce((a, b) => (b.k > a.k ? b : a))
  const h = czym.h * k
  const [dx, dz] = [l.half / 2, l.z / 2]
  const miejsca: Vec[] = czym.okragle
    ? [-1, 0, 1, -0.5, 0.5].map((z, i) => [l.x, l.dno + (i > 2 ? h * 0.86 : 0), z * czym.d * k])
    : dlugie
      ? [-1, 1, -1, 1, 0].map((z, i) => [l.x, l.dno + (i >> 1) * h, z * dz])
      : [
          [l.x + dx, l.dno, -dz],
          [l.x - dx, l.dno, dz],
          [l.x + dx, l.dno, dz],
          [l.x - dx, l.dno, -dz],
          [l.x, l.dno + h, 0]
        ]
  for (const [i, [x, y, z]] of miejsca.entries()) {
    const jedna = new Bryla().look({season: 'czysty'})
    czym.draw(jedna, 0, 0, 0, i, (2 * l.half * 0.97) / k)
    s.ruch('sztuka', 0, 0, prog(i, miejsca.length), () => mniejsza(s, jedna, x, y, z, turn, k))
  }
}

/** Ładunek zapełniony w `fill` (0..1), zastygły: do obrazków, sklepu i testów */
export const zastygly = (all: Bryla, fill: number): Bryla => zapelnij(all, fill)

/** Kolor towaru do napisów i wskaźników */
export const barwaTowaru = (goods: Goods): string => GOODS[goods].color
