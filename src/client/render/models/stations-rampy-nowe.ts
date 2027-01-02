import {Shape, shade, type Vec} from '../kit.ts'
import {door, figure, letters, neon, plate, shell, sign, slab, T, wall, wallOf} from './miasto/klocki.ts'
import {chodnik} from './stations-autobus.ts'
import * as K from './stations-czesci.ts'
import {krawedz} from './stations-rampy.ts'
import {flat, stick} from './tools.ts'

/** Dwie rampy uliczne z 0.14: pół arbuza i karton z kaczką. Sterty i wózki stawia `render/zapasy.ts`, tak jak przy starszych. */

type Work = K.Work

/** Trójkąt licem od środka bryły, więc kolejność punktów nie ma znaczenia */
function lico(s: Shape, [a, b, c]: readonly [Vec, Vec, Vec], srodek: Vec, color: string, glow = 0): void {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const
  const d = n[0] * (a[0] - srodek[0]) + n[1] * (a[1] - srodek[1]) + n[2] * (a[2] - srodek[2])
  if (d >= 0) s.tri(a, b, c, color, glow)
  else s.tri(a, c, b, color, glow)
}

// --- Giełda pod Arbuzem ---

interface Arbuz {
  x: number
  y: number
  /** Ściana z miąższem, przodem do ulicy */
  z: number
  rx: number
  ry: number
  deep: number
  miazsz: string
}
/** Na ile radianów poniżej środka arbuz dotyka ziemi */
const SIEDZI = 0.36
const SEGMENTY = 44
const SKORKA = ['#2f6b35', '#7fb04a', '#3a7a3c', '#8fbd55'] as const
/** Ktoś już ugryzł: od którego do którego kąta i jak głęboko */
const KES = {od: 0.48, do: 1.16, ile: 0.3}

function polArbuza(s: Shape, {x, y, z, rx, ry, deep, miazsz}: Arbuz): void {
  const y0 = y + ry * Math.sin(SIEDZI)
  const kat = (i: number): number => -SIEDZI + (i / SEGMENTY) * (Math.PI + 2 * SIEDZI)
  const kes = (i: number): number => {
    const t = (kat(i) - KES.od) / (KES.do - KES.od)
    // Dwa ząbki na brzegu, żeby było widać zęby, a nie dziurę
    return t <= 0 || t >= 1 ? 0 : KES.ile * Math.sqrt(Math.sin(t * Math.PI)) * (0.66 + 0.34 * Math.abs(Math.sin(t * Math.PI * 2)))
  }
  const at = (i: number, k: number, pz: number): Vec => [x + Math.cos(kat(i)) * rx * k, y0 + Math.sin(kat(i)) * ry * k, pz]
  const srodek: Vec = [x, y0, z + deep * 0.4]
  const przed: Vec = [x, y0, z + 1]
  // Przekrój: miąższ, biała warstwa i skórka
  for (let i = 0; i < SEGMENTY; i++) {
    const r = [1 - kes(i), 1 - kes(i + 1)] as const
    const pas = (od: number, doK: number, color: string): void => {
      const [a0, a1] = [Math.min(od, r[0]), Math.min(od, r[1])]
      const [b0, b1] = [Math.min(doK, r[0]), Math.min(doK, r[1])]
      if (b0 - a0 < 0.001 && b1 - a1 < 0.001) return
      lico(s, [at(i, a0, z), at(i + 1, b1, z), at(i, b0, z)], przed, color)
      if (a0 > 0) lico(s, [at(i, a0, z), at(i + 1, a1, z), at(i + 1, b1, z)], przed, color)
    }
    s.look({season: 'czysty'})
    pas(0, 0.55, shade(miazsz, 1.07))
    pas(0.55, 0.85, miazsz)
    pas(0.85, 0.92, '#f3efd2')
    pas(0.92, 1, '#2f6b35')
    s.look()
  }
  // Skorupa: pasy biegną od ogonka, a ugryzienie jest skosem przez miąższ
  const KROKI = 5
  const promien = (i: number, k: number): number => {
    const t = (k / KROKI) * (Math.PI / 2)
    return Math.cos(t) * (1 - kes(i) * Math.max(0, 1 - k * 0.62))
  }
  const glab = (k: number): number => z + deep * Math.sin((k / KROKI) * (Math.PI / 2))
  for (let k = 0; k < KROKI; k++)
    for (let i = 0; i < SEGMENTY; i++) {
      const ugryzione = k < 2 && kes(i) + kes(i + 1) > 0.05
      const color = ugryzione ? shade(miazsz, 0.94) : SKORKA[((i >> 1) + (k % 2 && i % 5 === 0 ? 1 : 0)) % 4]!
      const [a, b] = [at(i, promien(i, k), glab(k)), at(i + 1, promien(i + 1, k), glab(k))]
      const [c, d] = [at(i + 1, promien(i + 1, k + 1), glab(k + 1)), at(i, promien(i, k + 1), glab(k + 1))]
      s.look({season: ugryzione ? 'czysty' : 'zwykly'})
      lico(s, [a, b, c], srodek, color)
      if (k < KROKI - 1) lico(s, [a, c, d], srodek, color)
    }
  s.look()
}

