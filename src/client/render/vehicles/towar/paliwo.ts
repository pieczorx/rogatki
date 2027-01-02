import {CatmullRomCurve3, Vector3} from 'three'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {type Loze, sztuki} from '../ladunki.ts'
import {write} from '../letters.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, pane, place, rim, slat, STEEL, turned, wire} from '../parts.ts'
import {lina, oko, plyta, podwozie, type Punkt, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'
import {beczka, kropla} from './ropa.ts'

const wBeczkach = (l: Loze) => (s: Bryla) => void sztuki(s, 'paliwo', l, beczka('paliwo', '#fff4ec'))

// --- Kanister z Garażu ---

/** Kanister leży na wąskim boku, uchwytami do przodu: końce, wysokość nad pokładem, połowa grubości */
const KANISTER = {x0: -0.628, x1: 0.215, h: 0.335, z: 0.262} as const
/** Wycięcie w górnej ścianie */
const WYCIECIE = {x0: -0.56, x1: 0.045, z: 0.218} as const

/** Ten sam zarys z boku o `cofka` mniejszy; przedni górny róg jest ścięty pod szyjkę. Przeciwnie do zegara, od dołu. */
function zarys(y: number, cofka: number): Punkt[] {
  const [x0, x1, y0, y1] = [KANISTER.x0 + cofka, KANISTER.x1 - cofka, y + cofka, y + KANISTER.h - cofka]
  const r = 0.06 - cofka * 0.4
  const luk = (cx: number, cy: number, od: number): Punkt[] =>
    [0, 0.5, 1].map(k => {
      const a = ((od + k) * Math.PI) / 2
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const
    })
  const sciety = 0.105 - cofka * 0.4
  return [...luk(x0 + r, y0 + r, 2), ...luk(x1 - r, y0 + r, 3), [x1, y1 - sciety], [x1 - sciety, y1], ...luk(x0 + r, y1 - r, 1)]
}

/** Wielki kanister z wyciętą górą, a przed nim kosiarka z numerkiem, która czeka na swoją kolej */
function kanister(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5b6069', '#979ca5')
  const {x1, h, z} = KANISTER
  const [czerwony, jasny, ciemny] = [c.body, shade(c.body, 1.25), c.roof]
  const gora = y + h
  const [duzy, maly] = [zarys(y, 0), zarys(y, 0.022)]
  const n = duzy.length
  const fazaZ = z - 0.022
  s.as({gloss: 0.65}, () => {
    for (let i = 0; i < n; i++) {
      const [[ax, ay], [bx, by]] = [duzy[i]!, duzy[(i + 1) % n]!]
      const [[cx, cy], [dx, dy]] = [maly[i]!, maly[(i + 1) % n]!]
      both(side => {
        const q = [
          [ax, ay, side * fazaZ],
          [bx, by, side * fazaZ],
          [dx, dy, side * z],
          [cx, cy, side * z]
        ] as const
        if (side > 0) s.quad(q[0], q[1], q[2], q[3], jasny)
        else s.quad(q[3], q[2], q[1], q[0], jasny)
      })
      // Ściany dookoła; w górnej zostaje tylko to, czego nie wycięto
      const plat = (xa: number, xb: number, za: number, zb: number): void => {
        s.quad([xa, ay, zb], [xa, ay, za], [xb, by, za], [xb, by, zb], ay === gora && by === gora ? shade(czerwony, 1.1) : czerwony)
      }
      if (ay === gora && by === gora) {
        plat(ax, WYCIECIE.x1, -fazaZ, fazaZ)
        plat(WYCIECIE.x0, bx, -fazaZ, fazaZ)
        both(side => plat(WYCIECIE.x1, WYCIECIE.x0, side > 0 ? WYCIECIE.z : -fazaZ, side > 0 ? fazaZ : -WYCIECIE.z))
      } else plat(ax, bx, -fazaZ, fazaZ)
    }
    both(side => burta(s, maly, side, y, czerwony, jasny, c.accent))
  })
  // Środek i blacha błyszcząca tam, gdzie ją przecięto
  const wx = (WYCIECIE.x0 + WYCIECIE.x1) / 2
  const pol = (WYCIECIE.x1 - WYCIECIE.x0) / 2
  s.as({gloss: 0.7}, () => {
    const f = frame([wx, gora + 0.001, 0], [0, 1, 0], [0, 0, -1])
    rim(s, f, 0, 0, 2 * pol, 2 * WYCIECIE.z, 0.014, 0.01, '#eef1f5')
    const rogi = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1]
    ] as const
    for (let i = 0; i < 4; i++) {
      const at = (k: number, up: number): Vec => [wx + rogi[k % 4]![0] * pol, up, rogi[k % 4]![1] * WYCIECIE.z]
      s.quad(at(i + 1, y + 0.05), at(i, y + 0.05), at(i, gora), at(i + 1, gora), shade(ciemny, i % 2 ? 1 : 0.8))
    }
    pane(s, {...f, o: [wx, y + 0.05, 0]}, 0, 0, 2 * pol, 2 * WYCIECIE.z, shade(ciemny, 0.65))
  })
  uchwyty(s, x1, y, czerwony)
  szyjka(s, x1 - 0.05, gora - 0.05, y, c)
  // Znak paliwa na tym, co zostało z góry
  s.drobne(() => {
    const f = frame([0.083, gora + 0.001, 0], [0, 1, 0], [1, 0, 0])
    flat(s, f, circle(0.036, 12), c.accent, 0.001)
    kropla(s, f, 0.05, ciemny, 0.002)
  })
  trawnik(s, y, l)
  kosiarka(s, [0.475, y + 0.012, 0.01], c)
  return s
}

