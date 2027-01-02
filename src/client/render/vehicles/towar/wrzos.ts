import {chance, hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, pane, place, turned, wire} from '../parts.ts'
import {listek, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Cienka gałązka: od dołu zielona, a czubek cały w kwiatach, każda ścianka w swoim odcieniu */
export function galazka(s: Bryla, at: Vec, kier: Vec, h: number, r: number, [lodyga, ...kwiat]: readonly string[], ziarno: number): void {
  const f = frame(at, kier, [1, 0, 0])
  const p = (i: number, q: number, up: number): Vec => {
    const a = (i / 3) * Math.PI * 2 + ziarno
    return place(f, Math.cos(a) * r * q, Math.sin(a) * r * q, up * h)
  }
  const czubek = place(f, 0, 0, h)
  for (let i = 0; i < 3; i++) {
    const [a, b, d, e] = [p(i, 0.35, 0), p(i + 1, 0.35, 0), p(i + 1, 1, 0.46), p(i, 1, 0.46)]
    s.tri(a, b, d, lodyga!).tri(a, d, e, shade(lodyga!, 1.18))
    s.tri(e, d, czubek, kwiat[hash(ziarno, i, 2) % kwiat.length]!)
  }
}

/** Kępa: niska poduszka z liści, a z niej gałązki na wszystkie strony. Druga połowa gałązek dorasta trochę później. */
function kepa(
  s: Bryla,
  [x, y, z]: Vec,
  o: {r: number; h: number; ile: number; ziarno: number; od: number; do: number; grube: number},
  barwy: (i: number) => readonly string[]
): void {
  const rysuj = (pol: number): void => {
    for (let i = pol; i < o.ile; i += 2) {
      const a = i * 2.39996 + o.ziarno
      const q = Math.sqrt((i + 0.3) / o.ile)
      const [u, v] = [Math.cos(a) * q, Math.sin(a) * q]
      const h = o.h * (1.08 - q * q * 0.42) * (0.84 + chance(i, o.ziarno, 5) * 0.32)
      const at: Vec = [x + u * o.r * 0.8, y + o.r * 0.16 * (1 - q), z + v * o.r * 0.8]
      galazka(s, at, [u * 0.62, 1, v * 0.62], h, o.grube, barwy(i + o.ziarno * 7), i + o.ziarno)
    }
  }
  s.ruch('sztuka', 0, 0, o.od, () => {
    const [lisc] = barwy(0)
    s.ico(x, y, z, o.r, [lisc!, shade(lisc!, 0.86), shade(lisc!, 1.14)], {squash: 0.6, jag: 0.12, seed: o.ziarno, flat: 0.3})
    rysuj(0)
  })
  s.ruch('sztuka', 0, 0, o.do, () => rysuj(1))
}

const KWIATY = [
  [BARWY.wrzos[1]!, '#d79fcb'],
  ['#b56ba8', '#cf8fc2'],
  ['#d193c6', '#e6bade']
] as const
/** Barwy gałązki wrzosu: najpierw łodyga, potem kwiaty */
const odmiana = (i: number): readonly string[] => [i % 2 ? '#67874a' : '#56743a', ...KWIATY[hash(i, 19) % 3]!]

// --- Trzy doniczki ---

const DONICE = [-0.395, -0.03, 0.335] as const
const DONICA = {r: 0.174, h: 0.27, ziemia: 0.242} as const

/** Trzy gliniane doniczki z humorami, a nad nimi buja się konewka: dziś środa */
function doniczki(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6d5138', '#b08d62')
  // Kratka desek, jak na balkonie
  s.drobne(() => {
    const f = frame([0, y, 0], [0, 1, 0], [0, 0, -1])
    for (let i = 0; i < 9; i++) pane(s, f, -l + 0.065 + i * ((2 * l - 0.13) / 8), 0, 0.008, 0.46, '#7d5f40', 0.002)
  })
  const n = 12
  for (const [k, x] of DONICE.entries()) {
    const glina = shade(c.body, [1, 1.12, 0.92][k]!)
    const pas = k === 1 ? c.accent : c.roof
    s.as({gloss: 0.15}, () => {
      s.lathe(
        x,
        y,
        0,
        [
          [0.14, 0],
          [0.172, 0.028],
          [0.112, 0.014]
        ],
        [c.roof, shade(c.roof, 1.25)],
        n
      )
      s.lathe(
        x,
        y,
        0,
        [
          [0.108, 0.014],
          [0.136, 0.11],
          [0.152, 0.198],
          [DONICA.r, 0.202],
          [DONICA.r + 0.002, DONICA.h],
          [0.154, DONICA.h + 0.002],
          [0.15, DONICA.ziemia],
          [0, DONICA.ziemia + 0.008]
        ],
        [shade(glina, 0.92), glina, shade(glina, 0.7), glina, shade(glina, 1.3), shade(glina, 0.6), '#4a3526'],
        n
      )
    })
    const at = (i: number, h: number): Vec => {
      const a = (i / n) * Math.PI * 2
      return [x + Math.cos(a) * (DONICA.r - 0.0015), y + h, -Math.sin(a) * (DONICA.r - 0.0015)]
    }
    s.drobne(() => {
      // Rzeźbiony brzeg: ząbki w kolorze glazury
      for (let i = 0; i < n; i++) s.tri(at(i + 0.1, 0.212), at(i + 0.9, 0.212), at(i + 0.5, 0.258), pas)
      // Grudki ziemi
      for (let i = 0; i < 6; i++) {
        const a = i * 1.9 + k
        const ziemia = i % 2 ? '#5d4431' : '#6b5038'
        s.cylinder(x + Math.cos(a) * 0.085, y + DONICA.ziemia, Math.sin(a) * 0.085, 0.024, 0.02, ziemia, {sides: 4, r2: 0, turn: a})
      }
    })
    both(side => mina(s, frame([x, y + 0.108, side * 0.1315], [0, -0.3, side]), k, shade(glina, 0.42), shade(glina, 1.35)))
  }
  konewka(s, (DONICE[0] + DONICE[1]) / 2, y, c)
  kalendarz(s, l - 0.045, y, c)
  return s
}

/** Mina wyrzeźbiona w glinie: pierwsza śpi, druga czeka na wodę, trzecia się obraziła */
function mina(s: Bryla, f: Frame, k: number, ciemny: string, jasny: string): void {
  const kreska = (punkty: readonly (readonly [number, number])[], t: number): void =>
    wire(
      s,
      punkty.map(([a, b]) => place(f, a, b, 0.004 - Math.abs(a) * 0.12)),
      t,
      ciemny
    )
  const r = f.n[2] > 0 ? 1 : -1
  for (const e of [1, -1]) {
    const x = e * 0.046
    const o = {...f, o: place(f, x, 0.022, -0.004)}
    if (k === 0)
      kreska(
        [
          [x - 0.022, 0.026],
          [x, 0.014],
          [x + 0.022, 0.026]
        ],
        0.01
      )
    else {
      drum(s, o, 0.021, 0.009, 8, '#e9e2d2', '#fbf6ea')
      s.drobne(() => drum(s, {...o, o: place(o, k === 2 ? r * 0.008 : 0, k === 2 ? -0.003 : 0.007, 0.009)}, 0.011, 0.002, 6, '#1d1512'))
    }
    s.drobne(() => {
      if (k === 2)
        kreska(
          [
            [x - e * 0.024, 0.036],
            [x + e * 0.022, 0.056]
          ],
          0.011
        )
      if (k === 1)
        kreska(
          [
            [x - 0.018, 0.054],
            [x + 0.018, 0.054]
          ],
          0.008
        )
      drum(s, {...f, o: place(f, e * 0.066, -0.012, -0.012)}, 0.014, 0.006, 6, jasny)
    })
  }
  if (k === 1) drum(s, {...f, o: place(f, 0, -0.03, -0.004)}, 0.016, 0.008, 7, ciemny, '#3a1c14')
  else
    kreska(
      (k
        ? [
            [-0.026, -0.042],
            [-0.01, -0.03],
            [0.01, -0.03],
            [0.026, -0.042]
          ]
        : [
            [-0.026, -0.024],
            [-0.01, -0.036],
            [0.01, -0.036],
            [0.026, -0.024]
          ]) as [number, number][],
      0.01
    )
}

/** Konewka na drewnianej huśtawce: kołysze się w drodze i niby podlewa środkową doniczkę */
function konewka(s: Bryla, x: number, y: number, c: Part['c']): void {
  const [drewno, h] = ['#8a5f38', 0.73]
  both(side => {
    for (const e of [1, -1]) beam(s, [x + e * 0.04, y, side * 0.2], [x + e * 0.008, y + h + 0.02, side * 0.16], 0.022, drewno, 4)
    s.drobne(() => beam(s, [x - 0.03, y + 0.33, side * 0.183], [x + 0.03, y + 0.33, side * 0.183], 0.014, shade(drewno, 1.2), 4))
  })
  s.barrel(x, y + h, 0, 0.014, 0.38, shade(drewno, 1.2), {along: 'z', sides: 6})
  const blacha = c.accent
  s.ruch('wahacz', x, y + h, 0.2, () => {
    s.drobne(() => {
      for (const e of [1, -1]) beam(s, [x, y + h, e * 0.03], [x - 0.005, y + 0.645, e * 0.004], 0.008, '#d8c49c')
    })
    s.as({gloss: 0.8}, () => {
      const o: Vec = [x - 0.035, y + 0.49, 0]
      s.lathe(
        o[0],
        o[1],
        o[2],
        [
          [0, 0],
          [0.07, 0],
          [0.078, 0.012],
          [0.066, 0.105],
          [0.056, 0.108],
          [0.05, 0.085],
          [0, 0.085]
        ],
        [shade(blacha, 0.6), shade(blacha, 1.2), blacha, shade(blacha, 1.35), shade(blacha, 0.6), '#5f95b5'],
        10
      )
      // Pałąk i ucho z tyłu
      wire(
        s,
        [
          [o[0] + 0.055, o[1] + 0.1, 0],
          [o[0] + 0.045, o[1] + 0.15, 0],
          [o[0], o[1] + 0.165, 0],
          [o[0] - 0.05, o[1] + 0.145, 0],
          [o[0] - 0.1, o[1] + 0.09, 0],
          [o[0] - 0.07, o[1] + 0.03, 0]
        ],
        0.016,
        shade(blacha, 1.25),
        5
      )
      // Dziobek z sitkiem
      const koniec: Vec = [o[0] + 0.195, o[1] + 0.125, 0]
      s.tube([[o[0] + 0.06, o[1] + 0.035, 0], [o[0] + 0.12, o[1] + 0.075, 0], koniec], 0.021, blacha, {sides: 6, r2: 0.012, caps: false})
      const f = frame(koniec, [0.86, 0.1, 0])
      turned(
        s,
        f,
        [
          [0.012, -0.01],
          [0.04, 0.025],
          [0.04, 0.034],
          [0, 0.038]
        ],
        8,
        [blacha, shade(blacha, 1.3), GOLD]
      )
      s.drobne(() => {
        for (const [a, b] of circle(0.022, 5)) drum(s, {...f, o: place(f, a, b, 0.034)}, 0.004, 0.003, 4, '#4a3a20')
        both(side => {
          const g = frame([o[0], o[1] + 0.055, side * 0.07], [0, 0.1, side])
          for (const [a, b] of [
            [0, 0.014],
            [-0.028, -0.016],
            [0.028, -0.016]
          ] as const)
            flat(s, g, circle(0.011, 7, a, b), '#f4f1e8', 0.004)
        })
      })
    })
  })
}

/** Kartka z kalendarza: środa, czyli podlewanie */
function kalendarz(s: Bryla, x: number, y: number, c: Part['c']): void {
  beam(s, [x, y, 0.14], [x, y + 0.24, 0.14], 0.016, '#8a5f38', 4)
  s.box(x, y + 0.22, 0.14, 0.088, 0.115, 0.014, '#8a5f38', {bottom: true})
  s.drobne(() => {
    for (const e of [1, -1]) {
      const f = frame([x, y + 0.277, 0.14 + e * 0.007], [0, 0, e])
      pane(s, f, 0, -0.002, 0.078, 0.1, '#fffaf0', 0.002)
      pane(s, f, 0, 0.037, 0.078, 0.022, '#d0342a', 0.0035)
      write(s, f, 'ŚR', 0.042, c.accent, {lift: 0.0035, bold: 1.3})
    }
  })
}

/** W każdej doniczce rośnie kępa wrzosu z trzech części, dosadzanych na zmianę */
function wDoniczkach(s: Bryla): void {
  const ile = 9
  for (let j = 0; j < ile; j++) {
    const k = [1, 0, 2][j % 3]!
    const i = Math.floor(j / 3)
    const a = i * 2.1 + k
    // Pod konewką wrzos jest niższy, żeby jej nie trącał
    const h = [0.165, 0.16, 0.2][k]!
    kepa(
      s,
      [DONICE[k]! + Math.cos(a) * 0.058, 0.185 + DONICA.ziemia, Math.sin(a) * 0.058],
      {r: 0.085, h, ile: 12, ziarno: j + 1, od: prog(j, ile), do: (j + 0.8) / ile, grube: 0.021},
      odmiana
    )
  }
}

// --- Wrzosowisko z owcą ---

const PAGOREK = {x: -0.215, half: 0.48, z: 0.235} as const
/** Wysokość trawy nad pokładem: pagórek z tyłu, płaski taras z przodu */
function trawa(x: number, z: number): number {
  const u = (x - PAGOREK.x) / 0.36
  const gorka = 0.185 * Math.exp(-u * u) * (1 - 0.45 * (z / 0.24) ** 2)
  return 0.035 + gorka + 0.012 * Math.sin(x * 9 + z * 14) * Math.sin(z * 11 - x * 5) * (x < 0.3 ? 1 : 0.2)
}

/** Kawałek pagórka z płotkiem i kamieniami, a na tarasie owca na emeryturze robi na drutach */
function wrzosowisko(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4a3a2c', '#6b5238')
  const [nx, nz] = [14, 4]
  const [hx, hz] = [l - 0.006, 0.24]
  const at = (i: number, k: number): Vec => {
    const [x, z] = [-hx + (2 * hx * i) / nx, hz - (2 * hz * k) / nz]
    return [x, y + trawa(x, z), z]
  }
  // Przekrój ziemi na burtach i końcach
  const naTle = (v: Vec, t: number): Vec => [v[0], y + (v[1] - y) * t, v[2]]
  const bok = (a: Vec, b: Vec): void => {
    s.quad(naTle(a, 0), naTle(b, 0), naTle(b, 0.72), naTle(a, 0.72), '#6b4a30')
    s.quad(naTle(a, 0.72), naTle(b, 0.72), b, a, shade(c.body, 0.8))
  }
  s.as({gloss: 0, season: 'czysty'}, () => {
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const barwa = (m: number): string => shade(c.body, [0.94, 1.04, 1.12, 0.99][hash(i, k, m) % 4]!)
        const [a, b, d, e] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
        if ((i + k) % 2) s.tri(a, b, d, barwa(1)).tri(a, d, e, barwa(2))
        else s.tri(a, b, e, barwa(1)).tri(b, d, e, barwa(2))
      }
    for (let i = 0; i < nx; i++) {
      bok(at(i, 0), at(i + 1, 0))
      bok(at(i + 1, nz), at(i, nz))
    }
    for (let k = 0; k < nz; k++) {
      bok(at(nx, k), at(nx, k + 1))
      bok(at(0, k + 1), at(0, k))
    }
  })
  s.drobne(() => {
    // Kamyki w ziemi
    both(side => {
      for (const [x, h, r] of [
        [-0.5, 0.045, 0.02],
        [-0.27, 0.09, 0.028],
        [-0.05, 0.05, 0.024],
        [0.12, 0.03, 0.016]
      ] as const)
        flat(s, frame([x * side - 0.1, y + h, side * hz], [0, 0, side]), circle(r, 6), '#a59a8c', 0.002)
    })
  })
  // Głazy i kępki trawy
  s.as({gloss: 0.1}, () => {
    for (const [i, [x, z, r]] of (
      [
        [-0.655, 0.1, 0.075],
        [-0.67, -0.07, 0.05],
        [0.23, -0.17, 0.06],
        [-0.62, 0.2, 0.034]
      ] as const
    ).entries())
      s.ico(x, y + trawa(x, z) + r * 0.3, z, r, ['#9a958c', '#b0aba0', '#85817a'], {seed: i + 3, jag: 0.2, squash: 0.75})
  })
  s.as({sway: 0.05}, () =>
    s.drobne(() => {
      for (let i = 0; i < 20; i++) {
        const [x, z] = [-0.62 + chance(i, 71) * 0.85, (chance(i, 72) * 2 - 1) * 0.2]
        const h = y + trawa(x, z)
        listek(
          s,
          [
            [x - 0.014, h - 0.006, z],
            [x + 0.014, h - 0.006, z],
            [x + chance(i, 73) * 0.03 - 0.015, h + 0.045 + chance(i, 74) * 0.02, z + 0.01]
          ],
          i % 3 ? '#7d9a45' : '#a3ad58'
        )
      }
    })
  )
  // Płotek trzyma wrzosy na pagórku
  const sztachety = '#c9a877'
  both(side => {
    const slup = Array.from({length: 7}, (_, i): Vec => {
      const x = -0.66 + i * 0.145
      return [x, y + trawa(x, side * 0.225), side * 0.226]
    })
    for (const [i, [x, h, z]] of slup.entries()) {
      s.box(x, h - 0.015, z, 0.024, 0.135, 0.018, shade(sztachety, 0.92 + (i % 3) * 0.07), {taper: 0.8})
      const dalej = slup[i + 1]
      if (!dalej) continue
      // Jedna żerdź się obsunęła
      for (const q of [0.045, 0.09]) {
        const luz = i === 2 && q > 0.06 ? 0.035 : 0
        beam(s, [x, h + q, z + side * 0.01], [dalej[0], dalej[1] + q - luz, z + side * 0.01], 0.014, sztachety, 4)
      }
    }
  })
  kosiarka(s, 0.222, y + trawa(0.222, 0.17), 0.165)
  owca(s, 0.5, y + 0.036, c)
  return s
}