/** Mały arbuz na stos albo do skrzynki */
function melon(s: Shape, x: number, y: number, z: number, r: number, i: number): void {
  s.as({season: 'czysty', gloss: 0.35}, q => q.ico(x, y + r * 0.92, z, r, SKORKA, {seed: i, detail: 0, squash: 0.94}))
}

/** Żarówki na sznurze między słupkami: giełda rusza o czwartej rano, po ciemku */
function zarowki(s: Shape, a: Vec, b: Vec, n: number): void {
  let prev = a
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const zwis = Math.sin(t * Math.PI) * 0.09
    const p: Vec = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - zwis, a[2] + (b[2] - a[2]) * t]
    stick(s, prev, p, 0.005, '#26282f')
    if (i < n) neon(s, q => q.ico(p[0], p[1] - 0.025, p[2], 0.024, i % 3 ? '#ffe2a0' : '#ffb35c', {seed: i}), 0.95)
    prev = p
  }
}

function arbuz(w: Work): void {
  const {s, v, top} = w
  chodnik(w, 2.98, 1.48)
  // Podest na palety, z desek po skrzynkach
  s.look({season: 'odsniezany'})
  s.box(-0.95, top, 0.97, 1.02, 0.05, 0.96, '#8a6238', {top: '#a87b48'})
  for (let i = 0; i < 8; i++) flat(s, -0.95, top + 0.0515, 0.55 + i * 0.12, 1.0, 0.1, ['#b98a55', '#a87b48', '#c79a63'][(i * 5 + v) % 3]!)
  krawedz(s, -0.95, top + 0.004, 0.488, 1.02, 0.042)
  s.look()
  for (const [px, pz] of [
    [-1.43, 0.53],
    [-0.45, 0.53],
    [-0.45, 1.42],
    [-1.43, 1.42]
  ] as const)
    s.look({season: 'odsniezany'}).box(px, top, pz, 0.034, 0.84, 0.034, '#6f4a2c', {top: '#a8753f'}).look()
  const y = top + 0.82
  zarowki(s, [-1.43, y, 0.53], [-0.45, y, 0.53], 7)
  zarowki(s, [-0.45, y, 1.42], [-1.43, y, 1.42], 7)
  zarowki(s, [-1.43, y, 1.42], [-1.43, y, 0.53], 6)
  zarowki(s, [-0.45, y, 0.53], [-0.45, y, 1.42], 6)

  // Pół arbuza z dwoma dokami w miąższu; pestki to okienka
  const miazsz = ['#e2483d', '#e8553f', '#dd3f46', '#f0b22c'][v]!
  const a: Arbuz = {x: 0.64, y: top, z: 0.9, rx: 0.8, ry: 0.79, deep: 0.56, miazsz}
  polArbuza(s, a)
  const f = wall(a.x, a.z, Math.PI, top)
  for (const [i, px] of [-0.22, 0.24].entries()) {
    s.look({season: 'odsniezany'})
    slab(s, f, px, 0, 0.38, 0.43, 0.014, '#26282f')
    s.as({neon: 0.7, season: 'czysty'}, q => plate(q, f, px, 0.04, 0.3, 0.34, '#ffd89a', 0.0165))
    for (let k = 0; k < 2 + i * 4; k++) plate(s, f, px, 0.34 - k * 0.046, 0.3, 0.041, k % 2 ? '#e7ebe0' : '#cfd8c6', 0.019)
    for (const e of [-0.19, 0.19]) slab(s, f, px + e, 0, 0.035, 0.1, 0.055, '#26282f')
    s.look()
  }
  sign(s, f, 'OD 4 RANO', 0.02, 0.535, 0.066, '#2f6b35', '#fff3d0', {deep: 0.018, neon: 0.7})
  const pestka = (px: number, py: number, r: number, glow: number): void => {
    const p = (b: number, c: number): Vec => [a.x - px + b, top + py + c, a.z - 0.006]
    s.as({season: 'czysty', gloss: 0.7}, q => {
      q.quad(p(-r, 0), p(0, r * 1.9), p(r, 0), p(0, -r), glow ? '#4a2b2c' : '#241a1e', glow)
    })
  }
  for (const [px, py, r, g] of [
    [0, 0.84, 0.05, 1],
    [0.26, 0.75, 0.045, 1],
    [-0.24, 0.72, 0.045, 1],
    [0.47, 0.57, 0.04, 1],
    [0.5, 0.3, 0.035, 0],
    [-0.5, 0.33, 0.035, 0],
    [-0.47, 0.55, 0.03, 0],
    [0.13, 0.66, 0.026, 0],
    [-0.1, 0.68, 0.026, 0],
    [0.14, 0.95, 0.026, 0]
  ] as const)
    pestka(px, py, r, g)
  // Ogonek zakręcony jak sprężyna i listek
  s.look({season: 'czysty'})
  s.tube(
    Array.from({length: 9}, (_, i): Vec => [
      0.64 + Math.sin(i * 1.3) * 0.045 - 0.1,
      top + 0.7 + i * 0.05,
      1.4 - Math.cos(i * 1.3) * 0.045 - 0.05
    ]),
    0.016,
    '#5a7a35',
    {sides: 5}
  )
  K.plat(s, [0.56, top + 0.98, 1.34], [0.72, top + 1.02, 1.24], [0.9, top + 1.05, 1.34], [0.74, top + 1.02, 1.42], '#5f9a3f')
  s.look()

  // Przed wejściem: stos arbuzów, waga, skrzynka pomarańczy i ugryziony kawałek
  for (const [i, [px, pz, py]] of (
    [
      [-0.27, 0.66, 0],
      [-0.1, 0.66, 0],
      [-0.19, 0.8, 0],
      [-0.19, 0.7, 0.135]
    ] as const
  ).entries())
    melon(s, px, top + py, pz, 0.083, i + v)
  s.look({season: 'odsniezany'})
  s.box(1.32, top, 0.62, 0.24, 0.1, 0.19, '#a8753f', {top: '#6f4a2c'})
  for (let i = 0; i < 6; i++)
    s.as({season: 'czysty'}, q => q.ico(1.24 + (i % 3) * 0.08, top + 0.115, 0.58 + Math.floor(i / 3) * 0.085, 0.04, '#f0912c', {seed: i}))
  s.box(0.64, top, 0.64, 0.2, 0.03, 0.17, '#4d5566', {top: '#8d97a5'}).box(0.64, top + 0.03, 0.72, 0.035, 0.24, 0.03, '#3f86c4')
  s.box(0.64, top + 0.25, 0.71, 0.13, 0.11, 0.045, '#3f86c4', {bottom: true})
  s.as({neon: 0.35, season: 'czysty'}, q => plate(q, wall(0.64, 0.687, Math.PI), 0, top + 0.265, 0.1, 0.08, '#fbf3d4', 0.002))
  melon(s, 0.64, top + 0.03, 0.63, 0.07, 9)
  s.look()
  figure(s, 0.14, 0.66, 0.3, '#3f9a6a', {y: top, hair: '#d8d2c4'})
  figure(s, 1.05, 0.6, 0.28, '#c8322a', {y: top, hair: '#5a4130'})
  w.boards.push({x: 0.64, y: top + 1.26, z: 1.0, w: 1.05, h: 0.15})
  for (const e of [-0.36, 0.36]) stick(s, [0.64 + e, top + 0.88, 1.03], [0.64 + e, top + 1.26, 1.01], 0.011, '#39424e')
  w.lamps.push({x: -0.95, z: 0.9, r: 1.7, color: '#ffce86', power: 1}, {x: 0.64, z: 0.5, r: 1.5, color: '#ffd89a', power: 0.9})
}