/** Burta z tłoczonym krzyżem: pola między ramionami zapadają się do środka, więc światło łapie się na przekątnych */
function burta(s: Bryla, brzeg: readonly Punkt[], side: 1 | -1, y: number, czerwony: string, jasny: string, kreska: string): void {
  const {h, z} = KANISTER
  const [xa, xb, ya, yb] = [-0.565, 0.105, y + 0.05, y + h - 0.05]
  const at = (a: number, b: number, d = 0): Vec => [a, b, side * (z - d)]
  const sc = (q: readonly Vec[], kolor: string): void => fan(s, side > 0 ? q : q.toReversed(), kolor)
  // Rama od zarysu do pola
  const rogi = [at(xa, ya), at(xb, ya), at(xb, yb), at(xa, yb)]
  const kto = [0, 0, 0, 1, 1, 1, 1, 2, 3, 3, 3]
  for (let i = 0; i < brzeg.length; i++) {
    const j = (i + 1) % brzeg.length
    const [a, b] = [at(...brzeg[i]!), at(...brzeg[j]!)]
    sc(kto[i] === kto[j] ? [a, b, rogi[kto[i]!]!] : [a, b, rogi[kto[j]!]!, rogi[kto[i]!]!], czerwony)
  }
  const [mx, my] = [(xa + xb) / 2, (ya + yb) / 2]
  for (let i = 0; i < 4; i++) {
    const [a, b] = [rogi[i]!, rogi[(i + 1) % 4]!]
    const d = at((a[0] + b[0]) / 2 + (mx - (a[0] + b[0]) / 2) * 0.4, (a[1] + b[1]) / 2 + (my - (a[1] + b[1]) / 2) * 0.4, 0.024)
    const m = at(mx, my)
    for (const [k, [u, v]] of (
      [
        [a, b],
        [b, m],
        [m, a]
      ] as const
    ).entries())
      sc(
        [u, v, d],
        shade(
          czerwony,
          [
            [1.05, 0.92, 0.96],
            [0.98, 0.9, 1.05],
            [0.9, 0.96, 1],
            [0.96, 1.05, 0.92]
          ][i]![k]!
        )
      )
  }
  // Przekątne jako wypukłe żebra
  const f = frame([mx, my, side * z], [0, 0, side])
  const kat = Math.atan2(yb - ya, xb - xa)
  for (const e of [1, -1]) {
    const [co, si] = [Math.cos(kat), e * Math.sin(kat)]
    const g = {...f, r: [side * co, si, 0] as Vec, u: [-side * si, co, 0] as Vec}
    slat(s, g, 0, 0, Math.hypot(xb - xa, yb - ya) * 0.97, 0.034, 0.009, jasny, shade(jasny, 1.2))
  }
  drum(s, f, 0.05, 0.013, 10, jasny, kreska)
  s.drobne(() => kropla(s, f, 0.062, czerwony, 0.0145))
}

