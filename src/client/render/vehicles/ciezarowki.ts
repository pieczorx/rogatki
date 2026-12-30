import type {Goods, Vehicle} from '../../../shared/catalog/types.ts'
import {hash} from '../../../shared/random.ts'
import {shade, type Vec} from '../kit.ts'
import {kierowca, os, W} from './autobusy.ts'
import {Bryla} from './bryla.ts'
import {kontenery, type Loze, type Miernik, naPlatformie, rurka, slupki, wSkrzyni} from './ladunki.ts'
import {write} from './letters.ts'
import {has, paintLook, type Part} from './livery.ts'
import {
  against,
  antenna,
  beam,
  both,
  CHROME,
  circle,
  crew,
  DARK,
  drum,
  exhaust,
  fan,
  flat,
  frame,
  GLASS,
  headlight,
  horns,
  IRON,
  ladder,
  LAMP,
  mirror,
  pane,
  RED,
  rim,
  RUBBER,
  slat,
  STEEL,
  turned,
  WHITE,
  wire
} from './parts.ts'

/**
 * Ciężarówki. Stoją na jezdni jak autobusy (koła na y = 0) i mieszczą się w tej samej szerokości pasa. Przód to kabina odlana
 * z profilu, a za nią rama i to, co na niej: skrzynia, wywrotka, cysterna. Naczepa jest osobnym członem, który opiera się
 * o siodło ciągnika, więc na zakręcie łamie się sama.
 */

/** Podłoga skrzyni nad jezdnią: tuż nad kołami */
const PODLOGA = 0.138
/** Tak daleko za środkiem ciągnika jest siodło, na którym leży naczepa */
const SIODLO = 0.19
/** O tyle naczepa wystaje nad ciągnik, licząc od przodu własnego członu */
const NAD_CIAGNIK = 0.5

const naczepa = (v: Vehicle): boolean => v.look.extras?.includes('naczepa') ?? false

/**
 * Dwa punkty członu, które trzymają się pasa: u naczepy siodło i jej własne osie, u reszty osie rozstawione równo.
 * Bez tego naczepa na zakręcie odjeżdżałaby od ciągnika.
 */
export function podparcie(v: Vehicle, i: number): readonly [number, number] {
  const l = v.look.length
  return naczepa(v) && i === 1 ? [l - SIODLO, -l * 0.24] : [l * 0.31, -l * 0.31]
}

// --- Bryły ---

type Punkt = readonly [number, number]

/**
 * Bryła z profilu bocznego (przeciwnie do wskazówek zegara, gdy patrzy się z prawej), wyciągnięta w szerz ze ściętymi
 * krawędziami. `srodek` musi widzieć cały profil: do niego schodzą się ścięcia.
 */
function odlew(s: Bryla, profil: readonly Punkt[], w: number, r: number, srodek: Punkt, pas: (i: number) => string, bok: string): void {
  const [mx, my] = srodek
  const maly = profil.map(([x, y]): Punkt => {
    const far = Math.hypot(x - mx, y - my)
    const k = 1 - r / far
    return [mx + (x - mx) * k, my + (y - my) * k]
  })
  const n = profil.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = [profil[i]!, profil[j]!, maly[j]!, maly[i]!]
    const c = pas(i)
    const z = w - r
    s.quad([ax, ay, -z], [bx, by, -z], [bx, by, z], [ax, ay, z], c)
    const jasny = shade(c, 1.08)
    s.quad([ax, ay, z], [bx, by, z], [cx, cy, w], [dx, dy, w], jasny)
    s.quad([bx, by, -z], [ax, ay, -z], [dx, dy, -w], [cx, cy, -w], jasny)
    s.tri([mx, my, w], [dx, dy, w], [cx, cy, w], bok).tri([mx, my, -w], [cx, cy, -w], [dx, dy, -w], bok)
  }
}

/** Skrzynia między x0 a x1, zwężona ku górze o `t` */
const bryla = (s: Bryla, x0: number, x1: number, y: number, h: number, w: number, color: string, top = shade(color, 1.12)): void =>
  void s.bevel((x0 + x1) / 2, y, 0, x1 - x0, h, 2 * w, color, {r: 0.008, top, bottom: true})

// --- Podwozie ---

/** Dwie podłużnice z poprzeczkami, wał, zbiornik i skrzynka na akumulatory */
function rama(s: Bryla, x0: number, x1: number, o: {zbiornik?: number; skrzynka?: number; zapas?: number} = {}): void {
  const l = x1 - x0
  const mid = (x0 + x1) / 2
  both(side => s.box(mid, 0.082, side * 0.062, l, 0.036, 0.022, '#2f3238', {top: '#4a4e57', bottom: true}))
  s.box(mid, 0.07, 0, l - 0.04, 0.022, 0.05, '#23252b', {bottom: true})
  s.drobne(() => {
    const n = Math.max(2, Math.round(l / 0.16))
    for (let i = 0; i < n; i++) s.box(x0 + ((i + 0.5) * l) / n, 0.086, 0, 0.018, 0.026, 0.11, '#3a3d45', {bottom: true})
  })
  if (o.zbiornik !== undefined) {
    const x = o.zbiornik
    s.as({gloss: 0.9}, () => s.barrel(x, 0.076, 0.112, 0.034, 0.13, '#b9c0c8', {sides: 8, cap: '#8d949e'}))
    s.drobne(() => {
      for (const e of [-0.036, 0.036]) s.barrel(x + e, 0.076, 0.112, 0.0355, 0.012, DARK, {sides: 8})
      s.cylinder(x + 0.02, 0.106, 0.122, 0.011, 0.012, DARK, {sides: 6})
    })
  }
  if (o.skrzynka !== undefined) {
    s.box(o.skrzynka, 0.045, -0.116, 0.1, 0.06, 0.056, '#3a3d45', {top: '#5b6069', bottom: true})
    s.drobne(() => {
      const f = frame([o.skrzynka!, 0.075, -0.144], [0, 0, -1])
      for (const a of [-0.03, 0, 0.03]) pane(s, f, a, 0, 0.004, 0.05, '#23252b', 0.001)
    })
  }
  // Koło zapasowe leży pod ramą, bo tam nikt go nie ukradnie
  if (o.zapas !== undefined) s.cylinder(o.zapas, 0.04, 0, 0.052, 0.03, '#1b1c20', {sides: 9, top: '#2a2c32'})
}

/** Oś z błotnikiem w łuk nad oponą */
function kola(s: Bryla, x: number, o: {r?: number; skret?: boolean; felga?: string; z?: number; blotnik?: string | null} = {}): void {
  const r = o.r ?? 0.06
  const z = o.z ?? W
  os(s, x, {r, z, skret: o.skret, felga: o.felga, nadkole: null})
  if (o.blotnik === null) return
  const n = 5
  const q = r + 0.012
  const at = (i: number, side: number, out: number): Vec => {
    const a = (0.06 + (i / n) * 0.88) * Math.PI
    return [x + Math.cos(a) * q, r + Math.sin(a) * q, side * out]
  }
  const c = o.blotnik ?? '#2b2d33'
  both(side => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i, side, z - 0.052), at(i, side, z + 0.008)]
      const [d, e] = [at(i + 1, side, z - 0.052), at(i + 1, side, z + 0.008)]
      if (side > 0) s.quad(b, a, d, e, c)
      else s.quad(a, b, e, d, c)
    }
  })
}

/** Tylny zderzak, światła, tablica i chlapacze */
function zad(s: Bryla, x: number, o: {y?: number; z?: number; szeroko?: number} = {}): void {
  const y = o.y ?? 0.088
  const z = o.z ?? 0.122
  s.box(x + 0.008, y - 0.022, 0, 0.018, 0.036, (o.szeroko ?? 0.29) - 0.004, '#3a3d45', {top: '#5b6069', bottom: true})
  both(side => {
    const at = (k: number) => frame([x - 0.002, y - 0.004, side * (z - k * 0.027)], [-1, 0, 0])
    s.ruch('czerwona', -1, 0, 0, () => flat(s, at(0), circle(0.0115, 7), RED, 0.002))
    s.ruch('stop', 0, 0, 0, () => flat(s, at(1), circle(0.0115, 7), '#8f1f18', 0.002))
    s.ruch('migacz', 0, 0, side, () => flat(s, at(2), circle(0.0105, 7), '#a8641a', 0.002))
  })
  s.drobne(() => {
    const f = frame([x - 0.002, y - 0.004, 0], [-1, 0, 0])
    pane(s, f, 0, 0, 0.07, 0.019, WHITE, 0.002)
    pane(s, f, -0.031, 0, 0.008, 0.019, '#2f5ab0', 0.003)
  })
}

function chlapacze(s: Bryla, x: number): void {
  s.drobne(() => both(side => s.box(x, 0.016, side * 0.122, 0.006, 0.07, 0.05, '#1d1f24', {bottom: true})))
}

/** Pomarańczowe światełka wzdłuż burty; w nocy po nich poznaje się długą ciężarówkę */
function obrysowki(s: Bryla, x0: number, x1: number, y: number, z: number, n: number): void {
  s.drobne(() =>
    s.as({neon: 0.75}, () =>
      both(side => {
        for (let i = 0; i < n; i++) s.box(x0 + ((i + 0.5) * (x1 - x0)) / n, y, side * z, 0.018, 0.009, 0.006, '#ff9d2e', {bottom: true})
      })
    )
  )
}

// --- Kabiny ---

interface Buda {
  x0: number
  x1: number
  /** Dół blach, dół i góra szyby, dach */
  dol: number
  pas: number
  szyba: number
  dach: number
  /** O ile góra szyby jest cofnięta */
  pochyl: number
  w?: number
  r?: number
  kolor: string
  /** Dwie szyby ze słupkiem */
  dzielona?: boolean
  lampy?: {y: number; z: number; r: number; rim?: string}
  krata?: {y: number; h: number; w: number; color: string; listwy?: number} | null
  /** Lusterka z przodu; brak = zwykłe */
  daleko?: number
}

