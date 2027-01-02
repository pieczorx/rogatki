import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, pane, place, rim, slat, turned, wire} from '../parts.ts'
import {gwiazdka, oko, podwozie, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Zwinięty kożuch związany czerwonym sznurkiem */
function bela(s: Bryla, x: number, y: number, z: number, i: number): void {
  const c = BARWY.futra[i % 3]!
  s.ico(x, y + 0.066, z, 0.114, [c, shade(c, 1.12), shade(c, 0.92)], {seed: i, squash: 0.72, jag: 0.14, flat: 0.8})
  s.drobne(() => {
    // Sznurek opina belę na krzyż
    for (const wzdluz of [true, false])
      for (let k = -1; k < 6; k++) {
        const at = (j: number, e: number): Vec => {
          const a = (j / 7) * Math.PI * 2 + 0.3
          const [u, v] = [Math.cos(a) * 0.108, Math.max(-0.062, Math.sin(a) * 0.08)]
          return wzdluz ? [x + u, y + 0.066 + v, z - e] : [x + e, y + 0.066 + v, z + u]
        }
        s.quad(at(k, -0.008), at(k, 0.008), at(k + 1, 0.008), at(k + 1, -0.008), '#b8392b')
      }
  })
}

const CZERWONY = '#c8402c'
const naBurte = (v: Vec, side: number): Vec => [v[0], v[1], v[2] * side]

/** Góralska chałupa otwarta w połowie, żeby było widać kożuchy. W okienku śpi baca, a na ścianie jest siedem kresek. */
function bacowka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4f4338', '#8a7458')
  const jasne = shade(c.body, 1.28)
  const [tyl, scianka, przod] = [-l + 0.04, -0.19, 0.5]
  const kalenica = 0.935
  const okap = {y: 0.385, z: 0.256}
  const polac = (x: number, t: number, up = 0): Vec => {
    // t = 0 na kalenicy, 1 na okapie; `up` odsuwa od połaci
    const [dy, dz] = [kalenica - okap.y, okap.z]
    const d = Math.hypot(dy, dz)
    return [x, kalenica - dy * t + (up * dz) / d, dz * t + (up * dy) / d]
  }

  // Zrąb: niski dookoła towaru, wyższy w izbie
  const r = 0.036
  for (let k = 0; k < 3; k++) {
    const h = y + r + k * 0.068
    const kolor = shade(c.body, [0.9, 1.08, 0.98][k]!)
    both(side => {
      const x1 = k < 2 ? przod + 0.03 : scianka + 0.02
      s.barrel((tyl - 0.03 + x1) / 2, h, side * 0.224, r, x1 - tyl + 0.03, kolor, {sides: 6, cap: '#e0b880'})
    })
    s.barrel(tyl + 0.03, h + 0.034, 0, r, 0.515, shade(kolor, 1.05), {along: 'z', sides: 6, cap: '#e8c48e'})
    if (k < 2) s.barrel(przod - 0.01, h + 0.034, 0, r, 0.515, shade(kolor, 1.05), {along: 'z', sides: 6, cap: '#e8c48e'})
  }
  s.box((tyl + scianka) / 2, y, 0, scianka - tyl, 0.2, 0.43, shade(c.body, 0.6))
  // Gont: rzędy deseczek, dolny brzeg odstaje i jest nierówny
  const gont = (x0: number, x1: number, ile: number, ziarno: number): void => {
    const rzedy = 6
    const w = (x1 - x0) / ile
    both(side => {
      for (let k = 0; k < rzedy; k++)
        for (let i = 0; i < ile; i++) {
          const q = hash(i, k, ziarno + side)
          const barwa = shade(c.roof, [0.84, 1, 1.14, 1.3, 0.93][q % 5]!)
          const t1 = (k + 1.1 + ((q >>> 3) & 3) * 0.05) / rzedy
          const [a, b] = [x0 + w * i, x0 + w * (i + 1) - 0.004]
          const pas = [polac(a, t1, 0.016), polac(b, t1, 0.016), polac(b, k / rzedy, 0.004), polac(a, k / rzedy, 0.004)].map(v =>
            naBurte(v, side)
          ) as [Vec, Vec, Vec, Vec]
          const czolo = [polac(a, t1, 0), polac(b, t1, 0), pas[1], pas[0]].map((v, n) => (n < 2 ? naBurte(v, side) : v)) as [
            Vec,
            Vec,
            Vec,
            Vec
          ]
          if (side < 0) {
            pas.reverse()
            czolo.reverse()
          }
          s.quad(...pas, barwa).quad(...czolo, shade(barwa, 0.7))
        }
      const pod = [polac(x0, 1.02, 0.001), polac(x1, 1.02, 0.001), polac(x1, 0, 0.001), polac(x0, 0, 0.001)].map(v => naBurte(v, side)) as [
        Vec,
        Vec,
        Vec,
        Vec
      ]
      if (side < 0) pod.reverse()
      s.quad(...pod, shade(c.roof, 0.5))
      // Spód i boczne krawędzie połaci
      const spod = [polac(x0, 0, -0.012), polac(x1, 0, -0.012), polac(x1, 1.03, -0.006), polac(x0, 1.03, -0.006)].map(v =>
        naBurte(v, side)
      ) as [Vec, Vec, Vec, Vec]
      if (side < 0) spod.reverse()
      s.quad(...spod, shade(c.body, 0.62))
      for (const [x, e] of [
        [x0, -1],
        [x1, 1]
      ] as const) {
        const b = [polac(x, 0, -0.012), polac(x, 1.03, -0.006), polac(x, 1.03, 0.014), polac(x, 0, 0.01)].map(v => naBurte(v, side)) as [
          Vec,
          Vec,
          Vec,
          Vec
        ]
        if (e * side < 0) b.reverse()
        s.quad(...b, jasne)
      }
    })
    s.box((x0 + x1) / 2, kalenica - 0.004, 0, x1 - x0 + 0.01, 0.024, 0.034, shade(c.roof, 0.75), {
      top: shade(c.roof, 1.25),
      taperZ: 0.5,
      taper: 1
    })
  }
  gont(tyl - 0.025, scianka + 0.03, 6, 11)
  gont(przod - 0.11, przod + 0.045, 3, 23)
  // Szczyty z desek, na przodzie wyrzeźbione słoneczko
  const szczyt = (x: number, e: number, kolor: string): void => {
    const f = frame([x, 0.37, 0], [e, 0, 0])
    const wys = kalenica - 0.39
    const ile = 7
    for (let i = 0; i < ile; i++) {
      const [a, b] = [-0.244 + (i * 0.488) / ile, -0.244 + ((i + 1) * 0.488) / ile]
      const h = (v: number): number => Math.max(0.004, wys * (1 - Math.abs(v) / 0.25))
      flat(
        s,
        f,
        a * b < 0
          ? [
              [a, 0],
              [b, 0],
              [b, h(b)],
              [0, wys],
              [a, h(a)]
            ]
          : [
              [a, 0],
              [b, 0],
              [b, h(b)],
              [a, h(a)]
            ],
        shade(kolor, [0.92, 1.1, 1][i % 3]!)
      )
    }
  }
  szczyt(tyl - 0.005, -1, c.body)
  szczyt(scianka + 0.012, 1, c.body)
  szczyt(przod + 0.025, 1, jasne)
  szczyt(przod - 0.095, -1, c.body)
  for (const [x, e] of [
    [przod + 0.025, 1],
    [tyl - 0.005, -1]
  ] as const)
    s.drobne(() => {
      const f = frame([x, 0.56, 0], [e, 0, 0])
      gwiazdka(s, f, 0.085, 6, CZERWONY, {wglebienie: 0.34, lift: 0.003})
      drum(s, f, 0.022, 0.008, 6, GOLD)
      slat(s, f, 0, -0.14, 0.44, 0.022, 0.012, shade(c.body, 0.75))
      slat(s, f, 0, 0.13, 0.19, 0.018, 0.012, shade(c.body, 0.75))
    })
  // Pazdury na końcach kalenicy
  for (const [x, e] of [
    [przod + 0.04, 1],
    [tyl - 0.018, -1]
  ] as const)
    s.cylinder(x - e * 0.01, kalenica, 0, 0.014, 0.032, jasne, {sides: 5, r2: 0.003})
  // W otwartej części zostały krokwie, kalenica i żerdź na kożuchy
  const ot = [scianka + 0.03, przod - 0.11] as const
  s.barrel((ot[0] + ot[1]) / 2, kalenica - 0.022, 0, 0.02, ot[1] - ot[0] + 0.02, jasne, {sides: 6})
  beam(s, [ot[0], ZERDZ, 0], [ot[1], ZERDZ, 0], 0.024, '#d9a866', 6)
  for (const x of [ot[0] + 0.19, ot[0] + 0.39])
    both(side => {
      beam(s, naBurte(polac(x, 0.02, -0.012), side), naBurte(polac(x, 1.02, -0.012), side), 0.026, shade(c.body, 1.15), 4)
      beam(s, naBurte(polac(x, 1, -0.012), side), [x, y + 0.13, side * 0.226], 0.026, shade(c.body, 0.95), 4)
    })
  both(side => beam(s, naBurte(polac(ot[0], 1, -0.012), side), naBurte(polac(ot[1], 1, -0.012), side), 0.028, jasne, 4))
  both(side => {
    // Okienko, a w nim baca, który doliczył do siedmiu
    const ox = (tyl + scianka) / 2 + side * 0.045
    const f = frame([ox, y + 0.1, side * 0.2705], [0, 0, side])
    s.box(ox, y + 0.034, side * 0.25, 0.13, 0.132, 0.04, '#3a2a20', {bottom: true})
    s.as({glow: 1}, () => pane(s, f, 0, 0, 0.118, 0.118, '#ffcf7a', 0.0005))
    rim(s, f, 0, 0, 0.112, 0.112, 0.02, 0.01, c.accent)
    s.drobne(() => baca(s, f))
    // Siedem kresek wyrytych w belkach
    s.drobne(() => {
      const g = frame([ox - side * 0.126, y + 0.1, side * 0.261], [0, 0, side])
      const kreska = '#fff3d8'
      for (let i = 0; i < 4; i++) slat(s, g, -0.03 + i * 0.011, 0.03, 0.005, 0.05, 0.002, kreska)
      beam(s, place(g, -0.04, 0.008, 0.003), place(g, 0.014, 0.052, 0.003), 0.006, kreska)
      for (let i = 0; i < 2; i++) slat(s, g, -0.018 + i * 0.011, -0.038, 0.005, 0.05, 0.002, kreska)
    })
  })
  // Dzwonek na okapie, kierpce przed progiem
  both(side => {
    const [bx, by] = [przod - 0.145, okap.y - 0.0]
    s.ruch('wahacz', bx, by, 0.3, () => {
      s.as({gloss: 0.8}, () => {
        beam(s, [bx, by + 0.012, side * 0.262], [bx, by - 0.03, side * 0.262], 0.008, '#7a2f24', 4)
        s.lathe(
          bx,
          by - 0.088,
          side * 0.262,
          [
            [0.026, 0],
            [0.02, 0.02],
            [0.017, 0.044],
            [0, 0.058]
          ],
          [GOLD, '#ffce5a', GOLD],
          7
        )
      })
      s.drobne(() => s.ico(bx, by - 0.092, side * 0.262, 0.01, '#5d4a2a'))
    })
  })
  s.drobne(() => {
    for (const z of [-0.045, 0.055]) {
      const kx = l - 0.03
      s.box(kx, y, z + 0.1, 0.045, 0.02, 0.085, '#a8703d', {top: '#5f3c22', taper: 0.86, bottom: true})
      s.cylinder(kx, y + 0.008, z + 0.145, 0.017, 0.022, '#a8703d', {sides: 6, r2: 0.006})
      wire(
        s,
        [
          [kx - 0.018, y + 0.022, z + 0.085],
          [kx + 0.018, y + 0.026, z + 0.1],
          [kx - 0.018, y + 0.03, z + 0.115]
        ],
        0.005,
        '#f4e3bd'
      )
    }
    // Ciupaga oparta o szczyt
    beam(s, [l - 0.02, y, -0.17], [przod + 0.035, 0.57, -0.1], 0.013, '#c98f4e', 5)
    s.box(przod + 0.04, 0.565, -0.088, 0.012, 0.024, 0.075, '#c4c9d1', {bottom: true})
  })
  s.marks.push({kind: 'kuchnia', at: [(tyl + scianka) / 2, 0.95, 0]})
  return s
}

