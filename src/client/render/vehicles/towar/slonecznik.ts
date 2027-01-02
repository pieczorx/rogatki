import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, pane, place, slat, STEEL, turned, wire} from '../parts.ts'
import {gwiazdka, listek, lina, naczynie, nity, obrecz, palak, podwozie} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const PLATKI = ['#f2c21a', '#ffd84d', '#eeb010'] as const
const LODYGA = '#5f8f3a'
const LISC = '#6fa544'

/** Kwiat słonecznika: płatki jak miseczka, wypukły środek i zielony spód */
function kwiat(s: Bryla, o: Vec, n: Vec, r: number, platki: number, i: number, srodek = '#5a3a1e', spod = true): Frame {
  const f = frame(o, n)
  const obrot = (hash(i, 41) & 15) / 9
  const w = (Math.PI / platki) * 0.92
  for (let k = 0; k < platki; k++) {
    const a = (k / platki) * Math.PI * 2 + obrot
    const p = (q: number, da: number, up: number): Vec => place(f, Math.cos(a + da) * q * r, Math.sin(a + da) * q * r, up * r)
    const [c, l, t, g] = [p(0.3, 0, 0), p(0.7, w, 0.12), p(1, 0, k % 2 ? 0.3 : 0.2), p(0.7, -w, 0.12)]
    const barwa = PLATKI[(k + i) % 3]!
    s.quad(c, g, t, l, barwa)
    if (spod) s.quad(c, l, t, g, shade(barwa, 0.82))
  }
  turned(
    s,
    f,
    [
      [r * 0.5, r * 0.06],
      [r * 0.4, r * 0.24],
      [0, r * 0.27]
    ],
    7,
    [shade(srodek, 0.8), srodek]
  )
  return f
}

/** Słonecznik z buzią: dwa kwiaty plecami do siebie, żeby uśmiechał się na obie strony toru */
function wesoly(s: Bryla, [x, y, z]: Vec, ziemia: number, okulary: boolean): void {
  const at = (k: number): Vec => [x + Math.sin(k * 3) * 0.014, ziemia + (y - ziemia) * k, z]
  for (let k = 0; k < 4; k++)
    s.as({sway: 0.06 * (k + 0.5)}, () => beam(s, at(k / 4), at((k + 1) / 4), 0.026, shade(LODYGA, 1 + k * 0.05), 5))
  s.as({sway: 0.1}, () => {
    for (const [e, h] of [
      [1, 0.34],
      [-1, 0.5]
    ] as const) {
      const a: Vec = at(h)
      listek(
        s,
        [a, [a[0] + e * 0.06, a[1] + 0.045, z + 0.035], [a[0] + e * 0.13, a[1] + 0.03, z], [a[0] + e * 0.06, a[1] + 0.02, z - 0.035]],
        LISC
      )
    }
  })
  s.as({sway: 0.25}, () =>
    both(side => {
      const r = 0.142
      const f = kwiat(s, [x, y, z + side * 0.022], [0, 0.26, side], r, 13, side + 3, '#7a4c24', false)
      const g = {...f, o: place(f, 0, 0, r * 0.25)}
      s.as({gloss: 0.8}, () => {
        if (okulary) {
          for (const e of [-1, 1]) drum(s, {...g, o: place(g, e * 0.028, 0.016)}, 0.023, 0.014, 8, '#1d1f24', '#2c3240')
          slat(s, g, 0, 0.02, 0.03, 0.008, 0.014, '#1d1f24')
          s.drobne(() => {
            for (const e of [-1, 1]) pane(s, g, e * 0.028 - 0.006, 0.022, 0.01, 0.006, '#dfe9f5', 0.0155)
          })
        } else for (const e of [-1, 1]) drum(s, {...g, o: place(g, e * 0.022, 0.014)}, 0.01, 0.01, 7, '#1d1f24')
      })
      s.drobne(() => {
        // Uśmiech i rumieńce
        const usta = [-0.026, -0.014, 0, 0.014, 0.026].map((u, k): Vec => place(g, u, [-0.01, -0.022, -0.027, -0.022, -0.01][k]!, 0.006))
        wire(s, usta, 0.008, '#2a180c')
        for (const e of [-1, 1]) flat(s, g, circle(0.009, 6, e * 0.038, -0.01), '#e0703a', 0.005)
      })
    })
  )
}

