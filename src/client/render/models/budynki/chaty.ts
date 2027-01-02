import {type Random, sequence} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  antenna,
  bench,
  dish,
  door,
  fence,
  figure,
  flowers,
  gableRoof,
  glass,
  lawn,
  neon,
  ogien,
  OGIEN,
  nth,
  on,
  pane,
  panes,
  plate,
  shell,
  shine,
  slab,
  T,
  type Wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick} from '../tools.ts'
import {
  beczka,
  boki,
  bryla,
  buda,
  cegla,
  deski,
  kepa,
  koza,
  krzywo,
  kura,
  odmiany,
  opona,
  placek,
  prostokat,
  pulpit,
  rura,
  schodki,
  slupek,
  szczapy,
  sznur,
  wychodek
} from './czesci.ts'

// Domy z pierwszego dnia gry: brzydkie, krzywe i kochane. Człowiek ma 0.34, więc chata jest parterowa i ledwo mieści drzwi.

const BLOTO = '#97805a'
const TRAWA = ['#8fb04c', '#86a848', '#98b355'] as const
const DESKI = ['#9b7a55', '#8a7560', '#a88a64', '#7d6a55'] as const
const PAPA = ['#55545c', '#4b4a52', '#5d5c64', '#504f57'] as const
const RDZA = ['#a9633f', '#8f5236', '#b8744a'] as const
const FALA = ['#a3abb0', '#8b9399'] as const

const dzialka = (s: Shape, v: number): Shape => lawn(s, 0, 0, 0.99, 0.99, nth(TRAWA, v))

/** Okienko z byle czego: rama z listwy, a w co trzecim karton zamiast szyby */
function okienko(s: Shape, w: Wall, a: number, y: number, random: Random, wide = 0.13, h = 0.13): void {
  pane(s, w, a, y, wide, h, random, {frame: '#d9cfb8', bars: [1, 1], lit: 0.85})
  if (random() < 0.35) s.as({season: 'czysty'}, q => plate(q, w, a + wide * 0.25, y, wide * 0.5, h * 0.5, '#c39a66', 0.018))
}

/** Łata z blachy, papy albo szyldu, przybita byle jak */
function lata(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, color: string, skos = 0.02): void {
  const [l, r] = [a - wide / 2, a + wide / 2]
  s.quad(
    on(w, l, y - skos, 0.009),
    on(w, r, y + skos, 0.009),
    on(w, r - skos * 0.4, y + h + skos, 0.009),
    on(w, l - skos * 0.4, y + h - skos, 0.009),
    color
  )
}

const drzwi = (s: Shape, w: Wall, a: number, color: string): void => {
  door(s, w, a, color, {wide: 0.17, h: 0.39, step: false, pane: false})
  for (const y of [0.08, 0.28]) plate(s, w, a, y, 0.17, 0.03, shade(color, 0.75), 0.017)
}

/** Chata z papy: deski, papa na słowo honoru i cegły, żeby nie odleciała */
export const papowka = odmiany(
  4,
  (s, v, random) => {
    dzialka(s, v)
    placek(s, 0.05, 0.22, 0.3, BLOTO, v + 3)
    const one = new Shape()
    const [x, z, w, d] = [-0.06, -0.12, 0.72, 0.5]
    const [front, back] = v === 1 ? [0.42, 0.52] : [0.53, 0.43]
    const c = nth([DESKI, ['#7f8c86', '#93a099', '#6f7d78'], ['#b09468', '#a08459', '#8f744c'], ['#8c8078', '#7a6f68', '#9a8d84']], v)
    buda(one, x, z, w, d, front, back, c, 0.075, v)
    const [f, r, , l] = boki(x, z, w, d)
    // Dolny pas z papy, bo ciągnie od ziemi
    plate(one, f, 0, 0, w, 0.09, PAPA[1], 0.004)
    lata(one, r, 0.06, 0.12, 0.24, 0.2, nth(RDZA, v), 0.03)
    lata(one, l, -0.08, 0.05, 0.2, 0.26, PAPA[2], -0.02)
    lata(one, f, 0.29, 0.14, 0.12, 0.2, nth([FALA[0], '#3f7fa8', RDZA[0], '#5f8a5a'], v), 0.012)
    drzwi(one, f, v % 2 ? -0.18 : 0.13, nth(['#6f8f7a', '#7a4a34', '#4f7390', '#8a6a3f'], v))
    okienko(one, f, v % 2 ? 0.1 : -0.17, 0.17, random, 0.16, 0.14)
    okienko(one, l, 0.1, 0.17, random)
    okienko(one, r, -0.14, 0.17, random)
    const top = pulpit(one, x, z, w, d, front, back, PAPA, {over: 0.07, n: 5})
    for (const [px, pz, t] of [
      [-0.36, 0.1, 0.3],
      [-0.1, 0.14, 0.1],
      [0.2, 0.08, -0.4],
      [0.27, -0.3, 0.8],
      [-0.22, -0.32, 0.2]
    ] as const)
      cegla(one, px + x, top(pz + z + 0.12), pz, t)
    // Listwy trzymają zakładki papy
    for (const px of [-0.2, 0.09])
      beam(
        one,
        [x + px, top(z + d / 2 + 0.06) + 0.008, z + d / 2 + 0.06],
        [x + px, top(z - d / 2 - 0.06) + 0.008, z - d / 2 - 0.06],
        0.022,
        0.012,
        '#a8885c'
      )
    rura(one, x + 0.2, top(z - 0.1) - 0.02, z - 0.1, 0.2)
    if (v === 0 || v === 3) {
      // Przybudówka z tego, co zostało
      const [ax, aw] = [x + w / 2 + 0.1, 0.2]
      buda(one, ax, z - 0.08, aw, 0.32, 0.36, 0.3, v ? FALA : RDZA, 0.05, v + 7, true)
      pulpit(one, ax, z - 0.08, aw, 0.32, 0.36, 0.3, [FALA[0], FALA[1]], {over: 0.03, n: 5})
    }
    s.add(krzywo(one, 0.06, v + 1))
    if (v !== 3) wychodek(s, 0.39, v === 0 ? 0.33 : -0.36, v === 0 ? -0.5 : -0.2, v)
    beczka(s, -0.43, 0.2, nth(['#4a78a0', '#a05a3a', '#5a7f5a'], v))
    slupek(s, 0.44, 0.14, 0.36)
    if (v !== 0) sznur(s, [0.36, 0.33, -0.02], [0.44, 0.34, 0.42], v)
    else sznur(s, [-0.42, 0.33, 0.12], [-0.4, 0.34, 0.44], v, 4)
    slupek(s, v ? 0.44 : -0.4, 0.44, 0.36)
    if (v % 2) szczapy(s, -0.31, 0.24, 0.24)
    else bench(s, -0.22, 0.26, 0, '#8a7560')
    fence(s, -0.49, 0.485, -0.12, 0.485, 'sztachety', '#a89272', 0.14)
    kura(s, 0.08, 0.36, 1 + v)
    if (v > 1) kura(s, 0.2, 0.42, 3, '#ece6da')
    if (v === 2) figure(s, 0.24, 0.3, 0.33, '#6f7f94', {hair: '#5a3f2c'})
    shine(s, 0, 0.3, 0.7, '#ffb765', 0.4)
  },
  true
)