/** Śpiący miś w góralskim kapeluszu, rysowany na szybie */
function baca(s: Bryla, f: Frame): void {
  const [futro, pyszczek] = ['#8a5a36', '#e0bd92']
  flat(
    s,
    f,
    [
      [-0.05, -0.056],
      [0.05, -0.056],
      [0.034, -0.024],
      [-0.034, -0.024]
    ],
    '#f4efe2',
    0.002
  )
  for (const e of [-1, 1]) flat(s, f, circle(0.011, 6, e * 0.028, 0.022), shade(futro, 0.8), 0.002)
  flat(s, f, circle(0.034, 9, 0, -0.002), futro, 0.003)
  flat(s, f, circle(0.016, 7, 0, -0.013), pyszczek, 0.004)
  flat(s, f, circle(0.006, 5, 0, -0.006), '#2a2024', 0.005)
  for (const e of [-1, 1]) pane(s, f, e * 0.014, 0.008, 0.013, 0.003, '#1d1a20', 0.005)
  // Kapelusz z kostkami i piórko
  flat(
    s,
    f,
    [
      [-0.046, 0.02],
      [0.046, 0.02],
      [0.042, 0.028],
      [-0.042, 0.028]
    ],
    '#1d1f24',
    0.006
  )
  flat(
    s,
    f,
    [
      [-0.027, 0.027],
      [0.027, 0.027],
      [0.02, 0.048],
      [-0.02, 0.048]
    ],
    '#2b2d34',
    0.005
  )
  pane(s, f, 0, 0.03, 0.052, 0.005, '#f4efe2', 0.006)
  flat(
    s,
    f,
    [
      [0.02, 0.03],
      [0.034, 0.054],
      [0.026, 0.054]
    ],
    '#d8432f',
    0.007
  )
}