/** Podniesiona grządka z desek: dwa wesołe słoneczniki zostają w niej na zawsze, reszta jedzie na sprzedaż. Z przodu konewka. */
function grzadka(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, c.roof, '#b08a5a')
  const [x0, x1] = [-l + 0.02, 0.345]
  const sx = (x0 + x1) / 2
  const dl = x1 - x0
  const h = 0.21
  const ziemia = y + 0.14
  // Ziemia w równych zagonach
  s.box(sx, y, 0, dl - 0.03, 0.135, 0.44, '#3d2616', {top: '#54351f'})
  for (const z of ZAGONY) s.gable(sx, ziemia - 0.008, z, dl - 0.06, 0.03, 0.125, '#6b4628', {wall: '#4a2e1a'})
  s.drobne(() => {
    for (let i = 0; i < 6; i++) {
      const q = hash(i, 91)
      s.ico(x0 + 0.06 + ((q & 127) / 127) * (dl - 0.12), ziemia + 0.006, ((q >>> 7) % 5) * 0.09 - 0.18, 0.012, '#7d5433', {squash: 0.7})
    }
  })
  // Deski z przerwami, każda trochę innej zieleni
  const deska = 0.064
  for (let k = 0; k < 3; k++) {
    const b = y + 0.004 + k * (deska + 0.005)
    const barwa = shade(c.body, [0.86, 1.08, 0.97][k]!)
    const o = {top: shade(barwa, 1.3), bottom: true}
    both(side => s.box(sx, b, side * 0.237, dl, deska, 0.024, barwa, o))
    for (const x of [x0 + 0.012, x1 - 0.012]) s.box(x, b, 0, 0.024, deska, 0.452, shade(barwa, 1.06), o)
  }
  s.as({gloss: 0.4}, () => {
    for (const x of [x0 + 0.018, sx, x1 - 0.018])
      both(side => {
        const rog = x !== sx
        s.box(x, y, side * 0.248, 0.042, h + (rog ? 0.03 : 0), 0.03, shade(c.body, 0.7), {top: shade(c.body, 1.1)})
        if (rog) s.ico(x, y + h + 0.05, side * 0.244, 0.028, [c.accent, shade(c.accent, 1.15)])
      })
  })
  both(side => {
    // Namalowane kwiatki: dla tych, którzy nie poznali
    s.drobne(() => {
      for (const e of [-0.5, 0.5]) {
        const f = frame([sx + e * 0.47, y + 0.108, side * 0.2492], [0, 0, side])
        gwiazdka(s, f, 0.06, 9, c.accent, {wglebienie: 0.62})
        drum(s, f, 0.024, 0.006, 8, '#5a3a1e')
      }
      for (const x of [x0 + 0.018, sx, x1 - 0.018])
        nity(s, frame([x, y, side * 0.263], [0, 0, side]), [0, 0.035], [0, 0.175], 2, 0.007, STEEL)
    })
    // Grabki zaczepione o burtę
    const z = side * 0.272
    beam(s, [sx - side * 0.37, y + 0.05, z], [sx + side * 0.13, y + 0.2, z], 0.016, '#c98f4e', 5)
    s.as({gloss: 0.6}, () => {
      beam(s, [sx + side * 0.105, y + 0.25, z], [sx + side * 0.155, y + 0.145, z], 0.016, c.accent, 4)
      s.drobne(() => {
        for (let i = 0; i < 5; i++) {
          const [a, b] = [sx + side * (0.108 + i * 0.011), y + 0.244 - i * 0.023]
          beam(s, [a, b, z], [a + side * 0.038, b + 0.012, z], 0.008, c.accent, 3)
        }
      })
    })
  })
  wesoly(s, [x0 + 0.085, 0.79, 0], ziemia, true)
  wesoly(s, [x1 - 0.075, 0.72, 0], ziemia, false)
  slimak(s, sx + 0.1, y + h, 0.238)
  slimak(s, sx - 0.16, y + h, -0.238)
  konewka(s, 0.455, y, c.accent)
  // Ziemia, która uciekła przez szparę, a z niej już coś kiełkuje
  s.ico(x1 + 0.03, y, 0.16, 0.05, ['#54351f', '#6b4628'], {squash: 0.6, flat: 0})
  s.drobne(() => {
    for (const e of [-1, 1]) {
      const a: Vec = [x1 + 0.03, y + 0.05, 0.16]
      listek(
        s,
        [
          [a[0], a[1] - 0.025, a[2]],
          [a[0] + e * 0.014, a[1] + 0.006, a[2] + 0.008],
          [a[0] + e * 0.032, a[1] + 0.012, a[2]]
        ],
        '#8fce5a'
      )
    }
  })
  return s
}