/** Szopa z desek: wysoka z przodu, niska z tyłu i cała w dziurach po sękach */
export const szopadeski = odmiany(
  3,
  (s, v, random) => {
    dzialka(s, v + 1)
    placek(s, -0.05, 0.27, 0.27, BLOTO, v + 11)
    const one = new Shape()
    const [x, z, w, d] = [0.05, -0.14, 0.62, 0.48]
    const c = nth(
      [
        ['#a07a50', '#8c6a46', '#b48c5e', '#77583b'],
        ['#8f8b83', '#a19c92', '#7c7871'],
        ['#8a5a44', '#9c6a50', '#744a38']
      ],
      v
    )
    // Ściany z desek sterczą nierówno ponad dach, bo nikt ich nie docinał
    const [f, r, b, l] = boki(x, z, w, d)
    const pick = sequence(v * 31 + 5)
    for (const [q, wide, hl, hr, seed] of [
      [f, w, 0.55, 0.55, 1],
      [r, d, 0.55, 0.38, 2],
      [b, w, 0.38, 0.38, 3],
      [l, d, 0.38, 0.55, 4]
    ] as const) {
      deski(one, q, wide, hl, hr, c, Math.round(wide / 0.06), seed + v * 5)
      for (let i = 0; i < 3; i++) {
        const a = (pick() - 0.5) * wide * 0.85
        plate(one, q, a, 0.1 + pick() * 0.15, 0.016, 0.022, '#2f2822', 0.004)
      }
      plate(one, q, 0, Math.min(hl, hr) * 0.72, wide, 0.03, shade(c[0]!, 0.7), 0.006)
    }
    const top = pulpit(one, x, z, w, d, 0.55, 0.38, nth([FALA, [RDZA[0], RDZA[1]], [FALA[0], FALA[1], RDZA[0]]], v), {over: 0.06, n: 9})
    opona(one, x - 0.15, top(z) - 0.01, z)
    cegla(one, x + 0.2, top(z + 0.12), z + 0.12, 0.4)
    cegla(one, x + 0.05, top(z - 0.16), z - 0.16, 1)
    drzwi(one, f, v === 1 ? 0.15 : -0.15, nth(['#5f7f5a', '#a8553f', '#4f6f8a'], v))
    okienko(one, f, v === 1 ? -0.13 : 0.14, 0.17, random, 0.17, 0.14)
    okienko(one, r, 0, 0.15, random)
    lata(one, l, 0.05, 0.08, 0.2, 0.18, nth(['#3f7fa8', RDZA[2], '#c9a43f'], v), 0.02)
    rura(one, x + 0.2, top(z - 0.05) - 0.03, z - 0.05, 0.22)
    s.add(krzywo(one, 0.09, v + 4))
    // Grabie i łopata czekają na lepsze czasy
    stick(s, [-0.3, 0, 0.13], [-0.25, 0.36, 0.09], 0.008, T.drewnoJ)
    stick(s, [-0.36, 0, 0.12], [-0.28, 0.33, 0.06], 0.008, T.drewno)
    s.box(-0.36, 0, 0.12, 0.06, 0.07, 0.012, T.stal)
    szczapy(s, 0.33, 0.2, 0.2, 0.1)
    wychodek(s, -0.38, -0.32, 0.4, v + 1)
    fence(s, 0.12, 0.485, 0.49, 0.485, 'sztachety', '#9a8468', 0.15)
    fence(s, -0.485, 0.05, -0.485, 0.48, 'sztachety', '#9a8468', 0.13)
    kura(s, -0.2, 0.34, 2, '#ece6da')
    kura(s, -0.31, 0.42, 4.2, '#8a4a34')
    if (v === 1) {
      slupek(s, -0.1, 0.45, 0.34)
      slupek(s, 0.36, 0.42, 0.34)
      sznur(s, [-0.1, 0.33, 0.45], [0.36, 0.33, 0.42], 3)
    } else beczka(s, 0.42, 0.33, nth(['#a05a3a', '#4a78a0', '#4f7f5f'], v))
    shine(s, 0, 0.3, 0.6, '#ffb765', 0.35)
  },
  true
)

