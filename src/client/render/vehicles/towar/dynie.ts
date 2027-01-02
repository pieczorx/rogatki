import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, pane, place, turned, WHITE, wire} from '../parts.ts'
import {gwiazdka, listek, oko, type Pierscien, podwozie, sylwetka} from './czesci.ts'
import type {Projekty} from './projekt.ts'

const mid = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Skorupa wielkiej dyni: co drugi punkt obwodu leży w rowku między żebrami */
interface Skorupa {
  x: number
  /** Parzyste: na przemian grzbiet i rowek */
  n: number
  rowek: number
  /** Na tej wysokości leży ładunek */
  podloga: number
  rzedy: readonly Pierscien[]
}
const punkt = ({x, n, rowek, rzedy}: Skorupa, k: number, i: number, gruba = 0): Vec => {
  const [rx, rz, y] = rzedy[k]!
  const j = ((i % n) + n) % n
  const a = (j / n) * Math.PI * 2
  const q = j % 2 ? rowek : 1
  return [x + Math.cos(a) * (rx * q - gruba), y, -Math.sin(a) * (rz * q - gruba)]
}

/** Otwarta dynia: żebra na zewnątrz, miąższ w środku. `zar` podświetla wnętrze. */
function skorupa(s: Bryla, d: Skorupa, kolor: string, miazsz: string, gruba: number, zar = 0): void {
  const {n, rzedy} = d
  const gora = rzedy.length - 1
  s.as({gloss: 0.55}, () => {
    for (let k = 0; k < gora; k++)
      for (let i = 0; i < n; i++) {
        const c = shade(kolor, (i % 2 ? 1.06 : 0.93) * (0.9 + (k / gora) * 0.22))
        s.tri(punkt(d, k, i), punkt(d, k, i + 1), punkt(d, k + 1, i + 1), c).tri(
          punkt(d, k, i),
          punkt(d, k + 1, i + 1),
          punkt(d, k + 1, i),
          shade(c, 1.03)
        )
      }
  })
  for (let i = 0; i < n; i++)
    s.quad(punkt(d, gora, i), punkt(d, gora, i + 1), punkt(d, gora, i + 1, gruba), punkt(d, gora, i, gruba), shade(miazsz, 1.15))
  // Środek jest gładki, więc wystarczy co drugi punkt
  s.as({neon: zar}, () => {
    const w = (k: number, i: number): Vec => {
      const v = punkt(d, k, i, k === gora ? gruba : gruba * 1.3)
      return v
    }
    // Podłoga leży wyżej niż spód skorupy: najniżej i tak nic by się nie zmieściło
    const pietra = [gora, 2, 1]
    for (const [q, k] of pietra.slice(0, -1).entries())
      for (let i = 0; i < n; i += 2)
        s.quad(w(k, i), w(k, i + 2), w(pietra[q + 1]!, i + 2), w(pietra[q + 1]!, i), q ? shade(miazsz, 0.84) : miazsz)
    fan(
      s,
      Array.from({length: n / 2}, (_, i): Vec => [w(1, i * 2)[0], d.podloga, w(1, i * 2)[2]]),
      shade(miazsz, 0.7)
    )
  })
}

/** Mała dynia do ładunku: ścianki na przemian jaśniejsze i ciemniejsze udają żebra */
function dynka(s: Bryla, [x, y, z]: Vec, r: number, i: number): void {
  const h = hash(i, 61)
  const c = BARWY.dynie[h % 3]!
  const n = 6
  const q = 0.94 + ((h >>> 3) % 4) * 0.03
  const at = (j: number, d: number, up: number): Vec => {
    const a = ((j + (h & 3) * 0.25) / n) * Math.PI * 2
    return [x + Math.cos(a) * d * r * q, y + up * r, z - Math.sin(a) * d * r * q]
  }
  s.as({gloss: 0.5}, () => {
    for (let j = 0; j < n; j++) {
      const k = shade(c, j % 2 ? 1.1 : 0.9)
      s.quad(at(j, 0.55, -0.74), at(j + 1, 0.55, -0.74), at(j + 1, 1, -0.1), at(j, 1, -0.1), shade(k, 0.9))
      s.quad(at(j, 1, -0.1), at(j + 1, 1, -0.1), at(j + 1, 0.66, 0.6), at(j, 0.66, 0.6), k)
      s.tri(at(j, 0.66, 0.6), at(j + 1, 0.66, 0.6), at(0, 0, 0.5), shade(k, 1.1))
    }
    s.cylinder(x, y + r * 0.45, z, r * 0.17, r * 0.5, h & 4 ? '#5f8a3e' : '#7a8f3a', {sides: 3, r2: 0, turn: h & 3})
  })
}

