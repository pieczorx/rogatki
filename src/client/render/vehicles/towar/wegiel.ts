import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import type {Part} from '../livery.ts'
import {beam, both, drum, flat, frame, GOLD, IRON, ladder, pane, place, rim, slat, STEEL, wire} from '../parts.ts'
import {lina, naczynie, nity, obrecz, owal, palak, podwozie, tarcza} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Ocynkowane wiadro na węgiel: dziobek, drewniany uchwyt na pałąku, szufelka i kapcie dziadka */
function wiadro(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#8d939d')
  const jasne = shade(c.body, 1.3)
  s.as({gloss: 0.75}, () => {
    naczynie(
      s,
      [
        [0.33, 0.165, y],
        [0.36, 0.185, y + 0.1],
        [0.405, 0.215, y + 0.25],
        [0.43, 0.235, y + 0.34]
      ],
      [shade(c.body, 0.92), c.body, jasne],
      {n: 18, brzeg: shade(c.body, 1.6), srodek: '#3a3e46'}
    )
    obrecz(s, [0.325, 0.16, y - 0.004], 0.03, 0.012, shade(c.body, 0.8), {n: 18})
    obrecz(s, [0.428, 0.233, y + 0.322], 0.026, 0.01, jasne, {n: 18})
    // Dziobek, z którego sypie się do pieca
    const dziob: Vec[] = [
      [0.4, y + 0.2, 0.075],
      [0.4, y + 0.2, -0.075],
      [0.525, y + 0.37, -0.06],
      [0.525, y + 0.37, 0.06]
    ]
    s.quad(dziob[0]!, dziob[1]!, dziob[2]!, dziob[3]!, jasne).quad(dziob[1]!, dziob[0]!, dziob[3]!, dziob[2]!, '#3a3e46')
    both(side => {
      const bok: Vec[] = [
        [0.4, y + 0.2, side * 0.075],
        [0.525, y + 0.37, side * 0.06],
        [0.41, y + 0.345, side * 0.1]
      ]
      const [a, b, d] = side > 0 ? bok : bok.toReversed()
      s.tri(a!, b!, d!, c.body).tri(d!, b!, a!, '#3a3e46')
    })
  })
  // Czerwony pas i kratka z blachy falistej
  s.as({gloss: 0.5}, () => obrecz(s, [0.372, 0.193, y + 0.135], 0.07, 0.008, c.accent, {n: 18}))
  s.drobne(() => {
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) / 18) * Math.PI * 2
      const at = (x: number, z: number, h: number): Vec => [Math.cos(a) * x, y + h, -Math.sin(a) * z]
      beam(s, at(0.338, 0.17, 0.03), at(0.366, 0.19, 0.125), 0.012, jasne)
      beam(s, at(0.398, 0.212, 0.215), at(0.424, 0.232, 0.315), 0.012, jasne)
    }
  })
  // Pałąk z uchwytem wytartym od noszenia
  for (const e of [1, -1]) {
    s.box(e * 0.436, y + 0.285, 0, 0.022, 0.075, 0.06, shade(c.body, 0.7), {bottom: true})
    s.barrel(e * 0.446, y + 0.325, 0, 0.018, 0.07, IRON, {along: 'z', sides: 7, cap: STEEL})
  }
  palak(s, [-0.446, y + 0.325, 0], [0.446, y + 0.325, 0], 0.33, 0.011, '#5b6069', {n: 12})
  s.as({gloss: 0.4}, () => {
    s.barrel(0, y + 0.655, 0, 0.026, 0.2, '#b87a3a', {sides: 8, cap: '#8a5a2c'})
    for (const x of [-0.07, 0, 0.07]) s.barrel(x, y + 0.655, 0, 0.029, 0.012, '#d79a52', {sides: 8})
  })
  // Szufelka zahaczona o brzeg
  both(side => {
    beam(s, [side * -0.3, y + 0.3, side * 0.245], [side * 0.02, y + 0.075, side * 0.225], 0.018, '#b87a3a', 5)
    beam(s, [side * -0.335, y + 0.325, side * 0.247], [side * -0.3, y + 0.3, side * 0.245], 0.024, c.accent, 5)
    const f = frame([side * 0.075, y + 0.038, side * 0.222], [0, 0.12, side], [-0.82 * side, 0.57, 0])
    s.as({gloss: 0.8}, () => {
      pane(s, f, 0, 0, 0.11, 0.14, '#4c515b', 0)
      rim(s, f, 0, 0, 0.09, 0.12, 0.012, 0.018, '#6d737e')
    })
  })
  // Kapcie w kratkę czekają z przodu
  s.drobne(() => {
    for (const z of [-0.12, 0.13]) {
      const x = -l + 0.085
      owal(
        s,
        [
          [0.05, 0.026, y],
          [0.056, 0.032, y + 0.008],
          [0.05, 0.028, y + 0.012]
        ],
        ['#3a2c22', '#c99a5b'],
        {x, z, n: 8}
      )
      s.ico(x - 0.018, y + 0.022, z, 0.032, ['#a83c2c', '#c9553a', '#3a5f8a'], {squash: 0.8, flat: 0.5})
      s.ico(x - 0.02, y + 0.05, z, 0.012, '#fff3d8')
    }
  })
  return s
}

