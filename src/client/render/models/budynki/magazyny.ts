import {hash} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {
  ac,
  bush,
  canopy,
  door,
  fence,
  fenced,
  figure,
  flagpole,
  flatRoof,
  gableRoof,
  glass,
  globe,
  letters,
  neon,
  nth,
  ogien,
  OGIEN,
  on,
  pane,
  panes,
  parked,
  patch,
  plate,
  shell,
  shine,
  sign,
  skylight,
  slab,
  solar,
  spin,
  spread,
  T,
  tree,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {OKNA_SPICHLERZA, SKLADY} from '../sklady.ts'
import {widlowy} from '../suwnice.ts'
import {beam, stick, variants} from '../tools.ts'
import {factoryPanes, sawtooth, stack} from '../works.ts'

// Magazyny i zakłady. Miejsca na sterty, hałdy i światła są w sklady.ts, a modele zostawiają je puste: ile tam leży,
// zmienia się co chwilę. Z daleka poznaje się je po dachu: koc na sejfie, śnieżynka, stożek silosu, schodki spichlerza.

const TAU = Math.PI * 2

/** Kształt widoczny z obu stron */
const obustronnie = (s: Shape, points: readonly Vec[], color: string, back = shade(color, 0.72)): void => {
  for (let i = 1; i < points.length - 1; i++) {
    s.tri(points[0]!, points[i]!, points[i + 1]!, color)
    s.tri(points[0]!, points[i + 1]!, points[i]!, back)
  }
}

/** Kłoda ze słojami */
const kloda = (s: Shape, x: number, y: number, z: number, r: number, l: number, i: number, along: 'x' | 'z' = 'x'): void =>
  void s.barrel(x, y + r, z, r, l, nth(['#7a5638', '#8a6340', '#6f4a2c'], i), {along, sides: 7, cap: '#d9b07a'})

/** Paleta z kilku desek */
const paleta = (s: Shape, x: number, y: number, z: number, w = 0.2, turn = 0): void => {
  const p = new Shape().look({season: 'odsniezany'})
  for (const k of [-1, 0, 1]) p.box(k * w * 0.4, 0, 0, w * 0.14, 0.016, w * 0.9, '#8a5f36', {bottom: true})
  for (let i = 0; i < 4; i++) p.box(0, 0.016, (i - 1.5) * w * 0.25, w, 0.009, w * 0.18, '#c9995f', {bottom: true})
  s.add(p, x, y, z, turn)
}

/** Ciemna brama magazynu: rama, odbojniki i numer. Światło w środku dokładają zapasy. */
function brama(s: Shape, w: Wall, a: number, y: number, wide: number, h: number, frame: string, numer?: string): void {
  slab(s, w, a, y - 0.02, wide + 0.07, h + 0.06, 0.016, frame)
  plate(s, w, a, y, wide, h, '#23262e', 0.0175)
  for (const m of [-1, 1]) slab(s, w, a + (m * (wide + 0.02)) / 2, y - 0.02, 0.028, 0.09, 0.045, '#1d1f24')
  if (numer) sign(s, w, numer, a, y + h + 0.085, 0.06, null, frame, {neon: 0.4})
}

/** Bałwan pilnuje chłodni, bo zna się na rzeczy */
function balwan(s: Shape, x: number, z: number, k: number): void {
  s.as({season: 'czysty'}, q => {
    const snieg = ['#ffffff', '#eef4f8']
    q.ico(x, 0.12 * k, z, 0.15 * k, snieg, {seed: 1, squash: 0.92, jag: 0.03})
    q.ico(x, 0.31 * k, z, 0.11 * k, snieg, {seed: 2, jag: 0.03})
    q.ico(x, 0.46 * k, z, 0.08 * k, snieg, {seed: 3, jag: 0.03})
    q.cylinder(x, 0.51 * k, z, 0.085 * k, 0.012, '#23262e', {sides: 9}).cylinder(x, 0.52 * k, z, 0.055 * k, 0.085 * k, '#23262e', {
      sides: 9
    })
    q.cylinder(x, 0.525 * k, z, 0.058 * k, 0.018, T.czerwien, {sides: 9})
    // Marchewka, okulary przeciwsłoneczne i szalik
    beam(q, [x, 0.455 * k, z + 0.07 * k], [x, 0.445 * k, z + 0.15 * k], 0.024 * k, 0.024 * k, T.pomarancz, {tip: 0.2})
    for (const m of [-1, 1]) q.box(x + m * 0.032 * k, 0.465 * k, z + 0.07 * k, 0.046 * k, 0.026 * k, 0.014, '#17181d', {bottom: true})
    q.cylinder(x, 0.385 * k, z, 0.088 * k, 0.03 * k, '#d8322a', {sides: 9})
    q.box(x + 0.05 * k, 0.27 * k, z + 0.095 * k, 0.035 * k, 0.13 * k, 0.02, '#d8322a', {bottom: true})
    for (const m of [-1, 1]) {
      stick(q, [x + m * 0.09 * k, 0.33 * k, z], [x + m * 0.21 * k, 0.4 * k, z + 0.02], 0.008, T.drewnoC)
      stick(q, [x + m * 0.18 * k, 0.38 * k, z + 0.015], [x + m * 0.2 * k, 0.44 * k, z + 0.015], 0.005, T.drewnoC)
    }
    for (const y of [0.27, 0.32]) q.ico(x, y * k, z + 0.105 * k, 0.012 * k, '#23262e')
  })
}

// --- Magazyny ---

/** Plac za drewnianym płotem: wiata, buda kierownika i pies, który już wszystko widział */
const placSkladowy = variants(3, (v, random) => {
  const s = new Shape()
  const plot = nth(['#a8763f', '#7f8f5a', '#a4604a'], v)
  patch(s, 0, 0, 1.98, 1.98, '#b2a48d', 0)
  for (const x of [-0.08, 0.12]) patch(s, x, 0.28, 0.055, 1.36, '#978971', 1)
  for (const {x, z} of SKLADY['plac-skladowy']!.stosy!) patch(s, x, z, 0.5, 0.5, '#9c8f79', 1)
  fenced(s, 0, 0, 1.9, 1.9, 'deski', plot, [-0.3, 0.34], 0.2)
  // Brama ze skrzydłami na oścież i szyld na belce
  for (const x of [-0.31, 0.35]) s.box(x, 0, 0.95, 0.06, 0.66, 0.06, T.drewnoC, {top: T.drewnoJ})
  s.box(0.02, 0.6, 0.95, 0.8, 0.06, 0.05, T.drewnoC, {bottom: true, top: T.drewno})
  for (const m of [-1, 1]) {
    const x = 0.02 + m * 0.33
    s.box(x + m * 0.012, 0.03, 0.8, 0.02, 0.2, 0.28, shade(plot, 1.1), {bottom: true})
    beam(s, [x - m * 0.002, 0.05, 0.68], [x - m * 0.002, 0.2, 0.92], 0.01, 0.024, shade(plot, 0.7))
  }
  sign(s, wall(0.02, 0.976, 0, 0), 'SKŁAD', 0, 0.77, 0.12, '#f4ead0', '#7a3b2a', {deep: 0.02, neon: 0.35, wide: 0.72})
  // Wiata: pochyły dach z blachy na sześciu słupach
  const [x0, x1, z0, z1] = [-0.27, 0.9, -0.9, -0.34]
  for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) {
    s.box(x, 0, z1 - 0.02, 0.045, 0.6, 0.045, T.drewno)
    s.box(x, 0, z0 + 0.03, 0.045, 0.48, 0.045, T.drewno)
  }
  const kolory = ['#8b94a1', '#7d8693']
  const n = 10
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 - 0.04 + (i * (x1 - x0 + 0.08)) / n, x0 - 0.04 + ((i + 1) * (x1 - x0 + 0.08)) / n]
    s.quad([a, 0.625, z1 + 0.07], [b, 0.625, z1 + 0.07], [b, 0.5, z0 - 0.03], [a, 0.5, z0 - 0.03], kolory[i % 2]!)
    s.quad([b, 0.605, z1 + 0.07], [a, 0.605, z1 + 0.07], [a, 0.48, z0 - 0.03], [b, 0.48, z0 - 0.03], '#5b6069')
  }
  s.box((x0 + x1) / 2, 0.595, z1 + 0.065, x1 - x0 + 0.08, 0.035, 0.014, T.stal, {bottom: true})
  // Buda kierownika z piecykiem i oknem, w którym zawsze pali się światło
  const [bx, bz] = [-0.64, -0.64]
  shell(s, bx, 0.04, bz, 0.5, 0.44, 0.46, nth(['#7fa08a', '#d8b45a', '#93acc2'], v))
  s.box(bx, 0, bz, 0.54, 0.04, 0.5, T.betonC)
  gableRoof(s, bx, 0.48, bz, 0.5, 0.17, 0.46, '#7a4636', {wall: '#e8dcc2', eave: 0.05, verge: 0.05})
  const f = wallOf(bx, bz, 0.5, 0.46, 0)
  door(s, f, -0.12, T.drewnoC, {wide: 0.14, h: 0.32, y: 0.04, step: false, frame: T.biel})
  pane(s, f, 0.11, 0.18, 0.15, 0.17, random, {frame: T.biel, lit: 1, sill: T.biel, bars: [1, 1]})
  pane(s, wallOf(bx, bz, 0.5, 0.46, 1), 0, 0.18, 0.18, 0.17, random, {frame: T.biel, bars: [1, 1]})
  s.cylinder(bx - 0.13, 0.55, bz - 0.06, 0.022, 0.22, T.stal, {sides: 7, top: T.czern})
  // Pies na łańcuchu: łańcuch jest dłuższy niż plac
  const [dx, dz] = [-0.26, -0.2]
  s.box(dx - 0.02, 0, dz, 0.2, 0.13, 0.17, '#b5713f')
  gableRoof(s, dx - 0.02, 0.13, dz, 0.2, 0.08, 0.17, T.czerwien, {wall: '#b5713f', eave: 0.02, verge: 0.02})
  plate(s, wall(dx - 0.02, dz + 0.085, 0), 0, 0.005, 0.09, 0.1, '#2a2b33')
  s.as({season: 'czysty'}, q => {
    q.box(0.05, 0.035, 0.12, 0.13, 0.06, 0.06, '#5a4130', {bottom: true, top: '#6d5140'})
    q.box(0.125, 0.075, 0.12, 0.06, 0.055, 0.055, '#5a4130', {bottom: true}).box(0.16, 0.078, 0.12, 0.03, 0.028, 0.034, '#c79a63', {
      bottom: true
    })
    for (const k of [-1, 1]) q.box(0.115, 0.128, 0.12 + k * 0.02, 0.016, 0.025, 0.014, '#3a2a20', {taper: 0.4})
    for (const a of [0, 0.1]) for (const k of [-1, 1]) q.box(a, 0.008, 0.12 + k * 0.02, 0.018, 0.03, 0.016, '#3a2a20')
    stick(q, [-0.015, 0.085, 0.12], [-0.05, 0.13, 0.12], 0.007, '#5a4130')
  })
  stick(s, [dx + 0.05, 0.02, dz + 0.1], [0.05, 0.05, 0.13], 0.004, T.stal)
  // Taczka i puszka z kawą kierownika
  paleta(s, 0.1, 0.012, -0.2, 0.2, 0.3)
  globe(s, -0.42, 0.86, 0.5)
  bush(s, 0.86, 0.86, 0.08, v + 2)
  return shine(shine(s, 0.02, 0.7, 1.1, '#ffd9a0', 0.8), -0.5, -0.2, 0.9, '#ffce86', 0.7)
})

