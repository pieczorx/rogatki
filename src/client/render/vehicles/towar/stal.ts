import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, pane, place, slat, STEEL, turned, wire} from '../parts.ts'
import {gwiazdka, lina, odwrotnie, oko, owal, plyta, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Zwój blachy o osi w poprzek wagonu: środek w (x, y, z), promień `r`, szerokość `w` */
function zwoj(s: Bryla, x: number, y: number, z: number, r: number, w: number, kolor: string, boki = 10): void {
  s.as({gloss: 0.9}, () =>
    both(side => {
      const f = frame([x, y, z], [0, 0, side])
      turned(
        s,
        f,
        [
          [r, 0],
          [r, w / 2],
          [r * 0.36, w / 2 - 0.004]
        ],
        boki,
        [kolor, shade(kolor, 1.25)]
      )
      flat(s, f, circle(r * 0.36, boki), '#23252b', w / 2 - 0.005)
    })
  )
}

/** Serce do wycinanek: `k` to połowa szerokości */
const serce = (k: number, b = 0): [number, number][] =>
  (
    [
      [0, -1],
      [0.95, 0.1],
      [0.95, 0.62],
      [0.5, 0.92],
      [0, 0.5],
      [-0.5, 0.92],
      [-0.95, 0.62],
      [-0.95, 0.1]
    ] as const
  ).map(([u, v]) => [u * k, v * k + b])

// Kołyska buja się wokół środka łuku biegunów, więc bieguny ślizgają się po pokładzie i nigdy w niego nie wchodzą
const KOLYSKA = {os: 1.135, promien: 0.95, kat: 0.04, dno: 0.32}

/** Kołyska na biegunach, która buja się w drodze: szczebelki, kokarda, a nad nią kręci się karuzela z gwiazdek */
function kolyska(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, shade(c.roof, 0.72), shade(c.roof, 1.1))
  const jasny = shade(c.body, 1.12)
  // Dywanik w chmurki
  s.drobne(() => {
    const f = frame([0, y, 0], [0, 1, 0], [0, 0, -1])
    for (const [a, b, k] of [
      [-0.42, 0.06, 1],
      [-0.1, -0.05, 1.2],
      [0.25, 0.08, 0.9],
      [0.45, -0.08, 1.1]
    ] as const)
      for (const [u, v, r] of [
        [-0.03, 0, 0.026],
        [0.005, 0.014, 0.034],
        [0.04, 0, 0.024]
      ] as const)
        flat(s, f, circle(r * k, 8, a + u * k, b + v * k), '#ffffff', 0.002)
  })
  s.ruch('wahacz', 0, KOLYSKA.os, KOLYSKA.kat, () =>
    s.as({gloss: 0.5}, () => {
      const {os, promien} = KOLYSKA
      // Bieguny z zawiniętymi końcami
      const n = 10
      const kat = (i: number): number => ((i / n) * 2 - 1) * 0.56
      const luk = (i: number, d: number, z: number): Vec => [Math.sin(kat(i)) * (promien - d), os - Math.cos(kat(i)) * (promien - d), z]
      both(side => {
        const [z0, z1] = [side * 0.215, side * 0.25]
        for (let i = 0; i < n; i++) {
          const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i]
          s.quad(luk(a, 0, z1), luk(b, 0, z1), luk(b, 0.042, z1), luk(a, 0.042, z1), c.accent)
          s.quad(luk(b, 0, z0), luk(a, 0, z0), luk(a, 0.042, z0), luk(b, 0.042, z0), shade(c.accent, 0.8))
          s.quad(luk(a, 0.042, z1), luk(b, 0.042, z1), luk(b, 0.042, z0), luk(a, 0.042, z0), shade(c.accent, 1.12))
          s.quad(luk(b, 0, z1), luk(a, 0, z1), luk(a, 0, z0), luk(b, 0, z0), shade(c.accent, 0.75))
        }
        for (const e of [0, n]) {
          const [x, h] = luk(e, 0.02, 0)
          s.barrel(x, h + 0.008, side * 0.2325, 0.034, 0.046, c.accent, {along: 'z', sides: 9, cap: c.body})
        }
        // Wspory od biegunów do górnej poręczy, zwężane ku górze
        for (const x of [-0.27, 0.27]) s.box(x, y + 0.06, side * 0.226, 0.05, 0.3, 0.018, c.accent, {taper: 0.55, taperZ: 1, top: jasny})
      })
      // Dno, materac i rama
      const d = KOLYSKA.dno
      s.box(0, d - 0.05, 0, 0.94, 0.026, 0.42, c.accent, {bottom: true})
      s.bevel(0, d - 0.026, 0, 0.9, 0.04, 0.37, '#fffaf0', {r: 0.014, top: '#ffffff'})
      s.drobne(() => {
        const f = frame([0, d + 0.0145, 0], [0, 1, 0], [0, 0, -1])
        for (let i = 0; i < 8; i++) pane(s, f, (i - 3.5) * 0.11, 0, 0.03, 0.33, c.roof, 0.001)
      })
      both(side => {
        for (const [b, h] of [
          [-0.05, 0.034],
          [0.225, 0.032]
        ] as const)
          s.bevel(0, d + b, side * 0.203, 0.95, h, 0.03, c.body, {r: 0.008, top: jasny, bottom: true})
        for (let i = 0; i < 9; i++)
          beam(s, [(i - 4) * 0.103, d - 0.02, side * 0.203], [(i - 4) * 0.103, d + 0.23, side * 0.203], 0.019, c.accent, 4)
        s.drobne(() => {
          for (let i = 1; i < 9; i += 2) s.ico((i - 4) * 0.103, d + 0.11, side * 0.203, 0.017, i % 4 === 1 ? c.body : c.roof, {squash: 0.8})
        })
      })
      // Zagłówki z wyciętym sercem
      for (const e of [1, -1]) {
        const g = e < 0 ? 0.075 : 0
        const f = frame([e * 0.462, d - 0.05, 0], [e, 0, 0])
        plyta(
          s,
          f,
          [
            [-0.218, 0],
            [0.218, 0],
            [0.218, 0.33 + g],
            [0.17, 0.37 + g],
            [0.1, 0.385 + g],
            [0, 0.425 + g],
            [-0.1, 0.385 + g],
            [-0.17, 0.37 + g],
            [-0.218, 0.33 + g]
          ],
          0.03,
          c.body,
          {brzeg: c.accent, tyl: jasny}
        )
        for (const [q, up] of [
          [f, 0.032],
          [odwrotnie(f), 0.002]
        ] as const) {
          flat(s, q, serce(0.072, 0.255 + g / 2), c.accent, up)
          flat(s, q, serce(0.05, 0.257 + g / 2), '#e8476a', up + 0.002)
        }
        s.drobne(() => both(side => s.ico(e * 0.477, d + 0.3 + g, side * 0.205, 0.024, c.accent)))
      }
      // Kokarda na przodzie i z boku
      for (const [f, k] of [
        [frame([0.494, d + 0.225, 0], [1, 0, 0]), 1],
        [frame([0.34, d + 0.24, 0.22], [0, 0, 1]), 0.72],
        [frame([0.34, d + 0.24, -0.22], [0, 0, -1]), 0.72]
      ] as const)
        kokarda(s, f, k, '#e8476a')
      // Ramię karuzeli
      wire(
        s,
        [
          [-0.475, d + 0.1, 0],
          [-0.49, d + 0.5, 0],
          [-0.42, d + 0.61, 0],
          [-0.28, d + 0.632, 0],
          [-0.12, d + 0.61, 0]
        ],
        0.02,
        c.accent,
        5
      )
    })
  )
  // Karuzela: gwiazdki, księżyc i literki Z, bo ładunek chrapie
  const [kx, kh] = [-0.12, KOLYSKA.dno + 0.575]
  s.ruch('wiatrak', kx, 0, 0, () => {
    s.cylinder(kx, kh, 0, 0.03, 0.035, c.body, {sides: 8, r2: 0.012, top: c.accent})
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const [u, v] = [Math.cos(a), Math.sin(a)]
      const r = 0.155
      if (i < 3) beam(s, [kx - u * r, kh + 0.008, -v * r], [kx + u * r, kh + 0.008, v * r], 0.01, '#ffffff', 4)
      const h = kh - 0.06 - (i % 2) * 0.03
      s.drobne(() => beam(s, [kx + u * r, kh + 0.008, v * r], [kx + u * r, h + 0.02, v * r], 0.004, '#ffffff'))
      const f = frame([kx + u * r, h, v * r], [u, 0, v])
      for (const g of [f, odwrotnie(f)])
        s.as({neon: 0.35}, () => {
          if (i % 2 === 0) gwiazdka(s, g, 0.036, 5, ['#ffd23a', '#ff9ab0', '#7fc8ee'][i / 2]!, {lift: 0.003})
          else if (i === 3)
            flat(
              s,
              g,
              [
                [0.0, -0.032],
                [0.028, -0.014],
                [0.033, 0.01],
                [0.016, 0.032],
                [-0.006, 0.034],
                [0.006, 0.014],
                [0.004, -0.014]
              ],
              '#ffe27a',
              0.003
            )
          else write(s, g, 'Z', 0.052, '#ffffff', {lift: 0.003, bold: 1.7})
        })
    }
  })
  // Kapcie i misiek czekają na podłodze
  s.ico(l - 0.05, y + 0.032, 0.15, 0.036, '#b98a5a', {squash: 0.9})
  s.ico(l - 0.05, y + 0.082, 0.15, 0.03, '#c99a6a')
  s.drobne(() => {
    for (const e of [1, -1]) {
      s.ico(l - 0.056, y + 0.106, 0.15 + e * 0.02, 0.012, '#a87a4a')
      s.ico(l - 0.034, y + 0.018, 0.15 + e * 0.026, 0.016, '#c99a6a')
      s.box(l - 0.022, y + 0.084, 0.15 + e * 0.011, 0.004, 0.007, 0.006, '#23252b')
    }
    s.ico(l - 0.024, y + 0.076, 0.15, 0.011, '#f0d9b8')
  })
  return s
}

