import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, pane, place, rim, STEEL, turned, wire} from '../parts.ts'
import {gwiazdka, naczynie, nity, obrecz, oko, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Ziarno kawy z rowkiem, leży na powierzchni `f`; `obrot` to kierunek rowka */
function ziarno(s: Bryla, f: Frame, r: number, obrot: number, kolor: string, rowek = shade(kolor, 0.45)): void {
  const [cs, sn] = [Math.cos(obrot), Math.sin(obrot)]
  const at = (u: number, v: number, up: number): Vec => place(f, (cs * u - sn * v) * r, (sn * u + cs * v) * r, up * r)
  const dol = circle(1, 6).map(([u, v]) => at(u, v * 0.7, 0))
  const gora = circle(0.66, 6).map(([u, v]) => at(u, v * 0.7, 0.42))
  for (let i = 0; i < 6; i++) s.quad(dol[i]!, dol[(i + 1) % 6]!, gora[(i + 1) % 6]!, gora[i]!, i < 3 ? shade(kolor, 1.12) : kolor)
  s.quad(gora[0]!, gora[1]!, gora[2]!, gora[3]!, shade(kolor, 1.3)).quad(gora[0]!, gora[3]!, gora[4]!, gora[5]!, shade(kolor, 1.2))
  s.quad(at(-0.66, -0.05, 0.43), at(0.66, -0.13, 0.43), at(0.66, 0.05, 0.43), at(-0.66, 0.13, 0.43), rowek)
}

interface Kopczyk {
  x: number
  rx: number
  rz: number
  dno: number
  brzeg: number
  czub: number
  ile: number
  r: number
  /** Jaka część szerokości zostaje przy dnie */
  waskie: number
  barwy: readonly string[]
  /** Kopczyk w skrzyni: prostokąt o okrągłych rogach zamiast owalu */
  kanty?: true
  /** Od tej części promienia leżą ziarna: środek zajmuje co innego */
  od?: number
}

/** Kopczyk prawdziwych ziaren: wierzch podnosi się z zapełnieniem, a ziarna leżą na nim w spirali. `na` dokłada coś na wierzch. */
export function ziarna(s: Bryla, o: Kopczyk, na?: (at: (a: number, q: number) => Vec) => void): void {
  const at = (a: number, q: number, up = 0): Vec => {
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const k = o.kanty ? (c ** 8 + d ** 8) ** -0.125 : 1
    return [o.x + c * k * q * o.rx, o.brzeg + o.czub * (1 - q * q) + up, -d * k * q * o.rz]
  }
  const n = o.kanty ? 16 : 14
  const pola = [1, 0.72, 0.38, 0]
  s.ruch('poziom', o.brzeg - o.dno, o.waskie, o.waskie, () =>
    s.as({gloss: 0.55}, () => {
      for (let k = 0; k < 3; k++)
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
          const barwa = shade(o.barwy[2]!, 1 + (hash(i, k, 3) % 3) * 0.07)
          s.tri(at(a, pola[k]!), at(b, pola[k]!), at(b, pola[k + 1]!), barwa).tri(
            at(a, pola[k]!),
            at(b, pola[k + 1]!),
            at(a, pola[k + 1]!),
            barwa
          )
        }
      for (let i = 0; i < o.ile; i++) {
        const od = (o.od ?? 0) ** 2
        const v = at(i * 2.39996, Math.sqrt(od + ((1 - od) * (i + 0.4)) / o.ile) * 0.93, 0.001)
        const h = hash(i, 19)
        const pochyl: Vec = [((v[0] - o.x) / o.rx) * 0.45 + ((h & 7) - 3.5) * 0.05, 1, (v[2] / o.rz) * 0.5 + (((h >>> 3) & 7) - 3.5) * 0.05]
        ziarno(s, frame(v, pochyl, [0, 0, -1]), o.r * (0.9 + ((h >>> 6) & 3) * 0.07), ((h >>> 8) & 31) / 5, o.barwy[(h >>> 13) % 2]!)
      }
      na?.(at)
    })
  )
}

