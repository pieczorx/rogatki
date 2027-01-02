import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, pane, place, wire} from '../parts.ts'
import {gwiazdka, naczynie, obrecz, owal, podwozie, waz} from './czesci.ts'
import {ziarna} from './kawa.ts'
import type {Projekty} from './projekt.ts'

/** Owoc kakaowca: żebrowany, ze szypułką; leży wzdłuż kierunku `k` */
function owoc(s: Bryla, [x, y, z]: Vec, kat: number, r: number, barwa: string): void {
  const [cs, sn] = [Math.cos(kat), Math.sin(kat)]
  const at = (t: number): Vec => [x + cs * t * r, y + r * 0.42, z + sn * t * r]
  waz(
    s,
    [
      [at(-1.35), r * 0.1, r * 0.1],
      [at(-0.9), r * 0.46, r * 0.46],
      [at(0), r * 0.62, r * 0.6],
      [at(0.85), r * 0.44, r * 0.42],
      [at(1.35), r * 0.08, r * 0.08]
    ],
    [shade(barwa, 0.9), barwa, shade(barwa, 1.12), barwa],
    7
  )
  beam(s, at(-1.3), at(-1.62), r * 0.16, '#6f5a2a')
}

// Czekoladowa skrzynia: osiem kolumn kostek, trzy rzędy
const SCIANA = {x0: -0.6, x1: 0.42, dno: 0.204, h: 0.345, z: 0.252} as const
const KOLUMNA = (SCIANA.x1 - SCIANA.x0) / 8
const RZAD = SCIANA.h / 3
/** Papier kończy się za drugą kolumną */
const PAPIER = SCIANA.x0 + KOLUMNA * 2.25

/** Kostka czekolady z fazą i wytłoczonym ziarnem */
function czekoladka(s: Bryla, f: Frame, w: number, h: number, kolor: string, wzor: string | null, gruba = 0.018): void {
  const at = (k: number, up: number): Vec[] =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ].map(([a, b]) => place(f, (a! * (w - k)) / 2, (b! * (h - k)) / 2, up))
  const [d, g] = [at(0.01, 0), at(0.036, gruba)]
  for (let i = 0; i < 4; i++) s.quad(d[i]!, d[(i + 1) % 4]!, g[(i + 1) % 4]!, g[i]!, shade(kolor, [0.78, 0.92, 1.3, 1.08][i]!))
  s.quad(g[0]!, g[1]!, g[2]!, g[3]!, kolor)
  if (wzor)
    s.drobne(() =>
      flat(
        s,
        f,
        circle(0.024, 7).map(([a, b]) => [a * 1.15, b * 0.72] as const),
        wzor,
        gruba + 0.002
      )
    )
}

/** Ile rzędów zostało w kolumnie: z przodu ktoś odłamał róg */
const rzedy = (k: number): number => (k < 6 ? 3 : k === 6 ? 2 : 1)