/** Trzy uchwyty obok siebie, na wspólnych stopkach */
function uchwyty(s: Bryla, x: number, y: number, czerwony: string): void {
  s.as({gloss: 0.65}, () => {
    for (const h of [0.03, 0.172])
      s.box(x + 0.024, y + h, 0, 0.052, 0.034, 0.37, shade(czerwony, 0.9), {top: shade(czerwony, 1.2), bottom: true})
    for (const z of [-0.155, 0, 0.155]) {
      s.bevel(x + 0.056, y + 0.022, z, 0.034, 0.192, 0.06, czerwony, {r: 0.011, edge: shade(czerwony, 1.35), top: shade(czerwony, 1.25)})
    }
  })
}

/** Szyjka na ściętym rogu, otwarta; zakrętka zwisa z niej na łańcuszku i leży na trawie */
function szyjka(s: Bryla, x: number, h: number, y: number, c: Part['c']): void {
  const f = frame([x - 0.004, h - 0.004, 0], [1, 1, 0], [-1, 1, 0])
  s.as({gloss: 0.7}, () => {
    turned(
      s,
      f,
      [
        [0.066, 0],
        [0.066, 0.016],
        [0.05, 0.02],
        [0.048, 0.085],
        [0.058, 0.087],
        [0.058, 0.108],
        [0.042, 0.11],
        [0.038, 0.07]
      ],
      10,
      [shade(c.body, 1.2), shade(c.body, 1.4), c.body, c.roof, shade(c.body, 1.3), shade(c.body, 1.5), '#5a1a15']
    )
    flat(s, f, circle(0.039, 10), '#3a1210', 0.07)
  })
  const [zx, zz] = [0.335, -0.185]
  const g = frame([zx, y + 0.045, zz], [0.72, 0.62, -0.3])
  s.as({gloss: 0.6}, () => {
    drum(s, g, 0.05, 0.026, 10, shade(c.accent, 0.85), c.accent)
    drum(s, {...g, r: [-g.r[0], -g.r[1], -g.r[2]], n: [-g.n[0], -g.n[1], -g.n[2]]}, 0.05, 0, 10, c.roof, shade(c.roof, 0.7))
    s.drobne(() => {
      drum(s, {...g, o: place(g, 0, 0, 0.026)}, 0.03, 0.006, 8, shade(c.accent, 0.75), shade(c.accent, 0.95))
      lina(s, place(f, 0, -0.056, 0.04), [0.3, y + 0.155, -0.065], 0.012, 0.011, '#c9d0d8', 4)
      lina(s, [0.3, y + 0.155, -0.065], place(g, -0.01, 0.045, 0.012), 0.02, 0.011, '#aab1ba', 4)
    })
  })
}