// --- Sortownia „Awizo” ---

const KARTON = '#cb9a5e'
const TASMA = '#e6cd98'

/** Kaczka z wanny, tylko wielka, w czapce kuriera. Dziobem do ulicy. */
function kaczka(s: Shape, x: number, y: number, z: number): void {
  s.as({season: 'czysty', gloss: 0.45}, q => {
    q.ico(x + 0.06, y - 0.06, z + 0.12, 0.52, ['#f2ae12', '#f6b91e', '#eda60c'], {detail: 1, squash: 0.72})
    q.ico(x, y + 0.48, z - 0.1, 0.33, ['#f6b91e', '#f2ae12', '#f9c22c'], {detail: 1})
    // Kuperek
    q.lathe(
      x + 0.3,
      y + 0.1,
      z + 0.46,
      [
        [0.16, 0],
        [0.1, 0.16],
        [0, 0.3]
      ],
      '#f2ae12',
      6
    )
    for (const [py, h, l] of [
      [0.4, 0.05, 0.24],
      [0.35, 0.05, 0.19]
    ] as const)
      q.box(x, y + py, z - 0.44 - (l - 0.19) * 0.4, 0.3, h, l, py > 0.38 ? '#ea6f12' : '#c4560c', {taper: 0.82, bottom: true})
    for (const e of [-1, 1]) {
      q.ico(x + e * 0.15, y + 0.58, z - 0.37, 0.062, '#1d1f29', {detail: 0})
      q.ico(x + e * 0.14, y + 0.605, z - 0.425, 0.02, '#ffffff', {detail: 0})
    }
  })
  // Czapka z daszkiem, trochę za mała
  s.as({season: 'odsniezany'}, q => {
    q.lathe(
      x,
      y + 0.7,
      z - 0.06,
      [
        [0.25, 0],
        [0.255, 0.07],
        [0.2, 0.17],
        [0, 0.21]
      ],
      ['#1d3157', '#27406f', '#27406f'],
      12
    )
    q.box(x, y + 0.7, z - 0.36, 0.34, 0.022, 0.2, '#14233f', {bottom: true})
    plate(q, wall(x, z - 0.315, Math.PI, y), 0, 0.735, 0.13, 0.07, '#f6c915', 0.004)
  })
}