/** Mur oporowy, taśmociąg i ładowarka; sama hałda rośnie z zapasem */
const halda = variants(2, v => {
  const s = new Shape()
  patch(s, 0, 0, 1.98, 1.98, '#6d6a6a', 0)
  // Miał rozniesiony na kołach
  for (let i = 0; i < 9; i++) {
    const h = hash(i, v, 23)
    patch(s, ((h & 63) / 63 - 0.5) * 1.5, (((h >>> 6) & 63) / 63 - 0.5) * 1.5, 0.3, 0.24, i % 2 ? '#595759' : '#626062', 1)
  }
  // Betonowe klocki z tyłu i z lewej
  const klocek = (x: number, y: number, z: number, wzdluz: boolean, i: number): void => {
    const c = nth(['#b0aba0', '#a49f95', '#bab5aa'], i)
    s.bevel(x, y, z, wzdluz ? 0.3 : 0.14, 0.15, wzdluz ? 0.14 : 0.3, c, {r: 0.012, top: shade(c, 1.12)})
  }
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 6 - (r % 2); i++) klocek(-0.8 + (i + (r % 2) * 0.5) * 0.31, r * 0.152, -0.89, true, i + r)
    for (let i = 0; i < 4 - r; i++) klocek(-0.89, r * 0.152, -0.6 + i * 0.31 + (r % 2) * 0.1, false, i + r * 2)
  }
  // Taśmociąg na kozłach: od kosza przy bramie aż nad czubek
  const [a, b]: [Vec, Vec] = [
    [-0.86, 0.17, 0.72],
    [0.1, 1.06, 0.03]
  ]
  const [ux, uz] = [(b[0] - a[0]) / 1.18, (b[2] - a[2]) / 1.18]
  const bok = (p: Vec, k: number, up = 0): Vec => [p[0] - uz * k, p[1] + up, p[2] + ux * k]
  const at = (t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  const zolty = nth(['#e0a92e', '#d8622a'], v)
  for (const k of [-0.07, 0.07]) beam(s, bok(a, k), bok(b, k), 0.05, 0.03, zolty)
  obustronnie(s, [bok(a, 0.06, 0.03), bok(b, 0.06, 0.03), bok(b, -0.06, 0.03), bok(a, -0.06, 0.03)], '#26272d')
  for (let i = 0; i < 9; i++)
    s.ico(...(bok(at(0.08 + i * 0.1), (i % 3) * 0.02 - 0.02, 0.045) as [number, number, number]), 0.03, ['#33343e', '#1f1f26'], {seed: i})
  for (const t of [0.36, 0.72]) {
    const p = at(t)
    for (const k of [-0.09, 0.09]) stick(s, [p[0] - uz * k * 1.7, 0, p[2] + ux * k * 1.7], bok(p, k * 0.7), 0.012, T.stal)
    stick(s, bok([p[0], p[1] * 0.5, p[2]], -0.11), bok([p[0], p[1] * 0.5, p[2]], 0.11), 0.008, T.stal)
  }
  s.box(b[0], b[1] - 0.02, b[2], 0.18, 0.15, 0.18, zolty, {bottom: true, top: shade(zolty, 1.15)})
  neon(s, q => q.box(b[0], b[1] + 0.13, b[2], 0.035, 0.035, 0.035, '#ff4a35'))
  s.box(-0.84, 0.03, 0.74, 0.26, 0.16, 0.24, zolty, {taper: 1.25, taperZ: 1.25, top: '#26262e'})
  // Ładowarka z łyżką
  s.as({gloss: 0.4, season: 'odsniezany'}, q => {
    const [x, z] = [0.62, 0.8]
    q.bevel(x + 0.07, 0.07, z, 0.18, 0.09, 0.15, '#f0b52a', {r: 0.014, top: '#ffd05a'})
    q.box(x - 0.02, 0.16, z, 0.09, 0.12, 0.13, '#23262e', {top: '#f0b52a'})
    q.box(x - 0.06, 0.06, z, 0.13, 0.06, 0.11, '#e0a020')
    for (const e of [-0.1, 0.12])
      for (const k of [-1, 1]) q.barrel(x + e, 0.06, z + k * 0.09, 0.06, 0.045, '#1f2026', {along: 'z', sides: 9, cap: '#f0b52a'})
    for (const k of [-0.05, 0.05]) beam(q, [x - 0.05, 0.12, z + k], [x - 0.22, 0.07, z + k], 0.022, 0.018, '#e0a020')
    q.box(x - 0.25, 0.015, z, 0.07, 0.085, 0.2, '#5b6069', {top: '#26262e', taper: 1.2})
  })
  // Szczyt powiatu ma tablicę i sanki
  for (const x of [-0.36, 0.0]) stick(s, [x, 0, 0.9], [x, 0.36, 0.9], 0.013, T.drewnoC)
  sign(s, wall(-0.18, 0.905, 0), 'SZCZYT', 0, 0.3, 0.085, '#f4ead0', '#2f6b4a', {deep: 0.018, neon: 0.3})
  for (const k of [-0.03, 0.03]) beam(s, [0.12, 0.03, 0.88 + k], [0.3, 0.03, 0.88 + k], 0.012, 0.012, T.drewnoJ)
  s.box(0.21, 0.045, 0.88, 0.17, 0.014, 0.09, '#d8322a', {bottom: true})
  flagpole(s, 0.86, -0.72, 0.85, 0.45)
  return shine(s, -0.1, 0.6, 1.2, '#ffd9a0', 0.7)
})