/** Kabina nad silnikiem albo za maską: odlew, szyby, drzwi, kierowca i światła */
function buda(s: Bryla, b: Buda): void {
  const w = b.w ?? W - 0.002
  const r = b.r ?? 0.018
  const {x0, x1, dol, pas, szyba, dach, kolor} = b
  paintLook(s)
  const profil: Punkt[] = [
    [x0, dol],
    [x1 - 0.008, dol],
    [x1, dol + 0.03],
    [x1, pas],
    [x1 - b.pochyl, szyba],
    [x1 - b.pochyl - 0.04, dach],
    [x0 + 0.02, dach],
    [x0, dach - 0.024]
  ]
  const ciemny = shade(kolor, 0.82)
  odlew(
    s,
    profil,
    w,
    r,
    [(x0 + x1) / 2, (dol + dach) / 2],
    i => (i === 0 ? '#24262b' : i === 5 ? shade(kolor, 1.1) : i > 5 ? ciemny : kolor),
    kolor
  )
  // Przednia szyba leży na skosie między pasem a czołem dachu
  const [dx, dy] = [-b.pochyl, szyba - pas]
  const long = Math.hypot(dx, dy)
  const f = frame([x1 + dx / 2, (pas + szyba) / 2, 0], [dy, -dx, 0])
  const [ww, hh] = [2 * (w - r) - 0.004, long - 0.012]
  const tafle: Punkt[] = b.dzielona
    ? [
        [-ww / 4 - 0.002, ww / 2 - 0.012],
        [ww / 4 + 0.002, ww / 2 - 0.012]
      ]
    : [[0, ww]]
  s.as({gloss: 0.92}, () => {
    for (const [a, wide] of tafle) pane(s, f, a, 0, wide, hh, GLASS, 0.002, 1)
  })
  s.drobne(() => {
    for (const [a, wide] of tafle) rim(s, f, a, 0, wide, hh, 0.006, 0.005, '#1d1f24')
    kierowca(s, frame([x1 + dx / 2 + 0.001, pas + 0.05, -0.068], [dy, -dx, 0]))
    for (const a of [0.07, -0.03]) beam(s, placeOn(f, a, -hh / 2, 0.006), placeOn(f, a - 0.055, hh * 0.14, 0.008), 0.006, RUBBER)
  })
  // Drzwi z oknem, klamką i stopniem
  const [ox0, ox1] = [Math.max(x0 + 0.05, x1 - b.pochyl - 0.175), x1 - b.pochyl * 0.75 - 0.034]
  both(side => {
    const g = frame([(ox0 + ox1) / 2, (pas + szyba) / 2, side * w], [0, 0, side])
    const [l, h] = [ox1 - ox0, szyba - pas - 0.014]
    // Przedni słupek jest pochylony tak samo jak szyba
    const skos = b.pochyl * 0.55 * side
    const pts: Punkt[] = [
      [-l / 2, -h / 2],
      [l / 2, -h / 2],
      [l / 2 - Math.max(0, skos), h / 2],
      [-l / 2 - Math.min(0, skos), h / 2]
    ]
    s.as({gloss: 0.92}, () => flat(s, g, pts, GLASS, 0.0015, 1))
    s.drobne(() => {
      const d = frame([(ox0 + ox1) / 2, (dol + pas) / 2 + 0.004, side * w], [0, 0, side])
      const kreska = shade(kolor, 0.6)
      for (const a of [-l / 2 - 0.008, l / 2 + 0.006]) pane(s, d, a, 0.02, 0.004, pas - dol + 0.03, kreska, 0.001)
      slat(s, d, (-l / 2 + 0.03) * side, (pas - dol) / 2 - 0.026, 0.026, 0.008, 0.007, CHROME)
      s.box((ox0 + ox1) / 2 + 0.01, dol - 0.026, side * (w - 0.018), 0.1, 0.012, 0.036, '#3a3d45', {top: '#8d949e', bottom: true})
    })
  })
  mirror(s, x1 - b.pochyl * 0.4 + (b.daleko ?? 0.012), szyba - 0.03, w, 1, '#22252b')
  if (b.lampy) lampy(s, x1, b.lampy)
  if (b.krata) krata(s, x1, b.krata)
}

const placeOn = (f: ReturnType<typeof frame>, a: number, b: number, c: number): Vec => [
  f.o[0] + f.r[0] * a + f.u[0] * b + f.n[0] * c,
  f.o[1] + f.r[1] * a + f.u[1] * b + f.n[1] * c,
  f.o[2] + f.r[2] * a + f.u[2] * b + f.n[2] * c
]

function lampy(s: Bryla, x: number, o: NonNullable<Buda['lampy']>): void {
  both(side => {
    headlight(s, [x - 0.001, o.y, side * o.z], [1, 0, 0], o.r, 1, {rim: o.rim, n: 9})
    s.ruch('migacz', 0, 0, side, () =>
      pane(
        s,
        frame([x, o.y + (o.r > 0.019 ? o.r + 0.013 : 0), side * (o.z + (o.r > 0.019 ? 0.004 : -0.034))], [1, 0, 0]),
        0,
        0,
        0.022,
        0.01,
        '#c9761f',
        0.003
      )
    )
  })
  paintLook(s)
}

function krata(s: Bryla, x: number, k: NonNullable<Buda['krata']>): void {
  const f = frame([x, k.y, 0], [1, 0, 0])
  pane(s, f, 0, 0, k.w, k.h, '#1b1d21', 0.0015)
  const n = k.listwy ?? Math.max(2, Math.round(k.h / 0.02))
  s.drobne(() => {
    for (let i = 0; i < n; i++) slat(s, f, 0, -k.h / 2 + ((i + 0.5) * k.h) / n, k.w, (k.h / n) * 0.4, 0.007, k.color)
  })
}

/** Zderzak z tablicą rejestracyjną */
function zderzak(s: Bryla, x: number, y: number, h: number, w: number, color: string): void {
  s.bevel(x, y, 0, 0.03, h, 2 * w, color, {r: 0.008, top: shade(color, 1.25), bottom: true})
  s.drobne(() => {
    const f = frame([x + 0.015, y + h / 2, 0], [1, 0, 0])
    pane(s, f, 0, 0, 0.074, 0.019, WHITE, 0.0015)
    pane(s, f, -0.033, 0, 0.008, 0.019, '#2f5ab0', 0.0025)
  })
}

/** Osłona przeciwsłoneczna i światła na dachu: po tym poznaje się, że kierowca mieszka w kabinie */
function ozdobyNaDachu(s: Bryla, x: number, y: number, dach: number, w: number, color: string): void {
  s.box(x + 0.012, y, 0, 0.045, 0.014, 2 * w - 0.05, shade(color, 0.5), {bottom: true, taper: 0.7})
  s.drobne(() => {
    beam(s, [x - 0.05, dach + 0.022, -w * 0.7], [x - 0.05, dach + 0.022, w * 0.7], 0.012, CHROME, 5)
    for (const z of [-0.075, -0.025, 0.025, 0.075]) {
      s.barrel(x - 0.042, dach + 0.03, z, 0.015, 0.02, CHROME, {sides: 7, cap: '#e8edf2'})
      s.ruch('biala', 1, 0, 0, () => flat(s, frame([x - 0.032, dach + 0.03, z], [1, 0, 0]), circle(0.012, 7), LAMP, 0.0015))
    }
  })
}

/** Owiewka na dachu wyższa od kabiny o tyle, ile trzeba do naczepy */
function owiewka(s: Bryla, x0: number, x1: number, dach: number, h: number, w: number, color: string): void {
  odlew(
    s,
    [
      [x0, dach - 0.004],
      [x1, dach - 0.004],
      [x1 - 0.07, dach + h * 0.7],
      [x0 + 0.05, dach + h],
      [x0, dach + h]
    ],
    w,
    0.02,
    [(x0 + x1) / 2 - 0.03, dach + h * 0.4],
    i => shade(color, i === 1 ? 1 : 1.1),
    color
  )
}

