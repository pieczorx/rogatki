import type {Random} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {kolo, lezak, reling, skrzynia, szalupa} from '../../statki/osprzet.ts'
import {
  awning,
  dish,
  door,
  figure,
  glass,
  helipad,
  hipRoof,
  neon,
  nth,
  on,
  pane,
  parasol,
  plate,
  shell,
  shine,
  sign,
  slab,
  spin,
  spire,
  spread,
  T,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../tools.ts'
import {
  armataNaKorki,
  biegun,
  BOKI,
  czajnik,
  DNO_AKW,
  flagaKsiestwa,
  flaming,
  hamak,
  KAPCIE,
  kapciuszek,
  kapec,
  kontenerek,
  kopula,
  korona,
  lawica,
  luneta,
  napisDookola,
  osmiornica,
  palacCzajnik,
  type Panstwo,
  pletwaNaWodzie,
  PLYTA,
  pochodnia,
  poklad,
  pranie,
  rafa,
  rekin,
  rybka,
  salon,
  SKOS,
  slupy,
  strzecha,
  TAU,
  tron,
  wartownik,
  WODA,
  zbiornik,
  zejscie,
  zjezdzalnia
} from './morze-goscie-czesci.ts'
import {DESKI, lampaMorska, mewa, poler, szyld} from './port-klocki.ts'

// Goście na pełnym morzu: bungalowy na palach, wieża akwarium i księstwo, które mieści się na jednej platformie.
// Front na +Z, tam dochodzi pirs. Z każdej strony jest woda, więc żaden bok nie jest tyłem.

const {PI} = Math
const Y = DESKI

// --- Hotel „Mokre Kapcie” ---

/** Podłoga bungalowu: stopień wyżej niż pomost */
const F = 0.17
type Chata = 'kwadrat' | 'okragla' | 'dluga' | 'pietro'

interface Barwy {
  deski: readonly string[]
  sloma: readonly string[]
  sciana: string
  drewno: string
}

/** Ściany z plecionki do pasa, słupki w narożnikach i belka pod dachem */
function sciany(s: Shape, x: number, z: number, w: number, d: number, h: number, b: Barwy, y = F): void {
  shell(s, x, y, z, w, h, d, b.sciana)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k, y)
    const l = k % 2 ? d : w
    plate(s, q, 0, 0, l, 0.16, shade(b.drewno, 1.12), 0.01)
    for (const a of spread(Math.round(l / 0.24), l)) plate(s, q, a, 0, 0.11, 0.155, b.drewno, 0.015)
    plate(s, q, 0, h - 0.07, l, 0.07, shade(b.drewno, 0.8), 0.012)
  }
  for (const a of [-1, 1]) for (const c of [-1, 1]) s.box(x + (a * w) / 2, y, z + (c * d) / 2, 0.06, h, 0.06, shade(b.drewno, 0.72))
}

/** Szklana ściana na taras: w środku światło, a zasłona zawsze rozsunięta w złą stronę */
function oszklenie(s: Shape, x: number, z: number, turn: number, wide: number, h: number, rama: string, zaslona: string, y = F): void {
  const q = wall(x, z, turn, y)
  plate(s, q, 0, 0.01, wide + 0.06, h + 0.03, rama, 0.022)
  glass(s, g => plate(g, q, 0, 0.03, wide, h - 0.02, '#7fb4c4', 0.026, 1))
  for (const m of [-1, 1]) s.as({season: 'czysty'}, g => plate(g, q, m * wide * 0.4, 0.03, wide * 0.2, h - 0.02, zaslona, 0.03, 0.6))
  for (const a of [-0.17, 0.17]) plate(s, q, a * wide, 0.02, 0.018, h, rama, 0.033)
}