/** Blaszana wieża z okienkami, przez które widać poziom, i Zdzisław, który udaje, że nie widać */
const silos = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 0.98, 0.98, '#b5aa95', 0)
  const [x, z, r] = [-0.09, -0.08, 0.33]
  s.box(x, 0, z, 0.78, 0.07, 0.78, T.beton)
  const blacha = nth(['#d3d9de', '#dfe3d2'], v)
  const n = 14
  for (let i = 0; i < 9; i++)
    s.cylinder(x, 0.07 + i * 0.145, z, r, 0.145, i % 2 ? blacha : shade(blacha, 0.93), {
      sides: n,
      r2: r * (i % 2 ? 0.985 : 1),
      turn: Math.PI / n
    })
  for (const y of [0.36, 0.8, 1.24]) s.cylinder(x, y, z, r + 0.008, 0.022, T.blacha, {sides: n, turn: Math.PI / n})
  s.cylinder(x, 1.375, z, r + 0.03, 0.26, nth(['#c4552f', '#4f8a5a'], v), {sides: n, r2: 0.07, turn: Math.PI / n})
  s.cylinder(x, 1.63, z, 0.07, 0.06, T.blacha, {sides: 8, top: T.grafit})
  // Ramy wskaźników: szkło, za którym stoi ziarno
  for (const p of SKLADY.silos!.slupki!) {
    const w = wall(x + Math.sin(p.turn!) * 0.327, z + Math.cos(p.turn!) * 0.327, p.turn!)
    slab(s, w, 0, p.y - 0.03, p.w + 0.036, p.h + 0.06, 0.007, '#f4f1e8')
    plate(s, w, 0, p.y, p.w, p.h, '#2a2f38', 0.0085)
    for (let i = 1; i < 6; i++) plate(s, w, p.w / 2 + 0.008, p.y + (p.h * i) / 6, 0.014, 0.006, '#23262e', 0.0085)
  }
  // Podnośnik kubełkowy z głowicą i rurą na dach
  const ex = 0.36
  s.box(ex, 0.03, -0.22, 0.13, 1.62, 0.11, '#c9a24a', {top: shade('#c9a24a', 1.15)})
  s.box(ex, 1.6, -0.22, 0.2, 0.16, 0.15, '#c9a24a', {bottom: true, taper: 0.8})
  beam(s, [ex - 0.08, 1.7, -0.2], [x + 0.04, 1.62, z], 0.06, 0.06, T.blacha)
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 15; i++) q.box(ex, 0.12 + i * 0.1, -0.158, 0.06, 0.008, 0.012, T.stal, {bottom: true})
  })
  for (const y of [0.5, 1.0]) stick(s, [ex - 0.06, y, -0.2], [x + r * 0.9, y, z - 0.06], 0.012, T.stal)
  // Budka z szyldem i Zdzisław na krześle
  shell(s, 0.33, 0, 0.12, 0.27, 0.36, 0.26, '#a8763f')
  gableRoof(s, 0.33, 0.36, 0.12, 0.27, 0.1, 0.26, '#7a4636', {wall: '#a8763f', eave: 0.035, verge: 0.03, along: 'z'})
  door(s, wallOf(0.33, 0.12, 0.27, 0.26, 0), 0.05, T.zielen, {wide: 0.11, h: 0.27, y: 0, step: false, frame: T.biel})
  pane(s, wallOf(0.33, 0.12, 0.27, 0.26, 1), 0, 0.14, 0.12, 0.13, random, {frame: T.biel, lit: 1})
  s.box(0.2, 0, 0.4, 0.09, 0.09, 0.09, T.drewno).box(0.2, 0.09, 0.362, 0.09, 0.11, 0.014, T.drewno)
  figure(s, 0.2, 0.405, 0.25, '#2f6b8f', {y: 0.06, hair: '#d8d2c4'})
  s.bevel(x, 0.0, 0.415, 0.42, 0.13, 0.03, T.zolty, {r: 0.01, bottom: true})
  sign(s, wall(x, 0.43, 0), 'ZDZISŁAW', 0, 0.065, 0.058, null, '#23262e', {neon: 0.35})
  return shine(s, 0.1, 0.42, 0.9, '#ffd9a0', 0.8)
})

/** Śnieżynka z rurek, która kręci się nad dachem */
const sniezynka = (r: number): Shape => {
  const s = new Shape()
  neon(
    s,
    q => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU
        const at = (k: number, b = a): Vec => [Math.cos(b) * k, Math.sin(b) * k, 0]
        beam(q, at(0.02), at(r), 0.034, 0.034, '#bfe9ff')
        for (const e of [-0.5, 0.5]) {
          const p = at(r * 0.58)
          beam(q, p, [p[0] + Math.cos(a + e) * r * 0.32, p[1] + Math.sin(a + e) * r * 0.32, 0], 0.024, 0.024, '#e6f7ff')
        }
      }
    },
    0.8
  )
  return s
}

const chlodnia = variants(2, (v, random) => {
  const s = new Shape()
  const pas = nth(['#3f8fc4', '#38a8a0'], v)
  patch(s, 0, 0, 1.98, 1.98, '#9ba1aa', 0)
  const [z, w, d, h] = [-0.4, 1.84, 1.16, 0.74]
  shell(s, 0, 0, z, w, h, d, '#f4f7f8', '#e6ebee')
  s.box(0, 0, z, w + 0.04, 0.05, d + 0.04, T.betonC)
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    const long = side % 2 ? d : w
    plate(s, q, 0, h - 0.2, long, 0.09, pas, 0.003)
    // Płyty warstwowe
    for (let i = 1; i < Math.round(long / 0.3); i++) plate(s, q, -long / 2 + i * 0.3, 0.05, 0.007, h - 0.27, '#cdd6db', 0.002)
  }
  flatRoof(s, 0, h, z, w, d, '#ffffff', {h: 0.07, floor: '#dfe6ea'})
  // Agregaty: tu jest głośno nawet w nocy
  for (const [x, k] of [
    [-0.62, 0.34],
    [-0.12, 0.34],
    [0.38, 0.26]
  ] as const)
    ac(s, x, h, z - 0.22, k)
  for (const k of [-0.02, 0.05])
    s.tube(
      [
        [-0.8, h + 0.09, z + 0.1 + k],
        [0.5, h + 0.09, z + 0.1 + k],
        [0.6, h + 0.02, z + 0.1 + k]
      ],
      0.018,
      '#c9d3d8'
    )
  const f = wallOf(0, z, w, d, 0)
  for (const {x, y, w: a, h: b} of SKLADY.chlodnia!.swiatla!) {
    brama(s, f, x, y, a, b, pas)
    // Kurtyna z pasków i rampa
    s.as({gloss: 0.8, season: 'czysty'}, q => {
      for (const m of [-1, 1]) for (let i = 0; i < 2; i++) plate(q, f, x + m * (a / 2 - 0.018 - i * 0.034), y, 0.026, b, '#cfeaf2', 0.022)
    })
  }
  slab(s, f, 0, 0.0, 1.62, 0.1, 0.1, T.beton)
  for (let i = 0; i < 9; i++) plate(s, f, -0.72 + i * 0.18, 0.055, 0.07, 0.03, i % 2 ? T.zolty : T.czern, 0.102)
  // Sople pod okapem
  s.as({season: 'czysty', gloss: 0.9}, q => {
    for (let i = 0; i < 26; i++) {
      const a = -w / 2 + 0.05 + (i * (w - 0.1)) / 25
      const l = 0.04 + (hash(i, v, 5) % 7) * 0.012
      const [p, r, t] = [on(f, a - 0.018, h, 0.024), on(f, a + 0.018, h, 0.024), on(f, a, h - l, 0.022)]
      q.tri(p, t, r, i % 2 ? '#dff4fc' : '#c3e6f5')
    }
  })
  sign(s, f, 'U BAŁWANA', 0, h - 0.155, 0.075, null, '#ffffff', {neon: 0.8})
  spin(s, {shape: sniezynka(0.24), x: 0.68, y: h + 0.42, z: z + 0.36, axis: 'z', spins: 40})
  s.cylinder(0.68, h + 0.05, z + 0.34, 0.016, 0.36, T.stal, {sides: 6})
  // Leżak i bałwan: urlop spędza w pracy
  balwan(s, 0.36, 0.66, 0.92)
  s.as({season: 'odsniezany'}, q => {
    beam(q, [0.68, 0.02, 0.62], [0.68, 0.2, 0.86], 0.012, 0.012, T.drewnoJ)
    beam(q, [0.84, 0.02, 0.62], [0.84, 0.2, 0.86], 0.012, 0.012, T.drewnoJ)
    obustronnie(
      q,
      [
        [0.68, 0.05, 0.64],
        [0.84, 0.05, 0.64],
        [0.84, 0.2, 0.86],
        [0.68, 0.2, 0.86]
      ],
      '#f0bf2a'
    )
  })
  s.add(widlowy('#38a8a0'), 0.72, 0.008, 0.4, 0.5)
  door(s, wallOf(0, z, w, d, 1), 0.36, pas, {wide: 0.15, h: 0.34, y: 0, frame: T.stal, roof: pas})
  panes(s, wallOf(0, z, w, d, 1), [-0.2, 0.06], [0.3], 0.16, 0.14, random, {frame: T.stal})
  // Zaspa, która nie topnieje od otwarcia
  s.as({season: 'czysty'}, q => {
    for (const [x, zz, r] of [
      [-0.86, 0.34, 0.12],
      [-0.78, 0.25, 0.09],
      [0.87, 0.88, 0.09]
    ] as const)
      q.ico(x, 0.01, zz, r, ['#ffffff', '#e8f2f7'], {seed: 4, squash: 0.45})
  })
  return shine(shine(s, 0, 0.35, 1.6, '#cfeeff', 1), 0.68, 0.5, 0.7, '#9fdcff', 0.6)
})