/** Tabliczka rozpakowana do połowy: kostki robią za burty, w sreberku leży kakao, a z przodu siedzą podejrzani */
function tabliczka(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#4a3a52', '#a88fb8')
  const {x0, x1, dno, z} = SCIANA
  const czeko = shade(c.body, 1.12)
  const srebro = c.roof
  s.as({gloss: 0.5}, () => {
    both(side => {
      for (const [a, b] of [
        [1, 6],
        [6, 7],
        [7, 8]
      ] as const) {
        const [xa, xb] = [x0 + KOLUMNA * a, x0 + KOLUMNA * b]
        s.box((xa + xb) / 2, dno, side * (z - 0.02), xb - xa, rzedy(a) * RZAD, 0.036, shade(c.body, 0.8), {top: shade(c.body, 1.35)})
      }
      for (let k = 2; k < 8; k++)
        for (let r = 0; r < rzedy(k); r++) {
          const kx = x0 + KOLUMNA * (k + 0.5)
          const f = frame([kx, dno + RZAD * (r + 0.5), side * (z - 0.002)], [0, 0, side])
          czekoladka(s, f, KOLUMNA, RZAD, shade(czeko, 0.96 + ((k * 3 + r * 5) % 4) * 0.035), shade(c.body, 0.78))
        }
      // Ślady zębów na złamanych krawędziach
      for (const [kx, ky] of [
        [x0 + KOLUMNA * 6.25, dno + RZAD * 2],
        [x0 + KOLUMNA * 6.7, dno + RZAD * 2],
        [x0 + KOLUMNA * 7.3, dno + RZAD],
        [x0 + KOLUMNA * 7.75, dno + RZAD]
      ] as const)
        s.drobne(() => s.cylinder(kx, ky - 0.006, side * (z - 0.02), 0.022, 0.018, shade(c.body, 1.5), {sides: 5, r2: 0.008}))
    })
    // Przednia ścianka: został z niej jeden rząd
    s.box(x1 - 0.018, dno, 0, 0.036, RZAD, 2 * z - 0.05, shade(c.body, 0.8), {top: shade(c.body, 1.35)})
    for (const k of [-1.5, -0.5, 0.5, 1.5])
      czekoladka(
        s,
        frame([x1 - 0.002, dno + RZAD / 2, k * 0.122], [1, 0, 0]),
        0.122,
        RZAD,
        shade(czeko, 1 + ((k + 1.5) % 2) * 0.05),
        shade(c.body, 0.78)
      )
  })
  sreberko(s, srebro)
  papier(s, c.accent, srebro)
  // Odłamane kostki i dwie myszy z brązowymi wąsami
  s.as({gloss: 0.5}, () => {
    for (const [kx, kz, t, up] of [
      [0.515, -0.03, 0.3, 0],
      [0.522, -0.022, 1.0, 0.042]
    ] as const) {
      const w = 0.11
      const [cs, sn] = [Math.cos(t), Math.sin(t)]
      const o: Vec = [kx, y + up, kz]
      const rog = (a: number, b: number, v: number): Vec => [o[0] + a * cs - b * sn, o[1] + v, o[2] + a * sn + b * cs]
      const d = [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1]
      ].map(([a, b]) => [(a! * w) / 2, (b! * w) / 2] as const)
      for (let i = 0; i < 4; i++)
        s.quad(
          rog(...d[i]!, 0),
          rog(...d[(i + 1) % 4]!, 0),
          rog(...d[(i + 1) % 4]!, 0.026),
          rog(...d[i]!, 0.026),
          shade(c.body, 0.85 + i * 0.08)
        )
      czekoladka(s, {o: [o[0], o[1] + 0.026, o[2]], r: [cs, 0, sn], u: [sn, 0, -cs], n: [0, 1, 0]}, w, w, czeko, shade(c.body, 0.78))
    }
  })
  mysz(s, 0.535, y, 0.135, 1, c.body)
  mysz(s, 0.545, y, -0.15, -1, c.body)
  s.drobne(() => {
    for (let i = 0; i < 7; i++) {
      const q = hash(i, 61)
      s.box(0.46 + ((q & 63) / 63) * 0.14, y, ((q >>> 6) & 63) / 180 - 0.17, 0.014, 0.009, 0.012, shade(c.body, 1.1))
    }
  })
  // Sreberko rozłożone na podłodze wystaje spod tabliczki
  s.as({gloss: 1}, () => {
    for (let i = 0; i < 9; i++) {
      const at = (k: number): Vec => [
        x1 + 0.03 + (k % 2 ? 0.055 : 0.015) + (hash(k, 5) & 3) * 0.006,
        y + 0.004 + (k % 3) * 0.004,
        0.225 - k * 0.05
      ]
      s.quad(
        [x1 - 0.03, y + 0.004, 0.225 - i * 0.05],
        at(i),
        at(i + 1),
        [x1 - 0.03, y + 0.004, 0.175 - i * 0.05],
        shade(srebro, [0.9, 1.12, 1][i % 3]!)
      )
    }
  })
  return s
}