/** Układa dynki warstwami w skorupie, od podłogi; wyższe leżą w dołkach niższych, a żadna nie dotyka ścianki */
function stos(s: Bryla, d: Skorupa, gruba: number, r: number, warstw: number, limit: number): void {
  const miejsca: Vec[] = []
  const krok = r * 1.98
  for (let k = 0; k < warstw; k++) {
    const y = d.podloga + r * 0.76 + k * r * 1.32
    // Ile zostaje na środek dyni na tej wysokości; ponad brzegiem liczy się sam brzeg
    const [a, b] = [-0.5, 0.3]
      .map(q => {
        const h = Math.min(y + q * r, d.rzedy.at(-1)![2])
        const i = Math.max(
          0,
          d.rzedy.findIndex(p => p[2] >= h)
        )
        const [p0, p1] = [d.rzedy[Math.max(0, i - 1)]!, d.rzedy[i]!]
        const t = i ? (h - p0[2]) / (p1[2] - p0[2]) : 0
        return [0, 1].map(o => (p0[o]! + (p1[o]! - p0[o]!) * t) * d.rowek - gruba - r * 0.94) as [number, number]
      })
      .reduce((u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1])])
    // Na samej górze zawsze dwa rzędy, bo jeden wyglądałby na niepełny
    for (const z of (warstw - k) % 2 ? [-r, r] : [-krok, 0, krok]) {
      const luz = 1 - (z / b) ** 2
      if (luz < 0) continue
      const ile = Math.floor((2 * a * Math.sqrt(luz)) / krok) + 1
      for (let i = 0; i < ile; i++) {
        const g = hash(i, k, Math.round(z * 99) + 50)
        miejsca.push([d.x + (i - (ile - 1) / 2) * krok + ((g & 7) - 3.5) * 0.0015, y + (((g >>> 3) & 7) - 3.5) * 0.002, z])
      }
    }
  }
  const n = Math.min(limit, miejsca.length)
  for (const [i, m] of miejsca.slice(0, n).entries()) s.ruch('sztuka', 0, 0, prog(i, n), () => dynka(s, m, r, i))
}
/** Liść dyni: pięć klap na płasko */
function lisc(s: Bryla, f: Frame, r: number, kolor: string): void {
  const at = (a: number, q: number, up: number): Vec => place(f, Math.cos(a) * r * q, Math.sin(a) * r * q, up)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4
    listek(s, [place(f, 0, 0, 0.012), at(a - 0.55, 0.62, 0), at(a, 1, -0.006), at(a + 0.55, 0.62, 0)], shade(kolor, i % 2 ? 1.3 : 1.15))
  }
}

/** Zawijas: spirala w płaszczyźnie burty, od `a` w stronę `b` i do środka */
function zawijas(o: Vec, r: number, od: number, obrotow: number, kier: 1 | -1, n: number): Vec[] {
  return Array.from({length: n + 1}, (_, i): Vec => {
    const t = i / n
    const a = od + kier * t * obrotow * Math.PI * 2
    const q = r * (1 - t * 0.8)
    return [o[0] + Math.cos(a) * q, o[1] + Math.sin(a) * q, o[2]]
  })
}

const KARETA: Skorupa = {
  x: -0.02,
  n: 18,
  rowek: 0.92,
  podloga: 0.335,
  rzedy: [
    [0.17, 0.11, 0.275],
    [0.305, 0.185, 0.335],
    [0.36, 0.222, 0.45],
    [0.335, 0.208, 0.56],
    [0.275, 0.172, 0.625]
  ]
}