/** Pancerna szafa pod kocem w kratę: z daleka stół, z bliska skarbiec */
const sejf = variants(2, v => {
  const s = new Shape()
  patch(s, 0, 0, 0.98, 0.98, '#a8a297', 0)
  const [w, d, h, z] = [0.74, 0.62, 0.82, -0.06]
  const front = z + d / 2
  s.as({gloss: 0.6}, q => {
    q.box(0, 0, z, w + 0.06, 0.06, d + 0.06, '#23262e')
    q.bevel(0, 0.05, z, w, h - 0.05, d, '#59636f', {r: 0.02, top: '#6d7884'})
    const f = wall(0, front, 0)
    // Skrzydło z zawiasami i kołem
    slab(q, f, 0, 0.19, w - 0.14, h - 0.27, 0.02, '#77828e')
    slab(q, f, 0, 0.215, w - 0.19, h - 0.32, 0.028, '#66717d')
    for (const y of [0.26, 0.6]) q.cylinder(-w / 2 + 0.055, y, front + 0.025, 0.026, 0.1, '#c9a24a', {sides: 8})
    q.barrel(0.17, 0.44, front + 0.04, 0.05, 0.02, '#c9a24a', {along: 'z', sides: 10, cap: '#e8d9a0'})
    for (const y of [0.3, 0.42, 0.54]) q.box(w / 2 - 0.055, y, front + 0.022, 0.05, 0.05, 0.03, '#aab4be', {bottom: true})
  })
  const kolo = new Shape().look({gloss: 0.8, season: 'czysty'})
  for (let i = 0; i < 12; i++) {
    const at = (k: number): Vec => [Math.cos((k / 12) * TAU) * 0.105, Math.sin((k / 12) * TAU) * 0.105, 0]
    stick(kolo, at(i), at(i + 1), 0.013, '#e0b84a')
  }
  for (let i = 0; i < 3; i++) stick(kolo, [0, 0, 0], [Math.cos((i / 3) * TAU) * 0.13, Math.sin((i / 3) * TAU) * 0.13, 0], 0.011, '#e0b84a')
  kolo.barrel(0, 0, 0, 0.03, 0.04, '#c9a24a', {along: 'z', sides: 8, cap: '#f0d88a'})
  spin(s, {shape: kolo, x: -0.04, y: 0.45, z: front + 0.06, axis: 'z', spins: 24})
  // Kontrolki poziomu
  const f = wall(0, front, 0)
  slab(s, f, 0, 0.1, 0.52, 0.075, 0.014, '#2a2f38')
  for (const o of SKLADY.sejf!.swiatla!) plate(s, f, o.x, o.y, o.w, o.h, '#4d4422', 0.0155)
  // Koc w kratę: wierzch i cztery boki z falującym brzegiem
  const barwy = nth(
    [
      ['#c8322a', '#f4ead0', '#8f2220'],
      ['#2f6b9a', '#f4ead0', '#214a6e']
    ],
    v
  )
  const kratka = (i: number, k: number): string => barwy[(i + k) % 2 ? 1 : i % 2 ? 2 : 0]!
  s.as({season: 'zwykly'}, q => {
    const [hw, hd] = [w / 2 + 0.03, d / 2 + 0.03]
    const [nx, nz] = [8, 7]
    const top = (i: number, k: number): Vec => {
      const [a, b] = [-hw + (2 * hw * i) / nx, z - hd + (2 * hd * k) / nz]
      const brzeg = i === 0 || i === nx || k === 0 || k === nz
      return [a, h + (brzeg ? 0.006 : 0.022 + ((hash(i, k, 3) & 7) / 7) * 0.01), b]
    }
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) q.quad(top(i, k + 1), top(i + 1, k + 1), top(i + 1, k), top(i, k), kratka(i, k))
    // Bok wisi: im bliżej rogu, tym niżej
    const zwis = (a: Vec, b: Vec, n: number, out: readonly [number, number], dlugi: number, od: number): void => {
      const rows = 4
      const at = (i: number, r: number): Vec => {
        const t = i / n
        const fala = Math.sin(t * Math.PI * n) * 0.5 + Math.sin(t * 9 + od) * 0.5
        const nizej = dlugi * (0.78 + 0.22 * Math.abs(2 * t - 1) ** 2) + (r === rows ? fala * 0.02 : 0)
        const k = (r / rows) * nizej
        const odstaje = 0.008 + (r / rows) * (0.02 + fala * 0.016)
        return [a[0] + (b[0] - a[0]) * t + out[0] * odstaje, a[1] - k, a[2] + (b[2] - a[2]) * t + out[1] * odstaje]
      }
      for (let i = 0; i < n; i++)
        for (let r = 0; r < rows; r++) {
          const c = kratka(i + od, r + 1)
          obustronnie(q, [at(i, r + 1), at(i + 1, r + 1), at(i + 1, r), at(i, r)], c)
        }
    }
    const y = h + 0.006
    zwis([-hw, y, z + hd], [hw, y, z + hd], nx, [0, 1], 0.17, 0)
    zwis([hw, y, z + hd], [hw, y, z - hd], nz, [1, 0], 0.42, 1)
    zwis([hw, y, z - hd], [-hw, y, z - hd], nx, [0, -1], 0.5, 2)
    zwis([-hw, y, z - hd], [-hw, y, z + hd], nz, [-1, 0], 0.42, 3)
  })
  // Wazon i zdjęcie na wierzchu, żeby nikt się nie domyślił
  s.lathe(
    0.12,
    h + 0.025,
    z,
    [
      [0.03, 0],
      [0.05, 0.05],
      [0.022, 0.1],
      [0.034, 0.12],
      [0, 0.11]
    ],
    ['#4f8fc0', '#6fb0dc', '#f2eee4', '#3a3d45'],
    8
  )
  s.as({season: 'czysty', sway: 0.12}, q => {
    for (const [a, b, c] of [
      [0, 0, '#f0bf2a'],
      [0.035, 0.02, '#e8508a'],
      [-0.035, 0.015, '#fbf8ee']
    ] as const) {
      stick(q, [0.12, h + 0.12, z], [0.12 + a, h + 0.22 + b, z], 0.004, T.zielen)
      q.ico(0.12 + a, h + 0.235 + b, z, 0.024, c)
    }
  })
  s.box(-0.14, h + 0.025, z + 0.05, 0.13, 0.13, 0.016, '#c9a24a', {bottom: true})
  plate(s, wall(-0.14, z + 0.058, 0), 0, h + 0.043, 0.095, 0.095, '#a9c8d8', 0.002)
  // Strażnik na taborecie, w pracy od świtu, śpi od rana
  s.box(0.38, 0, 0.36, 0.08, 0.09, 0.08, T.drewnoC)
  figure(s, 0.38, 0.365, 0.26, '#2a3a5a', {y: 0.055, hair: '#23262e'})
  for (const x of [-0.41, -0.17]) stick(s, [x, 0, 0.415], [x, 0.2, 0.415], 0.01, T.stal)
  sign(s, wall(-0.29, 0.42, 0), 'TO STÓŁ', 0, 0.17, 0.05, '#f4ead0', '#7a3b2a', {deep: 0.014, neon: 0.3})
  return shine(shine(s, 0, 0.35, 0.9, '#ffe08a', 0.9), 0.3, 0.4, 0.6, '#ffce86', 0.5)
})