/** Bungalow na środku swoich czterech pól: taras z drabinką na +Z, drzwi na -Z. Obraca go dopiero hotel. */
const chata = (kind: Chata, akcent: string, b: Barwy, seed: number, random: Random): Shape => {
  const s = new Shape()
  const para = nth(KAPCIE, seed)
  const maly = kapciuszek(para)
  const suszy = (x: number, y: number, z: number): void => {
    for (const m of [-0.045, 0.045]) s.add(maly, x + m, y - 0.075, z, m * 3, 0.17)
  }
  const poreczC = shade(b.drewno, 1.25)
  const opt = {step: 0.36, r: 0.011}

  if (kind === 'pietro') {
    // Domek z piętrem i zjeżdżalnią: schody są, ale nikt ich nie pamięta
    const [x, z, w] = [-0.3, -0.2, 0.96]
    poklad(s, -0.86, -0.78, 0.2, 0.92, {y: F, colors: b.deski, seed, board: 0.27})
    slupy(
      s,
      [
        [-0.76, -0.68],
        [0.1, -0.68],
        [-0.76, 0.1],
        [0.1, 0.1],
        [-0.76, 0.82],
        [0.1, 0.82]
      ],
      F - 0.03
    )
    sciany(s, x, z, w, w, 0.52, b)
    oszklenie(s, x, z + w / 2, 0, 0.62, 0.42, b.drewno, akcent)
    pane(s, wallOf(x, z, w, w, 3, F), 0, 0.2, 0.26, 0.22, random, {frame: T.biel, lit: 1, shutters: akcent})
    s.box(x, F + 0.52, z, w + 0.14, 0.05, w + 0.14, shade(b.drewno, 0.85), {bottom: true, top: nth(b.deski, 1)})
    const y2 = F + 0.57
    shell(s, x, y2, z, w - 0.16, 0.42, w - 0.16, b.sciana)
    for (const a of [-1, 1]) for (const c of [-1, 1]) s.box(x + a * 0.4, y2, z + c * 0.4, 0.05, 0.42, 0.05, shade(b.drewno, 0.72))
    oszklenie(s, x, z + 0.4, 0, 0.42, 0.34, b.drewno, akcent, y2)
    oszklenie(s, x + 0.4, z, PI / 2, 0.3, 0.34, b.drewno, akcent, y2)
    pane(s, wall(x, z - 0.4, PI, y2), 0, 0.1, 0.3, 0.2, random, {frame: T.biel, lit: 1, shutters: akcent})
    pane(s, wall(x - 0.4, z, -PI / 2, y2), 0, 0.1, 0.3, 0.2, random, {frame: T.biel, lit: 1})
    door(s, wall(x + 0.1, z - w / 2, PI, F), 0, akcent, {wide: 0.22, h: 0.42, frame: T.biel, step: false, lamp: true})
    strzecha(s, x, y2 + 0.42, z, 1.34, 0.78, 1.34, {kolory: b.sloma, seed, paski: 6, czub: akcent})
    // Balkon od frontu i rynna prosto w fale
    s.box(x, y2 - 0.05, z + 0.66, 0.9, 0.045, 0.3, nth(b.deski, 2), {bottom: true})
    for (const m of [-0.4, 0.4]) stick(s, [x + m, F, z + 0.78], [x + m, y2 - 0.05, z + 0.78], 0.018, shade(b.drewno, 0.8))
    reling(
      s,
      [
        [x - 0.43, y2, z + 0.5],
        [x - 0.43, y2, z + 0.79],
        [x + 0.43, y2, z + 0.79],
        [x + 0.43, y2, z + 0.5]
      ],
      0.15,
      T.biel,
      opt
    )
    s.box(0.24, y2 - 0.05, -0.2, 0.2, 0.045, 0.34, nth(b.deski, 2), {bottom: true})
    const [cx, cz, r] = [0.5, 0.34, 0.33]
    const tor: Vec[] = [
      [0.2, y2 + 0.02, -0.1],
      [0.165, y2 - 0.02, 0.12]
    ]
    for (let i = 0; i <= 12; i++) {
      const g = PI - (i / 12) * 2.5 * PI
      tor.push([cx + Math.cos(g) * r, y2 - 0.05 - (i / 12) * (y2 - 0.05), cz + Math.sin(g) * r])
    }
    tor.push([0.78, -0.08, 0.68], [1.0, WODA + 0.02, 0.68])
    zjezdzalnia(s, tor, 0.2, akcent)
    slupy(s, [[cx, cz]], y2 + 0.05, 0.035, T.biel, true)
    for (const [i, g] of [0.3, 2.2, 4.1].entries())
      stick(s, [cx, y2 - 0.2 - i * 0.2, cz], [cx + Math.cos(g) * r, y2 - 0.2 - i * 0.2, cz + Math.sin(g) * r], 0.012, T.biel)
    s.as({season: 'czysty'}, q => q.ico(0.99, WODA, 0.7, 0.075, ['#ffffff', '#dff4fa'], {jag: 0.3, squash: 0.5, seed}))
    reling(
      s,
      [
        [-0.82, F, 0.34],
        [-0.82, F, 0.88],
        [-0.12, F, 0.88]
      ],
      0.19,
      poreczC,
      opt
    )
    suszy(-0.56, F + 0.19, 0.905)
    zejscie(s, 0.03, 0.92, F, 0, 1)
    lezak(s, -0.42, F, 0.62, akcent, -PI / 2, 1.5)
    return s
  }

  const [w, d, h, z] =
    kind === 'dluga' ? [1.36, 0.92, 0.5, -0.24] : kind === 'okragla' ? [1.24, 1.24, 0.56, -0.16] : [1.16, 1.0, 0.56, -0.22]
  poklad(s, -0.86, -0.78, 0.86, 0.92, {y: F, colors: b.deski, seed, board: 0.27})
  slupy(
    s,
    [-0.76, 0.76].flatMap(x => [-0.68, 0.08, 0.82].map(c => [x, c] as const)),
    F - 0.03
  )
  if (kind === 'okragla') {
    const r = w / 2
    const pas = (r0: number, y0: number, y1: number, c: string): Shape =>
      s.lathe(
        0,
        F,
        z,
        [
          [r0, y0],
          [r0, y1]
        ],
        c,
        8,
        PI / 8
      )
    pas(r, 0.15, h, b.sciana)
    pas(r + 0.014, 0, 0.16, b.drewno)
    pas(r + 0.014, h - 0.07, h, shade(b.drewno, 0.8))
    const ap = r * Math.cos(PI / 8)
    for (let k = 0; k < 8; k++) {
      const g = (k / 8) * TAU
      const q = wall(Math.sin(g) * ap, z + Math.cos(g) * ap, g, F)
      const v = g + PI / 8
      s.box(Math.sin(v) * r, F, z + Math.cos(v) * r, 0.05, h, 0.05, shade(b.drewno, 0.72))
      if (k === 0) oszklenie(s, q.x, q.z, 0, 0.38, 0.44, b.drewno, akcent)
      else if (k === 4) door(s, q, 0, akcent, {wide: 0.22, h: 0.42, frame: T.biel, step: false, lamp: true})
      else if (k % 2 === 0) pane(s, q, 0, 0.21, 0.26, 0.24, random, {frame: T.biel, lit: 1, bars: [1, 1]})
      else pane(s, q, 0, 0.21, 0.22, 0.24, random, {frame: akcent, lit: 0.8, flowers: k === 7})
    }
    strzecha(s, 0, F + h, z, 1.72, 1.02, 1.72, {okragla: true, kolory: b.sloma, seed, paski: 8, czub: akcent})
  } else {
    sciany(s, 0, z, w, d, h, b)
    oszklenie(s, 0, z + d / 2, 0, w * 0.6, h - 0.1, b.drewno, akcent)
    door(s, wall(0, z - d / 2, PI, F), 0, akcent, {wide: 0.24, h: 0.42, frame: T.biel, step: false, lamp: true})
    for (const a of [-0.4, 0.4]) pane(s, wall(0, z - d / 2, PI, F), a, 0.21, 0.2, 0.2, random, {frame: T.biel, lit: 1, bars: [1, 0]})
    for (const k of [1, 3] as const)
      pane(s, wallOf(0, z, w, d, k, F), 0, 0.2, 0.34, 0.22, random, {frame: T.biel, lit: 1, shutters: akcent, flowers: kind === 'dluga'})
    if (kind === 'dluga') {
      strzecha(s, 0, F + h, z + 0.02, 1.78, 0.74, 1.4, {ridge: 0.7, kolory: b.sloma, seed})
      // Lukarna: okienko, przez które widać tylko sufit
      s.box(0, F + h + 0.2, z + 0.42, 0.34, 0.24, 0.3, b.sciana)
      pane(s, wall(0, z + 0.57, 0, F + h + 0.2), 0, 0.04, 0.2, 0.15, random, {frame: akcent, lit: 1, bars: [1, 0]})
      strzecha(s, 0, F + h + 0.42, z + 0.4, 0.52, 0.2, 0.52, {kolory: b.sloma, seed: seed + 3, paski: 2, warstwy: 1, czub: akcent})
    } else strzecha(s, 0, F + h, z, 1.66, 1.0, 1.5, {kolory: b.sloma, seed, czub: akcent})
  }
  // Taras: poręcz z kapciami, hamak nad wodą i drabinka
  reling(
    s,
    [
      [0.82, F, 0.36],
      [0.82, F, 0.88],
      [0.18, F, 0.88]
    ],
    0.19,
    poreczC,
    opt
  )

  zejscie(s, 0.04, 0.92, F, 0, 1)
  suszy(0.52, F + 0.19, 0.905)
  for (const [x, c] of [
    [-0.82, 0.18],
    [-0.24, 0.9]
  ] as const)
    neon(
      s.box(x, F, c, 0.04, 0.46, 0.04, shade(b.drewno, 0.8)),
      q => q.box(x, F + 0.46, c, 0.075, 0.1, 0.075, '#ffd08a', {taper: 0.7}),
      0.8
    )
  hamak(s, [-0.82, F + 0.42, 0.18], [-0.24, F + 0.42, 0.9], 0.34, 0.2, [akcent, T.biel])
  lezak(s, 0.5, F, 0.6, akcent, -PI / 2, 1.5)
  return s
}

