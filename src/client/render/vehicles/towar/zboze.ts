import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, GOLD, IRON, pane, place, rim, slat, turned} from '../parts.ts'
import {
  belka,
  gwiazdka,
  lina,
  listek,
  naczynie,
  nity,
  obrecz,
  oko,
  palak,
  type Pierscien,
  plyta,
  pochyla,
  podwozie,
  type Punkt,
  wstega
} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Naczynie o owalnym przekroju: punkt na ściance pod kątem `a`, na ułamku `t` wysokości między pierścieniami, wysunięty o `out` */
const naScianie =
  (x: number, pierscienie: readonly Pierscien[]) =>
  (a: number, t: number, out = 0): Vec => {
    const k = Math.min(pierscienie.length - 2, Math.max(0, Math.floor(t * (pierscienie.length - 1))))
    const u = t * (pierscienie.length - 1) - k
    const [p, q] = [pierscienie[k]!, pierscienie[k + 1]!]
    const mix = (i: 0 | 1 | 2): number => p[i] + (q[i] - p[i]) * u
    return [x + Math.cos(a) * (mix(0) + out), mix(2), -Math.sin(a) * (mix(1) + out)]
  }

/** Kąt `i`-tego z `n` kawałków obwodu */
const krok = (i: number, n: number): number => (i / n) * Math.PI * 2

/** Kłos na końcu słomki: od `a` w stronę `d` */
function klos(s: Bryla, a: Vec, d: Vec, long: number, kolor: string): void {
  const f = frame(a, d, [0.3, 0.1, 0.9])
  turned(
    s,
    f,
    [
      [0.006, 0],
      [long * 0.19, long * 0.35],
      [0, long]
    ],
    4,
    [kolor, shade(kolor, 1.18)]
  )
  s.drobne(() => beam(s, place(f, 0, 0, long * 0.5), place(f, long * 0.2, 0, long * 1.35), 0.005, shade(kolor, 1.3)))
}

/** Wiklinowy kosz: uszy, ściereczka w kratkę, sierp na burcie, snop z makami i mysz, która liczy na swoje */
function zniwa(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#4a3d33', '#8a6a48')
  const x = 0.065
  const pierscienie: readonly Pierscien[] = [
    [0.335, 0.165, y],
    [0.395, 0.215, y + 0.16],
    [0.43, 0.24, y + 0.33]
  ]
  const at = naScianie(x, pierscienie)

  s.as({gloss: 0.15}, () => {
    const n = 16
    naczynie(s, pierscienie, shade(c.body, 0.62), {
      x,
      n,
      gruba: 0.02,
      srodek: shade(c.body, 0.72),
      brzeg: shade(c.body, 1.2),
      dno: shade(c.body, 0.5)
    })
    // Splot: witka raz idzie przed prętem, raz za nim
    const rzedy = 6
    for (let k = 0; k < rzedy; k++)
      for (let i = k % 2; i < n; i += 2) {
        const [t0, t1] = [(k + 0.06) / (rzedy + 0.15), (k + 0.94) / (rzedy + 0.15)]
        const [a, b] = [krok(i - 0.12, n), krok(i + 1.12, n)]
        const m = (a + b) / 2
        const kol = shade(c.body, 0.94 + (hash(i, k) % 5) * 0.06)
        s.quad(at(a, t0), at(m, t0, 0.017), at(m, t1, 0.017), at(a, t1), kol).quad(
          at(m, t0, 0.017),
          at(b, t0),
          at(b, t1),
          at(m, t1, 0.017),
          shade(kol, 0.94)
        )
        s.tri(at(a, t1), at(m, t1, 0.017), at(b, t1), shade(kol, 1.25))
      }
    // Warkocz na brzegu i gruba stopa
    obrecz(s, [0.425, 0.237, y + 0.315], 0.036, 0.018, c.body, {x, n})
    obrecz(s, [0.335, 0.166, y - 0.002], 0.03, 0.02, shade(c.body, 0.85), {x, n: 12})
    s.drobne(() => {
      for (let i = 0; i < 20; i++) {
        const [a, b] = [krok(i, 20), krok(i + 0.4, 20)]
        beam(s, at(a, 0.98, 0.014), [at(b, 1, 0)[0], y + 0.345, at(b, 1, 0)[2]], 0.014, c.roof)
      }
    })
    // Uszy
    both(side => {
      const [a, b]: Vec[] = [
        [x - 0.13, y + 0.33, side * 0.228],
        [x + 0.13, y + 0.33, side * 0.228]
      ]
      palak(s, a!, b!, 0.15, 0.017, c.body, {n: 7, sides: 4})
      s.drobne(() => {
        for (const t of [0.35, 0.65]) {
          const q = (1 - Math.cos(Math.PI * t)) / 2
          s.ico(x - 0.13 + 0.26 * q, y + 0.33 + 0.15 * Math.sin(Math.PI * t), side * 0.228, 0.021, c.roof)
        }
      })
    })
  })
  both(side => {
    sciereczka(s, at, side, y, c.accent)
    sierp(s, x - 0.235, y + 0.2, side, c.accent)
  })
  snop(s, -0.44, y, 0, c.accent)
  mysz(s, x + 0.418, y + 0.35, 0.045)
  return s
}