/** Która kabina: starsze są kanciaste albo obłe, a w nowych da się spać */
function kabina(s: Bryla, p: Part): void {
  const {c, h} = p
  const x1 = h - 0.012
  switch (p.v.id) {
    case 'zuk-a11': {
      // Nos żuka jest obły i smutny
      const w = 0.136
      buda(s, {
        x0: x1 - 0.31,
        x1,
        dol: 0.052,
        pas: 0.182,
        szyba: 0.276,
        dach: 0.305,
        pochyl: 0.075,
        w,
        r: 0.03,
        kolor: c.front,
        dzielona: true,
        lampy: {y: 0.128, z: 0.088, r: 0.023},
        krata: {y: 0.096, h: 0.034, w: 0.1, color: CHROME, listwy: 2}
      })
      s.drobne(() => {
        const f = frame([x1, 0.158, 0], [1, 0, 0])
        write(s, f, 'ŻUK', 0.02, CHROME, {lift: 0.002, bold: 1.5})
        pane(s, f, 0, -0.026, 0.13, 0.005, CHROME, 0.002)
      })
      zderzak(s, x1 - 0.004, 0.046, 0.026, w - 0.004, '#cfd4da')
      break
    }
    case 'star-28':
      buda(s, {
        x0: x1 - 0.27,
        x1,
        dol: 0.066,
        pas: 0.206,
        szyba: 0.322,
        dach: 0.35,
        pochyl: 0.03,
        r: 0.022,
        kolor: c.front,
        dzielona: true,
        lampy: {y: 0.118, z: 0.104, r: 0.021},
        krata: {y: 0.13, h: 0.05, w: 0.12, color: '#e8e2d2', listwy: 4}
      })
      gwiazda(s, x1, 0.182, 0.021, '#e8e2d2')
      zderzak(s, x1, 0.056, 0.03, W - 0.004, '#e8e2d2')
      break
    case 'robur':
      buda(s, {
        x0: x1 - 0.27,
        x1,
        dol: 0.066,
        pas: 0.198,
        szyba: 0.312,
        dach: 0.342,
        pochyl: 0.05,
        r: 0.036,
        kolor: c.front,
        dzielona: true,
        lampy: {y: 0.128, z: 0.092, r: 0.022},
        krata: {y: 0.122, h: 0.056, w: 0.09, color: c.accent, listwy: 3}
      })
      // Biały dach i pas, jak na wczasach zakładowych
      s.bevel(x1 - 0.17, 0.338, 0, 0.17, 0.012, 0.21, c.accent, {r: 0.006})
      zderzak(s, x1 - 0.002, 0.054, 0.028, W - 0.006, '#cfd4da')
      break
    case 'zil-130': {
      const nos = 0.2
      buda(s, {
        x0: x1 - nos - 0.215,
        x1: x1 - nos,
        dol: 0.066,
        pas: 0.228,
        szyba: 0.33,
        dach: 0.358,
        pochyl: 0.04,
        r: 0.022,
        kolor: c.front
      })
      odlew(
        s,
        [
          [x1 - nos - 0.01, 0.085],
          [x1 - 0.004, 0.085],
          [x1, 0.1],
          [x1 - 0.004, 0.196],
          [x1 - 0.03, 0.212],
          [x1 - nos - 0.01, 0.236]
        ],
        0.098,
        0.02,
        [x1 - nos / 2, 0.14],
        i => (i === 0 ? '#24262b' : c.front),
        c.front
      )
      krata(s, x1 + 0.001, {y: 0.146, h: 0.07, w: 0.15, color: c.accent, listwy: 5})
      // Skrzydła nad kołami z reflektorami
      both(side => {
        s.bevel(x1 - 0.105, 0.115, side * 0.121, 0.2, 0.034, 0.056, c.front, {r: 0.012, top: shade(c.front, 1.12), bottom: true})
        headlight(s, [x1 - 0.004, 0.128, side * 0.121], [1, 0, 0], 0.02, 1, {n: 9})
        paintLook(s)
        s.ruch('migacz', 0, 0, side, () =>
          pane(s, frame([x1 - 0.004, 0.098, side * 0.121], [1, 0, 0]), 0, 0, 0.024, 0.01, '#c9761f', 0.003)
        )
      })
      zderzak(s, x1 - 0.002, 0.056, 0.03, W - 0.002, c.accent)
      break
    }
    case 'jelcz-315':
      buda(s, {
        x0: x1 - 0.28,
        x1,
        dol: 0.066,
        pas: 0.196,
        szyba: 0.332,
        dach: 0.366,
        pochyl: 0.022,
        r: 0.02,
        kolor: c.front,
        dzielona: true,
        lampy: {y: 0.112, z: 0.1, r: 0.02, rim: c.accent},
        krata: {y: 0.146, h: 0.052, w: 0.18, color: c.accent, listwy: 3}
      })
      s.box(x1 - 0.15, 0.17, 0, 0.27, 0.02, 2 * W - 0.0025, c.accent)
      zderzak(s, x1, 0.054, 0.034, W - 0.002, '#e8e2d2')
      break
    case 'kamaz':
    case 'tatra': {
      const tatra = p.v.id === 'tatra'
      buda(s, {
        x0: x1 - 0.255,
        x1,
        dol: 0.072,
        pas: 0.204,
        szyba: tatra ? 0.326 : 0.312,
        dach: tatra ? 0.362 : 0.344,
        pochyl: tatra ? 0.045 : 0.02,
        r: 0.016,
        kolor: c.front,
        dzielona: !tatra,
        lampy: {y: tatra ? 0.092 : 0.1, z: 0.112, r: 0.017, rim: DARK},
        krata: {y: 0.15, h: tatra ? 0.05 : 0.06, w: tatra ? 0.2 : 0.23, color: tatra ? c.accent : '#4a4e57', listwy: 3}
      })
      s.drobne(() =>
        write(s, frame([x1, tatra ? 0.19 : 0.192, 0], [1, 0, 0]), tatra ? 'TATRA' : 'KAMAZ', 0.015, tatra ? '#2b2d33' : '#f3ecd8', {
          lift: 0.0025,
          bold: 1.7
        })
      )
      zderzak(s, x1 + 0.002, 0.058, 0.044, W, tatra ? '#2b2d33' : '#e8e2d2')
      if (tatra) both(side => s.box(x1 - 0.02, 0.1, side * 0.149, 0.05, 0.02, 0.006, '#2b2d33'))
      exhaustZaKabina(s, x1 - 0.275, tatra ? 0.4 : 0.37)
      break
    }
    case 'star-cysterna':
    case 'betoniarka': {
      const disco = p.v.id === 'betoniarka'
      buda(s, {
        x0: x1 - 0.255,
        x1,
        dol: 0.066,
        pas: 0.2,
        szyba: 0.328,
        dach: 0.36,
        pochyl: 0.028,
        r: 0.018,
        kolor: c.front,
        lampy: {y: 0.1, z: 0.108, r: 0.018, rim: disco ? '#ffe07a' : DARK},
        krata: {y: 0.15, h: 0.05, w: 0.2, color: disco ? c.accent : '#c9ced4', listwy: 3}
      })
      zderzak(s, x1, 0.054, 0.036, W, disco ? c.accent : '#3a3d45')
      if (disco) okulary(s, x1, c.accent)
      else gwiazda(s, x1, 0.186, 0.014, '#f4f1e8')
      break
    }
    case 'pociag-drogowy':
      kenworth(s, p, x1)
      break
    default:
      nowoczesna(s, p, x1)
  }
}

/** Wydech pionowo za kabiną */
const exhaustZaKabina = (s: Bryla, x: number, top: number): void => {
  exhaust(s, x, 0.12, -0.12, top - 0.12, 0.015, '#6d737e')
  paintLook(s)
}

/** Pięcioramienna gwiazda na masce */
function gwiazda(s: Bryla, x: number, y: number, r: number, color: string): void {
  s.drobne(() => {
    const f = frame([x, y, 0], [1, 0, 0])
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i / 5) * Math.PI * 2
      const [u, v] = [Math.cos(a), Math.sin(a)]
      flat(
        s,
        f,
        [
          [v * r * 0.36, -u * r * 0.36],
          [u * r, v * r],
          [-v * r * 0.36, u * r * 0.36]
        ],
        color,
        0.003
      )
    }
  })
}

/** Różowe okulary przeciwsłoneczne na szybie: w środku nocy */
function okulary(s: Bryla, x1: number, color: string): void {
  s.as({gloss: 1}, () => {
    for (const z of [-0.06, 0.06]) {
      const f = frame([x1 - 0.006, 0.262, z], [1, 0.22, 0])
      drum(s, f, 0.05, 0.016, 10, color, '#23162e')
      s.drobne(() => flat(s, f, circle(0.013, 6, z > 0 ? 0.014 : 0.018, 0.017), '#ff9ad0', 0.0175))
    }
    beam(s, [x1 + 0.006, 0.27, -0.016], [x1 + 0.006, 0.27, 0.016], 0.014, color)
  })
}

/** Zachodni ciągnik z sypialnią, wysokim dachem i całą choinką świateł */
function nowoczesna(s: Bryla, p: Part, x1: number): void {
  const {c, v} = p
  const las = v.id === 'scania-klonice'
  const x0 = x1 - 0.3
  const dach = las ? 0.412 : 0.402
  buda(s, {
    x0,
    x1,
    dol: 0.056,
    pas: 0.222,
    szyba: 0.35,
    dach,
    pochyl: 0.038,
    r: 0.02,
    kolor: c.front,
    daleko: 0.006,
    krata: {
      y: 0.15,
      h: 0.1,
      w: v.id === 'daf-chlodnia' ? 0.17 : 0.2,
      color: v.id === 'tir' ? '#aab1ba' : v.id === 'volvo-kontener' ? CHROME : '#4a4e57',
      listwy: 5
    }
  })
  if (!las) owiewka(s, x0, x1 - 0.06, dach, 0.066, W - 0.012, c.front)
  ozdobyNaDachu(s, x1 - 0.03, 0.352, dach - (las ? 0.002 : 0.006), W, c.front)
  // Reflektory schodzą po łuku na bok
  both(side => {
    const f = frame([x1 - 0.002, 0.108, side * 0.118], [1, 0, side * 0.12])
    s.as({gloss: 0.8}, () => pane(s, f, 0, 0, 0.056, 0.036, '#15181d', 0.004))
    s.ruch('biala', 1, 0, 0, () => pane(s, f, 0, 0.002, 0.042, 0.02, LAMP, 0.0055))
    s.ruch('migacz', 0, 0, side, () => pane(s, f, 0, -0.0135, 0.05, 0.006, '#c9761f', 0.0055))
  })
  zderzak(s, x1 + 0.002, 0.038, 0.048, W, las ? '#c9ced4' : shade(c.front, 0.86))
  s.drobne(() => {
    const f = frame([x1, 0.21, 0], [1, 0, 0])
    const [napis, kolor] = (
      {
        'scania-klonice': ['SZWED', '#f4f1e8'],
        'daf-chlodnia': ['DAF', '#f4f1e8'],
        tir: ['MAN', '#23252b'],
        'volvo-kontener': ['VOLVO', '#f4f1e8']
      } as Record<string, [string, string]>
    )[v.id] ?? ['TIR', '#f4f1e8']
    write(s, f, napis, 0.015, kolor, {lift: 0.003, bold: 1.8})
    // Boczne spojlery i stopnie
    both(side => {
      for (const y of [0.052, 0.084]) s.box(x1 - 0.175, y, side * (W - 0.012), 0.09, 0.01, 0.03, '#5b6069', {top: '#aab1ba', bottom: true})
    })
  })
  antenna(s, x1 - 0.2, dach + (las ? 0 : 0.06), -0.1)
  paintLook(s)
}

/** Amerykański nos, kominy i sypialnia wielkości kawalerki */
function kenworth(s: Bryla, p: Part, x1: number): void {
  const {c} = p
  const nos = 0.235
  buda(s, {
    x0: x1 - nos - 0.27,
    x1: x1 - nos,
    dol: 0.066,
    pas: 0.262,
    szyba: 0.362,
    dach: 0.4,
    pochyl: 0.03,
    r: 0.02,
    kolor: c.front,
    dzielona: true
  })
  odlew(
    s,
    [
      [x1 - nos - 0.01, 0.085],
      [x1 - 0.004, 0.085],
      [x1, 0.1],
      [x1 - 0.004, 0.226],
      [x1 - 0.026, 0.24],
      [x1 - nos - 0.01, 0.268]
    ],
    0.092,
    0.018,
    [x1 - nos / 2, 0.15],
    i => (i === 0 ? '#24262b' : c.front),
    c.front
  )
  s.as({gloss: 1}, () => {
    const f = frame([x1 - 0.001, 0.158, 0], [1, 0, 0])
    pane(s, f, 0, 0, 0.14, 0.128, '#1b1d21', 0.001)
    rim(s, f, 0, 0, 0.14, 0.128, 0.01, 0.01, CHROME)
    s.drobne(() => {
      for (let i = 0; i < 7; i++) slat(s, f, -0.06 + i * 0.02, 0, 0.008, 0.126, 0.007, CHROME)
    })
  })
  both(side => {
    s.bevel(x1 - 0.12, 0.112, side * 0.121, 0.21, 0.036, 0.056, c.front, {r: 0.012, top: shade(c.front, 1.2), bottom: true})
    headlight(s, [x1 - 0.012, 0.13, side * 0.121], [1, 0, 0], 0.02, 1, {n: 8})
    paintLook(s)
    s.ruch('migacz', 0, 0, side, () => pane(s, frame([x1 - 0.014, 0.098, side * 0.121], [1, 0, 0]), 0, 0, 0.024, 0.01, '#c9761f', 0.003))
    // Para błyszczących kominów
    s.as({gloss: 1}, () => {
      s.cylinder(x1 - nos - 0.285, 0.1, side * 0.128, 0.017, 0.34, CHROME, {sides: 8, top: '#23252b'})
      s.drobne(() => s.cylinder(x1 - nos - 0.285, 0.2, side * 0.128, 0.022, 0.12, '#8d949e', {sides: 8}))
    })
  })
  s.marks.push({kind: 'spaliny', at: [x1 - nos - 0.285, 0.44, 0.128]})
  // Orurowanie na kangury
  zderzak(s, x1 + 0.004, 0.05, 0.04, W, CHROME)
  s.as({gloss: 1}, () =>
    s.drobne(() => {
      for (const z of [-0.09, -0.03, 0.03, 0.09]) beam(s, [x1 + 0.022, 0.07, z], [x1 + 0.022, 0.2, z], 0.011, CHROME, 5)
      for (const y of [0.13, 0.2]) beam(s, [x1 + 0.022, y, -0.1], [x1 + 0.022, y, 0.1], 0.012, CHROME, 5)
    })
  )
  ozdobyNaDachu(s, x1 - nos - 0.012, 0.366, 0.396, W, c.front)
  s.box(x1 - nos - 0.17, 0.225, 0, 0.18, 0.018, 2 * W - 0.0025, c.accent)
  horns(s, x1 - nos - 0.15, 0.4, 1, 0.02)
  paintLook(s)
}