/** Blaszak: garaż, w którym najpierw stał polonez, a potem zamieszkał szwagier */
export const blaszak = odmiany(
  3,
  (s, v, random) => {
    dzialka(s, v + 2)
    placek(s, 0, 0.3, 0.33, '#a89a80', v + 21)
    const one = new Shape()
    const c = nth(['#9aa6ad', '#7f9a84', '#b08a68'], v)
    const [z, w, d, h] = [-0.12, 0.7, 0.58, 0.45]
    for (const [i, q] of boki(0, z, w, d).entries()) deski(one, q, i % 2 ? d : w, h, h, [c, shade(c, 0.85)], i % 2 ? 11 : 13, v, true)
    gableRoof(one, 0, h, z, w, 0.13, d, shade(c, 0.82), {along: 'z', wall: shade(c, 0.95), eave: 0.035, verge: 0.035, thick: 0.018})
    const [f, r, , l] = boki(0, z, w, d)
    // Brama uchylona, w środku światło i telewizor
    s.as({season: 'czysty'}, () => plate(one, f, -0.12, 0, 0.36, 0.4, '#ffcf8a', 0.006, 0.9))
    slab(one, f, -0.22, 0, 0.17, 0.4, 0.014, shade(c, 1.12), {bottom: false})
    const leaf = new Shape()
    slab(leaf, wallOf(0, 0, 0.17, 0, 0), 0, 0, 0.17, 0.4, 0.014, shade(c, 1.12))
    one.add(leaf, 0.12, 0, z + d / 2 + 0.07, 1.05)
    plate(one, f, -0.1, 0.12, 0.08, 0.07, '#3f5a7a', 0.01, 0.8)
    pane(one, f, 0.24, 0.17, 0.13, 0.14, random, {frame: T.biel, lit: 0.9})
    okienko(one, r, 0, 0.17, random, 0.16, 0.14)
    lata(one, l, 0.1, 0.02, 0.26, 0.16, RDZA[0], 0.01)
    lata(one, r, 0.2, 0.02, 0.14, 0.1, RDZA[1], 0.01)
    lata(one, f, 0.29, 0, 0.12, 0.1, RDZA[2], 0.006)
    rura(one, 0.24, h, z - 0.12, 0.26)
    s.add(krzywo(one, 0.03, v + 2))
    if (v === 0) dish(s, -0.3, h + 0.16, z + 0.2, 0.075)
    else antenna(s, -0.2, h + 0.05, z, 0.3)
    // Grill z beczki i krzesło, które kiedyś było białe
    s.barrel(0.36, 0.17, 0.33, 0.05, 0.14, '#3a3b42', {sides: 7})
    for (const m of [-0.05, 0.05]) s.box(0.36 + m, 0, 0.33, 0.012, 0.14, 0.05, T.stal)
    neon(s, q => q.box(0.36, 0.2, 0.33, 0.1, 0.012, 0.05, '#ff7a3a'), 0.5)
    s.box(0.16, 0, 0.36, 0.09, 0.08, 0.09, '#e9e4d6').box(0.16, 0.08, 0.32, 0.09, 0.1, 0.015, '#e9e4d6')
    if (v !== 1) figure(s, 0.02, 0.35, 0.33, nth(['#c95b4f', '#4f7390', '#6f8f5a'], v), {hair: nth(['#33343c', '#c98a3f', '#5a3f2c'], v)})
    opona(s, -0.4, 0, 0.3)
    opona(s, -0.4, 0.045, 0.3)
    if (v === 1) opona(s, -0.4, 0.09, 0.3)
    beczka(s, -0.43, 0.08, nth(['#a05a3a', '#4a78a0', '#5a7f5a'], v))
    slupek(s, -0.46, 0.44, 0.35)
    sznur(s, [-0.46, 0.34, 0.44], [-0.36, 0.38, 0.16], v + 2, 4)
    shine(s, -0.05, 0.3, 0.9, '#ffc27a', 0.6)
  },
  true
)

/** Paleta postawiona na sztorc: ciemne wnętrze i listwy */
function paleta(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, c: string): void {
  plate(s, w, a, y, wide, h, '#5a4633', 0)
  for (let i = 0; i < 4; i++) plate(s, w, a, y + (h * (i + 0.14)) / 4, wide - 0.01, h * 0.17, shade(c, 0.92 + ((i * 3) % 4) * 0.05), 0.012)
  for (const m of [-0.44, 0, 0.44]) slab(s, w, a + wide * m, y, 0.026, h, 0.01, shade(c, 0.82), {bottom: false})
}

/** Domek z palet: moda z internetu, wykonanie z targowiska */
export const domekpalety = odmiany(
  3,
  (s, v, random) => {
    dzialka(s, v)
    placek(s, 0, 0.3, 0.26, BLOTO, v + 31)
    const one = new Shape()
    const [x, z, w, d] = [-0.03, -0.13, 0.66, 0.44]
    const c = nth(['#c79d66', '#b8a184', '#d0ad72'], v)
    const [f, r, b, l] = boki(x, z, w, d)
    for (let row = 0; row < 2; row++) {
      const y = row * 0.22
      for (const a of [-0.22, 0.22]) paleta(one, f, a, y, 0.22, 0.22, c)
      for (const q of [r, l]) for (const a of [-0.11, 0.11]) paleta(one, q, a, y, 0.22, 0.22, shade(c, row ? 1 : 0.93))
      for (const a of [-0.22, 0, 0.22]) paleta(one, b, a, y, 0.22, 0.22, c)
    }
    plate(one, f, 0, 0, 0.22, 0.44, '#4a3a2c', 0)
    drzwi(one, f, 0, nth(['#c95b4f', '#4f8a8b', '#d3a549'], v))
    okienko(one, f, 0.22, 0.2, random, 0.15, 0.14)
    okienko(one, l, 0, 0.2, random, 0.15, 0.14)
    // Dach z plandeki, którą trzymają opony
    const tarp = nth(['#3f7fb0', '#5a8f5f', '#c9793a'], v)
    const top = pulpit(one, x, z, w, d, 0.45, 0.52, [tarp, shade(tarp, 1.08), shade(tarp, 0.94)], {over: 0.07, n: 6})
    opona(one, x - 0.2, top(z) - 0.005, z)
    opona(one, x + 0.16, top(z + 0.1), z + 0.1)
    for (const m of [-1, 1]) one.tri([x + m * 0.4, 0.44, 0.16], [x + m * 0.33, 0.36, 0.162], [x + m * 0.26, 0.45, 0.16], shade(tarp, 0.85))
    rura(one, x + 0.24, 0.48, z - 0.12, 0.2)
    s.add(krzywo(one, 0.05, v + 8))
    // Taras, stolik i kwietnik, wszystko z tego samego
    s.box(x, 0, 0.18, 0.5, 0.04, 0.17, shade(c, 0.85), {top: c})
    s.box(0.36, 0, 0.3, 0.2, 0.09, 0.14, shade(c, 0.9), {top: c})
    s.box(0.36, 0.09, 0.3, 0.04, 0.07, 0.04, '#c95b4f')
    flowers(s, -0.37, 0.33, 0.17, 0.09, v + 2)
    s.box(-0.37, 0, 0.385, 0.2, 0.06, 0.016, c)
    // Lampki z marketu dodają klasy
    for (const px of [-0.42, 0.42]) slupek(s, px, 0.44, 0.44)
    s.tube(
      [
        [-0.42, 0.43, 0.44],
        [0, 0.35, 0.44],
        [0.42, 0.43, 0.44]
      ],
      0.004,
      T.czern,
      {sides: 3, caps: false}
    )
    neon(s, q => {
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6
        q.box(-0.42 + 0.84 * t, 0.325 + (t * 2 - 1) ** 2 * 0.08, 0.44, 0.022, 0.026, 0.022, nth(['#ffd27a', '#ff8a6a', '#8fd6a0'], i), {
          bottom: true
        })
      }
    })
    if (v === 1) wychodek(s, 0.4, -0.36, -0.3, 2)
    else szczapy(s, 0.4, -0.3, 0.16, 1.4)
    if (v === 2) kura(s, 0.2, 0.42, 5)
    shine(s, 0, 0.35, 0.8, '#ffb765', 0.6)
  },
  true
)