/** Ściereczka przewieszona przez brzeg kosza */
function sciereczka(s: Bryla, at: (a: number, t: number, out?: number) => Vec, side: number, y: number, kolor: string): void {
  const [od, kratek] = [0.66, 5]
  // Od środka kosza przez brzeg i w dół po burcie
  const linia = (a: number): Vec[] => [
    at(a, 0.84, -0.042),
    [at(a, 1, -0.03)[0], y + 0.36, at(a, 1, -0.03)[2]],
    [at(a, 1, 0.014)[0], y + 0.362, at(a, 1, 0.014)[2]],
    at(a, 0.95, 0.028),
    at(a, 0.74, 0.027),
    at(a, 0.53, 0.03)
  ]
  s.as({gloss: 0.05, sway: 0.015}, () => {
    for (let i = 0; i < kratek; i++) {
      const [a, b] = [linia(side * (od + i * 0.115)), linia(side * (od + (i + 1) * 0.115))]
      for (let k = 0; k < a.length - 1; k++) {
        const kol = i % 2 && k % 2 ? kolor : i % 2 || k % 2 ? shade(kolor, 1.55) : '#fbf6ea'
        const q = [a[k]!, a[k + 1]!, b[k + 1]!, b[k]!] as const
        if (side > 0) s.quad(q[0], q[1], q[2], q[3], kol)
        else s.quad(q[3], q[2], q[1], q[0], kol)
      }
      // Ząbki na dole
      const [g, h] = [a.at(-1)!, b.at(-1)!]
      const czubek: Vec = [(g[0] + h[0]) / 2, g[1] - 0.022, (g[2] + h[2]) / 2]
      if (side > 0) s.tri(g, czubek, h, kolor)
      else s.tri(h, czubek, g, kolor)
    }
  })
}

/** Sierp zawieszony na burcie */
function sierp(s: Bryla, x: number, y: number, side: number, kolor: string): void {
  const f = frame([x, y, side * 0.246], [0, 0.06, side])
  const luk = Array.from({length: 7}, (_, i): Punkt => {
    const a = -0.5 + i * 0.6
    return [side * (0.0 + Math.cos(a) * 0.082), -0.03 + Math.sin(a) * 0.082]
  })
  s.as({gloss: 0.95}, () => plyta(s, f, wstega(luk, 0.03, 0.006), 0.008, '#c4ccd4', {brzeg: '#f2f6fa'}))
  s.as({gloss: 0.4}, () => {
    const [a, b] = [luk[0]!, [side * 0.03, -0.15] as Punkt]
    belka(s, place(f, a[0], a[1], 0.004), place(f, b[0], b[1], 0.004), 0.02, 0.022, '#8a5a30', {gora: f.n})
    s.drobne(() => {
      drum(s, {...f, o: place(f, a[0], a[1], 0.002)}, 0.017, 0.014, 6, GOLD)
      belka(s, place(f, 0.03 * side, -0.15, 0.004), place(f, 0.018 * side, -0.166, 0.004), 0.026, 0.028, kolor, {gora: f.n})
    })
  })
}