/** Skrawek trawnika: skoszony jest na razie tylko jeden pas */
function trawnik(s: Bryla, y: number, l: number): void {
  const [x0, x1, z] = [0.27, l, 0.235]
  s.box((x0 + x1) / 2, y - 0.002, 0, x1 - x0, 0.014, 2 * z, '#5a8f34', {top: '#6fae3f'})
  s.drobne(() => {
    const f = frame([0, y + 0.012, 0], [0, 1, 0], [0, 0, -1])
    for (const [a, w, kolor] of [
      [0, 0.17, '#8fcb55'],
      [-0.19, 0.05, '#629c38']
    ] as const)
      pane(s, f, (x0 + x1) / 2, a, x1 - x0 - 0.004, w, kolor, 0.001)
    s.as({sway: 0.05}, () => {
      for (let i = 0; i < 14; i++) {
        const [a, b] = [x0 + 0.02 + ((i * 0.618) % 1) * (x1 - x0 - 0.04), (i % 2 ? 1 : -1) * (0.125 + ((i * 0.382) % 1) * 0.095)]
        beam(s, [a, y + 0.01, b], [a + ((i % 3) - 1) * 0.016, y + 0.06 + (i % 4) * 0.008, b], 0.013, i % 3 ? '#5f9636' : '#86bd4c')
      }
      // Stokrotka, którą kosiarka ominie
      const [dx, dz] = [0.6, 0.19]
      beam(s, [dx, y + 0.01, dz], [dx, y + 0.1, dz], 0.008, '#4f8a30')
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        s.ico(dx + Math.cos(a) * 0.018, y + 0.1, dz + Math.sin(a) * 0.018, 0.011, '#ffffff', {squash: 0.5})
      }
    })
  })
}

/** Kosiarka z oczami wpatrzonymi w kanister: wlew ma już otwarty, a na rączce numerek z kolejki */
function kosiarka(s: Bryla, [x, y, z]: Vec, c: Part['c']): void {
  const [zielony, zolty] = ['#2f8a55', '#ffcf3a']
  s.as({gloss: 0.6}, () => {
    s.bevel(x, y + 0.028, z, 0.21, 0.05, 0.19, zielony, {r: 0.018, top: shade(zielony, 1.25), edge: shade(zielony, 1.4), bottom: true})
    for (const e of [1, -1])
      for (const k of [0.078, -0.078]) {
        const [r, f] = [k > 0 ? 0.046 : 0.036, frame([x + k, y + (k > 0 ? 0.046 : 0.036), z + e * 0.092], [0, 0, e])]
        drum(s, f, r, 0.026, 9, '#23252b', '#3a3d45')
        s.drobne(() => drum(s, {...f, o: place(f, 0, 0, 0.026)}, r * 0.55, 0.005, 7, zolty))
      }
    // Silnik z żeberkami i wlew
    s.cylinder(x - 0.012, y + 0.078, z, 0.062, 0.04, '#3a3d45', {sides: 9, top: '#5b6069'})
    s.cylinder(x - 0.012, y + 0.118, z, 0.07, 0.022, zolty, {sides: 9, r2: 0.05, top: shade(zolty, 1.15)})
    s.drobne(() => {
      s.cylinder(x + 0.02, y + 0.14, z, 0.019, 0.02, '#c9d0d8', {sides: 7, top: '#16181d'})
      s.barrel(x + 0.07, y + 0.095, z - 0.05, 0.014, 0.05, '#8d97a5', {along: 'z', sides: 6, cap: '#23252b'})
      for (const k of [0.088, 0.102]) s.cylinder(x - 0.012, y + k, z, 0.066, 0.006, '#8d97a5', {sides: 9})
    })
  })
  both(side => {
    const g = frame([x - 0.05, y + 0.158, z + side * 0.037], [-0.62, 0.3, side * 0.72])
    s.ico(...place(g, 0, 0, -0.034), 0.044, [zolty, shade(zolty, 1.12)])
    oko(s, g, 0.034, [-side * 0.45, 0.55])
  })
  // Uśmiech z przodu, pod oczami
  s.drobne(() => {
    const u = frame([x - 0.106, y + 0.054, z], [-1, 0, 0])
    wire(
      s,
      [
        [-0.045, 0.008],
        [-0.022, -0.01],
        [0.022, -0.01],
        [0.045, 0.008]
      ].map(([a, b]) => place(u, a!, b!, 0.003)),
      0.009,
      '#16181d'
    )
  })
  // Rączka
  const [gx, gh] = [x + 0.135, y + 0.325]
  both(side => beam(s, [x + 0.07, y + 0.07, z + side * 0.07], [gx, gh, z + side * 0.07], 0.016, '#c9d0d8', 5))
  beam(s, [gx, gh, z - 0.085], [gx, gh, z + 0.085], 0.024, '#23252b', 6)
  s.drobne(() => {
    beam(s, [x + 0.1, y + 0.195, z - 0.07], [x + 0.1, y + 0.195, z + 0.07], 0.011, '#c9d0d8')
    // Numerek z kolejki wisi na rączce i widać go z obu burt
    for (const e of [1, -1]) {
      const f = frame([gx - 0.025, gh - 0.072, z + e * 0.083], [0, 0.12, e])
      beam(s, [gx - 0.006, gh, z + e * 0.07], place(f, 0, 0.034), 0.005, '#8d97a5')
      plyta(
        s,
        f,
        [
          [-0.044, -0.034],
          [0.044, -0.034],
          [0.044, 0.034],
          [-0.044, 0.034]
        ],
        0.004,
        '#fffdf5',
        {brzeg: '#d9d3c0'}
      )
      write(s, {...f, o: place(f, 0, 0, 0.004)}, '2', 0.046, c.roof, {lift: 0.001, bold: 1.3})
    }
  })
}