/** Kareta z dyni: złote koła i zawijasy, na koźle mysz z różdżką, z tyłu pantofelek na poduszce, a zegar pokazuje za pięć dwunastą */
function kopciuszek(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3a2f66', '#54459a')
  const zloto = c.accent
  s.drobne(() =>
    both(side => {
      for (let i = 0; i < 3; i++)
        gwiazdka(s, frame([(i - 1) * 0.4, y - 0.021, side * 0.235], [0, 0, side]), 0.02, 5, i % 2 ? WHITE : zloto, {lift: 0.002})
    })
  )
  skorupa(s, KARETA, c.body, '#f6c05a', 0.03)
  // Złota rama: wygina się pod dynią i kończy zawijasami z przodu i z tyłu
  s.as({gloss: 0.9}, () => {
    both(side => {
      const z = side * 0.13
      s.tube(
        [
          [-0.47, y + 0.2, z],
          [-0.33, y + 0.135, z],
          [-0.15, y + 0.085, z],
          [0.12, y + 0.085, z],
          [0.29, y + 0.11, z],
          [0.44, y + 0.18, z]
        ],
        0.017,
        zloto,
        {sides: 4}
      )
      for (const x of [-0.33, 0.3]) beam(s, [x, y + 0.13, side * 0.1], [x, y + 0.13, side * 0.245], 0.028, shade(zloto, 0.8), 4)
    })
    // Zawijas jak z baśni, pod nim siedzi stangret
    s.tube([[0.37, y + 0.14, 0], [0.47, y + 0.2, 0], ...zawijas([0.485, y + 0.315, 0], 0.085, -0.9, 1.1, 1, 8)], 0.019, zloto, {
      sides: 4,
      r2: 0.011
    })
    korona(s, zloto)
  })
  // Koła: duże z tyłu, mniejsze z przodu
  both(side => {
    kolo(s, -0.33, y, 0.138, side, zloto, shade(c.body, 0.62))
    kolo(s, 0.3, y, 0.112, side, zloto, shade(c.body, 0.62))
    drzwiczki(s, y, side, c.body, zloto)
  })
  // Pędy wychodzą spod korony, trzymają się skorupy i zakręcają dopiero na końcu
  const zielen = c.roof
  for (const [i, kier] of [
    [2, -1],
    [7, 1],
    [11, -1],
    [16, 1]
  ] as const) {
    const na = (k: number, q: number, du: number, out: number): Vec => {
      const [a, b] = [punkt(KARETA, k, i, -out), punkt(KARETA, k + 1, i, -out)]
      const [c0, d0] = [punkt(KARETA, k, i + kier, -out), punkt(KARETA, k + 1, i + kier, -out)]
      return mid(mid(a, b, q), mid(c0, d0, q), du)
    }
    const o = na(3, 0.45, 0, 0.012)
    lisc(s, frame(o, [o[0] - KARETA.x, 0.16, o[2] * 1.5]), 0.062, zielen)
    s.drobne(() =>
      wire(
        s,
        [na(3, 0.95, 0, 0.012), na(3, 0.2, 0.3, 0.02), na(2, 0.6, 0.75, 0.02), na(2, 0.2, 0.7, 0.03), na(2, 0.3, 0.35, 0.045)],
        0.013,
        zielen
      )
    )
  }
  mysz(s, 0.415, y + 0.185, zloto)
  pantofelek(s, -l + 0.075, y, zloto)
  return s
}

const wyzej = ([x, y, z]: Vec, h: number): Vec => [x, y + h, z]

/** Złota obręcz z ząbkami na brzegu dyni, jak korona */
function korona(s: Bryla, zloto: string): void {
  const d = KARETA
  const gora = d.rzedy.length - 1
  for (let i = 0; i < d.n; i++) {
    const [a, b] = [punkt(d, gora, i, -0.006), punkt(d, gora, i + 1, -0.006)]
    s.quad(wyzej(a, -0.022), wyzej(b, -0.022), wyzej(b, 0.012), wyzej(a, 0.012), i % 2 ? zloto : shade(zloto, 1.15))
    if (i % 2) continue
    // Zęby tylko na końcach, żeby z boku było widać ładunek
    const m = mid(a, b, 0.5)
    if (Math.abs(m[0] - d.x) < 0.12) continue
    s.drobne(() => listek(s, [wyzej(a, -0.012), wyzej(b, -0.012), wyzej(m, 0.05)], zloto, shade(zloto, 0.85)))
  }
}