/** Hala z beczkowym dachem: cztery bramy, a za każdą ciemno, dopóki nic tam nie ma */
const halaMagazyn = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, dach, akcent] = nth(
    [
      ['#e8dfc8', '#6f7f8e', '#d8622a'],
      ['#c9d6cf', '#8a5a48', '#2f7f6a']
    ] as const,
    v
  )
  patch(s, 0, 0, 2.98, 2.98, '#9b968d', 0)
  patch(s, 0, 0.95, 2.9, 1.05, '#7d7a78', 1)
  for (const x of [-0.92, -0.4, 0.4, 0.92]) patch(s, x, 1.1, 0.018, 0.6, T.biel, 2)
  const [z, w, d, h] = [-0.54, 2.76, 1.8, 0.7]
  shell(s, 0, 0, z, w, h, d, mur, shade(mur, 0.94))
  s.box(0, 0, z, w + 0.05, 0.05, d + 0.05, T.betonC)
  const f = wallOf(0, z, w, d, 0)
  const b = wallOf(0, z, w, d, 2)
  // Dach z łuków: blacha na przemian jasna i ciemna, świetliki w co trzecim paśmie
  const n = 12
  const luk = (i: number): readonly [number, number] => {
    const a = Math.PI * (i / n)
    return [Math.cos(a) * (w / 2 + 0.05), h + Math.sin(a) ** 0.85 * 0.5]
  }
  const [fz, bz] = [z + d / 2 + 0.07, z - d / 2 - 0.07]
  for (let i = 0; i < n; i++) {
    const [[xa, ya], [xb, yb]] = [luk(i), luk(i + 1)]
    const pasy = 6
    for (let k = 0; k < pasy; k++) {
      const [za, zb] = [fz + ((bz - fz) * k) / pasy, fz + ((bz - fz) * (k + 1)) / pasy]
      const okno = k % 3 === 1 && (i === 3 || i === 8)
      const c = okno ? '#a9cfdd' : shade(dach, k % 2 ? 0.95 : 1.04)
      if (okno) glass(s, q => q.quad([xa, ya, za], [xa, ya, zb], [xb, yb, zb], [xb, yb, za], c, 1))
      else s.quad([xa, ya, za], [xa, ya, zb], [xb, yb, zb], [xb, yb, za], c)
    }
    s.quad([xb, yb - 0.03, fz], [xa, ya - 0.03, fz], [xa, ya, fz], [xb, yb, fz], shade(dach, 0.7))
    s.quad([xa, ya - 0.03, bz], [xb, yb - 0.03, bz], [xb, yb, bz], [xa, ya, bz], shade(dach, 0.7))
    // Szczyty
    s.tri(on(f, 0, h, 0), [xa, ya - 0.012, z + d / 2], [xb, yb - 0.012, z + d / 2], mur)
    s.tri(on(b, 0, h, 0), [xb, yb - 0.012, z - d / 2], [xa, ya - 0.012, z - d / 2], mur)
  }
  for (const [i, o] of SKLADY['hala-magazyn']!.swiatla!.entries()) {
    brama(s, f, o.x, o.y, o.w, o.h, akcent, String(i + 1))
    // Zwinięta roleta pod nadprożem i regał w głębi
    slab(s, f, o.x, o.y + o.h - 0.045, o.w, 0.05, 0.03, '#c9ced4')
  }
  sign(s, f, 'HALA NA WSZYSTKO', 0, h + 0.18, 0.13, akcent, '#fff6e0', {deep: 0.03, neon: 0.85, wide: 1.9})
  slab(s, f, 0, 0.62, w - 0.2, 0.03, 0.2, shade(dach, 0.9), {bottom: true})
  for (const side of [1, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    panes(s, q, spread(5, d * 0.92), [0.4], 0.24, 0.16, random, {frame: T.stal, bars: [2, 0]})
    for (const a of spread(6, d + 0.3)) slab(s, q, a, 0, 0.05, h, 0.03, shade(mur, 0.8))
  }
  door(s, wallOf(0, z, w, d, 1), 0.72, akcent, {wide: 0.15, h: 0.36, y: 0, frame: T.biel, roof: akcent, lamp: true})
  for (const x of [-0.6, 0, 0.6]) ac(s, x, h + 0.47, z - 0.35, 0.2)
  s.add(widlowy('#f0a82a'), 0.02, 0.008, 0.72, -0.6)
  paleta(s, -0.14, 0.012, 1.16, 0.22, 0.2)
  paleta(s, 0.16, 0.012, 1.24, 0.22, -0.3)
  figure(s, 0.0, 1.32, 0.28, '#f0a020', {hair: '#f0bf2a'})
  for (const x of [-1.42, 1.42]) globe(s, x, 1.4, 0.55)
  // Karton bez opisu stoi osobno, bo nikt nie chce go otworzyć
  s.box(1.32, 0.01, 0.62, 0.18, 0.15, 0.16, '#c79a63', {top: '#d8b07a'})
  sign(s, wall(1.32, 0.702, 0), '?', 0, 0.085, 0.09, null, '#7a3b2a', {neon: 0.2})
  return shine(shine(s, -0.64, 0.7, 1.4, '#ffd9a0', 1), 0.64, 0.7, 1.4, '#ffd9a0', 1)
})

/** Dwa ceglane spichlerze ze schodkami na szczytach i drewniany żuraw, który pamięta karawele */
const magazynPort = variants(2, (v, random) => {
  const s = new Shape()
  const [cegla, jasna] = nth(
    [
      ['#a5563f', '#c98a5a'],
      ['#b8683f', '#8f4a3a']
    ] as const,
    v
  )
  patch(s, 0, 0, 2.98, 2.98, '#a39c90', 0)
  for (let i = 0; i < 26; i++) {
    const h = hash(i, 9, v)
    patch(s, ((h & 127) / 127 - 0.5) * 2.7, 0.62 + (((h >>> 7) & 63) / 63) * 0.8, 0.2, 0.13, i % 2 ? '#948d82' : '#b1aa9d', 1)
  }
  const szczyt = (x: number, front: number, w: number, d: number, h: number, mur: string, dach: string): void => {
    const z = front - d / 2
    shell(s, x, 0, z, w, h, d, mur, shade(mur, 0.92))
    s.box(x, 0, z, w + 0.05, 0.1, d + 0.05, '#8f8980')
    gableRoof(s, x, h, z, w, 0.52, d - 0.02, dach, {wall: mur, along: 'z', eave: 0.05, verge: 0.0})
    // Schodkowe szczyty wyższe od połaci
    for (const end of [1, -1])
      for (let i = 0; i < 5; i++) {
        const ww = w * (1 - i * 0.2)
        s.box(x, h + i * 0.115, z + end * (d / 2 - 0.02), ww, 0.13, 0.07, mur, {top: '#d9cdb8', bottom: true})
      }
    s.box(x, h + 0.575, z + d / 2 - 0.02, 0.09, 0.1, 0.08, '#d9cdb8', {taper: 0.3, taperZ: 0.3})
    const f = wallOf(x, z, w, d, 0)
    // Kotwy, wrota pośrodku jedne nad drugimi i belka z wielokrążkiem
    for (const y of [0.5, 0.86, 1.22, h - 0.04]) slab(s, f, 0, y, w, 0.025, 0.012, jasna)
    s.box(x, h + 0.36, front + 0.13, 0.05, 0.05, 0.3, T.drewnoC, {bottom: true})
    stick(s, [x, h + 0.36, front + 0.25], [x, h - 0.28, front + 0.25], 0.006, '#d8c8a0')
    s.box(x, h - 0.4, front + 0.25, 0.16, 0.13, 0.13, '#c79a63', {bottom: true, top: '#d8b07a'})
    plate(s, f, 0, h + 0.1, 0.2, 0.22, '#3a2a20', 0.008)
    door(s, f, 0, T.drewnoC, {wide: 0.34, h: 0.4, y: 0.02, frame: '#d9cdb8', step: false})
  }
  szczyt(-0.66, 0.39, 1.12, 1.7, 1.56, cegla, '#7a3b35')
  szczyt(0.58, 0.29, 1.12, 1.56, 1.62, shade(jasna, 1.04), '#4b505b')
  // Okiennice i ciemne szyby; światło zapala się piętrami
  for (const o of OKNA_SPICHLERZA) {
    const w = wall(o.x, o.z, 0)
    slab(s, w, 0, o.y - 0.02, o.w + 0.03, o.h + 0.04, 0.006, '#efe2c4')
    plate(s, w, 0, o.y, o.w, o.h, '#2c333d', 0.0075)
    for (const m of [-1, 1]) slab(s, w, m * (o.w / 2 + 0.045), o.y - 0.01, 0.06, o.h + 0.02, 0.014, '#3f6b58')
  }
  for (const side of [1, 3] as const) {
    const bokiem = side === 1 ? wallOf(0.58, -0.49, 1.12, 1.56, 1) : wallOf(-0.66, -0.46, 1.12, 1.7, 3)
    panes(s, bokiem, [-0.5, 0, 0.5], [0.62, 1.0, 1.36], 0.15, 0.18, random, {frame: '#efe2c4', lit: 0})
  }
  sign(s, wall(-0.66, 0.392, 0), 'SPICHLERZ', 0, 0.53, 0.085, '#1d3157', '#fff3d0', {deep: 0.02, neon: 0.7})
  // Drewniany żuraw: wieża, pudło i dziób nad nabrzeżem
  const [zx, zz] = [0.98, 0.78]
  s.as({season: 'zwykly'}, q => {
    q.box(zx, 0, zz, 0.46, 0.16, 0.42, '#8f8980')
    for (const a of [-0.17, 0.17]) for (const c of [-0.15, 0.15]) q.box(zx + a, 0.16, zz + c, 0.05, 0.62, 0.05, T.drewnoC)
    q.box(zx, 0.76, zz, 0.5, 0.66, 0.46, '#5f4028', {top: '#6f4a2c', bottom: true})
    for (let i = 0; i < 6; i++)
      for (const side of [0, 1, 2, 3] as const)
        plate(q, wallOf(zx, zz, 0.5, 0.46, side), -0.2 + i * 0.08, 0.78, 0.008, 0.62, '#4a3020', 0.003)
    // Wysunięty dziób nad wodą
    q.box(zx, 1.3, zz + 0.2, 0.4, 0.34, 0.6, '#6f4a2c', {bottom: true})
    gableRoof(q, zx, 1.64, zz + 0.12, 0.42, 0.26, 0.8, '#7a3b35', {wall: '#6f4a2c', along: 'z', eave: 0.04, verge: 0.04})
    stick(q, [zx, 1.3, zz + 0.42], [zx, 0.42, zz + 0.42], 0.007, '#d8c8a0')
    q.lathe(
      zx,
      0.24,
      zz + 0.42,
      [
        [0.06, 0],
        [0.078, 0.08],
        [0.06, 0.17],
        [0, 0.17]
      ],
      ['#a8753f', '#b5814a', '#8a6238'],
      8
    )
    plate(q, wallOf(zx, zz, 0.5, 0.46, 1), 0, 0.98, 0.12, 0.16, '#ffcf86', 0.006, 0.8)
  })
  // Polery, kotwica i mewy na etacie
  for (const x of [-1.38, -0.24, 0.5])
    s.cylinder(x, 0, 1.4, 0.045, 0.09, '#2c2f38', {sides: 7, r2: 0.036}).cylinder(x, 0.09, 1.4, 0.056, 0.026, '#3d414c', {sides: 7})
  s.as({gloss: 0.4}, q => {
    stick(q, [0.46, 0.03, 0.7], [0.46, 0.34, 0.62], 0.016, '#3d414c')
    for (const m of [-1, 1]) stick(q, [0.46, 0.03, 0.7], [0.46 + m * 0.12, 0.1, 0.7], 0.018, '#3d414c')
    stick(q, [0.4, 0.28, 0.635], [0.52, 0.28, 0.635], 0.012, '#3d414c')
  })
  s.as({season: 'czysty'}, q => {
    for (const [x, y, z] of [
      [-0.24, 0.12, 1.4],
      [0.02, 1.74, -0.1],
      [-0.66, 2.24, 0.37],
      [0.98, 1.91, 0.5]
    ] as const) {
      q.ico(x, y + 0.045, z, 0.036, ['#f7f5ee', '#dfe2e6'], {squash: 0.8}).ico(x + 0.03, y + 0.08, z, 0.02, '#fbf9f2')
      q.tri([x + 0.045, y + 0.082, z - 0.006], [x + 0.045, y + 0.082, z + 0.006], [x + 0.07, y + 0.074, z], '#f0a020')
    }
  })
  return shine(shine(s, -0.6, 0.7, 1.4, '#ffce86', 1), 0.6, 0.7, 1.2, '#ffce86', 0.8)
})

