import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import type {Part} from '../livery.ts'
import {beam, blacha, both, circle, drum, flat, type Frame, frame, IRON, ladder, pane, place, STEEL, wire} from '../parts.ts'
import {owal, podwozie, przegroda} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Kolumna z rowkami: gwiazda w przekroju, lekko zwężona, z głowicą; `cala` = false zostawia utrącony kikut */
function kolumna(s: Bryla, x: number, y: number, z: number, h: number, kolor: string, cala = true): void {
  const n = 8
  const r = 0.037
  const trzon = cala ? h - 0.036 : h
  const at = (i: number, k: number): Vec => {
    const a = ((i + 0.5) / (2 * n)) * Math.PI * 2
    const skos = cala || !k ? 0 : ((hash(i % (2 * n), 17) & 15) / 15) * 0.03
    const q = (i % 2 ? r : r * 0.8) * (1 - 0.15 * k)
    return [x + Math.cos(a) * q, y + trzon * k - skos, z - Math.sin(a) * q]
  }
  for (let i = 0; i < 2 * n; i++) s.quad(at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), i % 2 ? shade(kolor, 0.84) : shade(kolor, 1.05))
  if (!cala) {
    for (let i = 0; i < 2 * n; i++) s.tri(at(i, 1), at(i + 1, 1), [x, y + trzon - 0.02, z], shade(kolor, 0.95))
    return
  }
  s.lathe(
    x,
    y + trzon,
    z,
    [
      [0.03, 0],
      [0.046, 0.02]
    ],
    shade(kolor, 1.08),
    8
  )
  s.box(x, y + trzon + 0.02, z, 0.1, 0.016, 0.098, kolor, {bottom: true, top: shade(kolor, 1.1)})
}

/** Grecka świątynia na trzech stopniach: dach urwał tunel, więc z góry widać bloki, a na utrąconej kolumnie siedzi sowa */
function partenon(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6d6558', '#8a8172')
  const kamien = c.body
  const jasny = shade(kamien, 1.08)
  const [X, Z] = [l - 0.06, 0.238]
  const podloga = y + 0.066
  s.as({gloss: 0.35}, () => {
    for (const i of [0, 1, 2])
      s.box(0, y + i * 0.022, 0, 2 * (l - 0.004 - i * 0.012), 0.022, 2 * (0.288 - i * 0.006), shade(kamien, 0.84 + i * 0.05), {
        top: shade(kamien, 0.96 + i * 0.03)
      })
    // Posadzka w romby, żeby jasne bloki od niej odstawały
    s.box(0, podloga, 0, 2 * X - 0.06, 0.004, 0.4, '#7c5a48', {top: '#a8705a'})
    s.drobne(() => {
      const g = frame([0, podloga + 0.004, 0], [0, 1, 0], [0, 0, -1])
      for (let i = 0; i < 7; i++)
        for (const b of [-0.1, 0.1]) flat(s, g, circle(0.07, 4, (i - 3) * 0.155, b), i % 2 ? '#d8b48c' : '#8a4a3a', 0.001)
    })
    const ile = 6
    const h = 0.4
    both(side => {
      for (let i = 0; i < ile; i++) {
        const x = (-X + (2 * X * i) / (ile - 1)) * side
        if (i === 4) {
          kolumna(s, x, podloga, side * Z, 0.235, kamien, false)
          sowa(s, x, podloga + 0.21, side * Z, side)
        } else kolumna(s, x, podloga, side * Z, h, kamien)
      }
    })
    // Belkowanie dookoła: gzyms, fryz i złoty wzór
    const b0 = podloga + h
    both(side => {
      s.box(0, b0, side * Z, 2 * X + 0.084, 0.058, 0.082, kamien, {bottom: true, top: jasny})
      s.box(0, b0 + 0.058, side * Z, 2 * X + 0.11, 0.016, 0.1, jasny, {bottom: true, top: shade(kamien, 1.14)})
      const f = frame([0, b0 + 0.029, side * (Z + 0.041)], [0, 0, side])
      s.drobne(() => {
        for (let i = 0; i < 17; i++) {
          const a = (i - 8) * 0.07
          // Meander z trzech kresek
          pane(s, f, a, -0.004, 0.01, 0.034, c.accent, 0.0015)
          pane(s, f, a + 0.02, 0.0085, 0.032, 0.009, c.accent, 0.0015)
          pane(s, f, a + 0.032, -0.001, 0.009, 0.02, c.accent, 0.0015)
        }
      })
    })
    for (const e of [1, -1]) {
      s.box(e * X, b0, 0, 0.082, 0.058, 2 * Z - 0.08, kamien, {bottom: true, top: jasny})
      s.box(e * X, b0 + 0.058, 0, 0.1, 0.016, 2 * Z - 0.1, jasny, {bottom: true, top: shade(kamien, 1.14)})
    }
    const t0 = b0 + 0.074
    fronton(s, X, t0, kamien, c.accent)
    // Po drugim frontonie został ułomek
    przegroda(
      s,
      -X,
      0.07,
      [
        [0.28, t0],
        [-0.03, t0],
        [0.02, t0 + 0.05],
        [0.0, t0 + 0.085],
        [0.07, t0 + 0.075],
        [0.09, t0 + 0.095],
        [0.28, t0 + 0.012]
      ],
      shade(kamien, 0.94),
      jasny
    )
    resztkaDachu(s, X, t0, c.roof)
  })
  return s
}