/** Piec kaflowy: na ławie leży węgiel, za drzwiczkami świeci żarówka, a na wieży śpi kot */
function kopciuch(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a3a30', '#8a6a48')
  const jasny = shade(c.body, 1.22)
  const ciemny = shade(c.body, 0.72)
  const lawa = {x0: -l + 0.03, x1: 0.26, h: 0.35}
  const sx = (lawa.x0 + lawa.x1) / 2
  const hx = (lawa.x1 - lawa.x0) / 2
  s.as({gloss: 0.9}, () => {
    // Ława, a w niej skrzynia na węgiel
    naczynie(
      s,
      [
        [hx, 0.225, y],
        [hx, 0.225, y + lawa.h]
      ],
      c.body,
      {x: sx, kanty: true, gruba: 0.03, srodek: '#3a2c26', brzeg: c.accent}
    )
    // Wieża z gzymsem
    const w = (0.26 + l - 0.02) / 2
    const ww = l - 0.02 - 0.26
    s.box(w, y, 0, ww, 0.57, 0.45, c.body, {top: jasny})
    for (const [h, out, wys] of [
      [0.545, 0.014, 0.028],
      [0.573, 0.026, 0.02],
      [0.593, 0.01, 0.022]
    ] as const)
      s.box(w, y + h, 0, ww + out * 2 - 0.02, wys, 0.45 + out * 2, h > 0.57 && h < 0.59 ? c.accent : jasny, {
        bottom: true,
        top: shade(jasny, 1.1)
      })
    // Kafle: wypukły środek, fuga w cieniu
    both(side => {
      const kafel = (x: number, h: number, a: number, b: number, i: number): void => {
        const f = frame([x, y + h, side * 0.225], [0, 0, side])
        pane(s, f, 0, 0, a, b, ciemny, 0.0015)
        const k = [1, 1.1, 0.93][i % 3]!
        rim(s, f, 0, 0, a - 0.034, b - 0.034, 0.014, 0.012, shade(jasny, k))
        pane(s, f, 0, 0, a - 0.034, b - 0.034, shade(c.body, k), 0.004)
        s.drobne(() => drum(s, {...f, o: place(f, 0, 0, 0.004)}, 0.017, 0.006, 6, c.accent, shade(c.accent, 1.2)))
      }
      const ile = 5
      const a = (2 * hx) / ile
      for (let i = 0; i < ile; i++)
        for (const [j, h] of [0.085, 0.255].entries()) if (i !== 2 || j) kafel(lawa.x0 + a * (i + 0.5), h, a, 0.168, i + j)
      for (const [j, h] of [0.45].entries()) for (const e of [-1, 1]) kafel(w + (e * ww) / 4, h + 0.015, ww / 2, 0.15, j + e + 1)
      // Żeliwne drzwiczki, za którymi się żarzy
      const d = frame([w, y + 0.2, side * 0.225], [0, 0, side])
      pane(s, d, 0, 0, 0.25, 0.32, '#23252b', 0.003)
      rim(s, d, 0, 0.055, 0.17, 0.14, 0.022, 0.02, '#3a3d45')
      s.as({neon: 0.85}, () => pane(s, d, 0, 0.055, 0.17, 0.14, '#ff7a1c', 0.006))
      for (const k of [-0.055, -0.018, 0.018, 0.055]) slat(s, d, k, 0.055, 0.012, 0.14, 0.014, '#2b2d34')
      rim(s, d, 0, -0.095, 0.17, 0.06, 0.016, 0.014, '#3a3d45')
      s.as({neon: 0.5}, () => pane(s, d, 0, -0.095, 0.15, 0.014, '#ffb03a', 0.008))
      s.drobne(() => {
        slat(s, d, 0.1, 0.055, 0.02, 0.05, 0.034, GOLD)
        nity(s, d, [-0.11, 0.145], [0.11, 0.145], 5, 0.007, '#6d737e')
        nity(s, d, [-0.11, -0.145], [0.11, -0.145], 5, 0.007, '#6d737e')
      })
      // Popielnik pod ławą
      const o = frame([sx, y + 0.085, side * 0.225], [0, 0, side])
      pane(s, o, 0, 0, a * 0.96, 0.15, '#23252b', 0.002)
      for (const b of [-0.045, -0.015, 0.015, 0.045]) slat(s, o, 0, b, a * 0.8, 0.014, 0.012, '#4c515b')
    })
    // Nóżki
    for (const x of [lawa.x0 + 0.04, lawa.x1 - 0.04, l - 0.07])
      both(side => s.bevel(x, y - 0.012, side * 0.222, 0.06, 0.035, 0.04, c.accent, {r: 0.01}))
  })
  // Rura z kolankiem i daszkiem
  s.as({gloss: 0.5}, () => {
    const rura = '#4a4e57'
    s.cylinder(l - 0.1, y + 0.61, -0.1, 0.045, 0.1, rura, {sides: 9})
    for (const h of [0.63, 0.69]) s.cylinder(l - 0.1, y + h, -0.1, 0.052, 0.012, shade(rura, 1.4), {sides: 9})
    s.cylinder(l - 0.1, y + 0.72, -0.1, 0.075, 0.035, c.roof, {sides: 9, r2: 0.012, top: c.roof})
    s.drobne(() => {
      for (const e of [0, 1, 2]) {
        const a = (e / 3) * Math.PI * 2
        beam(
          s,
          [l - 0.1 + Math.cos(a) * 0.04, y + 0.7, -0.1 + Math.sin(a) * 0.04],
          [l - 0.1 + Math.cos(a) * 0.05, y + 0.73, -0.1 + Math.sin(a) * 0.05],
          0.008,
          IRON
        )
      }
    })
  })
  s.marks.push({kind: 'kuchnia', at: [l - 0.1, y + 0.77, -0.1]})
  kot(s, 0.4, y + 0.615, 0.06)
  // Pogrzebacz wisi na rogu ławy
  s.drobne(() =>
    both(side => {
      const x = lawa.x1 - 0.012
      beam(s, [x, y + 0.33, side * 0.245], [x, y + 0.07, side * 0.245], 0.01, '#6d737e', 4)
      wire(
        s,
        [
          [x, y + 0.07, side * 0.245],
          [x - 0.03, y + 0.055, side * 0.245],
          [x - 0.03, y + 0.08, side * 0.245]
        ],
        0.01,
        '#6d737e',
        4
      )
      s.box(x, y + 0.325, side * 0.245, 0.02, 0.04, 0.02, c.accent, {bottom: true})
    })
  )
  return s
}