const ZAGONY = [-0.145, 0, 0.145] as const

/** Ślimak na krawędzi: jedzie szybciej niż kiedykolwiek */
function slimak(s: Bryla, x: number, y: number, z: number): void {
  s.drobne(() => {
    lina(s, [x - 0.03, y + 0.007, z], [x + 0.034, y + 0.009, z], 0, 0.016, '#e0b890', 2)
    beam(s, [x + 0.028, y + 0.006, z], [x + 0.042, y + 0.03, z], 0.014, '#e0b890', 4)
    for (const e of [-1, 1]) beam(s, [x + 0.041, y + 0.026, z], [x + 0.05, y + 0.044, z + e * 0.008], 0.004, '#c99a70')
    s.barrel(x - 0.004, y + 0.03, z, 0.022, 0.02, '#c9653a', {along: 'z', sides: 8, cap: '#e89a5a'})
    both(side => flat(s, frame([x - 0.004, y + 0.03, z + side * 0.01], [0, 0, side]), circle(0.012, 6), '#a84e2a', 0.001))
  })
}

/** Konewka z długim dzióbkiem i sitkiem */
function konewka(s: Bryla, x: number, y: number, kolor: string): void {
  s.as({gloss: 0.7}, () => {
    naczynie(
      s,
      [
        [0.07, 0.07, y],
        [0.064, 0.064, y + 0.12]
      ],
      kolor,
      {x, z: -0.03, n: 10, gruba: 0.01, srodek: '#3f6f8a', dno: '#5f9fc0', brzeg: shade(kolor, 1.3)}
    )
    s.drobne(() => obrecz(s, [0.065, 0.065, y + 0.09], 0.014, 0.005, shade(kolor, 0.85), {x, z: -0.03, n: 10}))
    const d: Vec = [x + 0.06, y + 0.03, -0.03]
    const k: Vec = [x + 0.115, y + 0.16, -0.03]
    s.tube([d, [x + 0.09, y + 0.075, -0.03], k], 0.016, kolor, {sides: 6, r2: 0.011})
    const f = frame(k, [0.55, 0.83, 0])
    turned(
      s,
      f,
      [
        [0.012, -0.006],
        [0.03, 0.02],
        [0.026, 0.027],
        [0, 0.03]
      ],
      8,
      [kolor, shade(kolor, 1.2), '#8d97a5']
    )
    palak(s, [x + 0.045, y + 0.115, -0.03], [x - 0.065, y + 0.04, -0.03], 0.1, 0.009, shade(kolor, 0.8), {n: 7})
  })
}