/** Zmięta folia: wyściela skrzynię, a nad burtami sterczą z niej postrzępione rogi */
function sreberko(s: Bryla, srebro: string): void {
  const {x1, dno, h} = SCIANA
  const [a0, a1, zz] = [PAPIER - 0.02, x1 - 0.04, SCIANA.z - 0.044]
  const gora = dno + h
  // Punkty brzegu dookoła; na odłamanym rogu folia trzyma kakao sama
  const brzeg: [number, number][] = []
  const ile = 11
  for (let i = 0; i <= ile; i++) brzeg.push([a0 + ((a1 - a0) * i) / ile, zz])
  for (let i = 1; i < 7; i++) brzeg.push([a1, zz - (2 * zz * i) / 7])
  for (let i = ile; i >= 0; i--) brzeg.push([a0 + ((a1 - a0) * i) / ile, -zz])
  const barwa = (i: number, k: number): string => shade(srebro, [0.86, 1.1, 0.97, 1.16, 0.9][hash(i, k, 8) % 5]!)
  const wys = (i: number): number => gora + (i % 2 ? 0.05 : 0.014) + (hash(i, 4) & 7) * 0.003
  s.as({gloss: 1}, () => {
    const punkt = (i: number, h: number, out: number): Vec => {
      const [a, b] = brzeg[i]!
      const koniec = a > a1 - 0.001
      return [a + (koniec ? out : 0), h, b + (Math.abs(b) > zz - 0.001 ? Math.sign(b) * out : 0)]
    }
    for (let i = 0; i < brzeg.length - 1; i++) {
      const j = i + 1
      const [d0, d1] = [punkt(i, dno + 0.012, 0), punkt(j, dno + 0.012, 0)]
      const [m0, m1] = [punkt(i, gora + 0.003, (i % 2) * -0.008), punkt(j, gora + 0.003, (j % 2) * -0.008)]
      const [g0, g1] = [punkt(i, wys(i), 0.022 + (i % 2) * 0.012), punkt(j, wys(j), 0.022 + (j % 2) * 0.012)]
      s.quad(d1, d0, m0, m1, shade(barwa(i, 1), 0.72)).quad(m1, m0, g0, g1, barwa(i, 2))
      s.quad(d0, d1, m1, m0, barwa(i, 3)).quad(m0, m1, g1, g0, barwa(i, 4))
    }
    s.quad([a0, dno + 0.012, zz], [a1, dno + 0.012, zz], [a1, dno + 0.012, -zz], [a0, dno + 0.012, -zz], shade(srebro, 0.62))
  })
}