/** Kurna chata: bale, wielka strzecha i ani jednego komina, bo dym zna drogę */
export const kurnachata = odmiany(
  3,
  (s, v, random) => {
    dzialka(s, v + 1)
    placek(s, 0.05, 0.27, 0.28, BLOTO, v + 41)
    const one = new Shape()
    const [x, z, w, d, h] = [-0.05, -0.12, 0.7, 0.5, 0.34]
    const log = nth(['#7d6148', '#8c6f50', '#6f5a48'], v)
    one.box(x, 0, z, w + 0.05, 0.04, d + 0.05, '#8d877e')
    shell(one, x, 0, z, w, h, d, log)
    for (const [i, q] of boki(x, z, w, d).entries()) {
      const wide = i % 2 ? d : w
      // Między balami bielona glina
      for (let k = 1; k < 4; k++) plate(one, q, 0, k * 0.085, wide, 0.02, '#d9cdb2', 0.004)
      for (const m of [-1, 1])
        for (let k = 0; k < 4; k++) slab(one, q, m * (wide / 2 + 0.012), 0.012 + k * 0.085, 0.045, 0.06, 0.03, shade(log, 0.85))
    }
    const [f, r, , l] = boki(x, z, w, d)
    const a = v === 1 ? 0.15 : -0.12
    drzwi(one, f, a, shade(log, 0.75))
    okienko(one, f, a > 0 ? -0.17 : 0.17, 0.12, random, 0.12, 0.11)
    okienko(one, r, 0, 0.12, random, 0.11, 0.11)
    okienko(one, l, 0, 0.12, random, 0.11, 0.11)
    // Strzecha: gruba, wystrzępiona, u góry wąska
    const straw = nth(['#c2a25c', '#ad9256', '#b89c66'], v)
    const at = (k: number, y: number, e: number): {plan: ReturnType<typeof prostokat>; y: number} => ({
      plan: prostokat(w + e - k * 0.3, (d + e) * (1 - k), x, z),
      y
    })
    bryla(
      one,
      [at(0, h - 0.07, 0.12), at(0, h - 0.02, 0.2), at(0.34, h + 0.2, 0.18), at(0.68, h + 0.4, 0.16), at(0.95, h + 0.54, 0.14)],
      (i, k) => shade(straw, [0.7, 0.94, 1.02, 1.1, 0.8][i]! * (k % 2 ? 0.94 : 1)),
      true
    )
    one.quad(
      [x - w / 2 - 0.05, h - 0.07, z - d / 2 - 0.05],
      [x + w / 2 + 0.05, h - 0.07, z - d / 2 - 0.05],
      [x + w / 2 + 0.05, h - 0.07, z + d / 2 + 0.05],
      [x - w / 2 - 0.05, h - 0.07, z + d / 2 + 0.05],
      shade(straw, 0.5)
    )
    // Kalenica w koźliny i czarna dziura po dymie
    for (let i = 0; i < 4; i++) {
      const px = x - 0.18 + i * 0.12
      for (const m of [-1, 1]) beam(one, [px, h + 0.6, z - m * 0.03], [px, h + 0.44, z + m * 0.1], 0.018, 0.018, '#7a6448')
    }
    one.box(x + 0.27, h + 0.33, z, 0.05, 0.07, 0.09, '#2b2622')
    s.add(krzywo(one, 0.04, v + 3))
    // Żuraw nad studnią widać z drugiego końca wsi
    const [wx, wz] = [0.4, 0.28]
    s.cylinder(wx, 0, wz, 0.07, 0.11, '#9a9388', {sides: 7, top: '#2f4a5c'})
    beam(s, [0.42, 0, -0.02], [0.42, 0.52, -0.02], 0.03, 0.03, '#6f5a42', {caps: true})
    beam(s, [0.44, 0.36, -0.36], [0.4, 0.68, 0.3], 0.02, 0.02, '#8a7050', {caps: true})
    s.box(0.44, 0.3, -0.36, 0.06, 0.07, 0.06, '#8d877e', {bottom: true})
    stick(s, [0.4, 0.67, 0.3], [0.4, 0.2, 0.28], 0.005, '#c9b78f')
    s.box(0.4, 0.14, 0.28, 0.045, 0.06, 0.045, '#8a5a38', {taper: 1.2, bottom: true})
    if (v !== 2) {
      // Słoneczniki rosną same i nic nie chcą
      for (let i = 0; i < 4; i++) {
        const px = -0.44 + i * 0.075
        const sh = 0.32 + (i % 3) * 0.05
        s.as({sway: 0.3, season: 'kwiat'}, q =>
          q
            .box(px, 0, 0.3, 0.014, sh, 0.014, '#5f8a3a')
            .box(px, sh - 0.02, 0.315, 0.075, 0.075, 0.02, '#f0b92a')
            .box(px, sh, 0.327, 0.035, 0.035, 0.012, '#5a3a22')
        )
      }
    } else szczapy(s, -0.36, 0.28, 0.22)
    fence(s, -0.49, 0.485, 0.02, 0.485, 'sztachety', '#93806a', 0.15)
    kura(s, 0.1, 0.36, 0.6, '#ece6da')
    kura(s, 0.2, 0.42, 2.4)
    shine(s, 0, 0.3, 0.6, '#ff9a4a', 0.45)
  },
  true
)

