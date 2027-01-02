import {Shape, shade, type Vec} from '../../kit.ts'
import {statekModel} from '../../statki/index.ts'
import {kolo, lina, reling} from '../../statki/osprzet.ts'
import {fish} from '../bits.ts'
import {
  chimney,
  door,
  figure,
  flatRoof,
  gableRoof,
  glass,
  letters,
  neon,
  nth,
  pane,
  paving,
  plate,
  shell,
  shine,
  slab,
  spin,
  spread,
  T,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../tools.ts'
import {stack} from '../works.ts'
import {DESKI, lampaMorska, mewa, szyld, zwoj} from './port-klocki.ts'
import {
  ETYKIETY,
  farsz,
  foka,
  grunt,
  jezor,
  kladka,
  kojec,
  lawica,
  mewaWKasku,
  obrecz,
  paleta,
  papryka,
  piana,
  puszka,
  silos,
  skala,
  STAL,
  szczyt,
  tabliczka,
  TAFLA,
  TAU,
  waz,
  wiatrak
} from './morze-praca-czesci.ts'

// Praca na morzu: ryby, puszki, światło i wiatr. Front na +Z, tafla leży na -0.22, a stoi się na wysokości desek z portu.

const {PI} = Math

const hodowla = variants(3, (v, random) => {
  const s = new Shape()
  const m = v === 2 ? -1 : 1
  const [kadlub, buda, akcent, porecz] = nth(
    [
      ['#e0702e', T.biel, '#2f6f9c', '#f0bf2a'],
      ['#8a5f3c', '#b23f33', '#f2eee4', '#f2eee4'],
      ['#2f8a86', '#f0e2c4', '#cf3a2e', '#e5822c']
    ] as const,
    v
  )
  const rury = nth(
    [
      ['#2b2f38', '#343946', '#2b2f38', '#f0bf2a'],
      ['#2f6f9c', '#3a7fae'],
      ['#2b2f38', '#343946', '#2b2f38', '#e5822c']
    ] as const,
    v
  )
  const siec = v === 1 ? '#7fb59a' : '#d5dfe2'
  const miejsca: readonly (readonly [number, number, number])[] =
    v === 1
      ? [
          [-0.86, 0.66, 0.6],
          [0.86, 0.66, 0.6],
          [-1.05, -0.92, 0.4],
          [1.05, -0.92, 0.4]
        ]
      : [
          [-0.85 * m, 0.72, 0.6],
          [-0.85 * m, -0.78, 0.62],
          [0.85 * m, -0.78, 0.62]
        ]
  for (const [i, [x, z, R]] of miejsca.entries()) {
    kojec(s, x, z, R, {rura: rury, porecz, siec, seed: i + v * 7})
    lawica(s, x, z, R, i + v * 7)
  }
  // Środkiem od pirsu na sam koniec
  kladka(s, -0.17, v === 1 ? -0.5 : -1.46, 0.17, 1.49, 3 + v)
  if (v === 1) {
    // Tratwa z czerwoną chatą: na górze sypialnia, na dole kalosze
    kladka(s, -0.6, -1.46, 0.6, -0.5, 8, 'x')
    for (const x of [-0.5, 0, 0.5]) s.barrel(x, -0.14, -0.98, 0.11, 0.98, kadlub, {along: 'z', sides: 7, cap: shade(kadlub, 1.2)})
    const [x, z, w, d, h] = [-0.14, -1.06, 0.72, 0.56, 0.44]
    shell(s, x, DESKI, z, w, h, d, buda)
    for (const k of [0, 1, 2, 3] as const) {
      const q = wallOf(x, z, w, d, k, DESKI)
      const l = k % 2 ? d : w
      for (let i = 1; i < 5; i++) plate(s, q, 0, (h * i) / 5, l, 0.008, shade(buda, 0.82), 0.003)
      for (const a of [-1, 1]) slab(s, q, a * (l / 2 - 0.012), 0, 0.034, h, 0.01, akcent, {bottom: false})
    }
    const f = wallOf(x, z, w, d, 0, DESKI)
    door(s, f, -0.17, '#2f5f4a', {wide: 0.17, h: 0.34, frame: akcent, step: false, lamp: true})
    pane(s, f, 0.14, 0.13, 0.17, 0.17, random, {frame: akcent, lit: 1, bars: [1, 1], flowers: true})
    pane(s, wallOf(x, z, w, d, 2, DESKI), 0, 0.14, 0.2, 0.17, random, {frame: akcent, lit: 1, bars: [1, 1]})
    for (const k of [1, 3] as const) {
      pane(s, wallOf(x, z, w, d, k, DESKI), 0, 0.14, 0.15, 0.17, random, {frame: akcent, lit: 1, bars: [1, 1]})
    }
    gableRoof(s, x, DESKI + h, z, w, 0.3, d, '#5f6b78', {along: 'x', wall: buda, eave: 0.07, verge: 0.06, ridge: akcent})
    chimney(s, x + 0.2, DESKI + h + 0.1, z - 0.1, 0.28, T.cegla, 0.08)
    szyld(s, x, z + d / 2 + 0.085, 'ŁOSOŚ I SYNOWIE', 0, DESKI + h + 0.03, 0.05, akcent, '#23324a', {deep: 0.014, pad: 0.022, neon: 0.4})
    silos(s, 0.44, DESKI, -0.74, 0.14, 0.42, '#e9e4d6', 'AM')
    waz(
      s,
      [
        [0.44, 0.06, -0.62],
        [0.5, -0.1, -0.4],
        [0.5, -0.17, 0.1],
        [0.7, -0.17, 0.4],
        [0.86, -0.12, 0.62]
      ],
      '#f0bf2a'
    )
    waz(
      s,
      [
        [0.4, 0.06, -0.62],
        [0.26, -0.14, -0.38],
        [-0.3, -0.17, -0.1],
        [-0.7, -0.17, 0.3],
        [-0.86, -0.12, 0.62]
      ],
      '#f0bf2a'
    )
    // Suszą się: ryby i skarpety
    for (const x1 of [0.3, 0.58]) s.box(x1, DESKI, -1.34, 0.022, 0.4, 0.022, T.drewnoC)
    stick(s, [0.28, DESKI + 0.38, -1.34], [0.6, DESKI + 0.38, -1.34], 0.008, T.drewnoC)
    const wedzona = turned(fish(0.06, ['#c98a4a', '#d9a05a', '#a86f38']), 0, 0, PI / 2)
    for (let i = 0; i < 3; i++) s.add(wedzona, 0.36 + i * 0.08, DESKI + 0.29, -1.34)
  } else {
    // Barka z paszą: buda, dwa silosy i dmuchawa, która wydaje obiad
    const [cx, cz] = [0.86 * m, 0.72]
    s.as({gloss: 0.3}, q => q.bevel(cx, -0.6, cz, 1.16, 0.62, 1.24, kadlub, {r: 0.05, top: '#7a8290', edge: shade(kadlub, 1.12)}))
    s.box(cx, TAFLA - 0.06, cz, 1.18, 0.1, 1.26, shade(kadlub, 0.55))
    s.box(cx, -0.06, cz, 1.19, 0.035, 1.27, '#2b2f38', {bottom: true})
    const opona = turned(obrecz(new Shape(), 0, 0, 0, 0.07, 0.03, ['#23262d', '#2e323b'], 9), PI / 2)
    for (const k of [-0.34, 0.34]) for (const e of [1, -1]) s.add(opona, cx + k, -0.13, cz + e * 0.625)
    const [bx, bz, w, d, h] = [cx - 0.2 * m, cz - 0.24, 0.62, 0.56, 0.42]
    s.box(bx, 0.02, bz, w, h, d, buda)
    s.box(bx, 0.02, bz, w + 0.008, 0.07, d + 0.008, akcent)
    s.bevel(bx, 0.02 + h, bz, w + 0.12, 0.05, d + 0.12, akcent, {r: 0.018, bottom: true, top: shade(akcent, 1.14)})
    const f = wallOf(bx, bz, w, d, 0, 0.02)
    door(s, f, -0.17 * m, akcent, {wide: 0.16, h: 0.34, frame: shade(buda, 0.85), step: false, lamp: true})
    pane(s, f, 0.12 * m, 0.17, 0.2, 0.16, random, {frame: akcent, lit: 1})
    for (const k of [1, 2, 3] as const) {
      pane(s, wallOf(bx, bz, w, d, k, 0.02), 0, 0.17, 0.3, 0.16, random, {frame: akcent, lit: 1, bars: [1, 0]})
    }
    // Szyld czyta się z pirsu
    for (const k of [-0.3, 0.3]) s.box(bx + k, 0.06 + h, bz + 0.2, 0.02, 0.2, 0.02, STAL)
    szyld(s, bx + 0.02 * m, bz + 0.21, 'ŁOSOŚ', 0, 0.3 + h, 0.1, akcent, '#fff4d6', {deep: 0.022, pad: 0.03, neon: 0.9, wide: 0.74})
    neon(s, q => letters(q, wall(bx + 0.02 * m, bz + 0.204, PI), 'ŁOSOŚ', 0, 0.3 + h, 0.1, '#fff4d6'), 0.9)
    const pod = {deep: 0.018, pad: 0.022, neon: 0.3, wide: 0.6}
    szyld(s, bx + 0.02 * m, bz + 0.21, 'I SYNOWIE', 0, 0.165 + h, 0.055, '#fff4d6', shade(akcent, 0.8), pod)
    s.box(bx - 0.2 * m, 0.07 + h, bz - 0.14, 0.02, 0.44, 0.02, T.biel)
    neon(s, q => q.ico(bx - 0.2 * m, 0.53 + h, bz - 0.14, 0.024, '#ff4a3a'))
    s.cylinder(bx + 0.14 * m, 0.07 + h, bz - 0.12, 0.07, 0.05, T.biel, {sides: 8, r2: 0.05})
    silos(s, cx + 0.36 * m, 0.02, cz - 0.34, 0.16, 0.5, '#eef0ec', 'AM')
    silos(s, cx + 0.36 * m, 0.02, cz + 0.06, 0.16, 0.5, v ? '#f0c04a' : '#cfe0ea', 'AM')
    // Dmuchawa i węże do każdego kojca
    s.bevel(cx + 0.3 * m, 0.02, cz + 0.42, 0.22, 0.16, 0.18, '#f0bf2a', {r: 0.02, top: '#dba91f'})
    s.barrel(cx + 0.3 * m, 0.1, cz + 0.53, 0.05, 0.05, '#2b2f38', {along: 'z', sides: 8})
    for (const [i, [x, z]] of miejsca.entries()) {
      const c = nth(['#f0bf2a', '#3f8fca', '#e5822c'], i)
      const [ax, az] = [cx - 0.6 * m, cz - 0.3 - i * 0.1]
      if (i < 2)
        waz(
          s,
          [
            [ax + 0.06 * m, 0.04, az],
            [ax - 0.04 * m, -0.14, az],
            [0.1 * m, -0.17, az - 0.1],
            [-0.3 * m, -0.17, (az + z) / 2 - 0.05],
            [x + 0.12 * m, -0.13, z]
          ],
          c
        )
      else
        waz(
          s,
          [
            [cx, 0.04, cz - 0.6],
            [cx, -0.14, cz - 0.68],
            [x + 0.03, -0.17, z + 0.5],
            [x, -0.13, z + 0.08]
          ],
          c
        )
    }
    // Worki, widły i ktoś, kto zna każdą rybę z imienia
    for (const [i, [x, y, z]] of (
      [
        [-0.4, 0, 0.4],
        [-0.24, 0, 0.42],
        [-0.32, 0.075, 0.41]
      ] as const
    ).entries())
      s.bevel(cx + x * m, 0.02 + y, cz + z, 0.15, 0.08, 0.2, nth(['#d9c49a', '#cbb588', '#e3d2ae'], i), {r: 0.03})
    figure(s, cx - 0.02 * m, cz + 0.36, 0.33, '#e5822c', {y: 0.02, hair: '#f0bf2a'})
    reling(
      s,
      [
        [cx - 0.3 * m, 0.02, cz + 0.58],
        [cx + 0.54 * m, 0.02, cz + 0.58],
        [cx + 0.54 * m, 0.02, cz - 0.58],
        [cx - 0.3 * m, 0.02, cz - 0.58]
      ],
      0.16,
      T.biel,
      {step: 0.3, r: 0.008}
    )
    // Trap z kładki na barkę
    s.box(0.24 * m, DESKI - 0.02, 0.9, 0.18, 0.024, 0.2, '#9aa3ad', {bottom: true})
  }
  // Karmienie z ręki, czyli wiadro i rozmach
  const kz = v === 1 ? 0.3 : -0.5
  figure(s, 0.02, kz, 0.33, '#2f6f9c', {y: DESKI, hair: '#e5822c'})
  s.cylinder(-0.11, DESKI, kz + 0.06, 0.038, 0.07, STAL, {sides: 7, r2: 0.048, top: '#8a5a33'})
  if (v === 1) tabliczka(s, -0.14, -1.06, random, DESKI + 0.76, 0.14)
  else tabliczka(s, -0.01, -1.4, random)
  kolo(s, 0.172, DESKI + 0.1, 0.2, 0.06, 1)
  s.box(0.16, DESKI, 0.2, 0.02, 0.2, 0.02, T.drewnoC)
  zwoj(s, -0.1, 1.1, 0.055)
  // Mewa przysiadła tam, gdzie siatka ma dziurę
  const [gx, gz, R] = miejsca[v === 1 ? 1 : 0]!
  mewa(s, gx + (R - 0.07) * Math.cos(1.05) * (v ? 1 : -1), 0.112, gz + (R - 0.07) * Math.sin(1.05), v ? 1.9 : 1.1)
  lampaMorska(s, -0.13, 1.4)
  if (v === 1) lampaMorska(s, -0.56, -0.56)
  else lampaMorska(s, 0.13, -1.44)
  return shine(s, v === 1 ? 0 : 0.7 * m, v === 1 ? -0.6 : 0.8, 1.5, '#ffd9a0', 0.8)
})
const latarnia = variants(4, (v, random) => {
  const s = new Shape()
  const kamienna = v % 2 === 1
  const tony = nth(
    [
      ['#8d8981', '#7f7b75', '#9a968c'],
      ['#7d7f86', '#8a8c92', '#70737b']
    ] as const,
    v >> 1
  )
  const [tx, tz] = [-0.15, -0.14]
  const Y = 0.3
  // Środek skały; tafla i dwie półki nad nią
  const [sx, sz] = [-0.12, -0.08]
  const wyspa = new Shape()
  skala(
    wyspa,
    sx,
    sz,
    [
      [0.78, -0.95],
      [0.77, -0.32],
      [0.73, -0.11],
      [0.68, 0.05],
      [0.57, 0.11],
      [0.54, 0.23],
      [0.47, Y]
    ],
    v + 3,
    tony,
    13
  )
  piana(s, sx, sz, 0.71, v + 1, 0.13, 20)
  for (const [a, r, y, k] of [
    [2.5, 0.6, 0.02, 0.19],
    [3.5, 0.6, 0.06, 0.17],
    [4.9 + (v >> 1) * 0.5, 0.62, 0.0, 0.2],
    [0.5, 0.54, 0.1, 0.12]
  ] as const)
    wyspa.ico(sx + Math.sin(a) * r, y, sz + Math.cos(a) * r, k, tony, {jag: 0.26, squash: 0.9, seed: Math.round(a * 9) + v})
  s.add(wyspa)
  // Mniejsze głazy, na których morze ostrzy sobie zęby
  const glazy = [
    [0.64, 0.58, 0.26],
    [-0.78, 0.6, 0.2],
    [-0.82, -0.62, 0.2],
    [0.62, -0.78, 0.22],
    [-0.34, 0.84, 0.14]
  ] as const
  const szczyty = glazy.map(([x, z, r], i) => {
    const k = r * (1 + ((i * 7 + v * 3) % 4) * 0.03)
    const glaz = new Shape().ico(x, -0.24 + r * 0.12, z, k, tony, {jag: 0.24, squash: 0.95, seed: i * 5 + v})
    s.add(glaz)
    s.ico(x, -0.28, z, k * 1.06, ['#4b5b43', '#55604c', '#3f5040'], {jag: 0.14, squash: 0.58, seed: i + v})
    piana(s, x, z, k * 0.84, i + v * 9, 0.075, 9)
    return szczyt(glaz)
  })
  // Porosty i kępki traw tam, dokąd nie sięga fala
  for (let i = 0; i < 6; i++) {
    const a = 1.2 + random() * 4.4
    const r = 0.47 + random() * 0.05
    const [gx, gz] = [sx + Math.sin(a) * r, sz + Math.cos(a) * r]
    s.as({season: 'trawa', sway: 0.14}, q => {
      const gy = grunt(wyspa, gx, gz) - 0.015
      for (let k = 0; k < 4; k++) {
        const [dx, dz] = [(k % 2) * 0.03 - 0.015, (k >> 1) * 0.03 - 0.015]
        q.box(gx + dx, gy, gz + dz, 0.018, 0.1 + ((i + k) % 3) * 0.025, 0.018, k % 2 ? '#7f9a4a' : '#9caf62', {taper: 0.2})
      }
    })
  }
  const A = nth(['#cf3a2e', '#3c5f4f', '#2f6f9c', '#8a3f34'], v)
  const top = kamienna ? 2.32 : 2.14
  const n = 12
  // Profil wieży: promień na danej wysokości
  const rr = (y: number): number =>
    kamienna ? 0.215 + 0.2 * (1 - Math.min(1, y / 1.5)) ** 2.4 + 0.012 * (1 - y / 2.3) : 0.345 - 0.13 * (y / 2.14)
  if (kamienna) {
    const m = 13
    for (let i = 0; i < m; i++) {
      const [a, b] = [(top * i) / m, (top * (i + 1)) / m]
      const c = i === m - 1 ? '#e6e2d6' : nth(['#a9a69e', '#b9b6ad', '#9d9a93'], i * 2 + (i >> 2))
      // Spód każdej warstwy też ma być kamienny, bo z łódki patrzy się w górę
      const warstwa = [
        [rr(a) * 0.92, a],
        [rr(a) + 0.004, a],
        [rr(b) + 0.004, b - 0.008],
        [rr(b) - 0.008, b]
      ] as const
      s.lathe(tx, Y, tz, warstwa, [shade(c, 0.55), c, shade(c, 0.72)], n, (i % 2) * (PI / n))
    }
  } else {
    s.lathe(
      tx,
      Y,
      tz,
      [
        [0.42, -0.06],
        [0.42, 0.06],
        [0.36, 0.09]
      ],
      ['#a5a199', '#c3bfb5'],
      n
    )
    const m = 7
    for (let i = 0; i < m; i++) {
      const [a, b] = [0.06 + ((top - 0.06) * i) / m, 0.06 + ((top - 0.06) * (i + 1)) / m]
      s.lathe(
        tx,
        Y,
        tz,
        [
          [rr(a), a],
          [rr(b), b]
        ],
        i % 2 ? T.biel : A,
        n
      )
    }
  }
  for (const [y, a] of [
    [0.72, 0.5],
    [1.16, -0.5],
    [1.62, 0.5],
    [1.0, 3.4],
    [1.5, 2.2],
    [0.62, 2.5],
    [1.72, 3.7]
  ] as const) {
    const r = rr(y + 0.06) * Math.cos(PI / n) + 0.012
    const q = wall(tx + Math.sin(a) * r, tz + Math.cos(a) * r, a, Y + y)
    pane(s, q, 0, 0, 0.075, 0.13, random, {frame: kamienna ? '#5f6167' : '#33343c', lit: 1})
  }
  // Drzwi w sam raz na listonosza, który zgubił drogę
  const dz = tz + rr(0.16) + 0.008
  const wejscie = wall(tx, dz, 0, Y)
  s.box(tx, Y - 0.02, dz - 0.02, 0.24, 0.36, 0.09, kamienna ? '#8f8c85' : T.biel)
  s.gable(tx, Y + 0.34, dz - 0.01, 0.3, 0.09, 0.15, A, {along: 'z', wall: kamienna ? '#8f8c85' : T.biel})
  const futryna = {wide: 0.14, h: 0.27, y: 0.03, step: false, frame: '#5f6167', lamp: true}
  door(s, {...wejscie, z: dz + 0.026}, 0, kamienna ? '#7a3b35' : '#33506b', futryna)
  for (let i = 0; i < 4; i++) {
    const [y, oz] = [Y - 0.075 * i - 0.12, dz + 0.17 + i * 0.088]
    s.box(tx + 0.02 * (i % 2), y, oz, 0.26 - (i % 2) * 0.03, 0.14, 0.11, i % 2 ? '#a5a199' : '#b5b1a7')
  }

  // Galeryjka
  const g = Y + top
  s.lathe(
    tx,
    g,
    tz,
    [
      [rr(top), -0.1],
      [0.34, 0],
      [0.35, 0.05],
      [0, 0.05]
    ],
    [kamienna ? '#8f8c85' : T.biel, '#33343c', '#565a66'],
    n
  )
  const ring = Array.from({length: n + 1}, (_, i): Vec => {
    const a = (i / n) * TAU
    return [tx + Math.cos(a) * 0.325, g + 0.05, tz + Math.sin(a) * 0.325]
  })
  reling(s, ring, 0.15, kamienna ? '#e6e2d6' : '#33343c', {step: 0.5, r: 0.008})
  s.cylinder(tx, g + 0.05, tz, 0.19, 0.1, kamienna ? A : T.biel, {sides: 10})
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU
    const at = (y: number): Vec => [tx + Math.cos(a) * 0.18, g + y, tz + Math.sin(a) * 0.18]
    stick(s, at(0.15), at(0.44), 0.011, '#33343c')
  }
  s.cylinder(tx, g + 0.29, tz, 0.187, 0.014, '#33343c', {sides: 8})
  s.lathe(
    tx,
    g + 0.43,
    tz,
    [
      [0, 0],
      [0.24, 0],
      [0.23, 0.04],
      [0.15, 0.17],
      [0.05, 0.23],
      [0.05, 0.28],
      [0, 0.31]
    ],
    ['#4b505b', '#33343c', A, shade(A, 1.12), T.zolty, T.zolty],
    10
  )
  // Kurek na dachu to ryba, bo kogut miał chorobę morską
  s.box(tx, g + 0.7, tz, 0.012, 0.16, 0.012, '#33343c')
  s.add(fish(0.075, [T.zolty, '#e0a92e', T.zolty]), tx, g + 0.88, tz, 0.5 + v)
  // Soczewka obraca się tak samo jak ta w porcie
  const lampa = new Shape().look({season: 'czysty'})
  lampa.box(0, 0, 0, 0.06, 0.2, 0.13, '#33343c')
  neon(lampa, q => {
    for (const m of [1, -1]) {
      q.barrel(0.06 * m, 0.11, 0, 0.085, 0.06, '#fff6d8', {sides: 8})
      beam(q, [0.09 * m, 0.11, 0], [0.98 * m, 0.11, 0], 0.11, 0.11, '#fff1c0', {tip: 0.06})
    }
  })
  spin(s, {shape: lampa, x: tx, y: g + 0.17, z: tz, axis: 'y', spins: 120})
  neon(s, q => q.cylinder(tx, g + 0.15, tz, 0.05, 0.04, '#ffe9a8', {sides: 7}))

  // Skrzynka na listy: otwierana raz w roku, więc poczta czeka obok
  const [px, pz] = [0.24, 0.2]
  const py = grunt(wyspa, px, pz) - 0.06
  s.box(px, py, pz, 0.03, 0.44 - py, 0.03, T.drewnoC)
  s.box(px, 0.43, pz, 0.15, 0.1, 0.11, '#cf3a2e', {bottom: true})
  s.gable(px, 0.53, pz, 0.17, 0.045, 0.13, '#a82c22', {along: 'z', wall: '#cf3a2e'})
  plate(s, wall(px, pz + 0.055, 0, 0.43), 0, 0.06, 0.1, 0.014, '#33343c', 0.004)
  s.box(px - 0.02, 0.48, pz + 0.05, 0.07, 0.05, 0.02, T.biel).box(px + 0.03, 0.475, pz + 0.055, 0.05, 0.045, 0.02, '#dfe7ee')
  for (let i = 0; i < 7; i++) {
    const [a, r] = [i * 2.4, 0.05 + (i % 3) * 0.035]
    const papier = nth([T.biel, '#f0e2c4', '#dfe7ee'], i)
    const list = new Shape().look({season: 'czysty'}).box(0, 0, 0, 0.075, 0.01, 0.05, papier, {bottom: true})
    list.box(0.026, 0.01, -0.014, 0.014, 0.002, 0.014, '#cf3a2e')
    const [lx, lz] = [px + 0.02 + Math.cos(a) * r, pz + 0.07 + Math.sin(a) * r * 0.5]
    s.add(list, lx, grunt(wyspa, lx, lz) + 0.006 + i * 0.006, lz, i)
  }
  // Drabinka z wody i latarnik, który łowi kolację
  for (const k of [-0.05, 0.05]) stick(s, [tx + k, 0.14, 0.66], [tx + k, -0.5, 0.8], 0.011, '#d5dade')
  for (let i = 0; i < 6; i++) {
    const [y, oz] = [0.1 - i * 0.09, 0.668 + i * 0.0197]
    stick(s, [tx - 0.05, y, oz], [tx + 0.05, y, oz], 0.009, '#d5dade')
  }
  const ly = grunt(wyspa, -0.53, 0.24) - 0.01
  figure(s, -0.53, 0.24, 0.3, '#f0bf2a', {y: ly, hair: '#cfd0cc'})
  stick(s, [-0.52, ly + 0.15, 0.24], [-0.72, 0.58, 0.76], 0.008, T.drewnoC)
  stick(s, [-0.72, 0.58, 0.76], [-0.73, TAFLA, 0.84], 0.002, T.biel)
  // Łódka służbowa i foka, która nie jest na etacie, a pierwsza przychodzi do pracy
  s.add(statekModel('lodka', nth(['#2f78b7', '#c4392c', '#e0a92e', '#1f8f5f'], v)), 0.9, TAFLA, -0.12, PI / 2, 0.62)
  lina(s, [0.86, -0.12, 0.2], [0.5, grunt(wyspa, 0.5, 0.12), 0.12], 0.005)
  const [fx, fy, fz] = szczyty[0]!
  foka(s, fx, fy - 0.03, fz, -0.9 - v * 0.15)
  // Pranie między wieżą a skałą: dwie skarpety, każda z innego sztormu
  const slup = grunt(wyspa, 0.4, -0.3) - 0.06
  s.box(0.4, slup, -0.3, 0.022, 0.72 - slup, 0.022, T.drewnoC)
  const sznur = (t: number): Vec => [tx + 0.26 + (0.4 - tx - 0.26) * t, 0.84 - t * 0.14 - Math.sin(t * PI) * 0.03, -0.2 - t * 0.1]
  lina(s, sznur(0), sznur(0.5), 0.004)
  lina(s, sznur(0.5), sznur(1), 0.004)
  s.as({sway: 0.3, season: 'czysty'}, q => {
    for (const [i, c] of ['#cf3a2e', T.biel, '#2f78b0', '#f0bf2a'].entries()) {
      const [[ax, ay, az], [bx, by, bz]] = [sznur(0.14 + i * 0.2), sznur(0.27 + i * 0.2)]
      const h = i % 2 ? 0.14 : 0.1
      q.quad([ax, ay - h, az], [bx, by - h, bz], [bx, by, bz], [ax, ay, az], c)
      q.quad([bx, by - h, bz], [ax, ay - h, az], [ax, ay, az], [bx, by, bz], c)
    }
  })
  s.cylinder(tx + 0.2, Y, dz + 0.02, 0.035, 0.05, T.terakota, {sides: 6, r2: 0.045})
  s.as({season: 'lisc', sway: 0.1}, q => q.ico(tx + 0.2, Y + 0.08, dz + 0.02, 0.04, ['#6fa53c', '#7fb347'], {seed: 2}))
  const [mx, my, mz] = szczyty[3]!
  mewa(s, mx, my - 0.008, mz, 2.2)
  mewa(s, tx - 0.24, g + 0.2, tz + 0.2, random() * 6)
  shine(s, tx, tz + 0.5, 2.6, '#ffeab0', 0.75)
  return shine(s, tx, dz + 0.2, 0.7, '#ffd9a0', 0.7)
})