// --- Wąż z Dystrybutora ---

/** Zwoje: środek, promienie osi węża i grubość */
const ZWOJE = {x: -0.115, a: 0.41, b: 0.226, r: 0.052} as const
/** Kark, od którego kołysze się głowa */
const KARK = {x: 0.327, y: 0.625} as const

/** Ile odcinków dostaje kolejny kawałek drogi i gdzie się kończy: ogon i szyja mocniej się gną, więc mają ich więcej */
const GESTO = [
  [7, 0.065],
  [37, 0.9],
  [13, 1]
] as const
const droga = (punkty: readonly Vec[]): Vector3[] => {
  const krzywa = new CatmullRomCurve3(
    punkty.map(v => new Vector3(...v)),
    false,
    'centripetal'
  )
  krzywa.arcLengthDivisions = 600
  return [
    krzywa.getPointAt(0),
    ...GESTO.flatMap(([ile, koniec], k) => {
      const od = k ? GESTO[k - 1]![1] : 0
      return Array.from({length: ile}, (_, i) => krzywa.getPointAt(Math.min(1, od + ((koniec - od) * (i + 1)) / ile)))
    })
  ]
}

const BOKI = 7
/** Przekroje rury po dowolnej drodze. Kierunek grzbietu niesie się od ogona, więc punkt 0 zostaje na nim w zakrętach i na karku. */
function przekroje(os: readonly Vector3[], r: (k: number) => number): Vec[][] {
  let grzbiet = new Vector3(1, 0, 0)
  return os.map((o, k) => {
    const d = os[Math.min(os.length - 1, k + 1)]!.clone()
      .sub(os[Math.max(0, k - 1)]!)
      .normalize()
    grzbiet = grzbiet.clone().addScaledVector(d, -grzbiet.dot(d)).normalize()
    const bok = d.clone().cross(grzbiet)
    return Array.from({length: BOKI}, (_, i): Vec => {
      const t = (i / BOKI) * Math.PI * 2
      return o
        .clone()
        .addScaledVector(grzbiet, Math.cos(t) * r(k))
        .addScaledVector(bok, Math.sin(t) * r(k))
        .toArray() as Vec
    })
  })
}
/** Z koła robi zaokrąglony prostokąt, bo beczki stoją w rzędach */
const kanciasto = (k: number): number => Math.sign(k) * Math.abs(k) ** 0.62