/** Ziemianka: połowa domu jest pod ziemią, a druga połowa to trawnik */
export const ziemianka = odmiany(
  2,
  (s, v, random) => {
    dzialka(s, v)
    placek(s, 0, 0.32, 0.24, BLOTO, v + 51)
    // Kopiec: półkole z przodu ucięte drewnianą ścianą
    s.as({season: 'trawa'}, q => {
      const ring = (k: number, y: number): {plan: readonly (readonly [number, number])[]; y: number} => ({
        plan: Array.from({length: 10}, (_, i) => {
          const a = -Math.PI / 2 - Math.PI / 10 + (i / 10) * Math.PI * 2
          return [Math.cos(a) * 0.45 * k, -0.14 - Math.min(Math.sin(a) * 0.36 * k, 0.3) + (Math.sin(a) < -0.8 ? -0.09 * k : 0)] as const
        }),
        y
      })
      bryla(q, [ring(1, 0), ring(0.93, 0.18), ring(0.74, 0.36), ring(0.42, 0.47), ring(0.12, 0.5)], (i, k) =>
        nth(['#6f9440', '#7da447', '#88b04d', '#92b955', '#92b955'], i + (k % 2))
      )
    })
    const f = wallOf(0, 0.12, 0.46, 0.1, 0)
    s.box(0, 0, 0.12, 0.5, 0.44, 0.1, '#7d6148', {top: '#6a5140'})
    for (let i = 0; i < 6; i++) slab(s, f, 0, 0.01 + i * 0.072, 0.54, 0.06, 0.02, shade('#8c6f50', 0.9 + (i % 3) * 0.08), {bottom: false})
    slab(s, f, 0, 0, 0.24, 0.42, 0.03, '#5a4636', {bottom: false})
    door(s, {...f, z: f.z + 0.03}, 0, nth(['#6f8f5a', '#a8653f'], v), {wide: 0.17, h: 0.38, step: false, pane: false})
    for (const a of [-0.19, 0.19]) pane(s, {...f, z: f.z + 0.02}, a, 0.17, 0.08, 0.1, random, {frame: '#d9cfb8', lit: 1})
    beam(s, [-0.33, 0.43, 0.16], [0.33, 0.47, 0.16], 0.09, 0.05, '#6f5a42', {caps: true})
    for (const m of [-1, 1]) beam(s, [m * 0.29, 0, 0.21], [m * 0.27, 0.44, 0.17], 0.04, 0.04, '#6f5a42', {caps: true})
    rura(s, v ? -0.18 : 0.16, 0.42, -0.2, 0.22)
    if (v) kepa(s, 0.2, 0.36, -0.22, 0.08, 4)
    else koza(s, -0.12, 0.46, -0.18, 2.4)
    // Grzyby rosną tuż przy drzwiach, więc do sklepu daleko nie jest
    for (const [x, z, r] of [
      [0.37, 0.26, 0.045],
      [0.43, 0.32, 0.03],
      [-0.4, 0.3, 0.036]
    ] as const) {
      s.box(x, 0, z, r * 0.7, r * 1.6, r * 0.7, '#efe6d2')
      s.lathe(
        x,
        r * 1.4,
        z,
        [
          [0, 0],
          [r * 1.3, 0],
          [0, r * 1.2]
        ],
        v ? '#a8653f' : '#cf4a35',
        6
      )
    }
    szczapy(s, -0.36, 0.4, 0.2)
    s.box(0.32, 0, 0.4, 0.17, 0.08, 0.06, '#a8885c')
    for (let i = 0; i < 3; i++) s.as({season: 'odsniezany'}, q => q.box(0, 0, 0.24 + i * 0.09, 0.2, 0.014, 0.07, '#a59a8a'))
    shine(s, 0, 0.32, 0.7, '#ffb765', 0.5)
  },
  true
)