/** Trójkątny szczyt ze złotym kołem ze szprychami: patron kolejarzy */
function fronton(s: Bryla, x: number, y: number, kamien: string, zloto: string): void {
  const [z, h] = [0.285, 0.15]
  przegroda(
    s,
    x,
    0.07,
    [
      [z, y],
      [-z, y],
      [-z, y + 0.012],
      [0, y + h],
      [z, y + 0.012]
    ],
    shade(kamien, 0.9),
    shade(kamien, 1.1)
  )
  for (const e of [1, -1]) {
    // Gzymsy na skosach wystają przed pole
    for (const k of [1, -1])
      beam(s, [x + e * 0.036, y + 0.014, k * (z - 0.012)], [x + e * 0.036, y + h - 0.006, 0], 0.026, shade(kamien, 1.1), 4)
    const f = frame([x + e * 0.035, y + 0.058, 0], [e, 0, 0])
    s.as({gloss: 0.9}, () => {
      drum(s, f, 0.044, 0.01, 10, shade(zloto, 0.8), zloto)
      flat(s, f, circle(0.033, 10), shade(kamien, 0.8), 0.011)
      for (const a of [0, 1, 2]) {
        const k = (a / 3) * Math.PI
        pane(
          s,
          {...f, r: [0, Math.sin(k), f.r[2] * Math.cos(k)], u: [0, Math.cos(k), -f.r[2] * Math.sin(k)]},
          0,
          0,
          0.07,
          0.009,
          zloto,
          0.012
        )
      }
    })
  }
}