// --- Zabudowy ---

/** Miejsce na towar na członie: od–do wzdłuż; null, gdy to sam ciągnik */
function paka(v: Vehicle, i: number): readonly [number, number] | null {
  const h = v.look.length / 2
  // Kenworth ma za kabiną sypialnię i kominy, więc naczepa zaczyna się u niego dalej
  if (naczepa(v)) return i === 0 ? null : [-h + 0.024, i > 1 ? h - 0.05 : h + (v.id === 'pociag-drogowy' ? 0.4 : NAD_CIAGNIK)]
  // Przyczepa na dyszlu
  if (i > 0) return [-h + 0.024, h - 0.085]
  const przod: Record<string, number> = {
    'zuk-a11': 0.33,
    'star-28': 0.292,
    robur: 0.292,
    'zil-130': 0.44,
    'jelcz-315': 0.302,
    kamaz: 0.31,
    tatra: 0.31,
    'star-cysterna': 0.29,
    betoniarka: 0.37,
    'scania-klonice': 0.4
  }
  return [-h + 0.024, h - (przod[v.id] ?? 0.3)]
}

/** Loże w układzie członu; tak samo liczy je model i to, co na nim leży */
function lozeCiezarowki(v: Vehicle, i: number): Loze | null {
  if (v.look.body === 'taczka') return {x: 0.165, half: 0.215, z: 0.118, dno: 0.205, brzeg: 0.36, gora: 0.42, skos: 0.075, dolem: 0.72}
  const p = paka(v, i)
  if (!p) return null
  const [x0, x1] = p
  const [x, half] = [(x0 + x1) / 2, (x1 - x0) / 2]
  switch (v.look.body) {
    case 'skrzyniowa':
      return v.id === 'zuk-a11'
        ? {x, half: half - 0.02, z: 0.112, dno: 0.128, brzeg: 0.214, gora: 0.28}
        : {x, half: half - 0.02, z: 0.127, dno: PODLOGA + 0.004, brzeg: 0.25, gora: 0.34}
    case 'wywrotka':
      return {
        x: x + 0.006,
        half: half - 0.032,
        z: 0.124,
        dno: 0.162,
        brzeg: i ? 0.35 : 0.315,
        gora: i ? 0.42 : 0.38,
        skos: 0.05,
        dolem: 0.85
      }
    case 'klonicowa':
      return {x, half: half - 0.02, z: 0.116, dno: PODLOGA + 0.018, gora: 0.44}
    case 'kontenerowa':
      return {x, half, z: 0.145, dno: PODLOGA + 0.004, gora: 0.42}
    default:
      return null
  }
}

/** Gdzie zamknięta ciężarówka ma wskaźnik; na obu burtach w tym samym miejscu */
function miernikiCiezarowki(v: Vehicle, i: number): readonly Miernik[] {
  const p = paka(v, i)
  if (!p) return []
  const [x0, x1] = p
  const przy = {prosto: true} as const
  switch (v.look.body) {
    case 'plandeka':
      return [{x: i ? x1 - 0.1 : x0 + 0.09, y: 0.19, z: 0.1475, h: i ? 0.2 : 0.15, ...przy}]
    case 'cysterna-drogowa':
      return [{x: (x0 + x1) / 2, y: 0.205, z: 0.1335, h: 0.13, ...przy}]
    case 'betoniarka':
      return [{x: x1 + 0.052, y: 0.17, z: 0.1355, h: 0.15, ...przy}]
    default:
      return []
  }
}

/** Skrzynia z desek z żelaznymi okuciami i klapą z tyłu */
function skrzynia(s: Bryla, p: Part, x0: number, x1: number): void {
  const {c} = p
  const zuk = p.v.id === 'zuk-a11'
  const [w, y0, y1] = zuk ? [0.132, 0.112, 0.216] : [W - 0.003, PODLOGA - 0.014, 0.252]
  const mid = (x0 + x1) / 2
  s.look({gloss: 0.15, season: 'czysty'})
  s.box(mid, y0 - 0.008, 0, x1 - x0, 0.022, 2 * w - 0.01, shade(c.body, 0.7), {top: '#7d5f42', bottom: true})
  const deska = (k: number): string => shade(c.body, 0.92 + (hash(k, p.v.price) % 5) * 0.045)
  const n = 3
  const hb = (y1 - y0) / n
  for (let k = 0; k < n; k++) {
    const y = y0 + k * hb
    both(side => s.box(mid, y, side * (w - 0.007), x1 - x0, hb - 0.004, 0.014, deska(k + (side > 0 ? 3 : 0)), {bottom: true}))
    for (const x of [x0 + 0.007, x1 - 0.007]) s.box(x, y, 0, 0.014, hb - 0.004, 2 * w - 0.03, deska(k + (x < mid ? 7 : 11)), {bottom: true})
  }
  s.look({gloss: 0.4})
  // Słupki i zawiasy
  const slupki = zuk ? 3 : 4
  s.drobne(() => {
    for (let i = 0; i < slupki; i++) {
      const x = x0 + 0.018 + (i * (x1 - x0 - 0.036)) / (slupki - 1)
      both(side => s.box(x, y0 - 0.004, side * (w + 0.002), 0.014, y1 - y0 + 0.004, 0.01, '#4a4e57', {bottom: true, top: '#8d949e'}))
    }
    for (const z of [-0.06, 0.06]) s.box(x0 - 0.001, y0, z, 0.008, y1 - y0 - 0.006, 0.014, '#4a4e57')
  })
  // Przednia ściana z kratą, żeby ładunek nie wszedł kierowcy do kabiny
  s.drobne(() => {
    for (const y of [y1 + 0.028, y1 + 0.06]) beam(s, [x1 - 0.008, y, -w + 0.012], [x1 - 0.008, y, w - 0.012], 0.01, '#4a4e57', 4)
    for (const z of [-w + 0.014, -0.045, 0.045, w - 0.014])
      beam(s, [x1 - 0.008, y1 - 0.01, z], [x1 - 0.008, y1 + 0.062, z], 0.01, '#4a4e57', 4)
  })
}

/** Stalowa muszla wywrotki: żebra, skośny tył i daszek nad kabiną */
function wanna(s: Bryla, p: Part, x0: number, x1: number, y1: number, daszek: boolean): void {
  const {c} = p
  paintLook(s)
  s.look({gloss: 0.35})
  const y0 = 0.15
  const [dol, gora] = [0.118, W - 0.002]
  const skos = 0.055
  const srodek = shade(c.body, 0.45)
  // Dno, boki na zewnątrz i w środku
  const [a0, a1] = [x0 + skos, x1 - 0.02]
  s.quad([a0, y0, -dol], [a1, y0, -dol], [a1, y0, dol], [a0, y0, dol], shade(c.body, 0.6))
  s.quad([a0, y0 + 0.01, dol], [a1, y0 + 0.01, dol], [a1, y0 + 0.01, -dol], [a0, y0 + 0.01, -dol], '#4a423c')
  both(side => {
    const q: Vec[] = [
      [a0, y0, side * dol],
      [a1, y0, side * dol],
      [x1, y1, side * gora],
      [x0, y1, side * gora]
    ]
    const wew = q.map(([x, y, z]): Vec => [x, y + 0.006, z - side * 0.014])
    fan(s, side > 0 ? q : q.toReversed(), c.body)
    fan(s, side > 0 ? wew.toReversed() : wew, srodek)
    s.box((x0 + x1) / 2, y1 - 0.012, side * (gora - 0.005), x1 - x0, 0.022, 0.018, shade(c.body, 1.2), {bottom: true})
    const n = Math.max(3, Math.round((x1 - x0) / 0.115))
    s.drobne(() => {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        beam(
          s,
          [a0 + (a1 - a0) * t, y0 + 0.004, side * (dol + 0.006)],
          [x0 + (x1 - x0) * t, y1 - 0.01, side * (gora + 0.002)],
          0.016,
          shade(c.body, 1.12),
          4
        )
      }
    })
  })
  for (const [xa, xb, end] of [
    [a0, x0, -1],
    [a1, x1, 1]
  ] as const) {
    const q: Vec[] = [
      [xa, y0, end * dol],
      [xa, y0, -end * dol],
      [xb, y1, -end * gora],
      [xb, y1, end * gora]
    ]
    fan(s, q, shade(c.body, 0.9))
    fan(s, q.map(([x, y, z]): Vec => [x - end * 0.012, y + 0.006, z * 0.94]).toReversed(), srodek)
    s.box(xb - end * 0.004, y1 - 0.012, 0, 0.018, 0.022, 2 * gora - 0.014, shade(c.body, 1.2), {bottom: true})
  }
  if (p.look.pattern === 'pas')
    both(side => {
      const at = (x: number, k: number): Vec => [x, y0 + (y1 - y0) * k, side * (dol + (gora - dol) * k + 0.003)]
      const q = [at(a0, 0.52), at(a1, 0.52), at(a1 + 0.006, 0.72), at(a0 - 0.014, 0.72)]
      fan(s, side > 0 ? q : q.toReversed(), c.accent)
    })
  // Siłownik i koziołki, na których muszla się podnosi
  s.look({gloss: 0.5})
  s.box(x0 + 0.09, 0.116, 0, 0.06, 0.036, 0.2, '#3a3d45', {bottom: true})
  s.cylinder(x1 - 0.05, 0.1, 0, 0.022, 0.055, STEEL, {sides: 8})
  if (daszek) {
    s.box(x1 + 0.055, y1 + 0.052, 0, 0.17, 0.012, 2 * gora - 0.03, shade(c.body, 1.1), {bottom: true, top: shade(c.body, 1.2)})
    s.box(x1 - 0.012, y1 - 0.006, 0, 0.018, 0.066, 2 * gora - 0.03, c.body, {bottom: true})
    s.drobne(() => {
      for (const z of [-0.09, -0.03, 0.03, 0.09]) s.box(x1 + 0.05, y1 + 0.062, z, 0.15, 0.008, 0.012, shade(c.body, 0.85))
    })
  }
}