/** Papierowe opakowanie z tyłu: kopertowy zakład, złoty pasek i kleks mleka; z rozdartego brzegu wystaje folia */
function papier(s: Bryla, kolor: string, srebro: string): void {
  const [x0, x1] = [SCIANA.x0 - 0.018, PAPIER]
  const [y0, y1, z] = [SCIANA.dno - 0.012, SCIANA.dno + SCIANA.h + 0.03, 0.2725]
  const sx = (x0 + x1) / 2
  const w = x1 - x0
  s.as({gloss: 0.35}, () => s.bevel(sx, y0, 0, w, y1 - y0, 2 * z, kolor, {r: 0.018, top: shade(kolor, 1.15), edge: shade(kolor, 1.3)}))
  // Postrzępiony brzeg: najpierw papier, pod nim dłuższa folia
  const zab = (n: number, dl: number, out: number, barwa: (i: number) => string): void => {
    both(side => {
      const f = frame([x1, (y0 + y1) / 2, side * (z - 0.004 + out)], [0, 0, side])
      const hh = y1 - y0 - 0.03
      for (let i = 0; i < n; i++) {
        const [a, b] = [-hh / 2 + (hh * i) / n, -hh / 2 + (hh * (i + 1)) / n]
        const d = dl * (0.7 + (hash(i, n, side + 3) & 7) * 0.06)
        flat(
          s,
          f,
          side > 0
            ? [
                [-0.01, a],
                [d, (a + b) / 2],
                [-0.01, b]
              ]
            : [
                [0.01, a],
                [0.01, b],
                [-d, (a + b) / 2]
              ],
          barwa(i),
          0
        )
      }
    })
    const g = frame([x1, y1 - 0.002 + out, 0], [0, 1, 0], [0, 0, -1])
    for (let i = 0; i < n + 2; i++) {
      const [a, b] = [-z + 0.02 + ((2 * z - 0.04) * i) / (n + 2), -z + 0.02 + ((2 * z - 0.04) * (i + 1)) / (n + 2)]
      const d = dl * (0.7 + (hash(i, n, 9) & 7) * 0.06)
      flat(
        s,
        g,
        [
          [-0.01, a],
          [d, (a + b) / 2],
          [-0.01, b]
        ],
        barwa(i)
      )
      // Spód tego samego zęba widać od środka
      flat(
        s,
        g,
        [
          [-0.01, b],
          [d, (a + b) / 2],
          [-0.01, a]
        ],
        shade(barwa(i), 0.7),
        -0.001
      )
    }
  }
  s.as({gloss: 1}, () => zab(7, 0.085, -0.004, i => shade(srebro, [1.1, 0.9, 1][i % 3]!)))
  zab(6, 0.045, 0.001, i => shade(kolor, i % 2 ? 1.1 : 1))
  // Od przodu widać wnętrze opakowania
  s.drobne(() => {
    const f = frame([x1 + 0.001, (y0 + y1) / 2, 0], [1, 0, 0])
    pane(s, f, 0, 0.02, 2 * z - 0.07, y1 - y0 - 0.07, shade(srebro, 0.5))
  })
  both(side => {
    const f = frame([sx, (y0 + y1) / 2, side * z], [0, 0, side])
    s.as({gloss: 0.7}, () => {
      for (const b of [-0.155, 0.155]) pane(s, f, 0, b, w - 0.03, 0.016, '#e8b23a', 0.001)
    })
    // Kleks mleka z kostką czekolady w środku
    gwiazdka(s, f, 0.115, 8, '#fdfbf4', {wglebienie: 0.74, lift: 0.002, obrot: 0.3})
    const o = {...f, o: place(f, 0, 0, 0.002)}
    const [cs, sn] = [Math.cos(0.35), Math.sin(0.35)]
    const krzywo = {...o, r: [f.r[0] * cs, sn, 0] as Vec, u: [-f.r[0] * sn, cs, 0] as Vec}
    s.drobne(() => {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          czekoladka(s, {...krzywo, o: place(krzywo, a * 0.027, b * 0.027, 0.001)}, 0.054, 0.054, '#7a4526', null, 0.012)
      for (const [a, b, r] of [
        [-0.1, 0.095, 0.014],
        [0.11, -0.085, 0.017],
        [0.1, 0.1, 0.009]
      ] as const)
        flat(s, f, circle(r, 7, a, b), '#fdfbf4', 0.002)
    })
  })
  // Zakład papieru z tyłu, złożony jak koperta
  const t = frame([x0, (y0 + y1) / 2, 0], [-1, 0, 0])
  const [a, b] = [z - 0.02, (y1 - y0) / 2 - 0.02]
  s.drobne(() => {
    flat(
      s,
      t,
      [
        [-a, -b],
        [-a + 0.17, 0],
        [-a, b]
      ],
      shade(kolor, 1.18),
      0.004
    )
    flat(
      s,
      t,
      [
        [a, -b],
        [a, b],
        [a - 0.17, 0]
      ],
      shade(kolor, 1.1),
      0.004
    )
    flat(s, t, circle(0.045, 9), '#e8b23a', 0.006)
    gwiazdka(s, t, 0.032, 5, '#fff3c4', {lift: 0.007})
  })
}