/** Kokarda na powierzchni: dwa ucha, węzeł i wstążki */
function kokarda(s: Bryla, f: Frame, k: number, kolor: string): void {
  s.as({gloss: 0.5}, () => {
    for (const e of [1, -1]) {
      const ucho: [number, number][] = [
        [0, 0],
        [e * 0.075 * k, -0.034 * k],
        [e * 0.088 * k, 0.01 * k],
        [e * 0.07 * k, 0.046 * k]
      ]
      const wstega: [number, number][] = [
        [0, 0],
        [e * 0.014 * k, -0.095 * k],
        [e * 0.034 * k, -0.082 * k],
        [e * 0.05 * k, -0.094 * k],
        [e * 0.02 * k, 0]
      ]
      plyta(s, {...f, o: place(f, 0, 0, 0.002)}, e > 0 ? wstega : wstega.toReversed(), 0.005, shade(kolor, 0.82))
      plyta(s, {...f, o: place(f, 0, 0, 0.004)}, e > 0 ? ucho : ucho.toReversed(), 0.016 * k, e > 0 ? kolor : shade(kolor, 1.1))
    }
    drum(s, f, 0.018 * k, 0.03 * k, 7, shade(kolor, 0.8), shade(kolor, 1.3))
  })
}

/** Zwoje śpią w kołysce: dziura to otwarta buzia, nad nią zamknięte oczy i różowe policzki */
function spiace(s: Bryla): void {
  const r = 0.101
  const dol = [-0.305, -0.102, 0.102, 0.305].map(x => [x, KOLYSKA.dno + 0.014 + r] as const)
  const gora = [-0.204, 0, 0.204].map(x => [x, KOLYSKA.dno + 0.014 + r + 0.172] as const)
  const wszystkie = [...dol, ...gora]
  for (const [i, [x, h]] of wszystkie.entries())
    s.ruch('sztuka', 0, 0, prog(i, wszystkie.length), () => {
      const w = 0.3
      zwoj(s, x, h, 0, r, w, BARWY.stal[i % 3]!)
      both(side => {
        const f = frame([x, h, (side * w) / 2], [0, 0, side])
        for (const e of [1, -1]) {
          s.drobne(() => {
            // Powieka to łuk z trzech kresek
            for (const [a, b, kat] of [
              [-0.016, 0.004, -0.7],
              [0, -0.002, 0],
              [0.016, 0.004, 0.7]
            ] as const) {
              const [u, v] = [Math.cos(kat) * 0.01, Math.sin(kat) * 0.01]
              flat(
                s,
                f,
                [
                  [e * 0.05 + a - u + v * 0.35, 0.046 + b - v - 0.0035],
                  [e * 0.05 + a + u + v * 0.35, 0.046 + b + v - 0.0035],
                  [e * 0.05 + a + u - v * 0.35, 0.046 + b + v + 0.0035],
                  [e * 0.05 + a - u - v * 0.35, 0.046 + b - v + 0.0035]
                ],
                '#23252b',
                0.001
              )
            }
            flat(s, f, circle(0.015, 6, e * 0.066, 0.012), '#f29ab0', 0.0005)
          })
        }
      })
    })
}