/** Dwa kłonicowe stojaki na każdym boku i ława między nimi */
function klonice(s: Bryla, p: Part, x0: number, x1: number): void {
  const {c} = p
  s.look({gloss: 0.4})
  const mid = (x0 + x1) / 2
  s.box(mid, PODLOGA - 0.014, 0, x1 - x0, 0.022, 0.15, c.body, {top: shade(c.body, 1.2), bottom: true})
  const n = 4
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.045 + (i * (x1 - x0 - 0.09)) / (n - 1)
    s.box(x, PODLOGA - 0.008, 0, 0.034, 0.026, 0.286, shade(c.body, 1.1), {bottom: true})
    both(side => {
      beam(s, [x, PODLOGA, side * 0.136], [x, 0.44, side * 0.142], 0.02, c.accent, 4)
      s.box(x, 0.436, side * 0.142, 0.022, 0.014, 0.022, RED)
      s.drobne(() => beam(s, [x + 0.034, PODLOGA + 0.01, side * 0.128], [x, 0.23, side * 0.138], 0.01, shade(c.body, 1.35)))
    })
  }
}

/** Żuraw hydrauliczny złożony za kabiną, z chwytakiem */
function hds(s: Bryla, x: number, color: string): void {
  s.look({gloss: 0.6})
  s.cylinder(x, 0.12, 0, 0.034, 0.05, '#3a3d45', {sides: 8})
  s.box(x, 0.16, 0, 0.036, 0.27, 0.04, color, {taper: 0.85})
  beam(s, [x, 0.42, 0], [x - 0.012, 0.455, -0.12], 0.03, color, 4)
  beam(s, [x - 0.012, 0.455, -0.12], [x - 0.02, 0.3, 0.1], 0.024, shade(color, 1.15), 4)
  s.drobne(() => {
    beam(s, [x + 0.014, 0.25, 0], [x + 0.004, 0.44, -0.07], 0.013, STEEL, 5)
    for (const k of [-1, 1]) beam(s, [x - 0.02, 0.3, 0.1], [x - 0.02 + k * 0.03, 0.235, 0.11], 0.014, IRON, 4)
    s.box(x + 0.004, 0.32, 0.034, 0.04, 0.012, 0.05, '#23252b')
  })
  both(side => {
    s.box(x, 0.06, side * 0.118, 0.026, 0.05, 0.03, '#3a3d45', {bottom: true})
    s.box(x, 0.02, side * 0.122, 0.034, 0.012, 0.04, color, {bottom: true})
  })
}

/** Plandeka na pałąkach albo buda chłodni */
function plandeka(s: Bryla, p: Part, x0: number, x1: number): void {
  const {c, v} = p
  if (v.id === 'robur') {
    skrzyniaNiska(s, c.accent, x0, x1)
    s.look({gloss: 0.05, season: 'zwykly'})
    const pts: Punkt[] = [
      [0.141, 0.2],
      [0.143, 0.33],
      [0.115, 0.383],
      [0.05, 0.404],
      [-0.05, 0.404],
      [-0.115, 0.383],
      [-0.143, 0.33],
      [-0.141, 0.2]
    ]
    const n = 4
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + (i * (x1 - x0)) / n, x0 + ((i + 1) * (x1 - x0)) / n]
      const m = (a + b) / 2
      for (let k = 0; k < pts.length - 1; k++) {
        const [[z0, ya], [z1, yb]] = [pts[k]!, pts[k + 1]!]
        // Płótno wisi między pałąkami
        const wisi = k > 0 && k < pts.length - 2 ? 0.01 : 0.003
        s.quad([a, ya, z0], [m, ya - wisi, z0 * 0.985], [m, yb - wisi, z1 * 0.985], [a, yb, z1], shade(c.body, k === 3 ? 1.12 : 1))
        s.quad([m, ya - wisi, z0 * 0.985], [b, ya, z0], [b, yb, z1], [m, yb - wisi, z1 * 0.985], shade(c.body, k === 3 ? 1.06 : 0.92))
      }
    }
    fan(s, pts.map(([z, y]): Vec => [x1, y, z]).toReversed(), shade(c.body, 0.85))
    fan(
      s,
      pts.map(([z, y]): Vec => [x0, y, z]),
      shade(c.body, 0.7)
    )
    // Rozchylone poły z tyłu i linka z oczkami
    fan(
      s,
      [
        [x0 - 0.002, 0.2, -0.035],
        [x0 - 0.002, 0.2, 0.035],
        [x0 - 0.002, 0.36, 0]
      ],
      '#1d1f1a'
    )
    s.drobne(() =>
      both(side => {
        const f = frame([(x0 + x1) / 2, 0.21, side * 0.142], [0, 0, side])
        for (let i = 0; i < 9; i++) pane(s, f, -0.26 + i * 0.065, 0, 0.012, 0.012, '#e8e2d2', 0.0015)
        // Łata po gradobiciu
        pane(s, f, -0.05, 0.075, 0.05, 0.04, shade(c.body, 1.3), 0.003)
      })
    )
    return
  }
  const zimno = has(p, 'klimatyzator')
  const [y0, y1] = [PODLOGA - 0.012, 0.47]
  paintLook(s)
  if (!zimno) s.look({gloss: 0.25})
  s.bevel((x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, 2 * W - 0.006, c.body, {
    r: 0.01,
    top: zimno ? '#ffffff' : shade(c.body, 1.25),
    edge: shade(c.body, 1.12),
    bottom: true
  })
  s.look({gloss: 0.5})
  both(side => {
    s.box((x0 + x1) / 2, y0 - 0.004, side * (W - 0.004), x1 - x0, 0.022, 0.01, zimno ? '#c9ced4' : '#3a3d45', {bottom: true})
    const f = frame([(x0 + x1) / 2, (y0 + y1) / 2, side * (W - 0.003)], [0, 0, side])
    const [l, h] = [x1 - x0, y1 - y0]
    if (zimno) {
      // Pomarańczowa fala i tulipan
      for (let i = 0; i < 8; i++) {
        const at = (k: number): number => -0.09 + Math.sin(k * 0.95 + 0.6) * 0.03 + (k / 8) * 0.03
        const [a0, a1] = [side * (-l / 2 + 0.012 + (i * (l - 0.024)) / 8), side * (-l / 2 + 0.012 + ((i + 1) * (l - 0.024)) / 8)]
        const q: Punkt[] = [
          [a0, -h / 2 + 0.03],
          [a1, -h / 2 + 0.03],
          [a1, at(i + 1)],
          [a0, at(i)]
        ]
        flat(s, f, side > 0 ? q : q.toReversed(), c.accent, 0.002)
      }
      tulipan(s, f, -side * 0.36, 0.05)
      s.litery(() => write(s, f, p.look.sign ?? '', 0.062, c.accent, {lift: 0.003, bold: 1.5}))
    } else {
      pane(s, f, 0, -h * 0.27, l - 0.03, 0.046, c.accent, 0.0015)
      s.litery(() => write(s, f, p.look.sign ?? '', 0.075, c.accent, {lift: 0.0025, bold: 1.6}))
      // Pasy spinające plandekę co kawałek
      s.drobne(() => {
        for (let i = 0; i < 13; i++) {
          const a = -l / 2 + 0.05 + (i * (l - 0.1)) / 12
          pane(s, f, a, -h / 2 + 0.03, 0.006, 0.055, '#23252b', 0.003)
        }
      })
    }
  })
  // Tylne drzwi z ryglami
  const g = frame([x0, (y0 + y1) / 2, 0], [-1, 0, 0])
  pane(s, g, 0, 0, 0.26, y1 - y0 - 0.03, zimno ? '#e8ecef' : '#d9dde2', 0.001)
  s.drobne(() => {
    pane(s, g, 0, 0, 0.005, y1 - y0 - 0.03, '#5b6069', 0.002)
    for (const a of [-0.09, -0.035, 0.035, 0.09]) slat(s, g, a, 0, 0.007, y1 - y0 - 0.04, 0.008, STEEL)
    for (let i = 0; i < 6; i++) pane(s, g, -0.1 + i * 0.04, -0.15, 0.04, 0.012, i % 2 ? '#f4f1e8' : RED, 0.003)
  })
  if (!zimno) return
  // Agregat nad ciągnikiem
  s.bevel(x1 + 0.022, 0.33, 0, 0.05, 0.11, 0.22, '#dfe4e8', {r: 0.012, top: '#f4f6f7', bottom: true})
  s.drobne(() => {
    const k = frame([x1 + 0.047, 0.385, 0], [1, 0, 0])
    for (const b of [-0.03, -0.01, 0.01, 0.03]) slat(s, k, 0, b, 0.18, 0.009, 0.005, '#8d949e')
  })
}

function tulipan(s: Bryla, f: ReturnType<typeof frame>, a: number, b: number): void {
  const [c1, c2] = ['#e2452e', '#f59440']
  flat(
    s,
    f,
    [
      [a - 0.006, b - 0.08],
      [a + 0.006, b - 0.08],
      [a + 0.006, b],
      [a - 0.006, b]
    ],
    '#4f9a4a',
    0.003
  )
  flat(
    s,
    f,
    [
      [a, b - 0.075],
      [a + 0.055, b - 0.02],
      [a + 0.02, b - 0.03]
    ],
    '#5fae58',
    0.0035
  )
  flat(
    s,
    f,
    [
      [a, b - 0.075],
      [a - 0.02, b - 0.03],
      [a - 0.055, b - 0.02]
    ],
    '#5fae58',
    0.0035
  )
  flat(
    s,
    f,
    [
      [a, b - 0.012],
      [a + 0.034, b + 0.014],
      [a + 0.036, b + 0.066],
      [a, b + 0.03]
    ],
    c1,
    0.004
  )
  flat(
    s,
    f,
    [
      [a, b - 0.012],
      [a, b + 0.03],
      [a - 0.036, b + 0.066],
      [a - 0.034, b + 0.014]
    ],
    c1,
    0.004
  )
  flat(
    s,
    f,
    [
      [a, b - 0.004],
      [a + 0.018, b + 0.03],
      [a, b + 0.075],
      [a - 0.018, b + 0.03]
    ],
    c2,
    0.005
  )
}