/** Koło ze szprychami, które się kręci; stoi na pokładzie, więc nie jest kołem wagonu */
function kolo(s: Bryla, x: number, y: number, r: number, side: 1 | -1, zloto: string, ciemne: string): void {
  const n = 10
  s.ruch('korba', x, y + r, -1, () =>
    s.as({gloss: 0.85}, () => {
      const f = frame([x, y + r, side * 0.244], [0, 0, side])
      const at = (i: number, q: number, up: number): Vec => {
        const a = (i / n) * Math.PI * 2
        return place(f, Math.cos(a) * q, Math.sin(a) * q, up)
      }
      const w = r * 0.82
      for (let i = 0; i < n; i++) {
        s.quad(at(i, r, -0.01), at(i + 1, r, -0.01), at(i + 1, r, 0.014), at(i, r, 0.014), ciemne)
        s.quad(at(i, w, 0.016), at(i, r, 0.014), at(i + 1, r, 0.014), at(i + 1, w, 0.016), zloto)
      }
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI + 0.2
        const [u, v] = [Math.cos(a), Math.sin(a)]
        pane(s, {...f, r: [f.r[0] * u, v, 0], u: [-f.r[0] * v, u, 0]}, 0, 0, w * 2.04, 0.016, shade(zloto, i % 2 ? 1.1 : 0.95), 0.004)
      }
      // Tył koła widać tylko przez szparę za dynią
      s.drobne(() => {
        for (let i = 0; i < n; i++) s.quad(at(i + 1, w, -0.01), at(i + 1, r, -0.01), at(i, r, -0.01), at(i, w, -0.01), shade(zloto, 0.85))
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI + 0.2
          const [u, v] = [Math.cos(a), Math.sin(a)]
          pane(
            s,
            {...f, r: [-f.r[0] * u, -v, 0], u: [-f.r[0] * v, u, 0], n: [0, 0, -side]},
            0,
            0,
            w * 2.04,
            0.016,
            shade(zloto, 0.85),
            0.008
          )
        }
      })
      drum(s, f, r * 0.24, 0.024, 6, zloto, shade(zloto, 1.3))
    })
  )
}

function drzwiczki(s: Bryla, y: number, side: number, dynia: string, zloto: string): void {
  const x = KARETA.x
  s.as({gloss: 0.7}, () => {
    s.bevel(x, y + 0.13, side * 0.208, 0.155, 0.225, 0.048, shade(dynia, 0.82), {r: 0.02, top: dynia, edge: zloto, bottom: true})
    const f = frame([x, y + 0.245, side * 0.232], [0, 0, side])
    // Okienko w kształcie serca byłoby już przesadą, więc jest łukowe
    flat(
      s,
      f,
      [
        [-0.045, 0.0],
        [0.045, 0.0],
        [0.045, 0.045],
        [0.028, 0.07],
        [0, 0.08],
        [-0.028, 0.07],
        [-0.045, 0.045]
      ],
      '#ffe7b0',
      0.004,
      1
    )
    s.drobne(() => {
      flat(
        s,
        f,
        [
          [-0.053, -0.008],
          [0.053, -0.008],
          [0.053, 0.049],
          [0.033, 0.079],
          [0, 0.09],
          [-0.033, 0.079],
          [-0.053, 0.049]
        ],
        zloto,
        0.002
      )
      // Firanki, klamka i stopień
      flat(
        s,
        f,
        [
          [-0.045, 0.045],
          [-0.045, 0.0],
          [-0.03, 0.0],
          [-0.012, 0.075],
          [-0.028, 0.07]
        ],
        '#c94f8a',
        0.0055
      )
      flat(
        s,
        f,
        [
          [0.045, 0.045],
          [0.028, 0.07],
          [0.012, 0.075],
          [0.03, 0.0],
          [0.045, 0.0]
        ],
        '#c94f8a',
        0.0055
      )
      drum(s, {...f, o: place(f, side * 0.05, -0.035)}, 0.009, 0.012, 6, zloto)
      pane(s, f, 0, -0.058, 0.106, 0.062, zloto, 0.002)
      pane(s, f, 0, -0.058, 0.09, 0.046, shade(dynia, 0.7), 0.004)
      s.box(x, y + 0.055, side * 0.235, 0.13, 0.014, 0.06, zloto, {bottom: true})
      for (const e of [-0.05, 0.05]) beam(s, [x + e, y + 0.06, side * 0.225], [x + e, y + 0.135, side * 0.2], 0.01, shade(zloto, 0.8))
    })
    // Zegar: za pięć dwunasta
    const z = frame([x, y + 0.405, side * 0.222], [0, 0.2, side])
    drum(s, z, 0.05, 0.014, 10, zloto, shade(zloto, 1.2), 0, 0.046, -0.03)
    flat(s, z, circle(0.037, 10), '#fffdf4', 0.0155)
    for (const [a, d, w] of [
      [Math.PI / 2 + 0.05, 0.02, 0.008],
      [Math.PI / 2 + Math.PI / 6, 0.031, 0.006]
    ] as const)
      s.drobne(() => beam(s, place(z, 0, 0, 0.018), place(z, Math.cos(a) * d, Math.sin(a) * d, 0.018), w, '#23252b'))
  })
}