/** Słoneczniki na sprzedaż: każdy osobno wbity w zagon, zewnętrzne patrzą na boki */
function zagon(s: Bryla): void {
  const ziemia = 0.335
  const [x0, x1] = [-0.4, 0.185]
  const kolumny = 6
  const ile = kolumny * 3
  for (let i = 0; i < ile; i++) {
    // Co trzecia kolumna naraz, żeby zagon gęstniał równo, a nie od końca
    const kol = [2, 5, 0, 3, 1, 4][Math.floor(i / 3)]!
    const rzad = i % 3
    const q = hash(i, 7)
    const x = x0 + ((x1 - x0) * kol) / (kolumny - 1) + ((q & 7) - 3.5) * 0.004
    const z = ZAGONY[rzad]!
    const bok = Math.sign(z)
    const h = ziemia + (bok ? 0.2 : 0.3) + ((q >>> 3) & 7) * 0.007
    const glowa: Vec = [x, h, z + bok * 0.035]
    s.ruch('sztuka', 0, 0, prog(i, ile), () => {
      s.as({sway: 0.05}, () => {
        beam(s, [x, ziemia, z], [x, h - 0.006, z + bok * 0.022], 0.015, LODYGA)
        const k = ziemia + (h - ziemia) * 0.5
        for (const e of [-1, 1])
          listek(
            s,
            [
              [x, k, z],
              [x + e * 0.045, k + 0.035, z + bok * 0.03 + e * 0.012],
              [x + e * 0.075, k + 0.012, z + bok * 0.045]
            ],
            LISC
          )
      })
      s.as({sway: 0.08}, () => void kwiat(s, glowa, [((q >>> 6) & 7) * 0.08 - 0.28, bok ? 0.72 : 1, bok * 0.75 + 0.05], 0.088, 8, i))
    })
  }
}