/** Naczepa podstawiona tyłem do rampy, bez ciągnika */
function naczepa(s: Shape, x: number, z: number, c: string, napis: string): void {
  s.as({gloss: 0.4}, q => {
    q.box(x, 0.11, z, 0.25, 0.29, 0.86, c, {top: shade(c, 1.15), bottom: true})
    q.box(x, 0.085, z, 0.16, 0.03, 0.8, '#2f3238', {bottom: true})
    for (const k of [-0.28, -0.17])
      for (const m of [-1, 1]) q.barrel(x + m * 0.1, 0.045, z + k, 0.045, 0.04, '#1f2026', {along: 'x', sides: 8, cap: '#aab1ba'})
    for (const m of [-1, 1]) q.box(x + m * 0.07, 0, z + 0.26, 0.02, 0.09, 0.02, T.stal)
  })
  for (const side of [1, 3] as const) letters(s, wallOf(x, z, 0.25, 0.86, side), napis, 0, 0.26, 0.085, '#f4f1e8', {out: 0.004})
}

/** Centrum wielkie jak lotnisko, a na dachu paczka, której wszyscy szukają */
const centrumLog = variants(2, (v, random) => {
  const s = new Shape()
  const akcent = nth(['#2f6fc4', '#d8432f'], v)
  patch(s, 0, 0, 3.98, 3.98, '#8f9299', 0)
  patch(s, 0, 1.15, 3.9, 1.6, '#6c6f78', 1)
  const [z, w, d, h] = [-0.76, 3.76, 2.24, 0.78]
  shell(s, 0, 0, z, w, h, d, '#f1f3f4', '#e2e6e9')
  s.box(0, 0, z, w + 0.05, 0.06, d + 0.05, T.betonC)
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    const long = side % 2 ? d : w
    plate(s, q, 0, h - 0.22, long, 0.16, akcent, 0.003)
    for (let i = 1; i < Math.round(long / 0.42); i++) plate(s, q, -long / 2 + i * 0.42, 0.06, 0.008, h - 0.3, '#cfd5da', 0.002)
  }
  flatRoof(s, 0, h, z, w, d, '#ffffff', {h: 0.08, floor: '#c9ced3'})
  const f = wallOf(0, z, w, d, 0)
  for (const [i, o] of SKLADY['centrum-log']!.swiatla!.entries()) {
    brama(s, f, o.x, o.y, o.w, o.h, '#3a3d45')
    sign(s, f, String(i + 1), o.x, 0.505, 0.055, null, '#3a3d45', {neon: 0.35})
  }
  slab(s, f, -0.35, 0.03, 2.5, 0.09, 0.05, T.beton)
  naczepa(s, -0.98, 0.94, '#2f9a6a', 'OD JUTRA')
  naczepa(s, 0.28, 0.94, akcent, 'W DRODZE')
  // Biurowiec w narożniku, cały ze szkła
  const [bx, bz, bw, bd, bh] = [1.42, 0.12, 0.9, 0.9, 1.34]
  shell(s, bx, 0, bz, bw, bh, bd, '#dfe5ea')
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(bx, bz, bw, bd, side)
    for (const y of [0.14, 0.44, 0.74, 1.04]) {
      if (side === 2 && y < 0.7) continue
      if (side === 3 && y < 0.7) continue
      panes(s, q, [-0.3, 0, 0.3], [y], 0.27, 0.22, random, {frame: akcent})
    }
  }
  flatRoof(s, bx, bh, bz, bw, bd, akcent, {h: 0.06})
  door(s, wallOf(bx, bz, bw, bd, 0), 0, akcent, {wide: 0.24, h: 0.32, y: 0, frame: T.biel, roof: akcent, pane: true})
  s.cylinder(bx, bh + 0.02, bz, 0.02, 0.32, T.stal, {sides: 6})
  neon(s, q => q.box(bx, bh + 0.34, bz, 0.04, 0.04, 0.04, '#ff4a35'))
  // Paczka: karton, taśma i znak zapytania z każdej strony
  const [px, pz, k] = [-0.78, -0.72, 0.72]
  s.box(px, h, pz, k, 0.58, k * 0.86, '#c79a63', {top: '#d8b07a'})
  s.box(px, h, pz, 0.12, 0.585, k * 0.86 + 0.01, '#e8d3a4')
  s.box(px + 0.18, h + 0.58, pz - 0.02, 0.3, 0.02, 0.5, '#d8b07a', {bottom: true, taper: 0.9})
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(px, pz, k, k * 0.86, side, h)
    neon(s, o => letters(o, q, '?', side % 2 ? 0 : 0.21, 0.34, 0.28, '#d8322a', {out: 0.012, bold: 1.7}), 0.6)
  }
  sign(s, f, 'CENTRUM PACZKI ZAGINIONEJ', -0.36, h - 0.14, 0.1, null, '#ffffff', {neon: 0.9})
  solar(s, 0.55, h, -1.3, 1.5, 3)
  for (const x of [0.15, 0.62]) skylight(s, x, h, -0.5, 0.3, 0.5)
  ac(s, -1.55, h, -1.4, 0.32)
  // Pasy, budka ze szlabanem i ludzie w kamizelkach
  for (const x of [-1.19, -0.77, -0.35, 0.07, 0.49, 0.91]) patch(s, x, 0.98, 0.02, 1.1, T.zolty, 2)
  for (let i = 0; i < 9; i++) patch(s, -1.7 + i * 0.42, 1.9, 0.2, 0.03, T.biel, 2)
  s.box(0.02, 0, 1.68, 0.2, 0.34, 0.2, '#f1f3f4', {top: akcent})
  for (const side of [0, 1, 3] as const) glass(s, q => plate(q, wallOf(0.02, 1.68, 0.2, 0.2, side), 0, 0.16, 0.14, 0.12, T.szyba, 0.004, 1))
  for (let i = 0; i < 6; i++) s.box(0.2 + i * 0.09, 0.17, 1.68, 0.09, 0.022, 0.022, i % 2 ? T.biel : T.czerwien, {bottom: true})
  figure(s, -0.36, 1.12, 0.28, '#f0a020', {hair: '#f0bf2a'})
  figure(s, 0.68, 0.82, 0.28, '#9ad03a', {hair: '#f4f1e8'})
  s.add(widlowy('#f0a82a'), 0.98, 0.008, 1.34, 2.4)
  parked(s, 1.36, 1.72, Math.PI / 2, 8)
  parked(s, 1.7, 1.72, Math.PI / 2, 3)
  return shine(shine(shine(s, -1, 0.7, 1.7, '#fff0c8', 1), 0.3, 0.7, 1.7, '#fff0c8', 1), 1.42, 0.8, 1, '#ffd9a0', 0.8)
})

// --- Zakłady ---

/** Tarcza piły z zębami */
function pila(r: number, zeby: number): Shape {
  const s = new Shape().look({gloss: 0.9, season: 'czysty'})
  for (let i = 0; i < zeby; i++) {
    const at = (k: number, d: number): Vec => [Math.cos((k / zeby) * TAU) * d, Math.sin((k / zeby) * TAU) * d, 0]
    obustronnie(s, [at(i, r * 0.82), at(i + 0.1, r), at(i + 1, r * 0.82), [0, 0, 0]], i % 2 ? '#dfe5ea' : '#c4ccd4', '#b0b8c2')
  }
  return s.barrel(0, 0, 0, r * 0.2, 0.06, '#c8322a', {along: 'z', sides: 9, cap: '#e8d9a0'})
}