/** Parę rzędów dachówek trzyma się jeszcze szczytu, a dalej sam poszarpany brzeg */
function resztkaDachu(s: Bryla, x: number, y: number, kolor: string): void {
  const [z, h] = [0.285, 0.152]
  const rzedy = 5
  both(side => {
    for (let i = 0; i < rzedy; i++) {
      const [t0, t1] = [i / rzedy, (i + 1) / rzedy]
      const dl = 0.17 + ((hash(i, side + 4) & 15) / 15) * 0.13
      const at = (t: number, dx: number, up: number): Vec => [x + 0.05 - dx, y + 0.016 + h * t + up, side * z * (1 - t)]
      const k = i % 2 ? '#c9674a' : '#b55640'
      const [a, b, g, d] = [at(t0, 0, 0.014), at(t0, dl, 0.014), at(t1, dl - 0.03, 0.006), at(t1, 0, 0.006)]
      const [a2, b2, g2, d2] = [at(t0, 0, 0), at(t0, dl, 0), at(t1, dl - 0.03, -0.008), at(t1, 0, -0.008)]
      if (side > 0)
        s.quad(b, a, d, g, k)
          .quad(a2, b2, g2, d2, shade(k, 0.6))
          .quad(b2, a2, a, b, shade(k, 1.25))
          .quad(g2, b2, b, g, shade(k, 0.8))
          .quad(a2, d2, d, a, shade(k, 1.1))
      else
        s.quad(a, b, g, d, k)
          .quad(b2, a2, d2, g2, shade(k, 0.6))
          .quad(a2, b2, b, a, shade(k, 1.25))
          .quad(b2, g2, g, b, shade(k, 0.8))
          .quad(d2, a2, a, d, shade(k, 1.1))
    }
  })
  s.box(x - 0.045, y + h + 0.012, 0, 0.19, 0.018, 0.034, kolor, {bottom: true})
}

/** Sowa patrzy na burtę i niczemu się nie dziwi */
function sowa(s: Bryla, x: number, y: number, z: number, side: number): void {
  const [pioro, brzuch] = ['#8a6a4a', '#e0c9a4']
  s.as({gloss: 0}, () => {
    s.ico(x, y + 0.045, z, 0.044, [pioro, shade(pioro, 1.15), shade(pioro, 0.9)], {squash: 1.2, flat: 0.85})
    s.ico(x, y + 0.1, z, 0.038, [pioro, shade(pioro, 1.12)], {squash: 0.85})
    const f = frame([x, y + 0.102, z + side * 0.034], [0, 0.1, side])
    for (const e of [-1, 1]) {
      s.cylinder(x + e * 0.022, y + 0.12, z, 0.011, 0.03, pioro, {sides: 4, r2: 0})
      drum(s, {...f, o: place(f, e * 0.016, 0)}, 0.017, 0.006, 7, '#c9a24a', '#fff3c9')
      flat(s, f, circle(0.008, 6, e * 0.014, 0), '#16181d', 0.0075)
    }
    flat(
      s,
      f,
      [
        [-0.006, -0.006],
        [0, -0.022],
        [0.006, -0.006]
      ],
      '#e8a13a',
      0.009
    )
    s.drobne(() => flat(s, frame([x, y + 0.045, z + side * 0.041], [0, 0, side]), circle(0.024, 7), brzuch, 0.003))
  })
}