/** Na którym zwoju leży wąż po `t` obrotach: cały obrót na płask, a wyżej wchodzi dopiero nad własnym ogonem */
const pietro = (t: number): number => {
  const k = Math.max(0, Math.min(1, ((t % 1) - 0.72) / 0.2))
  return Math.floor(t) + k * k * (3 - 2 * k)
}

/** Zielony wąż owinięty dookoła beczek: ogon ma z pistoletu, a głowę podniósł, żeby przeczytać ceny */
function wazZeStacji(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3f434c', '#6a6e77')
  const {x, a, b, r} = ZWOJE
  const obrotow = 2.36
  const zwoje = Array.from({length: 44}, (_, i): Vec => {
    const t = Math.PI * (1.14 + (i / 43) * 2 * obrotow)
    return [x + kanciasto(Math.cos(t)) * a, y + r + 0.002 + pietro((i / 43) * obrotow) * 0.108, -kanciasto(Math.sin(t)) * b]
  })
  const ogon: Vec[] = [
    [-0.668, 0.47, -0.045],
    [-0.672, 0.37, -0.055],
    [-0.655, 0.28, -0.07],
    [-0.6, 0.238, -0.085]
  ]
  const szyja: Vec[] = [
    [0.318, 0.492, 0.055],
    [0.34, 0.55, 0.01],
    [KARK.x, KARK.y, -0.004],
    [0.302, 0.7, 0],
    [0.303, 0.775, 0],
    [0.335, 0.832, 0],
    [0.385, 0.852, 0]
  ]
  const os = droga([...ogon, ...zwoje, ...szyja])
  // Od karku w górę to już część, która się kołysze
  const kark = os.findIndex((v, i) => i > 40 && v.y > KARK.y)
  const grubo = (k: number): number => (k < 11 ? 0.032 + k * 0.0018 : k > kark ? r - Math.min(0.01, (k - kark) * 0.0016) : r)
  const [zielen, wzor] = [c.body, c.accent]
  const barwa = (k: number, i: number): string => {
    const g = Math.min(i, 6 - i)
    if (g === 3) return shade(wzor, 0.92)
    // Siodełka na grzbiecie z ciemną obwódką
    const siodlo = k % 3
    if (siodlo === 1 && g < 2) return shade(wzor, g ? 0.95 : 1.05)
    return shade(zielen, [1.1, 1, 0.84][g]! * (siodlo ? 1 : 0.74))
  }
  const obwody = przekroje(os, grubo)
  const skora = (od: number, ile: number): void => {
    for (let k = od; k < ile; k++)
      for (let i = 0; i < BOKI; i++) {
        const [q, u, j] = [obwody[k]!, obwody[k + 1]!, (i + 1) % BOKI]
        s.quad(q[i]!, q[j]!, u[j]!, u[i]!, barwa(k, i))
      }
  }
  s.as({gloss: 0.55}, () => {
    skora(0, kark)
    s.ruch('wahacz', KARK.x, KARK.y, 0.055, () => {
      skora(kark, obwody.length - 1)
      glowa(s, c)
    })
  })
  pistolet(s, ogon[0]!, c)
  dystrybutor(s, 0.632, y, c)
  // Pasy podjazdu na stacji
  s.drobne(() => {
    const f = frame([0, y, 0], [0, 1, 0], [0, 0, -1])
    for (const e of [1, -1]) pane(s, f, 0, e * 0.229, 2 * l - 0.01, 0.01, '#f6f1e4', 0.001)
    for (const k of [0.36, 0.43, 0.5])
      for (const e of [1, -1])
        flat(
          s,
          f,
          [
            [k, e * 0.16 - 0.05],
            [k + 0.03, e * 0.16 - 0.05],
            [k + 0.06, e * 0.16 + 0.05],
            [k + 0.03, e * 0.16 + 0.05]
          ],
          c.accent,
          0.001
        )
  })
  return s
}