/** Tartak na deski: piła kręci się pod dachem, trociny lecą na kupę */
const traczka = variants(2, v => {
  const s = new Shape()
  patch(s, 0, 0, 1.98, 1.98, '#bda883', 0)
  const [x0, x1, z0, z1, h] = [-0.9, 0.5, -0.92, -0.12, 0.62]
  const dach = nth(['#4f7a5a', '#9c4a3a'], v)
  for (const x of [x0 + 0.04, (x0 + x1) / 2, x1 - 0.04]) for (const z of [z0 + 0.04, z1 - 0.04]) s.box(x, 0, z, 0.055, h, 0.055, T.drewnoC)
  s.box((x0 + x1) / 2, h - 0.03, z1 - 0.04, x1 - x0, 0.05, 0.05, T.drewno, {bottom: true})
  // Tylna ściana z desek, przód otwarty
  for (let i = 0; i < 14; i++) s.box(x0 + 0.05 + i * 0.1, 0, z0 + 0.02, 0.09, h, 0.02, nth(['#b5814a', '#a8753f', '#c08c54'], i))
  gableRoof(s, (x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, 0.34, z1 - z0, dach, {wall: '#b5814a', eave: 0.09, verge: 0.08})
  sign(s, wall((x0 + x1) / 2, z1 + 0.09, 0), 'U JÓZKA', 0, 0.6, 0.1, '#f4ead0', '#7a3b2a', {deep: 0.02, neon: 0.5})
  // Trak: stół z kłodą, która właśnie wjeżdża pod piłę
  const [mx, mz] = [-0.2, -0.5]
  s.box(mx, 0.0, mz, 1.0, 0.16, 0.2, T.stal, {top: '#7d838d'})
  for (let i = 0; i < 6; i++) s.barrel(mx - 0.42 + i * 0.17, 0.165, mz, 0.018, 0.19, '#aab1ba', {along: 'z', sides: 6})
  kloda(s, mx - 0.3, 0.18, mz, 0.072, 0.44, 1)
  for (let i = 0; i < 3; i++) s.box(mx + 0.32, 0.185 + i * 0.026, mz, 0.36, 0.02, 0.13, nth(['#e0bd84', '#d3a96c'], i), {bottom: true})
  spin(s, {shape: pila(0.18, 14), x: mx + 0.05, y: 0.25, z: mz + 0.015, axis: 'z', spins: 900})
  // Szyld, który widać z drugiego końca powiatu: największa piła, jaką Józek miał
  const [px, py, pz] = [(x0 + x1) / 2, h + 0.44, (z0 + z1) / 2]
  for (const m of [-1, 1]) beam(s, [px + m * 0.16, h + 0.22, pz + 0.05], [px, py, pz + 0.05], 0.035, 0.035, T.drewnoC)
  spin(s, {shape: pila(0.36, 20), x: px, y: py, z: pz, axis: 'z', spins: 70})
  s.box(mx + 0.05, 0.38, mz - 0.06, 0.2, 0.09, 0.05, '#e0a92e', {bottom: true})
  // Rura wydmuchuje trociny na żółtą kupę
  s.tube(
    [
      [0.12, 0.2, -0.74],
      [0.62, 0.34, -0.74],
      [0.72, 0.74, -0.7],
      [0.72, 0.8, -0.6],
      [0.72, 0.7, -0.52]
    ],
    0.045,
    T.blacha,
    {sides: 7}
  )
  s.cylinder(0.72, 0, -0.5, 0.25, 0.34, '#ecca86', {sides: 10, r2: 0.03, top: '#f4d99c'})
  s.cylinder(0.56, 0, -0.32, 0.14, 0.16, '#e3bd74', {sides: 8, r2: 0.02})
  // Kłody czekają w piramidzie; tartak bez kłód to stolarnia
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 4 - r; i++) kloda(s, 0.02, 0.01 + r * 0.108, 0.18 + i * 0.125 + r * 0.0625, 0.06, 0.52, i + r)
  for (const x of [-0.26, 0.3]) s.box(x, 0, 0.66, 0.03, 0.16, 0.03, T.drewnoC)
  figure(s, 0.36, -0.02, 0.3, '#c8322a', {hair: '#f0bf2a'})
  // Pieniek z siekierą i kawą
  s.cylinder(-0.3, 0, 0.0, 0.075, 0.1, '#6f4a2c', {sides: 8, top: '#d9b07a'})
  beam(s, [-0.3, 0.1, 0.0], [-0.22, 0.25, 0.02], 0.014, 0.014, T.drewnoJ)
  s.box(-0.215, 0.235, 0.02, 0.07, 0.045, 0.016, '#aab1ba', {bottom: true})
  globe(s, 0.3, 0.88, 0.5)
  tree(s, 0.86, -0.02, 0.62, v + 3, 'swierk')
  return shine(shine(s, -0.2, 0.05, 1.1, '#ffd9a0', 0.9), 0.3, 0.8, 0.8, '#ffce86', 0.6)
})

/** Piec kręgowy z żarem w łukach, komin wyższy od kościoła i dołek po glinie */
const cegielnia = variants(2, v => {
  const s = new Shape()
  const cegla = nth(['#b5583c', '#a5563f'], v)
  patch(s, 0, 0, 1.98, 1.98, '#b98a68', 0)
  const [z, w, d, h] = [-0.44, 1.8, 0.86, 0.48]
  shell(s, 0, 0, z, w, h, d, cegla, shade(cegla, 0.9))
  // Pochyłe przypory jak w prawdziwym piecu
  for (const side of [0, 2] as const) {
    const q = wallOf(0, z, w, d, side)
    for (const a of [-0.88, -0.44, 0, 0.44, 0.88]) slab(s, q, a, 0, 0.07, h - 0.02, 0.05, shade(cegla, 0.8))
    if (side) continue
    for (const a of [-0.66, -0.22, 0.22, 0.66]) {
      // Łuk z żarem: ogień nie gaśnie nawet w burzę
      slab(s, q, a, 0, 0.27, 0.3, 0.012, '#7a3b2a')
      ogien(s, o => {
        plate(o, q, a, 0.02, 0.19, 0.16, '#ff8a2a', 0.0135)
        for (let i = 0; i < 5; i++) {
          const [p, r] = [Math.PI * (i / 5), Math.PI * ((i + 1) / 5)]
          o.tri(
            on(q, a, 0.18, 0.0135),
            on(q, a + Math.cos(p) * 0.095, 0.18 + Math.sin(p) * 0.085, 0.0135),
            on(q, a + Math.cos(r) * 0.095, 0.18 + Math.sin(r) * 0.085, 0.0135),
            '#ffb84a'
          )
        }
        for (const e of [-0.05, 0.01, 0.06]) plate(o, q, a + e, 0.02, 0.028, 0.07 + Math.abs(e), '#ffe08a', 0.0145)
      })
    }
  }
  gableRoof(s, 0, h, z, w, 0.3, d, '#7a3b35', {wall: '#c9a27a', eave: 0.12, verge: 0.06})
  // Kalenica z wywietrznikiem na całej długości
  s.box(0, h + 0.25, z, w - 0.5, 0.12, 0.16, '#8f6a4a', {bottom: true})
  gableRoof(s, 0, h + 0.37, z, w - 0.5, 0.09, 0.16, '#7a3b35', {wall: '#8f6a4a', eave: 0.05, verge: 0.03})
  sign(s, wall(0, z + d / 2 + 0.125, 0), 'CEGIELNIA', 0, h - 0.045, 0.09, '#f4ead0', '#7a3b2a', {deep: 0.02, neon: 0.45})
  stack(s, 0.62, 0, -0.9 + 0.1, 1.85, 0.105, cegla)
  // Suszarnia: półki z mokrymi cegłami pod daszkiem
  const [sx, sz] = [0.18, 0.28]
  for (const x of [-0.17, 0.17]) for (const k of [-0.09, 0.09]) s.box(sx + x, 0, sz + k, 0.026, 0.32, 0.026, T.drewnoC)
  s.box(sx, 0.32, sz, 0.44, 0.024, 0.28, '#8f6a4a', {bottom: true})
  for (const y of [0.09, 0.2]) {
    s.box(sx, y, sz, 0.36, 0.012, 0.2, T.drewnoJ, {bottom: true})
    for (let i = 0; i < 5; i++) s.box(sx - 0.14 + i * 0.07, y + 0.012, sz, 0.045, 0.05, 0.15, i % 2 ? '#a8705a' : '#9a624e')
  }
  // Dołek z gliną, drabina i łopata
  const [gx, gz] = [0.6, 0.6]
  for (let i = 0; i < 10; i++) {
    const at = (k: number, r: number, y: number): Vec => [gx + Math.cos((k / 10) * TAU) * r * 1.15, y, gz - Math.sin((k / 10) * TAU) * r]
    s.quad(at(i, 0.29, 0.012), at(i + 1, 0.29, 0.012), at(i + 1, 0.24, 0.085), at(i, 0.24, 0.085), '#a8603c')
    s.quad(at(i, 0.24, 0.085), at(i + 1, 0.24, 0.085), at(i + 1, 0.16, 0.015), at(i, 0.16, 0.015), '#8f4f32')
    s.tri(at(i, 0.16, 0.015), at(i + 1, 0.16, 0.015), [gx, 0.015, gz], '#7d432b')
  }
  for (const k of [-0.035, 0.035]) stick(s, [gx - 0.08, 0.02, gz + k], [gx - 0.27, 0.27, gz + k], 0.008, T.drewnoJ)
  for (let i = 0; i < 4; i++)
    stick(s, [gx - 0.11 - i * 0.045, 0.06 + i * 0.058, gz - 0.035], [gx - 0.11 - i * 0.045, 0.06 + i * 0.058, gz + 0.035], 0.006, T.drewnoJ)
  figure(s, gx + 0.04, gz, 0.27, '#5a6f8a', {y: 0.0, hair: '#c98a4a'})
  figure(s, -0.46, 0.22, 0.29, '#7a8a5a')
  // Taczka z gliną
  s.box(-0.2, 0.07, 0.24, 0.14, 0.07, 0.11, T.zielen, {taper: 1.25, taperZ: 1.2, top: '#9a5a3a', bottom: true})
  s.barrel(-0.1, 0.035, 0.24, 0.035, 0.022, '#1f2026', {along: 'z', sides: 8})
  for (const k of [-0.04, 0.04]) stick(s, [-0.13, 0.06, 0.24 + k], [-0.34, 0.12, 0.24 + k], 0.007, T.stal)
  return shine(shine(s, -0.45, 0.15, 1.1, OGIEN, 1.1), 0.45, 0.15, 1.1, OGIEN, 1.1)
})

