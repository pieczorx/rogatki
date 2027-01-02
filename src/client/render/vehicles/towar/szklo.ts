import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, DARK, drum, flat, type Frame, frame, IRON, pane, place, rim, slat, STEEL, wire} from '../parts.ts'
import {listek, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Tafla stojąca na dolnej krawędzi w początku `f`: lico, jasne brzegi i dwa paski połysku; `dwa` dorysowuje tył */
function tafla(s: Bryla, f: Frame, w: number, h: number, gruba: number, i: number, dwa = false): void {
  const c = BARWY.szklo[i % 3]!
  const brzeg = '#effcff'
  const p = (a: number, b: number, up: number): Vec => place(f, (a * w) / 2, b * h, up)
  s.as({gloss: 1}, () => {
    s.quad(p(-1, 0, gruba), p(1, 0, gruba), p(1, 1, gruba), p(-1, 1, gruba), c)
    s.quad(p(-1, 1, gruba), p(1, 1, gruba), p(1, 1, 0), p(-1, 1, 0), brzeg)
    s.quad(p(1, 0, gruba), p(1, 0, 0), p(1, 1, 0), p(1, 1, gruba), brzeg).quad(
      p(-1, 0, 0),
      p(-1, 0, gruba),
      p(-1, 1, gruba),
      p(-1, 1, 0),
      brzeg
    )
    if (dwa) s.quad(p(1, 0, 0), p(-1, 0, 0), p(-1, 1, 0), p(1, 1, 0), c)
    for (const [a, g] of [
      [-0.2, 0.05],
      [-0.08, 0.02]
    ] as const)
      flat(
        s,
        f,
        [
          [w * (a - 0.16), h * 0.16],
          [w * (a - 0.16 + g * 2), h * 0.16],
          [w * (a + 0.16 + g * 2), h * 0.86],
          [w * (a + 0.16), h * 0.86]
        ],
        '#f4fdff',
        gruba + 0.001
      )
  })
}

/** Trzy przyssawki na wspólnym uchwycie */
function przyssawki(s: Bryla, f: Frame, kolor: string, k = 1): void {
  s.as({gloss: 0.7}, () => {
    for (const a of [-0.075, 0, 0.075]) {
      const g = {...f, o: place(f, a * k, 0)}
      drum(s, g, 0.033 * k, 0.012 * k, 9, DARK, '#3a3d45', 0, 0.024 * k)
      drum(s, {...g, o: place(g, 0, 0, 0.012 * k)}, 0.01 * k, 0.014 * k, 5, STEEL)
    }
    slat(s, {...f, o: place(f, 0, 0, 0.022 * k)}, 0, 0, 0.19 * k, 0.022 * k, 0.014 * k, kolor)
  })
}

/** Koza szklarza: dwie ściany zbite w literę A, szyby oparte z obu stron, a na szczycie czerwona chorągiewka */
function szklarz(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.body, shade(c.roof, 0.9))
  const H = 0.655
  const drewno = c.roof
  const jasne = shade(drewno, 1.28)
  const lakier = c.body
  s.as({gloss: 0.45}, () => {
    for (const x of [-l + 0.05, 0, l - 0.05]) {
      both(side => beam(s, [x, y, side * 0.195], [x, y + H + 0.02, side * 0.018], 0.046, x ? lakier : drewno, 4))
      beam(s, [x, y + 0.24, 0.12], [x, y + 0.24, -0.12], 0.034, x ? shade(lakier, 1.2) : jasne, 4)
    }
    s.box(0, y + H - 0.012, 0, 2 * l - 0.04, 0.04, 0.05, lakier, {bottom: true, top: shade(lakier, 1.3)})
    // Deski z filcem, o które opierają się szyby
    both(side => {
      const n: Vec = [0, 0.27, side]
      for (const [i, h] of [0.1, 0.27, 0.44, 0.58].entries()) {
        const f = frame([0, y + h, side * (0.204 - h * 0.262)], n)
        slat(s, f, 0, 0, 2 * l - 0.05, 0.058, 0.014, i % 2 ? jasne : drewno, shade(jasne, 1.1))
        // Od środka deskę widać z drugiej burty
        pane(s, {...f, r: [-f.r[0], 0, 0], n: [0, -f.n[1], -f.n[2]]}, 0, 0, 2 * l - 0.05, 0.058, shade(drewno, 0.75))
        s.drobne(() => {
          for (const a of [-0.44, -0.15, 0.15, 0.44]) pane(s, f, a, 0, 0.05, 0.03, c.accent, 0.016)
        })
      }
      // Półka z bortem, żeby szyba nie zjechała, i wielki napis
      s.box(0, y, side * 0.238, 2 * l - 0.01, 0.032, 0.096, drewno, {top: shade(c.accent, 0.85)})
      s.box(0, y - 0.006, side * 0.283, 2 * l, 0.062, 0.012, lakier, {bottom: true, top: shade(lakier, 1.4)})
      const f = frame([0, y + 0.025, side * 0.289], [0, 0, side])
      s.drobne(() => {
        write(s, f, 'NIE DMUCHAĆ', 0.036, '#f6f1e4', {lift: 0.0008, bold: 1.3})
        for (const e of [-1, 1]) {
          pane(s, f, e * 0.4, 0, 0.2, 0.014, c.accent, 0.0008)
          kieliszek(s, {...f, o: place(f, e * 0.245, 0)}, 0.046, '#f6f1e4')
        }
      })
    })
  })
  for (const e of [1, -1]) czoloKozy(s, e, l, y, H, c.accent)
  // Chorągiewka: tak oznacza się ładunek, który wystaje
  const [mx, my] = [l - 0.05, y + H + 0.02]
  beam(s, [mx, my, 0], [mx, my + 0.103, 0], 0.016, '#f4f1e8', 5)
  s.as({sway: 0.16}, () =>
    listek(
      s,
      [
        [mx, my + 0.1, 0],
        [mx, my + 0.022, 0],
        [mx - 0.15, my + 0.05, 0.016]
      ],
      c.accent
    )
  )
  return s
}