/** Mysz stangret: cylinder, frak i różdżka zamiast bata */
function mysz(s: Bryla, x: number, y: number, zloto: string): void {
  const [futro, uszy] = ['#a9a4b0', '#f2b6bc']
  s.box(x, y - 0.045, 0, 0.12, 0.045, 0.29, '#a83a5a', {top: '#c94f72', bottom: true, taper: 0.9})
  s.cylinder(x, y, 0, 0.045, 0.085, '#3a4f9a', {sides: 7, r2: 0.03})
  s.ico(x + 0.008, y + 0.118, 0, 0.046, [futro, shade(futro, 1.08)])
  both(side => {
    const u = frame([x - 0.006, y + 0.15, side * 0.045], [0.5, 0.15, side * 0.8])
    drum(s, u, 0.034, 0.01, 7, futro, uszy)
    fan(
      s,
      circle(0.034, 7)
        .map(([a, b]) => place(u, a, b))
        .toReversed(),
      futro
    )
  })
  s.as({gloss: 0.6}, () => {
    s.cylinder(x, y + 0.155, 0, 0.038, 0.008, '#23252b', {sides: 6})
    s.cylinder(x, y + 0.163, 0, 0.024, 0.045, '#23252b', {sides: 6, r2: 0.028})
  })
  s.drobne(() => {
    s.cylinder(x, y + 0.163, 0, 0.0265, 0.012, '#d8432f', {sides: 6})
    turned(
      s,
      frame([x + 0.042, y + 0.112, 0], [1, -0.15, 0]),
      [
        [0.024, 0],
        [0.006, 0.034],
        [0, 0.036]
      ],
      6,
      [shade(futro, 1.12), '#e07a8a']
    )
    both(side => {
      s.box(x + 0.042, y + 0.126, side * 0.021, 0.012, 0.014, 0.011, '#16181d')
      beam(s, [x + 0.005, y + 0.07, side * 0.035], [x + 0.055, y + 0.06, side * 0.055], 0.02, '#3a4f9a', 5)
    })
    wire(
      s,
      [
        [x - 0.04, y + 0.015, 0.02],
        [x - 0.085, y + 0.0, 0.05],
        [x - 0.09, y + 0.05, 0.075]
      ],
      0.009,
      uszy
    )
  })
  // Różdżka z gwiazdą po prawej, cugle po lewej
  s.drobne(() => beam(s, [x + 0.055, y + 0.055, 0.055], [x + 0.115, y + 0.2, 0.085], 0.01, '#fff6e0', 4))
  s.as({neon: 0.8}, () => {
    for (const e of [1, -1]) gwiazdka(s, frame([x + 0.118, y + 0.212, 0.086], [0.35 * e, 0, e]), 0.036, 5, '#ffe27a', {lift: 0.003})
  })
  s.drobne(() =>
    wire(
      s,
      [
        [x + 0.055, y + 0.055, -0.055],
        [x + 0.1, y + 0.02, -0.06],
        [x + 0.115, y - 0.06, -0.03]
      ],
      0.007,
      zloto
    )
  )
}