/** Mysz z czekoladowymi wąsami: nic nie widziała, nic nie jadła. `side` to burta, na którą patrzy. */
function mysz(s: Bryla, x: number, y: number, z: number, side: 1 | -1, czeko: string): void {
  const futro = side > 0 ? '#a9a4b0' : '#c9a98a'
  const jasne = shade(futro, 1.25)
  owal(
    s,
    [
      [0.036, 0.034, y],
      [0.05, 0.046, y + 0.03],
      [0.036, 0.034, y + 0.085],
      [0, 0, y + 0.1]
    ],
    [futro, futro, shade(futro, 1.08)],
    {x, z: z - side * 0.008, n: 8}
  )
  s.ico(x, y + 0.118, z, 0.042, [futro, shade(futro, 1.06)], {squash: 0.92})
  const f = frame([x, y + 0.114, z + side * 0.034], [0, 0.1, side])
  waz(
    s,
    [
      [place(f, 0, -0.008, -0.01), 0.024, 0.022],
      [place(f, 0, -0.012, 0.022), 0.009, 0.009]
    ],
    [jasne],
    6
  )
  for (const e of [-1, 1]) {
    const g = frame([x + e * 0.033, y + 0.158, z - side * 0.006], [e * 0.25, 0.1, side])
    drum(s, g, 0.026, 0.006, 8, futro, '#f0b8b8')
    drum(s, frame([x + e * 0.033, y + 0.158, z - side * 0.006], [-e * 0.25, -0.1, -side]), 0.026, 0.004, 8, futro)
  }
  s.drobne(() => {
    s.ico(...place(f, 0, -0.011, 0.025), 0.008, '#e0708a')
    for (const e of [-1, 1]) {
      drum(s, {...f, o: place(f, e * 0.015, 0.01)}, 0.0075, 0.007, 6, '#16181d')
      // Te wąsy to nie wąsy
      flat(
        s,
        f,
        e > 0
          ? [
              [0, -0.021],
              [0.016, -0.029],
              [0.033, -0.018],
              [0.016, -0.014]
            ]
          : [
              [0, -0.021],
              [-0.016, -0.014],
              [-0.033, -0.018],
              [-0.016, -0.029]
            ],
        czeko,
        0.014
      )
      // Łapki trzymają okruch
      beam(s, [x + e * 0.036, y + 0.066, z + side * 0.018], [x + e * 0.014, y + 0.056, z + side * 0.05], 0.014, jasne, 4)
      s.box(x + e * 0.022, y, z + side * 0.034, 0.02, 0.012, 0.036, '#f0b8b8')
    }
    s.box(x, y + 0.045, z + side * 0.056, 0.036, 0.03, 0.018, czeko, {bottom: true, top: shade(czeko, 1.4)})
    const o = [
      [x - 0.02, y + 0.012, z - side * 0.045],
      [x - 0.07, y + 0.01, z - side * 0.05],
      [x - 0.085, y + 0.03, z - side * 0.03],
      [x - 0.07, y + 0.05, z - side * 0.035]
    ] as const
    wire(s, o, 0.009, '#e8a0a8', 4)
  })
}

const FX = -0.135