/** Kieliszek z wysyłkowej naklejki: ostrożnie, szkło */
function kieliszek(s: Bryla, f: Frame, k: number, kolor: string): void {
  flat(
    s,
    f,
    [
      [-0.3 * k, 0.5 * k],
      [-0.22 * k, 0.06 * k],
      [0, -0.06 * k],
      [0.22 * k, 0.06 * k],
      [0.3 * k, 0.5 * k]
    ],
    kolor,
    0.001
  )
  pane(s, f, 0, -0.24 * k, 0.1 * k, 0.4 * k, kolor, 0.001)
  pane(s, f, 0, -0.46 * k, 0.5 * k, 0.1 * k, kolor, 0.001)
}

/** Koniec kozy: na tablicy wiszą przyssawki, a obok czeka miotła, tak na wszelki wypadek */
function czoloKozy(s: Bryla, e: number, l: number, y: number, h: number, kolor: string): void {
  const x = e * (l - 0.026)
  const f = frame([x, y, 0], [e, 0, 0])
  s.as({gloss: 0.4}, () =>
    flat(
      s,
      f,
      [
        [-0.15, 0.085],
        [0.15, 0.085],
        [0.068, h * 0.66],
        [-0.068, h * 0.66]
      ],
      '#f6f1e4',
      0.002
    )
  )

  const g = {...f, o: place(f, 0, 0.17, 0.004)}
  przyssawki(s, g, kolor)
  s.drobne(() => kieliszek(s, {...f, o: place(f, 0, 0.32, 0.003)}, 0.12, kolor))
  // Miotła oparta o nogę
  const [a, b]: Vec[] = [
    [x + e * 0.012, y + 0.085, e * 0.205],
    [x + e * 0.006, y + 0.5, e * 0.1]
  ]
  beam(s, a!, b!, 0.016, '#d9b27a', 5)
  s.as({gloss: 0}, () => {
    const t = frame(a!, [0, -1, 0.25 * e], [1, 0, 0])
    drum(s, t, 0.016, 0.03, 6, kolor, null)
    for (const q of [-1, 0, 1]) beam(s, place(t, 0, 0, 0.022), place(t, q * 0.004, q * 0.02, 0.086), 0.026, q ? '#d9a83a' : '#efc65a', 4)
  })
}