/** Rusztowanie dookoła filozofa: broda gotowa, loki gotowe, tylko nos jest jeszcze kostką z narysowanym kształtem */
function rzezbiarz(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.body, 0.62), '#8f8678')
  pomnik(s, 0.405, y, c.roof)
  const [x0, x1, Z] = [0.125, l - 0.03, 0.258]
  const rura = c.body
  const jasna = shade(rura, 1.3)
  s.as({gloss: 0.55}, () => {
    for (const x of [x0, x1])
      both(side => {
        beam(s, [x, y, side * Z], [x, y + 0.7, side * Z], 0.022, rura, 6)
        s.box(x, y, side * (Z - 0.006), 0.05, 0.012, 0.05, IRON)
        for (const h of [0.2, 0.46]) s.drobne(() => s.cylinder(x, y + h - 0.016, side * Z, 0.018, 0.032, c.accent, {sides: 6}))
      })
    both(side => {
      for (const h of [0.2, 0.46]) beam(s, [x0 - 0.02, y + h, side * (Z + 0.006)], [x1 + 0.02, y + h, side * (Z + 0.006)], 0.017, jasna, 5)
      beam(s, [side > 0 ? x0 : x1, y + 0.02, side * (Z + 0.012)], [side > 0 ? x1 : x0, y + 0.2, side * (Z + 0.012)], 0.013, rura, 4)
    })
    for (const x of [x0, x1])
      for (const h of [0.2, x > x0 ? 0.33 : 0.46, 0.64]) beam(s, [x, y + h, Z + 0.015], [x, y + h, -Z - 0.015], 0.017, jasna, 5)
  })
  // Pomosty z desek: z przodu na wysokości nosa, z tyłu na narzędzia
  for (const [x, h, e] of [
    [x1 - 0.045, 0.338, 1],
    [x0 + 0.045, 0.468, -1]
  ] as const)
    for (const k of [-0.026, 0.026]) {
      const d = shade(c.accent, k * e > 0 ? 1 : 0.88)
      s.box(x + k, y + h, k * 0.3, 0.048, 0.014, 0.53, d, {bottom: true, top: shade(d, 1.15)})
    }
  narzedzia(s, x1 - 0.045, y + 0.352, x0 + 0.045, y + 0.482)
  ladder(s, x0 - 0.04, y, y + 0.48, 0.27, 0.27, '#d9b27a', 0.05)
  // Czapki z gazety wiszą na słupkach
  s.as({gloss: 0}, () => {
    const h = y + 0.685
    blacha(
      s,
      [
        [x0 - 0.085, h],
        [x0 + 0.085, h],
        [x0 + 0.07, h + 0.036],
        [x0 + 0.03, h + 0.04],
        [x0, h + 0.088],
        [x0 - 0.03, h + 0.04],
        [x0 - 0.07, h + 0.036]
      ],
      Z + 0.022,
      0.044,
      '#efece2',
      '#cfccc0',
      true
    )
    s.drobne(() =>
      both(side => {
        const f = frame([x0, h + 0.018, side * (Z + 0.022)], [0, 0, side])
        for (const k of [-0.009, 0, 0.009]) pane(s, f, 0, k, 0.11, 0.0035, '#8a8d94', 0.0015)
      })
    )
  }) // Kłonice, między którymi stoją bloki
  s.as({gloss: 0.5}, () => {
    for (const x of [-l + 0.06, -0.36, 0.0])
      both(side => {
        s.box(x, y, side * 0.235, 0.034, 0.2, 0.026, rura, {top: jasna, taper: 0.8})
        s.drobne(() => s.box(x, y + 0.13, side * 0.236, 0.036, 0.022, 0.03, c.accent, {bottom: true}))
      })
  })
  return s
}