function skrzyniaNiska(s: Bryla, color: string, x0: number, x1: number): void {
  s.look({gloss: 0.15, season: 'czysty'})
  s.box((x0 + x1) / 2, PODLOGA - 0.022, 0, x1 - x0, 0.084, 2 * W - 0.01, color, {top: '#4a4238', bottom: true})
  s.drobne(() =>
    both(side => {
      const f = frame([(x0 + x1) / 2, PODLOGA + 0.02, side * (W - 0.005)], [0, 0, side])
      for (const b of [-0.014, 0.014]) pane(s, f, 0, b, x1 - x0, 0.004, shade(color, 0.6), 0.001)
      for (const a of [-0.22, 0, 0.22]) slat(s, f, a, 0, 0.014, 0.078, 0.006, '#4a4e57')
    })
  )
}

/** Eliptyczna beczka z pomostem i włazami */
function cysterna(s: Bryla, p: Part, x0: number, x1: number): void {
  const {c} = p
  paintLook(s)
  s.look({gloss: 0.9})
  const n = 12
  const [cy, rz, ry] = [0.268, 0.13, 0.118]
  const at = (k: number, x: number, q: number): Vec => {
    const a = (k / n) * Math.PI * 2
    return [x, cy + Math.cos(a) * ry * q, Math.sin(a) * rz * q]
  }
  const ring: Punkt[] = [
    [x0, 0.55],
    [x0 + 0.016, 0.9],
    [x0 + 0.04, 1],
    [x1 - 0.04, 1],
    [x1 - 0.016, 0.9],
    [x1, 0.55]
  ]
  for (let r = 0; r < ring.length - 1; r++) {
    const [[xa, qa], [xb, qb]] = [ring[r]!, ring[r + 1]!]
    for (let k = 0; k < n; k++) {
      // Dolna połowa w kolorze akcentu, jak zanurzona w farbie
      const dolem = k >= n / 3 && k < (2 * n) / 3
      s.quad(at(k, xb, qb), at(k, xa, qa), at(k + 1, xa, qa), at(k + 1, xb, qb), dolem ? c.accent : c.body)
    }
  }
  for (const [x, end] of [
    [x0, -1],
    [x1, 1]
  ] as const) {
    const kolo = Array.from({length: n}, (_, k) => at(k, x, 0.55))
    fan(s, end > 0 ? kolo.toReversed() : kolo, shade(c.body, 0.9))
  }
  s.look({gloss: 0.5})
  for (const x of [x0 + 0.1, x1 - 0.1]) s.box(x, 0.112, 0, 0.05, 0.05, 0.2, '#3a3d45', {bottom: true, taper: 1.1})
  s.box((x0 + x1) / 2, cy + ry - 0.004, 0, x1 - x0 - 0.12, 0.012, 0.075, '#5b6069', {top: '#aab1ba'})
  for (const x of [x0 + 0.17, x1 - 0.15]) {
    s.cylinder(x, cy + ry, 0, 0.036, 0.024, CHROME, {sides: 9, top: '#aab1ba'})
    s.drobne(() => s.box(x, cy + ry + 0.024, 0, 0.056, 0.008, 0.01, RED))
  }
  s.drobne(() => {
    both(side => {
      beam(s, [x0 + 0.08, cy + ry + 0.05, side * 0.05], [x1 - 0.07, cy + ry + 0.05, side * 0.05], 0.008, STEEL)
      for (const x of [x0 + 0.08, x1 - 0.07]) beam(s, [x, cy + ry - 0.01, side * 0.05], [x, cy + ry + 0.05, side * 0.05], 0.008, STEEL)
      const f = frame([(x0 + x1) / 2 + side * -0.17, cy + 0.034, side * rz * 0.972], [0, 0.22, side])
      s.litery(() => write(s, f, p.look.sign ?? '', 0.05, against(c.body, '#3a3d45', '#f4f1e8'), {lift: 0.003, bold: 1.5}))
      // Obręcze
    })
    for (const x of [x0 + 0.05, x1 - 0.05])
      for (let k = 0; k < n; k++)
        s.quad(at(k, x + 0.008, 1.012), at(k, x - 0.008, 1.012), at(k + 1, x - 0.008, 1.012), at(k + 1, x + 0.008, 1.012), STEEL)
  })
  ladder(s, x0 + 0.03, 0.12, cy + ry * 0.6, 0.12, 0.1, STEEL, 0.04)
  // Krowa na tyle, bo skądś to mleko jest
  s.drobne(() => {
    const f = frame([x0, cy + 0.004, 0], [-1, 0, 0])
    flat(s, f, circle(0.048, 9), '#fbf8ee', 0.002)
    for (const [a, b, r] of [
      [-0.03, 0.02, 0.016],
      [0.028, 0.026, 0.013]
    ] as const)
      flat(s, f, circle(r, 6, a, b), '#23252b', 0.003)
    flat(s, f, circle(0.026, 7, 0, -0.02), '#f0b0a8', 0.003)
    for (const a of [-0.009, 0.009]) flat(s, f, circle(0.004, 5, a, -0.018), '#7a3a34', 0.004)
    for (const a of [-0.017, 0.017]) flat(s, f, circle(0.006, 6, a, 0.012), '#17181d', 0.004)
  })
}

/** Gruszka z lusterek, która kręci się i błyska */
function gruszka(s: Bryla, p: Part, x0: number, x1: number): void {
  const {c} = p
  const cy = 0.292
  const n = 12
  const rings: Punkt[] = [
    [x0 + 0.03, 0.066],
    [x0 + 0.1, 0.092],
    [x0 + 0.19, 0.118],
    [x0 + 0.28, 0.13],
    [x0 + 0.37, 0.13],
    [x0 + 0.45, 0.112],
    [x1 - 0.02, 0.07]
  ]
  const at = (k: number, i: number, grow = 0): Vec => {
    const [x, r] = rings[i]!
    const a = (k / n) * Math.PI * 2
    return [x, cy + Math.cos(a) * (r + grow), Math.sin(a) * (r + grow)]
  }
  const barwy = [c.body, c.accent, '#5fd0f0', '#f6f2ff', c.front, '#ff8ac4']
  s.ruch('beben', 0, cy, 0, () => {
    s.as({gloss: 1, neon: 0.16}, () => {
      for (let i = 0; i < rings.length - 1; i++)
        for (let k = 0; k < n; k++) {
          const spirala = (k + i * 2) % 6 < 2
          const los = barwy[hash(i, k, 7) % barwy.length]!
          s.quad(at(k, i + 1), at(k, i), at(k + 1, i), at(k + 1, i + 1), spirala ? '#fbf8ff' : los)
        }
    })
    fan(
      s,
      Array.from({length: n}, (_, k) => at(k, 0)),
      '#23252b'
    )
    fan(s, Array.from({length: n}, (_, k) => at(k, rings.length - 1)).toReversed(), shade(c.body, 0.7))
    // Pojedyncze lusterka odstają i łapią światło
    s.drobne(() =>
      s.as({gloss: 1, neon: 0.5}, () => {
        for (let i = 0; i < 26; i++) {
          const h = hash(i, 41)
          const [r, k] = [1 + (h % 4), (h >>> 3) % n]
          const m = [at(k + 0.25, r, 0.004), at(k + 0.75, r, 0.004), at(k + 0.75, r + 1, 0.004), at(k + 0.25, r + 1, 0.004)]
          const [a, b, d, e] = [m[0]!, m[1]!, mix(m[1]!, m[2]!, 0.5), mix(m[0]!, m[3]!, 0.5)]
          s.quad(e, a, b, d, '#ffffff')
        }
      })
    )
  })
  s.look({gloss: 0.5})
  // Podpory, lej i rynna
  s.box(x0 + 0.07, 0.11, 0, 0.05, 0.12, 0.13, c.roof, {taper: 0.7, bottom: true})
  s.box(x1 - 0.045, 0.11, 0, 0.05, 0.14, 0.15, c.roof, {taper: 0.7, bottom: true})
  s.lathe(
    x0 + 0.02,
    0.36,
    0,
    [
      [0.03, 0],
      [0.066, 0.08],
      [0.058, 0.08],
      [0.026, 0.02]
    ],
    [c.accent, shade(c.accent, 1.2), shade(c.accent, 0.6)],
    8
  )
  s.box(x0 - 0.02, 0.17, 0, 0.09, 0.014, 0.07, c.accent, {bottom: true})
  s.drobne(() => {
    both(side => beam(s, [x0 + 0.055, 0.12, side * 0.075], [x0 + 0.02, 0.38, side * 0.055], 0.013, c.roof, 4))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      s.ruch('lampka', 0, 0, i, () =>
        s.ico(x0 + 0.02 + Math.cos(a) * 0.064, 0.444, Math.sin(a) * 0.064, 0.011, ['#ff5aa8', '#ffe04a', '#5ad8ff'][i % 3]!)
      )
    }
  })
  // Zbiornik na wodę między kabiną a gruszką, na nim wskaźnik
  bryla(s, x1 + 0.014, x1 + 0.09, 0.12, 0.23, 0.132, '#eef1f2')
  s.drobne(() =>
    both(side =>
      write(s, frame([(x0 + x1) / 2, 0.128, side * 0.124], [0, 0, side]), p.look.sign ?? '', 0.034, c.accent, {
        lift: 0.002,
        bold: 1.8,
        glow: 0.8
      })
    )
  )
  both(side => s.box((x0 + x1) / 2, 0.108, side * 0.118, 0.26, 0.042, 0.01, '#3a2a5a', {bottom: true}))
}

const mix = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Goły szkielet pod kontenery z ryglami w rogach */
function szkielet(s: Bryla, p: Part, x0: number, x1: number): void {
  const {c} = p
  s.look({gloss: 0.4})
  both(side => s.box((x0 + x1) / 2, PODLOGA - 0.03, side * 0.06, x1 - x0, 0.03, 0.026, c.body, {top: shade(c.body, 1.25), bottom: true}))
  const n = 7
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.02 + (i * (x1 - x0 - 0.04)) / (n - 1)
    const szeroko = i === 0 || i === n - 1 || i === 3
    s.box(x, PODLOGA - 0.026, 0, szeroko ? 0.034 : 0.02, 0.028, szeroko ? 0.29 : 0.17, shade(c.body, szeroko ? 1.15 : 0.95), {bottom: true})
    if (szeroko)
      both(side => {
        for (const e of i === 3 ? [-0.022, 0.022] : [0]) s.box(x + e, PODLOGA - 0.002, side * 0.132, 0.02, 0.014, 0.02, '#f2c230')
      })
  }
  // Krótka krata z przodu: gdyby kontener ruszył w stronę kabiny, zatrzyma się tutaj
  both(side => beam(s, [x1 + 0.012, PODLOGA - 0.02, side * 0.1], [x1 + 0.012, 0.25, side * 0.1], 0.02, c.body, 4))
  s.box(x1 + 0.012, 0.236, 0, 0.018, 0.02, 0.22, c.accent, {bottom: true})
  s.box(x1 + 0.012, 0.18, 0, 0.012, 0.012, 0.2, c.accent, {bottom: true})
}