/** Paczka z taśmą: każda inna, bo każda jedzie gdzie indziej */
function paczka(s: Shape, x: number, y: number, z: number, w: number, h: number, d: number, i: number): void {
  const color = ['#c9985c', '#b98a50', '#d5a86d', '#e9e2d2'][i % 4]!
  s.look({season: 'odsniezany'}).box(x, y, z, w, h, d, color, {top: shade(color, 1.08)})
  flat(s, x, y + h + 0.002, z, w * 0.2, d, TASMA)
  plate(s, wall(x, z - d / 2, Math.PI, y), 0, h * 0.5, w * 0.2, h * 0.5, TASMA, 0.002)
  plate(s, wall(x, z - d / 2, Math.PI, y), w * 0.26, h * 0.16, w * 0.3, h * 0.26, '#f7f5ee', 0.003)
  s.look()
}

/** Taśmociąg od doku do krawężnika: rolki i paczki, które jadą same */
function rolki(s: Shape, x: number, y: number, z0: number, z1: number, i: number): void {
  s.look({season: 'odsniezany'})
  const [mid, l] = [(z0 + z1) / 2, z1 - z0]
  for (const e of [-1, 1]) {
    s.box(x + e * 0.15, y + 0.085, mid, 0.025, 0.045, l, '#f0a82a', {bottom: true})
    for (const z of [z0 + 0.06, mid, z1 - 0.06]) s.box(x + e * 0.15, y, z, 0.022, 0.09, 0.022, '#4d5566')
  }
  const n = Math.round(l / 0.075)
  for (let k = 0; k < n; k++)
    s.box(x, y + 0.095, z0 + ((k + 0.5) * l) / n, 0.27, 0.018, 0.042, k % 2 ? '#aeb5bd' : '#c3c9d0', {bottom: true})
  s.look()
  paczka(s, x + 0.01, y + 0.114, z0 + 0.17, 0.2, 0.13, 0.17, i)
  paczka(s, x - 0.02, y + 0.114, z0 + 0.44, 0.16, 0.19, 0.15, i + 1)
}