/** Popiersie brodatego filozofa na cokole, patrzy do przodu */
function pomnik(s: Bryla, x: number, y: number, marmur: string): void {
  // Biel w słońcu gubi kształt, więc twarz, włosy i toga mają osobne szarości
  const skora = shade(marmur, 0.92)
  const jasny = shade(marmur, 0.98)
  const cien = shade(marmur, 0.78)
  const loki = [shade(marmur, 0.74), shade(marmur, 0.82), shade(marmur, 0.68)]
  s.as({gloss: 0.4}, () => {
    s.bevel(x - 0.01, y, 0, 0.38, 0.05, 0.42, shade(marmur, 0.6), {r: 0.012, top: shade(marmur, 0.7)})
    owal(
      s,
      [
        [0.13, 0.16, y + 0.05],
        [0.155, 0.205, y + 0.115],
        [0.145, 0.2, y + 0.18],
        [0.09, 0.115, y + 0.235],
        [0.076, 0.076, y + 0.25],
        [0.072, 0.07, y + 0.33]
      ],
      [cien, shade(marmur, 0.86), skora, skora, cien],
      {x: x - 0.01, n: 12}
    )
    // Toga przerzucona przez ramię
    for (const [i, k] of [0, 0.034, 0.068].entries())
      wire(
        s,
        [
          [x + 0.12 - i * 0.012, y + 0.085 + k, 0.13],
          [x + 0.15 - i * 0.008, y + 0.135 + k * 0.9, 0.01 + k * 0.4],
          [x + 0.07 - i * 0.008, y + 0.212 + k * 0.3, -0.1 + k * 0.6]
        ],
        0.032,
        i % 2 ? shade(marmur, 0.68) : cien
      )
    owal(
      s,
      [
        [0.085, 0.08, y + 0.315],
        [0.13, 0.108, y + 0.38],
        [0.138, 0.116, y + 0.47],
        [0.136, 0.115, y + 0.55],
        [0.112, 0.096, y + 0.61],
        [0.055, 0.05, y + 0.648],
        [0, 0, y + 0.655]
      ],
      [cien, skora, jasny, jasny, cien, cien],
      {x, n: 12, obrot: Math.PI / 12}
    )
    // Loki dookoła głowy i kręcona broda
    for (const [i, [a, h, r]] of (
      [
        [2.15, 0.56, 0.058],
        [3.14, 0.56, 0.06],
        [4.13, 0.56, 0.058],
        [2.55, 0.455, 0.054],
        [3.73, 0.455, 0.054],
        [1.35, 0.6, 0.05],
        [4.93, 0.6, 0.05],
        [0.66, 0.622, 0.046],
        [-0.66, 0.622, 0.046],
        [0, 0.632, 0.042]
      ] as const
    ).entries())
      s.ico(x + Math.cos(a) * 0.116, y + h, -Math.sin(a) * 0.1, r, loki, {seed: i, squash: 0.9})
    for (const [i, [dx, h, dz, r]] of (
      [
        [0.11, 0.37, 0.05, 0.048],
        [0.11, 0.37, -0.05, 0.048],
        [0.125, 0.31, 0, 0.054],
        [0.045, 0.365, 0.094, 0.046],
        [0.045, 0.365, -0.094, 0.046]
      ] as const
    ).entries())
      s.ico(x + dx, y + h, dz, r, loki, {seed: 20 + i, squash: 1.1})
    // Uszy, brwi i oczy bez źrenic
    const f = frame([x + 0.131, y + 0.505, 0], [1, 0, 0])
    both(side => {
      s.ico(x - 0.012, y + 0.48, side * 0.118, 0.028, [skora, cien], {squash: 1.35})
      s.box(x + 0.13, y + 0.532, side * 0.054, 0.046, 0.022, 0.076, cien, {bottom: true})
      flat(s, f, circle(0.027, 7, side * 0.054, 0), shade(marmur, 0.45), 0.004)
      s.ico(x + 0.134, y + 0.505, side * 0.054, 0.02, '#ffffff')
      // Wąsy
      beam(s, [x + 0.15, y + 0.412, side * 0.006], [x + 0.138, y + 0.39, side * 0.075], 0.03, loki[2]!, 4)
    })
    // Nos: surowa kostka z ołówkiem narysowanym nosem na obu bokach, a w niej dłuto
    const [nx, ny, w, h, d] = [x + 0.168, y + 0.418, 0.095, 0.105, 0.07]
    s.as({gloss: 0.1}, () => s.box(nx, ny, 0, w, h, d, '#a59ba8', {top: '#c4bcc9', bottom: true}))
    s.drobne(() =>
      both(side => {
        const g = frame([nx, ny + h / 2, side * (d / 2)], [0, 0, side])
        const profil: [number, number][] = [
          [-0.032, 0.042],
          [0.002, 0.008],
          [0.034, -0.02],
          [0.026, -0.038],
          [-0.032, -0.036]
        ]
        for (let i = 1; i < profil.length; i++)
          kreska(s, g, [profil[i - 1]![0] * side, profil[i - 1]![1]], [profil[i]![0] * side, profil[i]![1]], 0.008, '#d8322a')
      })
    )
    beam(s, [nx + 0.012, ny + h - 0.01, 0], [nx + 0.032, ny + h + 0.055, 0], 0.016, STEEL, 5)
    beam(s, [nx + 0.03, ny + h + 0.048, 0], [nx + 0.052, ny + h + 0.12, 0], 0.03, '#e8a13a', 6)
    golab(s, x - 0.03, y + 0.668, 0.012)
  }) // Odłamki pod cokołem
  s.drobne(() => {
    for (let i = 0; i < 6; i++) {
      const h = hash(i, 55)
      s.ico(x - 0.24 + (h & 63) / 130, y + 0.006, (i % 2 ? 1 : -1) * (0.222 + ((h >>> 6) & 7) / 500), 0.014, [marmur, shade(marmur, 0.8)], {
        seed: i,
        jag: 0.3,
        flat: 0.4
      })
    }
  })
}