/** Babciny młynek: mosiężna misa na ziarna, korba, która nigdy nie odpoczywa, i szufladka pełna zmielonej kawy */
function mlynek(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#5f4230')
  const jasne = shade(c.body, 1.25)
  const ciemne = shade(c.body, 0.72)
  const mosiadz = c.accent
  const blask = shade(mosiadz, 1.3)
  const [hx, hz] = [0.375, 0.185]
  const h = 0.25
  s.as({gloss: 0.45}, () => {
    // Skrzynka na cokole, a na niej blat
    s.bevel(0, y, 0, 2 * hx + 0.1, 0.036, 0.47, ciemne, {r: 0.014, top: c.body, edge: jasne})
    s.box(0, y + 0.036, 0, 2 * hx, h, 2 * hz, c.body)
    s.bevel(0, y + 0.036 + h, 0, 2 * hx + 0.07, 0.03, 2 * hz + 0.075, c.body, {
      r: 0.012,
      top: jasne,
      edge: shade(c.body, 1.4),
      bottom: true
    })
    for (const x of [-hx, hx]) both(side => s.box(x, y + 0.036, side * hz, 0.034, h, 0.034, ciemne))
  })
  both(side => {
    const f = frame([0, y + 0.036 + h / 2, side * hz], [0, 0, side])
    // Słoje
    s.drobne(() => {
      for (const [a, b, w] of [
        [-0.26, 0.085, 0.14],
        [0.24, 0.075, 0.18],
        [-0.25, -0.1, 0.16],
        [0.27, -0.095, 0.12],
        [-0.29, -0.01, 0.07]
      ] as const)
        pane(s, f, a, b, w, 0.006, ciemne, 0.002)
      // Zawiasowe okucia na rogach
      for (const a of [-1, 1])
        for (const b of [-1, 1]) nity(s, {...f, o: place(f, a * hx, b * 0.09, 0.017)}, [0, 0], [0, 0], 1, 0.012, mosiadz)
    })
    // Szufladka wysunięta o palec, w środku świeżo zmielona
    const z = side * (hz + 0.03)
    s.as({gloss: 0.4}, () => {
      s.box(0, y + 0.06, z, 0.34, 0.125, 0.06, ciemne, {top: '#3a2214'})
      rim(s, {...f, o: [0, y + 0.1225, side * (hz + 0.06)]}, 0, 0, 0.3, 0.085, 0.022, 0.014, jasne)
      pane(s, {...f, o: [0, y + 0.1225, side * (hz + 0.06)]}, 0, 0, 0.3, 0.085, shade(c.body, 1.12), 0.002)
    })
    s.as({gloss: 0.85}, () =>
      turned(
        s,
        frame([0, y + 0.1225, side * (hz + 0.062)], [0, 0, side]),
        [
          [0.012, 0],
          [0.012, 0.012],
          [0.027, 0.022],
          [0.022, 0.036],
          [0, 0.04]
        ],
        8,
        [mosiadz, mosiadz, blask, blask]
      )
    )
    owal(
      s,
      [
        [0.15, 0.024, y + 0.184],
        [0.08, 0.014, y + 0.205],
        [0, 0, y + 0.212]
      ],
      ['#4a2c1a', '#5f3a22'],
      {z: side * (hz + 0.022), n: 8}
    )
    // Mosiężna plakietka z ziarnem
    for (const e of [-1, 1]) {
      const g = {...f, o: place(f, e * 0.27, 0.01)}
      s.as({gloss: 0.8}, () => drum(s, g, 0.055, 0.008, 10, mosiadz, blask))
      s.drobne(() => ziarno(s, {...g, o: place(g, 0, 0, 0.008)}, 0.04, e * 0.6, '#5a3a26'))
    }
  })
  // Misa, do której sypie się ziarna
  const m = y + 0.066 + h
  s.as({gloss: 0.85}, () => {
    naczynie(
      s,
      [
        [0.19, 0.11, m],
        [0.27, 0.16, m + 0.035],
        [0.34, 0.205, m + 0.1],
        [0.375, 0.232, m + 0.175]
      ],
      [shade(mosiadz, 0.75), mosiadz, shade(mosiadz, 1.12)],
      {n: 18, srodek: shade(mosiadz, 0.62), brzeg: shade(mosiadz, 1.5), gruba: 0.014}
    )
    s.drobne(() => obrecz(s, [0.37, 0.228, m + 0.152], 0.022, 0.007, blask, {n: 18}))
    // Kabłąk nad misą trzyma oś korby
    const luk = Array.from({length: 9}, (_, i): Vec => {
      const a = (i / 8) * Math.PI
      return [-Math.cos(a) * 0.368, m + 0.165 + Math.sin(a) * 0.072, 0]
    })
    for (let i = 0; i < 8; i++)
      s.quad(
        [luk[i]![0], luk[i]![1], 0.02],
        [luk[i + 1]![0], luk[i + 1]![1], 0.02],
        [luk[i + 1]![0], luk[i + 1]![1], -0.02],
        [luk[i]![0], luk[i]![1], -0.02],
        blask
      )
    for (const z of [0.02, -0.02])
      for (let i = 0; i < 8; i++) {
        const [a, b] = z > 0 ? [luk[i]!, luk[i + 1]!] : [luk[i + 1]!, luk[i]!]
        s.quad([a[0], a[1] - 0.012, z], [b[0], b[1] - 0.012, z], [b[0], b[1], z], [a[0], a[1], z], mosiadz)
      }
    for (let i = 0; i < 8; i++)
      s.quad(
        [luk[i + 1]![0], luk[i + 1]![1] - 0.012, 0.02],
        [luk[i]![0], luk[i]![1] - 0.012, 0.02],
        [luk[i]![0], luk[i]![1] - 0.012, -0.02],
        [luk[i + 1]![0], luk[i + 1]![1] - 0.012, -0.02],
        shade(mosiadz, 0.6)
      )
    for (const e of [1, -1]) s.box(e * 0.372, m + 0.13, 0, 0.022, 0.05, 0.05, shade(mosiadz, 0.9), {bottom: true})
  })
  // Korba: kręci się, choćby pociąg stał, bo ktoś zawsze czeka na kawę
  const k = m + 0.237
  s.ruch('wiatrak', 0, 0, 0, () => {
    s.as({gloss: 0.8}, () => {
      s.cylinder(0, k - 0.02, 0, 0.03, 0.045, mosiadz, {sides: 8, r2: 0.024, top: blask})
      s.tube(
        [
          [-0.035, k + 0.02, 0],
          [0.05, k + 0.022, 0],
          [0.14, k + 0.05, 0],
          [0.225, k + 0.052, 0]
        ],
        0.014,
        '#8d97a5',
        {sides: 6}
      )
      s.cylinder(0, k + 0.022, 0, 0.016, 0.024, '#5d636d', {sides: 6, r2: 0.01, top: STEEL})
    })
    s.as({gloss: 0.6}, () =>
      s.lathe(
        0.225,
        k + 0.055,
        0,
        [
          [0.016, 0],
          [0.02, 0.014],
          [0.036, 0.05],
          [0.03, 0.078],
          [0, 0.09]
        ],
        ['#3a2418', '#7a2f1c', '#a8432a', '#c9634a'],
        8
      )
    )
  })
  // Budzik z tyłu: trzeba mleć, zanim zadzwoni
  budzik(s, -l + 0.065, y, '#c8402c')
  // Filiżanka na próbę z przodu
  const fx = l - 0.07
  s.as({gloss: 0.8}, () => {
    owal(
      s,
      [
        [0.03, 0.04, y],
        [0.058, 0.082, y + 0.012],
        [0.0, 0.0, y + 0.01]
      ],
      ['#dfe5ea', '#ffffff'],
      {x: fx, z: 0.1, n: 10}
    )
    naczynie(
      s,
      [
        [0.024, 0.024, y + 0.01],
        [0.038, 0.038, y + 0.03],
        [0.042, 0.042, y + 0.062]
      ],
      '#f4f6f8',
      {x: fx, z: 0.1, n: 9, gruba: 0.007, srodek: '#6b4226', dno: '#6b4226'}
    )
    s.drobne(() => {
      s.cylinder(fx, y + 0.02, 0.1, 0.034, 0.03, '#4a2c1a', {sides: 9, top: '#6b4226'})
      wire(
        s,
        [
          [fx, y + 0.052, 0.14],
          [fx, y + 0.05, 0.168],
          [fx, y + 0.028, 0.166],
          [fx, y + 0.022, 0.13]
        ],
        0.011,
        '#f4f6f8',
        4
      )
    })
  })
  s.drobne(() => {
    for (const [x, z, o] of [
      [fx + 0.01, -0.06, 0.4],
      [fx - 0.03, -0.13, 1.5],
      [fx + 0.03, -0.17, 2.6]
    ] as const)
      ziarno(s, frame([x, y + 0.001, z], [0, 1, 0], [0, 0, -1]), 0.028, o, '#6e4a32')
  })
  return s
}