/** Kostka krawcowej: dwie wielkie szpule, igła z nitką, poduszeczka na szpilki i centymetr dookoła */
function szpulka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6b4a2c', '#b98a58')
  const jasny = shade(c.body, 1.22)
  // Centymetr wzdłuż pokładu
  s.drobne(() =>
    both(side => {
      const f = frame([0, y - 0.024, side * 0.235], [0, 0, side])
      slat(s, f, 0, 0, 2 * l, 0.04, 0.006, '#f2c93a')
      for (let i = 0; i < 27; i++) pane(s, f, (i - 13) * 0.05, 0.009 - (i % 5 ? 0 : 0.005), 0.005, i % 5 ? 0.018 : 0.028, '#23252b', 0.0075)
    })
  )
  for (const x of SZPULE) {
    const talerz = (h: number, r: number, gruby: number, kolor: string): void =>
      owal(
        s,
        [
          [r - 0.012, r - 0.012, h],
          [r, r, h + 0.01],
          [r, r, h + gruby - 0.01],
          [r - 0.012, r - 0.012, h + gruby]
        ],
        [shade(kolor, 0.8), kolor, shade(kolor, 1.2)],
        {x, n: 16}
      )
    s.as({gloss: 0.45}, () => {
      talerz(y, 0.224, 0.044, c.body)
      const f = frame([x, y + 0.044, 0], [0, 1, 0], [0, 0, -1])
      flat(s, f, circle(0.212, 16), jasny)
      s.cylinder(x, y + 0.044, 0, 0.062, 0.45, shade(c.body, 0.92), {sides: 10})
      talerz(y + 0.494, 0.158, 0.036, c.body)
      const g = frame([x, y + 0.53, 0], [0, 1, 0], [0, 0, -1])
      const spod = frame([x, y + 0.494, 0], [0, -1, 0], [1, 0, 0])
      flat(s, spod, circle(0.146, 16), shade(c.body, 0.6))
      flat(s, g, circle(0.146, 16), jasny)
      flat(s, g, circle(0.11, 12), c.accent, 0.002)
      flat(s, g, circle(0.085, 12), '#fff3e0', 0.003)
      s.cylinder(x, y + 0.53, 0, 0.022, 0.05, STEEL, {sides: 8, r2: 0.018, top: '#dfe4ea'})
      s.drobne(() => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          pane(
            s,
            {
              ...g,
              o: place(g, Math.cos(a) * 0.055, Math.sin(a) * 0.055),
              r: [Math.cos(a), 0, -Math.sin(a)],
              u: [-Math.sin(a), 0, -Math.cos(a)]
            },
            0,
            0,
            0.044,
            0.01,
            c.accent,
            0.005
          )
        }
      })
    })
  }
  // Poduszeczka w kształcie pomidora, w niej szpilki
  const px = 0.475
  s.as({gloss: 0.2}, () => {
    const n = 12
    const pas = [
      [0.13, 0],
      [0.195, 0.045],
      [0.208, 0.1],
      [0.16, 0.16],
      [0.07, 0.186],
      [0, 0.172]
    ] as const
    const at = (i: number, k: number): Vec => {
      const a = (i / n) * Math.PI * 2
      const q = pas[k]![0] * (i % 2 ? 1 : 0.9)
      return [px + Math.cos(a) * q * 0.96, y + pas[k]![1], -Math.sin(a) * q * 1.06]
    }
    for (let k = 0; k < pas.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const kolor = shade(c.accent, (i % 2 ? 1.05 : 0.9) * (0.85 + k * 0.1))
        s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1), kolor)
        if (k < pas.length - 2) s.tri(at(i, k), at(i + 1, k + 1), at(i, k + 1), kolor)
      }
    gwiazdka(s, frame([px, y + 0.18, 0], [0, 1, 0], [1, 0, 0]), 0.1, 6, '#4f9a4a', {lift: 0.008, wglebienie: 0.3})
  })
  for (const [i, [a, b]] of (
    [
      [0.09, 0.1],
      [0.13, -0.05],
      [0.02, -0.13],
      [-0.1, 0.09],
      [-0.06, -0.11],
      [0.05, 0.145]
    ] as const
  ).entries()) {
    const d = Math.hypot(a, b)
    const o: Vec = [px + a, y + 0.13, b]
    const k: Vec = [px + a + (a / d) * 0.05, y + 0.245 + (i % 3) * 0.018, b + (b / d) * 0.03]
    beam(s, o, k, 0.008, '#dfe4ea')
    s.drobne(() =>
      s.as({gloss: 0.9}, () => s.ico(k[0], k[1], k[2], 0.021, ['#3fa0d8', '#ffd23a', '#ffffff', '#5fb568', '#ff8a3a', '#3fa0d8'][i]!))
    )
  }
  // Igła wielkości latarni: oko na górze, a przez nie przechodzi nitka
  const igla = frame([px - 0.02, y + 0.1, 0], [-0.13, 1, 0.02], [1, 0, 0])
  const wys = 0.655
  s.as({gloss: 1}, () => {
    turned(
      s,
      igla,
      [
        [0.01, 0],
        [0.02, 0.2],
        [0.023, wys - 0.17]
      ],
      7,
      ['#c4ccd6', '#e4e9ef']
    )
    both(e => {
      const t = (d: number, a: number): Vec => place(igla, a * e, 0, wys - d)
      wire(s, [t(0.175, 0.006), t(0.13, 0.024), t(0.045, 0.022), t(0, 0.003)], 0.024, '#e4e9ef', 5)
    })
  })
  const oczko = place(igla, 0, 0, wys - 0.09)
  s.as({gloss: 0.3, sway: 0.01}, () => {
    const zwis = (a: Vec, b: Vec, d: number): void => lina(s, a, b, d, 0.014, c.accent, 6)
    zwis([SZPULE[1]! + 0.14, y + 0.515, 0.03], [oczko[0], oczko[1], oczko[2] + 0.02], 0.05)
    zwis([oczko[0], oczko[1], oczko[2] - 0.02], [px + 0.13, y + 0.02, -0.2], -0.06)
    wire(
      s,
      [
        [oczko[0], oczko[1], oczko[2] + 0.02],
        [oczko[0], oczko[1], oczko[2] - 0.02]
      ],
      0.014,
      c.accent,
      4
    )
    // Nitka nawinięta na głowę szpuli
    s.cylinder(SZPULE[1]!, y + 0.533, 0, 0.03, 0.016, c.accent, {sides: 8})
  })
  // Guziki: każdy z innej koszuli
  for (const [i, [x, z, r]] of (
    [
      [l - 0.05, 0.19, 0.044],
      [l - 0.055, -0.185, 0.05],
      [0.235, 0.2, 0.042],
      [0.235, -0.2, 0.046],
      [-0.235, 0.2, 0.034],
      [-0.235, -0.2, 0.034]
    ] as const
  ).entries()) {
    const kolor = ['#3fa0d8', '#ffd23a', '#5fb568', '#f4f1e8', '#ff8a3a', '#c8323a'][i]!
    const f = frame([x, y + r * 0.95, z], [i < 2 ? 0.55 : 0, 0.38, Math.sign(z)])
    s.as({gloss: 0.8}, () => {
      drum(s, f, r, 0.014, 11, shade(kolor, 0.8), kolor)
      flat(s, odwrotnie(f), circle(r, 11), shade(kolor, 0.7))
      s.drobne(() => {
        for (const a of [-1, 1]) for (const b of [-1, 1]) flat(s, f, circle(r * 0.14, 5, a * r * 0.28, b * r * 0.28), '#23252b', 0.0155)
      })
    })
  }
  return s
}
const SZPULE = [-0.455, 0.0] as const

