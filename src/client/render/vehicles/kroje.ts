import {shade} from '../kit.ts'
import type {Bryla} from './bryla.ts'
import {eyes, lamps, strip, tailLamps} from './faces.ts'
import type {End, Hull, Nose} from './hull.ts'
import {write} from './letters.ts'
import {has, louvre, type Part, ribs, sideWindow} from './livery.ts'
import {carriesPantograph} from './multiple.ts'
import {
  against,
  antenna,
  beam,
  both,
  circle,
  cooler,
  DARK,
  exhaust,
  flat,
  frame,
  GLASS,
  headlight,
  pane,
  pantograph,
  RED,
  resistor,
  roofBox,
  roofCable,
  slat,
  STEEL,
  turned,
  WHITE
} from './parts.ts'
import {DZIOB_FIATA, DZIOBEK, KANT, LV, PLASKI, RUMUNSKI, STROMY, TELEWIZOR} from './profiles.ts'

/**
 * Czym lokomotywa z pudłem różni się od siódemki. Koła, kabiny, drzwi, belki i napisy rysuje `boxLoco`,
 * a stąd bierze czoło, burtę między kabinami i dach.
 */
export interface Kroj {
  nose: Nose
  /** Dwie szyby na płasko albo jedna przez całe czoło */
  szyby: 'dwie' | 'panorama'
  /** Dolny i górny brzeg szyb, a przy dwóch też szerokość jednej i odległość od osi */
  okno?: {s0?: number; s1?: number; w?: number; z?: number}
  /** Czoło w jednym kolorze razem z dachem nad kabiną */
  maska: boolean
  belka?: string
  /** Poziom, na którym na burcie stoi numer */
  numer?: number
  /** Odległość środka wózka od końca pudła */
  wozek?: number
  czolo(p: Part, hull: Hull, end: End, numer: string): void
  burta(p: Part, hull: Hull, a: number, b: number): void
  dach(p: Part, s: Bryla, y: number): void
}

const {belt, top, eave, edge} = LV

/** Odbieraki przy obu czołach: tylny na drucie, przedni złożony */
export function odbieraki(p: Part, s: Bryla, y: number, kind: 'romb' | 'polowka', at = p.h - 0.44): void {
  const lead = p.cabFront ? 1 : -1
  if (carriesPantograph(p)) pantograph(s, -lead * at, y, kind, {turn: lead})
  if (!has(p, 'wasy')) pantograph(s, lead * (at - 0.02), y, kind, {turn: -lead as End, folded: true})
}

/** Rząd żaluzji `z` i okienek `o` na całą długość maszynowni */
function rzad(p: Part, hull: Hull, a: number, b: number, wzor: string, s0 = belt + 0.16, s1 = top - 0.02): void {
  const wide = (b - a) / wzor.length
  const gap = Math.min(0.012, wide * 0.1)
  for (const [i, co] of [...wzor].entries()) {
    const x = a + i * wide
    if (co === 'z') louvre(hull, x + gap, x + wide - gap, s0, s1, shade(p.c.body, 0.8), 4)
    if (co === 'o') sideWindow(hull, x + gap * 2, x + wide - gap * 2, {pane: 0.1, color: GLASS, s0, s1, frame: STEEL, empty: true})
  }
}

/** Okrągłe okienko w pierścieniu, jak na statku */
function iluminator(hull: Hull, x: number, level: number, r: number): void {
  const s = hull.shape
  both(side => {
    const f = hull.onSide(x, level, side)
    turned(
      s,
      f,
      [
        [r * 1.3, 0],
        [r * 1.22, 0.01],
        [r, 0.003]
      ],
      9,
      [STEEL, shade(STEEL, 1.15)]
    )
    s.as({gloss: 0.92}, () => flat(s, f, circle(r, 9), GLASS, 0.004, 1))
  })
}

/** Reflektor na środku nad szybami, zawsze trochę wysunięty przed blachę */
function gorny(hull: Hull, end: End, level: number, r: number, hood = false): void {
  const at = hull.noseAt(end, 0, level)
  headlight(hull.shape, [at[0] - end * 0.006, at[1], 0], [end, 0.14, 0], r, end, {hood})
}