function kreska(s: Bryla, f: Frame, a: readonly [number, number], b: readonly [number, number], t: number, kolor: string): void {
  const dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [u, v] = [(-(b[1] - a[1]) / dl) * (t / 2), ((b[0] - a[0]) / dl) * (t / 2)]
  flat(
    s,
    f,
    [
      [a[0] - u, a[1] - v],
      [b[0] - u, b[1] - v],
      [b[0] + u, b[1] + v],
      [a[0] + u, a[1] + v]
    ],
    kolor,
    0.0015
  )
}

/** Gołąb: na pomniku był, zanim pomnik skończono */
function golab(s: Bryla, x: number, y: number, z: number): void {
  const szary = '#7d8796'
  s.as({gloss: 0.2}, () => {
    s.ico(x, y + 0.03, z, 0.036, [szary, shade(szary, 1.15)], {squash: 0.75})
    s.box(x - 0.045, y + 0.028, z, 0.05, 0.012, 0.03, shade(szary, 0.75), {bottom: true})
    s.ico(x + 0.028, y + 0.062, z, 0.018, ['#4f7f74', '#5f6b8a'])
    s.drobne(() => {
      s.box(x + 0.048, y + 0.058, z, 0.016, 0.006, 0.006, '#e8a13a', {bottom: true})
      for (const e of [1, -1]) {
        s.box(x + 0.036, y + 0.064, z + e * 0.014, 0.006, 0.006, 0.004, '#16181d')
        beam(s, [x, y + 0.008, z + e * 0.01], [x, y - 0.014, z + e * 0.01], 0.005, '#d8645a')
      }
    })
  })
}

/** Zapasowe dłuta na przednim pomoście, pobijak i wiadro z wodą na tylnym */
function narzedzia(s: Bryla, przod: number, nisko: number, tyl: number, wysoko: number): void {
  s.as({gloss: 0.7}, () => {
    s.drobne(() =>
      both(side => {
        beam(s, [przod - 0.01, nisko + 0.01, side * 0.1], [przod + 0.008, nisko + 0.01, side * 0.17], 0.016, STEEL, 5)
        beam(s, [przod + 0.006, nisko + 0.013, side * 0.162], [przod + 0.022, nisko + 0.013, side * 0.225], 0.026, '#3f6fa8', 6)
      })
    )
    s.cylinder(tyl, wysoko, 0.12, 0.046, 0.075, '#b87a3a', {sides: 8, r2: 0.056, top: '#d79a52'})
    beam(s, [tyl, wysoko + 0.07, 0.12], [tyl, wysoko + 0.17, 0.12], 0.024, '#d79a52', 6)
    s.cylinder(tyl, wysoko, -0.13, 0.04, 0.075, '#8d97a5', {sides: 8, r2: 0.05, top: '#8fc6d6'})
  })
}
export const MARMUR: Projekty = {
  'towarowy-partenon': {model: partenon, loze: [{x: 0, half: 0.5, z: 0.2, dno: 0.256, gora: 0.66}]},
  'towarowy-rzezbiarz': {model: rzezbiarz, loze: [{x: -0.32, half: 0.4, z: 0.208, dno: 0.187, gora: 0.72}]}
}