/** Stalowa nitka na szpulach: krążek po krążku, na zmianę na jednej i na drugiej */
function nawiniete(s: Bryla): void {
  const ile = 4
  const h = 0.1125
  for (let i = 0; i < ile * 2; i++) {
    const x = SZPULE[i % 2]!
    const y = 0.185 + 0.044 + Math.floor(i / 2) * h
    const kolor = BARWY.stal[(i + (i >> 1)) % 3]!
    s.ruch('sztuka', 0, 0, prog(i, ile * 2), () =>
      s.as({gloss: 0.95}, () => {
        // Dwa zwoje drutu na krążek: z boku widać każdy osobno
        const n = 12
        const pas = [0.188, 0.204, 0.188, 0.204, 0.188].map((r, k) => [r, (h * k) / 4] as const)
        owal(
          s,
          pas.map(([r, d]) => [r, r, y + d] as const),
          pas.map((_, k) => shade(kolor, k % 2 ? 1.16 : 0.86)),
          {x, n}
        )
        const f = frame([x, y + h, 0], [0, 1, 0], [0, 0, -1])
        const at = (k: number, r: number): Vec => place(f, Math.cos((k / n) * Math.PI * 2) * r, Math.sin((k / n) * Math.PI * 2) * r)
        for (let k = 0; k < n; k++) s.quad(at(k, 0.06), at(k, 0.188), at(k + 1, 0.188), at(k + 1, 0.06), shade(kolor, k % 2 ? 1.2 : 1.28))
      })
    )
  }
}