const hotelPale = variants(3, (v, random) => {
  const s = new Shape()
  const b: Barwy = nth(
    [
      {
        deski: ['#b98e5c', '#a97d4e', '#c49a68', '#9f7950'],
        sloma: ['#c2a264', '#b39155', '#cfb277', '#a5834a'],
        sciana: '#f1e8d4',
        drewno: '#a06f42'
      },
      {
        deski: ['#a3958a', '#93867c', '#b0a298', '#877b72'],
        sloma: ['#9c8768', '#8c7759', '#aa967a', '#7d6a4f'],
        sciana: '#dcebe6',
        drewno: '#7f6650'
      },
      {
        deski: ['#c9a171', '#b98f60', '#d5b083', '#ad8455'],
        sloma: ['#d4c08c', '#c6b07a', '#decd9f', '#b8a06a'],
        sciana: '#f6dfc8',
        drewno: '#8a5a3a'
      }
    ] as const,
    v
  )
  const akcenty = nth(
    [
      ['#2fa8a0', '#e0654f', '#e8b23a', '#3f7fb5'],
      ['#e59a3a', '#3f8fb5', '#c9577a', '#3f9f7f'],
      ['#3f7fb5', '#2f9f8f', '#d8553f', '#e0a52e']
    ] as const,
    v
  )
  const rzad = nth(
    [
      ['kwadrat', 'pietro', 'dluga', 'okragla'],
      ['okragla', 'dluga', 'pietro', 'kwadrat'],
      ['pietro', 'okragla', 'kwadrat', 'dluga']
    ] as const,
    v
  )
  // Cztery bungalowy jak skrzydła wiatraczka: każdy ma taras od morza, a drzwi od pomostu
  for (const [i, [x, z, turn]] of (
    [
      [-1.5, 1.5, 0],
      [1.5, 1.5, PI / 2],
      [1.5, -1.5, PI],
      [-1.5, -1.5, -PI / 2]
    ] as const
  ).entries()) {
    s.add(chata(rzad[i]!, akcenty[i]!, b, v * 4 + i + 1, random), x, 0, z, turn)
    // Kładka od drzwi do pomostu
    const [dx, dz] = [-Math.sin(turn), -Math.cos(turn)]
    const bok = rzad[i] === 'pietro' ? -0.2 : 0
    const [kx, kz] = [x + dx * 0.89 - dz * bok, z + dz * 0.89 + dx * bok]
    s.box(kx, 0.06, kz, dx ? 0.24 : 0.5, 0.045, dx ? 0.5 : 0.24, nth(b.deski, 2), {bottom: true})
    shine(s, x - dx * 0.9, z - dz * 0.9, 1.3, '#6fe0e8', 0.7)
  }
  // Pomosty na krzyż, a na środku szklana podłoga: morze widać także przez nią
  for (const m of [1, -1]) {
    const [z0, z1] = m > 0 ? [0.5, 2.5] : [-2.5, -0.5]
    poklad(s, -0.5, z0, 0.5, z1, {colors: b.deski, seed: 31 + m, board: 0.28})
    poklad(s, z0, -0.5, z1, 0.5, {along: 'x', colors: b.deski, seed: 41 + m, board: 0.28})
  }
  slupy(
    s,
    [-2.4, -1.45, 1.45, 2.4].flatMap(u => [-0.42, 0.42].flatMap(k => [[u, k] as const, [k, u] as const])),
    Y - 0.04
  )
  for (const m of [1, -1])
    s.box(0, Y - 0.09, 0.45 * m, 1, 0.09, 0.1, nth(b.deski, 0), {bottom: true}).box(
      0.45 * m,
      Y - 0.09,
      0,
      0.1,
      0.09,
      0.8,
      nth(b.deski, 1),
      {bottom: true}
    )
  const dno = WODA + 0.05
  neon(
    s,
    q => {
      q.quad([-0.4, dno, 0.4], [0.4, dno, 0.4], [0.4, dno, -0.4], [-0.4, dno, -0.4], '#2aa7bd')
      for (const k of [0, 1, 2, 3]) {
        const [c, e] = [Math.cos((k * PI) / 2), Math.sin((k * PI) / 2)]
        const at = (a: number, y: number): Vec => [c * 0.394 + e * a, y, -e * 0.394 + c * a]
        q.quad(at(-0.4, dno), at(0.4, dno), at(0.4, Y - 0.01), at(-0.4, Y - 0.01), '#4cc4d4')
      }
    },
    0.3
  )
  for (const [i, [x, z, g]] of (
    [
      [-0.16, 0.14, 0.5],
      [0.14, -0.14, 2.4]
    ] as const
  ).entries())
    s.add(rybka(nth(['#ffa52e', '#ffe06a', '#ff7a5a'], i), '#fff3d6'), x, dno + 0.07, z, g, 0.2)
  for (const k of [-0.13, 0.13]) s.box(k, Y - 0.022, 0, 0.022, 0.022, 0.8, T.biel).box(0, Y - 0.022, k, 0.8, 0.02, 0.022, T.biel)
  shine(s, 0, 0, 1.2, '#7fe6ee', 0.8)

  // Brama z parą kapci, które schną od otwarcia hotelu
  const akcent = akcenty[0]!
  const wielki = kapec(nth(KAPCIE, v))
  for (const x of [-0.46, 0.46]) {
    s.cylinder(x, Y - 0.04, 2.32, 0.045, 1.02, b.drewno, {sides: 6, top: shade(b.drewno, 1.3)})
  }
  s.box(0, 0.9, 2.32, 1.16, 0.06, 0.08, shade(b.drewno, 0.85), {bottom: true})
  szyld(s, 0, 2.36, 'MOKRE KAPCIE', 0, 1.06, 0.11, shade(akcent, 0.62), '#fff4d6', {deep: 0.03, pad: 0.035, neon: 0.9, wide: 1.2})
  sign(s, wall(0, 2.36, PI), 'WRACAJ SUCHY', 0, 1.06, 0.1, shade(akcent, 0.62), '#fff4d6', {deep: 0.02, pad: 0.038, neon: 0.9, wide: 1.18})
  for (const m of [1, -1]) {
    s.add(turned(wielki, 0.72, 0, 0.05 * m), 0.215 * m, 1.53, 2.08, 0.1 * m, 0.88)
    stick(s, [0.215 * m, 0.92, 2.3], [0.215 * m, 1.72, 1.86], 0.02, shade(b.drewno, 0.8))
  }
  // Kałuża pod bramą: z kapci kapie od sezonu
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    for (const [x, z, r] of [
      [-0.2, 2.24, 0.09],
      [0.17, 2.18, 0.13]
    ] as const)
      q.cylinder(x, Y + 0.003, z, r, 0.004, '#8cc0cf', {sides: 7, r2: r * 0.9})
  })
  // Sznury z kapciami gości wzdłuż pomostu
  for (const x of [-0.47, 0.47]) {
    s.cylinder(x, Y - 0.04, 1.14, 0.03, 0.56, b.drewno, {sides: 5, top: T.biel})
    const [p, q] = [[x, 0.5, 2.3] as const, [x, 0.5, 1.14] as const]
    stick(s, p, [x, 0.46, 1.72], 0.007, '#e8dcc0')
    stick(s, [x, 0.46, 1.72], q, 0.007, '#e8dcc0')
    for (const [i, z] of [1.96, 1.5].entries()) {
      const k = kapciuszek(nth(KAPCIE, i + v + (x > 0 ? 1 : 0)))
      for (const m of [-0.05, 0.05]) s.add(k, x, 0.38, z + m, (x > 0 ? 1 : -1) * (PI / 2) + m, 0.18)
    }
  }
  for (const [x, z] of [
    [-0.45, 0.62],
    [0.45, 0.62],
    [-0.45, -2.38],
    [0.45, -2.38],
    [-2.38, 0.45],
    [2.38, -0.45]
  ] as const) {
    pochodnia(s, x, z)
    shine(s, x, z, 1, '#ff9a4a', 0.6)
  }
  const plywa = flaming(nth(['#f58aa8', '#f2c230', '#f58aa8'], v), nth(['#3f7fb5', '#c9577a', '#2fa8a0'], v))
  s.add(plywa, nth([-2.25, -2.28, 2.25], v), WODA, nth([0.72, -0.7, -0.72], v), nth([-0.5, 0.6, 2.6], v), 0.9)
  figure(s, -0.33, 0.92, 0.33, T.biel, {y: Y, hair: '#33343c'})
  s.box(-0.33, Y + 0.24, 1.0, 0.13, 0.012, 0.09, '#dfe3e6').box(-0.35, Y + 0.25, 1.0, 0.03, 0.05, 0.03, '#f0bf2a')
  figure(s, 1.3, 0.3, 0.32, akcenty[1]!, {y: Y, hair: '#e0b050'})
  mewa(s, 0.46, 0.62, 1.14, random() * 6)
  return s
})

// --- Akwarium „Kto Kogo Ogląda” ---