/** Obraz, który wyszedł z ram: gliniany wazon przebija płótno, a rama wisi krzywo i ktoś podłożył pod nią książkę */
function wazon(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#6a4526', '#a87c4c')
  const zloto = shade(c.roof, 1.35)
  // Rama przekręcona wokół lewego dolnego rogu
  const [W, H] = [0.5, 0.685]
  const tu = y + 0.008
  const krzywo = 0.05
  const na = (a: number, b: number, z: number): Vec => {
    const u = a + W
    return [-W + u * Math.cos(krzywo) - b * Math.sin(krzywo) + 0.014, tu + u * Math.sin(krzywo) + b * Math.cos(krzywo), z]
  }
  const plotno = (side: number): Frame => {
    const [o, r, u] = [na(0, H / 2, side * 0.006), na(1, H / 2, 0), na(0, H / 2 + 1, 0)]
    return {o, r: [side * (r[0] - o[0]), side * (r[1] - o[1]), 0], u: [u[0] - o[0], u[1] - o[1], 0], n: [0, 0, side]}
  }
  const rog = (i: number, d: number, z: number, side: number): Vec => {
    const [a, b] = (
      [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1]
      ] as const
    )[((side > 0 ? i : 3 - i) + 4) % 4]!
    return na(a * (W - d), b ? H - d : d, z)
  }
  const tlo = shade(c.accent, 1.45)
  const stol = shade(c.body, 1.02)
  both(side => {
    const f = plotno(side)
    s.as({gloss: 0.75}, () => {
      const profil = [
        [0, 0.03],
        [0.012, 0.056],
        [0.034, 0.05],
        [0.046, 0.06],
        [0.078, 0.008]
      ] as const
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < profil.length - 1; k++) {
          const [[d, z], [e, w]] = [profil[k]!, profil[k + 1]!]
          s.quad(
            rog(i, d, side * z, side),
            rog(i + 1, d, side * z, side),
            rog(i + 1, e, side * w, side),
            rog(i, e, side * w, side),
            shade(zloto, [0.9, 1.25, 1.5, 1.05][k]!)
          )
        }
      for (let i = 0; i < 4; i++)
        if (side > 0) s.quad(rog(i, 0, -0.03, 1), rog(i + 1, 0, -0.03, 1), rog(i + 1, 0, 0.03, 1), rog(i, 0, 0.03, 1), shade(zloto, 0.75))
      // Rzeźbione narożniki
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const g = {...f, o: place(f, a * (W - 0.036), b * (H / 2 - 0.036), 0.046)}
          s.drobne(() => {
            drum(s, g, 0.05, 0.012, 8, zloto, shade(zloto, 1.35), 0, 0.04)
            gwiazdka(s, g, 0.036, 5, shade(zloto, 0.8), {lift: 0.0135})
          })
        }
    })
    // Płótno: ściana i stół, a na nich grube pociągnięcia pędzla dookoła bukietu
    const [w, h] = [W - 0.076, H / 2 - 0.076]
    pane(s, f, 0, 0.09, 2 * w, 2 * h - 0.18, tlo)
    pane(s, f, 0, -h + 0.09, 2 * w, 0.18, stol)
    slat(s, f, 0, -h + 0.18, 2 * w, 0.01, 0.004, shade(c.accent, 0.8))
    s.drobne(() => {
      for (let i = 0; i < 11; i++)
        for (let k = 0; k < 7; k++) {
          const q = hash(i, k, side + 2)
          const a = ((i + 0.5) / 11 - 0.5) * 1.86 * w + ((q & 15) - 7.5) * 0.0015
          const b = ((k + 0.5) / 7 - 0.5) * 1.84 * h + (((q >>> 4) & 15) - 7.5) * 0.0015
          // Za wazonem i bukietem i tak nic nie widać
          if (Math.hypot(a / 0.27, (b - 0.02) / 0.3) < 0.8) continue
          const dol = b < -h + 0.175
          if (Math.abs(b + h - 0.18) < 0.025) continue
          const t = dol ? ((q >>> 8) & 7) * 0.05 - 0.17 : Math.atan2(b + 0.06, a) + Math.PI / 2 + ((q >>> 8) & 7) * 0.08
          const [cs, sn] = [Math.cos(t), Math.sin(t)]
          const maz = (u: number, v: number): [number, number] => [a + cs * u - sn * v, b + sn * u + cs * v]
          const barwa = dol ? shade(stol, [0.8, 1.18, 0.92, 1.3][(q >>> 11) % 4]!) : shade(tlo, [0.84, 1.16, 0.93, 1.3][(q >>> 11) % 4]!)
          flat(s, f, [maz(-0.04, -0.008), maz(0.03, -0.012), maz(0.042, 0.007), maz(-0.03, 0.01)], barwa, 0.004)
        }
      // Podpis w rogu
      wire(
        s,
        [-0.05, -0.035, -0.02, -0.005, 0.01, 0.03].map((u, k) => place(f, w - 0.06 + u, -h + 0.03 + (k % 2 ? 0.014 : 0), 0.005)),
        0.006,
        '#b3361e'
      )
    })
    // Paleta oparta o ramę
    const g = frame([side * 0.36, y + 0.115, side * 0.15], [side * 0.1, 0.42, side], [0.25 * side, 1, 0])
    const obrys: [number, number][] = Array.from({length: 12}, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      const k = i === 9 ? 0.62 : i === 8 || i === 10 ? 0.86 : 1
      return [Math.cos(a) * 0.135 * k, Math.sin(a) * 0.105 * k]
    })
    const [od, sr]: [Vec, Vec] = [place(g, 0, 0.02, 0), place(g, 0, 0.02, 0.012)]
    for (let i = 0; i < 12; i++) {
      const [a, b] = [obrys[i]!, obrys[(i + 1) % 12]!]
      s.tri(sr, place(g, ...a, 0.012), place(g, ...b, 0.012), '#c98f4e').tri(od, place(g, ...b, 0), place(g, ...a, 0), '#8a5a30')
      s.quad(place(g, ...a, 0), place(g, ...b, 0), place(g, ...b, 0.012), place(g, ...a, 0.012), '#e0ad6a')
    }
    s.drobne(() => {
      for (const [i, farba] of ['#f2c21a', '#e8632a', '#b3261e', '#2f7f9f', '#f4f1e8', '#4f8f3e'].entries()) {
        const a = 0.1 + i * 0.56
        turned(
          s,
          {...g, o: place(g, Math.cos(a) * 0.095, Math.sin(a) * 0.07 + 0.005, 0.011)},
          [
            [0.023, 0],
            [0, 0.017]
          ],
          6,
          [farba, shade(farba, 1.15)]
        )
      }
      flat(s, g, circle(0.014, 7, 0.05, -0.035), '#4a2e1a', 0.0135)
    })
  })
  // Wazon: dół ciemniejszy, góra jaśniejsza i niebieska kreska, jak na obrazie
  s.as({gloss: 0.65}, () => {
    naczynie(
      s,
      [
        [0.15, 0.115, y],
        [0.235, 0.185, y + 0.06],
        [0.272, 0.222, y + 0.14],
        [0.262, 0.212, y + 0.2],
        [0.2, 0.155, y + 0.28],
        [0.188, 0.145, y + 0.315],
        [0.226, 0.18, y + 0.35]
      ],
      [shade(c.body, 0.78), shade(c.body, 0.88), c.body, shade(c.body, 1.1), shade(c.body, 1.18), shade(c.body, 1.25)],
      {n: 14, srodek: '#5a3c12', brzeg: shade(c.body, 1.4), gruba: 0.02}
    )
    s.drobne(() => obrecz(s, [0.267, 0.216, y + 0.158], 0.016, 0.006, c.accent, {n: 14}))
    for (const e of [1, -1])
      s.tube(
        [
          [e * 0.2, y + 0.3, 0],
          [e * 0.285, y + 0.305, 0],
          [e * 0.305, y + 0.24, 0],
          [e * 0.25, y + 0.185, 0]
        ],
        0.016,
        shade(c.body, 1.1),
        {sides: 5}
      )
  })
  s.drobne(() => {
    // Grube maźnięcia na glinie
    for (let i = 0; i < 22; i++) {
      const a = ((i + 0.5) / 22) * Math.PI * 2
      const [dx, dz] = [Math.cos(a), -Math.sin(a)]
      const g = frame([dx * 0.257, y + 0.085 + (i % 3) * 0.012, dz * 0.208], [dx * 0.8, -0.35, dz])
      flat(
        s,
        g,
        [
          [-0.03, -0.006],
          [0.02, -0.01],
          [0.032, 0.004],
          [-0.022, 0.009]
        ],
        shade(c.body, i % 2 ? 1.16 : 0.68),
        0.006
      )
    }
  })
  // Książka pod rogiem: rama i tak nie stoi prosto
  s.box(W - 0.04, y, 0, 0.13, 0.026, 0.17, '#b3361e', {top: '#c94a30'})
  s.drobne(() => s.box(W - 0.036, y + 0.005, 0, 0.128, 0.015, 0.174, '#f4f1e8'))
  // Słój z pędzlami z przodu, tubki farb z tyłu
  const sx = l - 0.075
  s.as({gloss: 0.9}, () =>
    naczynie(
      s,
      [
        [0.05, 0.05, y],
        [0.055, 0.055, y + 0.09],
        [0.046, 0.046, y + 0.11]
      ],
      ['#9fc9d3', '#c5e8ef'],
      {x: sx, n: 9, gruba: 0.008, srodek: '#4f8fa5', brzeg: '#e8fbff'}
    )
  )
  for (const [i, farba] of ['#e8632a', '#2f7f9f', '#f2c21a', '#b3261e'].entries()) {
    const a = i * 1.7 + 0.5
    const d = (q: number, h: number): Vec => [sx + Math.cos(a) * q, y + h, Math.sin(a) * q]
    const top = 0.27 + (i % 3) * 0.045
    beam(s, d(0.02, 0.05), d(0.07, top), 0.013, ['#c98f4e', '#8a4a2a'][i % 2]!, 5)
    beam(s, d(0.07, top), d(0.074, top + 0.022), 0.018, STEEL, 5)
    s.cylinder(...d(0.074, top + 0.02), 0.013, 0.045, farba, {sides: 5, r2: 0.003})
  }
  s.as({gloss: 0.7}, () => {
    for (const [i, farba] of [c.accent, '#f2c21a', '#e8632a'].entries()) {
      const [x, z] = [-l + 0.085, -0.14 + i * 0.14]
      // Tubka zwinięta od końca i kleks, który z niej uciekł
      s.box(x - 0.012, y, z, 0.1, 0.034, 0.05, '#dfe4ea', {taper: 0.9, taperZ: 0.55, top: '#f4f6f8'})
      s.box(x - 0.005, y + 0.002, z, 0.046, 0.0345, 0.052, farba, {taper: 0.98, taperZ: 0.6})
      s.drobne(() => {
        s.barrel(x - 0.062, y + 0.014, z, 0.014, 0.056, '#aab1ba', {along: 'z', sides: 6})
        s.box(x + 0.048, y + 0.005, z, 0.022, 0.022, 0.024, '#3a3d45')
        if (i !== 1) s.ico(x + 0.075, y + 0.004, z + 0.012, 0.024, [farba, shade(farba, 1.15)], {squash: 0.55, flat: 0.1})
      })
    }
  })
  kapelusz(s, na(-W + 0.012, H - 0.02, 0), GOLD)
  return s
}