/** Budzik z dwoma dzwonkami, który trzęsie się ze złości */
function budzik(s: Bryla, x: number, y: number, kolor: string): void {
  const r = 0.085
  const o = y + 0.032 + r
  for (const e of [-1, 1]) beam(s, [x, y + 0.045, e * 0.045], [x, y - 0.002, e * 0.07], 0.016, STEEL, 5)
  s.ruch('wahacz', x, y, 0.07, () =>
    s.as({gloss: 0.7}, () => {
      // Tarcza patrzy do tyłu i do przodu, bo z boku budzik stałby bokiem do młynka
      for (const e of [1, -1]) {
        const f = frame([x, o, 0], [e, 0, 0])
        turned(
          s,
          f,
          [
            [r, 0],
            [r, 0.032],
            [r * 0.8, 0.038]
          ],
          12,
          [kolor, shade(kolor, 1.3)]
        )
        flat(s, f, circle(r * 0.8, 12), '#fff8e6', 0.032)
        s.drobne(() => {
          for (let i = 0; i < 12; i += 3) {
            const a = (i / 12) * Math.PI * 2
            drum(s, {...f, o: place(f, Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64, 0.032)}, 0.006, 0.003, 4, '#23252b')
          }
          beam(s, place(f, 0, 0, 0.036), place(f, 0.03, 0.022, 0.036), 0.008, '#23252b')
          beam(s, place(f, 0, 0, 0.036), place(f, -0.012, 0.05, 0.036), 0.006, '#23252b')
        })
      }
      for (const e of [-1, 1])
        turned(
          s,
          frame([x, o + r * 0.84, e * r * 0.56], [0, 0.82, e * 0.57]),
          [
            [0.04, 0.004],
            [0.034, 0.024],
            [0, 0.038]
          ],
          8,
          [shade(STEEL, 1.1), '#e8ecf0']
        )
      s.box(x, o + r, 0, 0.014, 0.046, 0.012, '#5d636d')
      s.box(x, o + r + 0.04, 0, 0.016, 0.016, 0.05, '#5d636d')
    })
  )
}