const akwariumMorskie = variants(3, (v, random) => {
  const s = new Shape()
  const ludzie = v === 1
  const [akcent, jasny, mur, zloto] = nth(
    [
      ['#1f4f86', '#35b6c4', '#f4f1e8', '#e0a92e'],
      ['#b8443a', '#f0a53c', '#f6ead2', '#e8d9b4'],
      ['#1f7f78', '#f0bf2a', '#eef2ec', '#f4f1e8']
    ] as const,
    v
  )
  const deski = nth(
    [
      ['#e6dcc6', '#d9cdb4', '#efe6d2', '#cdc0a6'],
      ['#c9a171', '#b98f60', '#d5b083', '#ad8455'],
      ['#d8cdbb', '#cabda9', '#e2d8c8', '#beb09b']
    ] as const,
    v
  )
  // Pokład dookoła, a między nim a wieżą fosa, w której ktoś pływa
  for (const m of [1, -1]) {
    poklad(s, -2.5, m > 0 ? 1.5 : -2.5, 2.5, m > 0 ? 2.5 : -1.5, {along: 'x', colors: deski, seed: 51 + m, board: 0.3, spod: '#6b6357'})
    poklad(s, m > 0 ? 1.5 : -2.5, -1.5, m > 0 ? 2.5 : -1.5, 1.5, {colors: deski, seed: 54 + m, board: 0.3, spod: '#6b6357'})
    s.box(0, Y - 0.06, 1.5 * m, 3.05, 0.075, 0.05, akcent, {bottom: true}).box(1.5 * m, Y - 0.06, 0, 0.05, 0.075, 2.95, akcent, {
      bottom: true
    })
  }
  slupy(
    s,
    [1, -1].flatMap(m => [-2.4, -0.8, 0.8].flatMap(u => [[u * m, 2.4 * m] as const, [2.4 * m, -u * m] as const])),
    Y - 0.04,
    0.055,
    '#8a8478'
  )
  slupy(
    s,
    [-1.6, 1.6].flatMap(x => [-1.6, 1.6].map(z => [x, z] as const)),
    Y - 0.04,
    0.055,
    '#8a8478'
  )
  const por: Vec[][] = [
    [
      [-0.62, Y, 2.44],
      [-2.44, Y, 2.44],
      [-2.44, Y, -2.44],
      [0, Y, -2.44]
    ],
    [
      [0.62, Y, 2.44],
      [2.44, Y, 2.44],
      [2.44, Y, -2.44],
      [0, Y, -2.44]
    ]
  ]
  for (const p of por) reling(s, p, 0.22, T.biel, {step: 0.62, r: 0.013})
  for (const x of [-2.4, 2.4])
    for (const z of [-2.4, 2.4]) {
      s.box(x, Y, z, 0.07, 0.06, 0.07, akcent).box(x, Y + 0.06, z, 0.032, 0.9, 0.032, T.biel)
      neon(s, q => q.ico(x, Y + 1.0, z, 0.062, '#fff1c8'))
      shine(s, x, z, 1.4, '#ffe2ac', 0.8)
    }

  // Szklana rura w głąb, cokół z bulajami i zbiornik
  neon(
    s,
    q =>
      q.lathe(
        0,
        0,
        0,
        [
          [1.04, -0.95],
          [1.04, 0.13]
        ],
        '#2c9cc0',
        BOKI,
        SKOS
      ),
    0.3
  )
  const slupek = (i: number, r: number, y0: number, y1: number, gruby: number): Shape =>
    stick(s, biegun((i / BOKI) * TAU + SKOS, r, y0), biegun((i / BOKI) * TAU + SKOS, r, y1), gruby, mur)
  for (let i = 0; i < BOKI; i += 2) slupek(i, 1.05, -0.95, 0.13, 0.03)
  s.lathe(
    0,
    0,
    0,
    [
      [1.03, 0.1],
      [1.27, 0.15],
      [1.27, 0.24],
      [1.19, 0.26],
      [1.19, 0.66],
      [1.29, 0.7],
      [1.29, DNO_AKW],
      [1.18, DNO_AKW + 0.01]
    ],
    [shade(mur, 0.7), akcent, shade(akcent, 1.3), mur, shade(mur, 0.9), akcent, shade(akcent, 1.25)],
    BOKI,
    SKOS
  )
  for (let i = 2; i < BOKI - 1; i++) {
    const g = (i / BOKI) * TAU
    const w = wall(Math.sin(g) * 1.15, Math.cos(g) * 1.15, g)
    if (i === 6 || i === 3 || i === 9) {
      if (i === 6) sign(s, w, 'RYBY GRATIS', 0, 0.53, 0.045, akcent, '#fff4d6', {deep: 0.015, pad: 0.016, neon: 0.8, wide: 0.52})
      plate(s, w, 0, 0.27, 0.3, 0.17, zloto, 0.008)
      glass(s, q => plate(q, w, 0, 0.285, 0.26, 0.14, '#4fb8d0', 0.012, 1))
      continue
    }
    const bulaj = (r: number, out: number, c: string, glow: number): void => {
      for (let k = 1; k < 7; k++) {
        const p = (j: number): Vec => on(w, Math.cos((j / 8) * TAU) * r, 0.46 + Math.sin((j / 8) * TAU) * r, out)
        s.tri(p(0), p(k), p(k + 1), c, glow)
      }
    }
    bulaj(0.13, 0.008, zloto, 0)
    s.as({gloss: 0.9, season: 'czysty'}, () => bulaj(0.095, 0.014, '#6fbfd6', 1))
  }
  if (ludzie) {
    zbiornik(s, ['#f6e2b4', '#f0d49c', '#e8c68a', '#a8714c'], ['#a8714c', '#b9814e'], '#ffe9b8', mur, 0.3)
    salon(s, random)
  } else {
    zbiornik(s, ['#aef0e8', '#55d0d2', '#22a3b4', '#147f98'], ['#4fb0ac', '#9ccfae'], '#d8fbff', mur, 0.34)
    rafa(s, v)
    const zolta = rybka('#ffb02e', '#ff7a3a', '#fff3d6')
    const rozowa = rybka('#ff7f9a', '#ffd23c', '#ff7f9a', 0.36)
    const biala = rybka('#f4f8fa', '#2f78b0', '#2b3a55')
    lawica(
      s,
      [
        ...(v ? [] : ([[rekin(), 0.62, 4.45, 1.5, 1.3]] as const)),
        [rozowa, 0.86, 2.9, 1.42, 0.42],
        [rozowa, 0.8, 0.5, 1.9, 0.38],
        [rozowa, 0.88, 6.0, 1.98, 0.38],
        [biala, 0.9, 2.5, 2.05, 0.4],
        ...(v
          ? ([
              [biala, 0.7, 0.6, 1.5, 0.5],
              [rozowa, 0.74, 1.5, 2.0, 0.5]
            ] as const)
          : [])
      ],
      34
    )
    lawica(
      s,
      Array.from({length: 8}, (_, i) => {
        const g = i * 0.33 + (i > 4 ? 2 : 0)
        return [i % 3 ? zolta : biala, 0.9 - (i % 3) * 0.1, g, 1.22 + ((i * 5) % 7) * 0.13, 0.25 + (i % 3) * 0.04] as const
      }),
      -26
    )
  }

  // Wejście dla ludzi; ryby mają swoje od dołu
  s.box(0, Y - 0.07, 1.32, 0.94, 0.86, 0.42, mur, {bottom: true})
  s.box(0, 0.76, 1.44, 1.2, 0.15, 0.62, akcent, {bottom: true, top: shade(akcent, 1.25)})
  sign(s, wall(0, 1.75, 0), ludzie ? 'WYSTAWA LUDZI' : 'WEJŚCIE DLA LUDZI', 0, 0.837, ludzie ? 0.085 : 0.07, null, '#fff4d6', {neon: 0.9})
  const front = wall(0, 1.53, 0, Y)
  plate(s, front, 0, 0, 0.74, 0.58, akcent, 0.006)
  glass(s, q => plate(q, front, 0, 0.02, 0.64, 0.52, '#8fd0dc', 0.011, 1))
  for (const a of [-0.16, 0, 0.16]) plate(s, front, a, 0.02, 0.02, 0.52, T.biel, 0.015)

  shine(s, 0, 1.9, 1.5, '#ffd9a0', 0.9)
  for (const g of [1.2, 2.6, -1.2, -2.6]) shine(s, Math.sin(g) * 1.7, Math.cos(g) * 1.7, 1.6, ludzie ? '#ffd08a' : '#5fd6f0', 0.9)

  // Korona wieży: napis dookoła, taras i kopuła
  s.lathe(
    0,
    0,
    0,
    [
      [1.16, 2.52],
      [1.4, 2.6],
      [1.4, 2.98],
      [1.34, 3.02],
      [1.34, 3.12],
      [1.29, 3.12],
      [1.29, 3.0],
      [0.9, 3.0]
    ],
    [shade(akcent, 0.7), akcent, jasny, mur, T.biel, shade(mur, 0.9), nth(deski, 1)],
    18,
    PI / 18
  )
  napisDookola(s, 'KTO KOGO OGLĄDA?', 1.408, 2.79, 0.21, '#fff4d6')
  napisDookola(s, 'KTO KOGO OGLĄDA?', 1.408, 2.79, 0.21, '#fff4d6', PI)
  for (const g of [PI / 2, -PI / 2]) {
    const q = wall(Math.sin(g) * 1.408, Math.cos(g) * 1.408, g)
    const f = rybka(jasny, '#fff4d6')
    s.add(f, ...on(q, 0, 2.79, 0.03), g, 0.34)
  }
  const y = 3.46
  s.lathe(
    0,
    0,
    0,
    [
      [0.92, 3.0],
      [0.92, 3.08]
    ],
    mur,
    BOKI,
    SKOS
  )
  s.as({gloss: 0.85, season: 'czysty', glow: 1}, q =>
    q.lathe(
      0,
      0,
      0,
      [
        [0.9, 3.08],
        [0.9, 3.38]
      ],
      '#7fc4d4',
      BOKI,
      SKOS
    )
  )
  for (let i = 0; i < BOKI; i++) slupek(i, 0.91, 3.04, 3.4, 0.026)
  s.lathe(
    0,
    0,
    0,
    [
      [0.88, 3.38],
      [1.04, 3.4],
      [1.04, y],
      [0.86, y + 0.04]
    ],
    [shade(mur, 0.7), akcent, shade(akcent, 1.3)],
    BOKI,
    SKOS
  )
  if (ludzie) osmiornica(s, y + 0.04, '#ef7a45', '#ffd9b0')
  else {
    kopula(s, y + 0.02, 0.88, '#8fdbe6', zloto)
    if (v === 2) {
      // Rekin z najwyższego piętra: chciał tylko zobaczyć, kto stoi w kolejce
      const h = y + 0.5
      s.add(turned(rekin('#7b9cb0', '#1d1d24'), 0, 0, 0.08), 0, h, 0.44, -PI / 2, 2.45)
      for (let i = 0; i < 9; i++) {
        const g = (i / 9) * TAU + 0.3
        const at = (r: number, d: number): Vec => [Math.cos(g + d) * r, h + 0.03 + Math.sin(g + d) * r, 0.66 - Math.sin(g) * 0.1]
        const [p, q] = [at(0.28, 0), at(0.44 + (i % 3) * 0.05, 0.2)]
        glass(s, k => beam(k, p, [q[0], q[1], q[2] + 0.1 + (i % 2) * 0.08], 0.17, 0.02, '#d4f8fc', {tip: 0.08}))
      }
    } else {
      // Peryskop, żeby oglądać tych, którzy oglądają
      s.as({gloss: 0.6, season: 'czysty'}, q => {
        q.tube(
          [
            [0, y + 0.8, 0],
            [0, y + 1.36, 0],
            [0, y + 1.5, 0.06],
            [0, y + 1.54, 0.2],
            [0, y + 1.54, 0.36]
          ],
          0.085,
          zloto,
          {sides: 7}
        )
        q.barrel(0, y + 1.54, 0.4, 0.14, 0.14, akcent, {along: 'z', sides: 9, cap: '#fffdf4'})
      })
      neon(s, q => q.barrel(0, y + 1.53, 0.475, 0.075, 0.01, '#35c6e0', {along: 'z', sides: 8}), 0.5)
      s.barrel(0, y + 1.52, 0.486, 0.036, 0.01, T.czern, {along: 'z', sides: 6})
    }
  }

  // Płetwy w fosie: nikt nie pytał, czy są z tego akwarium
  const pletwy = new Shape()
  for (const [i, g] of [0.4, 0.95, 3.6].entries())
    pletwaNaWodzie(pletwy, Math.cos(g) * 1.385, -Math.sin(g) * 1.385, g + PI / 2, '#5f7686', i === 2 ? 1.1 : 0.95)
  spin(s, {shape: pletwy, x: 0, y: 0, z: 0, axis: 'y', spins: 44})

  // Kasa w narożniku fosy i kolejka, w której stoi też pingwin
  s.box(1.26, WODA - 0.1, 1.26, 0.44, 0.9, 0.44, mur).box(1.26, 0.68, 1.28, 0.56, 0.05, 0.56, akcent, {bottom: true, top: jasny})
  const kasa = wall(1.26, 1.48, 0, Y)
  s.as({season: 'czysty'}, q => plate(q, kasa, 0, 0.22, 0.32, 0.26, '#7a5a3a', 0.006, 1))
  figure(s, 1.26, 1.475, 0.24, jasny, {y: 0.24, hair: '#cfd0cc'})
  slab(s, kasa, 0, 0.19, 0.4, 0.03, 0.09, akcent)
  sign(s, wall(1.26, 1.5, 0), 'BILETY', 0, 0.6, 0.07, akcent, '#fff4d6', {deep: 0.02, pad: 0.02, neon: 0.9, wide: 0.44})
  shine(s, 1.26, 1.9, 0.9, '#ffcf8a', 0.8)
  figure(s, 1.3, 1.74, 0.33, '#c9574b', {y: Y})
  figure(s, 1.62, 1.72, 0.3, '#f0bf2a', {y: Y, hair: '#c98a3f'})
  s.as({season: 'czysty'}, q => {
    q.box(1.9, Y, 1.7, 0.13, 0.2, 0.11, T.czern, {taper: 0.8})
      .box(1.9, Y + 0.02, 1.752, 0.09, 0.15, 0.02, T.biel)
      .box(1.9, Y + 0.2, 1.7, 0.1, 0.09, 0.1, T.czern)
    q.box(1.9, Y + 0.225, 1.765, 0.035, 0.025, 0.05, '#e5822c')
      .box(1.9, Y + 0.3, 1.7, 0.2, 0.014, 0.2, '#e8c878')
      .box(1.9, Y + 0.31, 1.7, 0.11, 0.05, 0.11, '#e8c878')
  })
  for (const [x, z, g] of [
    [-2.28, 1.4, -PI / 2],
    [2.28, -0.3, PI / 2],
    [-1.2, -2.28, PI],
    [1.5, -2.28, PI]
  ] as const)
    luneta(s, x, z, g, akcent)
  figure(s, -2.1, 1.4, 0.31, '#2f8a5c', {y: Y})
  // Ślady płetw od pirsu do drzwi: ktoś wrócił w płetwach po bilet ulgowy
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 5; i++) {
      const [x, z, y0] = [(i % 2 ? 0.11 : -0.11) + 0.02, 2.36 - i * 0.16, Y + 0.008]
      const p = (dx: number, dz: number): Vec => [x + dx, y0, z + dz]
      q.tri(p(-0.02, 0.06), p(0.02, 0.06), p(0.06, -0.06), jasny)
      q.quad(p(-0.02, 0.06), p(0.06, -0.06), p(0, -0.045), p(-0.06, -0.06), jasny)
    }
  })
  // Girlandy od attyki do latarń, ławki, koła i balony, które odlatują bez opieki
  for (const [i, g] of [PI / 4, -PI / 4, (3 * PI) / 4, (-3 * PI) / 4].entries()) {
    const [p, q] = [biegun(g, 1.36, 3.08), [Math.sign(Math.sin(g)) * 2.4, Y + 0.94, Math.sign(Math.cos(g)) * 2.4] as const]
    const c: Vec = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.16, (p[2] + q[2]) / 2]
    for (const [j, [a, b]] of (
      [
        [p, c],
        [c, q]
      ] as const
    ).entries()) {
      stick(s, a, b, 0.008, T.biel)
      s.as({sway: 0.15, season: 'czysty'}, w => {
        for (let k = 0; k < 5; k++) {
          const at = (t: number, down: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - down, a[2] + (b[2] - a[2]) * t]
          const [t0, t1, t2] = [at((k + 0.15) / 5, 0), at((k + 0.85) / 5, 0), at((k + 0.5) / 5, 0.15)]
          const col = nth([jasny, T.biel, akcent, '#ff7f6a'], i + j * 5 + k)
          w.tri(t0, t2, t1, col).tri(t0, t1, t2, shade(col, 0.9))
        }
      })
    }
  }
  for (const [x, z, g] of [
    [-2.26, 0.3, PI / 2],
    [2.26, 0.8, -PI / 2],
    [-0.1, -2.26, 0],
    [0.9, -2.26, 0]
  ] as const) {
    const law = new Shape()
      .box(0, 0.1, 0, 0.5, 0.025, 0.14, nth(deski, 1), {bottom: true})
      .box(0, 0.16, -0.075, 0.5, 0.08, 0.02, nth(deski, 2), {bottom: true})
    for (const m of [-0.2, 0.2]) law.box(m, 0, 0, 0.03, 0.1, 0.12, akcent).box(m, 0.1, -0.072, 0.03, 0.12, 0.014, akcent)
    s.add(law, x, Y, z, g)
  }
  for (const x of [-1.5, 1.5]) kolo(s, x, Y + 0.12, 2.462, 0.085)
  figure(s, -1.78, 2.28, 0.32, jasny, {y: Y, hair: '#cfd0cc'})
  s.as({season: 'czysty', gloss: 0.6, sway: 0.25}, q => {
    for (const [i, [dx, h, dz]] of (
      [
        [0, 1.02, 0],
        [0.17, 0.88, 0.06],
        [-0.13, 0.84, 0.1],
        [0.05, 0.8, -0.15]
      ] as const
    ).entries()) {
      const c = nth(['#ff6f61', '#f0bf2a', '#4fb8e0', '#e98fc0'], i)
      q.ico(-1.72 + dx, Y + h, 2.3 + dz, 0.1, [c, shade(c, 1.08)], {squash: 1.15})
      stick(q, [-1.68, Y + 0.24, 2.34], [-1.72 + dx, Y + h - 0.1, 2.3 + dz], 0.004, T.biel)
    }
  })
  mewa(s, -2.44, Y + 0.25, -1.0, 2)
  mewa(s, 1.3, 3.15, -0.3, random() * 6)
  return s
})