/** Barakowóz: ekipa pojechała, koła zostały, fajrant trwa */
export const barakowoz = odmiany(
  4,
  (s, v, random) => {
    dzialka(s, v + 1)
    placek(s, 0, 0.18, 0.4, '#a8946c', v + 61)
    const c = nth(['#4f86a8', '#c98a3a', '#6f9a6a', '#b5604a'], v)
    const [x, z, w, d, y, h] = [-0.02, -0.12, 0.8, 0.38, 0.12, 0.42]
    shell(s, x, y, z, w, h, d, c)
    s.quad([x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], '#3a3b42')
    for (const [i, q] of boki(x, z, w, d, y).entries()) {
      const wide = i % 2 ? d : w
      for (let k = 1; k < 5; k++) plate(s, q, 0, k * 0.08, wide, 0.01, shade(c, 0.8), 0.003)
      plate(s, q, 0, 0, wide, 0.05, shade(c, 0.62), 0.004)
    }
    // Dach beczkowaty z łatami
    const arc = (t: number): Vec => [0, y + h + Math.sin(t * Math.PI) * 0.12, z + d / 2 + 0.03 - t * (d + 0.06)]
    for (let i = 0; i < 5; i++) {
      const [a, b] = [arc(i / 5), arc((i + 1) / 5)]
      const [l, r] = [x - w / 2 - 0.03, x + w / 2 + 0.03]
      s.quad([l, a[1], a[2]], [r, a[1], a[2]], [r, b[1], b[2]], [l, b[1], b[2]], shade('#a9adb0', 0.86 + i * 0.05))
      s.tri([r, a[1], a[2]], [r, y + h, z], [r, b[1], b[2]], shade(c, 0.85)).tri(
        [l, y + h, z],
        [l, a[1], a[2]],
        [l, b[1], b[2]],
        shade(c, 0.85)
      )
    }
    const [f, r] = boki(x, z, w, d, y)
    door(s, f, 0.2, shade(c, 0.72), {wide: 0.17, h: 0.36, step: false})
    panes(s, f, [-0.23, -0.02], [0.15], 0.14, 0.15, random, {frame: '#e9e2cf', lit: 0.9})
    for (const a of [-0.23, -0.02]) for (const m of [-0.045, 0, 0.045]) plate(s, f, a + m, 0.15, 0.007, 0.15, T.stal, 0.022)
    pane(s, r, 0, 0.16, 0.14, 0.14, random, {frame: '#e9e2cf'})
    schodki(s, wallOf(x, z, w, d, 0), 0.2, 0.2, 0.12, 2, '#8a7560')
    // Cztery koła, każde z innej bajki
    for (const px of [-0.24, 0.24])
      for (const m of [-1, 1]) {
        s.barrel(x + px, 0.075, z + m * (d / 2 - 0.02), 0.075, 0.05, '#2f3036', {along: 'z', sides: 9, cap: '#8f949a'})
      }
    beam(s, [x - w / 2, 0.1, z], [-0.49, 0.03, z + 0.02], 0.03, 0.03, T.stal)
    rura(s, x - 0.28, y + h + 0.05, z - 0.06, 0.2)
    // Butla, kask na kiju i pachołek służbowy
    s.cylinder(0.43, 0, 0.12, 0.04, 0.14, '#d3742a', {sides: 7, r2: 0.034})
    s.box(-0.36, 0, 0.36, 0.075, 0.014, 0.075, '#e5822c').cylinder(-0.36, 0.014, 0.36, 0.028, 0.1, '#e5822c', {sides: 6, r2: 0.008})
    s.box(-0.36, 0.05, 0.36, 0.045, 0.02, 0.045, T.biel, {taper: 0.8})
    if (v % 2) figure(s, 0.36, 0.34, 0.33, '#e5822c', {hair: '#5a3f2c'})
    else {
      slupek(s, 0.4, 0.42, 0.36)
      sznur(s, [0.4, 0.35, 0.42], [0.36, 0.42, 0.07], v, 4)
    }
    szczapy(s, -0.1, 0.38, 0.18)
    shine(s, 0.1, 0.25, 0.7, '#ffc27a', 0.5)
  },
  true
)

/** Namiot z plandeki: najtańszy adres w okolicy */
export const namiot = odmiany(
  4,
  (s, v) => {
    dzialka(s, v)
    placek(s, 0.05, 0.24, 0.34, BLOTO, v + 71)
    const c = nth(['#3f7fb0', '#6f8f4a', '#c9793a', '#8a8f96'], v)
    const [n, f] = [-0.4, 0.1]
    const w = 0.34
    const top = (z: number): number => 0.5 - 0.05 * Math.sin(((z - n) / (f - n)) * Math.PI)
    const at = (m: number, k: number, z: number): Vec => [m * w * k - 0.06, top(z) * (1 - k) ** 1.15, z]
    const steps = [n, (n + f) / 2, f]
    for (const m of [1, -1]) {
      for (let i = 0; i < 2; i++) {
        for (const [k0, k1] of [
          [0, 0.45],
          [0.45, 1]
        ] as const) {
          const [a, b, e, g] = [at(m, k1, steps[i + 1]!), at(m, k1, steps[i]!), at(m, k0, steps[i]!), at(m, k0, steps[i + 1]!)]
          const paint = shade(c, 0.9 + ((i + (k0 ? 1 : 0)) % 3) * 0.08)
          if (m > 0) s.quad(a, b, e, g, paint).quad(b, a, g, e, shade(c, 0.5))
          else s.quad(b, a, g, e, paint).quad(a, b, e, g, shade(c, 0.5))
        }
      }
    }
    s.tri(at(1, 1, n), at(-1, 1, n), at(1, 0, n), shade(c, 0.8)).tri(at(-1, 1, n), at(1, 1, n), at(1, 0, n), shade(c, 0.4))
    // Poła odchylona: w środku koc i latarka
    s.tri(at(-1, 1, f), [at(-1, 0.55, f)[0], 0, f + 0.02], at(1, 0, f), shade(c, 1.1)).tri(
      [at(-1, 0.55, f)[0], 0, f + 0.02],
      at(-1, 1, f),
      at(1, 0, f),
      shade(c, 0.6)
    )
    s.as({season: 'czysty'}, q => {
      // Sucha podłoga: śnieg został na dachu
      const [a, b, e, g] = [at(-1, 0.97, f), at(1, 0.97, f), at(1, 0.97, n), at(-1, 0.97, n)].map(([x, , z]): Vec => [x, 0.018, z]) as [
        Vec,
        Vec,
        Vec,
        Vec
      ]
      q.quad(a, b, e, g, '#8f8467')
      q.box(0.02, 0.01, -0.12, 0.22, 0.04, 0.36, '#b5604a', {top: '#c9785c'}).box(0.02, 0.05, -0.26, 0.17, 0.03, 0.08, '#e9e2cf')
    })
    neon(s, q => q.box(0.16, 0.0, 0.03, 0.03, 0.05, 0.03, '#ffd27a'), 0.8)
    for (const z of [n, f]) beam(s, [-0.06, 0, z], [-0.06, 0.56, z], 0.018, 0.018, '#8a7050', {caps: true})
    for (const [x, z] of [
      [0.3, -0.4],
      [0.32, -0.02],
      [-0.42, -0.36],
      [-0.42, 0.04]
    ] as const)
      s.ico(x, 0.02, z, 0.035, ['#9a938a', '#8a847c'], {squash: 0.7, seed: Math.round(x * 30 + z * 7)})
    // Łata z taśmy i reklamówka
    const patchAt = (k: number, z: number): Vec => {
      const p = at(1, k, z)
      return [p[0] + 0.006, p[1] + 0.006, z]
    }
    s.quad(patchAt(0.8, -0.08), patchAt(0.8, -0.22), patchAt(0.5, -0.22), patchAt(0.5, -0.08), '#c3c7c9')
    // Ognisko z garnkiem
    const [ox, oz] = [0.2, 0.3]
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      s.box(ox + Math.cos(a) * 0.075, 0, oz + Math.sin(a) * 0.075, 0.035, 0.028, 0.035, '#8d877e', {taper: 0.7})
    }
    ogien(
      s,
      q =>
        q.lathe(
          ox,
          0.005,
          oz,
          [
            [0.04, 0],
            [0.028, 0.045],
            [0, 0.11]
          ],
          ['#ff8a2a', '#ffc24a'],
          5
        ),
      0.8
    )
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4
      stick(s, [ox + Math.cos(a) * 0.1, 0, oz + Math.sin(a) * 0.1], [ox, 0.27, oz], 0.007, '#6f5a42')
    }
    s.cylinder(ox, 0.13, oz, 0.035, 0.045, '#3a3b42', {sides: 7, r2: 0.04})
    s.box(-0.18, 0, 0.34, 0.2, 0.06, 0.06, '#8a7050', {top: '#a88a64'})
    if (v % 2) figure(s, -0.18, 0.33, 0.31, '#7a6f9a', {y: 0.03, hair: '#cfd0cc'})
    else beczka(s, -0.38, 0.28, '#a05a3a', 0.15)
    slupek(s, 0.44, 0.42, 0.36)
    sznur(s, [0.44, 0.34, 0.42], [0.44, 0.34, -0.1], v + 5, 4)
    slupek(s, 0.44, -0.1, 0.36)
    shine(s, ox, oz, 0.9, OGIEN, 0.8)
  },
  true
)