/** Snop przewiązany wstążką, a w nim dwa maki i chaber */
function snop(s: Bryla, x: number, y: number, z: number, wstazka: string): void {
  const [zloto, slona] = ['#e8b83a', '#dcae4a']
  s.as({gloss: 0.05}, () => {
    s.lathe(
      x,
      y,
      z,
      [
        [0.1, 0],
        [0.066, 0.13],
        [0.052, 0.22],
        [0.07, 0.31],
        [0.1, 0.4],
        [0, 0.42]
      ],
      [shade(slona, 0.82), slona, shade(slona, 1.1), shade(slona, 1.18), shade(slona, 0.9)],
      8
    )
    s.as({sway: 0.03}, () => {
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4
        const r = i < 3 ? 0.028 : i < 8 ? 0.065 : 0.096
        const poch = r * 2.6
        klos(
          s,
          [x + Math.cos(a) * r, y + 0.385 - r * 0.25, z + Math.sin(a) * r],
          [Math.cos(a) * poch, 1, Math.sin(a) * poch],
          0.14 + (hash(i, 3) % 4) * 0.008,
          i % 3 ? zloto : '#f4cf5c'
        )
      }
      s.drobne(() => {
        for (const [dx, dz, kol, n] of [
          [0.05, 0.085, '#e0352b', 5],
          [-0.03, -0.1, '#e0352b', 5],
          [0.085, -0.05, '#3f6fd0', 8]
        ] as const) {
          const f = frame([x + dx, y + 0.47, z + dz], [dx * 6, 0.9, dz * 6])
          beam(s, [x + dx * 0.6, y + 0.36, z + dz * 0.6], f.o, 0.007, '#6f9a3a')
          gwiazdka(s, f, 0.036, n, kol, {wglebienie: 0.6})
          drum(s, f, 0.012, 0.01, 5, '#2a1d18')
        }
      })
    })
  })
  s.as({gloss: 0.5}, () => {
    s.cylinder(x, y + 0.195, z, 0.066, 0.05, wstazka, {sides: 8, r2: 0.065})
    const kokarda = (side: number): void => {
      const f = frame([x, y + 0.22, z + side * 0.062], [0, 0, side])
      for (const e of [1, -1]) {
        plyta(
          s,
          f,
          [
            [0, 0],
            [e * 0.05, 0.03],
            [e * 0.056, -0.018]
          ],
          0.014,
          shade(wstazka, 1.15)
        )
        plyta(
          s,
          f,
          [
            [0, 0],
            [e * 0.034, -0.085],
            [e * 0.012, -0.08]
          ],
          0.008,
          wstazka
        )
      }
      drum(s, f, 0.014, 0.022, 6, shade(wstazka, 0.8))
    }
    s.drobne(() => both(kokarda))
  })
}

/** Mysz na brzegu kosza z kłosem w łapkach */
function mysz(s: Bryla, x: number, y: number, z: number): void {
  const [futro, jasne] = ['#a58a72', '#c4aa90']
  s.as({gloss: 0.05}, () => {
    s.ico(x - 0.012, y + 0.03, z, 0.045, [futro, jasne, futro], {squash: 1.05, seed: 3})
    s.ico(x + 0.012, y + 0.086, z, 0.033, [futro, jasne], {seed: 5})
    for (const e of [1, -1]) {
      const f = frame([x - 0.002, y + 0.118, z + e * 0.028], [0.9, 0.15, e * 0.3])
      drum(s, f, 0.022, 0.008, 6, futro, '#eba9a0')
      s.drobne(() => drum(s, {...f, n: [-f.n[0], -f.n[1], -f.n[2]], r: [-f.r[0], -f.r[1], -f.r[2]]}, 0.022, 0.002, 6, futro))
    }
    s.drobne(() => {
      s.ico(x + 0.046, y + 0.08, z, 0.009, '#e0707a')
      for (const e of [1, -1]) s.box(x + 0.034, y + 0.09, z + e * 0.016, 0.008, 0.01, 0.007, '#16181d')
      lina(s, [x - 0.05, y + 0.012, z], [x - 0.085, y - 0.06, z + 0.07], 0.03, 0.01, '#eba9a0', 4)
    })
    beam(s, [x + 0.05, y + 0.01, z + 0.01], [x + 0.03, y + 0.07, z + 0.045], 0.008, '#dcae4a')
    klos(s, [x + 0.03, y + 0.07, z + 0.045], [-0.3, 0.8, 0.5], 0.085, '#f0c95a')
  })
}