/** Szyby na kozie: każda następna jest niższa i leży na poprzedniej, więc widać wszystkie brzegi */
function naKozie(s: Bryla): void {
  const Y = 0.217
  const warstw = 6
  const sztuki: [x: number, w: number, warstwa: number, side: number][] = []
  for (let r = 0; r < warstw; r++)
    for (const side of [1, -1]) for (const x of r % 2 ? [0.29, -0.29] : [-0.29, 0.29]) sztuki.push([x, 0.545 - (r % 3) * 0.035, r, side])
  for (const [i, [x, w, r, side]] of sztuki.entries()) {
    const f = frame([x + ((i * 5) % 3) * 0.008 - 0.008, Y, side * (0.206 + r * 0.0125)], [0, 0.262, side])
    const h = 0.605 - r * 0.045
    s.ruch('sztuka', 0, 0, prog(i, sztuki.length), () => {
      tafla(s, f, w, h, 0.0095, i + r, r === 0)
      // Przekładki z korka w rogach
      if (r < warstw - 1) s.drobne(() => [-1, 1].forEach(e => pane(s, f, e * (w / 2 - 0.02), h - 0.02, 0.02, 0.02, '#c98f4e', 0.011)))
      if (r < warstw - 1) return
      const g = {...f, o: place(f, 0, h * 0.5, 0.0115)}
      if (x < 0) przyssawki(s, g, '#d8322a', 1.05)
      else plaster(s, g)
    })
  }
}

/** Pęknięcie zaklejone plastrem: kto by tam zauważył */
function plaster(s: Bryla, f: Frame): void {
  for (const [a, b, c, d] of [
    [-0.02, 0.01, -0.13, 0.09],
    [0.01, -0.01, 0.12, -0.11],
    [0, 0.01, 0.07, 0.12],
    [-0.01, -0.01, -0.09, -0.1],
    [-0.13, 0.09, -0.19, 0.08],
    [0.12, -0.11, 0.13, -0.16]
  ] as const) {
    const dl = Math.hypot(c - a, d - b)
    const [u, v] = [(-(d - b) / dl) * 0.0025, ((c - a) / dl) * 0.0025]
    flat(
      s,
      f,
      [
        [a - u, b - v],
        [c - u * 0.3, d - v * 0.3],
        [c + u * 0.3, d + v * 0.3],
        [a + u, b + v]
      ],
      '#3f6f80',
      0.001
    )
  }
  s.as({gloss: 0.1}, () => {
    for (const k of [0.6, -0.6]) {
      const [cos, sin] = [Math.cos(k), Math.sin(k)]
      const g: Frame = {
        ...f,
        r: [f.r[0] * cos + f.u[0] * sin, f.r[1] * cos + f.u[1] * sin, f.r[2] * cos + f.u[2] * sin],
        u: [f.u[0] * cos - f.r[0] * sin, f.u[1] * cos - f.r[1] * sin, f.u[2] * cos - f.r[2] * sin]
      }
      const up = k > 0 ? 0.002 : 0.0035
      flat(
        s,
        g,
        [
          [-0.07, -0.014],
          [-0.06, -0.022],
          [0.06, -0.022],
          [0.07, -0.014],
          [0.07, 0.014],
          [0.06, 0.022],
          [-0.06, 0.022],
          [-0.07, 0.014]
        ],
        '#eab48a',
        up
      )
      pane(s, g, 0, 0, 0.044, 0.036, '#f6d3b4', up + 0.0008)
    }
  })
}