/** Kot zwinięty w kłębek: na ciepłym piecu zawsze jakiś śpi */
function kot(s: Bryla, x: number, y: number, z: number): void {
  const [rudy, jasny] = ['#e08a3a', '#f4b46a']
  owal(
    s,
    [
      [0.07, 0.06, y],
      [0.085, 0.072, y + 0.025],
      [0.065, 0.054, y + 0.055],
      [0, 0, y + 0.068]
    ],
    [rudy, jasny, rudy],
    {x, z, n: 10}
  )
  s.ico(x + 0.062, y + 0.045, z + 0.035, 0.036, [rudy, jasny], {squash: 0.85})
  for (const e of [-0.016, 0.018]) s.cylinder(x + 0.06 + e, y + 0.068, z + 0.033, 0.012, 0.022, rudy, {sides: 4, r2: 0})
  s.drobne(() => {
    lina(s, [x - 0.07, y + 0.012, z + 0.03], [x + 0.05, y + 0.016, z + 0.085], -0.004, 0.02, jasny, 4)
    for (const e of [-0.012, 0.012]) s.box(x + 0.072 + e, y + 0.045, z + 0.066, 0.01, 0.003, 0.004, '#3a2c26')
  })
}

/** Hałda jedzie na wakacje: pod kopalnianą wieżą góra węgla, parasol plażowy i dmuchane koło */
function halda(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#2f333b', '#565c66')
  const [x0, x1] = [-l + 0.02, 0.36]
  const sx = (x0 + x1) / 2
  const hx = (x1 - x0) / 2
  s.as({gloss: 0.45}, () => {
    naczynie(
      s,
      [
        [hx - 0.09, 0.15, y],
        [hx - 0.05, 0.215, y + 0.1],
        [hx, 0.235, y + 0.33]
      ],
      [shade(c.body, 0.8), c.body],
      {x: sx, kanty: true, gruba: 0.022, srodek: '#2b2f36', brzeg: c.accent}
    )
    // Brzeg w żółto-czarne pasy
    both(side => {
      const f = frame([sx, y + 0.3, side * 0.2345], [0, 0.08, side])
      const ile = 12
      const a = (2 * hx) / ile
      for (let i = 0; i < ile; i++)
        flat(
          s,
          f,
          [
            [-hx + a * i, -0.03],
            [-hx + a * (i + 1), -0.03],
            [-hx + a * (i + 1) + (i < ile - 1 ? 0.02 : 0), 0.03],
            [-hx + a * i + (i ? 0.02 : 0), 0.03]
          ],
          i % 2 ? '#23252b' : c.accent,
          0.006
        )
      for (const k of [-0.75, -0.25, 0.25, 0.75]) {
        beam(s, [sx + k * hx * 0.9, y + 0.01, side * 0.17], [sx + k * hx * 0.96, y + 0.1, side * 0.226], 0.03, shade(c.body, 1.25), 4)
        beam(s, [sx + k * hx * 0.96, y + 0.1, side * 0.226], [sx + k * hx, y + 0.27, side * 0.244], 0.03, shade(c.body, 1.25), 4)
      }
      s.drobne(() => nity(s, {...f, o: [sx, y + 0.1, side * 0.229]}, [-hx + 0.09, 0], [hx - 0.09, 0], 14, 0.008, '#8d97a5'))
    })
  })
  // Wieża szybowa: dwa zastrzały, krata i koła, które kręcą się w drodze
  const wieza = c.roof
  const [wx, wy] = [0.53, y + 0.57]
  s.as({gloss: 0.4}, () => {
    both(side => {
      const z = side * 0.17
      beam(s, [0.44, y, z], [0.5, wy, side * 0.1], 0.03, wieza, 4)
      beam(s, [0.62, y, z], [0.56, wy, side * 0.1], 0.03, wieza, 4)
      beam(s, [l - 0.02, y, z], [0.57, wy - 0.05, side * 0.1], 0.026, shade(wieza, 1.15), 4)
      s.drobne(() => {
        for (const [a, b] of [
          [0, 0.2],
          [0.2, 0.4],
          [0.4, 0.55]
        ] as const) {
          const at = (h: number, e: number): Vec => [0.53 + e * (0.09 - h * 0.1), y + h, side * (0.17 - h * 0.117)]
          beam(s, at(a, -1), at(b, 1), 0.014, shade(wieza, 1.3), 4)
          beam(s, at(a, 1), at(b, -1), 0.014, shade(wieza, 1.3), 4)
          beam(s, at(b, -1), at(b, 1), 0.014, shade(wieza, 1.3), 4)
        }
      })
    })
    s.box(wx, wy, 0, 0.2, 0.02, 0.26, shade(wieza, 0.8), {bottom: true, top: shade(wieza, 1.3)})
    // Budynek nadszybia u stóp wieży
    s.box(wx, y, 0, 0.16, 0.13, 0.24, '#b5563c', {top: '#8a3f2c'})
    s.drobne(() => both(side => pane(s, frame([wx, y + 0.07, side * 0.12], [0, 0, side]), 0, 0, 0.09, 0.05, '#ffe29a', 0.002, 1)))
  })
  for (const [z, w] of [
    [0.055, 1],
    [-0.055, -1]
  ] as const)
    s.ruch('korba', wx, wy + 0.1, w * 2, () =>
      s.as({gloss: 0.6}, () => {
        const f = frame([wx, wy + 0.1, z], [0, 0, 1])
        const b = frame([wx, wy + 0.1, z], [0, 0, -1])
        for (const g of [f, b]) {
          // Obręcz i szprychy
          const ile = 12
          for (let i = 0; i < ile; i++) {
            const at = (k: number, q: number, up: number): Vec => {
              const a = (k / ile) * Math.PI * 2
              return place(g, Math.cos(a) * q, Math.sin(a) * q, up)
            }
            s.quad(at(i, 0.075, 0.01), at(i, 0.095, 0.01), at(i + 1, 0.095, 0.01), at(i + 1, 0.075, 0.01), c.accent)
            if (g === f)
              s.quad(at(i, 0.095, -0.01), at(i + 1, 0.095, -0.01), at(i + 1, 0.095, 0.01), at(i, 0.095, 0.01), shade(c.accent, 0.75))
          }
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI
            pane(
              s,
              {...g, r: [Math.cos(a) * g.r[0], Math.sin(a), 0], u: [-Math.sin(a) * g.r[0], Math.cos(a), 0]},
              0,
              0,
              0.16,
              0.012,
              shade(c.accent, 1.1),
              0.004
            )
          }
          drum(s, g, 0.02, 0.014, 7, IRON, STEEL)
        }
      })
    )
  s.drobne(() => both(side => beam(s, [wx - 0.095, wy + 0.1, side * 0.055], [0.37, y + 0.34, side * 0.055], 0.008, '#23252b', 4)))
  // Parasol w biało-czerwone pasy, wbity w brzeg skrzyni
  const [px, pz] = [-0.44, -0.1]
  beam(s, [px, y + 0.02, pz], [px, y + 0.66, pz], 0.016, '#f4f1e8', 5)
  s.as({gloss: 0.3, sway: 0.02}, () => {
    const n = 10
    const at = (i: number, r: number, h: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return [px + Math.cos(a) * r, y + h, pz + 0.02 - Math.sin(a) * r * 0.92]
    }
    for (let i = 0; i < n; i++) {
      const k = i % 2 ? '#f7f5ee' : '#e0453a'
      s.quad(at(i, 0.2, 0.58), at(i + 1, 0.2, 0.58), at(i + 1, 0.12, 0.66), at(i, 0.12, 0.66), k)
      s.tri(at(i, 0.12, 0.66), at(i + 1, 0.12, 0.66), [px, y + 0.69, pz + 0.02], k)
      s.quad(at(i + 1, 0.2, 0.58), at(i, 0.2, 0.58), at(i, 0.12, 0.645), at(i + 1, 0.12, 0.645), shade(k, 0.7))
    }
    s.ico(px, y + 0.695, pz + 0.02, 0.014, c.accent)
  })
  // Dmuchane koło na burcie
  both(side => {
    const f = frame([side * 0.05 + sx, y + 0.16, side * 0.245], [0, 0, side])
    const n = 12
    const at = (i: number, q: number, up: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return place(f, Math.cos(a) * q, Math.sin(a) * q, up)
    }
    s.as({gloss: 0.8}, () => {
      for (let i = 0; i < n; i++) {
        const k = i % 4 < 2 ? '#f7f5ee' : '#2f9fd0'
        s.quad(at(i, 0.1, 0), at(i + 1, 0.1, 0), at(i + 1, 0.085, 0.026), at(i, 0.085, 0.026), k)
        s.quad(at(i, 0.085, 0.026), at(i + 1, 0.085, 0.026), at(i + 1, 0.06, 0.026), at(i, 0.06, 0.026), shade(k, 1.05))
        s.quad(at(i, 0.06, 0.026), at(i + 1, 0.06, 0.026), at(i + 1, 0.045, 0), at(i, 0.045, 0), shade(k, 0.85))
      }
    })
  })
  ladder(s, x1 - 0.05, y, y + 0.33, 0.252, 0.256, '#c4c9d1', 0.05)
  tarcza(s, l - 0.03, y + 0.05, 0, 0.03, 0.3, 8, '#8d97a5', '#c4c9d1')
  return s
}

export const WEGIEL: Projekty = {
  'towarowy-wiadro': {model: wiadro, loze: [{x: 0, half: 0.4, z: 0.208, dno: 0.2, brzeg: 0.525, gora: 0.62, owal: true}]},
  'towarowy-kopciuch': {model: kopciuch, loze: [{x: -0.1875, half: 0.415, z: 0.192, dno: 0.2, brzeg: 0.535, gora: 0.62}]},
  'towarowy-halda': {model: halda, loze: [{x: -0.1775, half: 0.51, z: 0.21, dno: 0.2, brzeg: 0.52, gora: 0.7, czub: 0.2}]}
}