/** Drewniany koźlak, któremu w drodze kręcą się skrzydła; przed nim lej na ziarno, a chorągiewka wie swoje o wietrze */
function wiatrak(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a3d33', '#7f9a54')
  const jasny = shade(c.body, 1.22)
  const [x, pol] = [-0.4, 0.17]
  const [y0, y1] = [0.285, 0.655]
  s.as({gloss: 0.15}, () => {
    // Kozioł: cztery zastrzały i słup, na którym obraca się cały młyn
    s.cylinder(x, y, 0, 0.055, 0.11, c.roof, {sides: 8})
    for (const a of [1, -1])
      for (const b of [1, -1]) belka(s, [x + a * 0.19, y + 0.012, b * 0.17], [x + a * 0.035, y + 0.1, b * 0.03], 0.034, 0.034, c.roof)
    s.box(x, y0 - 0.02, 0, 0.37, 0.026, 2 * pol + 0.03, c.roof, {bottom: true, top: shade(c.roof, 1.3)})
    s.box(x, y0, 0, 0.34, y1 - y0, 2 * pol, c.body, {taper: 0.9})
    // Deski pionowo, każda w innym odcieniu
    both(side => {
      const f = pochyla(x, [y0, pol], [y1, pol * 0.9], side)
      for (let i = 0; i < 6; i++)
        slat(s, f, -0.129 + i * 0.0516, 0, 0.046, y1 - y0 - 0.01, 0.008, shade(c.body, 0.9 + ((i * 7) % 5) * 0.08))
      // Okienko z kwiatkami pod skrzydłami
      s.drobne(() => {
        const g = {...f, o: place(f, side * 0.07, -0.1, 0.008)}
        rim(s, g, 0, 0, 0.055, 0.06, 0.012, 0.012, c.accent)
        pane(s, g, 0, 0, 0.055, 0.06, '#ffe29a', 0.002, 1)
        slat(s, g, 0, 0, 0.007, 0.06, 0.006, c.accent)
        slat(s, g, 0, -0.045, 0.08, 0.02, 0.022, '#8a5a30')
        for (const k of [-0.025, 0, 0.025]) s.ico(...place(g, k, -0.03, 0.014), 0.012, k ? '#e0352b' : '#ffd23a')
      })
    })
  })
  dachWiatraka(s, x, y1, c.roof)
  // Schodki do drzwi z tyłu
  s.as({gloss: 0.1}, () => {
    const f = frame([x - 0.166, y0 + 0.13, 0], [-1, 0.1, 0])
    rim(s, f, 0, 0, 0.12, 0.22, 0.014, 0.014, c.accent)
    pane(s, f, 0, 0, 0.12, 0.22, shade(c.roof, 1.25), 0.003)
    s.drobne(() => {
      for (const k of [-0.03, 0, 0.03]) pane(s, f, k, 0, 0.004, 0.22, shade(c.roof, 0.7), 0.004)
      drum(s, {...f, o: place(f, 0.04, -0.01, 0.004)}, 0.01, 0.014, 6, GOLD)
    })
    both(side => belka(s, [-l + 0.02, y + 0.015, side * 0.075], [x - 0.17, y0 + 0.02, side * 0.075], 0.02, 0.026, c.roof))
    for (let i = 0; i < 3; i++) s.box(-l + 0.045 + i * 0.03, y + 0.03 + i * 0.03, 0, 0.034, 0.012, 0.15, jasny, {bottom: true})
  })
  skrzydla(s, x, 0.6, c.roof, c.accent)
  lej(s, p)
  return s
}

/** Dach z gontu, złamany w połowie, z chorągiewką na szczycie */
function dachWiatraka(s: Bryla, x: number, y: number, kolor: string): void {
  const polac: readonly Punkt[] = [
    [0.205, -0.03],
    [0.15, 0.085],
    [0, 0.165]
  ]
  const z = 0.19
  s.as({gloss: 0.1}, () => {
    for (const e of [1, -1]) {
      for (let i = 0; i < 2; i++) {
        const [a, b] = [polac[i]!, polac[i + 1]!]
        // Dwa rzędy gontu na połać, wyższy zachodzi na niższy
        for (let k = 0; k < 2; k++) {
          const q = (t: number): Punkt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
          const [u, v] = [q(k / 2), q((k + 1) / 2)]
          const kol = shade(kolor, 1 + ((i * 2 + k) % 3) * 0.14)
          const nx = (b[1] - a[1]) * 0.07
          const pkt = (w: Punkt, zz: number, up: number): Vec => [x + e * (w[0] + nx * up), y + w[1] + 0.008 * up, zz]
          const r: Vec[] = [pkt(u, z, 1), pkt(u, -z, 1), pkt(v, -z, 0), pkt(v, z, 0)]
          const [r0, r1, r2, r3] = e > 0 ? r : r.toReversed()
          s.quad(r0!, r1!, r2!, r3!, kol)
          const o: Vec[] = [pkt(u, z, 0), pkt(u, -z, 0), pkt(u, -z, 1), pkt(u, z, 1)]
          const [o0, o1, o2, o3] = e > 0 ? o : o.toReversed()
          s.quad(o0!, o1!, o2!, o3!, shade(kolor, 0.7))
        }
      }
    }
    // Szczyty
    both(side => {
      const f = frame([x, y, side * (z - 0.022)], [0, 0, side])
      plyta(
        s,
        f,
        [
          ...polac,
          ...polac
            .slice(0, 2)
            .map(([a, b]): Punkt => [-a, b])
            .reverse()
        ],
        0.02,
        shade(kolor, 1.4),
        {brzeg: shade(kolor, 0.7)}
      )
    })
    s.box(x, y + 0.158, 0, 0.03, 0.016, 2 * z + 0.02, shade(kolor, 1.5), {bottom: true})
  })
  // Chorągiewka pokazuje odwrotnie niż wiatr
  beam(s, [x, y + 0.17, 0], [x, y + 0.295, 0], 0.01, GOLD, 4)
  s.as({sway: 0.1}, () =>
    listek(
      s,
      [
        [x, y + 0.225, 0],
        [x + 0.13, y + 0.245, 0.02],
        [x + 0.1, y + 0.258, 0.01],
        [x + 0.135, y + 0.28, 0.02],
        [x, y + 0.29, 0]
      ],
      '#d8432f'
    )
  )
}