/** Głowa węża: oczy wielkie od cen i rozdwojony język */
function glowa(s: Bryla, c: Part['c']): void {
  const [zielen, jasny] = [c.body, shade(c.body, 1.2)]
  waz(
    s,
    [
      [[0.355, 0.846, 0], 0.04, 0.038],
      [[0.392, 0.858, 0], 0.068, 0.05],
      [[0.43, 0.86, 0], 0.078, 0.053],
      [[0.475, 0.85, 0], 0.062, 0.044],
      [[0.51, 0.838, 0], 0.044, 0.032],
      [[0.524, 0.832, 0], 0.022, 0.016]
    ],
    [zielen, jasny, zielen, jasny, jasny],
    9,
    Math.PI / 2
  )
  both(side => {
    const f = frame([0.437, 0.894, side * 0.041], [0.62, 0.34, side * 0.72])
    oko(s, f, 0.032, [side * 0.55, -0.1])
    s.drobne(() => {
      // Zielona powieka z tyłu, żeby nie było widać białka na wylot
      s.ico(...place(f, 0, 0, -0.032), 0.042, [zielen, jasny])
      // Brwi aż podskoczyły
      const brew = [0.25, 0.5, 0.75].map(k => place(f, Math.cos(Math.PI * k) * 0.038, Math.sin(Math.PI * k) * 0.041, 0.008))
      wire(s, brew, 0.01, shade(zielen, 0.45))
      drum(s, frame([0.508, 0.856, side * 0.02], [0.6, 0.6, side * 0.4]), 0.006, 0.003, 5, '#16302a')
      wire(
        s,
        [
          [0.522, 0.826, side * 0.012],
          [0.497, 0.822, side * 0.044],
          [0.45, 0.828, side * 0.068],
          [0.415, 0.842, side * 0.074]
        ],
        0.008,
        shade(zielen, 0.4)
      )
      // Każda połówka języka w swoją stronę
      wire(
        s,
        [
          [0.515, 0.826, side * 0.003],
          [0.548, 0.822, side * 0.004],
          [0.564, 0.832, side * 0.026]
        ],
        0.011,
        '#e8345a',
        4
      )
    })
  })
}

/** Pistolet na końcu ogona: rękojeść, spust pod osłoną i wygięta lufka */
function pistolet(s: Bryla, [x, h, z]: Vec, c: Part['c']): void {
  s.ruch('wahacz', x, h - 0.01, 0.12, () => {
    const f = frame([x, h, z], [0, 0, 1])
    s.as({gloss: 0.5}, () => {
      s.drobne(() => s.cylinder(x, h - 0.02, z, 0.038, 0.034, c.accent, {sides: 8, top: shade(c.accent, 1.2)}))
      plyta(
        s,
        {...f, o: [x, h, z - 0.021]},
        [
          [-0.022, 0.01],
          [0.022, 0.01],
          [0.028, 0.1],
          [0.034, 0.168],
          [-0.014, 0.19],
          [-0.052, 0.158],
          [-0.034, 0.122],
          [-0.02, 0.1]
        ],
        0.042,
        c.roof,
        {brzeg: shade(c.roof, 1.6)}
      )
    })
    s.as({gloss: 0.9}, () =>
      s.tube(
        [
          [x - 0.03, h + 0.165, z],
          [x - 0.075, h + 0.185, z],
          [x - 0.112, h + 0.17, z],
          [x - 0.13, h + 0.125, z]
        ],
        0.0155,
        '#dfe4ea',
        {sides: 7, r2: 0.012}
      )
    )
    s.drobne(() => {
      wire(
        s,
        [
          [x - 0.018, h + 0.03, z],
          [x - 0.066, h + 0.045, z],
          [x - 0.068, h + 0.12, z],
          [x - 0.045, h + 0.15, z]
        ],
        0.012,
        c.accent,
        4
      )
      beam(s, [x - 0.022, h + 0.115, z], [x - 0.046, h + 0.062, z], 0.012, '#d8322a', 4)
      // Ostatnia kropla
      s.as({gloss: 1}, () => s.ico(x - 0.132, h + 0.105, z, 0.011, '#ff8a5a', {squash: 1.3}))
    })
  })
}