/** Kosiarka z pajęczyną: miała być w robocie od rana */
function kosiarka(s: Bryla, x: number, y: number, z: number): void {
  const czerwony = '#c9402f'
  for (const e of [1, -1]) {
    const f = frame([x, y + 0.042, z + e * 0.045], [0, 0, e])
    drum(s, f, 0.042, 0.014, 9, '#23252b', '#8d949e')
    s.drobne(() => drum(s, {...f, o: place(f, 0, 0, 0.014)}, 0.018, 0.004, 6, czerwony))
  }
  s.drobne(() => s.barrel(x, y + 0.042, z, 0.028, 0.09, '#aab1ba', {along: 'z', sides: 6}))
  s.box(x - 0.02, y + 0.06, z, 0.06, 0.018, 0.1, czerwony, {bottom: true})
  const [a, b]: [Vec, Vec] = [
    [x - 0.01, y + 0.07, z],
    [x - 0.1, y + 0.36, z + 0.03]
  ]
  beam(s, a, b, 0.016, '#a8763f', 5)
  beam(s, [b[0], b[1], b[2] - 0.055], [b[0], b[1], b[2] + 0.055], 0.02, '#23252b', 5)
  s.drobne(() => {
    const srodek: Vec = [x - 0.01, y + 0.24, z + 0.016]
    const rogi: Vec[] = [
      [x - 0.085, y + 0.33, z + 0.026],
      [x - 0.045, y + 0.19, z + 0.012],
      [x - 0.016, y + 0.09, z + 0.002],
      [x + 0.03, y + 0.08, z + 0.04]
    ]
    for (const r of rogi) beam(s, srodek, r, 0.004, '#f4f4ee')
    for (const q of [0.4, 0.75])
      for (let i = 1; i < rogi.length; i++) {
        const m = (r: Vec): Vec => r.map((v, k) => srodek[k]! + (v - srodek[k]!) * q) as [number, number, number]
        beam(s, m(rogi[i - 1]!), m(rogi[i]!), 0.0035, '#f4f4ee')
      }
  })
}