/** Cztery skrzydła z płótnem na kratownicy, takie same po obu stronach jednej osi */
function skrzydla(s: Bryla, x: number, y: number, drewno: string, plotno: string): void {
  s.ruch('korba', x, y, 2, () =>
    s.as({gloss: 0.15}, () => {
      s.barrel(x, y, 0, 0.022, 0.55, IRON, {along: 'z', sides: 6})
      both(side => {
        const f = frame([x, y, side * 0.245], [0, 0, side])
        drum(s, f, 0.045, 0.03, 8, shade(drewno, 0.8), GOLD)
        for (let i = 0; i < 4; i++) {
          const a = side * ((i / 4) * Math.PI * 2 + 0.95)
          const zero = {...f, o: [0, 0, 0] as Vec}
          const g: Frame = {o: f.o, n: f.n, r: place(zero, Math.cos(a), Math.sin(a)), u: place(zero, -Math.sin(a), Math.cos(a))}
          belka(s, place(g, 0.02, 0, 0.014), place(g, 0.342, 0, 0.014), 0.016, 0.018, drewno, {gora: f.n})
          const [u0, u1] = [0.085, 0.33]
          const [v0, v1] = [0.008, 0.1]
          const rog = (u: number, v: number, up: number): Vec => place(g, u, side * v, up)
          const q = [rog(u0, v0, 0.012), rog(u1, v0, 0.012), rog(u1, v1, 0.02), rog(u0, v1, 0.02)]
          const [q0, q1, q2, q3] = side > 0 ? q : q.toReversed()
          s.quad(q0!, q1!, q2!, q3!, i % 2 ? plotno : shade(plotno, 0.94)).quad(q3!, q2!, q1!, q0!, shade(plotno, 0.8))
          s.drobne(() => {
            for (let k = 0; k < 5; k++) beam(s, rog(u0 + k * 0.061, -0.016, 0.02), rog(u0 + k * 0.061, v1 + 0.004, 0.025), 0.01, drewno)
            beam(s, rog(u0 - 0.004, v1, 0.024), rog(u1 + 0.004, v1, 0.024), 0.011, drewno)
          })
        }
      })
    })
  )
}