/** Osie, podpory i osłony naczepy; `x` to środek zestawu kół */
function podNaczepa(s: Bryla, x: number, x0: number, x1: number, osi: number, felga?: string): void {
  for (let i = 0; i < osi; i++) kola(s, x + (i - (osi - 1) / 2) * 0.128, {felga, blotnik: null})
  both(side => {
    // Nogi, na których naczepa stoi bez ciągnika
    beam(s, [x1 - 0.42, 0.125, side * 0.09], [x1 - 0.42, 0.04, side * 0.09], 0.024, '#5b6069', 4)
    s.box(x1 - 0.42, 0.032, side * 0.09, 0.045, 0.01, 0.036, '#5b6069', {bottom: true})
    s.drobne(() => {
      // Listwy przeciwnajazdowe
      for (const y of [0.066, 0.092])
        s.box((x + 0.24 + x1 - 0.46) / 2, y, side * (W - 0.012), Math.max(0.05, x1 - 0.46 - x - 0.24), 0.012, 0.008, '#c9ced4', {
          bottom: true
        })
    })
  })
  chlapacze(s, x - ((osi - 1) / 2) * 0.128 - 0.085)
  void x0
}

/** Trójkątny dyszel i pierwsza oś przyczepy */
function dyszel(s: Bryla, h: number, x: number): void {
  both(side => beam(s, [h + 0.03, 0.088, 0], [x, 0.088, side * 0.07], 0.022, '#3a3d45', 4))
  s.barrel(h + 0.03, 0.088, 0, 0.018, 0.02, STEEL, {along: 'z', sides: 7})
  s.drobne(() =>
    wire(
      s,
      [
        [h + 0.04, 0.12, 0.02],
        [h - 0.02, 0.105, 0.03],
        [x, 0.12, 0.03]
      ],
      0.007,
      '#d8322a'
    )
  )
}

// --- Taczka ---

/** Taczka z budowy, której ktoś dołożył silnik od kosiarki i siedzenie z traktora */
function taczka(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  s.look({gloss: 0.45})
  const {c} = p
  const przod = 0.345
  const r = 0.098
  // Jedno koło, za to na środku
  s.look({gloss: 0.2})
  s.ruch('kolo', przod, r, 1, () =>
    both(side => {
      const f = frame([przod, r, side * 0.026], [0, 0, side])
      drum(s, f, r, 0.006, 13, '#1b1c20', '#2a2c32', 0, r * 0.93, -0.028)
      s.as({gloss: 0.6}, () => drum(s, f, r * 0.6, 0.009, 9, shade(c.accent, 0.75), c.accent, 0, r * 0.54))
      s.drobne(() => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2
          pane(s, f, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, 0.014, 0.014, '#4a4e57', 0.0098)
        }
      })
    })
  )
  s.look({gloss: 0.5})
  s.barrel(przod, r, 0, 0.012, 0.2, STEEL, {along: 'z', sides: 6})
  // Rury od osi aż do rączek z gumą
  both(side => {
    const z = side * 0.095
    beam(s, [przod + 0.01, r, z], [-0.06, 0.18, z], 0.024, c.accent, 5)
    beam(s, [-0.06, 0.18, z], [-0.33, 0.255, z * 1.25], 0.024, c.accent, 5)
    beam(s, [-0.33, 0.255, z * 1.25], [-0.45, 0.27, z * 1.3], 0.032, '#d8322a', 6)
    beam(s, [-0.08, 0.17, z], [-0.21, 0.06, z * 1.1], 0.022, c.accent, 5)
  })
  // Micha: skośny przód, okrągły brzeg
  const wanienka: readonly [number, number, number, number][] = [
    [0.2, -0.02, 0.285, 0.085],
    [0.365, -0.1, 0.405, 0.128]
  ]
  const [[y0, a0, a1, w0], [y1, b0, b1, w1]] = [wanienka[0]!, wanienka[1]!]
  const kat = (y: number, x0: number, x1: number, w: number, k: number): Vec => [k % 3 === 0 ? x0 : x1, y, k < 2 ? w : -w]
  const [dol, gora] = [[0, 1, 2, 3].map(k => kat(y0, a0, a1, w0, k)), [0, 1, 2, 3].map(k => kat(y1, b0, b1, w1, k))]
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4
    s.quad(dol[k]!, dol[j]!, gora[j]!, gora[k]!, k % 2 ? shade(c.body, 0.9) : c.body)
    const w = (q: Vec): Vec => [q[0] * 0.965 + 0.005, q[1] + 0.008, q[2] * 0.93]
    s.quad(w(dol[j]!), w(dol[k]!), w(gora[k]!), w(gora[j]!), shade(c.body, 0.5))
  }
  s.quad(dol[3]!, dol[2]!, dol[1]!, dol[0]!, shade(c.body, 0.6))
  s.quad([a0, y0 + 0.01, w0], [a1, y0 + 0.01, w0], [a1, y0 + 0.01, -w0], [a0, y0 + 0.01, -w0], '#4a423c')
  for (let k = 0; k < 4; k++) beam(s, gora[k]!, gora[(k + 1) % 4]!, 0.018, shade(c.body, 1.25), 6)
  s.drobne(() => {
    // Zaschnięty beton i nalepka
    for (let i = 0; i < 7; i++) {
      const t = 0.12 + (i / 7) * 0.8
      const f = frame([b0 + (b1 - b0) * t, 0.31 - (hash(i, 3) % 5) * 0.016, w0 + (w1 - w0) * 0.62 + 0.001], [0, -0.26, 1])
      flat(s, f, circle(0.012 + (hash(i, 4) % 4) * 0.004, 6), '#b9b4aa', 0.002)
    }
    both(side => {
      const f = frame([0.14, 0.29, side * (w0 + (w1 - w0) * 0.55)], [0, -0.26, side])
      write(s, f, 'NA CHWILĘ', 0.03, c.accent, {lift: 0.003, bold: 1.5})
    })
    headlight(s, [0.41, 0.325, 0], [1, 0, 0], 0.024, 1, {n: 8})
  })
  s.ruch('migacz', 0, 0, 1, () => s.ico(0.395, 0.375, 0.115, 0.013, '#c9761f'))
  s.ruch('migacz', 0, 0, -1, () => s.ico(0.395, 0.375, -0.115, 0.013, '#c9761f'))
  // Silnik, siedzenie z traktora i dwa kółka, bo na nogach się nie jedzie
  s.look({gloss: 0.5})
  s.bevel(-0.215, 0.15, 0, 0.12, 0.085, 0.13, '#c8322a', {r: 0.012, top: '#e2543c'})
  s.cylinder(-0.215, 0.235, 0, 0.042, 0.02, '#3a3d45', {sides: 9, top: '#8d949e'})
  s.drobne(() => {
    for (const x of [-0.25, -0.225, -0.2, -0.175]) s.box(x, 0.165, 0, 0.008, 0.055, 0.138, '#8f1f18')
    beam(s, [-0.215, 0.26, 0], [-0.13, 0.275, 0.07], 0.008, '#f4f1e8')
  })
  exhaust(s, -0.15, 0.17, -0.055, 0.12, 0.011, '#5b6069')
  s.look({gloss: 0.5})
  for (const [x, z] of [[-0.24, 0.115]] as const) os(s, x, {r: 0.052, z, felga: c.accent, nadkole: null})
  beam(s, [-0.27, 0.13, 0], [-0.38, 0.17, 0], 0.03, '#3a3d45', 5)
  s.lathe(
    -0.375,
    0.17,
    0,
    [
      [0.02, 0],
      [0.06, 0.014],
      [0.066, 0.03],
      [0, 0.018]
    ],
    ['#d8a02a', '#e8b84a', '#c98f22'],
    9
  )
  s.box(-0.432, 0.19, 0, 0.014, 0.06, 0.1, '#d8a02a', {taper: 0.8})
  s.ruch('budka', 0, 0, 0, () => {
    crew(s, -0.365, 0.198, 0, 1, {coat: '#f28a1c', fur: '#d9a066', cap: '#f6d23a', k: 0.92})
    s.ruch('pasazer', 0, 0, 2, () => {
      both(side => {
        beam(s, [-0.35, 0.265, side * 0.05], [-0.36, 0.268, side * 0.115], 0.022, '#f28a1c', 4)
        beam(s, [-0.36, 0.205, side * 0.03], [-0.27, 0.15, side * 0.06], 0.03, '#35506e', 4)
      })
    })
  })
  zad(s, -p.h + 0.03, {y: 0.16, z: 0.075, szeroko: 0.17})
  beam(s, [-p.h + 0.04, 0.155, 0], [-0.36, 0.165, 0], 0.024, '#3a3d45', 4)
  return s
}

// --- Składanie ---

/** Rozstaw osi: przednia i tylne, w układzie członu */
function osie(p: Part): {przednia: number; tylne: readonly number[]; r: number; felga?: string} {
  const h = p.h
  switch (p.v.id) {
    case 'zuk-a11':
      return {przednia: h - 0.115, tylne: [-h + 0.17], r: 0.052, felga: '#e8e2d2'}
    case 'zil-130':
      return {przednia: h - 0.115, tylne: [-h + 0.2], r: 0.06, felga: '#5d93b8'}
    case 'kamaz':
      return {przednia: h - 0.14, tylne: [-h + 0.3, -h + 0.166], r: 0.06, felga: '#c9642a'}
    case 'tatra':
      return {przednia: h - 0.14, tylne: [-h + 0.32, -h + 0.18], r: 0.064, felga: '#e0a92e'}
    case 'betoniarka':
      return {przednia: h - 0.14, tylne: [-h + 0.32, -h + 0.186], r: 0.06, felga: '#f6d23a'}
    case 'pociag-drogowy':
      return {przednia: h - 0.13, tylne: [-SIODLO + 0.068, -SIODLO - 0.068], r: 0.062, felga: '#e8edf2'}
  }
  if (naczepa(p.v)) return {przednia: h - 0.14, tylne: [-SIODLO], r: 0.06}
  return {przednia: h - 0.135, tylne: [-h + 0.19], r: 0.06, felga: p.v.id === 'robur' || p.v.id === 'star-28' ? '#e8e2d2' : undefined}
}

function zabudowa(s: Bryla, p: Part, x0: number, x1: number): void {
  const {v, i} = p
  switch (v.look.body) {
    case 'skrzyniowa':
      skrzynia(s, p, x0, x1)
      break
    case 'wywrotka':
      wanna(s, p, x0, x1, lozeCiezarowki(v, i)!.brzeg!, i === 0)
      break
    case 'klonicowa':
      klonice(s, p, x0, x1)
      break
    case 'kontenerowa':
      szkielet(s, p, x0, x1)
      break
    case 'cysterna-drogowa':
      cysterna(s, p, x0, x1)
      break
    case 'betoniarka':
      gruszka(s, p, x0, x1)
      break
    default:
      plandeka(s, p, x0, x1)
  }
  for (const m of miernikiCiezarowki(v, i)) rurka(s, m)
}