/** Filiżanka, która wypiła sama siebie: wielkie oczy, spodek, cukier w kostkach i łyżeczka jak wiosło */
function espresso(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#7a5238')
  const biel = c.body
  const pol = {n: 18}
  s.as({gloss: 0.85}, () => {
    // Spodek z czerwonym szlaczkiem
    owal(
      s,
      [
        [0.3, 0.15, y],
        [0.48, 0.215, y + 0.018],
        [l - 0.02, 0.272, y + 0.062],
        [l - 0.035, 0.258, y + 0.07]
      ],
      [shade(biel, 0.72), shade(biel, 0.84), c.accent],
      pol
    )
    owal(
      s,
      [
        [l - 0.035, 0.258, y + 0.07],
        [0.54, 0.222, y + 0.046],
        [0.43, 0.19, y + 0.034],
        [0, 0, y + 0.034]
      ],
      [biel, shade(biel, 0.96), shade(biel, 0.9)],
      pol
    )
  })
  // Filiżanka
  const x = 0.03
  const d = y + 0.036
  s.as({gloss: 0.9}, () => {
    naczynie(
      s,
      [
        [0.2, 0.115, d],
        [0.21, 0.125, d + 0.025],
        [0.31, 0.19, d + 0.075],
        [0.375, 0.226, d + 0.17],
        [0.4, 0.242, d + 0.29],
        [0.415, 0.252, d + 0.38]
      ],
      [shade(biel, 0.8), shade(biel, 0.86), shade(biel, 0.94), biel, c.accent],
      {x, n: 18, gruba: 0.022, srodek: '#e0d8c8', dno: '#4a2c1a', brzeg: '#ffffff'}
    )
    // Ucho, za które złapie tylko olbrzym
    const [ux, uy] = [x - 0.395, d + 0.2]
    s.tube(
      [
        [ux + 0.002, uy + 0.12, 0],
        [ux - 0.08, uy + 0.13, 0],
        [ux - 0.155, uy + 0.07, 0],
        [ux - 0.16, uy - 0.01, 0],
        [ux - 0.1, uy - 0.085, 0],
        [ux + 0.03, uy - 0.1, 0]
      ],
      0.032,
      biel,
      {sides: 6}
    )
  })
  // Złota nitka pod czerwonym brzegiem
  s.drobne(() => obrecz(s, [0.4, 0.242, d + 0.278], 0.012, 0.004, '#e8a92c', {x, n: 18}))
  both(side => {
    // Oczy po trzech kawach: żadne się nie zamknie do rana
    const f = frame([x, d + 0.185, side * 0.2285], [0, -0.1, side])
    for (const e of [-1, 1]) {
      const g = frame([x + e * 0.1, d + 0.2, side * 0.222], [e * 0.16, -0.06, side])
      oko(s, g, 0.056, [e * -0.5 * side, 0.1])
      s.drobne(() => {
        // Brwi uniesione ze zdziwienia i worki pod oczami
        wire(
          s,
          [
            [-0.045, 0.072],
            [0, 0.088],
            [0.045, 0.074]
          ].map(([a, b]) => place(g, a!, b!, 0.008)),
          0.011,
          '#5a3a26'
        )
        wire(
          s,
          [
            [-0.04, -0.058],
            [0, -0.068],
            [0.04, -0.058]
          ].map(([a, b]) => place(g, a!, b!, 0.006)),
          0.007,
          '#c9b8b0'
        )
      })
    }
    s.as({gloss: 0.6}, () => {
      drum(s, {...f, o: place(f, 0, -0.06, 0.006)}, 0.022, 0.006, 9, '#8a1c16', '#5a1410')
    })
    s.drobne(() => {
      for (const e of [-1, 1])
        flat(s, frame([x + e * 0.18, d + 0.135, side * 0.192], [e * 0.34, -0.2, side]), circle(0.024, 8), '#f2a0a0', 0.004)
      // Ziarenka na szlaczku
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (0.13 + (i / 6) * 0.74)
        const n: Vec = [Math.cos(a) * 0.55, -0.1, side * Math.sin(a)]
        ziarno(
          s,
          frame([x + Math.cos(a) * 0.406, d + 0.336, side * Math.sin(a) * 0.246], n),
          0.023,
          0.7 * (i % 2 ? 1 : -1),
          '#f4e3bd',
          c.accent
        )
      }
    })
  })
  // Kostki cukru z przodu, jedna nadgryziona przez mrówkę
  const cx = l - 0.13
  s.as({gloss: 0.3}, () => {
    for (const [dx, dy, dz, t] of [
      [0, 0, 0.075, '#ffffff'],
      [0.006, 0, -0.03, '#f4f0e6'],
      [0.0, 0.074, 0.03, '#fffdf6']
    ] as const)
      s.bevel(cx + dx, y + 0.048 + dy, dz, 0.08, 0.074, 0.088, shade(t, 0.94), {r: 0.009, top: t, edge: '#ffffff'})
  })
  s.drobne(() => {
    for (const [dx, dz] of [
      [0.02, 0.05],
      [-0.01, -0.075],
      [0.012, 0.0]
    ] as const)
      s.box(cx - 0.065 + dx, y + 0.047, dz * 2, 0.012, 0.01, 0.012, '#ffffff')
    mrowka(s, cx - 0.004, y + 0.198, 0.03)
  })
  // Łyżeczka leży na spodku z tyłu, po obu stronach ucha
  s.as({gloss: 0.95}, () => {
    const z = 0.165
    const a: Vec = [-0.3, y + 0.075, z]
    const b: Vec = [-l + 0.075, y + 0.1, z - 0.07]
    beam(s, a, b, 0.016, '#cfd6de', 6)
    s.ico(b[0], b[1], b[2], 0.019, '#e8ecf0')
    owal(
      s,
      [
        [0.045, 0.026, y + 0.064],
        [0.06, 0.036, y + 0.082],
        [0.04, 0.024, y + 0.076],
        [0, 0, y + 0.072]
      ],
      ['#aab1ba', '#e8ecf0', '#c4c9d1'],
      {x: -0.255, z: z + 0.016, n: 9}
    )
  })
  // Herbatnik po drugiej stronie, żeby nie pić na pusty żołądek
  const h = frame([-0.5, y + 0.09, -0.135], [0.1, 1, -0.35], [1, 0, 0])
  s.as({gloss: 0.15}, () => {
    drum(s, h, 0.082, 0.022, 12, '#b9763a', '#d99a55')
    s.drobne(() => {
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4
        drum(s, {...h, o: place(h, Math.cos(a) * 0.016 * i * 0.7, Math.sin(a) * 0.016 * i * 0.7, 0.022)}, 0.011, 0.006, 5, '#4a2c1a')
      }
    })
  })
  // Księżyc i gwiazdki na chorągiewce przy uchu: nocna zmiana
  s.drobne(() => {
    const [fx, fy] = [-l + 0.05, y + 0.07]
    beam(s, [fx + 0.07, fy - 0.02, 0], [fx + 0.07, fy + 0.6, 0], 0.012, '#e8a92c', 5)
    const t = [fy + 0.43, fy + 0.6] as const
    both(side => {
      const g = frame([fx + 0.07, (t[0] + t[1]) / 2, side * 0.005], [0, 0, side])
      const w = -side
      s.as({sway: 0.04}, () => {
        flat(
          s,
          g,
          side > 0
            ? [
                [-0.1, -0.05],
                [0, -0.085],
                [0, 0.085],
                [-0.1, 0.05]
              ]
            : [
                [0, -0.085],
                [0.1, -0.05],
                [0.1, 0.05],
                [0, 0.085]
              ],
          '#23356b',
          0.001
        )
        s.as({neon: 0.5}, () => {
          gwiazdka(s, {...g, o: place(g, w * 0.072, 0.014)}, 0.018, 5, '#ffe07a')
          const kx = w * 0.034
          const kolo = circle(0.036, 10, kx, -0.006)
          for (let i = 0; i < 6; i++) {
            const [a, b] = [kolo[i + 2]!, kolo[(i + 3) % 10]!]
            const q = (v: readonly [number, number]): [number, number] => [kx + (v[0] - kx) * 0.62 + 0.014, -0.006 + (v[1] + 0.006) * 0.74]
            flat(s, g, [a, b, q(b), q(a)], '#ffe07a', 0.002)
          }
        })
      })
    })
  })
  s.marks.push({kind: 'kuchnia', at: [x, d + 0.45, 0]})
  return s
}