// --- Księstwo na Palach ---

/** Zamek z blachy i dobrych chęci: blanki, dwie wieżyczki i donżon z kuchnią */
function zamek(s: Shape, x: number, z: number, o: Panstwo, random: Random, podKorona = false): void {
  const [w, d, h] = [1.56, 0.84, 0.74]
  const y = PLYTA
  s.box(x, y, z, w, h, d, o.sciana, {top: '#8f8e95'})
  s.box(x, y, z, w + 0.06, 0.08, d + 0.06, shade(o.sciana, 0.72))
  const blanki = (cx: number, cz: number, bw: number, bd: number, by: number, n: number, m: number): void => {
    s.box(cx, by, cz, bw + 0.08, 0.06, bd + 0.08, shade(o.sciana, 0.86), {bottom: true, top: '#8f8e95'})
    for (const k of [-1, 1]) {
      const [gw, gd] = [((bw + 0.08) / n) * 0.56, ((bd - 0.04) / m) * 0.56]
      for (const a of spread(n, bw + 0.08)) s.box(cx + a, by + 0.06, cz + (k * (bd + 0.02)) / 2, gw, 0.1, 0.06, o.sciana)
      for (const a of spread(m, bd - 0.04)) s.box(cx + (k * (bw + 0.02)) / 2, by + 0.06, cz + a, 0.06, 0.1, gd, o.sciana)
    }
  }
  blanki(x, z, w, d, y + h, 6, 3)
  const f = wallOf(x, z, w, d, 0, y)
  // Łaty z blachy falistej: zamek rośnie z tego, co przypłynie
  for (const [k, a, b, lw, lh, c] of [
    [0, -0.52, 0.34, 0.24, 0.2, '#9fb0b8'],
    [0, 0.5, 0.1, 0.2, 0.24, '#c9a58a'],
    [1, 0.1, 0.12, 0.34, 0.22, '#9fb0b8'],
    [2, 0.4, 0.3, 0.4, 0.26, '#c9a58a'],
    [3, -0.05, 0.3, 0.3, 0.24, '#b8b0c4']
  ] as const) {
    const q = wallOf(x, z, w, d, k, y)
    plate(s, q, a, b, lw, lh, c, 0.006)
    for (const e of spread(4, lw)) plate(s, q, a + e, b, 0.018, lh, shade(c, 0.82), 0.009)
  }
  plate(s, f, 0, 0, 0.34, 0.5, shade(o.sciana, 0.66), 0.008)
  s.tri(on(f, -0.17, 0.5, 0.008), on(f, 0.17, 0.5, 0.008), on(f, 0, 0.62, 0.008), shade(o.sciana, 0.66))
  door(s, f, 0, o.dach, {wide: 0.26, h: 0.46, step: false, lamp: true})
  for (const a of [-0.4, 0.4]) pane(s, f, a, 0.3, 0.14, 0.24, random, {frame: o.zloto, lit: 1, bars: [1, 1]})
  for (const k of [1, 3] as const) pane(s, wallOf(x, z, w, d, k, y), -0.16, 0.34, 0.14, 0.22, random, {frame: o.zloto, lit: 1})
  for (const a of [-0.5, 0, 0.5]) pane(s, wallOf(x, z, w, d, 2, y), a, 0.28, 0.16, 0.22, random, {frame: o.zloto, lit: 0.8})
  for (const m of [1, -1]) {
    const [tx, tz] = [x + (m * w) / 2, z + d / 2 - 0.02]
    s.lathe(
      tx,
      y,
      tz,
      [
        [0.23, 0],
        [0.2, 0.08],
        [0.2, 1.0],
        [0.26, 1.08],
        [0.26, 1.24]
      ],
      [shade(o.sciana, 0.72), shade(o.sciana, 0.97), shade(o.sciana, 0.8), o.sciana],
      8,
      PI / 8
    )
    spire(s, tx, y + 1.24, tz, 0.33, 0.62, o.dach, 8, o.zloto)
    for (const g of [0, m * 1.57]) {
      const q = wall(tx + Math.sin(g) * 0.186, tz + Math.cos(g) * 0.186, g, y)
      pane(s, q, 0, 0.34, 0.08, 0.16, random, {frame: o.zloto, lit: 1})
      plate(s, wall(tx + Math.sin(g) * 0.24, tz + Math.cos(g) * 0.24, g, y), 0, 1.11, 0.07, 0.09, '#3a3d48', 0.006)
    }
  }
  // Donżon
  const [kx, kz, kw] = [x + 0.02, z - 0.12, 0.54]
  if (podKorona) {
    // Wieża w koronie: na wypadek, gdyby ktoś wątpił, czyje to państwo
    const c = o.sciana
    s.lathe(
      kx,
      y + h,
      kz,
      [
        [0.34, 0],
        [0.31, 0.08],
        [0.31, 0.82],
        [0.38, 0.9],
        [0.38, 0.98],
        [0, 0.98]
      ],
      [shade(c, 0.8), c, shade(c, 0.86), c, o.dach],
      10,
      PI / 10
    )
    for (let k = 0; k < 5; k++) {
      const g = (k / 5) * TAU
      const q = wall(kx + Math.sin(g) * 0.298, kz + Math.cos(g) * 0.298, g, y + h)
      pane(s, q, 0, k % 2 ? 0.22 : 0.46, 0.11, 0.2, random, {frame: o.zloto, lit: 1})
    }
    korona(s, kx, y + h + 0.98, kz, 0.34, o.zloto)
    neon(s, q => q.ico(kx, y + h + 1.28, kz, 0.1, '#ff8a6a'), 0.5)
    return
  }
  s.box(kx, y + h, kz, kw, 0.66, kw, shade(o.sciana, 1.03))
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(kx, kz, kw, kw, k, y + h)
    pane(s, q, 0, 0.28, 0.15, 0.22, random, {frame: o.zloto, lit: 1, bars: [1, 1]})
    plate(s, q, 0, 0.55, kw, 0.05, o.zloto, 0.008)
  }
  hipRoof(s, kx, y + h + 0.66, kz, kw, 0.5, kw, o.dach, 0, 0.09)
  s.as({gloss: 0.7}, q => q.ico(kx, y + h + 1.2, kz, 0.05, o.zloto))
}