function auto(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {v, h, i, c} = p
  const ciagnik = naczepa(v)
  const pak = paka(v, i)
  if (i > 0) {
    const [x0, x1] = pak!
    const druga = ciagnik && i === 1
    if (v.look.body !== 'kontenerowa') rama(s, x0 + 0.02, x1 - (druga ? 0.3 : 0.06), {})
    if (druga) podNaczepa(s, -h * 0.5, x0, x1, 3, v.id === 'pociag-drogowy' ? '#e8edf2' : undefined)
    else {
      const felga = v.id === 'jelcz-315' ? '#e8e2d2' : undefined
      kola(s, h - 0.24, {felga, skret: true, blotnik: null})
      for (const x of ciagnik ? [-h + 0.32, -h + 0.19] : [-h + 0.2]) kola(s, x, {felga, blotnik: null})
      dyszel(s, h, x1 - 0.03)
      chlapacze(s, -h + 0.1)
    }
    zabudowa(s, p, x0, x1)
    s.look({gloss: 0.4})
    zad(s, x0 - 0.006)
    obrysowki(s, x0 + 0.05, x1 - 0.05, 0.118, W - 0.001, ciagnik ? 7 : 4)
    return s
  }
  const {przednia, tylne, r, felga} = osie(p)
  const tyl = -h + 0.02
  const kab = v.id === 'zil-130' ? 0.44 : v.id === 'pociag-drogowy' ? 0.5 : 0.3
  rama(s, tyl + 0.01, h - kab + 0.02, {
    zbiornik: (przednia + tylne[0]!) / 2 - 0.01,
    skrzynka: (przednia + tylne[0]!) / 2 - 0.02,
    zapas: ciagnik ? undefined : tyl + 0.06
  })
  s.look({gloss: 0.5})
  // Pod kabiną nie ma ramy na widoku, tylko silnik i cień
  s.box(h - kab / 2 - 0.01, 0.03, 0, kab - 0.06, 0.06, 0.19, '#1d1f24', {bottom: true})
  const waska = v.id === 'zuk-a11'
  kola(s, przednia, {r, felga, skret: true, z: waska ? 0.137 : W + 0.001, blotnik: null})
  nadkole(s, przednia, r, waska ? 0.137 : W - 0.001)
  for (const x of tylne) kola(s, x, {r, felga, z: waska ? 0.133 : W - 0.003, blotnik: ciagnik ? shade(c.roof, 1.1) : null})
  kabina(s, p)
  s.look({gloss: 0.5})
  if (pak) zabudowa(s, p, pak[0], pak[1])
  else {
    // Siodło, przewody i pomost za kabiną
    s.box(-SIODLO, 0.114, 0, 0.13, 0.014, 0.17, '#2b2d33', {top: '#5b6069', bottom: true})
    s.cylinder(-SIODLO, 0.126, 0, 0.022, 0.006, '#1b1c20', {sides: 8})
    s.box(h - kab - 0.07, 0.112, 0, 0.09, 0.008, 0.2, '#8d949e', {bottom: true})
    s.drobne(() => {
      for (const [z, k] of [
        [0.03, '#d8322a'],
        [0, '#2f6db0'],
        [-0.03, '#f2c230']
      ] as const)
        wire(
          s,
          [
            [h - kab - 0.012, 0.25, z],
            [h - kab - 0.05, 0.17, z],
            [h - kab - 0.09, 0.2, z]
          ],
          0.007,
          k
        )
    })
  }
  if (v.id === 'scania-klonice') hds(s, h - 0.365, c.accent)
  if (v.look.nose === 'oply' && !waska && v.id !== 'robur') exhaustZaKabina(s, h - kab - 0.03, 0.17)
  else if (v.id !== 'kamaz' && v.id !== 'tatra' && v.id !== 'pociag-drogowy') s.marks.push({kind: 'spaliny', at: [tyl, 0.05, -0.1]})
  s.look({gloss: 0.4})
  chlapacze(s, tylne.at(-1)! - r - 0.022)
  zad(s, tyl, {szeroko: waska ? 0.26 : 0.29, z: waska ? 0.108 : 0.122})
  if (pak) obrysowki(s, pak[0] + 0.03, pak[1] - 0.03, waska ? 0.1 : 0.112, waska ? 0.128 : W - 0.004, 3)
  zarty(s, p, pak)
  return s
}

/** Wycięcie w blasze kabiny nad przednim kołem */
function nadkole(s: Bryla, x: number, r: number, z: number): void {
  both(side => {
    const f = frame([x, 0, side * z], [0, 0, side])
    const luk: [number, number][] = [
      [-r - 0.016, 0.05],
      [r + 0.016, 0.05]
    ]
    for (let i = 0; i <= 7; i++) {
      const a = (i / 7) * Math.PI
      luk.push([Math.cos(a) * (r + 0.016), r + Math.sin(a) * (r + 0.016)])
    }
    flat(s, f, luk, '#17181c', 0.0016)
  })
}

/** Jedna rzecz na każdej, którą widać z kamery */
function zarty(s: Bryla, p: Part, pak: readonly [number, number] | null): void {
  const x1 = p.h - 0.012
  switch (p.v.id) {
    case 'zuk-a11': {
      // Materac na dachu, przywiązany sznurkiem od snopowiązałki
      s.as({gloss: 0.05}, () => {
        s.bevel(x1 - 0.2, 0.304, 0, 0.2, 0.034, 0.2, '#e8d8c0', {r: 0.012, top: '#f4e8d4'})
        s.drobne(() => {
          for (const z of [-0.06, 0, 0.06]) s.box(x1 - 0.2, 0.337, z, 0.19, 0.003, 0.012, '#7f9ac8')
          for (const x of [-0.25, -0.15]) s.box(x1 + x, 0.303, 0, 0.008, 0.038, 0.204, '#c8322a')
        })
      })
      break
    }
    case 'star-28': {
      // Klaps filmowy
      s.box(x1 - 0.15, 0.348, 0.05, 0.1, 0.012, 0.075, '#23252b', {top: '#2f3238'})
      s.drobne(() => {
        for (let k = 0; k < 5; k++) s.box(x1 - 0.19 + k * 0.02, 0.361, 0.082, 0.01, 0.004, 0.018, k % 2 ? '#23252b' : WHITE)
        for (const z of [0.03, 0.048]) s.box(x1 - 0.15, 0.36, z, 0.07, 0.002, 0.005, WHITE)
      })
      break
    }
    case 'zil-130':
      // Hantla
      s.barrel(x1 - 0.31, 0.385, 0, 0.011, 0.16, STEEL, {along: 'z', sides: 6})
      both(side => {
        s.barrel(x1 - 0.31, 0.385, side * 0.066, 0.034, 0.018, '#23252b', {along: 'z', sides: 8})
        s.barrel(x1 - 0.31, 0.385, side * 0.085, 0.026, 0.016, '#c8322a', {along: 'z', sides: 8})
      })
      break
    case 'jelcz-315':
      // Zapasowa kierownica
      s.drobne(() => {
        const f = frame([x1 - 0.14, 0.374, 0], [0, 1, 0])
        turned(
          s,
          f,
          [
            [0.062, 0],
            [0.066, 0.008],
            [0.05, 0.01],
            [0.05, 0]
          ],
          12,
          ['#23252b', '#3a3d45', '#23252b']
        )
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2
          beam(s, [x1 - 0.14, 0.379, 0], [x1 - 0.14 + Math.cos(a) * 0.055, 0.379, Math.sin(a) * 0.055], 0.01, STEEL)
        }
      })
      break
    case 'kamaz':
      // Znak drogowy, który stał nie tam, gdzie trzeba
      s.drobne(() => {
        const f = frame([x1 - 0.12, 0.352, -0.03], [0.1, 1, 0.12], [1, 0, 0])
        drum(s, f, 0.052, 0.006, 10, '#aab1ba', '#c8322a')
        pane(s, f, 0, 0, 0.074, 0.02, WHITE, 0.007)
        beam(s, [x1 - 0.17, 0.354, -0.04], [x1 - 0.23, 0.352, -0.09], 0.01, STEEL, 4)
      })
      break
    case 'tatra':
      // Knedliki w siatce
      s.as({gloss: 0.1}, () => {
        for (const [x, z] of [
          [-0.12, 0.03],
          [-0.155, -0.015],
          [-0.1, -0.04]
        ] as const)
          s.ico(x1 + x, 0.382, z, 0.03, ['#f4ead0', '#fffaf0'], {squash: 0.8})
      })
      break
    case 'betoniarka':
      headphones(s, x1 - 0.14, 0.36)
      break
    case 'star-cysterna':
      // Kanka na mleko
      s.as({gloss: 0.9}, () =>
        s.lathe(
          x1 - 0.14,
          0.358,
          -0.05,
          [
            [0.034, 0],
            [0.036, 0.05],
            [0.02, 0.07],
            [0.024, 0.086],
            [0, 0.092]
          ],
          ['#c9ced4', '#dfe4ea', '#c9ced4', '#aab1ba'],
          9
        )
      )
      break
  }
  void pak
}

/** Słuchawki na dachu kabiny */
function headphones(s: Bryla, x: number, y: number): void {
  s.as({gloss: 0.8}, () => {
    const at = (i: number): Vec => {
      const a = (i / 6) * Math.PI
      return [x, y - 0.02 + Math.sin(a) * 0.062, Math.cos(a) * 0.158]
    }
    for (let i = 0; i < 6; i++) beam(s, at(i), at(i + 1), 0.022, '#23252b', 4)
    both(side => {
      const f = frame([x, y - 0.03, side * 0.149], [0, 0, side])
      drum(s, f, 0.042, 0.026, 9, '#ff5aa8', '#ffe04a')
    })
  })
}

export const ciezarowka = (p: Part): Bryla => (p.look.body === 'taczka' ? taczka(p) : auto(p))

/** Towar na członie `i` ciężarówki, w tym samym układzie co jej model */
export function ladunekCiezarowki(v: Vehicle, goods: Goods, i: number): Bryla {
  const s = new Bryla()
  s.look({season: 'czysty'})
  const mierniki = miernikiCiezarowki(v, i)
  if (mierniki.length) slupki(s, goods, mierniki)
  const l = lozeCiezarowki(v, i)
  if (!l) return s
  if (v.look.body === 'kontenerowa') kontenery(s, goods, l, 1, {h: 0.27, d: 0.29})
  else if (v.look.body === 'klonicowa') naPlatformie(s, goods, l)
  else wSkrzyni(s, goods, l)
  return s
}