/** Rycerz siedzi w wagonie z wyciągniętymi nogami jak w wannie: hełm z pióropuszem, napierśnik pełen zwojów i dwa buty z przodu */
function rycerz(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#3a3d45', '#5b6069')
  const stal = c.body
  const jasna = shade(stal, 1.28)
  const ciemna = shade(stal, 0.72)
  const zloto = c.roof
  // Napierśnik: koryto z zachodzących na siebie folg, szersze u góry
  const [x0, x1] = [-0.33, 0.43]
  const ile = 5
  const profil = [
    [0.13, 0],
    [0.19, 0.055],
    [0.222, 0.15],
    [0.226, 0.25]
  ] as const
  s.as({gloss: 0.9}, () => {
    for (let i = 0; i < ile; i++) {
      const w = (x1 - x0) / ile
      const [a, b] = [x0 + i * w, x0 + (i + 1) * w + 0.012]
      both(side => {
        for (let k = 0; k < 3; k++) {
          const [[z0, h0], [z1, h1]] = [profil[k]!, profil[k + 1]!]
          // Tył każdej folgi wystaje spod następnej, więc na krawędzi łapie się światło
          const at = (x: number, z: number, h: number, d: number): Vec => [x, y + h, side * (z + d)]
          const sciana = [at(a, z0, h0, 0.012), at(b, z0, h0, 0), at(b, z1, h1, 0), at(a, z1, h1, 0.012)] as const
          const kolor = [ciemna, stal, shade(stal, 1.1)][k]!
          if (side > 0) s.quad(sciana[0], sciana[1], sciana[2], sciana[3], kolor)
          else s.quad(sciana[3], sciana[2], sciana[1], sciana[0], kolor)
          const wewn = [at(x0, z0, h0, -0.016), at(x1, z0, h0, -0.016), at(x1, z1, h1, -0.016), at(x0, z1, h1, -0.016)] as const
          if (i) continue
          if (side > 0) s.quad(wewn[3], wewn[2], wewn[1], wewn[0], '#5a2a2c')
          else s.quad(wewn[0], wewn[1], wewn[2], wewn[3], '#5a2a2c')
        }
      })
    }
    s.box((x0 + x1) / 2, y, 0, x1 - x0, 0.012, 0.24, '#4a2022', {top: '#4a2022'})
    both(side => {
      s.box((x0 + x1) / 2 + 0.004, y + 0.245, side * 0.221, x1 - x0 + 0.02, 0.022, 0.04, zloto, {bottom: true, top: shade(zloto, 1.25)})
      s.drobne(() => {
        for (let i = 0; i < ile; i++) {
          const x = x0 + ((i + 0.16) * (x1 - x0)) / ile
          for (const b of [-0.02, 0.024])
            pane(
              s,
              frame([x, y + 0.195, side * 0.2355], [0, 0.05, side], [0.7, 0.7, 0]),
              b * 0.7,
              b * 0.7,
              0.015,
              0.015,
              shade(zloto, 1.2),
              0.002
            )
        }
      })
    })
    for (const [x, e] of [
      [x0, -1],
      [x1, 1]
    ] as const) {
      const f = frame([x, y, 0], [e, 0, 0])
      plyta(
        s,
        {...f, o: place(f, 0, 0, -0.014)},
        [...profil.map(([z, h]) => [z, h] as const), ...profil.toReversed().map(([z, h]) => [-z, h] as const)],
        0.016,
        stal,
        {
          brzeg: zloto,
          tyl: '#5a2a2c'
        }
      )
    }
  })
  helm(s, c, -0.52, y)
  // Ręce oparte o krawędź: naramiennik, łokieć i pancerna rękawica
  both(side => {
    const z = side * 0.245
    s.as({gloss: 0.9}, () => {
      s.ico(-0.36, y + 0.27, side * 0.2, 0.082, [stal, jasna, shade(stal, 0.9)], {squash: 0.85})
      wire(
        s,
        [
          [-0.34, y + 0.27, side * 0.235],
          [-0.22, y + 0.235, z + side * 0.005],
          [-0.1, y + 0.285, z]
        ],
        0.058,
        stal,
        6
      )
      s.drobne(() => {
        s.ico(-0.22, y + 0.235, z + side * 0.005, 0.038, zloto)
        s.cylinder(-0.1, y + 0.262, z - side * 0.012, 0.034, 0.03, zloto, {sides: 7})
      })
      s.box(-0.055, y + 0.268, z - side * 0.016, 0.07, 0.034, 0.062, jasna, {taper: 0.82, top: shade(stal, 1.4)})
      s.drobne(() => {
        for (const k of [-0.022, 0, 0.022])
          s.box(-0.012, y + 0.262, z - side * 0.016 + k, 0.034, 0.024, 0.016, stal, {top: jasna, bottom: true})
      })
    })
  })
  // Tarcza na burcie: w herbie koło od wagonu
  both(side => {
    const f = frame([0.17, y + 0.125, side * 0.243], [0, 0.03, side])
    const ksztalt = (q: number): [number, number][] =>
      (
        [
          [0, -0.135],
          [0.07, -0.075],
          [0.1, 0.0],
          [0.1, 0.1],
          [0.045, 0.108],
          [0, 0.095],
          [-0.045, 0.108],
          [-0.1, 0.1],
          [-0.1, 0.0],
          [-0.07, -0.075]
        ] as const
      ).map(([a, b]) => [a * q, b * q])
    s.as({gloss: 0.8}, () => {
      plyta(s, f, ksztalt(1.12), 0.014, zloto)
      flat(s, f, ksztalt(0.97), c.accent, 0.018)
      flat(
        s,
        f,
        [
          [0, -0.13],
          [0.068, -0.073],
          [0.097, 0],
          [0.097, 0.097],
          [0.044, 0.105],
          [0, 0.092]
        ],
        '#f4f1e8',
        0.0195
      )
      s.drobne(() => {
        turned(
          s,
          {...f, o: place(f, 0, 0.005, 0.018)},
          [
            [0.056, 0],
            [0.05, 0.01],
            [0.036, 0.008]
          ],
          10,
          [zloto]
        )
        const g = {...f, o: place(f, 0, 0.005, 0.021)}
        for (const k of [0, 1, 2]) {
          const a = (k / 3) * Math.PI
          const [u, v] = [Math.cos(a), Math.sin(a)]
          beam(s, place(g, -u * 0.045, -v * 0.045), place(g, u * 0.045, v * 0.045), 0.01, zloto)
        }
        drum(s, g, 0.014, 0.012, 7, zloto, shade(zloto, 1.3))
      })
    })
  })
  // Nogi pod fartuchem i szpiczaste buty do góry
  both(side => {
    const z = side * 0.115
    s.as({gloss: 0.9}, () => {
      s.barrel(0.5, y + 0.085, z, 0.072, 0.16, stal, {sides: 9, cap: ciemna})
      s.drobne(() => {
        for (const x of [0.455, 0.505])
          turned(
            s,
            frame([x, y + 0.085, z], [1, 0, 0]),
            [
              [0.074, -0.01],
              [0.078, 0],
              [0.074, 0.01]
            ],
            9,
            [zloto]
          )
      })
      s.drobne(() => s.ico(0.5, y + 0.135, z, 0.05, [jasna, stal], {squash: 0.8}))
      const f = frame([0.6, y + 0.03, z], [0.26, 0.97, 0], [0, 0, -1])
      turned(
        s,
        f,
        [
          [0.05, 0],
          [0.066, 0.05],
          [0.06, 0.12],
          [0.042, 0.19],
          [0, 0.265]
        ],
        8,
        [ciemna, stal, jasna, shade(stal, 1.1)]
      )
      s.drobne(() => {
        for (const d of [0.08, 0.15])
          turned(
            s,
            f,
            [
              [0.068 - d * 0.1, d],
              [0.066 - d * 0.14, d + 0.014]
            ],
            8,
            [zloto]
          )
      })
    })
  })
  // Kopia leży wzdłuż burty, proporzec powiewa
  const kz = -0.262
  s.drobne(() => {
    beam(s, [-0.5, y + 0.045, kz], [0.62, y + 0.045, kz], 0.02, '#f4f1e8', 5)
    for (let i = 0; i < 3; i++) s.barrel(-0.36 + i * 0.36, y + 0.045, kz, 0.0115, 0.1, c.accent, {sides: 5})
  })
  return s
}