/** Owca w bujanym fotelu: okulary, druty, szalik w paski i kapcie */
function owca(s: Bryla, x0: number, y0: number, c: Part['c']): void {
  const K = 1.34
  const P = (a: number, h: number, z: number): Vec => [x0 + a * K, y0 + h * K, z * K]
  const welna = [c.roof, shade(c.roof, 0.94), shade(c.roof, 1.05)]
  const [pysk, drewno] = ['#4d4640', '#9a5f34']
  s.ruch('wahacz', x0, y0 + 0.5, 0.085, () => {
    // Fotel
    s.as({gloss: 0.4}, () => {
      both(side => {
        const z = side * 0.108
        wire(s, [P(-0.145, 0.047, z), P(-0.08, 0.014, z), P(0.04, 0.01, z), P(0.15, 0.05, z)], 0.02, drewno, 4)
        beam(s, P(-0.075, 0.02, z), P(-0.07, 0.13, z), 0.02, drewno, 4)
        beam(s, P(0.07, 0.02, z), P(0.065, 0.2, z), 0.02, drewno, 4)
        beam(s, P(-0.068, 0.12, z), P(-0.135, 0.37, z), 0.022, drewno, 4)
        beam(s, P(-0.095, 0.215, z), P(0.08, 0.205, z), 0.022, shade(drewno, 1.25), 4)
      })
      const [sx, sy, sz] = P(-0.005, 0.115, 0)
      s.box(sx, sy, sz, 0.165 * K, 0.02, 0.23 * K, shade(drewno, 1.15), {bottom: true})
      const oparcie = frame(P(-0.1, 0.25, 0), [-0.25, -0.07, 0], [-0.07, 0.25, 0])
      for (const b of [0.1, 0.155]) {
        const q = frame(place(oparcie, 0, b), oparcie.n, oparcie.u)
        const tyl: Frame = {...q, n: [-q.n[0], -q.n[1], -q.n[2]], r: [-q.r[0], -q.r[1], -q.r[2]]}
        for (const e of [q, tyl]) pane(s, e, 0, 0, 0.29, 0.05, shade(drewno, 1.1), 0.006)
      }
      // Kraciasty koc na oparciu
      const koc = frame(place(oparcie, 0, 0.05), oparcie.n, oparcie.u)
      pane(s, koc, 0, 0, 0.25, 0.2, c.accent, 0.012)
      s.drobne(() => {
        for (const a of [-0.075, 0, 0.075]) pane(s, koc, a, 0, 0.018, 0.2, '#f4efe2', 0.0135)
        for (const b of [-0.055, 0.035]) pane(s, koc, 0, b, 0.25, 0.014, '#e0b84a', 0.0145)
      })
    })
    // Wełna
    s.as({gloss: 0}, () => {
      const klab = (a: number, h: number, z: number, r: number, i: number): void => {
        const [x, y, w] = P(a, h, z)
        s.ico(x, y, w, r * K, welna, {seed: i, jag: 0.14, squash: 0.95})
      }
      klab(-0.02, 0.2, 0, 0.1, 1)
      klab(-0.045, 0.275, 0, 0.078, 2)
      for (const e of [1, -1]) {
        klab(-0.01, 0.17, e * 0.055, 0.062, 3 + e)
        klab(-0.035, 0.255, e * 0.05, 0.056, 7 + e)
      }
      klab(-0.055, 0.395, 0, 0.055, 12)
      s.drobne(() => {
        for (const e of [1, -1]) klab(-0.06, 0.37, e * 0.036, 0.036, 15 + e)
        klab(-0.02, 0.41, 0, 0.03, 18)
      })
      // Pysk
      const f = frame(P(-0.045, 0.358, 0), [1, -0.22, 0], [0.22, 1, 0])
      turned(
        s,
        f,
        [
          [0.04 * K, 0],
          [0.045 * K, 0.03 * K],
          [0.032 * K, 0.085 * K],
          [0.02 * K, 0.098 * K],
          [0, 0.1 * K]
        ],
        8,
        [pysk, shade(pysk, 1.12), shade(pysk, 1.3), shade(pysk, 1.5)]
      )
      for (const e of [1, -1]) {
        const ucho = [P(-0.05, 0.375, e * 0.04), P(-0.045, 0.385, e * 0.07), P(-0.05, 0.36, e * 0.1), P(-0.055, 0.352, e * 0.066)]
        listek(s, ucho, pysk, shade(pysk, 1.3))
        // Okulary zsunięte na nos
        const o = frame(place(f, e * 0.024 * K, 0.024 * K, 0.058 * K), [1, 0.05, -e * 0.3])
        drum(s, o, 0.0245 * K, 0.008, 8, GOLD, '#dff0f6')
        s.drobne(() => {
          drum(s, {...o, o: place(o, -e * 0.004, -0.004, 0.008)}, 0.0095, 0.002, 6, '#15161c')
          beam(s, place(o, e * 0.024 * K, 0.004, 0.004), P(-0.05, 0.378, -e * 0.05), 0.007, GOLD)
        })
        // Przednie nogi z drutami i tylne w kapciach
        beam(s, P(0.01, 0.235, e * 0.07), P(0.085, 0.2, e * 0.035), 0.034, pysk, 5)
        beam(s, P(0.04, 0.155, e * 0.052), P(0.12, 0.145, e * 0.056), 0.045, pysk, 5)
        beam(s, P(0.12, 0.15, e * 0.056), P(0.135, 0.065, e * 0.058), 0.038, pysk, 5)
        const [kx, ky, kz] = P(0.145, 0.05, e * 0.058)
        s.ico(kx, ky, kz, 0.033 * K, [c.accent, shade(c.accent, 1.2)], {squash: 0.62})
        s.drobne(() => s.ico(kx + 0.022, ky + 0.018, kz, 0.014, '#f4efe2'))
      }
    })
    s.drobne(() => {
      beam(s, P(0.055, 0.19, 0.06), P(0.12, 0.235, -0.03), 0.008, '#d5dae0', 4)
      beam(s, P(0.055, 0.19, -0.06), P(0.12, 0.235, 0.03), 0.008, '#d5dae0', 4)
    })
    // Szalik: im dłużej jedzie, tym jest dłuższy
    const szal = [P(0.095, 0.215, 0), P(0.1, 0.165, 0), P(0.17, 0.15, 0), P(0.185, 0.09, 0), P(0.178, 0.03, 0)]
    for (let i = 0; i < szal.length - 1; i++)
      for (let k = 0; k < 2; k++) {
        const m = (t: number): Vec => {
          const [a, b] = [szal[i]!, szal[i + 1]!]
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0]
        }
        const [a, b, w] = [m(k / 2), m((k + 1) / 2), 0.04 * K]
        const kolor = (i * 2 + k) % 3 === 1 ? '#f4efe2' : (i * 2 + k) % 3 ? '#e0b84a' : c.accent
        s.quad([a[0], a[1], w], [b[0], b[1], w], [b[0], b[1], -w], [a[0], a[1], -w], shade(kolor, 0.8))
        s.quad([a[0], a[1], -w], [b[0], b[1], -w], [b[0], b[1], w], [a[0], a[1], w], kolor)
      }
  })
  // Kłębek włóczki
  s.ico(x0 + 0.2, y0 + 0.035, -0.17, 0.042, [c.accent, shade(c.accent, 1.25), shade(c.accent, 1.1)], {seed: 2})
  s.drobne(() =>
    wire(
      s,
      [
        [x0 + 0.19, y0 + 0.07, -0.16],
        [x0 + 0.15, y0 + 0.02, -0.11],
        [x0 + 0.2, y0 + 0.012, -0.05],
        [x0 + 0.17, y0 + 0.08, -0.03]
      ],
      0.007,
      c.accent
    )
  )
}

/** Gdzie na pagórku rosną kępy: najpierw na szczycie, potem coraz niżej, aż po płotek */
const KEPY = [
  [-0.22, 0.02],
  [-0.05, -0.08],
  [-0.38, -0.07],
  [-0.1, 0.115],
  [-0.4, 0.1],
  [0.07, 0.03],
  [-0.22, -0.13],
  [-0.53, 0.0],
  [0.12, -0.13],
  [0.12, 0.135]
] as const
function naPagorku(s: Bryla): void {
  const n = KEPY.length
  for (const [i, [x, z]] of KEPY.entries())
    kepa(
      s,
      [x, 0.185 + trawa(x, z), z],
      {r: 0.105, h: 0.172, ile: 10, ziarno: i + 3, od: prog(i, n), do: (i + 0.8) / n, grube: 0.025},
      odmiana
    )
}

export const WRZOS: Projekty = {
  'towarowy-doniczki': {model: doniczki, towar: wDoniczkach},
  'towarowy-wrzosowisko': {model: wrzosowisko, towar: naPagorku}
}