/** Lej z desek na nogach, a pod nim worki z mąką */
function lej(s: Bryla, p: Part): void {
  const {c} = p
  const [x, y] = [0.245, 0.185]
  const [dol, gora]: readonly [Pierscien, Pierscien] = [
    [0.25, 0.1, 0.285],
    [0.4, 0.235, 0.545]
  ]
  s.as({gloss: 0.15}, () => {
    naczynie(s, [dol, gora], shade(c.body, 0.75), {x, kanty: true, gruba: 0.022, srodek: shade(c.body, 0.62), brzeg: shade(c.body, 1.45)})
    const ile = 4
    const mix = (i: 0 | 1, t: number): number => dol[i] + (gora[i] - dol[i]) * t
    for (let k = 0; k < ile; k++) {
      const t = (k + 0.5) / ile
      const kol = shade(c.body, [1.08, 0.94, 1.16, 1.02][k]!)
      both(side =>
        slat(s, pochyla(x, [dol[2], dol[1]], [gora[2], gora[1]], side), 0, (t - 0.5) * 0.293, 2 * mix(0, t) + 0.006, 0.066, 0.01, kol)
      )
      for (const e of [1, -1]) {
        const f = frame([x + e * 0.325, 0.415, 0], [0.26 * e, -0.15, 0])
        slat(s, f, 0, (t - 0.5) * 0.3, 2 * mix(1, t) + 0.006, 0.067, 0.01, kol)
      }
    }
    // Nogi, listwy w narożnikach i kłos wycięty na burcie
    for (const e of [1, -1])
      both(side => {
        belka(s, [x + e * 0.3, y, side * 0.2], [x + e * 0.375, 0.5, side * 0.215], 0.034, 0.034, c.roof, {gora: [0, 0, side]})
        beam(s, [x + e * dol[0], dol[2], side * dol[1]], [x + e * (gora[0] + 0.004), gora[2], side * (gora[1] + 0.004)], 0.032, c.roof, 4)
      })
    both(side => {
      const f = pochyla(x, [dol[2], dol[1]], [gora[2], gora[1]], side)
      const g = {...f, o: place(f, 0, 0.012, 0.0115)}
      s.as({gloss: 0.5, neon: 0.08}, () => {
        pane(s, g, 0, -0.02, 0.01, 0.19, '#f4cf5c', 0.003)
        for (let i = 0; i < 4; i++)
          for (const e of [1, -1])
            flat(
              s,
              g,
              (e > 0
                ? [
                    [0.004, -0.015 + i * 0.027],
                    [0.032, 0.002 + i * 0.027],
                    [0.034, 0.03 + i * 0.027],
                    [0.008, 0.016 + i * 0.027]
                  ]
                : [
                    [-0.008, 0.016 + i * 0.027],
                    [-0.034, 0.03 + i * 0.027],
                    [-0.032, 0.002 + i * 0.027],
                    [-0.004, -0.015 + i * 0.027]
                  ]) as Punkt[],
              '#f7d878',
              0.003
            )
      })
      s.drobne(() => nity(s, f, [-0.34, 0.118], [0.34, 0.118], 6, 0.008, '#6d737e'))
    })
    // Rynna prosto do młyna
    belka(s, [x - 0.2, 0.31, 0], [-0.245, 0.34, 0], 0.11, 0.03, c.roof, {wierzch: '#e0b23a'})
    for (const e of [1, -1]) belka(s, [x - 0.2, 0.33, e * 0.055], [-0.245, 0.36, e * 0.055], 0.014, 0.05, c.roof)
  })
  // Worki mąki, jeden pękł
  s.as({gloss: 0.02}, () => {
    for (const [i, [wx, wz]] of (
      [
        [0.13, 0.155],
        [0.34, -0.155],
        [0.31, 0.16],
        [0.1, -0.16]
      ] as const
    ).entries()) {
      const juta = i % 2 ? '#efe6d2' : '#f7f1e2'
      s.ico(wx, y + 0.045, wz, 0.07, [juta, shade(juta, 0.94)], {squash: 0.85, flat: 0.7, seed: i, jag: 0.05})
      s.cylinder(wx, y + 0.09, wz, 0.022, 0.026, juta, {sides: 6, r2: 0.034, top: '#ffffff'})
      s.drobne(() => s.cylinder(wx, y + 0.092, wz, 0.027, 0.008, '#b8432f', {sides: 6}))
    }
    s.ico(0.23, y, 0.19, 0.05, '#ffffff', {squash: 0.35, flat: 0.1, seed: 8})
    s.ico(0.6, y, -0.1, 0.06, '#ffffff', {squash: 0.3, flat: 0.1, seed: 9})
  })
}