/** Hełm patrzy przed siebie (+X): przyłbica uchyla się na wybojach, a w szparze widać oczy */
function helm(s: Bryla, c: Part['c'], x: number, y: number): void {
  const stal = c.body
  const jasna = shade(stal, 1.28)
  const zloto = c.roof
  s.as({gloss: 0.9}, () => {
    // Kołnierz, kark i dzwon
    owal(
      s,
      [
        [0.17, 0.2, y],
        [0.16, 0.19, y + 0.1],
        [0.115, 0.13, y + 0.175]
      ],
      [shade(stal, 0.75), stal],
      {x, n: 12}
    )
    owal(
      s,
      [
        [0.13, 0.145, y + 0.155],
        [0.14, 0.15, y + 0.185],
        [0.125, 0.135, y + 0.205]
      ],
      [zloto, shade(zloto, 1.25)],
      {x, n: 12}
    )
    owal(
      s,
      [
        [0.115, 0.13, y + 0.2],
        [0.155, 0.165, y + 0.3],
        [0.168, 0.172, y + 0.42],
        [0.145, 0.145, y + 0.53],
        [0.085, 0.085, y + 0.6],
        [0, 0, y + 0.625]
      ],
      [shade(stal, 0.9), stal, shade(stal, 1.08), jasna, shade(stal, 1.4)],
      {x, n: 12}
    )
    // Grzebień przez środek głowy
    plyta(
      s,
      frame([x, y, -0.008], [0, 0, 1]),
      [
        [-0.17, 0.34],
        [-0.14, 0.33],
        [0.13, 0.5],
        [0.1, 0.59],
        [0, 0.645],
        [-0.1, 0.61],
        [-0.16, 0.5]
      ],
      0.016,
      zloto
    )
  })
  // Ciemna szpara, a w niej oczy
  const czolo = frame([x + 0.158, y + 0.425, 0], [1, 0.02, 0])
  pane(s, czolo, 0, 0, 0.21, 0.085, '#1a1b20', 0.004)
  both(side => {
    const bok = frame([x + 0.118, y + 0.425, side * 0.125], [0.62, 0.02, side * 0.78])
    pane(s, bok, 0, 0, 0.1, 0.085, '#1a1b20', 0.012)
    oko(s, {...czolo, o: place(czolo, side * -0.048, 0.004, 0.005)}, 0.03, [side * 0.2, -0.3])
  })
  // Przyłbica ze szpiczastym nosem; zawias jest na skroni
  s.ruch('wahacz', x, y + 0.45, 0.07, () =>
    s.as({gloss: 0.9}, () => {
      const g: Vec = [x + 0.315, y + 0.31, 0]
      const luk = (h: number, q: number): Vec[] =>
        [-1, -0.55, 0, 0.55, 1].map(t => [x + Math.cos(t * 1.25) * 0.183 * q, y + h, Math.sin(t * 1.25) * 0.186 * q])
      const [gora, dol] = [luk(0.375, 1), luk(0.215, 0.86)]
      for (let i = 0; i < 4; i++) {
        s.tri(gora[i + 1]!, g, gora[i]!, [stal, jasna, jasna, stal][i]!)
        s.tri(dol[i]!, g, dol[i + 1]!, shade(stal, 0.72))
      }
      s.tri(gora[0]!, g, dol[0]!, shade(stal, 0.95)).tri(dol[4]!, g, gora[4]!, shade(stal, 0.95))
      // Brzeg nad szparą i pod nią
      s.drobne(() => {
        for (let i = 0; i < 4; i++) beam(s, gora[i]!, gora[i + 1]!, 0.018, zloto, 4)
      })
      const brew = luk(0.485, 0.98)
      for (let i = 0; i < 4; i++) beam(s, brew[i]!, brew[i + 1]!, 0.026, jasna, 4)
      both(side => {
        const e = side > 0 ? 4 : 0
        beam(s, gora[e]!, [x + 0.01, y + 0.45, side * 0.18], 0.026, jasna, 4)
        beam(s, brew[e]!, [x + 0.01, y + 0.45, side * 0.18], 0.022, jasna, 4)
        drum(s, frame([x, y + 0.45, side * 0.165], [0, 0, side]), 0.034, 0.026, 8, zloto, shade(zloto, 1.3))
        // Dziurki, żeby było czym oddychać
        s.drobne(() => {
          // Siadają na ściance między skronią a czubkiem nosa
          const [a, b] = [gora[e]!, dol[e]!]
          const u: Vec = [g[0] - a[0], g[1] - a[1], g[2] - a[2]]
          const v: Vec = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
          const na = (t: number, k: number): Vec => {
            const q = k * (1 - t)
            return [a[0] + u[0] * t + v[0] * q, a[1] + u[1] * t + v[1] * q, a[2] + u[2] * t + v[2] * q]
          }
          const n: Vec = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
          const w = n[2] * side > 0 ? 1 : -1
          for (let i = 0; i < 6; i++)
            pane(
              s,
              frame(na(0.2 + (i % 3) * 0.17, i < 3 ? 0.35 : 0.65), [n[0] * w, n[1] * w, n[2] * w]),
              0,
              0,
              0.016,
              0.016,
              '#1a1b20',
              0.002
            )
        })
      })
    })
  )
  // Pióropusz leci do tyłu: trzy pióra, środkowe najwyższe
  const pioro: [number, number][] = [
    [0.045, 0.6],
    [0.055, 0.68],
    [0.02, 0.745],
    [-0.06, 0.772],
    [-0.14, 0.755],
    [-0.205, 0.69],
    [-0.235, 0.6],
    [-0.22, 0.46],
    [-0.19, 0.51],
    [-0.165, 0.6],
    [-0.13, 0.575],
    [-0.085, 0.645],
    [-0.01, 0.665]
  ]
  s.as({gloss: 0.05, sway: 0.02}, () => {
    for (const [e, q, kolor] of [
      [0, 1, 1.12],
      [1, 0.9, 0.9],
      [-1, 0.9, 0.9]
    ] as const)
      plyta(
        s,
        frame([x + (1 - q) * 0.02, y + 0.6 * (1 - q), e * 0.03 - 0.02], [0, 0, 1], [0, 1, 0]),
        pioro.map(([a, b]) => [a * q, b * q] as const),
        0.04,
        shade(c.accent, kolor),
        {brzeg: shade(c.accent, kolor * 1.25)}
      )
  })
  s.drobne(() => s.cylinder(x + 0.02, y + 0.6, 0, 0.036, 0.03, GOLD, {sides: 7}))
}
/** Zwoje w zbroi leżą na płask, dziurą do góry, po trzy jeden na drugim: z góry widać, że to stal, a nie beczka */
function wZbroi(s: Bryla): void {
  const h = 0.098
  const miejsca = [0.108, 0.12, 0.12].flatMap((r, k) => [-0.2, 0.05, 0.3].map(x => [x, r, k] as const))
  for (const [i, [x, r, k]] of miejsca.entries())
    s.ruch('sztuka', 0, 0, prog(i, miejsca.length), () =>
      s.as({gloss: 0.95}, () => {
        const f = frame([x, 0.2 + k * h, 0], [0, 1, 0], [0, 0, -1])
        const kolor = BARWY.stal[(i + k) % 3]!
        turned(
          s,
          f,
          [
            [r, 0.002],
            [r, h - 0.008],
            [r * 0.72, h - 0.002],
            [r * 0.42, h - 0.002],
            [r * 0.4, 0.01]
          ],
          11,
          [kolor, shade(kolor, 1.2), shade(kolor, 1.42), '#3a3f48']
        )
        s.drobne(() => {
          for (const a of [0, 2.1, 4.2]) {
            const at = (q: number, d: number): Vec => place(f, Math.cos(a) * q, Math.sin(a) * q, d)
            wire(s, [at(r + 0.001, 0.004), at(r + 0.001, h), at(r * 0.42, h)], 0.01, '#3a3d45')
          }
        })
      })
    )
}
export const STAL: Projekty = {
  'towarowy-kolyska': {model: kolyska, towar: spiace},
  'towarowy-szpulka': {model: szpulka, towar: nawiniete},
  'towarowy-rycerz': {model: rycerz, towar: wZbroi}
}