const farma = variants(2, v => {
  const s = new Shape()
  const miejsca = [
    [-2, -2],
    [2, -2],
    [0, 0],
    [-2, 2],
    [2, 2]
  ] as const
  const zolty = '#f2b922'
  for (const [i, [x, z]] of miejsca.entries()) {
    const c = v
      ? nth(
          [
            {guma: zolty, rant: '#cf3a2e', spod: '#a82c22', pas: '#cf3a2e'},
            {guma: zolty, rant: '#2f78b0', spod: '#235a86', pas: '#2f78b0'},
            {guma: '#5fa63c', rant: '#8cc95a', spod: '#33506b', pas: '#4f8f45'},
            {guma: zolty, rant: '#2f8a86', spod: '#22645f', pas: '#2f8a86'},
            {guma: zolty, rant: '#8a5fa8', spod: '#664680', pas: '#8a5fa8'}
          ],
          i
        )
      : {guma: i === 1 ? '#f5c43a' : zolty, rant: '#fbe08a', spod: '#8a5a22', pas: '#cf3a2e'}
    wiatrak(s, x, z, i, 3.62 + ((i * 3) % 5) * 0.07, c)
    shine(s, x, z + 0.15, 1.2, '#ffc27a', 0.7)
  }
  if (v) {
    // Środkowy but jest żabą: dziecięcy rozmiar 420
    for (const k of [-1, 1]) {
      s.ico(0.1 * k, 0.24, 0.12, 0.075, '#5fa63c', {detail: 1}).ico(0.104 * k, 0.262, 0.158, 0.055, T.biel, {detail: 1})
      s.ico(0.106 * k, 0.272, 0.202, 0.026, T.czern)
    }
    for (const k of [-1, 1]) stick(s, [0, 0.0, 0.374], [0.1 * k, 0.045, 0.345], 0.008, '#33506b')
  } else {
    // Jeden przecieka, więc dostał łatę
    s.as({gloss: 0.3}, q => q.box(2.165, 0.02, 1.93, 0.03, 0.15, 0.15, '#3f8fca', {bottom: true}))
    for (const a of [-0.05, 0.05]) for (const b of [0.045, 0.135]) s.box(2.183, b, 1.93 + a, 0.006, 0.01, 0.034, T.biel)
  }
  mewaWKasku(s, 0.1, 0.93, 0.13, -PI / 2 - 0.4)
  mewaWKasku(s, -2.17, 0.93, 2.06, 2.6)
  return s
})
const paprykarnia = variants(3, (v, random) => {
  const s = new Shape()
  const [mur, pas, akcent] = nth(
    [
      ['#f0e4ca', '#cf3a2e', '#33506b'],
      ['#b4604a', '#f2eee4', '#1f5f8f'],
      ['#dfe6dc', '#2f8a5c', '#b8502f']
    ] as const,
    v
  )
  const etykieta = ETYKIETY[v]!
  paving(s, 0, 0, 1.98, 1.98, 0.4, '#b7b1a4')
  const [x, z, w, d, h] = [0, -0.4, 1.76, 1.06, 0.76]
  shell(s, x, 0, z, w, h, d, mur)
  for (const k of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, w, d, k)
    const long = k % 2 ? d : w
    slab(s, q, 0, 0, long + 0.03, 0.09, 0.015, '#8d8a84', {bottom: false})
    slab(s, q, 0, h - 0.16, long + 0.016, 0.1, 0.008, pas)
    // Pilastry dzielą ścianę na przęsła, a w przęsłach stoją okna z drobnymi szybkami
    const n = k % 2 ? 2 : 4
    for (let i = 0; i <= n; i++) slab(s, q, (i / n - 0.5) * (long - 0.05), 0, 0.055, h - 0.02, 0.022, shade(mur, 0.92), {bottom: false})
    const rama = {frame: T.biel, lit: 0.9, bars: [1, 2], sill: '#a5a199'} as const
    if (k) for (const a of spread(n, long - 0.05)) pane(s, q, a, 0.2, 0.26, 0.3, random, rama)
  }
  flatRoof(s, x, h, z, w, d, v === 1 ? '#e6dfd0' : shade(pas, 0.96), {h: 0.07, t: 0.05, over: 0.03, floor: '#8f8e95'})

  // Rampa na prawo, biuro na lewo
  const f = wallOf(x, z, w, d, 0)
  const R = 0.13
  s.box(0.4, 0, 0.27, 0.98, R, 0.3, '#a5a199', {top: '#c3beb2'})
  for (let i = 0; i < 9; i++) plate(s, wall(0.4, 0.42, 0), -0.435 + i * 0.1088, R - 0.04, 0.1088, 0.036, i % 2 ? '#2b2c33' : '#f0bf2a')
  for (const k of [0.19, 0.65]) s.box(k, 0.03, 0.435, 0.05, 0.06, 0.03, '#26262e')
  s.quad([-0.44, 0.004, 0.42], [-0.09, R, 0.42], [-0.09, R, 0.14], [-0.44, 0.004, 0.14], '#b9b4a8')
  s.tri([-0.44, 0, 0.42], [-0.09, 0, 0.42], [-0.09, R, 0.42], '#a5a199')
  for (const [i, a] of [0.19, 0.65].entries()) {
    slab(s, f, a, R, 0.38, 0.42, 0.016, akcent, {bottom: false})
    if (i) {
      // Brama w połowie otwarta: widać światło i nic poza tym
      s.as({season: 'czysty'}, q => plate(q, f, a, R, 0.32, 0.16, '#6a4a34', 0.018, 1))
      for (let k = 0; k < 4; k++) slab(s, f, a, R + 0.16 + k * 0.055, 0.32, 0.048, 0.014, k % 2 ? '#dfe3e6' : '#cfd5d9', {from: 0.012})
    } else
      for (let k = 0; k < 7; k++) {
        slab(s, f, a, R + k * 0.054, 0.32, 0.047, 0.012, k % 2 ? '#dfe3e6' : '#cfd5d9', {from: 0.012, bottom: false})
      }
    slab(s, f, a, R + 0.44, 0.44, 0.022, 0.14, shade(akcent, 1.12))
    neon(s, q => slab(q, f, a, R + 0.405, 0.06, 0.028, 0.05, '#ffe2a8', {from: 0.016}))
  }
  door(s, f, -0.68, akcent, {wide: 0.19, h: 0.4, frame: T.biel, step: false, lamp: true, roof: akcent})
  pane(s, f, -0.33, 0.2, 0.25, 0.25, random, {frame: T.biel, lit: 1, bars: [1, 1], flowers: true})
  const neonowy = {deep: 0.035, pad: 0.04, neon: 0.95, wide: v === 2 ? 1.42 : 1.5}
  szyld(s, v === 2 ? 0.14 : 0, z + d / 2 + 0.035, 'PAPRYKARZ', 0, h + 0.05, 0.145, etykieta[0], '#fff4d6', neonowy)
  for (const k of [-0.62, 0.62]) s.box(k, h - 0.04, z + d / 2 + 0.02, 0.03, 0.05, 0.04, T.stal, {bottom: true})
  szyld(s, -0.31, z + d / 2 + 0.01, 'SKŁAD TAJNY', 0, 0.55, 0.045, '#fff4d6', '#23262d', {deep: 0.01, pad: 0.018, neon: 0.1})

  // Puszka na dachu
  const Y = h + 0.012
  if (v === 0) {
    const [px, pz, r, ph] = [-0.28, -0.44, 0.46, 0.5]
    s.cylinder(px, Y, pz, r * 1.08, 0.05, '#6d7684', {sides: 12, top: '#8b94a1'})
    s.add(puszka(r, ph, etykieta, {otwarta: true}), px, Y + 0.05, pz, 0.1)
    farsz(s, px, Y + ph - 0.02, pz, r * 0.93, 4)
    // Wieczko odgięte do tyłu: trzyma się na zawiasie z blachy, a od środka życzy smacznego
    const R0 = r * 0.95
    const wieko = new Shape().look({season: 'odsniezany', gloss: 0.5})
    wieko.cylinder(0, 0, 0, R0, 0.02, '#c3cad0', {sides: 16, top: '#aab2ba'})
    wieko.lathe(
      0,
      0,
      0,
      [
        [0, 0],
        [R0 * 0.72, 0],
        [R0 * 0.78, -0.014],
        [R0, 0]
      ],
      ['#dfe4e8', '#aab2ba', '#eef1f3'],
      16
    )
    wieko.add(obrecz(new Shape().look({gloss: 0.6}), 0, 0, 0, 0.08, 0.016, ['#8f98a2'], 8, 3), 0, 0.05, R0 * 0.5)
    const zawias = [px, Y + 0.05 + ph, pz - R0] as const
    s.add(turned(wieko, -1.66), zawias[0], zawias[1] + R0, zawias[2] - R0 * 0.088)
    const napis = wall(px, zawias[2] - R0 * 0.088 + 0.02, 0)
    letters(s, napis, 'SMACZNEGO', 0, zawias[1] + R0 * 1.06, 0.072, etykieta[0], {out: 0.012, bold: 1.4})
    // Widelec dla kogoś, kto przyjdzie głodny i duży
    const [a, b] = [
      [px + 0.16, Y + ph, pz + 0.1],
      [px + 0.62, Y + ph + 0.5, pz + 0.16]
    ] as const
    s.as({gloss: 0.7, season: 'odsniezany'}, q => {
      q.tube([a, b], 0.024, '#c9d0d6', {sides: 5})
      q.tube([b, [b[0] + 0.14, b[1] + 0.152, b[2] + 0.018]], 0.042, etykieta[0], {sides: 5})
    })
  } else if (v === 1) {
    // Puszka na obrotnicy: reklama, którą widać z każdej strony i z każdego statku
    const [px, pz, r, ph] = [-0.3, -0.44, 0.4, 0.5]
    s.cylinder(px, Y, pz, 0.34, 0.08, '#4b505b', {sides: 12, top: '#6d7684'}).cylinder(px, Y + 0.08, pz, 0.1, 0.1, '#c3cad0', {sides: 8})
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      neon(s, q => q.box(px + Math.cos(a) * 0.29, Y + 0.08, pz + Math.sin(a) * 0.29, 0.05, 0.03, 0.05, '#ffe2a8'))
    }
    const obrotowa = new Shape()
    obrotowa.cylinder(0, -0.03, 0, 0.36, 0.03, '#aab2ba', {sides: 12}).add(puszka(r, ph, etykieta, {razy: 2}))
    spin(s, {shape: obrotowa, x: px, y: Y + 0.2, z: pz, axis: 'y', spins: 42})
  } else {
    // Puszka przechylona za mocno. Sprzątanie jest zaplanowane na wtorek.
    const [px, pz, r, ph, lean] = [-0.12, -0.46, 0.38, 0.54, 0.72]
    const spod = Y + r * Math.sin(lean) + 0.02
    s.box(px + 0.2, Y, pz, 0.14, 0.34, 0.4, T.drewnoC, {taper: 0.8}).box(px - 0.06, Y, pz, 0.12, 0.16, 0.44, T.drewno, {taper: 0.8})
    s.add(turned(puszka(r, ph, etykieta, {otwarta: true}), 0.1, 0, lean), px, spod, pz)
    const masa = new Shape()
    farsz(masa, 0, ph - 0.05, 0, r * 0.93, 7)
    s.add(turned(masa, 0.1, 0, lean), px, spod, pz)
    // Masa schodzi z krawędzi na dach, a z dachu na ścianę obok szyldu
    const [lx, ly] = [px - ph * Math.sin(lean) - r * Math.cos(lean) * 0.86, spod + ph * Math.cos(lean) - r * Math.sin(lean) * 0.86]
    jezor(s, 'z', [
      [lx + 0.16, ly + 0.14, pz, 0.3],
      [lx, ly + 0.05, pz, 0.34],
      [lx - 0.04, ly - 0.14, pz, 0.3],
      [lx - 0.02, Y + 0.02, pz, 0.36]
    ])
    jezor(s, 'x', [
      [-0.68, Y + 0.09, z + 0.3, 0.34],
      [-0.72, h + 0.09, z + d / 2 - 0.03, 0.3],
      [-0.74, h + 0.05, z + d / 2 + 0.045, 0.25],
      [-0.75, h - 0.1, z + d / 2 + 0.05, 0.19],
      [-0.76, h - 0.21, z + d / 2 + 0.04, 0.13],
      [-0.765, h - 0.25, z + d / 2 + 0.03, 0.06]
    ])
    s.as({season: 'czysty', gloss: 0.35}, q => q.ico(-0.77, h - 0.31, z + d / 2 + 0.04, 0.03, '#dd7434', {squash: 1.3}))
    farsz(s, -0.58, Y + 0.02, -0.2, 0.3, 8)
  } // Komin, świetlik i wywietrzniki
  stack(s, 0.68, 0, -0.78, 1.78, 0.12, v === 1 ? '#8a4a3a' : T.cegla)
  for (const [px, pz] of [
    [0.34, -0.2],
    [0.34, -0.5]
  ] as const) {
    s.cylinder(px, Y, pz, 0.045, 0.12, T.blacha, {sides: 7})
    s.lathe(
      px,
      Y + 0.12,
      pz,
      [
        [0, 0],
        [0.085, 0],
        [0.07, 0.03],
        [0, 0.07]
      ],
      [T.stal, '#c3cad0', '#aab2ba'],
      8
    )
  }
  glass(s, q => {
    q.quad([0.5, Y + 0.1, -0.36], [0.74, Y + 0.1, -0.36], [0.74, Y + 0.16, -0.58], [0.5, Y + 0.16, -0.58], '#7ea6b8', 1)
  })
  s.box(0.62, Y, -0.47, 0.28, 0.1, 0.25, T.biel)

  // Podwórko: palety, skrzynki z rybą, worek z ziarnem i kontrola jakości na czterech łapach
  const kolory = [etykieta[0], etykieta[1], etykieta[0]] as const
  paleta(s, 0.26, 0.27, R, 2, kolory)
  paleta(s, 0.72, 0.7, 0, 2, kolory, 0.2)
  paleta(s, 0.26, 0.76, 0, 2, kolory, -0.12)
  for (const [i, [px, py, pz]] of (
    [
      [-0.82, 0, 0.42],
      [-0.8, 0.1, 0.43],
      [-0.58, 0, 0.44]
    ] as const
  ).entries()) {
    s.box(px, py, pz, 0.2, 0.09, 0.15, nth(['#2f78b0', '#3f8fca', '#2f78b0'], i), {top: '#dff2fa', bottom: true})
    if (i) s.add(fish(0.065, ['#8fa3b0', '#c3d2dc', '#6f8fa8']), px, py + 0.115, pz, 0.4 - i * 0.5)
  }
  for (const [i, [px, pz]] of (
    [
      [-0.84, 0.72],
      [-0.68, 0.8]
    ] as const
  ).entries()) {
    const worek = [
      [0.07, 0],
      [0.085, 0.07],
      [0.07, 0.15],
      [0.03, 0.17],
      [0.045, 0.2]
    ] as const
    s.lathe(px, 0, pz, worek, ['#dcc79a', '#e3d2ae', '#d3bb88', '#dcc79a'], 7, i)
    if (!i) for (let k = 0; k < 3; k++) s.box(px - 0.02 + k * 0.02, 0.17, pz, 0.012, 0.09 + k * 0.012, 0.012, '#e0b04a')
  }
  s.box(-0.5, 0, 0.78, 0.2, 0.08, 0.16, T.drewnoJ, {top: '#6f4a2c'})
  for (let i = 0; i < 4; i++) {
    const warzywo = papryka(0.034, nth(['#e0452c', '#f0bf2a', '#e0452c', '#4f8f45'], i))
    s.add(warzywo, -0.57 + (i % 3) * 0.065, 0.06 + (i > 2 ? 0.03 : 0), 0.75 + (i % 2) * 0.06, i)
  }
  figure(s, 0.52, 0.27, 0.33, T.biel, {y: R, hair: '#cfd0cc'})
  figure(s, -0.18, 0.62, 0.33, akcent, {hair: '#f0bf2a'})
  // Wózek, na którym od rana jedzie jedna puszka
  s.box(-0.02, 0.05, 0.7, 0.24, 0.02, 0.17, '#cf3a2e', {bottom: true})
  for (const a of [-0.08, 0.08])
    for (const b of [-0.07, 0.07]) s.barrel(-0.02 + a, 0.028, 0.7 + b, 0.028, 0.02, '#26262e', {along: 'z', sides: 6})
  stick(s, [-0.13, 0.06, 0.64], [-0.17, 0.27, 0.64], 0.008, STAL)
  stick(s, [-0.13, 0.06, 0.76], [-0.17, 0.27, 0.76], 0.008, STAL)
  stick(s, [-0.17, 0.27, 0.64], [-0.17, 0.27, 0.76], 0.008, STAL)
  const puszeczka = [
    [0.065, 0],
    [0.065, 0.02],
    [0.065, 0.07],
    [0.065, 0.09],
    [0, 0.09]
  ] as const
  s.lathe(0.02, 0.07, 0.7, puszeczka, ['#c3cad0', etykieta[0], '#c3cad0', '#dfe4e8'], 8)
  // Kot
  s.as({season: 'czysty'}, q => {
    q.box(-0.36, 0, 0.58, 0.08, 0.1, 0.15, '#d98a2e', {taper: 0.85}).box(-0.37, 0.09, 0.64, 0.08, 0.07, 0.065, '#d98a2e')
    for (const k of [1, -1]) q.box(-0.37 + 0.024 * k, 0.155, 0.64, 0.022, 0.03, 0.02, '#d98a2e', {taper: 0.2})
    stick(q, [-0.36, 0.03, 0.51], [-0.3, 0.14, 0.45], 0.012, '#c47a24')
  })
  lampaMorska(s, -0.92, 0.92, 0, 0.7)
  mewa(s, 0.5, h + 0.1, z + d / 2 - 0.02, random() * 6)
  shine(s, 0.4, 0.5, 1.2, '#ffd9a0', 0.9)
  return shine(s, -0.2, -0.1, 1.3, '#ffdf9c', 0.6)
})
export const MODELE_MORZE: Record<string, (seed: number) => Shape> = {
  'hodowla-ryb': hodowla,
  paprykarnia,
  'latarnia-skala': latarnia,
  'farma-wiatrowa': farma
}