/** Trzypiętrowa fontanna czekolady: paski na kurtynach są skręcone, więc obracając się, wyglądają, jakby spływały */
function fontanna(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5f2f38', '#e6cfae')
  const zloto = c.accent
  const jasne = shade(zloto, 1.3)
  const czeko = shade(c.body, 1.4)
  const ob = {x: FX, n: 16}
  s.as({gloss: 0.8}, () => {
    naczynie(
      s,
      [
        [0.4, 0.17, y],
        [0.42, 0.18, y + 0.02],
        [0.49, 0.225, y + 0.07],
        [0.535, 0.258, y + 0.19]
      ],
      [zloto, c.body, c.body],
      {...ob, gruba: 0.02, srodek: shade(c.body, 0.85), dno: shade(c.body, 0.7), brzeg: jasne}
    )
    s.drobne(() => obrecz(s, [0.528, 0.252, y + 0.166], 0.026, 0.014, zloto, ob))
  })
  // Złote perełki dookoła misy
  s.drobne(() => {
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2
      const g = frame([FX + Math.cos(a) * 0.508, y + 0.118, -Math.sin(a) * 0.238], [Math.cos(a) * 0.5, -0.25, -Math.sin(a)])
      drum(s, g, 0.018, 0.012, 5, zloto, jasne, 0, 0.009)
    }
  })
  // Kolumna, a na niej trzy piętra samej czekolady: talerzy pod nią i tak nie widać
  const pietra = [
    {h: 0.49, r: 0.205, dol: 0.335, rd: 0.175},
    {h: 0.645, r: 0.15, dol: 0.505, rd: 0.125},
    {h: 0.785, r: 0.1, dol: 0.66, rd: 0.082}
  ] as const
  s.as({gloss: 0.85}, () => {
    s.cylinder(FX, y + 0.01, 0, 0.05, 0.69, zloto, {sides: 9, r2: 0.025})
    s.lathe(
      FX,
      0.81,
      0,
      [
        [0.045, 0],
        [0.06, 0.03],
        [0.045, 0.062],
        [0.014, 0.078],
        [0.022, 0.095],
        [0, 0.118]
      ],
      [czeko, shade(czeko, 1.2), zloto, jasne, zloto],
      8
    )
  })
  s.ruch('wiatrak', FX, 0, 0, () =>
    s.as({gloss: 1}, () => {
      for (const t of pietra) {
        const n = 12
        const at = (i: number, k: number): Vec => {
          // Im wyżej, tym pasek bardziej cofnięty: przy obrocie spływa w dół
          const a = ((i - k * 1.5) / n) * Math.PI * 2
          const q = [t.rd, (t.rd + t.r) / 2 + 0.014, t.r + 0.008, t.r * 0.5][k]! * (i % 2 ? 1.03 : 0.985)
          const h = [t.dol, t.dol + (t.h - t.dol) * 0.5, t.h + 0.001, t.h + 0.034][k]!
          return [FX + Math.cos(a) * q, h, -Math.sin(a) * q]
        }
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < n; i++)
            s.quad(
              at(i, k),
              at(i + 1, k),
              at(i + 1, k + 1),
              at(i, k + 1),
              [czeko, shade(czeko, 1.38), shade(czeko, 0.82), shade(czeko, 1.2)][i % 4 === 3 && k ? 3 : i % 3]!
            )
      }
    })
  )
  // Trampolina z drabinką: pierwsza w kolejce już stoi na końcu deski
  const [tx, th] = [0.435, 0.56]
  both(side => beam(s, [tx + 0.03, y, side * 0.05], [tx, th, side * 0.04], 0.018, zloto, 5))
  s.drobne(() => {
    for (let i = 0; i < 5; i++) {
      const k = (i + 0.7) / 5.6
      beam(s, [tx + 0.03 - 0.03 * k, y + (th - y) * k, -0.05], [tx + 0.03 - 0.03 * k, y + (th - y) * k, 0.05], 0.012, jasne)
    }
  })
  s.ruch('wahacz', tx, th, 0.09, () => {
    s.box(tx - 0.095, th, 0, 0.26, 0.014, 0.09, '#f4f1e8', {top: '#ffffff', bottom: true})
    s.drobne(() => {
      const g = frame([tx, th + 0.0145, 0], [0, 1, 0], [0, 0, -1])
      for (const k of [-0.1, -0.05, 0]) pane(s, g, k, 0, 0.014, 0.088, '#2f9fd0', 0.0005)
    })
    truskawka(s, [tx - 0.175, th + 0.02, 0], 0.052, c.roof, 2)
  })
  // Kolejka za aksamitnym sznurem
  const slupki: [number, number][] = [
    [0.44, 0.2],
    [l - 0.022, 0.2],
    [l - 0.022, -0.2],
    [0.44, -0.2]
  ]
  s.as({gloss: 0.8}, () => {
    for (const [a, b] of slupki) {
      s.cylinder(a, y, b, 0.026, 0.012, zloto, {sides: 6, top: jasne})
      beam(s, [a, y + 0.01, b], [a, y + 0.15, b], 0.014, zloto, 4)
      s.cylinder(a, y + 0.145, b, 0.018, 0.028, jasne, {sides: 5, r2: 0.01})
    }
  })
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [2, 3]
  ] as const) {
    const [a, b] = [slupki[i]!, slupki[j]!]
    const sznur = Array.from({length: 5}, (_, k): Vec => {
      const q = k / 4
      return [a[0] + (b[0] - a[0]) * q, y + 0.142 - 0.05 * 4 * q * (1 - q), a[1] + (b[1] - a[1]) * q]
    })
    s.drobne(() => wire(s, sznur, 0.02, '#b3263a', 4))
  }
  truskawka(s, [0.515, y + 0.058, 0.115], 0.05, c.roof, 1, y)
  truskawka(s, [0.61, y + 0.07, 0.015], 0.054, shade(c.roof, 1.12), 2, y)
  truskawka(s, [0.535, y + 0.054, -0.115], 0.047, shade(c.roof, 0.92), -1, y)
  // Ta nie doczekała: wisi na brzegu misy, do połowy w czekoladzie
  both(side => {
    const a = side > 0 ? 2.45 : -2.45
    const o: Vec = [FX + Math.cos(a) * 0.512, y + 0.19, -Math.sin(a) * 0.245]
    truskawka(s, o, 0.046, c.roof, 0)
    s.as({gloss: 1}, () =>
      s.lathe(
        o[0],
        o[1] - 0.004,
        o[2],
        [
          [0, 0],
          [0.03, 0.014],
          [0.049, 0.042],
          [0.046, 0.05]
        ],
        [czeko, shade(czeko, 1.25), czeko],
        7
      )
    )
  })
  s.marks.push({kind: 'kuchnia', at: [FX, 0.95, 0]})
  return s
}