const ZERDZ = 0.835

/** Kożuch na żerdzi: futrzany kołnierz i rąbek, na piersi czerwony haft */
function kozuch(s: Bryla, x: number, side: number, i: number): void {
  const c = shade(BARWY.futra[i % 3]!, 1.12)
  const futro = '#f7efdd'
  const z = side * 0.078
  const h = ZERDZ - 0.05
  beam(s, [x, ZERDZ + 0.004, side * 0.008], [x, h + 0.012, z], 0.01, '#d9a866')
  s.box(x, h - 0.205, z, 0.15, 0.205, 0.062, c, {taper: 0.78, taperZ: 0.7})
  s.box(x, h - 0.222, z, 0.162, 0.03, 0.074, futro)
  s.box(x, h - 0.012, z, 0.09, 0.03, 0.06, futro)
  for (const e of [-1, 1]) {
    beam(s, [x + e * 0.052, h - 0.018, z], [x + e * 0.095, h - 0.15, z + side * 0.006], 0.044, shade(c, 0.93), 4)
    s.box(x + e * 0.096, h - 0.168, z + side * 0.007, 0.042, 0.024, 0.042, futro)
  }
  const f = frame([x, h - 0.1, z + side * 0.029], [0, 0.05, side])
  slat(s, f, 0, 0, 0.018, 0.18, 0.006, futro)
  s.drobne(() => {
    for (const e of [-1, 1]) gwiazdka(s, {...f, o: place(f, e * 0.036, 0.02)}, 0.019, 4, CZERWONY, {lift: 0.003, wglebienie: 0.4})
  })
}