/** Słomkowy kapelusz malarza zawieszony na rogu ramy */
function kapelusz(s: Bryla, [x, y, z]: Vec, sloma: string): void {
  const f = frame([x - 0.005, y - 0.012, z], [-0.82, 0.57, 0], [0, 0, 1])
  const jasna = shade(sloma, 1.12)
  turned(
    s,
    f,
    [
      [0.13, -0.012],
      [0.065, 0.012],
      [0.056, 0.062],
      [0, 0.072]
    ],
    12,
    [jasna, sloma, jasna]
  )
  turned(
    s,
    f,
    [
      [0, 0.001],
      [0.13, -0.012]
    ],
    12,
    ['#a87818']
  )
  s.drobne(() =>
    turned(
      s,
      f,
      [
        [0.068, 0.012],
        [0.066, 0.032]
      ],
      12,
      ['#3f7fa0']
    )
  )
}

/** Bukiet: po osiem kwiatów na każdą stronę płótna, od środka na boki */
const BUKIET: readonly (readonly [x: number, y: number, z: number, r: number])[] = [
  [0, 0.625, 0.2, 0.098],
  [-0.17, 0.645, 0.165, 0.092],
  [0.17, 0.665, 0.16, 0.094],
  [-0.075, 0.76, 0.14, 0.095],
  [0.1, 0.795, 0.125, 0.092],
  [-0.285, 0.715, 0.115, 0.088],
  [0.29, 0.745, 0.11, 0.086],
  [-0.02, 0.868, 0.095, 0.082]
]
function bukiet(s: Bryla): void {
  const ile = BUKIET.length * 2
  for (const [i, [x, y, z, r]] of BUKIET.entries())
    both(side => {
      const k = 2 * i + (side > 0 ? 0 : 1)
      s.ruch('sztuka', 0, 0, prog(k, ile), () => {
        const o: Vec = [x * side, y, z * side]
        beam(s, [x * side * 0.4, 0.515, side * Math.min(0.1, z * 0.7)], [o[0] * 0.98, y - 0.01, side * (z - 0.012)], 0.015, LODYGA)
        kwiat(s, o, [x * side * 1.3, 0.2 + (y - 0.6) * 1.1, side], r, 9, k + (i % 3), i % 3 === 1 ? '#7a4c1e' : '#4a2c14')
      })
    })
}

export const SLONECZNIK: Projekty = {
  'towarowy-grzadka': {model: grzadka, towar: zagon},
  'towarowy-wazon': {model: wazon, towar: bukiet}
}