/** Truskawka na patyczku, z buzią na burtę `dokad` (2 = na obie, 0 = śpi i buzi nie widać); `ziemia` to dół patyczka */
function truskawka(s: Bryla, [x, y, z]: Vec, r: number, kolor: string, dokad: -1 | 0 | 1 | 2, ziemia?: number): void {
  s.as({gloss: 0.6}, () =>
    s.lathe(
      x,
      y,
      z,
      [
        [0, 0],
        [r * 0.5, r * 0.46],
        [r * 1.02, r * 1.5],
        [r * 0.72, r * 1.96],
        [0, r * 2.02]
      ],
      [shade(kolor, 0.88), kolor, shade(kolor, 1.12), kolor],
      7
    )
  )
  const czub: Vec = [x, y + r * 2.1, z]
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const [cb, db] = [Math.cos(a + 0.55), Math.sin(a + 0.55)]
    s.tri(
      czub,
      [x + c * r * 1.18, y + r * 1.72, z - d * r * 1.18],
      [x + cb * r * 0.5, y + r * 2.1, z - db * r * 0.5],
      i % 2 ? '#5fa544' : '#4f8f3a'
    )
    s.tri(
      czub,
      [x + Math.cos(a - 0.55) * r * 0.5, y + r * 2.1, z - Math.sin(a - 0.55) * r * 0.5],
      [x + c * r * 1.18, y + r * 1.72, z - d * r * 1.18],
      '#6fb850'
    )
  }
  beam(s, [x, y + r * 2.05, z], [x + r * 0.2, y + r * 2.5, z], r * 0.16, '#4f8f3a')
  if (ziemia !== undefined) {
    beam(s, [x, ziemia, z], [x, y + 0.01, z], 0.011, '#e0b880', 4)
    s.drobne(() => both(side => s.box(x + side * 0.017, ziemia, z, 0.026, 0.012, 0.04, '#8a5a30')))
  }
  s.drobne(() => {
    for (const side of [1, -1] as const) {
      if (!dokad || (dokad !== 2 && dokad !== side)) continue
      const f = frame([x, y + r * 1.3, z + side * r * 0.97], [0, -0.38, side])
      for (const e of [-1, 1]) {
        flat(s, f, circle(r * 0.21, 7, e * r * 0.3, r * 0.14), '#ffffff', 0.005)
        flat(s, f, circle(r * 0.1, 6, e * r * 0.26, r * 0.14), '#16181d', 0.0062)
      }
      wire(
        s,
        [
          [-0.2, -0.14],
          [0, -0.27],
          [0.2, -0.14]
        ].map(([a, b]) => place(f, a! * r, b! * r, 0.005)),
        r * 0.09,
        '#5a0f16'
      )
    }
    // Pestki z boków, żeby nie wchodziły na buzię
    for (let i = 0; i < 10; i++) {
      const a = (i < 5 ? 0 : Math.PI) + [-0.62, 0, 0.62, -0.9, 0.9][i % 5]! * (i % 5 > 2 ? 1.25 : 0.8)
      const h = i % 5 === 1 ? 0.98 : i % 5 > 2 ? 0.66 : 1.34
      const q = 0.5 + (h - 0.46) * 0.5
      const g = frame([x + Math.cos(a) * r * q, y + r * h, z + Math.sin(a) * r * q], [Math.cos(a), -0.48, Math.sin(a)])
      flat(
        s,
        g,
        [
          [-r * 0.08, 0],
          [0, -r * 0.13],
          [r * 0.08, 0],
          [0, r * 0.13]
        ],
        '#ffe27a',
        0.002
      )
    }
  })
}