/** Szklarnia z otwartym dachem: pomidory wysiadły, został jeden w doniczce, a w środku jadą szyby */
function szklarnia(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.accent, 0.62), '#8a6a4a')
  const bialy = c.body
  const cien = shade(bialy, 0.82)
  const [x0, x1, Z] = [-l + 0.015, 0.515, 0.258]
  const [sx, hx] = [(x0 + x1) / 2, (x1 - x0) / 2]
  const [cokol, okap, grzbiet] = [y + 0.105, y + 0.37, y + 0.535]
  const przesel = 6
  const w = (2 * hx) / przesel
  // Cokół z zielonych desek
  both(side => {
    s.box(sx, y, side * (Z - 0.01), 2 * hx + 0.01, 0.105, 0.03, c.accent, {top: shade(c.accent, 1.3)})
    s.drobne(() => {
      const f = frame([sx, y + 0.052, side * (Z + 0.005)], [0, 0, side])
      for (const b of [-0.018, 0.018]) pane(s, f, 0, b, 2 * hx, 0.005, shade(c.accent, 0.65), 0.001)
    })
  })
  s.box(x0 + 0.01, y, 0, 0.03, 0.105, 2 * Z - 0.05, c.accent, {top: shade(c.accent, 1.3)})
  for (const e of [1, -1]) s.box(x1 - 0.01, y, e * 0.168, 0.03, 0.105, 0.155, c.accent, {top: shade(c.accent, 1.3)})
  // Biały szkielet
  s.as({gloss: 0.6}, () => {
    for (let i = 0; i <= przesel; i++) {
      const x = x0 + w * i
      const gruby = i % przesel === 0
      const t = gruby ? 0.03 : 0.02
      both(side => {
        s.box(x, cokol, side * (Z - 0.01), t, okap - cokol, t, bialy)
        beam(s, [x, okap, side * (Z - 0.006)], [x, grzbiet, 0], t * 1.15, bialy, 4)
      })
    }
    both(side => {
      s.box(sx, okap - 0.008, side * (Z - 0.008), 2 * hx + 0.05, 0.024, 0.036, bialy, {bottom: true, top: shade(bialy, 1.1)})
      s.box(sx, (cokol + okap) / 2, side * (Z - 0.01), 2 * hx, 0.01, 0.014, cien, {bottom: true})
      // Połysk na szybach ścian
      s.as({gloss: 1}, () => {
        const f = frame([0, cokol, side * (Z - 0.014)], [0, 0, side])
        for (let i = 0; i < przesel; i++) {
          const a = (x0 + w * (i + 0.5)) * side
          const g = i % 2 ? 0.02 : -0.03
          const pasek: [number, number][] = [
            [a - 0.07 + g, 0.02],
            [a - 0.045 + g, 0.02],
            [a + 0.03 + g, 0.235],
            [a + 0.005 + g, 0.235]
          ]
          if (i % 2) s.drobne(() => flat(s, f, pasek, '#e4f8fc', 0))
          else flat(s, f, pasek, '#e4f8fc', 0)
        }
      })
    })
    s.box(sx, grzbiet - 0.012, 0, 2 * hx + 0.05, 0.03, 0.036, bialy, {bottom: true, top: shade(bialy, 1.1)})
    // Ozdoby na końcach kalenicy
    for (const x of [x0 - 0.005, x1 + 0.005]) {
      s.box(x, grzbiet + 0.012, 0, 0.026, 0.05, 0.026, bialy, {taper: 0.3})
      beam(s, [x, okap + 0.004, Z - 0.02], [x, okap + 0.004, -Z + 0.02], 0.02, bialy, 4)
    }
    // Skrzydła dachu podniesione jak u motyla
    for (const i of [0, 2, 4]) {
      const x = x0 + w * (i + 0.5) + w * 0.5
      both(side => {
        const f = frame([x, grzbiet + 0.008, side * 0.02], [0, -0.42, side])
        const [a, h] = [w * 1.24, 0.225]
        s.as({gloss: 1}, () => {
          for (const [g, up] of [
            [f, 0.005],
            [{...f, r: [-f.r[0], 0, 0] as Vec, n: [0, -f.n[1], -f.n[2]] as Vec}, 0.005]
          ] as const) {
            pane(s, g, 0, h / 2, a, h, c.roof, up)
            flat(
              s,
              g,
              [
                [-0.07, 0.03],
                [-0.035, 0.03],
                [0.055, 0.2],
                [0.02, 0.2]
              ],
              '#f4fdff',
              up + 0.001
            )
            rim(s, g, 0, h / 2, a - 0.02, h - 0.02, 0.014, 0.012, bialy)
          }
        })
        s.drobne(() => beam(s, place(f, 0, h * 0.62, 0), [x, grzbiet - 0.045, side * 0.085], 0.009, IRON))
      })
    }
  })
  // Drzwi otwarte na oścież
  s.as({gloss: 0.6}, () => {
    const d = frame([x1 + 0.055, cokol - 0.08, 0.098], [0.25, 0, 1])
    for (const g of [d, {...d, r: [-d.r[0], 0, -d.r[2]] as Vec, n: [-d.n[0], 0, -d.n[2]] as Vec}]) {
      pane(s, g, 0, 0.16, 0.11, 0.32, c.roof, 0.004)
      rim(s, g, 0, 0.16, 0.095, 0.305, 0.014, 0.012, bialy)
      s.drobne(() =>
        flat(
          s,
          g,
          [
            [-0.035, 0.05],
            [-0.015, 0.05],
            [0.03, 0.28],
            [0.01, 0.28]
          ],
          '#f4fdff',
          0.006
        )
      )
    }
  })
  pomidor(s, 0.655, y, -0.075, c.accent)
  // Tabliczka: kto tu jechał i kto jedzie teraz
  both(side => {
    const f = frame([x0 + w * 1.5, y + 0.052, side * (Z + 0.006)], [0, 0, side])
    s.as({gloss: 0.1}, () => {
      slat(s, f, 0, 0.004, 0.3, 0.1, 0.008, '#e0b878')
      s.drobne(() => {
        const g = {...f, o: place(f, 0, 0, 0.009)}
        write(s, {...g, o: place(g, 0, 0.03)}, 'POMIDORY', 0.028, '#7a3a1c', {lift: 0.0005, bold: 1.1})
        pane(s, g, 0, 0.03, 0.24, 0.007, '#d8322a', 0.0015)
        write(s, {...g, o: place(g, 0, -0.015)}, 'SZKŁO', 0.036, '#2f6f80', {lift: 0.0005, bold: 1.4})
      })
    })
  })
  return s
}