/** Drewniana chałupa: malowana w kwiaty, żeby komornik się wzruszył */
export const chalupa = odmiany(
  3,
  (s, v, random) => {
    dzialka(s, v + 2)
    const [x, z, w, d, h] = [0, -0.14, 0.8, 0.5, 0.44]
    const wood = nth(['#6f9ab8', '#efe6d2', '#8a6444'], v)
    const trim = nth([T.biel, '#4f7fa8', '#efe6d2'], v)
    const roof = nth(['#7a6a58', '#8a7a64', '#9c5b40'], v)
    s.box(x, 0, z, w + 0.04, 0.07, d + 0.04, '#97918a')
    shell(s, x, 0.07, z, w, h, d, wood)
    for (const [i, q] of boki(x, z, w, d, 0.07).entries()) {
      const wide = i % 2 ? d : w
      for (let k = 1; k < 5; k++) plate(s, q, 0, k * 0.088, wide, 0.012, shade(wood, 0.84), 0.003)
      for (const m of [-1, 1]) slab(s, q, m * (wide / 2 - 0.018), 0, 0.045, h, 0.016, trim, {bottom: false})
    }
    gableRoof(s, x, h + 0.07, z, w, 0.36, d, roof, {wall: shade(wood, 1.05), eave: 0.1, verge: 0.07})
    const [f, r, b, l] = boki(x, z, w, d, 0.07)
    door(s, f, 0, nth(['#c9574b', '#3f6f5a', '#c98a3a'], v), {wide: 0.18, h: 0.4, step: false, frame: trim, lamp: true})
    panes(s, f, [-0.25, 0.25], [0.13], 0.14, 0.16, random, {
      frame: trim,
      shutters: nth(['#c9574b', '#3f6f5a', trim], v),
      bars: [1, 1],
      flowers: true,
      lit: 0.9
    })
    for (const q of [r, l]) {
      pane(s, q, 0, 0.13, 0.14, 0.16, random, {frame: trim, bars: [1, 1]})
      pane(s, q, 0, 0.47, 0.1, 0.1, random, {frame: trim})
    }
    panes(s, b, [-0.2, 0.2], [0.13], 0.13, 0.15, random, {frame: trim})
    // Kwiaty malowane na deskach, każdy inny, bo babcia miała tylko jeden pędzel
    if (v < 2)
      s.as({season: 'czysty'}, q => {
        for (const [side, list] of [
          [f, [-0.37, -0.12, 0.12, 0.37]],
          [r, [-0.16, 0.16]],
          [l, [-0.16, 0.16]]
        ] as const)
          for (const [i, a] of list.entries()) {
            plate(q, side, a, 0.06, 0.008, 0.12, '#4f8a4a', 0.008)
            for (const [da, dy] of [
              [0, 0.022],
              [0.022, 0],
              [0, -0.022],
              [-0.022, 0]
            ] as const)
              plate(q, side, a + da, 0.19 + dy - 0.011, 0.022, 0.022, nth(['#d8453a', '#e98fa8', '#f0bf2a'], i + v), 0.009)
            plate(q, side, a, 0.179, 0.02, 0.022, '#f0bf2a', 0.011)
          }
      })
    s.box(x + 0.18, h + 0.2, z - 0.06, 0.1, 0.36, 0.09, '#c9c0b0').box(x + 0.18, h + 0.56, z - 0.06, 0.13, 0.03, 0.12, '#a59c8c', {
      bottom: true
    })
    schodki(s, wallOf(x, z, w, d, 0), 0, 0.26, 0.07, 1, '#a59c8c', 0.1)
    bench(s, -0.25, 0.2, 0)
    if (v !== 1) figure(s, -0.29, 0.2, 0.31, '#9a5f7a', {y: 0.05, hair: '#cfd0cc'})
    fence(s, -0.49, 0.485, -0.1, 0.485, 'sztachety', nth(['#cfa268', T.biel, '#a8856a'], v))
    fence(s, 0.1, 0.485, 0.49, 0.485, 'sztachety', nth(['#cfa268', T.biel, '#a8856a'], v))
    placek(s, 0, 0.36, 0.13, T.sciezka, v)
    flowers(s, 0.3, 0.41, 0.3, 0.09, v + 4)
    flowers(s, -0.3, 0.41, 0.3, 0.09, v + 7)
    kura(s, 0.36, 0.26, 4)
    if (v === 1) {
      // Bocian na kominie zameldowany na stałe
      s.cylinder(x + 0.18, h + 0.59, z - 0.06, 0.1, 0.05, '#7a6448', {sides: 7, r2: 0.12})
      s.box(x + 0.18, h + 0.64, z - 0.06, 0.012, 0.09, 0.012, '#d8453a').box(x + 0.18, h + 0.72, z - 0.06, 0.05, 0.05, 0.1, T.biel, {
        bottom: true
      })
      s.box(x + 0.18, h + 0.76, z - 0.0, 0.022, 0.08, 0.022, T.biel).box(x + 0.18, h + 0.82, z + 0.04, 0.012, 0.012, 0.07, '#d8453a', {
        bottom: true
      })
    }
    shine(s, 0, 0.3, 0.8, '#ffc27a', 0.6)
  },
  true
)