/** Bochen na zakwasie: chrupiąca skórka z nacięciami, miękisz dookoła ziarna, nóż, kromka i słoik z żywym zakwasem */
function bochen(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5a4331', '#8a6a48')
  const d = y + 0.032
  // Deska do krojenia
  s.as({gloss: 0.3}, () => {
    s.bevel(0, y - 0.002, 0, 2 * l, 0.034, 0.5, '#d9b07a', {r: 0.012, top: '#e8c696', edge: '#f2d9b0'})
    s.drobne(() => {
      const f = frame([0, d, 0], [0, 1, 0], [0, 0, -1])
      for (const [a, b] of [
        [-0.68, -0.14],
        [0.6, 0.17],
        [0.66, -0.2]
      ] as const)
        pane(s, f, a, b, 0.09, 0.005, '#c99a62', 0.001)
    })
  })
  const x = -0.055
  const pierscienie: readonly Pierscien[] = [
    [0.535, 0.195, d - 0.004],
    [0.595, 0.25, d + 0.07],
    [0.615, 0.268, d + 0.15],
    [0.595, 0.252, d + 0.235],
    [0.555, 0.222, d + 0.29],
    [0.525, 0.195, d + 0.312]
  ]
  const at = naScianie(x, pierscienie)
  const n = 20
  const kat = (i: number): number => (i / n) * Math.PI * 2
  const wewn = (i: number, h: number, k: number): Vec => [x + Math.cos(kat(i)) * 0.475 * k, h, -Math.sin(kat(i)) * 0.15 * k]
  s.as({gloss: 0.35}, () => {
    const skorka = [shade(c.roof, 0.85), shade(c.body, 0.92), c.body, shade(c.body, 1.1), shade(c.body, 0.95)]
    for (let k = 0; k < 5; k++)
      for (let i = 0; i < n; i++) {
        // Tu i ówdzie została mąka z kosza, w którym rósł
        const maka = k > 1 && hash(i, k, 4) % 7 === 0
        const kol = maka ? '#dcb98a' : shade(skorka[k]!, 0.95 + (hash(i, k) % 5) * 0.03)
        const q = (j: number, t: number): Vec => at(kat(j), t)
        s.quad(q(i, k / 5), q(i + 1, k / 5), q(i + 1, (k + 1) / 5), q(i, (k + 1) / 5), kol)
      }
  })
  s.as({gloss: 0}, () => {
    // Miękisz: brzeg, ściana w środku i dno
    for (let i = 0; i < n; i++) {
      const g = d + 0.318
      s.quad(at(kat(i), 1), at(kat(i + 1), 1), wewn(i + 1, g, 1), wewn(i, g, 1), i % 2 ? c.accent : shade(c.accent, 1.05))
      s.quad(wewn(i + 1, d + 0.02, 0.97), wewn(i, d + 0.02, 0.97), wewn(i, g, 1), wewn(i + 1, g, 1), shade(c.accent, 0.84))
    }
    fan(
      s,
      Array.from({length: n}, (_, i) => wewn(i, d + 0.02, 0.97)),
      shade(c.accent, 0.72)
    )
    // Dziurki w miękiszu
    s.drobne(() => {
      for (let i = 0; i < 26; i++) {
        const h = hash(i, 21)
        const a = (i / 26) * Math.PI * 2
        const t = 0.25 + ((h & 31) / 31) * 0.5
        const [u, v] = [at(a, 1), wewn((i / 26) * n, d + 0.318, 1)]
        const o: Vec = [u[0] + (v[0] - u[0]) * t, d + 0.3195 - t * 0.002, u[2] + (v[2] - u[2]) * t]
        flat(s, frame(o, [0, 1, 0], [0, 0, -1]), circle(0.006 + ((h >>> 5) & 3) * 0.0022, 5), shade(c.accent, 0.7), 0)
      }
    })
  })
  both(side => {
    for (const a of [0.62, 1.1, 1.57, 2.04, 2.52]) naciecie(s, at, side * a, side, c.accent, c.roof)
  })
  noz(s, [-0.575, d + 0.29, 0], c.roof)
  kromka(s, 0.652, d, -0.075, c.body, c.accent)
  zakwas(s, 0.665, d, 0.165)
  s.marks.push({kind: 'kuchnia', at: [x + 0.2, d + 0.36, 0]})
  return s
}

/** Nacięcie na skórce: jasny miękisz wylazł, a jeden brzeg odstaje i się przypiekł */
function naciecie(
  s: Bryla,
  at: (a: number, t: number, out?: number) => Vec,
  a: number,
  side: number,
  miekisz: string,
  ciemny: string
): void {
  const n = 4
  const punkt = (i: number, w: number, out: number): Vec => {
    const u = i / n
    return at(a + (u - 0.5) * 0.3 + w * Math.sin(Math.PI * u) * 0.075, 0.3 + u * 0.58, out)
  }
  const q = (a0: Vec, b0: Vec, c0: Vec, d0: Vec, kol: string): void =>
    void (side > 0 ? s.quad(a0, b0, c0, d0, kol) : s.quad(d0, c0, b0, a0, kol))
  s.as({gloss: 0.1}, () => {
    for (let i = 0; i < n; i++) {
      q(punkt(i, side, 0.004), punkt(i + 1, side, 0.004), punkt(i + 1, -side, 0.012), punkt(i, -side, 0.012), miekisz)
      q(punkt(i, side * 1.7, 0.002), punkt(i + 1, side * 1.7, 0.002), punkt(i + 1, side * 0.9, 0.016), punkt(i, side * 0.9, 0.016), ciemny)
    }
  })
}

/** Nóż do chleba wbity w skórkę */
function noz(s: Bryla, o: Vec, drewno: string): void {
  const f = frame([o[0], o[1], -0.006], [0, 0, 1])
  // Oś noża odchylona do tyłu
  const [dx, dy] = [-0.34, 0.94]
  const at = (wzdluz: number, bok: number): Punkt => [dx * wzdluz + dy * bok, dy * wzdluz - dx * bok]
  const zabki = Array.from({length: 9}, (_, i): Punkt => at(-0.06 + i * 0.03, i % 2 ? 0.034 : 0.026))
  s.as({gloss: 1}, () => plyta(s, f, [at(-0.06, -0.026), ...zabki, at(0.19, 0.028), at(0.2, -0.026)], 0.012, '#dfe5ea', {brzeg: '#f6f9fb'}))
  s.as({gloss: 0.5}, () => {
    plyta(
      s,
      {...f, o: [o[0], o[1], -0.017]},
      [at(0.19, -0.03), at(0.19, 0.03), at(0.25, 0.024), at(0.33, 0.03), at(0.365, 0.02), at(0.37, -0.02), at(0.33, -0.028)],
      0.034,
      shade(drewno, 0.75),
      {
        brzeg: shade(drewno, 1.1)
      }
    )
    s.drobne(() =>
      both(side => {
        for (const t of [0.225, 0.28, 0.335]) {
          const [a, b] = at(t, 0)
          drum(s, frame([o[0] + a, o[1] + b, side * 0.017], [0, 0, side]), 0.008, 0.003, 6, GOLD)
        }
      })
    )
  })
}