/** Ostatni pomidor w doniczce, przywiązany do palika */
function pomidor(s: Bryla, x: number, y: number, z: number, zielony: string): void {
  s.as({gloss: 0.15}, () => {
    s.cylinder(x, y, z, 0.05, 0.075, '#c9673a', {sides: 9, r2: 0.064})
    s.cylinder(x, y + 0.075, z, 0.072, 0.024, '#d87a4a', {sides: 9, top: '#4a3426'})
  })
  beam(s, [x + 0.012, y + 0.09, z - 0.014], [x + 0.012, y + 0.46, z - 0.014], 0.012, '#d9b27a', 4)
  s.as({gloss: 0.1, sway: 0.02}, () => {
    wire(
      s,
      [
        [x, y + 0.09, z],
        [x - 0.006, y + 0.22, z + 0.006],
        [x + 0.008, y + 0.33, z],
        [x, y + 0.43, z]
      ],
      0.016,
      zielony,
      4
    )
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const h = y + 0.16 + i * 0.032
      const r = 0.1 - i * 0.006
      const at = (k: number, o: number, up: number): Vec => [x + Math.cos(a + o) * k, h + up, z - Math.sin(a + o) * k]
      listek(
        s,
        [at(0.004, 0, 0), at(r * 0.55, -0.45, 0.014), at(r, 0, -0.018), at(r * 0.55, 0.45, 0.014)],
        i % 2 ? zielony : shade(zielony, 1.25)
      )
    }
  })
  s.as({gloss: 0.95}, () => {
    for (const side of [1, -1]) {
      const o: Vec = [x + 0.02 * side, y + 0.225 + (side > 0 ? 0 : 0.055), z + side * 0.062]
      const r = side > 0 ? 0.05 : 0.036
      s.ico(o[0], o[1], o[2], r, ['#e03a2a', '#ee5040', '#cc2f22'], {detail: side > 0 ? 1 : 0, squash: 0.86})
      s.drobne(() => {
        const f = frame([o[0], o[1] + r * 0.82, o[2]], [0, 1, 0], [0, 0, -1])
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2
          const at = (o: number, q: number): [number, number] => [Math.cos(a + o) * q, Math.sin(a + o) * q]
          flat(s, f, [at(-1.2, 0.008), at(0, r * 0.7), at(1.2, 0.008)], '#4f8f3e', 0.003)
        }
      })
    }
  })
}

/** Szyby w szklarni stoją w trzech paczkach; od środka do burt coraz niższe, a paczki trzymają się na klockach */
function wSzklarni(s: Bryla): void {
  const [x0, krok] = [-0.51, 0.398]
  const warstw = 5
  const sztuki: [x: number, side: number, r: number][] = []
  for (let r = 0; r < warstw; r++) for (let k = 0; k < 3; k++) for (const side of [1, -1]) sztuki.push([x0 + krok * k, side, r])
  for (const [i, [x, side, r]] of sztuki.entries()) {
    const f = frame([x, 0.212, side * (0.06 + r * 0.032)], [0, 0.12, side])
    const h = 0.42 - r * 0.042
    s.ruch('sztuka', 0, 0, prog(i, sztuki.length), () => {
      tafla(s, f, 0.365 - (r % 2) * 0.02, h, 0.012, i + r, true)
      for (const e of [-0.13, 0.13]) s.box(x + e, 0.186, side * (0.064 + r * 0.032), 0.034, 0.032, 0.03, '#a8703d', {top: '#c98f4e'})
    })
  }
}

export const SZKLO: Projekty = {
  'towarowy-szklarz': {model: szklarz, towar: naKozie},
  'towarowy-szklarnia': {model: szklarnia, towar: wSzklarni}
}