/** Najpierw bele na podłodze, potem kożuchy na żerdzi: baca liczy od dołu */
function wBacowce(s: Bryla): void {
  const bele: Vec[] = []
  for (const h of [0.2, 0.322])
    for (const x of [0.115, -0.065, 0.29]) for (const z of [-0.104, 0.104]) bele.push([x + (h > 0.3 ? 0.012 : 0), h, z])
  const wieszaki = [0.115, -0.07, 0.3].flatMap(x => [1, -1].map(side => [x, side] as const))
  const ile = bele.length + wieszaki.length
  for (const [i, [x, h, z]] of bele.entries()) s.ruch('sztuka', 0, 0, prog(i, ile), () => bela(s, x, h, z, i))
  for (const [i, [x, side]] of wieszaki.entries())
    s.ruch('sztuka', 0, 0, prog(bele.length + i, ile), () => s.as({sway: 0.02}, () => kozuch(s, x, side, i)))
}

/** Kędzierzawa wełna: pierścienie prostokąta o okrągłych rogach, w których co drugi wierzchołek wystaje */
function welna(
  s: Bryla,
  x: number,
  pierscienie: readonly (readonly [rx: number, rz: number, y: number])[],
  barwy: readonly string[],
  n = 26
): void {
  const at = (k: number, i: number): Vec => {
    const [rx, rz, y] = pierscienie[k]!
    const a = ((i + (k % 2) * 0.5) / n) * Math.PI * 2
    const [c, d] = [Math.cos(a), Math.sin(a)]
    const q = (c ** 6 + d ** 6) ** (-1 / 6)
    const los = (hash(i % n, k, 5) & 7) / 7
    const b = (i + k) % 2 ? -0.014 : 0.006 + los * 0.01
    return [x + c * q * (rx + b), y + los * 0.008 + (i % 2 ? 0.006 : -0.006), -d * Math.min(0.287, q * (rz + b))]
  }
  for (let k = 0; k < pierscienie.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const barwa = (o: number): string => barwy[hash(i, k, o) % barwy.length]!
      if (k % 2) s.tri(at(k, i), at(k, i + 1), at(k + 1, i + 1), barwa(1)).tri(at(k, i), at(k + 1, i + 1), at(k + 1, i), barwa(2))
      else s.tri(at(k, i), at(k, i + 1), at(k + 1, i), barwa(1)).tri(at(k, i + 1), at(k + 1, i + 1), at(k + 1, i), barwa(2))
    }
}