/** Szklany pantofelek na poduszce z frędzlami, na złotym postumencie z tyłu karety */
function pantofelek(s: Bryla, x: number, y: number, zloto: string): void {
  s.as({gloss: 0.8}, () =>
    s.lathe(
      x,
      y,
      0,
      [
        [0.06, 0],
        [0.05, 0.016],
        [0.018, 0.04],
        [0.018, 0.17],
        [0.05, 0.2]
      ],
      [zloto, shade(zloto, 1.2), zloto, shade(zloto, 1.1)],
      6
    )
  )
  s.bevel(x, y + 0.195, 0, 0.145, 0.05, 0.2, '#b5306a', {r: 0.022, top: '#d8508a', edge: '#c94078'})
  s.drobne(() => {
    for (const a of [-0.066, 0.066])
      for (const b of [-0.094, 0.094]) s.cylinder(x + a, y + 0.18, b, 0.013, 0.032, zloto, {sides: 4, r2: 0.005})
  })
  const o = y + 0.243
  const k = 1.3
  s.as({gloss: 1, neon: 0.3}, () => {
    sylwetka(
      s,
      (
        [
          [-0.058, 0],
          [-0.044, 0],
          [-0.036, 0.04],
          [0.008, 0.012],
          [0.028, 0],
          [0.066, 0],
          [0.07, 0.016],
          [0.03, 0.036],
          [-0.014, 0.05],
          [-0.058, 0.086],
          [-0.066, 0.068]
        ] as const
      ).map(([a, b]): [number, number] => [x + 0.004 + a * k, o + b * k]),
      0.026,
      '#8fd4f2',
      '#dff6ff'
    )
    for (const e of [1, -1])
      gwiazdka(s, frame([x + 0.05, o + 0.028, e * 0.027], [0, 0, e]), 0.022, 4, '#ffffff', {lift: 0.003, wglebienie: 0.3})
  })
}
const GLOWA: Skorupa = {
  x: 0.06,
  n: 28,
  rowek: 0.94,
  podloga: 0.305,
  rzedy: [
    [0.37, 0.2, 0.192],
    [0.475, 0.252, 0.275],
    [0.5, 0.266, 0.41],
    [0.46, 0.246, 0.54],
    [0.37, 0.196, 0.63]
  ]
}

/** Punkt na skorupie: `u` w krokach obwodu od środka burty, `h` to wysokość; `out` odsuwa od powierzchni */
function naSkorupie(d: Skorupa, side: number, u: number, h: number, out: number): Vec {
  const t = (side > 0 ? 0.75 : 0.25) * d.n + u
  const i = Math.floor(t)
  let k = 0
  while (k < d.rzedy.length - 2 && h > d.rzedy[k + 1]![2]) k++
  const [y0, y1] = [d.rzedy[k]![2], d.rzedy[k + 1]![2]]
  const q = (h - y0) / (y1 - y0)
  const v = mid(
    mid(punkt(d, k, i, -out), punkt(d, k + 1, i, -out), q),
    mid(punkt(d, k, i + 1, -out), punkt(d, k + 1, i + 1, -out), q),
    t - i
  )
  return [v[0], h, v[2]]
}

/** Wycięcie w skorupie między dwiema krzywymi; łamie się tam, gdzie żebra, więc leży na nich równo */
function wyciecie(
  s: Bryla,
  side: number,
  [u0, u1]: readonly [number, number],
  dol: (u: number) => number,
  gora: (u: number) => number,
  kolor: string,
  out: number
): void {
  const kolumny = [u0]
  for (let u = Math.floor(u0) + 1; u < u1 - 0.02; u++) if (u > u0 + 0.02) kolumny.push(u)
  kolumny.push(u1)
  for (let i = 0; i < kolumny.length - 1; i++) {
    const [a, b] = [kolumny[i]!, kolumny[i + 1]!]
    const at = (u: number, q: number): Vec => naSkorupie(GLOWA, side, u, dol(u) + (gora(u) - dol(u)) * q, out)
    for (const q of [0, 0.5]) s.quad(at(a, q), at(b, q), at(b, q + 0.5), at(a, q + 0.5), kolor)
  }
}

// Dolna i górna krawędź uśmiechu: kąciki idą do góry
const dol = (u: number): number => 0.258 + 0.0066 * u * u
const gora = (u: number): number => 0.355 + 0.0026 * u * u