/** Odkrojona kromka oparta o bochen */
function kromka(s: Bryla, x: number, y: number, z: number, skorka: string, miekisz: string): void {
  const f = frame([x, y, z], [0.95, 0.3, 0])
  const ksztalt: readonly Punkt[] = [
    [-0.115, 0],
    [0.115, 0],
    [0.13, 0.05],
    [0.125, 0.14],
    [0.145, 0.185],
    [0.11, 0.24],
    [0.04, 0.262],
    [-0.04, 0.262],
    [-0.11, 0.24],
    [-0.145, 0.185],
    [-0.125, 0.14],
    [-0.13, 0.05]
  ]
  s.as({gloss: 0.1}, () => {
    plyta(s, f, ksztalt, 0.034, skorka, {brzeg: shade(skorka, 0.9)})
    plyta(
      s,
      f,
      ksztalt.map(([a, b]): Punkt => [a * 0.87, 0.016 + b * 0.875]),
      0.0365,
      miekisz,
      {tyl: null}
    )
    // Masło już się topi
    s.as({gloss: 0.7}, () =>
      plyta(
        s,
        f,
        [
          [-0.05, 0.1],
          [0.01, 0.075],
          [0.055, 0.11],
          [0.06, 0.17],
          [0.0, 0.19],
          [-0.055, 0.165]
        ],
        0.046,
        '#ffe06a',
        {tyl: null}
      )
    )
  })
}

/** Słoik z zakwasem, który wychodzi spod ściereczki i patrzy, co się dzieje */
function zakwas(s: Bryla, x: number, y: number, z: number): void {
  s.as({gloss: 0.9}, () => {
    s.lathe(
      x,
      y,
      z,
      [
        [0.046, 0],
        [0.054, 0.014],
        [0.054, 0.095],
        [0.042, 0.115],
        [0.044, 0.135]
      ],
      ['#c9dfe4', '#f2e6c8', '#dcecef', '#e8f4f6'],
      9
    )
    s.drobne(() => pane(s, frame([x + 0.03, y + 0.06, z + 0.046], [0.5, 0, 0.9]), 0, 0, 0.007, 0.06, '#ffffff', 0.003))
  })
  s.as({gloss: 0.2}, () => {
    s.ico(x, y + 0.14, z, 0.048, ['#f7ecd0', '#fff6de'], {squash: 0.6, flat: 0.3, seed: 2})
    s.ico(x + 0.045, y + 0.1, z - 0.012, 0.02, '#fff6de', {squash: 1.5})
    s.ico(x - 0.03, y + 0.108, z + 0.042, 0.016, '#fff6de', {squash: 1.7})
    for (const e of [1, -1])
      oko(s, frame([x + 0.033, y + 0.062, z + e * 0.02 + 0.014], [0.88, 0.05, e * 0.25 + 0.3]), 0.018, [0.2 * e, 0.3])
    s.drobne(() => {
      for (const [a, b] of [
        [0.02, 0.01],
        [-0.02, 0.02],
        [0, -0.02]
      ] as const)
        s.ico(x + a, y + 0.166, z + b, 0.011, '#ffffff')
      s.cylinder(x, y + 0.112, z, 0.047, 0.008, '#c8402c', {sides: 9})
    })
  })
}

export const ZBOZE: Projekty = {
  'towarowy-zniwa': {model: zniwa, loze: [{x: 0.065, half: 0.402, z: 0.213, dno: 0.2, brzeg: 0.525, gora: 0.6, owal: true}]},
  'towarowy-wiatrak': {model: wiatrak, loze: [{x: 0.245, half: 0.375, z: 0.21, dno: 0.3, brzeg: 0.55, gora: 0.6, skos: 0.15, dolem: 0.45}]},
  'towarowy-bochen': {model: bochen, loze: [{x: -0.055, half: 0.47, z: 0.148, dno: 0.24, brzeg: 0.57, gora: 0.6, owal: true}]}
}