function karton(w: Work): void {
  const {s, v, top} = w
  chodnik(w, 4.98, 3.47)
  const akcent = ['#1d3157', '#a8352c', '#2f6b45', '#6a3f7a'][v]!
  // Plac z polami na towar i pas dla wózków
  s.look({season: 'odsniezany'})
  flat(s, -1.55, top + 0.002, 1.95, 1.84, 2.6, '#8f9198')
  for (let i = 0; i < 4; i++) flat(s, -2.45 + i * 0.6, top + 0.004, 1.95, 0.022, 2.1, '#f6c915')
  for (let i = 0; i < 4; i++) flat(s, -1.55, top + 0.004, 0.92 + i * 0.68, 1.82, 0.022, '#f6c915')
  flat(s, 0, top + 0.002, 0.62, 4.8, 0.2, '#7f818a')
  for (let i = 0; i < 18; i++) flat(s, -2.3 + i * 0.27, top + 0.004, 0.62, 0.13, 0.018, '#f6c915')
  s.look()

  // Karton wielkości hali. Wieko otwarte, bo ktoś nie doczytał.
  const [x, z, sz, gl, h] = [0.94, 2.52, 2.88, 1.66, 1.14]
  const [lewy, prawy, przod, tyl] = [x - sz / 2, x + sz / 2, z - gl / 2, z + gl / 2]
  const wieko = top + h
  shell(s, x, top, z, sz, h, gl, KARTON, shade(KARTON, 0.94))
  // Wnętrze: ścianki od środka i styropianowe chrupki
  const dno = wieko - 0.3
  for (const [a, b] of [
    [
      [lewy, przod],
      [prawy, przod]
    ],
    [
      [prawy, przod],
      [prawy, tyl]
    ],
    [
      [prawy, tyl],
      [lewy, tyl]
    ],
    [
      [lewy, tyl],
      [lewy, przod]
    ]
  ] as const) {
    const q = [
      [a[0], dno, a[1]],
      [b[0], dno, b[1]],
      [b[0], wieko, b[1]],
      [a[0], wieko, a[1]]
    ] as const satisfies readonly Vec[]
    // Licem do środka, więc liczy się od punktu po drugiej stronie ściany
    const za: Vec = [a[0] * 2 - x, dno, a[1] * 2 - z]
    lico(s, [q[0], q[1], q[2]], za, '#a87c48')
    lico(s, [q[0], q[2], q[3]], za, '#a87c48')
  }

  flat(s, x, dno, z, sz, gl, '#8a6238')
  s.look({season: 'odsniezany'})
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399
    const r = Math.sqrt((i + 0.5) / 26)
    const [px, pz] = [x + Math.cos(a) * r * (sz / 2 - 0.15), z + Math.sin(a) * r * (gl / 2 - 0.15)]
    s.ico(px, dno + 0.05, pz, 0.12 + (i % 3) * 0.022, ['#f4f1e8', '#e7e2d4', '#fbf9f2'], {
      seed: i,
      jag: 0.2,
      squash: 0.8
    })
  }
  s.look()
  kaczka(s, 0.1, dno + 0.16, 2.56)
  paczka(s, 1.95, dno + 0.06, 2.95, 0.5, 0.34, 0.4, 3)
  paczka(s, 1.5, dno + 0.04, 2.2, 0.36, 0.28, 0.32, 1)

  // Klapy: przednia i prawa wiszą, lewa odstaje, a tylna stoi i robi za szyld
  const f = wallOf(x, z, sz, gl, 2, top)
  slab(s, f, 0, h - 0.34, sz - 0.02, 0.34, 0.03, shade(KARTON, 1.06), {bottom: true})
  slab(s, wallOf(x, z, sz, gl, 1, top), 0, h - 0.42, gl - 0.02, 0.42, 0.03, shade(KARTON, 1.02), {bottom: true})
  K.plat(
    s,
    [lewy - 0.3, wieko - 0.17, tyl - 0.04],
    [lewy - 0.3, wieko - 0.17, przod + 0.04],
    [lewy, wieko, przod],
    [lewy, wieko, tyl],
    shade(KARTON, 1.1)
  )
  K.plat(
    s,
    [lewy + 0.02, wieko, tyl],
    [prawy - 0.02, wieko, tyl],
    [prawy - 0.06, wieko + 0.62, tyl + 0.12],
    [lewy + 0.06, wieko + 0.62, tyl + 0.12],
    shade(KARTON, 0.96),
    shade(KARTON, 1.08)
  )
  // Taśma pakowa przez środek i napisy, których nikt nie posłuchał
  plate(s, f, 0, h - 0.34, 0.2, 0.34, TASMA, 0.033)
  sign(s, f, 'AWIZO', 0.84, h - 0.17, 0.19, null, akcent, {deep: 0.03, neon: 0})
  neon(s, q => letters(q, f, 'AWIZO', 0.84, h - 0.17, 0.19, '#fff3d0', {out: 0.037, bold: 1.5}), 0.75)
  letters(s, f, 'NIE OTWIERAĆ', -0.76, h - 0.17, 0.115, '#a8352c', {out: 0.037, bold: 1.4})
  for (const side of [1, 3] as const) {
    const q = wallOf(x, z, sz, gl, side, top)
    // Strzałki „tą stroną do góry” pokazują w dół
    for (const a of [-0.5, -0.24]) {
      const at = (b: number, c: number): Vec => [q.x + q.rx * (a + b) + q.ox * 0.008, top + c, q.z + q.rz * (a + b) + q.oz * 0.008]
      s.tri(at(0, 0.18), at(0.1, 0.34), at(-0.1, 0.34), '#3a2c20')
      plate(s, q, a, 0.33, 0.06, 0.2, '#3a2c20', 0.008)
    }
    letters(s, q, 'GÓRA', -0.37, 0.12, 0.07, '#3a2c20', {out: 0.008})
    // Etykieta z kodem kreskowym
    plate(s, q, 0.38, 0.14, 0.6, 0.44, '#f7f5ee', 0.006)
    for (let i = 0; i < 13; i++) plate(s, q, 0.15 + i * 0.038, 0.19, i % 3 ? 0.012 : 0.022, 0.2, '#23262e', 0.009)
    letters(s, q, 'GDZIEŚ', 0.38, 0.48, 0.08, '#23262e', {out: 0.009})
  }
  // Od tyłu też widać, że to paczka: taśma, adres i nalepka
  const g = wallOf(x, z, sz, gl, 0, top)
  plate(s, g, 0, 0, 0.2, h, TASMA, 0.005)
  slab(s, g, 0, h - 0.06, sz, 0.06, 0.02, shade(KARTON, 1.08), {bottom: true})
  letters(s, g, 'AWIZO', -0.78, 0.66, 0.24, akcent, {out: 0.008, bold: 1.5})
  letters(s, g, 'KACZKA. 1 SZT.', -0.78, 0.38, 0.1, '#3a2c20', {out: 0.008})
  plate(s, g, 0.82, 0.3, 0.78, 0.52, '#f7f5ee', 0.006)
  letters(s, g, 'DO: GDZIEŚ', 0.82, 0.71, 0.085, '#23262e', {out: 0.009})
  for (let i = 0; i < 17; i++) plate(s, g, 0.52 + i * 0.037, 0.36, i % 3 ? 0.012 : 0.022, 0.24, '#23262e', 0.009)
  // Trzy doki z rolkami do samej ulicy
  for (const [i, dx] of [0.86, 0, -0.86].entries()) {
    s.look({season: 'odsniezany'})
    slab(s, f, dx, 0, 0.56, 0.56, 0.016, akcent)
    s.as({neon: 0.75, season: 'czysty'}, q => plate(q, f, dx, 0.02, 0.44, 0.46, '#ffd89a', 0.0185))
    for (let k = 0; k < 2 + ((i * 2 + v) % 4); k++) plate(s, f, dx, 0.44 - k * 0.052, 0.44, 0.047, k % 2 ? '#c3c9d0' : '#aeb5bd', 0.021)
    for (const e of [-0.27, 0.27]) slab(s, f, dx + e, 0, 0.045, 0.13, 0.07, '#26282f')
    s.look()
    letters(s, f, String(i + 1), dx, 0.52, 0.07, '#fff3d0', {out: 0.019, bold: 1.5})
    rolki(s, x - dx, top, 0.86, przod - 0.02, i + v)
  }
  door(s, f, -1.3, T.zielen, {wide: 0.15, h: 0.34, y: 0, frame: T.biel, step: false, lamp: true})
  w.boards.push({x: 1.52, y: wieko + 0.36, z: tyl + 0.02, w: 1.35, h: 0.2})

  // Paczka „ostrożnie”, na której ktoś usiadł, i ci, którzy szukają winnego
  s.look({season: 'odsniezany'})
  s.box(-0.34, top, 1.12, 0.4, 0.09, 0.32, '#c9985c', {taper: 0.86, top: '#d5a86d'})
  flat(s, -0.34, top + 0.092, 1.12, 0.07, 0.27, TASMA)
  s.look()
  letters(s, wall(-0.34, 0.965, Math.PI, top), 'SZKŁO', 0, 0.045, 0.05, '#a8352c', {out: 0.004})
  figure(s, -0.3, 1.45, 0.3, '#f0a020', {y: top, hair: '#f4f1e8'})
  figure(s, 0.5, 1.15, 0.29, akcent, {y: top, hair: '#5a4130'})
  figure(s, 1.38, 1.2, 0.3, '#f0a020', {y: top, hair: '#f0bf2a'})
  paczka(s, 1.38, top + 0.13, 1.06, 0.15, 0.11, 0.12, 0)
  figure(s, 2.28, 0.98, 0.29, '#9ad03a', {y: top, hair: '#c98a3f'})
  for (const [i, [px, pz, a]] of (
    [
      [2.28, 1.32, 0.3],
      [-0.62, 3.3, 0.26],
      [-0.66, 2.98, 0.22]
    ] as const
  ).entries())
    paczka(s, px, top, pz, a, a * 0.8, a * 0.9, i + v)
  K.lampAt(w, K.newLamp(), -2.4, 0.86)
  K.lampAt(w, K.newLamp(), -2.4, 3.34)
  K.lampAt(w, K.newLamp(), 2.4, 0.8)
  w.lamps.push(
    {x: 0.94, z: 1.2, r: 2.4, color: '#ffd89a', power: 1},
    {x: 0.4, z: 2.4, r: 1.6, color: '#ffe2a8', power: 0.7},
    {x: -1.55, z: 1.9, r: 2, color: '#fff0cf', power: 0.9}
  )
}

export const RAMPY_NOWE: Record<string, (w: Work) => void> = {
  'bus-arbuz': arbuz,
  'bus-karton': karton
}