/** Wielka dynia z wyciętym uśmiechem, który świeci od środka: kapelusz stracha na bakier, a na rękawicy siedzi wrona */
function strach(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4f3a28', '#8a6a3e')
  skorupa(s, GLOWA, c.body, c.accent, 0.03, 0.35)
  const ciemny = shade(c.body, 0.42)
  both(side => {
    // Oczy pod złym kątem, ale uśmiech szczery
    const ksztalty: [readonly [number, number], (u: number) => number, (u: number) => number][] = []
    for (const e of [1, -1]) {
      const [a, b] = e > 0 ? [1.1, 3.3] : [-3.3, -1.1]
      ksztalty.push([[a, b], () => 0.442, u => 0.585 - Math.abs(Math.abs(u) - 2) * 0.1])
    }
    ksztalty.push([[-0.6, 0.6], () => 0.392, u => 0.45 - Math.abs(u) * 0.08])
    // Uśmiech z trzema zębami: kawałek po kawałku, a tam, gdzie ząb, wycięcie jest węższe
    for (const [a, b, zDolu, zGory] of [
      [-4.6, -3, 0, 0],
      [-3, -2, 0, 0.042],
      [-2, 0.5, 0, 0],
      [0.5, 1.6, 0.04, 0],
      [1.6, 2.4, 0, 0],
      [2.4, 3.2, 0, 0.034],
      [3.2, 4.6, 0, 0]
    ] as const)
      ksztalty.push([[a, b], u => Math.min(dol(u) + zDolu, gora(u)), u => Math.max(gora(u) - zGory, dol(u))])
    s.as({neon: 0.9}, () => {
      for (const [zakres, a, b] of ksztalty) wyciecie(s, side, zakres, a, b, c.accent, 0.012)
    })
    // Ciemny brzeg wycięcia
    s.drobne(() => {
      for (const [zakres, a, b] of ksztalty.slice(0, 3)) {
        const szerzej = [zakres[0] - 0.16, zakres[1] + 0.16] as const
        wyciecie(
          s,
          side,
          szerzej,
          u => a(u) - 0.012,
          u => b(u) + 0.014,
          ciemny,
          0.007
        )
      }
      wyciecie(
        s,
        side,
        [-4.75, 4.75],
        u => dol(u) - 0.012,
        u => gora(u) + 0.012,
        ciemny,
        0.007
      )
      // Łata przyszyta na skroni
      const f = frame(naSkorupie(GLOWA, side, side * -4.5, 0.5, 0.012), [side * (side * 0.5), 0.25, side])
      pane(s, f, 0, 0, 0.085, 0.075, '#5f7fb0', 0.004)
      for (const [a, b] of [
        [-0.036, 0.031],
        [0, 0.037],
        [0.036, 0.031],
        [-0.036, -0.031],
        [0, -0.037],
        [0.036, -0.031]
      ] as const)
        pane(s, f, a, b, 0.005, 0.018, WHITE, 0.006)
    })
  })
  kapelusz(s, y, c.roof, c.accent)
  // Ręce z kija i rękawice
  for (const e of [1, -1]) {
    const [a, b]: Vec[] =
      e > 0
        ? [
            [0.53, y + 0.2, 0],
            [l - 0.055, y + 0.3, 0]
          ]
        : [
            [-0.4, y + 0.2, 0],
            [-l + 0.05, y + 0.33, 0]
          ]
    beam(s, a!, b!, 0.034, '#7a5230', 6)
    rekawica(s, b!, e)
  }
  wrona(s, l - 0.05, y + 0.385)
  // Słoma pod dynią
  s.drobne(() => {
    for (let i = 0; i < 64; i++) {
      const g = hash(i, 13)
      const side = i % 2 ? 1 : -1
      const x = -l + 0.06 + ((g & 255) / 255) * (2 * l - 0.12)
      const z = side * (0.13 + ((g >>> 8) & 63) / 720)
      const dl = 0.05 + ((g >>> 14) & 7) * 0.006
      const a = ((g >>> 17) & 15) * 0.2
      const k = ['#e8c25a', '#f4d67a', '#cfa23e'][i % 3]!
      listek(
        s,
        [
          [x, y + 0.002, z],
          [x + 0.016, y + 0.002, z + side * 0.008],
          [x + Math.cos(a) * dl, y + 0.035 + (g & 3) * 0.008, Math.max(-0.262, Math.min(0.262, z + side * Math.sin(a) * dl))]
        ],
        k
      )
    }
  })
  return s
}

/** Kapelusz na bakier: rondo, pogięty stożek, przepaska i słoma spod spodu */
function kapelusz(s: Bryla, y: number, kolor: string, pas: string): void {
  const f = frame([-0.335, y + 0.445, 0], [-0.42, 0.9, 0], [1, 0.4, 0])
  s.as({sway: 0.01}, () => {
    turned(
      s,
      f,
      [
        [0.1, -0.012],
        [0.215, -0.016],
        [0.222, -0.006],
        [0.13, 0.014],
        [0.118, 0.06],
        [0.088, 0.15]
      ],
      11,
      [shade(kolor, 0.55), shade(kolor, 1.3), kolor, shade(kolor, 0.9), shade(kolor, 1.08)]
    )
    // Czubek załamał się w drodze
    const [a, b, e] = [place(f, 0, 0, 0.145), place(f, -0.02, 0, 0.21), place(f, 0.045, 0, 0.255)]
    s.tube([a, b, e], 0.088, shade(kolor, 1.16), {sides: 9, r2: 0.016})
  })
  turned(
    s,
    f,
    [
      [0.134, 0.016],
      [0.131, 0.05]
    ],
    11,
    [pas]
  )
  s.drobne(() => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.1
      const at = (q: number, up: number, d = 0): Vec => place(f, Math.cos(a + d) * q, Math.sin(a + d) * q, up)
      listek(s, [at(0.15, -0.012), at(0.15, -0.012, 0.12), at(0.222, -0.07 - (i % 3) * 0.012, 0.05)], i % 2 ? '#e8c25a' : '#f4d67a')
    }
    for (const side of [1, -1]) {
      const g = frame(place(f, 0, 0, 0.095), [0, 0, side], f.n)
      const h = {...g, o: place(g, 0, 0, 0.106)}
      pane(s, h, 0, 0.01, 0.06, 0.055, '#c8553a', 0.004)
      for (const e of [-0.026, 0.026]) beam(s, place(h, e, 0.032, 0.005), place(h, e, 0.044, 0.003), 0.006, WHITE)
    }
  })
}

