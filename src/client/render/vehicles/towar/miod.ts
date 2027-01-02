import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, IRON, pane, place, rim, slat, STEEL, turned} from '../parts.ts'
import {cialo, gwiazdka, listek, naczynie, nity, owal, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const CIEMNY = '#2a211c'

/** Pszczoła lecąca w stronę `kier`; `k` to jej wielkość */
function pszczola(s: Bryla, at: Vec, kier: Vec, k: number): void {
  const f = frame(at, kier)
  const [zolty, skrzydlo] = ['#f7c52f', '#e9f5fb']
  turned(
    s,
    f,
    [
      [0, -0.052 * k],
      [0.018 * k, -0.04 * k],
      [0.03 * k, -0.018 * k],
      [0.032 * k, 0.004 * k],
      [0.022 * k, 0.026 * k],
      [0, 0.03 * k]
    ],
    5,
    [CIEMNY, zolty, CIEMNY, zolty, zolty]
  )
  const [gx, gy, gz] = place(f, 0, 0.006 * k, 0.038 * k)
  s.ico(gx, gy, gz, 0.022 * k, CIEMNY)
  for (const e of [1, -1]) {
    const p = (a: number, b: number, c: number): Vec => place(f, e * a * k, b * k, c * k)
    s.as({gloss: 0.9, sway: 0.03}, () =>
      listek(s, [p(0.006, 0.028, 0.006), p(0.05, 0.062, 0.012), p(0.056, 0.058, -0.02), p(0.03, 0.04, -0.03)], skrzydlo, '#cfe3ee')
    )
    s.drobne(() => {
      const [x, y, z] = p(0.012, 0.006, 0.054)
      s.box(x, y, z, 0.013 * k, 0.014 * k, 0.013 * k, '#ffffff')
      beam(s, p(0.006, 0.024, 0.044), p(0.014, 0.044, 0.056), 0.005, CIEMNY)
    })
  }
}

/** Pszczoły na drucikach krążą dookoła słupka w (x, 0) */
function karuzela(s: Bryla, x: number, y: number, r: number, k: number): void {
  s.ruch('wiatrak', x, 0, 0, () => {
    for (const [e, h] of [
      [1, 0.1],
      [-1, 0.08]
    ] as const) {
      const at: Vec = [x + e * r, y + h, 0]
      s.tube([[x, y - 0.01, 0], [x + e * r * 0.5, y + h + 0.03, 0], at], 0.0045, IRON, {sides: 3, caps: false})
      pszczola(s, at, [0, 0, -e], k)
    }
  })
}

/** Środki siedmiu komórek plastra na burcie ula; pierwsze napełniają się dolne */
const PLASTER: readonly (readonly [number, number])[] = [
  [-0.033, -0.057],
  [0.033, -0.057],
  [-0.066, 0],
  [0, 0],
  [0.066, 0],
  [-0.033, 0.057],
  [0.033, 0.057]
]
const ULE = [-0.41, -0.075, 0.26] as const
const UL = {x: 0.135, z: 0.2, dol: 0.045, gora: 0.345} as const
/** Gdzie na burcie ula wisi okienko z plastrem */
const okienko = (x: number, side: number, y: number): Frame => frame([x, y + 0.215, side * UL.z], [0, 0, side])

/** Trzy ule na wczasach: otwarte daszki, środkowy w okularach i kapeluszu, walizki spakowane, a pszczoły krążą na drucikach */
function ule(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5f6f4a', '#8fae5c')
  const kolory = [c.accent, c.body, '#f6efdd']
  for (const [k, x] of ULE.entries()) {
    const kolor = kolory[k]!
    const ciemny = shade(kolor, 0.78)
    s.as({gloss: 0.5}, () => {
      both(side => s.box(x, y, side * 0.165, 0.22, 0.04, 0.035, shade(c.roof, 0.8)))
      naczynie(
        s,
        [
          [UL.x, UL.z, y + UL.dol],
          [UL.x, UL.z, y + UL.gora]
        ],
        kolor,
        {x, kanty: true, gruba: 0.02, srodek: '#5a3a1e', brzeg: shade(kolor, 1.25)}
      )
      s.box(x, y + UL.dol - 0.012, 0, 0.29, 0.03, 0.42, c.roof, {top: shade(c.roof, 1.3), bottom: true})
    })
    both(side => {
      const f = frame([x, y + 0.195, side * UL.z], [0, 0, side])
      for (const e of [1, -1]) slat(s, f, e * 0.123, 0, 0.026, 0.3, 0.01, ciemny, shade(kolor, 1.2))
      // Wylot z deseczką do lądowania
      pane(s, f, 0, -0.108, 0.13, 0.02, CIEMNY, 0.002)
      s.box(x, y + 0.062, side * 0.228, 0.17, 0.014, 0.06, c.roof, {top: shade(c.roof, 1.45), bottom: true})
      s.drobne(() => {
        if (k !== 1) for (const b of [-0.07, 0.11]) pane(s, f, 0, b, 0.22, 0.005, ciemny, 0.001)
      })
      if (k === 1) {
        // Środkowy ma twarz: wylot to uśmiech, a nad nim okulary na słońce
        s.as({gloss: 1}, () => {
          for (const e of [1, -1]) {
            const g = {...f, o: place(f, e * 0.058, 0.055, 0.006)}
            drum(s, g, 0.05, 0.012, 8, '#16181d', '#2b2f3a')
            s.drobne(() => pane(s, g, -0.014, 0.014, 0.03, 0.012, '#8fb6d8', 0.0135))
          }
          slat(s, f, 0, 0.072, 0.05, 0.014, 0.018, '#16181d')
          for (const e of [1, -1]) slat(s, f, e * 0.118, 0.07, 0.03, 0.014, 0.02, '#16181d')
        })
        s.drobne(() => {
          for (const e of [1, -1]) {
            drum(s, {...f, o: place(f, e * 0.085, -0.035)}, 0.02, 0.003, 6, '#f08a5a')
            slat(s, {...f, o: place(f, e * 0.07, -0.096)}, 0, 0, 0.018, 0.03, 0.004, CIEMNY, CIEMNY)
          }
        })
        return
      }
      // Okienko z plastrem: puste komórki czekają na miód
      const o = okienko(x, side, y)
      const szesc = circle(0.118, 6, 0, 0, 0)
      flat(s, o, szesc, '#8a5a24', 0.004)
      for (let i = 0; i < 6; i++) {
        const [a, b] = [szesc[i]!, szesc[(i + 1) % 6]!]
        s.quad(place(o, ...a), place(o, ...b), place(o, b[0] * 0.93, b[1] * 0.93, 0.016), place(o, a[0] * 0.93, a[1] * 0.93, 0.016), c.roof)
        s.quad(
          place(o, a[0] * 0.93, a[1] * 0.93, 0.016),
          place(o, b[0] * 0.93, b[1] * 0.93, 0.016),
          place(o, b[0] * 0.87, b[1] * 0.87, 0.004),
          place(o, a[0] * 0.87, a[1] * 0.87, 0.004),
          shade(c.roof, 1.3)
        )
      }
      s.drobne(() => {
        for (const [a, b] of PLASTER) flat(s, o, circle(0.0325, 6, a, b, Math.PI / 6), '#4a2c12', 0.0055)
      })
      // Malowany kwiatek na białym ulu
      if (k === 2)
        s.drobne(() => {
          for (const e of [1, -1]) {
            const g = {...f, o: place(f, e * 0.09, -0.075)}
            gwiazdka(s, g, 0.022, 6, c.accent, {wglebienie: 0.5, lift: 0.003})
            gwiazdka(s, g, 0.009, 4, c.body, {wglebienie: 0.7, lift: 0.005})
          }
        })
    })
    if (k === 1) kapelusz(s, x - 0.12, y + UL.gora, c.accent)
    else daszek(s, x - UL.x, y + UL.gora, k ? c.body : '#f6efdd')
  }
  // Słupki z karuzelą pszczół stoją między ulami, na tyle wysokie, żeby pszczoły nie zawadzały o daszki
  for (const [x, h] of [
    [(ULE[0] + ULE[1]) / 2, 0.6],
    [(ULE[1] + ULE[2]) / 2, 0.59]
  ] as const) {
    beam(s, [x, y, 0], [x, y + h, 0], 0.014, c.roof, 5)
    s.ico(x, y + h, 0, 0.016, GOLD)
    karuzela(s, x, y + h, 0.2, 1.25)
  }
  walizki(s, l - 0.1, y, c.accent, c.body)
  return s
}

/** Dwuspadowy daszek ula odchylony na zawiasie wokół krawędzi (x, y) */
function daszek(s: Bryla, x: number, y: number, kolor: string): void {
  // Sam daszek leży na boku: okap stoi pionowo nad zawiasem, a kalenica patrzy do tyłu
  const [cos, sin] = [Math.cos(1.66), Math.sin(1.66)]
  const at = (a: number, h: number, z: number): Vec => [x + a * cos - h * sin, y + a * sin + h * cos, z]
  const [d, z] = [0.29, 0.215]
  const spod = shade(kolor, 0.72)
  const pas = (a: readonly [number, number], b: readonly [number, number], k: string): void => {
    s.quad(at(a[0], a[1], z), at(b[0], b[1], z), at(b[0], b[1], -z), at(a[0], a[1], -z), k)
  }
  s.as({gloss: 0.5}, () => {
    both(side => {
      const q = (a: number, h: number): Vec => at(a, h, side * z)
      const sciana = [q(0, 0), q(d, 0), q(d, 0.022), q(d / 2, 0.082), q(0, 0.022)]
      const widok = side > 0 ? sciana : sciana.reverse()
      flatFan(s, widok, shade(kolor, 0.9))
    })
    pas([0, 0.022], [0, 0], spod)
    pas([d, 0], [d, 0.022], kolor)
    pas([d, 0.022], [d / 2, 0.082], shade(kolor, 1.12))
    pas([d / 2, 0.082], [0, 0.022], kolor)
    pas([0, 0], [d, 0], '#a8763f')
  })
  s.drobne(() => {
    const f = frame(at(d / 2, -0.001, 0), [sin, -cos, 0], [cos, sin, 0])
    rim(s, f, 0, 0, 0.33, 0.2, 0.014, 0.012, '#8a5a30')
    both(side => beam(s, at(0.16, 0, side * 0.19), [x + 0.13, y + 0.004, side * 0.19], 0.008, STEEL))
  })
}
function flatFan(s: Bryla, punkty: readonly Vec[], kolor: string): void {
  for (let i = 1; i < punkty.length - 1; i++) s.tri(punkty[0]!, punkty[i]!, punkty[i + 1]!, kolor)
}

/** Słomkowy kapelusz zsunięty na tył głowy */
function kapelusz(s: Bryla, x: number, y: number, wstazka: string): void {
  const [sloma, jasna] = ['#e3bf72', '#f3d793']
  const f = frame([x - 0.005, y + 0.12, 0], [-0.88, 0.47, 0], [0.47, 0.88, 0])
  turned(
    s,
    f,
    [
      [0, 0.006],
      [0.14, 0],
      [0.185, -0.012],
      [0.185, -0.004],
      [0.098, 0.016],
      [0.092, 0.038],
      [0.08, 0.082],
      [0, 0.092]
    ],
    10,
    ['#c99f55', '#c99f55', jasna, sloma, wstazka, jasna, sloma]
  )
}

/** Walizki z naklejkami i pszczoła, która pilnuje biletu grupowego */
function walizki(s: Bryla, x: number, y: number, a: string, b: string): void {
  s.as({gloss: 0.4}, () => {
    for (const [dx, h0, w, h, d, kolor] of [
      [0, 0, 0.15, 0.13, 0.36, '#9a5c34'],
      [-0.005, 0.13, 0.13, 0.095, 0.27, shade(a, 1.05)]
    ] as const) {
      s.bevel(x + dx, y + h0, 0, w, h, d, kolor, {r: 0.014, top: shade(kolor, 1.2), edge: shade(kolor, 1.35)})
      s.drobne(() => {
        const pasek = shade(kolor, 0.62)
        for (const e of [1, -1]) s.box(x + dx, y + h0, e * d * 0.3, w + 0.006, h + 0.004, 0.022, pasek, {top: shade(kolor, 0.8)})
        const f = frame([x + dx + w / 2, y + h0 + h / 2, 0], [1, 0, 0])
        rim(s, f, 0, h * 0.18, 0.05, 0.012, 0.01, 0.016, CIEMNY)
        for (const e of [1, -1]) slat(s, f, e * d * 0.16, h * 0.1, 0.022, 0.022, 0.008, GOLD)
      })
    }
  })
  s.drobne(() =>
    both(side => {
      const f = frame([x, y + 0.062, side * 0.18], [0, 0, side])
      drum(s, {...f, o: place(f, -0.03, 0.012)}, 0.028, 0.003, 8, b)
      pane(s, f, 0.032, -0.008, 0.05, 0.036, '#f4f1e8', 0.003)
      pane(s, f, 0.032, -0.002, 0.036, 0.01, '#d8432f', 0.0045)
    })
  )
  pszczola(s, [x - 0.005, y + 0.262, 0.05], [0.5, 0.25, 0.8], 1.35)
  s.drobne(() => {
    // Bilet w łapce
    const f = frame([x + 0.045, y + 0.262, 0.1], [0.3, 0.3, 1])
    pane(s, f, 0, 0, 0.06, 0.034, '#fff3c8', 0.002)
    pane(s, {...f, n: [-f.n[0], -f.n[1], -f.n[2]], r: [-f.r[0], -f.r[1], -f.r[2]]}, 0, 0, 0.06, 0.034, '#e5d6a0', 0.002)
    pane(s, f, 0, 0.004, 0.044, 0.005, '#d8432f', 0.003)
  })
}

/** Wierzch miodu: gładka tafla, lekko wypukła, podnosi się razem z zapełnieniem */
function tafla(s: Bryla, [x, half, z]: readonly [number, number, number], dno: number, y: number, kanty: boolean): void {
  const m = BARWY.miod
  const ciemny = shade(m[2]!, 0.9)
  s.ruch('poziom', y - dno, 1, 1, () =>
    s.as({gloss: 0.55, neon: 0.22}, () =>
      owal(
        s,
        [
          [half, z, y],
          [half * 0.72, z * 0.72, y + 0.01],
          [half * 0.3, z * 0.34, y + 0.016],
          [0, 0, y + 0.018]
        ],
        [ciemny, m[2]!, m[0]!],
        {x, kanty, n: 16}
      )
    )
  )
}

/** Miód w komórkach plastra i to, co się już nie zmieściło i spływa po ulu */
function miodWUlach(s: Bryla): void {
  const y = 0.185
  const n = PLASTER.length * 2
  for (const [j, k] of [0, 2].entries())
    for (const [i, [a, b]] of PLASTER.entries())
      s.ruch('sztuka', 0, 0, prog(i * 2 + j, n), () =>
        s.as({gloss: 1, neon: 0.3}, () =>
          both(side => {
            const f = {...okienko(ULE[k]!, side, y)}
            const at = circle(0.0325, 6, a, b, Math.PI / 6)
            const srodek = place(f, a, b, 0.017)
            for (let m = 0; m < 6; m++) s.tri(srodek, place(f, ...at[m]!, 0.008), place(f, ...at[(m + 1) % 6]!, 0.008), BARWY.miod[m % 3]!)
          })
        )
      )
  for (const x of ULE) tafla(s, [x, UL.x - 0.019, UL.z - 0.019], y + UL.dol + 0.02, y + UL.gora - 0.018, true)
  for (const [i, x] of ULE.entries())
    s.ruch('sztuka', 0, 0, 0.9 + i * 0.03, () =>
      both(side => zaciek(s, [x + side * 0.05, y + UL.gora + 0.006, side * 0.185], side, [0.05, 0.1, 0.035]))
    )
}

/** Zacieki miodu przez brzeg: każdy sopel ma swoją długość */
function zaciek(s: Bryla, [x, y, z]: Vec, side: number, dlugie: readonly number[], kroki = 0.04): void {
  s.as({gloss: 1, neon: 0.2}, () => {
    for (const [i, d] of dlugie.entries()) {
      const a = x + (i - (dlugie.length - 1) / 2) * kroki
      const f = frame([a, y, z + side * 0.017], [0, 0, side])
      const w = kroki * 0.5
      s.box(a, y - 0.004, z, kroki, 0.012, 0.04, BARWY.miod[1]!)
      flat(
        s,
        f,
        [
          [-w, 0.006],
          [-w * 0.8, -d * 0.7],
          [0, -d],
          [w * 0.8, -d * 0.7],
          [w, 0.006]
        ],
        BARWY.miod[i % 2]!,
        0.01
      )
    }
  })
}

const BARYLKA = {x: -0.005, half: 0.335, z: 0.205, h: 0.345} as const

/** Miś siedzi na końcu wagonu i obejmuje wielką baryłkę miodu, a chochla i beczułki stoją z przodu */
function mis(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4f6b3a', '#86a850')
  const [futro, jasne, ciemne] = [c.body, shade(c.body, 1.22), shade(c.body, 0.78)]
  const bx = -0.465
  // Tułów: gruszka, bo miodu jest mniej, a misia więcej
  s.as({gloss: 0.1}, () => {
    owal(
      s,
      [
        [0.17, 0.19, y],
        [0.235, 0.245, y + 0.07],
        [0.245, 0.25, y + 0.17],
        [0.2, 0.215, y + 0.3],
        [0.13, 0.155, y + 0.41],
        [0.06, 0.08, y + 0.45]
      ],
      [ciemne, futro, jasne, futro, jasne],
      {x: bx, n: 12}
    )
    s.ico(bx - 0.235, y + 0.09, 0, 0.05, [jasne, futro])
    both(side => {
      // Nogi po obu stronach beczki, z podeszwami do przodu
      cialo(
        s,
        [
          [bx - 0.02, 0, 0, y + 0.07],
          [bx + 0.02, 0.085, 0.05, y + 0.085],
          [bx + 0.2, 0.072, 0.052, y + 0.072],
          [bx + 0.34, 0.058, 0.046, y + 0.06]
        ],
        [futro, jasne, futro],
        {z: side * 0.23, n: 8}
      )
      cialo(
        s,
        [
          [bx + 0.32, 0.06, 0.042, y + 0.07],
          [bx + 0.35, 0.092, 0.054, y + 0.092],
          [bx + 0.395, 0.086, 0.05, y + 0.092],
          [bx + 0.41, 0, 0, y + 0.092]
        ],
        [futro, jasne, '#e5b98a'],
        {z: side * 0.23, n: 8}
      )
      s.drobne(() => {
        const f = frame([bx + 0.407, y + 0.088, side * 0.23], [1, 0, 0])
        drum(s, {...f, o: place(f, 0, -0.018)}, 0.03, 0.006, 6, ciemne)
        for (const [a, b] of [
          [-0.027, 0.02],
          [0, 0.034],
          [0.027, 0.02]
        ] as const)
          drum(s, {...f, o: place(f, a, b)}, 0.011, 0.002, 5, ciemne)
      })
      // Ramiona obejmują beczkę
      const lapa: Vec[] = [
        [bx + 0.03, y + 0.335, side * 0.15],
        [bx + 0.13, y + 0.315, side * 0.215],
        [bx + 0.3, y + 0.262, side * 0.234],
        [bx + 0.47, y + 0.232, side * 0.236]
      ]
      s.tube(lapa, 0.062, jasne, {sides: 6, r2: 0.046})
      s.ico(bx + 0.5, y + 0.226, side * 0.238, 0.052, [futro, jasne], {squash: 0.95})
      s.drobne(() => {
        for (const k of [-0.026, 0, 0.026]) s.box(bx + 0.546, y + 0.212 + k, side * 0.244, 0.022, 0.012, 0.014, '#f4e3c4', {bottom: true})
      })
    })
  })
  // Chusta pod brodą, zawiązana z tyłu: bez śliniaka nie ma jedzenia
  s.as({gloss: 0.1}, () => {
    owal(
      s,
      [
        [0.16, 0.18, y + 0.375],
        [0.158, 0.178, y + 0.425],
        [0.1, 0.12, y + 0.44]
      ],
      [c.accent, shade(c.accent, 1.2)],
      {x: bx, n: 12}
    )
    for (const e of [1, -1])
      listek(
        s,
        [
          [bx - 0.14, y + 0.42, 0],
          [bx - 0.215, y + 0.455 - (e > 0 ? 0 : 0.03), e * 0.085],
          [bx - 0.205, y + 0.385, e * 0.075]
        ],
        c.accent
      )
  })
  glowaMisia(s, bx + 0.03, y + 0.54, c.body)
  // Baryłka z klepek
  const b = BARYLKA
  const klepka = '#b9803f'
  s.as({gloss: 0.5}, () => {
    naczynie(
      s,
      [
        [b.half - 0.045, b.z - 0.035, y],
        [b.half, b.z, y + 0.13],
        [b.half, b.z, y + 0.2],
        [b.half - 0.035, b.z - 0.025, y + b.h]
      ],
      [klepka, shade(klepka, 1.12), shade(klepka, 1.05)],
      {x: b.x, n: 16, gruba: 0.022, srodek: '#6b4420', brzeg: '#e0b070'}
    )
  })
  s.drobne(() => {
    for (const [q0, q1, h, w] of [
      [0.036, 0.027, 0.03, 0.026],
      [0.006, 0, 0.107, 0.022],
      [0.001, 0.008, 0.207, 0.022],
      [0.024, 0.031, 0.29, 0.026]
    ] as const)
      owal(
        s,
        [
          [b.half - q0 + 0.005, b.z - q0 * 0.75 + 0.005, y + h],
          [b.half - q1 + 0.005, b.z - q1 * 0.75 + 0.005, y + h + w]
        ],
        '#6a7079',
        {x: b.x, n: 16}
      )
    // Szpary między klepkami
    for (let i = 0; i < 16; i++) {
      const at = (e: number, h: number): Vec => {
        const a = ((i + 0.5 + e * 0.045) / 16) * Math.PI * 2
        return [b.x + Math.cos(a) * b.half * 0.985, y + h, -Math.sin(a) * b.z * 0.985]
      }
      s.quad(at(-1, 0.131), at(1, 0.131), at(1, 0.205), at(-1, 0.205), shade(klepka, 0.6))
    }
    both(side => {
      const f = frame([0.19, y + 0.165, side * 0.172], [0.34, 0, side])
      pane(s, f, 0, 0, 0.17, 0.075, '#fff3d8', 0.014)
      write(s, f, 'MIÓD', 0.045, '#8a4a1c', {lift: 0.0155, bold: 1.3})
      nity(s, {...f, o: place(f, 0, 0, 0.014)}, [-0.076, 0], [0.076, 0], 2, 0.006, GOLD)
    })
  })
  chochla(s, 0.385, y)
  // Kałuża miodu, w której stoi chochla, i ślady łap
  s.as({gloss: 1}, () => {
    const g = frame([0.37, y + 0.002, 0.1], [0, 1, 0], [0, 0, -1])
    flat(
      s,
      g,
      circle(1, 9).map(([a, q], i) => [a * (0.05 + (i % 3) * 0.012), q * (0.1 + (i % 2) * 0.03)]),
      BARWY.miod[0]!
    )
  })
  // Próg, żeby beczułki nie zjechały
  s.box(l - 0.008, y, 0, 0.016, 0.05, 0.44, c.roof, {top: shade(c.roof, 1.2)})
  both(side => s.box(0.585, y, side * 0.222, 0.3, 0.05, 0.016, c.roof, {top: shade(c.roof, 1.2)}))
  return s
}

/** Głowa misia: kiwa się z zadowolenia, a na pyszczku ma ślady miodu */
function glowaMisia(s: Bryla, x: number, y: number, futro: string): void {
  const jasny = '#dcb387'
  s.ruch('wahacz', x - 0.04, y - 0.1, 0.09, () => {
    s.as({gloss: 0.1}, () => {
      s.ico(x, y, 0, 0.155, [futro, shade(futro, 1.1), shade(futro, 0.95)], {detail: 1, squash: 0.92})
      for (const e of [1, -1]) {
        const f = frame([x - 0.03, y + 0.118, e * 0.108], [1, 0.1, e * 0.25])
        turned(
          s,
          f,
          [
            [0, -0.022],
            [0.054, -0.014],
            [0.05, 0.016],
            [0.032, 0.014],
            [0, 0.008]
          ],
          7,
          [shade(futro, 0.9), futro, shade(futro, 1.15), jasny]
        )
      }
      cialo(
        s,
        [
          [x + 0.08, 0.075, 0.085, y - 0.03],
          [x + 0.155, 0.062, 0.072, y - 0.036],
          [x + 0.19, 0.03, 0.036, y - 0.03],
          [x + 0.195, 0, 0, y - 0.03]
        ],
        [jasny, shade(jasny, 1.08), jasny],
        {n: 9}
      )
    })
    s.as({gloss: 0.9}, () => s.ico(x + 0.19, y - 0.002, 0, 0.026, '#241a16', {squash: 0.8}))
    for (const e of [1, -1]) {
      const f = frame([x + 0.118, y + 0.045, e * 0.066], [0.86, 0.3, e * 0.45])
      s.as({gloss: 1}, () => drum(s, f, 0.021, 0.014, 7, '#1d1512'))
      s.drobne(() => {
        drum(s, {...f, o: place(f, 0.005, 0.007, 0.014)}, 0.007, 0.002, 5, '#ffffff')
        beam(s, [x + 0.108, y + 0.092, e * 0.04], [x + 0.098, y + 0.084, e * 0.085], 0.012, shade(futro, 0.6))
        // Uśmiech
        beam(s, [x + 0.17, y - 0.064, e * 0.008], [x + 0.13, y - 0.056, e * 0.062], 0.008, '#4a2a1c')
      })
    }
    // Miód na pyszczku, bo ktoś już próbował
    s.as({gloss: 1, neon: 0.15}, () => {
      const m = BARWY.miod
      s.ico(x + 0.155, y - 0.075, 0.022, 0.03, [m[0]!, m[1]!], {squash: 0.6})
      s.ico(x + 0.13, y - 0.068, -0.042, 0.022, m[1]!)
      s.drobne(() => {
        s.cylinder(x + 0.16, y - 0.135, 0.022, 0.004, 0.055, m[0]!, {sides: 5, r2: 0.011})
        s.ico(x + 0.16, y - 0.137, 0.022, 0.011, m[1]!)
      })
    })
  })
}

/** Drewniana chochla do miodu, wyższa od beczki, cała w miodzie */
function chochla(s: Bryla, x: number, y: number): void {
  const [drewno, m] = ['#c98d4a', BARWY.miod]
  s.as({gloss: 0.4}, () => {
    beam(s, [x + 0.02, y, 0.1], [x - 0.01, y + 0.46, 0.03], 0.026, drewno, 6)
    const f = frame([x - 0.0075, y + 0.43, 0.034], [-0.065, 1, -0.152], [1, 0, 0])
    s.drobne(() => {
      for (const [k, r] of [0.05, 0.065, 0.062, 0.046].entries()) {
        const g = {...f, o: place(f, 0, 0, 0.005 + k * 0.042)}
        turned(
          s,
          g,
          [
            [0.03, 0],
            [r, 0.006],
            [r, 0.021],
            [0.03, 0.027]
          ],
          7,
          [shade(drewno, 0.75), drewno, shade(drewno, 1.25)]
        )
      }
    })
    // Miód między żebrami i kropla, która jeszcze nie spadła
    s.as({gloss: 1, neon: 0.2}, () => {
      drum(s, f, 0.045, 0.17, 7, m[0]!, m[1]!)
      const [a, b, d] = place(f, 0, 0, 0.17)
      s.ico(a, b, d, 0.036, [m[0]!, m[1]!], {squash: 0.7})
      s.drobne(() => {
        const [e, g, h] = place(f, 0.05, 0, 0.03)
        s.cylinder(e, g - 0.12, h, 0.012, 0.13, m[1]!, {sides: 5, r2: 0.005})
        s.ico(e, g - 0.122, h, 0.014, m[0]!)
      })
    })
  })
}

/** Gdy baryłka jest pełna, miód przelewa się przez brzeg */
function miodWBarylce(s: Bryla): void {
  tafla(s, [BARYLKA.x, BARYLKA.half - 0.055, BARYLKA.z - 0.045], 0.27, 0.185 + BARYLKA.h - 0.022, false)
  for (const [i, x] of [-0.02, 0.12, -0.16].entries())
    s.ruch('sztuka', 0, 0, 0.88 + i * 0.04, () =>
      both(side => {
        const z = (BARYLKA.z - 0.022) * Math.sqrt(1 - ((x * side - BARYLKA.x) / (BARYLKA.half - 0.03)) ** 2)
        zaciek(s, [x * side, 0.185 + BARYLKA.h + 0.006, side * (z - 0.012)], side, i ? [0.04, 0.07] : [0.05, 0.085, 0.045], 0.034)
      })
    )
}

export const MIOD: Projekty = {
  'towarowy-ule': {model: ule, towar: miodWUlach},
  'towarowy-mis': {model: mis, loze: [{x: 0.58, half: 0.145, z: 0.2, dno: 0.187, gora: 0.44}], towar: miodWBarylce}
}