/** Ziarna kakao, a na nich dwa owoce kakaowca: po nich widać, skąd się bierze czekolada */
const wSreberku = (s: Bryla): void =>
  ziarna(
    s,
    {x: 0.032, rx: 0.335, rz: 0.208, dno: 0.235, brzeg: 0.512, czub: 0.085, ile: 42, r: 0.036, waskie: 1, barwy: BARWY.kakao, kanty: true},
    at => {
      for (const [a, q, kat, barwa] of [
        [0.5, 0.5, 0.5, '#e8902a'],
        [2.9, 0.45, -0.7, '#c9552a'],
        [4.9, 0.55, 2.9, '#f0b03a']
      ] as const)
        owoc(s, at(a, q), kat, 0.06, barwa)
    }
  )
const wMisie = (s: Bryla): void =>
  ziarna(
    s,
    {x: FX, rx: 0.5, rz: 0.228, dno: 0.235, brzeg: 0.335, czub: 0.05, ile: 44, r: 0.038, waskie: 0.9, barwy: BARWY.kakao, od: 0.42},
    at => {
      for (const [a, q, kat, barwa] of [
        [0.25, 0.62, 0.9, '#e8902a'],
        [2.75, 0.66, -0.5, '#f0b03a'],
        [3.55, 0.6, 0.6, '#c9552a']
      ] as const)
        owoc(s, at(a, q), kat, 0.058, barwa)
    }
  )

export const KAKAO: Projekty = {
  'towarowy-tabliczka': {model: tabliczka, towar: wSreberku},
  'towarowy-fontanna': {model: fontanna, towar: wMisie}
}