/** Baran z biletem pierwszej klasy: złote rogi, cylinder, monokl i siodło wybite czerwonym pluszem, w którym jadą kożuchy */
function baran(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#4a3f38', '#8a6f52')
  const w = [c.body, shade(c.body, 0.94), shade(c.body, 1.05), shade(c.body, 0.88)]
  const ciemny = c.accent
  const zloto = c.roof
  const plusz = '#b3303c'
  const x = -0.14
  // Wełniany kadłub z wgłębieniem na towar
  welna(
    s,
    x,
    [
      [0.44, 0.2, y + 0.005],
      [0.5, 0.245, y + 0.06],
      [0.525, 0.262, y + 0.13],
      [0.525, 0.262, y + 0.2],
      [0.515, 0.252, y + 0.265],
      [0.49, 0.236, y + 0.3]
    ],
    w
  )
  const [hx, hz] = [0.425, 0.2]
  const gora = y + 0.3
  const dno = y + 0.1
  const wyscielenie = (x0: number, z0: number, x1: number, z1: number): void =>
    void s.quad([x0, dno, z0], [x1, dno, z1], [x1, gora, z1], [x0, gora, z0], plusz)
  wyscielenie(x - hx, -hz, x + hx, -hz)
  wyscielenie(x + hx, -hz, x + hx, hz)
  wyscielenie(x + hx, hz, x - hx, hz)
  wyscielenie(x - hx, hz, x - hx, -hz)
  s.quad([x - hx, dno, hz], [x + hx, dno, hz], [x + hx, dno, -hz], [x - hx, dno, -hz], shade(plusz, 0.7))
  // Złota listwa dookoła siodła przykrywa brzeg wełny
  s.as({gloss: 0.8}, () => {
    both(side => s.box(x, gora - 0.004, side * (hz + 0.012), 2 * hx + 0.05, 0.02, 0.026, zloto, {top: shade(zloto, 1.3), bottom: true}))
    for (const e of [-1, 1])
      s.box(x + e * (hx + 0.012), gora - 0.004, 0, 0.026, 0.02, 2 * hz, zloto, {top: shade(zloto, 1.3), bottom: true})
  })
  s.drobne(() => {
    // Pikowanie pluszu
    both(side => {
      for (let i = 0; i < 6; i++) drum(s, frame([x - 0.35 + i * 0.14, y + 0.235, side * hz], [0, 0, -side]), 0.01, 0.006, 5, zloto)
    })
  })
  // Oparcie jak w wagonie pierwszej klasy, z serwetką
  const ox = x - hx - 0.01
  s.bevel(ox, gora + 0.004, 0, 0.065, 0.16, 0.36, plusz, {r: 0.025, top: shade(plusz, 1.2), edge: shade(plusz, 1.12)})
  s.drobne(() => {
    both(side => s.ico(ox, gora + 0.1, side * 0.185, 0.05, [plusz, shade(plusz, 1.15)], {squash: 1.3}))
    for (const e of [-1, 1]) pane(s, frame([ox + e * 0.033, gora + 0.1, 0], [e, 0, 0]), 0, 0, 0.17, 0.09, '#fffaf0', 0.002)
    s.box(ox, gora + 0.162, 0, 0.05, 0.005, 0.17, '#fffaf0')
  })
  // Czaprak z jedynką
  both(side => {
    const z = (h: number): number => side * (h > 0.29 ? 0.252 : 0.2825)
    const pas = (a: number, h0: number, h1: number, kolor: string, up = 0): void => {
      const q: [Vec, Vec, Vec, Vec] = [
        [x - a, y + h0, z(h0) + side * up],
        [x + a, y + h0, z(h0) + side * up],
        [x + a, y + h1, z(h1) + side * up],
        [x - a, y + h1, z(h1) + side * up]
      ]
      if (side < 0) q.reverse()
      s.quad(...q, kolor)
    }
    pas(0.19, 0.05, 0.25, ciemny)
    pas(0.19, 0.25, 0.3, shade(ciemny, 1.25))
    s.drobne(() => {
      pas(0.19, 0.05, 0.066, zloto, 0.003)
      for (let i = 0; i < 10; i++) {
        const fx = x - 0.18 + i * 0.04
        beam(s, [fx, y + 0.052, side * 0.283], [fx, y + 0.028, side * 0.283], 0.01, zloto)
      }
    })
    const f = frame([x, y + 0.155, side * 0.2825], [0, 0, side])
    s.as({gloss: 0.7}, () => {
      flat(
        s,
        f,
        [
          [-0.016, -0.055],
          [0.016, -0.055],
          [0.016, 0.06],
          [0, 0.06],
          [-0.016, 0.046]
        ],
        zloto,
        0.004
      )
      flat(
        s,
        f,
        [
          [-0.016, 0.046],
          [-0.036, 0.03],
          [-0.036, 0.014],
          [-0.016, 0.026]
        ],
        zloto,
        0.004
      )
      pane(s, f, 0, -0.062, 0.07, 0.018, zloto, 0.004)
    })
    s.drobne(() => {
      for (const e of [-1, 1]) gwiazdka(s, {...f, o: place(f, e * 0.11, 0)}, 0.03, 5, zloto, {lift: 0.004})
    })
  })
  // Nogi podwinięte pod siebie, ze złotymi racicami
  both(side => {
    for (const [a, b] of [
      [0.28, 0.5],
      [-0.5, -0.33]
    ] as const) {
      s.box((a + b) / 2, y, side * 0.155, b - a, 0.062, 0.07, ciemny, {top: shade(ciemny, 1.25), taperZ: 0.75, taper: 0.96})
      const k = b + 0.012
      s.drobne(() => {
        for (const e of [-1, 1]) s.box(k, y, side * 0.155 + e * 0.018, 0.05, 0.05, 0.03, zloto, {taper: 0.8})
      })
    }
  })
  s.ico(x - 0.545, y + 0.2, 0, 0.07, w, {jag: 0.16, seed: 3})
  // Pierś i szyja z wełny
  s.ico(0.4, y + 0.21, 0, 0.17, w, {detail: 1, jag: 0.12, seed: 9})
  s.ico(0.46, y + 0.36, 0, 0.115, w, {jag: 0.14, seed: 2})
  glowa(s, ciemny, w, zloto)
  // Bilet pierwszej klasy w zębach
  s.drobne(() => {
    const t = frame([0.715, 0.497, 0.03], [0.15, 0.25, 1], [0.2, 1, 0])
    for (const e of [1, -1]) {
      const g = e > 0 ? t : {...t, r: t.r.map(v => -v) as unknown as Vec, n: t.n.map(v => -v) as unknown as Vec}
      pane(s, g, 0, -0.012, 0.03, 0.056, '#ffd98a', 0.001)
      pane(s, g, 0, 0.002, 0.018, 0.006, '#b3303c', 0.002)
    }
  })
  return s
}