const numerek = (p: Part, hull: Hull, end: End, text: string, level: number, h = 0.04): void =>
  void hull.shape.drobne(() =>
    write(hull.shape, hull.onNose(end, 0, level), text, h, against(p.c.front, DARK, '#f7f2e2'), {lift: 0.009, bold: 1.3})
  )

/** Okrągłe ślepia w szerokich obwódkach */
function slepia(hull: Hull, end: End, z: number, level: number, r: number, obwodka: string): void {
  for (const side of [1, -1]) {
    const p = hull.noseAt(end, z * side, level)
    const f = frame([p[0] - end * 0.004, p[1], p[2]], [end, 0.06, side * 0.08])
    turned(
      hull.shape,
      f,
      [
        [r * 1.45, 0],
        [r * 1.38, 0.014],
        [r * 0.98, 0.016]
      ],
      10,
      [shade(obwodka, 0.8), obwodka]
    )
    headlight(hull.shape, [p[0] + end * 0.006, p[1], p[2]], [end, 0.06, side * 0.08], r, end)
  }
}

export const KROJE: Readonly<Record<string, Kroj | undefined>> = {
  // Telewizor: okrągłe czoło, kremowa ramka dookoła szyb jak wokół kineskopu, a na dachu same oporniki
  et21: {
    nose: TELEWIZOR,
    szyby: 'dwie',
    okno: {s0: belt + 0.16, s1: top + 0.02, w: 0.15, z: 0.098},
    maska: true,
    belka: '#ee7a1b',
    czolo(p, hull, end, numer) {
      const {c} = p
      for (const [s0, s1] of [
        [belt - 0.02, belt + 0.1],
        [top + 0.1, top + 0.34]
      ] as const)
        hull.noseRect(end, 0, 1.72, s0, s1, c.accent, {lift: 0.007})
      hull.noseRect(end, 1.62, 1.76, belt - 0.02, top + 0.34, c.accent, {lift: 0.007})
      slepia(hull, end, 0.138, 1.52, 0.032, c.accent)
      tailLamps(hull, end, 0.062, 1.3, 0.016)
      gorny(hull, end, eave + 0.3, 0.038, true)
      numerek(p, hull, end, numer.slice(-3), 1.62, 0.042)
    },
    burta(p, hull, a, b) {
      rzad(p, hull, a, b, 'zzozozz')
      ribs(hull, [1.1], shade(p.c.body, 0.86))
    },
    dach(p, s, y) {
      odbieraki(p, s, y, 'romb')
      resistor(s, -0.1, y, 0.16, 0.25, '#a3a9b0')
      roofCable(s, -0.3, 0.3, y, 0.145)
      // Pokojowa antena: bez niej program śnieży
      s.box(0.06, y - 0.01, 0, 0.08, 0.05, 0.12, '#3a2b22', {top: '#5a4334', taper: 0.85})
      for (const side of [1, -1]) {
        s.box(0.06, y + 0.036, side * 0.012, 0.02, 0.012, 0.02, STEEL)
        s.drobne(() => s.ico(0.06, y + 0.196, side * 0.105, 0.011, STEEL))
        beam(s, [0.06, y + 0.04, side * 0.012], [0.06, y + 0.19, side * 0.105], 0.01, STEEL)
      }
    }
  },

  // Drakula z Krajowej: opływowa głowa, narożne szyby, za kabiną wielka krata i sznur okienek
  st43: {
    nose: RUMUNSKI,
    szyby: 'dwie',
    okno: {s0: belt + 0.1, s1: top + 0.06, w: 0.15, z: 0.088},
    maska: false,
    belka: '#d9653a',
    numer: 1.5,
    czolo(p, hull, end, numer) {
      const s = hull.shape
      s.as({gloss: 0.92}, () => hull.noseRect(end, 2.16, 2.8, belt + 0.12, top - 0.05, GLASS, {lift: 0.005, glow: 0.3}))
      hull.noseRect(end, 0, 3, belt - 0.1, belt + 0.02, '#f3ead0', {lift: 0.006})
      slepia(hull, end, 0.15, 1.48, 0.036, shade(p.c.front, 1.1))
      tailLamps(hull, end, 0.07, 1.24, 0.015)
      gorny(hull, end, eave + 0.45, 0.036)
      numerek(p, hull, end, numer.slice(-3), 1.55, 0.044)
      // Kły spod warg zderzaka
      for (const z of [0.045, -0.045]) {
        const f = hull.onNose(end, z, 0.86)
        flat(
          s,
          f,
          [
            [0, -0.05],
            [0.014, 0],
            [-0.014, 0]
          ],
          WHITE,
          0.01
        )
      }
    },
    burta(p, hull, a, b) {
      louvre(hull, b - 0.14, b - 0.01, 1.35, top + 0.1, shade(p.c.body, 0.84), 7)
      rzad(p, hull, a, b - 0.15, 'ozozo', belt + 0.32, top - 0.06)
    },
    dach(p, s, y) {
      const light = shade(p.c.roof, 1.2)
      cooler(s, 0.3, y, light, {w: 0.28, d: 0.3, h: 0.045, fans: 1})
      roofBox(s, -0.12, y, 0.48, 0.034, 0.18, light)
      exhaust(s, -0.02, y + 0.03, 0, 0.05, 0.028)
      antenna(s, -0.44, y)
      // Nietoperz śpi na rurze wydechowej, bo tam ciepło
      s.box(-0.24, y + 0.034, 0, 0.05, 0.05, 0.05, '#2a2433', {taper: 0.7})
      for (const side of [1, -1]) {
        s.tri([-0.24, y + 0.075, side * 0.02], [-0.2, y + 0.06, side * 0.14], [-0.3, y + 0.05, side * 0.13], '#3d3350')
        s.tri([-0.24, y + 0.075, side * 0.02], [-0.3, y + 0.05, side * 0.13], [-0.2, y + 0.06, side * 0.14], '#4a3f60')
        s.box(-0.225, y + 0.08, side * 0.016, 0.014, 0.022, 0.012, '#2a2433', {taper: 0.3})
      }
    }
  },

  // Duży Fiat: czoło wysunięte pod szybami jak dziób kutra, żółte od pasa w dół, a na dachu bagażnik
  sp45: {
    nose: DZIOB_FIATA,
    szyby: 'dwie',
    okno: {s0: belt + 0.1, s1: top + 0.1, w: 0.17, z: 0.1},
    maska: false,
    belka: RED,
    numer: 1.6,
    czolo(p, hull, end, numer) {
      const {c} = p
      hull.noseRect(end, 0, 2, eave, edge, c.body, {lift: 0.004})
      hull.noseRect(end, 0, 2, belt - 0.02, belt + 0.07, '#f7f2e2', {lift: 0.006})
      lamps(hull, end, {z: 0.15, s: 1.45, r: 0.038, dz: -0.08, up: -0.05})
      gorny(hull, end, eave + 0.5, 0.045, true)
      numerek(p, hull, end, numer.slice(-3), 1.68, 0.044)
    },
    burta(p, hull, a, b) {
      ribs(hull, [belt + 0.06, top + 0.08], shade(p.c.body, 1.3))
      rzad(p, hull, a, b, 'zzozzoz')
    },
    dach(p, s, y) {
      const light = shade(p.c.roof, 1.25)
      cooler(s, -0.3, y, light, {w: 0.4, d: 0.32, h: 0.04})
      exhaust(s, 0, y - 0.01, 0.06, 0.06, 0.026)
      exhaust(s, 0, y - 0.01, -0.06, 0.06, 0.026)
      antenna(s, 0.48, y)
      // Bagażnik dachowy: walizka, koc w kratę i materac
      for (const z of [0.12, -0.12]) s.box(0.24, y + 0.01, z, 0.34, 0.012, 0.014, STEEL, {bottom: true})
      for (const x of [0.1, 0.38]) s.box(x, y - 0.02, 0, 0.014, 0.04, 0.27, STEEL)
      s.box(0.31, y + 0.022, 0.02, 0.15, 0.075, 0.2, '#9a5a30', {top: '#b8733f'})
      for (const z of [-0.035, 0.075]) s.box(0.31, y + 0.02, z, 0.156, 0.08, 0.018, '#5e3a1e')
      s.barrel(0.17, y + 0.062, 0, 0.042, 0.22, '#c2362c', {along: 'z', sides: 7, cap: '#f3ead0'})
    }
  },

  // Dwojaczki: dwie skrzynie, z których jedna ma bulaje, a druga kraty, na czole czerwony grot
  et42: {
    nose: PLASKI,
    szyby: 'dwie',
    okno: {s0: belt + 0.12, s1: top + 0.1, w: 0.165, z: 0.1},
    maska: false,
    belka: '#2f3a36',
    numer: 1.3,
    czolo(p, hull, end, numer) {
      const s = hull.shape
      hull.nose(
        end,
        [
          [0, 1.3],
          [0.5, 1.94],
          [0.34, 1.94],
          [0, 1.5]
        ],
        RED,
        {lift: 0.006}
      )
      hull.noseRect(end, 0, 2, belt - 0.05, belt + 0.03, RED, {lift: 0.005})
      slepia(hull, end, 0.16, 1.55, 0.034, STEEL)
      tailLamps(hull, end, 0.16, 1.14, 0.015)
      const f = hull.onNose(end, 0, 1.12)
      pane(s, f, 0, 0, 0.22, 0.042, '#1f6b57', 0.006)
      s.drobne(() => write(s, f, numer, 0.028, '#f7f2e2', {lift: 0.009, bold: 1.2}))
      // Reflektor w skrzynce na dachu
      const x = hull.noseAt(end, 0, eave + 0.6)[0] - end * 0.03
      s.bevel(x - end * 0.04, hull.roof - 0.035, 0, 0.1, 0.085, 0.13, shade(p.c.roof, 0.9), {r: 0.012, top: shade(p.c.roof, 1.15)})
      headlight(s, [x + end * 0.01, hull.roof + 0.006, 0], [end, 0.08, 0], 0.036, end)
    },
    burta(p, hull, a, b) {
      ribs(hull, [1.15, 1.35, 1.55, 1.75], shade(p.c.accent, 0.86), 0.006)
      if (p.i) rzad(p, hull, a, b, 'zzzz')
      else for (let i = 0; i < 4; i++) iluminator(hull, a + ((b - a) * (i + 0.5)) / 4, belt + 0.55, 0.03)
    },
    dach(p, s, y) {
      odbieraki(p, s, y, 'romb')
      const lead = p.cabFront ? 1 : -1
      // Zbiorniki powietrza leżą na wierzchu, bo w środku mieszkają silniki
      for (const z of [0.07, -0.07]) {
        s.as({gloss: 0.6}, () => s.barrel(lead * 0.02, y + 0.04, z, 0.045, 0.22, '#c9d0d6', {sides: 8, cap: '#e8edf1'}))
        for (const dx of [-0.07, 0.07]) s.box(lead * 0.02 + dx, y - 0.01, z, 0.014, 0.052, 0.096, '#5b6069')
      }
      roofBox(s, -lead * (p.h - 0.16), y, 0.16, 0.04, 0.26, shade(p.c.roof, 1.2))
      roofCable(s, -0.28, 0.28, y, 0.15)
    }
  },

  // Wektor: ostre kanty, czarna krata między kierunkowskazami i strzałka nad literą, jak każe fizyka
  vectron: {
    nose: KANT,
    szyby: 'panorama',
    okno: {s0: belt + 0.02, s1: top + 0.25},
    maska: true,
    numer: 1.3,
    czolo(p, hull, end, numer) {
      const {c} = p
      const s = hull.shape
      hull.noseRect(end, 0, 1.95, top + 0.2, edge - 0.1, '#14171c', {lift: 0.004})
      hull.nose(
        end,
        [
          [0, 1.24],
          [1.3, 1.24],
          [1.9, 1.42],
          [1.9, 1.8],
          [0, 1.8]
        ],
        '#1b1f25',
        {lift: 0.004}
      )
      s.drobne(() => {
        for (const k of [1.4, 1.54, 1.68]) hull.noseRect(end, 0, 0.62, k - 0.022, k + 0.022, c.body, {lift: 0.008})
      })
      strip(hull, end, [
        [0.68, 1.62],
        [1.82, 1.6],
        [1.82, 1.74],
        [0.68, 1.74]
      ])
      strip(hull, end, [
        [1.5, 1.42],
        [1.82, 1.46],
        [1.82, 1.6],
        [1.5, 1.6]
      ])
      strip(
        hull,
        end,
        [
          [0.72, 1.34],
          [1.36, 1.36],
          [1.36, 1.46],
          [0.72, 1.46]
        ],
        true
      )
      hull.noseRect(end, 0, 1.95, 0.98, 1.08, c.accent, {lift: 0.005})
      gorny(hull, end, eave + 0.3, 0.02)
      numerek({...p, c: {...c, front: c.body}}, hull, end, numer.slice(-3), 1.86, 0.026)
    },
    burta(p, hull, a, b) {
      const s = hull.shape
      const {c} = p
      const ink = c.accent
      both(side => {
        const f = hull.onSide((a + b) / 2, belt + 0.32, side)
        write(s, f, 'V', 0.15, ink, {lift: 0.005, bold: 1.5})
        // Strzałka wektora zawsze pokazuje kierunek jazdy
        slat(s, {...f, o: hull.onSide((a + b) / 2, top - 0.02, side).o}, 0, 0, 0.13, 0.013, 0.004, ink)
        const g = hull.onSide((a + b) / 2 + 0.078, top - 0.02, side)
        const way = side
        const grot: [number, number][] = [
          [-0.018 * way, -0.024],
          [0.03 * way, 0],
          [-0.018 * way, 0.024]
        ]
        flat(s, g, way > 0 ? grot : grot.reverse(), ink, 0.005)
      })
      for (const x of [a + 0.05, b - 0.05]) louvre(hull, x - 0.045, x + 0.045, belt + 0.2, top - 0.05, shade(c.body, 0.72), 4)
    },
    dach(p, s, y) {
      const dark = '#3b414a'
      odbieraki(p, s, y, 'polowka')
      roofBox(s, 0, y, p.h * 0.5, 0.034, 0.3, dark)
      roofCable(s, -0.36, 0.36, y, 0.12, '#c23a2e')
      cooler(s, 0.06, y + 0.026, '#dfe2e5', {w: 0.16, fans: 1, h: 0.018, d: 0.18})
    }
  },

  // Dziewięciotysięcznik: najdłuższy z całej półki, z kratami przez całą wysokość i własnym szczytem na dachu
  euro9000: {
    nose: STROMY,
    szyby: 'panorama',
    okno: {s0: belt - 0.12, s1: top + 0.2},
    maska: true,
    belka: '#23252b',
    numer: 1.24,
    czolo(_p, hull, end, numer) {
      const s = hull.shape
      s.as({gloss: 0.8}, () =>
        hull.nose(
          end,
          [
            [0, 1.02],
            [1.5, 1.02],
            [2.2, 1.3],
            [2.2, 1.62],
            [0, 1.5]
          ],
          '#14171c',
          {lift: 0.005}
        )
      )
      strip(hull, end, [
        [0.95, 1.36],
        [2.1, 1.44],
        [2.1, 1.58],
        [0.95, 1.46]
      ])
      strip(
        hull,
        end,
        [
          [1, 1.16],
          [1.62, 1.18],
          [1.78, 1.28],
          [1, 1.24]
        ],
        true
      )
      s.drobne(() => write(s, hull.onNose(end, 0, 1.24), numer.slice(-4), 0.03, WHITE, {lift: 0.009, bold: 1.3}))
      gorny(hull, end, eave + 0.55, 0.022)
    },
    burta(p, hull, a, b) {
      const s = hull.shape
      const color = shade(p.c.body, 0.72)
      const wide = (b - a) / 6
      for (const i of [0, 5]) louvre(hull, a + i * wide + 0.008, a + (i + 1) * wide - 0.008, 1.3, top - 0.05, color, 8)
      both(side => {
        const f = hull.onSide((a + b) / 2, belt + 0.5, side)
        write(s, f, '9 MW', 0.1, WHITE, {lift: 0.007, bold: 1.5})
      })
    },
    dach(p, s, y) {
      const light = shade(p.c.roof, 1.2)
      odbieraki(p, s, y, 'polowka', p.h - 0.52)
      cooler(s, -0.13, y, light, {w: 0.26, d: 0.3, h: 0.04, fans: 1})
      exhaust(s, 0.19, y, 0.07, 0.05, 0.026)
      // Szczyt ze śniegiem i chorągiewką zdobywcy
      s.lathe(
        0.06,
        y - 0.01,
        0,
        [
          [0.1, 0],
          [0.062, 0.07],
          [0.03, 0.125],
          [0, 0.15]
        ],
        ['#6b7280', '#8f97a3', WHITE],
        6,
        0.4
      )
      s.box(0.06, y + 0.135, 0, 0.008, 0.09, 0.008, STEEL)
      for (const [dy, color] of [
        [0.205, WHITE],
        [0.185, RED]
      ] as const)
        s.box(0.026, y + dy, 0, 0.062, 0.02, 0.006, color, {bottom: true})
    }
  },

  // Zimorodek: czarny dziób na pół czoła, pomarańczowy brzuch, biały policzek i czubek na głowie
  zimorodek: {
    nose: DZIOBEK,
    szyby: 'panorama',
    okno: {s0: belt + 0.12, s1: top + 0.1},
    maska: true,
    belka: '#e07a22',
    numer: 1.3,
    wozek: 0.6,
    czolo(p, hull, end) {
      const {c} = p
      const s = hull.shape
      hull.noseRect(end, 0, 3, 0, 1.02, c.accent, {lift: 0.003})
      hull.nose(
        end,
        [
          [1.6, 1.02],
          [3, 1.02],
          [3, 1.5],
          [1.9, 1.5]
        ],
        WHITE,
        {lift: 0.005}
      )
      s.as({gloss: 0.8}, () =>
        hull.nose(
          end,
          [
            [0, 1.02],
            [0.98, 1.02],
            [0.9, 1.9],
            [0, 1.98]
          ],
          '#1b1e26',
          {lift: 0.006}
        )
      )
      eyes(hull, end, {lid: 0.12, mouth: 'kreska'}, {z: 0.15, s: 1.7, r: 0.038, lid: shade(c.body, 0.8)})
      tailLamps(hull, end, 0.15, 0.8, 0.015)
    },
    burta(p, hull, a, b) {
      const s = hull.shape
      both(side => {
        const f = hull.onSide((a + b) / 2, belt + 0.45, side)
        write(s, f, 'H2', 0.13, WHITE, {lift: 0.006, bold: 1.5})
      })
    },
    dach(p, s, y) {
      const {c} = p
      // Zbiorniki z wodorem i czubek z piór nad kabiną
      for (const z of [0.075, -0.075]) {
        s.as({gloss: 0.75}, () => s.barrel(0, y + 0.036, z, 0.048, 0.5, '#e6f1f6', {sides: 9, cap: c.accent}))
        for (const x of [-0.15, 0.15]) s.box(x, y - 0.01, z, 0.024, 0.09, 0.102, c.accent)
      }
      cooler(s, -0.36, y, shade(c.roof, 1.3), {w: 0.16, d: 0.24, h: 0.035, fans: 1})
      for (const [i, z] of [0, 0.05, -0.05].entries()) {
        const x = 0.4 - (i ? 0.02 : 0)
        const tip = [x - 0.17, y + (i ? 0.07 : 0.1), z * 2.4] as const
        const spod = [x - 0.1, y - 0.01, z * 1.4] as const
        for (const e of [1, -1]) {
          const bok = [x - 0.04, y - 0.02, z + e * 0.035] as const
          const [k, l] = e > 0 ? [bok, tip] : [tip, bok]
          s.tri([x, y + 0.01, z], k, l, shade(c.body, i ? 1.1 : 1.3))
          s.tri(spod, l, k, shade(c.body, 0.8))
        }
      }
    }
  }
}