/** Domek holenderski: przyjechał na lawecie na jeden sezon, w 2004 */
export const holenderski = odmiany(
  3,
  (s, v, random) => {
    dzialka(s, v)
    const [x, z, w, d, y, h] = [0, -0.2, 0.9, 0.36, 0.08, 0.42]
    const c = nth(['#efe8d6', '#d8dfd6', '#e6d6bd'], v)
    const band = nth(['#7f9a6a', '#5f86a0', '#a8653f'], v)
    s.box(x, 0, z, w - 0.06, y, d - 0.06, '#7a7670')
    shell(s, x, y, z, w, h, d, c)
    for (const [i, q] of boki(x, z, w, d, y).entries()) {
      const wide = i % 2 ? d : w
      for (let k = 1; k < 7; k++) plate(s, q, 0, k * 0.06, wide, 0.007, shade(c, 0.86), 0.003)
      plate(s, q, 0, 0.02, wide, 0.05, band, 0.005)
    }
    gableRoof(s, x, y + h, z, w, 0.09, d, '#9a958c', {wall: c, eave: 0.03, verge: 0.03, thick: 0.02})
    const [f, r, b, l] = boki(x, z, w, d, y)
    // Wykusz z szybą na cały salon
    glass(s, q => slab(q, l, 0, 0.12, 0.26, 0.2, 0.035, T.szyba, {glow: 1}))
    door(s, f, 0.08, T.biel, {wide: 0.17, h: 0.38, step: false})
    panes(s, f, [-0.26, 0.32], [0.14], 0.2, 0.17, random, {frame: T.biel, bars: [1, 0], lit: 0.9})
    panes(s, b, [-0.25, 0.1], [0.14], 0.17, 0.15, random, {frame: T.biel})
    pane(s, r, 0, 0.14, 0.17, 0.15, random, {frame: T.biel})
    // Weranda z desek i markiza w pasy, najdroższa część domu
    s.box(0, 0, 0.13, 0.74, 0.07, 0.28, '#a8753f', {top: '#c79a64'})
    schodki(s, wallOf(0, 0.13, 0.74, 0.28, 0), 0.08, 0.2, 0.05, 1, '#a8753f')
    for (const px of [-0.34, 0.34]) s.box(px, 0.07, 0.25, 0.022, 0.36, 0.022, T.biel)
    for (let i = 0; i < 6; i++) {
      const [a, e] = [-0.38 + i * 0.127, -0.38 + (i + 1) * 0.127]
      const p = i % 2 ? T.biel : band
      s.quad([a, 0.43, 0.29], [e, 0.43, 0.29], [e, 0.5, z + d / 2], [a, 0.5, z + d / 2], p)
      s.quad([a, 0.49, z + d / 2], [e, 0.49, z + d / 2], [e, 0.42, 0.29], [a, 0.42, 0.29], shade(p, 0.6))
      s.quad([a, 0.39, 0.29], [e, 0.39, 0.29], [e, 0.43, 0.29], [a, 0.43, 0.29], shade(p, 0.93))
    }
    fence(s, -0.36, 0.26, -0.05, 0.26, 'prety', T.biel, 0.16)
    fence(s, 0.21, 0.26, 0.36, 0.26, 'prety', T.biel, 0.16)
    s.box(-0.22, 0.07, 0.12, 0.09, 0.08, 0.09, '#e9e4d6').box(-0.22, 0.15, 0.08, 0.09, 0.1, 0.015, '#e9e4d6')
    dish(s, 0.36, y + h + 0.17, z, 0.075)
    // Krasnal pilnuje, flaming udaje wakacje
    const [gx, gz] = [-0.4, 0.38]
    s.box(gx, 0, gz, 0.05, 0.06, 0.04, '#3f7fa8')
      .box(gx, 0.06, gz, 0.04, 0.035, 0.035, '#f0c39a')
      .lathe(
        gx,
        0.09,
        gz,
        [
          [0.028, 0],
          [0, 0.07]
        ],
        '#d8322a',
        5
      )
    s.box(0.36, 0, 0.4, 0.008, 0.09, 0.008, '#33343c')
      .box(0.36, 0.085, 0.4, 0.07, 0.04, 0.035, '#ef8f9f', {bottom: true})
      .box(0.395, 0.11, 0.4, 0.014, 0.08, 0.014, '#ef8f9f')
      .box(0.407, 0.18, 0.4, 0.035, 0.018, 0.016, '#ef8f9f', {bottom: true})
    s.cylinder(0.47, 0, -0.06, 0.035, 0.13, '#d3742a', {sides: 7})
    flowers(s, 0.12, 0.42, 0.26, 0.08, v + 1)
    shine(s, 0, 0.25, 0.8, '#ffc98a', 0.6)
  },
  false
)

/** Chaty z papy, desek i dobrych chęci. Klucz to id z katalogu. */
export const MODELE_CHATY: Record<string, (seed: number) => Shape> = {
  papowka,
  szopadeski,
  blaszak,
  domekpalety,
  kurnachata,
  ziemianka,
  barakowoz,
  namiot,
  chalupa,
  holenderski
}