/** Stary dystrybutor: kula na czubku, a na licznikach same dziewiątki */
function dystrybutor(s: Bryla, x: number, y: number, c: Part['c']): void {
  const [kremowy, h] = ['#f6efdc', 0.52]
  s.as({gloss: 0.6}, () => {
    s.box(x, y, 0, 0.17, 0.04, 0.31, c.roof, {top: shade(c.roof, 1.5)})
    s.bevel(x, y + 0.04, 0, 0.135, 0.23, 0.27, c.accent, {r: 0.016, edge: shade(c.accent, 1.2)})
    s.bevel(x, y + 0.262, 0, 0.145, h - 0.262, 0.285, kremowy, {r: 0.03, top: shade(kremowy, 1.05), edge: '#ffffff'})
    s.box(x, y + 0.256, 0, 0.152, 0.014, 0.292, c.body, {top: shade(c.body, 1.2), bottom: true})
    s.cylinder(x, y + h, 0, 0.045, 0.025, c.body, {sides: 8, r2: 0.032})
  })
  s.as({gloss: 0.9, neon: 0.4}, () =>
    s.lathe(
      x,
      y + h + 0.02,
      0,
      [
        [0.03, 0],
        [0.066, 0.038],
        [0.068, 0.08],
        [0.042, 0.122],
        [0, 0.134]
      ],
      ['#ffe9ae', '#fff6d8', '#fffbe9', '#fff6d8'],
      8
    )
  )
  both(side => {
    s.drobne(() => kropla(s, frame([x, y + h + 0.078, side * 0.066], [0, 0, side]), 0.06, '#d9402f', 0.003))
  })
  const ekran = (f: Frame, w: number, ile: number): void => {
    for (const [b, tekst] of [
      [0.048, '9'.repeat(ile)],
      [-0.036, '9'.repeat(ile)]
    ] as const) {
      pane(s, f, 0, b, w, 0.066, '#16181d', 0.003)
      s.drobne(() =>
        s.as({neon: 0.75}, () =>
          write(s, {...f, o: place(f, 0, b)}, tekst, 0.048, b > 0 ? '#ffb52e' : '#ff6a4a', {lift: 0.0045, bold: 0.95})
        )
      )
    }
  }
  const srodek = y + 0.385
  ekran(frame([x - 0.0725, srodek, 0], [-1, 0, 0]), 0.23, 5)
  ekran(frame([x + 0.0725, srodek, 0], [1, 0, 0]), 0.23, 5)
  both(side => ekran(frame([x, srodek, side * 0.1425], [0, 0, side]), 0.098, 2))
  // Pusty wieszak: pistolet poszedł z wężem
  s.drobne(() =>
    both(side => {
      const f = frame([x, y + 0.155, side * 0.135], [0, 0, side])
      pane(s, f, 0, 0, 0.07, 0.13, c.roof, 0.002)
      for (const e of [1, -1]) slat(s, f, e * 0.024, -0.03, 0.012, 0.03, 0.022, STEEL)
    })
  )
}

export const PALIWO: Projekty = {
  'towarowy-kanister': {
    model: kanister,
    towar: wBeczkach({x: (WYCIECIE.x0 + WYCIECIE.x1) / 2, half: 0.292, z: 0.212, dno: 0.243, gora: 0.55})
  },
  'towarowy-waz': {model: wazZeStacji, towar: wBeczkach({x: ZWOJE.x, half: 0.35, z: 0.158, dno: 0.187, gora: 0.66})}
}