/** Mrówka na szczycie cukrowej piramidy */
function mrowka(s: Bryla, x: number, y: number, z: number): void {
  for (const [k, r] of [
    [-0.018, 0.012],
    [0, 0.008],
    [0.014, 0.01]
  ] as const)
    s.ico(x + k, y + 0.012, z, r, '#2a1a14')
  both(side => {
    for (const k of [-0.012, 0, 0.012]) beam(s, [x + k * 0.5, y + 0.01, z], [x + k * 1.6, y - 0.001, z + side * 0.017], 0.003, '#2a1a14')
    beam(s, [x + 0.02, y + 0.018, z + side * 0.003], [x + 0.034, y + 0.03, z + side * 0.008], 0.003, '#2a1a14')
  })
}

export const KAWA: Projekty = {
  'towarowy-mlynek': {
    model: mlynek,
    towar: s =>
      ziarna(s, {x: 0, rx: 0.345, rz: 0.2, dno: 0.52, brzeg: 0.635, czub: 0.062, ile: 46, r: 0.03, waskie: 0.62, barwy: BARWY.kawa})
  },
  'towarowy-espresso': {
    model: espresso,
    towar: s =>
      ziarna(s, {x: 0.03, rx: 0.392, rz: 0.229, dno: 0.24, brzeg: 0.572, czub: 0.09, ile: 50, r: 0.036, waskie: 0.52, barwy: BARWY.kawa})
  }
}