const fortMorski = variants(3, (v, random) => {
  const s = new Shape()
  // Strona, po której idą schody; reszta państwa układa się naprzeciwko
  const m = v === 1 ? -1 : 1
  const o: Panstwo = nth(
    [
      {sciana: '#ece2cc', dach: '#6b4a9c', zloto: '#e8b03a', flaga: '#6b4a9c', herb: '#f6d36a'},
      {sciana: '#d8463c', dach: '#2f6f8f', zloto: '#f2c65a', flaga: '#2f8f8a', herb: '#fff3d6'},
      {sciana: '#dfe6e4', dach: '#2f8f7a', zloto: '#e0a040', flaga: '#c9443a', herb: '#fff3d6'}
    ] as const,
    v
  )
  const beton = nth(['#b9b3a5', '#aeb0ac', '#bdb2a0'], v)
  const stal = nth(['#8f4c3c', '#3f6378', '#a0623c'], v)
  // Dwie kolumny prosto z dna
  const kol = [-1.12 * m, 0.74 * m]
  for (const x of kol) {
    s.lathe(
      x,
      0,
      -0.66,
      [
        [0.6, -0.95],
        [0.6, -0.1],
        [0.585, 0.02],
        [0.57, 0.58],
        [0.6, 0.6],
        [0.6, 0.67],
        [0.56, 0.69],
        [0.545, 1.2],
        [0.575, 1.22],
        [0.575, 1.29],
        [0.54, 1.31],
        [0.54, 1.5],
        [0.68, 1.6]
      ],
      ['#50654a', '#7d7a68', ...[0.92, 0.8, 1, 1.1, 1, 0.8, 1, 1.1, 1.03, 0.8].map(k => shade(beton, k))],
      BOKI,
      SKOS
    )
    for (const [g, y] of [
      [0, 0.86],
      [TAU / 12, 0.24],
      [-TAU / 6, 0.86],
      [TAU / 3, 0.86],
      [PI, 0.3],
      [PI, 0.9],
      [-TAU / 3, 0.28]
    ] as const) {
      const q = wall(x + Math.sin(g) * 0.545, -0.66 + Math.cos(g) * 0.545, g)
      pane(s, q, 0, y, 0.12, 0.17, random, {frame: '#4d5566', lit: 0.8})
      // Zacieki pod oknem: fort pamięta wszystkie sztormy
      plate(s, q, 0.03, y - 0.19, 0.026, 0.15, shade(beton, 0.76), 0.022)
    }
  }
  // Platforma: dwuteowniki, rdza i zastrzały
  const [px, pw, pz, pd] = [-0.195 * m, 3.52, -0.67, 2.58]
  s.box(px, 1.6, pz, pw - 0.1, 0.2, pd - 0.1, shade(stal, 0.8), {bottom: true})
  s.box(px, 1.59, pz, pw, 0.045, pd, stal, {bottom: true}).box(px, 1.77, pz, pw, 0.07, pd, stal, {bottom: true, top: '#7c8489'})
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++)
        if ((i * 3 + j * 5) % 4 < 2) {
          const [x, z] = [px - pw / 2 + 0.35 + i * 0.7, pz - pd / 2 + 0.32 + j * 0.645]
          q.box(x, PLYTA - 0.002, z, 0.67, 0.007, 0.615, (i + j) % 2 ? '#868e92' : '#727a80')
        }
  })
  const czolo = wallOf(px, pz, pw - 0.1, pd - 0.1, 0)
  for (const a of spread(8, pw - 0.1)) if (Math.abs(a) > 1.3) plate(s, czolo, a, 1.63, 0.03, 0.14, shade(stal, 1.15), 0.03)
  for (const x of kol)
    for (const [a, b] of [
      [0.75, 0],
      [-0.75, 0],
      [0, 1.05],
      [0, -1.05]
    ] as const)
      beam(s, [x + Math.sign(a) * 0.5, 1.05, -0.66 + Math.sign(b) * 0.5], [x + a * 1.06, 1.62, -0.66 + b * 1.04], 0.08, 0.08, stal)
  sign(s, wall(px, pz + pd / 2, 0), 'KSIĘSTWO NA PALACH', 0, 1.7, 0.15, shade(o.flaga, 0.72), '#fff4d6', {
    deep: 0.03,
    pad: 0.045,
    neon: 0.9
  })
  for (const a of [-1.34, 1.34]) neon(s, q => q.box(px + a, 1.86, pz + pd / 2 + 0.12, 0.09, 0.05, 0.07, '#ffe2ac', {bottom: true}), 0.8)

  // Pokład dla gości i schody wzdłuż burty
  poklad(s, -1.98, 1, 1.98, 1.98, {along: 'x', board: 0.28, seed: 71 + v})
  poklad(s, m > 0 ? 1.56 : -1.98, 0.62, m > 0 ? 1.98 : -1.56, 1.0, {board: 0.19, seed: 73})
  slupy(
    s,
    [-1.88, -0.65, 0.65, 1.88].flatMap(x => [1.1, 1.88].map(z => [x, z] as const)),
    Y - 0.04,
    0.055
  )
  const [sx, n] = [1.77 * m, 13]
  const stopien = (i: number): Vec => [sx, Y + ((PLYTA - Y) * i) / n, 0.92 - (i * 2.1) / n]
  for (let i = 1; i <= n; i++) {
    const p = stopien(i)
    s.box(sx, p[1] - 0.03, p[2], 0.34, 0.03, 0.17, i % 2 ? '#9aa2a6' : '#aab1b4', {bottom: true})
  }
  for (const k of [-0.18, 0.18]) beam(s, [sx + k, 0, 0.98], [sx + k, PLYTA - 0.04, -1.2], 0.03, 0.09, stal, {caps: true})
  const por = (i: number, h: number): Vec => {
    const p = stopien(i)
    return [sx + 0.18 * m, p[1] + h, p[2]]
  }
  for (const i of [0, 3.25, 6.5, 9.75, 13]) stick(s, por(i, 0), por(i, 0.3), 0.014, T.biel)
  for (const h of [0.15, 0.3]) stick(s, por(0, h), por(n, h), 0.012, T.biel)
  s.box(sx, PLYTA - 0.06, -1.4, 0.4, 0.05, 0.42, '#8b94a1', {bottom: true})
  for (const z of [-0.2, -1.3]) beam(s, [sx, z < -1 ? PLYTA - 0.1 : 0.94, z], [0.95 * m + 0.3 * m, 1.3, z * 0.6 - 0.2], 0.06, 0.06, stal)
  const [lx, rx, f, b] = [px - pw / 2 + 0.05, px + pw / 2 - 0.05, pz + pd / 2 - 0.05, pz - pd / 2 + 0.05]
  const [blisko, daleko] = m > 0 ? [rx, lx] : [lx, rx]
  for (const list of [
    [
      [blisko, PLYTA, -1.16],
      [blisko, PLYTA, f],
      [daleko, PLYTA, f],
      [daleko, PLYTA, b],
      [blisko, PLYTA, b],
      [blisko, PLYTA, -1.62]
    ]
  ] as const)
    reling(s, list, 0.24, '#e8e2d2', {step: 0.5, r: 0.013})
  reling(
    s,
    [
      [-1.94, Y, 1.5],
      [-1.94, Y, 1.94],
      [-0.7, Y, 1.94]
    ],
    0.2,
    T.biel,
    {step: 0.45, r: 0.012}
  )
  reling(
    s,
    [
      [1.94, Y, 1.5],
      [1.94, Y, 1.94],
      [0.7, Y, 1.94]
    ],
    0.2,
    T.biel,
    {step: 0.45, r: 0.012}
  )

  // Stolica: w jednej odmianie zamek z lądowiskiem, w drugiej pałac w czajniku, w trzeciej zamek i osiedle z kontenerów
  const basen = (x: number, y: number, z: number): void => {
    s.cylinder(x, y, z, 0.22, 0.09, '#f58aa8', {sides: 9, top: '#5fd0e0'})
    lezak(s, x - 0.46, y, z + 0.02, '#f0bf2a', -PI / 2, 1.6)
  }
  const talerz = (x: number, y: number, z: number): void => {
    s.box(x, y, z, 0.03, 0.2, 0.03, '#dfe2e4')
    dish(s, x, y + 0.28, z + 0.02, 0.17)
  }
  if (v === 1) {
    palacCzajnik(s, 0.72, -1.02, -1, o)
    kontenerek(s, -0.92, PLYTA, -1.56, 1.1, 0.56, '#e0a040', 0, random)
    kontenerek(s, -0.98, PLYTA + 0.535, -1.5, 1.0, 0.54, '#3f8fa8', 0.1, random)
    basen(-0.8, PLYTA + 1.06, -1.5)
    talerz(-1.38, PLYTA + 1.05, -1.7)
    flagaKsiestwa(s, -0.16, -1.8, 2.5, o)
    tron(s, -0.74, PLYTA, -0.12, 0.2, o)
    s.as({season: 'czysty'}, q => q.box(-0.7, PLYTA, 0.33, 0.26, 0.012, 0.42, '#b8304a', {top: '#c9384f'}))
    armataNaKorki(s, 1.24, PLYTA, 0.26, 0.25, o)
    armataNaKorki(s, -1.3, PLYTA, 0.2, -0.45, o)
    for (const x of [-1.46, -0.22]) s.box(x, PLYTA, -0.86, 0.04, 0.92, 0.04, '#dfe2e4')
    pranie(s, [-1.46, PLYTA + 0.9, -0.86], [-0.22, PLYTA + 0.9, -0.86], o)
  } else {
    zamek(s, -0.98, -1.36, o, random, v === 2)
    talerz(-1.56, PLYTA + 0.8, -1.62)
    if (v === 2) {
      kontenerek(s, 0.62, PLYTA, -1.58, 1.0, 0.54, '#3f8fa8', 0, random)
      kontenerek(s, 0.66, PLYTA + 0.535, -1.54, 1.0, 0.54, '#e0a040', -0.12, random)
      basen(0.86, PLYTA + 1.06, -1.54)
      flagaKsiestwa(s, 1.36, -0.72, 2.3, o, 0.5)
    } else {
      // Lądowisko, na którym od lat ląduje tylko leżak
      for (const a of [-0.3, 0.3]) for (const c of [-0.3, 0.3]) s.box(0.86 + a, PLYTA, -1.3 + c, 0.06, 0.3, 0.06, stal)
      helipad(s, 0.86, PLYTA + 0.28, -1.3, 0.6)
      lezak(s, 0.9, PLYTA + 0.335, -1.22, '#e0553f', -PI / 2 + 0.3, 2)
      parasol(s, 1.12, -1.5, 0.3, o.dach, T.biel, 0.52, PLYTA + 0.33)
      flagaKsiestwa(s, 0.1, -1.84, 2.5, o)
    }
    tron(s, -0.98, PLYTA, -0.5, 0, o)
    s.as({season: 'czysty'}, q => q.box(-0.98, PLYTA, 0.14, 0.26, 0.012, 0.72, '#b8304a', {top: '#c9384f'}))
    armataNaKorki(s, 1.02, PLYTA, 0.22, 0.3, o)
    armataNaKorki(s, -1.56, PLYTA, -0.16, -1.2, o)
    for (const [x, z] of [
      [0.14, -0.52],
      [1.38, -0.46]
    ] as const)
      s.box(x, PLYTA, z, 0.045, 0.66, 0.045, '#dfe2e4')
    pranie(s, [0.14, PLYTA + 0.64, -0.52], [1.38, PLYTA + 0.64, -0.46], o)
  }
  wartownik(s, 0.42, PLYTA, 0.4, '#c9384f')
  wartownik(s, -0.42, PLYTA, 0.4, '#c9384f')
  // Całe rolnictwo mieści się w wannie
  const wanna = new Shape().bevel(0, 0.03, 0, 0.36, 0.15, 0.2, '#f4f1e8', {r: 0.04, top: '#6b4a34'})
  for (let i = 0; i < 5; i++) {
    const [x, z] = [-0.12 + i * 0.06, i % 2 ? 0.04 : -0.04]
    wanna.box(x, 0.17, z, 0.055, 0.09, 0.055, i % 2 ? '#5f9636' : '#7fb347', {taper: 0.3}).box(x, 0.165, z, 0.03, 0.02, 0.03, '#e5822c')
  }
  s.add(wanna, v === 1 ? 0.2 : -0.3, PLYTA, v === 1 ? -0.3 : -0.62, 0.3)
  // Lampki na poręczy, żeby państwo było widać z sąsiedniego
  neon(
    s,
    q => {
      for (const [i, a] of spread(9, pw - 0.3).entries())
        q.box(px + a, PLYTA + 0.245, f, 0.05, 0.05, 0.05, nth(['#ffd08a', '#ff8a6a', '#8fe0ff'], i + v), {taper: 0.7})
    },
    0.9
  )

  // Żuraw z dostawą: cła nie zapłacono, więc skrzynka wisi
  const [zx, zz] = [-1.74 * m, 0.42]
  s.box(zx, PLYTA, zz, 0.09, 0.62, 0.09, '#f0bf2a').box(zx, PLYTA, zz, 0.16, 0.05, 0.16, T.grafit)
  beam(s, [zx, PLYTA + 0.58, zz - 0.3], [zx, PLYTA + 0.72, 1.02], 0.07, 0.07, '#f0bf2a', {caps: true})
  beam(s, [zx, PLYTA + 0.24, zz + 0.03], [zx, PLYTA + 0.62, zz + 0.3], 0.045, 0.045, '#d9a51f')
  s.box(zx, PLYTA + 0.5, zz - 0.32, 0.14, 0.14, 0.12, T.grafit)
  stick(s, [zx, PLYTA + 0.69, 0.98], [zx, 0.98, 0.98], 0.008, '#3a3d48')
  for (const a of [-0.11, 0.11]) for (const c of [-0.11, 0.11]) stick(s, [zx, 0.98, 0.98], [zx + a, 0.84, 0.98 + c], 0.005, '#3a3d48')
  skrzynia(s, zx, 0.62, 0.98, 0.22)

  // Odprawa celna na pokładzie: budka, szlaban na schodach i skrzynie z herbatą
  const bx = -0.42 * m
  slupy(
    s,
    [-0.2, 0.2].map(a => [bx + a, 0.7] as const),
    -0.05
  )
  s.box(bx, -0.07, 0.8, 0.62, 0.05, 0.38, '#8b7a64', {bottom: true})
  s.box(bx, -0.02, 0.78, 0.54, 0.62, 0.34, o.flaga)
  const cb = wall(bx, 0.95, 0, -0.02)
  for (const a of spread(4, 0.54)) plate(s, cb, a, 0, 0.066, 0.2, o.herb, 0.005)
  s.as({season: 'czysty'}, q => plate(q, cb, 0, 0.25, 0.4, 0.24, '#6a4c34', 0.006, 1))
  figure(s, bx, 0.95, 0.26, '#33506b', {y: 0.24, hair: '#cfd0cc'})
  slab(s, cb, 0, 0.21, 0.48, 0.03, 0.08, T.drewnoJ)
  awning(s, cb, 0, 0.62, 0.58, o.flaga, o.herb, 0.14, 6)
  sign(s, wall(bx, 0.93, 0), 'CŁO: HERBATA', 0, 0.71, 0.066, shade(o.flaga, 0.62), '#fff4d6', {deep: 0.02, pad: 0.025, neon: 0.9})
  shine(s, bx, 1.3, 1.1, '#ffd9a0', 0.8)
  const [qx, qs] = [1.5 * m, m]
  s.box(qx, Y, 1.04, 0.08, 0.34, 0.08, '#f4f1e8', {top: '#d2382c'})
  for (let i = 0; i < 4; i++)
    s.box(qx + qs * (0.08 + i * 0.11), 0.29, 1.04, 0.11, 0.035, 0.035, i % 2 ? '#f4f1e8' : '#d2382c', {bottom: true})
  for (const [i, [x, z, w]] of (
    [
      [-1.72, 1.16, 0.22],
      [-1.44, 1.13, 0.18],
      [-1.7, 1.15, 0.16]
    ] as const
  ).entries()) {
    const y = i === 2 ? Y + 0.187 : Y
    skrzynia(s, x * -m, y, z, w, i === 1 ? '#c98a4a' : undefined, i * 0.3)
    if (i < 2) czajnik(s, (a, b) => [x * -m + a * w * 0.62, y + w * 0.42 + b * w * 0.62, z + w / 2 + 0.016], '#5a3a28')
  }
  for (const x of [-0.6, 0.6]) poler(s, x, 1.9)
  lampaMorska(s, 1.88 * m, 1.82, Y, 0.72)
  lampaMorska(s, -1.88 * m, 1.14, Y, 0.72)
  kolo(s, -1.3, Y + 0.11, 1.965, 0.075)
  // Flota narodowa w pełnym składzie
  szalupa(s, -1.2 * m, WODA - 0.03, 0.66, 0.84, o.flaga, null, 0.12)
  stick(s, [-1.5 * m, -0.1, 0.68], [-1.5 * m, 0.3, 0.68], 0.012, T.biel)
  s.as({sway: 0.3, season: 'czysty'}, q => q.box(-1.5 * m + 0.11, 0.19, 0.68, 0.2, 0.11, 0.006, o.herb, {bottom: true}))
  stick(s, [-0.84 * m, -0.06, 0.72], [-0.74 * m, Y + 0.02, 1.04], 0.007, '#d8c8a0')
  figure(s, 0.3 * m, 1.16, 0.32, '#e0a040', {y: Y, hair: '#5a3f2c'})
  mewa(s, px + pw / 2 - 0.5, PLYTA + 0.28, b, 1)
  mewa(s, 1.94, Y + 0.23, 1.72, random() * 6)
  for (const [x, z] of [
    [0, -0.6],
    [-1.1, 0.4],
    [1.1, 0.4]
  ] as const)
    shine(s, x, z, 1.6, '#ffc98a', 0.6)
  return s
})

export const MODELE_KURORTY_MORSKIE: Record<string, (seed: number) => Shape> = {
  'hotel-pale': hotelPale,
  'akwarium-morskie': akwariumMorskie,
  'fort-morski': fortMorski
}