/** Rękawica robocza, z której wystaje słoma; macha, gdy wagon jedzie */
function rekawica(s: Bryla, [x, y, z]: Vec, e: number): void {
  const c = '#d8cba8'
  s.cylinder(x - e * 0.005, y - 0.012, z, 0.03, 0.03, '#b8432f', {sides: 7})
  s.bevel(x, y + 0.015, z, 0.05, 0.05, 0.075, c, {r: 0.014, bottom: true})
  s.drobne(() => {
    for (const k of [-0.027, 0, 0.027]) beam(s, [x + e * 0.008, y + 0.05, z + k], [x + e * 0.022, y + 0.09, z + k * 1.25], 0.022, c, 5)
    for (const k of [-0.03, 0.01, 0.032])
      listek(
        s,
        [
          [x - 0.01, y - 0.008, z + k],
          [x + 0.006, y - 0.008, z + k],
          [x - e * 0.01, y - 0.055, z + k * 1.5]
        ],
        '#e8c25a'
      )
  })
}

/** Wrona, na którą strach w ogóle nie działa */
function wrona(s: Bryla, x: number, y: number): void {
  const [pioro, jasne] = ['#2b2d38', '#454a5e']
  s.as({gloss: 0.5}, () => {
    s.ico(x - 0.012, y + 0.055, 0, 0.05, [pioro, jasne, pioro], {squash: 0.9})
    listek(
      s,
      [
        [x - 0.045, y + 0.07, 0.022],
        [x - 0.045, y + 0.07, -0.022],
        [x - 0.115, y + 0.035, -0.014],
        [x - 0.115, y + 0.035, 0.014]
      ],
      jasne,
      pioro
    )
    s.ruch('wahacz', x - 0.005, y + 0.075, 0.14, () => {
      s.ico(x + 0.008, y + 0.11, 0, 0.034, [pioro, jasne])
      turned(
        s,
        frame([x + 0.03, y + 0.11, 0], [1, -0.15, 0]),
        [
          [0.015, 0],
          [0.008, 0.025],
          [0, 0.034]
        ],
        5,
        ['#f0a030', '#ffbe4a']
      )
      s.drobne(() => {
        both(side => oko(s, frame([x + 0.018, y + 0.118, side * 0.026], [0.45, 0.1, side]), 0.011, [0.2 * side, -0.3]))
        for (const e of [-0.008, 0.008])
          listek(
            s,
            [
              [x - 0.002, y + 0.138, e],
              [x + 0.008, y + 0.138, e],
              [x - 0.02, y + 0.165, e * 2]
            ],
            jasne
          )
      })
    })
    s.drobne(() =>
      both(side => {
        listek(
          s,
          [
            [x + 0.015, y + 0.075, side * 0.04],
            [x - 0.02, y + 0.085, side * 0.044],
            [x - 0.085, y + 0.045, side * 0.034],
            [x - 0.02, y + 0.03, side * 0.052]
          ],
          jasne
        )
        beam(s, [x - 0.01, y + 0.015, side * 0.016], [x - 0.008, y - 0.03, side * 0.016], 0.007, '#f0a030')
      })
    )
  })
}

export const DYNIE: Projekty = {
  'towarowy-kopciuszek': {model: kopciuszek, towar: s => stos(s, KARETA, 0.036, 0.053, 5, 35)},
  'towarowy-strach': {model: strach, towar: s => stos(s, GLOWA, 0.036, 0.068, 4, 35)}
}