/** Koło zębate: `n` zębów na promieniu r */
const zebatka = (r: number, n: number, c: string): Shape => {
  const s = new Shape().look({gloss: 0.6, season: 'czysty'})
  s.barrel(0, 0, 0, r, 0.07, c, {along: 'z', sides: n, cap: shade(c, 1.18)})
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU
    const [u, k] = [Math.cos(a), Math.sin(a)]
    beam(s, [u * r * 0.94, k * r * 0.94, 0], [u * r * 1.17, k * r * 1.17, 0], r * 0.24, 0.062, c, {tip: 0.7})
  }
  s.barrel(0, 0, 0.012, r * 0.62, 0.07, shade(c, 0.72), {along: 'z', sides: n, cap: shade(c, 0.8)})
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI
    beam(
      s,
      [-Math.cos(a) * r * 0.64, -Math.sin(a) * r * 0.64, 0.045],
      [Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64, 0.045],
      r * 0.16,
      0.02,
      shade(c, 1.1)
    )
  }
  s.barrel(0, 0, 0.02, r * 0.2, 0.09, '#e8edf2', {along: 'z', sides: 8})
  return s
}

/** Fabryka, której fasada sama jest maszyną: koła zębate kręcą się nad bramą */
const maszynownia = variants(2, (v, random) => {
  const s = new Shape()
  const [mur, akcent] = nth(
    [
      ['#9c5240', '#2f7f8f'],
      ['#a06a48', '#c8622a']
    ] as const,
    v
  )
  patch(s, 0, 0, 2.98, 2.98, '#a19a8d', 0)
  const [z, w, d, h] = [-0.52, 2.76, 1.74, 0.82]
  shell(s, 0, 0, z, w, h, d, mur, shade(mur, 0.92))
  s.box(0, 0, z, w + 0.05, 0.08, d + 0.05, '#8f8980')
  sawtooth(s, 0, h, z, w, d, 5, 0.34, shade(mur, 0.96), '#7d8693')
  const f = wallOf(0, z, w, d, 0)
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(0, z, w, d, side)
    const long = side % 2 ? d : w
    slab(s, q, 0, h - 0.06, long + 0.03, 0.05, 0.03, '#e0cfae')
    for (const a of spread(Math.round(long / 0.55) + 1, long + 0.5))
      if (Math.abs(a) < long / 2) slab(s, q, a, 0, 0.06, h - 0.06, 0.025, shade(mur, 0.84))
  }
  factoryPanes(s, wallOf(-0.88, z, 0.9, d, 0), 0.88, 0.26, 0.34, '#e0cfae', random)
  factoryPanes(s, wallOf(0, z, w, d, 1), 1.5, 0.26, 0.34, '#e0cfae', random)
  factoryPanes(s, wallOf(0, z, w, d, 3), 1.5, 0.26, 0.34, '#e0cfae', random)
  // Brama i zębatki: duża napędza małą, mała napędza dyrektora
  brama(s, f, 0.18, 0.03, 0.46, 0.42, akcent)
  glass(s, q => plate(q, f, 0.18, 0.05, 0.4, 0.36, '#c98a4a', 0.019, 0.7))
  spin(s, {shape: zebatka(0.27, 14, '#e0a92e'), x: 0.86, y: 0.62, z: z + d / 2 + 0.06, axis: 'z', spins: 60})
  spin(s, {shape: zebatka(0.155, 8, akcent), x: 1.19, y: 0.29, z: z + d / 2 + 0.06, axis: 'z', spins: -105})
  sign(s, f, 'MASZYNY RÓŻNE', -0.42, 0.7, 0.105, akcent, '#fff6e0', {deep: 0.03, neon: 0.8, wide: 1.5})
  stack(s, -1.12, h, -1.1, 1.15, 0.095, mur)
  // Ramię na dziedzińcu podnosi coś, czego lepiej nie dotykać
  const [ax, az] = [0.42, 0.98]
  s.as({gloss: 0.4}, q => {
    q.cylinder(ax, 0, az, 0.13, 0.1, '#3a3d45', {sides: 10})
    q.cylinder(ax, 0.1, az, 0.08, 0.1, '#f08a2a', {sides: 9})
    beam(q, [ax, 0.18, az], [ax + 0.16, 0.52, az], 0.075, 0.075, '#f08a2a')
    q.barrel(ax + 0.16, 0.52, az, 0.055, 0.1, '#3a3d45', {along: 'z', sides: 9})
    beam(q, [ax + 0.16, 0.52, az], [ax - 0.12, 0.66, az], 0.055, 0.055, '#f08a2a')
    q.barrel(ax - 0.12, 0.66, az, 0.036, 0.07, '#3a3d45', {along: 'z', sides: 8})
    stick(q, [ax - 0.12, 0.66, az], [ax - 0.17, 0.52, az], 0.016, '#c9ced4')
    for (const k of [-0.03, 0.03]) stick(q, [ax - 0.17, 0.52, az], [ax - 0.18, 0.45, az + k], 0.009, '#c9ced4')
  })
  s.box(ax - 0.18, 0.36, az, 0.11, 0.09, 0.1, akcent, {bottom: true, top: shade(akcent, 1.2)})
  neon(s, q => q.box(ax - 0.18, 0.45, az, 0.03, 0.03, 0.03, '#ff4a35'))
  s.box(ax - 0.18, 0, az, 0.24, 0.12, 0.2, '#5b6069', {top: '#7d838d'})
  // Prototyp, który chodzi w kółko
  s.as({gloss: 0.5}, q => {
    const [x, y] = [-0.18, 1.18]
    q.bevel(x, 0.09, y, 0.16, 0.14, 0.12, '#93acc2', {r: 0.015}).box(x, 0.23, y, 0.1, 0.09, 0.09, '#c9ced4')
    for (const m of [-1, 1])
      q.box(x + m * 0.045, 0, y, 0.035, 0.09, 0.05, '#3a3d45').box(x + m * 0.1, 0.1, y, 0.03, 0.1, 0.035, '#7d838d', {bottom: true})
    stick(q, [x, 0.32, y], [x, 0.38, y], 0.005, T.stal)
  })
  neon(s, q => {
    for (const m of [-0.022, 0.022]) q.box(-0.18 + m, 0.265, 1.227, 0.018, 0.018, 0.006, '#7affc0')
    q.ico(-0.18, 0.39, 1.18, 0.013, '#ff4a35')
  })
  figure(s, 0.12, 0.72, 0.29, '#2f5f9a', {hair: '#f0bf2a'})
  canopy(s, wallOf(0, z, w, d, 1), 0.7, 0.42, 0.34, 0.14, akcent)
  fence(s, -1.46, 1.44, -0.36, 1.44, 'siatka', T.stal, 0.2)
  fence(s, 0.86, 1.44, 1.46, 1.44, 'siatka', T.stal, 0.2)
  globe(s, -0.34, 1.4, 0.5)
  globe(s, 0.84, 1.4, 0.5)
  return shine(shine(s, 0.2, 0.7, 1.4, '#ffce86', 1.1), 0.9, 0.6, 1, '#ffd9a0', 0.8)
})

export const MODELE_MAGAZYNY = {
  'plac-skladowy': placSkladowy,
  halda,
  silos,
  chlodnia,
  sejf,
  'hala-magazyn': halaMagazyn,
  'magazyn-port': magazynPort,
  'centrum-log': centrumLog,
  traczka,
  cegielnia,
  maszynownia
}