function glowa(s: Bryla, ciemny: string, w: readonly string[], zloto: string): void {
  const jasniejszy = shade(ciemny, 1.3)
  // Pysk: od potylicy do nosa
  waz(
    s,
    [
      [[0.47, 0.645, 0], 0.07, 0.075],
      [[0.535, 0.635, 0], 0.092, 0.1],
      [[0.6, 0.6, 0], 0.08, 0.085],
      [[0.665, 0.553, 0], 0.056, 0.056],
      [[0.705, 0.525, 0], 0.05, 0.046],
      [[0.72, 0.514, 0], 0.03, 0.028]
    ],
    [jasniejszy, jasniejszy, ciemny, ciemny, shade(ciemny, 0.8)],
    8,
    Math.PI / 8
  )
  // Grzywka z loków
  for (const [a, b, d, r, i] of [
    [0.52, 0.725, 0, 0.066, 1],
    [0.555, 0.715, 0.045, 0.042, 2],
    [0.555, 0.715, -0.045, 0.042, 4]
  ] as const)
    s.ico(a, b, d, r, w, {jag: 0.16, seed: i})
  s.drobne(() => {
    both(side => {
      drum(s, frame([0.708, 0.535, side * 0.026], [0.7, 0.4, side * 0.6]), 0.009, 0.004, 5, '#16181d')
      wire(
        s,
        [
          [0.712, 0.505, side * 0.03],
          [0.68, 0.508, side * 0.05],
          [0.65, 0.535, side * 0.062]
        ],
        0.006,
        '#16181d'
      )
    })
  })
  both(side => {
    // Uszy
    waz(
      s,
      [
        [[0.505, 0.655, side * 0.07], 0.018, 0.026],
        [[0.49, 0.64, side * 0.13], 0.014, 0.034],
        [[0.478, 0.615, side * 0.175], 0.006, 0.01]
      ],
      [jasniejszy, ciemny],
      5
    )
    // Oko w monoklu po prawej, a po lewej na wpół śpiące, bo już prawie policzył cały peron
    const f = frame([0.578, 0.645, side * 0.078], [0.42, 0.25, side])
    oko(s, f, 0.033, [side * 0.35, 0])
    s.as({gloss: 0.9}, () => {
      if (side > 0) {
        for (let i = 0; i < 10; i++) {
          const p = (k: number, q: number, up: number): Vec =>
            place(f, Math.cos((k / 5) * Math.PI) * q, Math.sin((k / 5) * Math.PI) * q, up)
          s.quad(p(i, 0.05, 0.004), p(i + 1, 0.05, 0.004), p(i + 1, 0.046, 0.022), p(i, 0.046, 0.022), zloto)
          s.quad(p(i, 0.046, 0.022), p(i + 1, 0.046, 0.022), p(i + 1, 0.036, 0.018), p(i, 0.036, 0.018), shade(zloto, 1.4))
        }
        s.drobne(() => {
          const g = {...f, o: place(f, -0.018, 0.018, 0.019)}
          flat(
            s,
            g,
            [
              [-0.012, -0.012],
              [-0.004, -0.012],
              [0.014, 0.01],
              [0.004, 0.012]
            ],
            '#e8fbff'
          )
          const k = place(f, 0, -0.048, 0.01)
          for (let i = 0; i < 6; i++) {
            const at = (t: number): Vec => [k[0] - t * 0.13, k[1] - Math.sin(t * Math.PI * 0.62) * 0.15, k[2] + t * 0.05]
            beam(s, at(i / 6), at((i + 1) / 6), 0.007, zloto)
          }
        })
      } else {
        const g = {...f, o: place(f, 0, 0, 0.0125)}
        flat(
          s,
          g,
          [
            [-0.034, -0.002],
            [0.034, -0.002],
            [0.028, 0.022],
            [0, 0.034],
            [-0.028, 0.022]
          ],
          shade(ciemny, 1.8),
          0.004
        )
      }
    })
    s.drobne(() => wire(s, [place(f, -0.034, 0.054, 0.006), place(f, 0, 0.066, 0.008), place(f, 0.034, 0.056, 0.006)], 0.013, w[0]!, 4))
    // Róg skręcony jak muszla, z karbami
    const n = 11
    const spirala = Array.from({length: n + 1}, (_, i) => {
      const t = i / n
      const a = 1.35 + t * 1.42 * Math.PI * 2
      const q = 0.118 * (1 - 0.66 * t)
      const gruby = (0.04 - t * 0.03) * (i % 2 ? 0.86 : 1.04)
      return [[0.468 + Math.cos(a) * q, 0.64 + Math.sin(a) * q, side * (0.085 + t * 0.14)], gruby, gruby] as const
    })
    s.as({gloss: 0.6}, () => waz(s, spirala, [zloto, shade(zloto, 1.22)], 5))
  })
  // Cylinder przekrzywiony na grzywce
  const h = frame([0.515, 0.782, 0], [-0.16, 1, 0.1], [1, 0, 0])
  s.as({gloss: 0.6}, () => {
    turned(
      s,
      h,
      [
        [0, -0.004],
        [0.083, 0],
        [0.083, 0.01],
        [0.05, 0.012],
        [0.056, 0.115],
        [0, 0.117]
      ],
      9,
      ['#16181d', '#3a3440', '#3a3440', '#2b2632', '#4a4352']
    )
    s.drobne(() =>
      turned(
        s,
        h,
        [
          [0.0535, 0.014],
          [0.0545, 0.036]
        ],
        9,
        ['#b3303c']
      )
    )
  })
  // Muszka
  s.drobne(() => {
    for (const e of [-1, 1]) {
      const m = frame([0.583, 0.475, 0], [1, -0.1, 0])
      flat(
        s,
        m,
        e > 0
          ? [
              [0.008, -0.01],
              [0.062, -0.034],
              [0.062, 0.034],
              [0.008, 0.01]
            ]
          : [
              [-0.062, -0.034],
              [-0.008, -0.01],
              [-0.008, 0.01],
              [-0.062, 0.034]
            ],
        '#b3303c',
        0.012
      )
      beam(s, [0.57, 0.475, e * 0.01], [0.578, 0.475, e * 0.06], 0.034, '#8f2530', 4)
    }
    s.ico(0.595, 0.475, 0, 0.018, '#d8505c')
  })
}

/** Kożuchy w siodle: dwie warstwy po osiem i trzy na wierzchu */
function wSiodle(s: Bryla): void {
  const miejsca: Vec[] = []
  const rzad = [-0.03, -0.25, 0.19, -0.47]
  for (const h of [0.292, 0.414]) for (const x of rzad) for (const z of [-0.1, 0.1]) miejsca.push([x + (h > 0.4 ? 0.01 : 0), h, z])
  for (const x of [-0.14, 0.08, -0.36]) miejsca.push([x, 0.532, 0])
  for (const [i, [x, h, z]] of miejsca.entries()) s.ruch('sztuka', 0, 0, prog(i, miejsca.length), () => bela(s, x, h, z, i))
}

export const FUTRA: Projekty = {
  'towarowy-bacowka': {model: bacowka, towar: wBacowce},
  'towarowy-baran': {model: baran, towar: wSiodle}
}
