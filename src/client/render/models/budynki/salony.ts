import {Matrix4, Vector3} from 'three'
import {autoType} from '../../../../shared/catalog/auta.ts'
import {autoModelFar, autoModelMid, autoOff} from '../../auta/index.ts'
import {type Look3D, Shape, shade, type Vec} from '../../kit.ts'
import {
  bin,
  bush,
  door,
  fence,
  figure,
  flagpole,
  flatRoof,
  gableRoof,
  glass,
  globe,
  lawn,
  letters,
  neon,
  nth,
  on,
  panes,
  patch,
  paving,
  plate,
  shell,
  shine,
  shopfront,
  sign,
  skylight,
  slab,
  solar,
  spin,
  spread,
  T,
  textWidth,
  thuja,
  tree,
  type Wall,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, turned, variants} from '../tools.ts'
import {beczka, buda, opona, placek, pulpit} from './czesci.ts'

// Salony i warsztaty. Z góry najpierw widać auta, bo stoją tu te same modele, które potem jeżdżą, a dopiero potem dach.

const {PI, cos, sin} = Math
/** Maską do ulicy, czyli w +Z; bez obrotu auto patrzy w prawo */
const ULICA = -PI / 2
const RDZA = '#a4623a'

/** Prawdziwe auto z katalogu, zgaszone. Przy wejściu stoi w wersji z bliska, reszta w tej z daleka, bo jest ich dużo. */
const auto = (s: Shape, id: string, x: number, z: number, turn = ULICA, k = 0, o: {y?: number; blisko?: true} = {}): Shape =>
  s.add(autoOff((o.blisko ? autoModelMid : autoModelFar)(id, nth(autoType(id).colors, k))), x, o.y ?? 0.014, z, turn)

/** Część, na której nie leży śnieg, bo po niej poznaje się salon */
const czesc = (look: Partial<Look3D> = {}): Shape => new Shape().look({season: 'odsniezany', ...look})

/** Koło stojące w płaszczyźnie XY: opona, obręcz i szprychy, widoczne z obu stron */
function obrecz(
  s: Shape,
  x: number,
  y: number,
  z: number,
  r: number,
  wide: number,
  o: {rim?: string; spokes?: number; n?: number} = {}
): Shape {
  const {rim = '#c9ced2', spokes = 6, n = 16} = o
  const at = (i: number, k: number, dz: number): Vec => {
    const a = (i / n) * PI * 2
    return [x + cos(a) * r * k, y + sin(a) * r * k, z + dz]
  }
  const d = wide / 2
  for (let i = 0; i < n; i++) {
    const j = i + 1
    s.quad(at(i, 1, -d), at(j, 1, -d), at(j, 1, d), at(i, 1, d), '#26272e')
    s.quad(at(j, 0.8, -d), at(i, 0.8, -d), at(i, 0.8, d), at(j, 0.8, d), rim)
    s.quad(at(i, 0.8, d), at(i, 1, d), at(j, 1, d), at(j, 0.8, d), '#33343c')
    s.quad(at(i, 1, -d), at(i, 0.8, -d), at(j, 0.8, -d), at(j, 1, -d), '#33343c')
  }
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * PI * 2 + 0.3
    stick(s, [x, y, z], [x + cos(a) * r * 0.82, y + sin(a) * r * 0.82, z], r * 0.035, rim)
  }
  return s.barrel(x, y, z, r * 0.12, wide * 1.3, rim, {along: 'z', sides: 6})
}

type Kolka = 'rower' | 'hulajnoga' | 'motor' | 'quad'
/** Jednoślad na wystawę, przodem w +X: ten z `gearShape` ma dziesięć razy więcej ścianek, a stoi ich tu cały rząd */
function kolka(kind: Kolka, color: string): Shape {
  const s = czesc()
  const kolo = (x: number, r: number, w: number, z = 0): Shape => s.barrel(x, r, z, r, w, '#26272e', {along: 'z', sides: 8, cap: '#b9c0c8'})
  if (kind === 'rower') {
    kolo(-0.12, 0.055, 0.014)
    kolo(0.12, 0.055, 0.014)
    stick(s, [-0.12, 0.055, 0], [-0.045, 0.16, 0], 0.011, color)
    stick(s, [-0.045, 0.15, 0], [0.085, 0.15, 0], 0.012, color)
    stick(s, [-0.02, 0.06, 0], [0.085, 0.15, 0], 0.012, color)
    stick(s, [0.12, 0.055, 0], [0.07, 0.21, 0], 0.01, '#b9c0c8')
    s.box(-0.05, 0.165, 0, 0.07, 0.018, 0.035, T.czern, {bottom: true})
    return s.box(0.065, 0.205, 0, 0.018, 0.014, 0.13, T.czern, {bottom: true})
  }
  if (kind === 'hulajnoga') {
    kolo(-0.12, 0.032, 0.02)
    kolo(0.12, 0.032, 0.02)
    s.box(-0.01, 0.04, 0, 0.24, 0.02, 0.055, color, {bottom: true})
    stick(s, [0.12, 0.04, 0], [0.085, 0.27, 0], 0.011, '#b9c0c8')
    return s.box(0.085, 0.265, 0, 0.018, 0.016, 0.13, T.czern, {bottom: true})
  }
  if (kind === 'motor') {
    kolo(-0.12, 0.062, 0.034)
    kolo(0.16, 0.06, 0.026)
    s.box(0, 0.06, 0, 0.12, 0.07, 0.06, '#8b94a1', {bottom: true})
    s.box(0.03, 0.13, 0, 0.12, 0.05, 0.06, color, {taper: 0.7, bottom: true})
    s.box(-0.08, 0.13, 0, 0.13, 0.025, 0.06, '#5a3526', {bottom: true})
    for (const m of [-1, 1]) stick(s, [0.16, 0.06, m * 0.022], [0.08, 0.23, m * 0.022], 0.009, '#d5dade')
    s.box(0.065, 0.235, 0, 0.02, 0.016, 0.17, T.czern, {bottom: true})
    return s.box(0.112, 0.17, 0, 0.03, 0.035, 0.04, '#fff0c0')
  }
  for (const x of [-0.11, 0.12]) for (const z of [-0.085, 0.085]) kolo(x, 0.055, 0.05, z)
  s.box(0, 0.06, 0, 0.26, 0.04, 0.09, T.czern, {bottom: true})
  s.box(0.11, 0.115, 0, 0.13, 0.03, 0.22, color, {bottom: true}).box(-0.11, 0.115, 0, 0.13, 0.03, 0.22, color, {bottom: true})
  s.box(-0.02, 0.1, 0, 0.15, 0.06, 0.07, '#33343c')
  return s.box(0.05, 0.19, 0, 0.018, 0.016, 0.17, T.czern, {bottom: true})
}

/** Kartka z ceną za szybą albo na patyku */
function cena(s: Shape, x: number, z: number, text: string, color = '#c8302a'): void {
  s.box(x, 0, z, 0.014, 0.15, 0.014, T.stal).box(x, 0.12, z, textWidth(text) * 0.055 + 0.05, 0.11, 0.014, T.biel, {bottom: true})
  letters(s, wall(x, z + 0.007, 0), text, 0, 0.175, 0.055, color, {out: 0.004})
}

/** Linie miejsc parkingowych; auta stawia się osobno */
function miejsca(s: Shape, x: number, z: number, n: number, step: number, deep: number, color: string = T.biel): void {
  for (let i = 0; i <= n; i++) patch(s, x + (i - n / 2) * step, z, 0.014, deep, color, 2)
}

/** Sznur chorągiewek między masztami */
function choragiewki(s: Shape, a: Vec, b: Vec, n: number, colors: readonly string[]): void {
  const at = (t: number, low: number): Vec => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - sin(t * PI) * 0.1 - low,
    a[2] + (b[2] - a[2]) * t
  ]
  s.as({sway: 0.4, season: 'czysty'}, q => {
    for (let i = 0; i < n; i++) {
      const [l, r, m] = [at((i + 0.12) / n, 0), at((i + 0.88) / n, 0), at((i + 0.5) / n, 0.1)]
      const c = nth(colors, i)
      q.tri(l, m, r, c).tri(r, m, l, shade(c, 0.85))
    }
  })
}

/** Szklana ściana salonu: szyby od ziemi po dach w cienkich ramach */
function witryna(s: Shape, w: Wall, wide: number, h: number, frame: string, n: number, y = 0.03): void {
  glass(s, q => plate(q, w, 0, y, wide, h - y, '#8fb4c4', 0.012, 1))
  for (let i = 0; i <= n; i++) plate(s, w, (i / n - 0.5) * wide, y, 0.018, h - y, frame, 0.018)
  plate(s, w, 0, y, wide, 0.02, frame, 0.019)
  plate(s, w, 0, y + (h - y) * 0.62, wide, 0.012, frame, 0.019)
}

/** Obrotnica z autem: kręci się powoli, żeby każdy zobaczył zagięty tył */
function obrotnica(s: Shape, x: number, y: number, z: number, r: number, id: string, k: number, color: string): void {
  s.cylinder(x, y, z, r * 1.06, 0.03, shade(color, 0.7), {sides: 14})
  const p = czesc()
  p.cylinder(0, 0, 0, r, 0.02, color, {sides: 14, top: shade(color, 1.15)})
  auto(p, id, 0, 0, 0, k, {y: 0.022, blisko: true})
  spin(s, {shape: p, x, y: y + 0.03, z, axis: 'y', spins: 60})
}

// --- Dla kieszonkowego i emerytury ---

const szopa = variants(3, v => {
  const s = new Shape()
  const [a, b] = nth(
    [
      ['#d8453a', '#f0bf2a'],
      ['#2f7f8f', '#f2a03a'],
      ['#5f9a4a', '#e8d9a8']
    ] as const,
    v
  )
  patch(s, 0, 0, 0.98, 0.98, '#b9a67a', 0)
  patch(s, 0.02, 0.27, 0.86, 0.36, '#cbb98c', 1)
  const [z, w, d] = [-0.2, 0.84, 0.46]
  buda(s, 0, z, w, d, 0.56, 0.44, ['#a8753f', '#b98a50', '#97683a'], 0.12, v + 3)
  pulpit(s, 0, z, w, d, 0.56, 0.44, [a, shade(a, 0.86)], {over: 0.05, n: 6})
  const f = wallOf(0, z, w, d, 0)
  // Wrota otwarte na oścież, bo w środku i tak nic się nie mieści
  plate(s, f, -0.1, 0, 0.44, 0.42, '#3a2c24', 0.006)
  neon(s, q => plate(q, f, -0.1, 0.34, 0.08, 0.04, '#ffd9a0', 0.01), 0.8)
  for (const m of [-1, 1])
    s.add(
      turned(new Shape().box(0, 0, 0, 0.22, 0.42, 0.018, m < 0 ? b : shade(b, 0.92)), 0, m * 0.9),
      -0.1 + m * 0.29,
      0.005,
      z + d / 2 + 0.085
    )
  sign(s, wall(0.02, z + d / 2 + 0.03, 0), 'DWA KÓŁKA', 0, 0.5, 0.07, T.drewnoJ, '#7a2f22', {neon: 0.5, deep: 0.02, pad: 0.02})
  // Koło, od którego wszystko się zaczęło
  const k = czesc()
  obrecz(k, 0, 0, 0, 0.27, 0.05, {rim: b, spokes: 7, n: 14})
  s.add(turned(k, -0.2, 0.25), 0.22, 0.79, z)
  for (const m of [-1, 1]) stick(s, [0.22 + m * 0.18, 0.5, z - 0.05], [0.22, 0.79, z - 0.02], 0.014, T.stal)
  for (const [i, [kind, c]] of (
    [
      ['rower', a],
      ['hulajnoga', '#3f7fb5'],
      ['rower', b],
      ['hulajnoga', '#33343c'],
      ['rower', '#8f5fa8']
    ] as const
  ).entries())
    s.add(kolka(kind, c), -0.36 + i * 0.145, 0.012, 0.29, ULICA + 0.62)
  // Stojak z rurki, do którego nic nie jest przypięte
  for (const x of [-0.44, 0.32]) s.box(x, 0, 0.42, 0.016, 0.09, 0.016, T.stal)
  s.box(-0.06, 0.085, 0.42, 0.78, 0.014, 0.014, T.stal, {bottom: true})
  figure(s, 0.41, 0.18, 0.34, '#5f7f9a', {hair: '#c98a3f'})
  opona(s, -0.43, 0.01, -0.02, 0.055)
  return shine(s, -0.05, 0.25, 1, '#ffcf8a', 0.8)
})

const mietek = variants(2, (v, random) => {
  const s = new Shape()
  patch(s, 0, 0, 1.98, 1.98, '#8f8062', 0)
  placek(s, -0.3, 0.3, 0.42, '#7a6a4e', v + 1, 0.013, 0.98)
  placek(s, 0.55, -0.1, 0.3, '#6f6148', v + 5, 0.014, 0.98)
  // Płot z blachy po starym kiosku
  for (const [x0, z0, x1, z1, c] of [
    [-0.96, -0.96, -0.96, 0.96, '#5f8f7a'],
    [0.96, -0.96, 0.96, 0.96, '#7a8f5a'],
    [-0.96, -0.96, 0.96, -0.96, '#8a7a6a']
  ] as const)
    fence(s, x0, z0, x1, z1, 'deski', c, 0.3)
  fence(s, -0.96, 0.96, -0.25, 0.96, 'deski', '#5f8f7a', 0.3)
  fence(s, 0.62, 0.96, 0.96, 0.96, 'deski', RDZA, 0.3)

  // Biuro: buda, sofa z wystawki i Mietek, który nic nie wie
  const [bx, bz] = [-0.44, -0.66]
  buda(s, bx, bz, 0.84, 0.46, 0.54, 0.44, ['#b9ab8e', '#a89a7d'], 0.14, v, true)
  pulpit(s, bx, bz, 0.84, 0.46, 0.54, 0.44, [RDZA, '#8d8f96', '#b06f45', '#7d8086'], {over: 0.07, n: 7})
  const f = wallOf(bx, bz, 0.84, 0.46, 0)
  door(s, f, 0.22, '#6f4a2c', {step: false})
  panes(s, f, [-0.16], [0.2], 0.24, 0.17, random, {frame: T.biel, lit: 1})
  s.box(bx - 0.18, 0, bz + 0.38, 0.3, 0.07, 0.13, '#8f3a3a').box(bx - 0.18, 0.07, bz + 0.33, 0.3, 0.09, 0.04, '#a34444')
  sign(s, wall(bx, bz + 0.26, 0), 'SZROT', 0, 0.66, 0.15, '#efe2bc', '#b8302a', {neon: 0.7, deep: 0.02})
  figure(s, bx + 0.42, bz + 0.42, 0.34, '#4f6f4a', {hair: '#cfd0cc'})

  const stock = ['duzyfiat', 'nyska', 'polonez', 'trabant', 'golf', 'garbus']
  auto(s, nth(stock, v), -0.66, 0.1, ULICA + 0.14, 1)
  auto(s, nth(stock, v + 1), -0.24, 0.16, ULICA - 0.06, 2)
  auto(s, nth(stock, v + 3), -0.64, 0.7, 0.1, 0)
  // Prasa robi z auta teczkę: te stosy były kiedyś czyjąś dumą
  for (const [i, [px, pz, n]] of (
    [
      [0.62, -0.72, 5],
      [0.7, -0.36, 3],
      [0.7, 0.02, 4]
    ] as const
  ).entries())
    for (let k = 0; k < n; k++) {
      const wrak = autoOff(autoModelFar(nth(stock, i * 2 + k + v), nth(['#a4623a', '#5f7f8f', '#b8a04a', '#8a3f3a', '#6f7f5a'], i + k * 2)))
      s.place(
        wrak,
        new Matrix4()
          .makeRotationY(((k * 7 + i) % 5) * 0.05 - 0.1)
          .scale(new Vector3(1, 0.38, 1))
          .setPosition(px, 0.02 + k * 0.105, pz)
      )
    }
  // Dźwig z magnesem trzyma następne
  const [dx, dz] = [0.2, -0.6]
  s.box(dx, 0, dz, 0.24, 0.12, 0.24, '#4b4f58').box(dx, 0.12, dz, 0.18, 0.22, 0.2, '#f0b41c')
  for (const m of [-1, 1])
    for (const k of [-1, 1]) stick(s, [dx + m * 0.05, 0.34, dz + k * 0.05], [dx + m * 0.025, 1.2, dz + k * 0.025], 0.014, '#f0b41c')
  for (let i = 0; i < 5; i++)
    stick(s, [dx - 0.045, 0.4 + i * 0.16, dz + 0.045], [dx + 0.045, 0.48 + i * 0.16, dz + 0.045], 0.009, '#c98a14')
  beam(s, [dx - 0.2, 1.2, dz - 0.08], [dx + 0.34, 1.26, dz + 0.5], 0.05, 0.05, '#f0b41c')
  s.box(dx - 0.2, 1.1, dz - 0.08, 0.12, 0.12, 0.12, '#4b4f58', {bottom: true})
  stick(s, [dx + 0.3, 1.25, dz + 0.46], [dx + 0.3, 0.92, dz + 0.46], 0.008, '#33343c')
  s.cylinder(dx + 0.3, 0.86, dz + 0.46, 0.1, 0.06, '#8f2a22', {sides: 10, r2: 0.07})
  s.add(turned(autoOff(autoModelFar('lada', '#b8452f')), 0.1, 0, 0.16), dx + 0.3, 0.66, dz + 0.46, 0.5)
  for (let i = 0; i < 4; i++) opona(s, 0.84, 0.01 + i * 0.046, -0.32, 0.07)
  beczka(s, 0.2, -0.84, RDZA)
  beczka(s, 0.06, -0.82, '#4a78a0')
  cena(s, -0.24, 0.52, v ? 'NA CZĘŚCI' : 'JEŹDZI?')
  for (const x of [-0.25, 0.62]) s.box(x, 0, 0.96, 0.03, 0.74, 0.03, T.drewnoC)
  choragiewki(s, [-0.25, 0.72, 0.96], [0.62, 0.72, 0.96], 7, ['#d8453a', '#f0bf2a', '#4a86b8', '#f2eee4'])
  return shine(shine(s, bx, -0.3, 1.2, '#ffc77a', 0.9), 0.2, 0.6, 1.2, '#ffe0b0', 0.4)
})

const gielda = variants(2, v => {
  const s = new Shape()
  lawn(s, 0, 0, 2.98, 2.98, '#8aa652')
  for (const z of [0.98, -0.02, -1.02]) patch(s, 0, z, 2.8, 0.3, '#9c8a62', 1)
  patch(s, 0.05, 0, 0.32, 2.9, '#9c8a62', 1)
  // Rzędy aut: kto przyjechał o czwartej, ten stoi przy bramie
  const rows = [
    ['maluch', 'golf', 'polonez', 'multipla', 'garbus', 'nyska'],
    ['passerati', 'ogorek', 'tarpan', 'mini', 'warszawa', 'lada'],
    ['londyn', 'trabant', 'defender', 'kaczka', 'pincet', 'impala']
  ]
  for (const [r, z] of [0.5, -0.5, -1.2].entries())
    for (const [i, x] of [-1.24, -0.85, -0.46, 0.52, 0.9, 1.24].entries())
      auto(
        s,
        rows[(r + v) % 3]![i]!,
        x,
        z - (r === 2 ? 0.02 : 0),
        (r === 1 ? -1 : 1) * ULICA + ((i * 7 + r * 3) % 5) * 0.05 - 0.1,
        i + r + v
      )
  // Brama z desek, nad którą ktoś się pomylił w liczeniu liter
  for (const x of [-0.56, 0.66]) s.box(x, 0, 1.38, 0.06, 0.94, 0.06, T.drewnoC)
  sign(s, wall(0.05, 1.39, 0), 'GIEŁDA', 0, 0.8, 0.22, '#f0bf2a', '#b8302a', {neon: 0.9, wide: 1.34, deep: 0.04})
  sign(s, wall(0.05, 1.37, PI), 'GIEŁDA', 0, 0.8, 0.22, '#f0bf2a', '#b8302a', {neon: 0.4, wide: 1.34, deep: 0.02})
  fence(s, -1.47, 1.38, -0.56, 1.38, 'siatka', '#9aa3a8', 0.2)
  fence(s, 0.66, 1.38, 1.47, 1.38, 'siatka', '#9aa3a8', 0.2)
  // Kiełbasa z rusztu: jedyny towar bez ukrytych wad
  const [gx, gz] = [-0.95, 1.06]
  for (const x of [-0.26, 0.26]) for (const z of [-0.16, 0.16]) s.box(gx + x, 0, gz + z, 0.02, 0.42, 0.02, T.stal)
  for (let i = 0; i < 6; i++) {
    const [l, r] = [gx - 0.33 + i * 0.11, gx - 0.22 + i * 0.11]
    const c = i % 2 ? T.biel : '#d8453a'
    s.quad([l, 0.42, gz + 0.22], [r, 0.42, gz + 0.22], [r, 0.56, gz], [l, 0.56, gz], c)
    s.quad([r, 0.42, gz - 0.22], [l, 0.42, gz - 0.22], [l, 0.56, gz], [r, 0.56, gz], c)
    s.quad([r, 0.42, gz + 0.22], [l, 0.42, gz + 0.22], [l, 0.56, gz], [r, 0.56, gz], shade(c, 0.6))
  }
  s.box(gx, 0, gz + 0.1, 0.46, 0.17, 0.12, T.drewno, {top: '#33343c'})
  for (let i = 0; i < 4; i++) s.barrel(gx - 0.15 + i * 0.1, 0.185, gz + 0.1, 0.016, 0.09, '#b5563a', {along: 'z', sides: 5})
  figure(s, gx, gz - 0.06, 0.34, '#f2eee4', {hair: '#cfd0cc'})
  figure(s, 0.02, 1.02, 0.34, '#4f7298')
  figure(s, 0.14, 0.02, 0.34, '#8a7a5a', {hair: '#c98a3f'})
  figure(s, -0.06, -0.86, 0.34, '#7a5a6a')
  // Megafon, z którego od rana szukają właściciela opla
  s.box(1.3, 0, 0.98, 0.03, 0.9, 0.03, T.stal)
  for (const m of [-1, 1])
    s.add(
      turned(czesc().cylinder(0, 0, 0, 0.03, 0.16, '#c9ced2', {sides: 7, r2: 0.09, top: T.czern}), 0, 0, m * 1.3),
      1.3 - m * 0.02,
      0.84,
      0.98
    )
  cena(s, -0.46, 0.88, '999')
  cena(s, 0.92, 0.88, v ? 'PILNE' : '2+1')
  cena(s, -0.86, -0.12, 'IGŁA', '#2f6f4a')
  for (const [x, z] of [
    [-1.36, -0.94],
    [1.36, -0.96]
  ] as const)
    bush(s, x, z, 0.09, v + 2)
  return shine(shine(s, 0, 1.1, 2, '#ffe0b0', 0.8), gx, gz, 1, '#ffb765', 0.8)
})

const zaspa = variants(2, v => {
  const s = new Shape()
  const a = v ? '#2f5f9a' : '#a8322e'
  s.as({season: 'czysty'}, q => patch(q, 0, 0, 0.98, 0.98, '#e6eef2', 0, 'czysty'))
  const [z, d] = [-0.16, 0.6]
  // Szałas po sam śnieg: dwie połacie i szczyt z desek
  const [low, top, half] = [0.02, 0.9, 0.46]
  for (const m of [-1, 1] as const) {
    const p = (x: number, y: number, dz: number): Vec => [x * m, y, z + dz]
    const e = d / 2 + 0.05
    const c = [p(half, low, e), p(half, low, -e), p(0, top, -e), p(0, top, e)] as const
    if (m > 0) s.quad(c[0], c[1], c[2], c[3], a)
    else s.quad(c[1], c[0], c[3], c[2], shade(a, 0.9))
    // Czapa śniegu zostaje także w lipcu, bo firma o to dba
    s.as({season: 'czysty'}, q => {
      const n = (t: number, dz: number, up: number): Vec => p(half * (1 - t) + up * 0.02, low + (top - low) * t + up * 0.03, dz)
      const g = [n(0.52, e + 0.01, 1), n(0.52, -e - 0.01, 1), n(1, -e - 0.01, 1), n(1, e + 0.01, 1)] as const
      if (m > 0) q.quad(g[0], g[1], g[2], g[3], '#f7fbfd')
      else q.quad(g[1], g[0], g[3], g[2], '#e9f1f5')
    })
  }
  for (const [turn, dz] of [
    [0, d / 2],
    [PI, -d / 2]
  ] as const) {
    const g = wall(0, z + dz, turn)
    s.tri(on(g, -half + 0.03, 0, 0), on(g, half - 0.03, 0, 0), on(g, 0, top - 0.05, 0), T.drewnoJ)
  }
  const f = wall(0, z + d / 2, 0)
  door(s, f, 0, shade(a, 0.75), {wide: 0.2, h: 0.4, step: false})
  sign(s, f, 'ZASPA', 0, 0.53, 0.09, '#f7fbfd', a, {neon: 0.8, deep: 0.03, pad: 0.025})
  // Skuter prosto z taśmy, na nartach i w kolorze ostrzegawczym
  const m = czesc()
  m.box(-0.06, 0.03, 0, 0.26, 0.05, 0.1, '#26272e', {bottom: true}).box(0.07, 0.06, 0, 0.15, 0.08, 0.13, '#f0b52e', {taper: 0.7})
  m.box(-0.08, 0.08, 0, 0.18, 0.04, 0.08, '#33343c').box(0.03, 0.17, 0, 0.018, 0.014, 0.15, '#26272e', {bottom: true})
  for (const q of [-0.07, 0.07])
    beam(m, [0.02, 0.012, q], [0.24, 0.012, q], 0.03, 0.012, '#d8322a', {caps: true}).box(0.12, 0.02, q, 0.014, 0.05, 0.014, T.stal)
  s.add(m, 0.27, 0.02, 0.31, ULICA + 0.5)
  // Sanki na sztorc i bałwan, który zna ceny
  const sled = czesc()
  for (const q of [-0.06, 0.06]) beam(sled, [q, 0, 0], [q, 0.4, 0], 0.014, 0.022, a, {caps: true})
  for (let i = 0; i < 5; i++) sled.box(0, 0.06 + i * 0.07, 0.014, 0.15, 0.04, 0.012, T.drewnoJ, {bottom: true})
  s.add(turned(sled, -0.16), -0.2, 0.01, 0.2)
  s.as({season: 'czysty'}, q => {
    q.ico(-0.33, 0.09, 0.36, 0.1, '#ffffff', {seed: 1})
      .ico(-0.33, 0.22, 0.36, 0.074, '#f7fbfd', {seed: 2})
      .ico(-0.33, 0.32, 0.36, 0.055, '#ffffff', {seed: 3})
    q.cylinder(-0.33, 0.36, 0.36, 0.035, 0.05, '#26272e', {sides: 7})
    q.box(-0.33, 0.315, 0.42, 0.014, 0.014, 0.05, '#e8791e')
  })
  s.box(-0.33, 0.14, 0.455, 0.2, 0.09, 0.012, T.biel, {bottom: true})
  letters(s, wall(-0.33, 0.461, 0), '-20%', 0, 0.185, 0.045, '#c8302a', {out: 0.003})
  thuja(s, 0.4, -0.34, 0.5, v)
  return shine(s, 0, 0.25, 1, '#ffd9a0', 0.9)
})

// --- Dwa koła i cztery pola ---

const jednoslady = variants(2, (v, random) => {
  const s = new Shape()
  const [a, dark] = [v ? '#e8702a' : '#2f8f8a', '#2b2f3a']
  paving(s, 0, 0, 1.98, 1.98, 0.4, '#b9b7b2')
  const [z, w, d, h] = [-0.4, 1.3, 0.92, 0.6]
  shell(s, 0, 0, z, w, h, d, '#e9e6de', '#dcd8ce')
  witryna(s, wallOf(0, z, w, d, 0), w - 0.08, h - 0.04, dark, 6)
  slab(s, wallOf(0, z, w, d, 0), 0, 0, 0.26, 0.46, 0.03, dark)
  glass(s, q => plate(q, wallOf(0, z, w, d, 0), 0, 0.03, 0.2, 0.4, '#a8c8d4', 0.036, 1))
  flatRoof(s, 0, h, z, w, d, dark, {h: 0.05, floor: '#8b8d95'})
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k), spread(2, d * 0.8), [0.2], 0.26, 0.24, random, {frame: dark})
  door(s, wallOf(0, z, w, d, 2), 0.3, dark, {step: false, pane: false})
  // Cały salon jest rowerem: koła po bokach, rama przez dach, dzwonek działa
  const k = czesc()
  for (const x of [-0.62, 0.62]) obrecz(k, x, 0.48, 0, 0.47, 0.09, {rim: '#d5dade', spokes: 9, n: 18})
  const rama = (p: Vec, q: Vec, r = 0.03): void => void k.tube([p, q], r, a, {sides: 6})
  rama([-0.62, 0.48, 0], [-0.3, 1.12, 0])
  rama([-0.3, 1.06, 0], [0.46, 1.1, 0], 0.036)
  rama([-0.12, 0.68, 0], [0.46, 1.08, 0], 0.036)
  rama([-0.12, 0.68, 0], [-0.32, 1.2, 0])
  k.tube(
    [
      [0.62, 0.48, 0],
      [0.5, 1, 0],
      [0.44, 1.3, 0]
    ],
    0.026,
    '#d5dade',
    {sides: 6}
  )
  k.bevel(-0.35, 1.2, 0, 0.3, 0.06, 0.14, dark, {r: 0.025, bottom: true})
  k.tube(
    [
      [0.3, 1.34, 0.26],
      [0.44, 1.3, 0.1],
      [0.44, 1.3, -0.1],
      [0.3, 1.34, -0.26]
    ],
    0.022,
    dark,
    {sides: 5}
  )
  s.add(k, 0, 0, z + 0.05)
  sign(s, wall(0.08, z + d / 2 + 0.02, 0), 'DWA KOŁA', 0, 0.72, 0.14, dark, '#ffe2a0', {neon: 1, deep: 0.04})
  // Przed wejściem stoją od najtańszych do takich, po które przychodzi się z żoną
  patch(s, 0, 0.56, 1.8, 0.62, '#8f929b', 1)
  for (const [i, [kind, c]] of (
    [
      ['hulajnoga', '#f0bf2a'],
      ['rower', '#3f7fb5'],
      ['rower', '#d8453a'],
      ['motor', '#8fd0c0'],
      ['motor', '#1f2128'],
      ['quad', '#4f9a3a']
    ] as const
  ).entries())
    s.add(kolka(kind, c), -0.76 + i * 0.29 + (i > 4 ? 0.05 : 0), 0.018, 0.56, ULICA + 0.62, 1.15)
  figure(s, 0.24, 0.24, 0.34, a, {hair: '#33343c'})
  figure(s, -0.36, 0.82, 0.34, '#7a6a9a', {hair: '#c98a3f'})
  cena(s, 0.86, 0.88, 'RATY')
  return shine(shine(s, 0, 0.3, 1.7, '#ffe8c8', 1.1), 0, -0.4, 1.2, '#ffe0b0', 0.5)
})

const rolniczy = variants(2, (v, random) => {
  const s = new Shape()
  const [zielony, zolty] = ['#3f7f3a', '#f0c21a']
  lawn(s, 0, 0, 1.98, 1.98, '#93a852')
  patch(s, 0.12, 0.36, 1.66, 1.16, '#b39a68', 1)
  // Stodoła z łamanym dachem
  const [x, z, w, d, h] = [-0.3, -0.52, 1.26, 0.82, 0.5]
  shell(s, x, 0, z, w, h, d, '#a83a2e', '#983328')
  const f = wallOf(x, z, w, d, 0)
  for (const [i, wide] of [0.46, 0.46].entries()) {
    const a = -0.34 + i * 0.6
    plate(s, f, a, 0, wide, 0.42, '#4a2f28', 0.006)
    for (const m of [-1, 1]) slab(s, f, a + m * (wide / 2 + 0.02), 0, 0.035, 0.45, 0.02, T.biel, {bottom: false})
    slab(s, f, a, 0.42, wide + 0.075, 0.035, 0.02, T.biel)
  }
  neon(s, q => plate(q, f, 0.26, 0.3, 0.3, 0.05, '#ffd9a0', 0.012), 0.6)
  const prof: readonly (readonly [number, number])[] = [
    [d / 2 + 0.07, h - 0.04],
    [d / 2 - 0.1, h + 0.25],
    [0, h + 0.38]
  ]
  for (const m of [-1, 1] as const)
    for (let i = 0; i < 2; i++) {
      const [[z0, y0], [z1, y1]] = [prof[i]!, prof[i + 1]!]
      const [l, r] = [x - w / 2 - 0.06, x + w / 2 + 0.06]
      const c = i ? '#6f7684' : '#7d8492'
      if (m > 0) s.quad([l, y0, z + z0], [r, y0, z + z0], [r, y1, z + z1], [l, y1, z + z1], c)
      else s.quad([r, y0, z - z0], [l, y0, z - z0], [l, y1, z - z1], [r, y1, z - z1], c)
      if (m > 0) s.quad([r, y0, z + z0], [l, y0, z + z0], [l, y1, z + z1], [r, y1, z + z1], shade(c, 0.6))
    }
  for (const [side, px] of [
    [1, x + w / 2],
    [3, x - w / 2]
  ] as const) {
    const g = wall(px, z, side === 1 ? PI / 2 : -PI / 2)
    s.quad(on(g, -d / 2, h, 0), on(g, d / 2, h, 0), on(g, d / 2 - 0.13, h + 0.22, 0), on(g, -d / 2 + 0.13, h + 0.22, 0), '#983328')
    s.tri(on(g, -d / 2 + 0.13, h + 0.22, 0), on(g, d / 2 - 0.13, h + 0.22, 0), on(g, 0, h + 0.36, 0), '#983328')
    panes(s, g, [0], [h - 0.02], 0.16, 0.16, random, {frame: T.biel, bars: [1, 1]})
  }
  sign(s, wall(x, z + d / 2 + 0.03, 0), 'DŻON DIR', 0, 0.63, 0.15, zielony, zolty, {neon: 0.9, deep: 0.05, wide: 1.22})
  // Kolba na dachu. Prawdziwa, tylko plon był dobry.
  const kolba = czesc()
  kolba.lathe(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.13, 0.12],
      [0.125, 0.28],
      [0.09, 0.42],
      [0, 0.52]
    ],
    [zolty, '#f6d24a', zolty, '#e8b410'],
    9
  )
  for (let i = 0; i < 4; i++) {
    const t = (i / 4) * PI * 2 + 0.4
    beam(kolba, [cos(t) * 0.09, -0.04, sin(t) * 0.09], [cos(t) * 0.2, 0.26, sin(t) * 0.2], 0.12, 0.02, '#5f9a3a', {tip: 0.15})
  }
  s.add(turned(kolba, 0, 0, -0.32), x - 0.2, h + 0.36, z)
  // Silos
  s.cylinder(0.72, 0, -0.62, 0.21, 0.86, '#c3c8cc', {sides: 12})
  s.cylinder(0.72, 0.86, -0.62, 0.225, 0.17, '#9aa3ab', {sides: 12, r2: 0.03})
  for (const y of [0.24, 0.5, 0.76]) s.cylinder(0.72, y, -0.62, 0.216, 0.02, '#a5acb2', {sides: 12})
  auto(s, 'ciagnik', -0.62, 0.42, ULICA + 0.1, 0, {blisko: true})
  auto(s, 'ciagnik', -0.2, 0.42, ULICA + 0.1, 1)
  auto(s, 'kombajn', 0.46, 0.5, ULICA + 0.06, 0)
  auto(s, v ? 'widlak' : 'koparka', -0.56, 0.84, 0, 0)
  for (const [i, [bx, bz]] of (
    [
      [0.76, -0.22],
      [0.55, -0.18],
      [0.66, -0.2]
    ] as const
  ).entries())
    s.barrel(bx, i === 2 ? 0.25 : 0.09, bz, 0.09, 0.17, '#e0c060', {along: 'z', sides: 9, cap: '#c9a548'})
  figure(s, 0.04, 0.82, 0.34, zielony, {hair: '#cfd0cc'})
  cena(s, 0.86, 0.86, 'PO ŻNIW', '#2f6f4a')
  return shine(shine(s, x, 0.1, 1.5, '#ffd6a0', 0.9), 0.5, 0.5, 1.2, '#ffe0b0', 0.4)
})

const dziwny = variants(2, v => {
  const s = new Shape()
  const [fiolet, limonka] = ['#6f4f9a', '#b8d83a']
  paving(s, 0, 0, 1.98, 1.98, 0.5, '#a8a2b0')
  for (let i = 0; i < 6; i++) patch(s, -0.75 + i * 0.3, 0.62, 0.15, 0.62, i % 2 ? '#8f88a0' : '#bdb6c6', 1)
  // Hangar z beczki
  const [z, w, r] = [-0.42, 1.6, 0.5]
  const n = 9
  const arc = (i: number, x: number, k = 1): Vec => [x, 0.12 + sin((i / n) * PI) * r * k, z + cos((i / n) * PI) * r * k]
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 5; j++) {
      const [l, q] = [-w / 2 + (w * j) / 5, -w / 2 + (w * (j + 1)) / 5]
      s.quad(arc(i, l), arc(i, q), arc(i + 1, q), arc(i + 1, l), j % 2 ? fiolet : shade(fiolet, 1.14))
    }
    for (const m of [-1, 1] as const) {
      const x = (m * w) / 2
      if (m > 0) s.tri([x, 0.12, z], arc(i + 1, x), arc(i, x), '#d9d2e2')
      else s.tri([x, 0.12, z], arc(i, x), arc(i + 1, x), '#d9d2e2')
    }
  }
  s.box(0, 0, z, w, 0.12, r * 2, '#4a4458')
  // Wejście z żarówek
  const f = wall(0, z + r, 0)
  slab(s, f, 0, 0, 0.62, 0.5, 0.06, '#33303f')
  glass(s, q => plate(q, f, 0, 0.03, 0.5, 0.4, '#a8c8d4', 0.066, 1))
  plate(s, f, 0, 0.03, 0.014, 0.4, limonka, 0.07)
  neon(s, q => {
    for (let i = 0; i < 9; i++) q.box(-0.28 + i * 0.07, 0.455, z + r + 0.065, 0.026, 0.026, 0.02, nth(['#ffd27a', limonka, '#ff8ad0'], i))
  })
  sign(s, wall(0, z + r + 0.02, 0), 'WYNALAZKI', 0, 0.6, 0.13, null, limonka, {neon: 1})
  slab(s, wall(0, z + r - 0.02, 0), 0, 0.5, 1.28, 0.21, 0.035, '#33303f')
  // Na dachu kręci się bananowóz. Nikt go nie włączał i nikt nie umie wyłączyć.
  s.cylinder(0.02, 0.6, z, 0.12, 0.12, '#4a4458', {sides: 10})
  obrotnica(s, 0.02, 0.7, z, 0.36, v ? 'kaczka' : 'bananowoz', 0, '#e8e2ee')
  // Trybik z boku, który napędza całą resztę
  for (const [x, y, dz, k, c] of [
    [-0.66, 0.52, z + 0.42, 0.2, limonka],
    [-0.4, 0.68, z + 0.36, 0.13, '#e86aa8']
  ] as const) {
    const g = czesc()
    g.barrel(0, 0, 0, k, 0.05, c, {along: 'z', sides: 14, cap: shade(c, 1.08)})
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * PI * 2
      beam(g, [cos(t) * k * 0.9, sin(t) * k * 0.9, 0], [cos(t) * k * 1.24, sin(t) * k * 1.24, 0], 0.05, k * 0.3, c, {caps: true})
    }
    g.barrel(0, 0, 0, k * 0.34, 0.07, '#33303f', {along: 'z', sides: 8})
    spin(s, {shape: g, x, y, z: dz, axis: 'z', spins: k > 0.15 ? 90 : -140})
  }
  auto(s, 'wanna', -0.7, 0.5, ULICA + 0.2, 0, {blisko: true})
  auto(s, 'hotrod', -0.28, 0.6, ULICA + 0.1, 0)
  auto(s, 'monster', 0.24, 0.56, ULICA, v, {blisko: true})
  auto(s, v ? 'bolid' : 'delorean', 0.72, 0.52, ULICA - 0.14, 0)
  figure(s, 0.48, 0.26, 0.34, limonka, {hair: '#e8e2ee'})
  cena(s, -0.02, 0.9, '???', fiolet)
  bin(s, 0.88, 0.06, limonka)
  return shine(shine(s, 0, 0.3, 1.7, '#d8c0ff', 1), 0, 0.7, 1.2, '#e8ffb0', 0.4)
})

const klasyk = variants(2, v => {
  const s = new Shape()
  const [mieta, krem, roz] = ['#7fbfae', '#f2e8d0', '#d8605a']
  paving(s, 0, 0, 1.98, 1.98, 0.5, '#c9c2b4')
  const [z, w, d] = [-0.46, 1.5, 0.84]
  // Zaokrąglone rogi z czasów, gdy auta miały płetwy
  const plan: (readonly [number, number])[] = []
  for (const [cx, cz, t0] of [
    [w / 2 - 0.24, d / 2 - 0.24, 0],
    [w / 2 - 0.24, -d / 2 + 0.24, 1],
    [-w / 2 + 0.24, -d / 2 + 0.24, 2],
    [-w / 2 + 0.24, d / 2 - 0.24, 3]
  ] as const)
    for (let i = 0; i <= 3; i++) {
      const t = PI / 2 - (t0 + i / 3) * (PI / 2)
      plan.push([cx + cos(t) * 0.24, z + cz + sin(t) * 0.24])
    }
  const grow = (k: number): (readonly [number, number])[] => plan.map(([x, q]) => [x * k, z + (q - z) * k] as const)
  s.prism(plan, 0, 0.1, roz)
  s.as({gloss: 0.8, season: 'czysty'}, q => q.prism(grow(0.985), 0.1, 0.32, '#8fb8c0'))
  for (const [i, [x, q]] of plan.entries()) if (i % 2 === 0) s.box(x, 0.1, q, 0.028, 0.32, 0.028, krem)
  s.prism(grow(1.03), 0.42, 0.14, krem, {bottom: true})
  s.prism(grow(1.1), 0.5, 0.045, mieta, {top: '#9ad2c2', bottom: true})
  neon(s, q => q.prism(grow(1.07), 0.47, 0.02, '#ff9ab0', {bottom: true}), 0.9)
  s.prism(grow(0.6), 0.55, 0.08, krem, {top: mieta})
  const f = wall(0, z + d / 2, 0)
  slab(s, f, 0, 0, 0.3, 0.42, 0.03, krem)
  glass(s, q => plate(q, f, 0, 0.03, 0.22, 0.35, '#a8c8d4', 0.036, 1))
  neon(s, q => letters(q, wall(0, z + d / 2 + 0.05, 0), 'KLASYKI', 0, 0.68, 0.15, roz, {out: 0.012}), 1)
  // Pylon z gwiazdą, którą widać z autostrady, a tej jeszcze nie ma
  s.box(0.56, 0.5, z + 0.12, 0.14, 0.82, 0.05, roz, {taper: 0.7})
  neon(s, q => {
    const g = wall(0.56, z + 0.15, 0)
    for (const back of [false, true]) {
      const p = back ? wall(0.56, z + 0.09, PI) : g
      const c = on(p, 0, 1.42, 0.02)
      for (let i = 0; i < 10; i++) {
        const at = (k: number): Vec => {
          const t = (k / 10) * PI * 2 + PI / 2
          const r = k % 2 ? 0.09 : 0.23
          return on(p, cos(t) * r, 1.42 + sin(t) * r, 0.0)
        }
        q.tri(c, at(i), at(i + 1), '#ffd86a')
      }
    }
  })
  letters(s, wall(0.56, z + 0.146, 0), '57', 0, 0.98, 0.06, krem, {out: 0.004})
  // Szachownica i kula: garbus kręci się na środku, reszta patrzy z zazdrością
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) patch(s, -0.7 + i * 0.2, 0.28 + j * 0.2, 0.2, 0.2, '#3a3d46', 1)
  obrotnica(s, 0, 0.01, 0.52, 0.31, v ? 'syrena' : 'garbus', 1, krem)
  auto(s, 'impala', -0.68, 0.5, ULICA + 0.12, 0, {blisko: true})
  auto(s, v ? 'mini' : 'warszawa', 0.68, 0.48, ULICA - 0.12, 1)
  auto(s, 'trabant', 0.86, -0.46, ULICA, 1)
  auto(s, 'maluch', -0.87, -0.46, ULICA, 0)
  figure(s, -0.34, 0.2, 0.34, roz, {hair: '#33343c'})
  globe(s, -0.94, 0.94, 0.5)
  globe(s, 0.94, 0.94, 0.5)
  return shine(shine(s, 0, 0.2, 1.8, '#ffc0c8', 1), 0, 0.7, 1.2, '#ffe8c8', 0.6)
})

// --- Salony marek ---

/** Dmuchaniec, który macha rękami na widok gotówki */
function dmuchaniec(s: Shape, x: number, z: number, color: string, h = 0.9): void {
  s.cylinder(x, 0, z, 0.09, 0.08, '#33343c', {sides: 8})
  s.as({sway: 1, season: 'czysty'}, q => {
    q.tube(
      [
        [x, 0.08, z],
        [x - 0.03, h * 0.35, z],
        [x + 0.04, h * 0.66, z],
        [x, h, z]
      ],
      0.06,
      color,
      {sides: 7}
    )
    for (const m of [-1, 1])
      q.tube(
        [
          [x + 0.03, h * 0.66, z],
          [x + m * 0.16, h * 0.8, z],
          [x + m * 0.24, h * (m > 0 ? 1.02 : 0.68), z]
        ],
        0.026,
        color,
        {sides: 5}
      )
    for (const m of [-1, 1]) q.box(x + m * 0.025, h * 0.88, z + 0.055, 0.018, 0.03, 0.012, '#26272e')
    q.box(x, h * 0.8, z + 0.058, 0.07, 0.018, 0.012, '#26272e')
  })
}

const popularny = variants(2, (v, random) => {
  const s = new Shape()
  const [blue, light] = ['#1f4f8f', '#e8ecef']
  paving(s, 0, 0, 2.98, 2.98, 0.75, '#aeb2b8')
  const [x, z, w, d, h] = [0.3, -0.72, 2.2, 1.3, 0.78]
  shell(s, x, 0, z, w, h, d, light, '#dde2e6')
  witryna(s, wallOf(x, z, w, d, 0), w - 0.1, 0.6, blue, 9)
  witryna(s, wallOf(x, z, w, d, 1), d - 0.1, 0.6, blue, 5)
  slab(s, wallOf(x, z, w, d, 0), 0, 0.6, w + 0.06, 0.22, 0.06, blue)
  flatRoof(s, x, h + 0.02, z, w, d, blue, {h: 0.06, floor: '#9aa0a8'})
  sign(s, wall(x, z + d / 2 + 0.06, 0), 'FOLKSWAGON', 0, 0.71, 0.14, null, '#ffffff', {neon: 1})
  slab(s, wallOf(x, z, w, d, 0), 0, 0, 0.36, 0.5, 0.05, blue)
  glass(s, q => plate(q, wallOf(x, z, w, d, 0), 0, 0.03, 0.28, 0.42, '#a8c8d4', 0.056, 1))
  panes(s, wallOf(x, z, w, d, 2), spread(5, w * 0.9), [0.3], 0.24, 0.22, random, {frame: blue})
  solar(s, x + 0.4, h + 0.03, z, 1.2, 4, 0.24, 0.17)
  skylight(s, x - 0.62, h + 0.03, z, 0.5, 0.6)
  // Wieża na auta: odbiór windą, faktura schodami
  const [tx, tz] = [-1.12, -0.86]
  s.cylinder(tx, 0, tz, 0.31, 1.9, light, {sides: 14, top: blue})
  s.as({gloss: 0.8, season: 'czysty'}, q => {
    for (let k = 0; k < 4; k++) q.cylinder(tx, 0.14 + k * 0.44, tz, 0.316, 0.3, '#7fa8c0', {sides: 14})
  })
  for (let k = 0; k < 4; k++) auto(s, 'golf', tx + 0.02, tz + 0.2, 0, k + v, {y: 0.17 + k * 0.44})
  s.cylinder(tx, 1.9, tz, 0.34, 0.06, blue, {sides: 14})
  // Jeden model w każdym kolorze: na tym polega wybór
  patch(s, 0, 0.62, 2.8, 0.66, '#7f858f', 1)
  miejsca(s, 0, 0.62, 7, 0.39, 0.6)
  for (let i = 0; i < 7; i++) auto(s, 'golf', -1.17 + i * 0.39, 0.62, ULICA, i + v)
  patch(s, 0.2, 1.2, 2.2, 0.36, '#7f858f', 1)
  auto(s, 'passerati', -0.56, 1.22, 0, 0, {blisko: true})
  auto(s, 'mini', 0.16, 1.22, 0, 1)
  auto(s, 'taryfa', 0.86, 1.22, 0, 0)
  dmuchaniec(s, -1.24, 1.24, '#f0862a')
  figure(s, x + 0.36, 0.16, 0.34, blue, {hair: '#33343c'})
  figure(s, -0.1, 0.2, 0.34, '#8a7a5a', {hair: '#c98a3f'})
  for (const [i, c] of [blue, '#f0bf2a'].entries()) flagpole(s, 1.04 + i * 0.24, 1.42, 0.8, 0, [c, T.biel])
  return shine(shine(shine(s, 0.3, 0.2, 2.2, '#dceaff', 1.1), -1.1, -0.4, 1.1, '#dceaff', 0.7), 0, 1, 1.8, '#ffe8c8', 0.4)
})

const dostawczy = variants(2, (v, random) => {
  const s = new Shape()
  const [granat, pomarancz] = ['#24324f', '#e8702a']
  patch(s, 0, 0, 2.98, 2.98, '#7f838c', 0)
  const [x, z, w, d, h] = [0, -0.92, 2.8, 0.96, 0.92]
  shell(s, x, 0, z, w, h, d, '#d5d9dd', '#c6cbd0')
  const f = wallOf(x, z, w, d, 0)
  slab(s, f, 0, 0.66, w + 0.04, 0.3, 0.05, granat)
  sign(s, wall(x, z + d / 2 + 0.05, 0), 'SKANIJA', -0.5, 0.81, 0.19, null, '#ffffff', {neon: 1})
  // Pięć bram, każda gotowa na coś, co nie skręca
  for (let i = 0; i < 5; i++) {
    const a = -1.12 + i * 0.46
    slab(s, f, a, 0, 0.4, 0.58, 0.02, pomarancz, {bottom: false})
    plate(s, f, a, 0, 0.34, 0.54, i === 1 ? '#33363f' : '#b9bfc5', 0.024)
    if (i !== 1) for (const y of [0.12, 0.24, 0.36, 0.48]) plate(s, f, a, y, 0.34, 0.01, '#8f969d', 0.026)
    for (const m of [-1, 1]) s.box(a + m * 0.17, 0, z + d / 2 + 0.05, 0.03, 0.1, 0.04, i % 2 ? '#f0bf2a' : '#26272e')
  }
  door(s, f, 1.18, granat, {step: false})
  flatRoof(s, x, h, z, w, d, granat, {h: 0.06, floor: '#8f9298'})
  panes(s, wallOf(x, z, w, d, 1), spread(2, d * 0.7), [0.4], 0.22, 0.2, random, {frame: granat})
  // Paczka na dachu. Kurier był, nikogo nie zastał.
  const box = czesc()
  box.box(0, 0, 0, 0.86, 0.56, 0.62, '#c59a63', {top: '#d3ab74'})
  box.box(0, 0.001, 0, 0.12, 0.565, 0.626, '#e8d9b0', {top: '#e8d9b0'})
  letters(box, wall(-0.24, 0.31, 0), 'GÓRA', 0, 0.12, 0.1, '#7a4a30', {out: 0.004})
  beam(box, [-0.24, 0.42, 0.316], [-0.24, 0.24, 0.316], 0.03, 0.01, '#7a4a30')
  s.add(turned(box, 0, -0.35), 0.72, h + 0.02, z)
  s.box(-0.7, h + 0.012, z, 0.5, 0.12, 0.3, '#b9bfc5')
  miejsca(s, -0.2, 0.42, 5, 0.46, 1.1, '#f0bf2a')
  auto(s, 'tirowicz', -1.12, 0.36, ULICA, v, {blisko: true})
  auto(s, 'autobus', -0.66, 0.36, ULICA, 0)
  auto(s, 'betoniarka', -0.2, 0.36, ULICA, 0)
  auto(s, 'smieciarka', 0.26, 0.36, ULICA, 0)
  auto(s, 'strazak', 0.72, 0.36, ULICA, 0)
  auto(s, 'sprinterek', 1.2, 0.2, ULICA, 0)
  auto(s, 'lublin', 1.2, 0.78, ULICA, 1)
  auto(s, 'zuk', -0.96, 1.26, 0, 0)
  auto(s, v ? 'nyska' : 'foodtruck', -0.3, 1.26, 0, 0)
  figure(s, 0.36, 1.14, 0.34, pomarancz)
  figure(s, 0.96, -0.24, 0.34, granat, {hair: '#cfd0cc'})
  for (const cx of [0.62, 0.8]) s.cylinder(cx, 0.01, 1.26, 0.04, 0.11, '#f0702a', {sides: 6, r2: 0.012})
  for (const [px, pz] of [
    [1.34, 1.34],
    [-1.4, 1.38]
  ] as const)
    s.box(px, 0, pz, 0.03, 0.96, 0.03, T.stal).box(px, 0.94, pz - 0.06, 0.05, 0.03, 0.16, '#dfe3e6')
  return shine(shine(s, -0.6, -0.1, 1.7, '#ffe0b0', 0.9), 0.8, -0.1, 1.7, '#ffe0b0', 0.9)
})

const teren = variants(2, (v, random) => {
  const s = new Shape()
  const [zielony, drewno] = ['#4a5f3a', '#8a5f3a']
  lawn(s, 0, 0, 2.98, 2.98, '#7f9a4a')
  placek(s, 0.5, 0.66, 0.92, '#7a5a3c', v + 2, 0.013, 1.46)
  placek(s, -0.9, 0.9, 0.46, '#8a6844', v + 7, 0.014, 1.46)
  s.as({gloss: 0.7}, q => placek(q, 0.34, 1.06, 0.3, '#5a4430', v + 4, 0.018, 1.46))
  // Dom z bali
  const [x, z, w, d, h] = [-0.52, -0.82, 1.78, 1.1, 0.62]
  for (let i = 0; i < 5; i++)
    s.box(x, i * 0.125, z, w + (i % 2) * 0.04, 0.125, d + ((i + 1) % 2) * 0.04, i % 2 ? drewno : shade(drewno, 1.14))
  gableRoof(s, x, h, z, w, 0.42, d, zielony, {eave: 0.1, verge: 0.08, wall: drewno})
  const f = wallOf(x, z, w + 0.04, d + 0.04, 0)
  shopfront(s, f, -0.02, 0, 1.4, 0.48, '#2f3a28', {door: 0.34})
  sign(s, wall(x, z + d / 2 + 0.05, 0), 'LEND BŁOTO', 0, 0.62, 0.16, '#e8dcc0', zielony, {neon: 0.8, deep: 0.05})
  panes(s, wallOf(x, z, w + 0.04, d, 1), [0], [0.24], 0.3, 0.22, random, {frame: '#2f3a28'})
  // Skała próby: kto wjedzie, ten kupuje, kto nie wjedzie, też kupuje, tylko lawetę
  s.as({season: 'odsniezany'}, q => {
    q.ico(0.96, 0.1, -0.62, 0.52, ['#8d8a84', '#9a968e', '#7f7c77'], {seed: 3, jag: 0.25, squash: 0.8, flat: 0.1})
    q.ico(0.62, 0.06, -0.3, 0.3, ['#8d8a84', '#98948c'], {seed: 8, jag: 0.3, squash: 0.7, flat: 0.1})
    q.ico(1.24, 0.05, -0.16, 0.24, ['#7f7c77', '#928e87'], {seed: 5, jag: 0.3, squash: 0.7, flat: 0.1})
    q.ico(1.02, 0.42, -0.86, 0.26, ['#9a968e', '#8d8a84'], {seed: 9, jag: 0.25, squash: 0.8})
  })
  s.add(
    turned(new Shape().add(autoOff(autoModelMid('defender', nth(autoType('defender').colors, v)))), 0, 0, 0.62),
    0.86,
    0.26,
    -0.32,
    PI / 2 + 0.25
  )
  s.box(1.06, 0.62, -0.84, 0.022, 0.42, 0.022, T.stal)
  s.as({sway: 0.6, season: 'czysty'}, q =>
    q
      .tri([1.07, 1.03, -0.84], [1.07, 0.84, -0.84], [1.32, 0.94, -0.82], '#d8453a')
      .tri([1.07, 0.84, -0.84], [1.07, 1.03, -0.84], [1.32, 0.94, -0.82], '#b8352c')
  )
  // Placówka w błocie: gklasa jeszcze czysta, więc jeszcze niesprzedana
  auto(s, 'wrangler', 0.38, 1, ULICA + 0.6, 0, {y: -0.018})
  auto(s, 'gklasa', -1.16, 0.32, ULICA, 0, {blisko: true})
  auto(s, 'f150', -0.72, 0.36, ULICA, 0)
  auto(s, 'tarpan', -0.28, 0.34, ULICA, 1)
  auto(s, 'monster', 1.08, 0.52, ULICA - 0.2, 0, {blisko: true})
  auto(s, 'buggy', -0.9, 1.1, 0.3, 0)
  for (const [ox, oz, n] of [
    [0.12, -0.2, 3],
    [1.34, 1.22, 2],
    [1.2, 1.32, 1]
  ] as const)
    for (let i = 0; i < n; i++) opona(s, ox, 0.01 + i * 0.046, oz, 0.085)
  figure(s, 0.08, 0.2, 0.34, '#8a7a5a', {hair: '#c98a3f'})
  figure(s, -0.3, 1.18, 0.34, zielony)
  tree(s, -1.3, -0.1 + v * 0.02, 0.7, v)
  thuja(s, 0.46, -1.32, 0.8, v)
  thuja(s, 0.68, -1.36, 0.66, v + 1)
  return shine(shine(s, -0.5, 0, 1.8, '#ffd6a0', 1), 0.6, 0.9, 1.3, '#ffe0b0', 0.4)
})

const teslunia = variants(2, v => {
  const s = new Shape()
  const [bialy, czerwony] = ['#f4f5f6', '#cf2f36']
  paving(s, 0, 0, 1.98, 1.98, 0.66, '#d8dadc')
  // Pastylka ze szkła. Kantów nie przewidziano w aktualizacji.
  const [z, rx, rz] = [-0.44, 0.88, 0.48]
  const owal = (k: number, n = 18): (readonly [number, number])[] =>
    Array.from({length: n}, (_, i) => {
      const t = (-i / n) * PI * 2
      const p = (q: number): number => Math.sign(q) * Math.abs(q) ** 0.72
      return [p(cos(t)) * rx * k, z + p(sin(t)) * rz * k] as const
    })
  s.prism(owal(1), 0, 0.05, bialy)
  s.as({gloss: 1, season: 'czysty'}, q => q.prism(owal(0.94), 0.05, 0.44, '#93b2c0'))
  neon(s, q => q.prism(owal(0.95), 0.44, 0.02, '#ffffff'), 0.8)
  s.prism(owal(1.06), 0.49, 0.07, bialy, {top: '#e6e9eb', bottom: true})
  neon(s, q => q.prism(owal(1.065), 0.515, 0.014, czerwony), 0.9)
  s.as({gloss: 0.6, season: 'odsniezany'}, q => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) q.box(-0.42 + i * 0.28, 0.565, z - 0.13 + j * 0.27, 0.25, 0.012, 0.23, '#26344f')
  })
  const f = wall(0, z + rz, 0)
  slab(s, f, 0, 0, 0.36, 0.45, 0.03, bialy)
  neon(s, q => plate(q, f, 0, 0.04, 0.26, 0.36, '#20242c', 0.034), 0.1)
  // Sprzedawca to ten ekran
  neon(s, q => {
    plate(q, f, 0, 0.14, 0.18, 0.2, '#5fb0e8', 0.038)
    for (const m of [-1, 1]) plate(q, f, m * 0.04, 0.25, 0.02, 0.03, '#ffffff', 0.042)
    plate(q, f, 0, 0.18, 0.08, 0.012, '#ffffff', 0.042)
  })
  s.box(0, 0.56, z + rz * 0.86, 1.3, 0.2, 0.03, bialy)
  neon(s, q => letters(q, wall(0, z + rz * 0.86 + 0.015, 0), 'TESLUNIA', 0, 0.66, 0.12, czerwony, {out: 0.006, bold: 0.9}), 1)
  // Ładowarki w kolejce po klienta
  patch(s, 0, 0.6, 1.86, 0.7, '#565b66', 1)
  miejsca(s, 0, 0.6, 5, 0.36, 0.66)
  for (let i = 0; i < 5; i++) {
    const x = -0.72 + i * 0.36
    s.box(x + 0.18, 0, 0.22, 0.08, 0.3, 0.05, bialy, {taper: 0.85})
    neon(s, q => q.box(x + 0.18, 0.08, 0.247, 0.034, 0.16, 0.006, czerwony), 0.9)
  }
  auto(s, 'teslunia-3', -0.72, 0.62, ULICA, v)
  auto(s, 'teslunia-y', -0.36, 0.62, ULICA, v + 1)
  auto(s, 'teslunia-s', 0, 0.62, ULICA, v + 2, {blisko: true})
  auto(s, 'teslunia-x', 0.36, 0.62, ULICA, v)
  auto(s, 'cyberklocek', 0.72, 0.62, ULICA, 0)
  thuja(s, -0.94, -0.9, 0.42, 1)
  thuja(s, 0.94, -0.9, 0.42, 2)
  return shine(shine(s, 0, 0.1, 1.8, '#e8f2ff', 1.2), 0, 0.6, 1.3, '#ffd0d0', 0.4)
})

const sport = variants(2, v => {
  const s = new Shape()
  const [czerwony, dark] = ['#c8202a', '#23252c']
  patch(s, 0, 0, 1.98, 1.98, '#5b5f69', 0)
  const [z, w, d] = [-0.46, 1.62, 0.88]
  // Klin: nawet stojąc, wygląda, jakby przekraczał prędkość
  const [zf, zn, lo, hi] = [z + d / 2, z - d / 2, 0.5, 0.86]
  const [l, r] = [-w / 2, w / 2]
  const up = (x: number): number => lo + ((x - l) / w) * (hi - lo)
  s.quad([l, 0, zf], [r, 0, zf], [r, hi, zf], [l, lo, zf], '#e6e4e0').quad([r, 0, zn], [l, 0, zn], [l, lo, zn], [r, hi, zn], '#d8d5d0')
  s.quad([r, 0, zf], [r, 0, zn], [r, hi, zn], [r, hi, zf], czerwony).quad([l, 0, zn], [l, 0, zf], [l, lo, zf], [l, lo, zn], czerwony)
  // Dach w szachownicę: meta jest tutaj, kasa też
  const [nx, nz] = [10, 6]
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const [x0, x1] = [l - 0.05 + ((w + 0.1) * i) / nx, l - 0.05 + ((w + 0.1) * (i + 1)) / nx]
        const [z0, z1] = [zf + 0.07 - ((d + 0.12) * j) / nz, zf + 0.07 - ((d + 0.12) * (j + 1)) / nz]
        q.quad(
          [x0, up(x0) + 0.05, z0],
          [x1, up(x1) + 0.05, z0],
          [x1, up(x1) + 0.05, z1],
          [x0, up(x0) + 0.05, z1],
          (i + j) % 2 ? '#f4f2ee' : dark
        )
      }
  })
  const [xl, xr, zF, zN] = [l - 0.05, r + 0.05, zf + 0.07, zn - 0.05]
  s.quad([xl, up(xl), zF], [xr, up(xr), zF], [xr, up(xr) + 0.05, zF], [xl, up(xl) + 0.05, zF], czerwony)
  s.quad([xr, up(xr), zF], [xr, up(xr), zN], [xr, up(xr) + 0.05, zN], [xr, up(xr) + 0.05, zF], shade(czerwony, 0.85))
  s.quad([xr, up(xr), zN], [xl, up(xl), zN], [xl, up(xl) + 0.05, zN], [xr, up(xr) + 0.05, zN], czerwony)
  s.quad([xl, up(xl), zN], [xl, up(xl), zF], [xl, up(xl) + 0.05, zF], [xl, up(xl) + 0.05, zN], shade(czerwony, 0.85))
  s.quad([xl, up(xl), zN], [xr, up(xr), zN], [xr, up(xr), zF], [xl, up(xl), zF], '#8a2026')
  const f = wall(0, zf, 0)
  glass(s, q =>
    q.quad(on(f, l + 0.05, 0.04, 0.01), on(f, r - 0.05, 0.04, 0.01), on(f, r - 0.05, 0.46, 0.01), on(f, l + 0.05, 0.42, 0.01), '#7f9fb0', 1)
  )
  for (let i = 1; i < 8; i++) plate(s, f, l + (w * i) / 8, 0.04, 0.014, 0.4, dark, 0.016)
  auto(s, 'maklaren', -0.4, zf - 0.02, 0, v, {y: 0.03})
  sign(s, wall(0.26, zf + 0.075, 0), 'SKUDERIA', 0, 0.55, 0.13, null, czerwony, {neon: 1})
  // Tor wokół salonu: jeden zakręt, za to z tarką
  s.as({season: 'odsniezany'}, q => {
    for (let i = 0; i < 14; i++) {
      const at = (k: number, rr: number): Vec => {
        const t = PI * (0.02 + (0.96 * k) / 14)
        return [cos(t) * rr * 1.02, 0.024, 0.02 + sin(t) * rr * 0.98]
      }
      q.quad(at(i, 0.86), at(i, 0.93), at(i + 1, 0.93), at(i + 1, 0.86), i % 2 ? '#f4f2ee' : czerwony)
    }
  })
  for (let i = 0; i < 4; i++) patch(s, -0.09 + i * 0.06, 0.84, 0.03, 0.12, '#f4f2ee', 3)
  auto(s, 'ferrarka', -0.56, 0.34, ULICA + 0.55, 0, {blisko: true})
  auto(s, 'lambo', -0.16, 0.44, ULICA + 0.2, v)
  auto(s, 'porszak', 0.24, 0.42, ULICA - 0.16, v + 1)
  auto(s, v ? 'supra' : 'bugatka', 0.62, 0.3, ULICA - 0.5, 0)
  figure(s, 0.02, 0.12, 0.34, czerwony, {hair: '#33343c'})
  // Światła startowe zamiast dzwonka u drzwi
  s.box(0.92, 0, 0.92, 0.03, 0.7, 0.03, T.stal).box(0.82, 0.58, 0.92, 0.3, 0.12, 0.05, dark)
  neon(s, q => {
    for (let i = 0; i < 4; i++) q.box(0.72 + i * 0.068, 0.62, 0.947, 0.042, 0.042, 0.01, i < 3 ? '#ff3a30' : '#4fe07a')
  })
  for (const x of [-0.9, -0.78]) for (let i = 0; i < 2; i++) opona(s, x, 0.01 + i * 0.046, 0.88, 0.06)
  return shine(shine(s, 0, 0.15, 1.7, '#ffe0d0', 1.1), 0, 0.6, 1.2, '#ffb0a0', 0.4)
})

const premium = variants(2, (v, random) => {
  const s = new Shape()
  const [marmur, zloto, butelka] = ['#ece6da', '#d9a93c', '#24483a']
  paving(s, 0, 0, 2.98, 2.98, 0.6, '#d9d2c4')
  const [z, w, d, h] = [-0.86, 2.3, 1.06, 0.92]
  s.box(0, 0, z + 0.06, w + 0.3, 0.07, d + 0.34, '#cfc7b8')
  shell(s, 0, 0.07, z, w, h, d, marmur, shade(marmur, 0.95))
  const f = wallOf(0, z, w, d, 0, 0.07)
  for (const a of [-0.86, -0.44, 0.44, 0.86]) {
    glass(s, q => plate(q, f, a, 0.05, 0.3, 0.6, '#7f9fa8', 0.012, 1))
    plate(s, f, a, 0.65, 0.34, 0.03, zloto, 0.016)
    for (const m of [-1, 1]) plate(s, f, a + m * 0.16, 0.03, 0.02, 0.64, zloto, 0.016)
  }
  slab(s, f, 0, 0, 0.4, 0.62, 0.03, butelka, {bottom: false})
  glass(s, q => plate(q, f, 0, 0.03, 0.3, 0.52, '#a8c0c0', 0.036, 1))
  plate(s, f, 0, 0.03, 0.016, 0.52, zloto, 0.04)
  // Portyk na sześciu kolumnach, bo pięć wyglądałoby na kryzys
  for (let i = 0; i < 6; i++) {
    const x = -0.95 + i * 0.38
    s.cylinder(x, 0.07, z + d / 2 + 0.16, 0.048, 0.76, '#f6f2e8', {sides: 8, r2: 0.04})
    s.box(x, 0.8, z + d / 2 + 0.16, 0.12, 0.04, 0.12, zloto)
  }
  s.box(0, 0.84, z + d / 2 + 0.1, 2.16, 0.16, 0.26, marmur, {bottom: true})
  sign(s, wall(0, z + d / 2 + 0.26, 0), 'BENTLIEJ', 0, 1.09, 0.17, butelka, zloto, {neon: 1, deep: 0.03})
  s.gable(0, 1, z + d / 2 + 0.1, 2.2, 0.24, 0.3, butelka, {wall: marmur})
  flatRoof(s, 0, h + 0.07, z - 0.04, w, d, marmur, {h: 0.07, floor: butelka})
  // Złota kopuła z figurką: mrówka z walizką, godło domu
  s.cylinder(0, h + 0.08, z - 0.1, 0.4, 0.16, marmur, {sides: 14})
  s.as({gloss: 0.8, season: 'odsniezany'}, q =>
    q.lathe(
      0,
      h + 0.24,
      z - 0.1,
      [
        [0.42, 0],
        [0.38, 0.16],
        [0.25, 0.3],
        [0.08, 0.37],
        [0.05, 0.46],
        [0, 0.5]
      ],
      [zloto, '#e2b64a', zloto, '#c99430', zloto],
      14
    )
  )
  for (const k of [1, 3] as const) panes(s, wallOf(0, z, w, d, k, 0.07), spread(3, d * 0.85), [0.2], 0.2, 0.42, random, {frame: zloto})
  // Czerwony dywan prowadzi prosto do kasy
  patch(s, 0, 0.54, 0.4, 1.7, '#a8202a', 2)
  for (const m of [-1, 1]) {
    patch(s, m * 0.21, 0.54, 0.025, 1.7, zloto, 3)
    for (let i = 0; i < 4; i++)
      s.box(m * 0.26, 0.02, 0 + i * 0.4, 0.02, 0.14, 0.02, zloto).box(m * 0.26, 0.16, i * 0.4, 0.034, 0.03, 0.034, zloto)
    for (let i = 0; i < 3; i++) beam(s, [m * 0.26, 0.14, i * 0.4], [m * 0.26, 0.14, (i + 1) * 0.4], 0.014, 0.02, '#7a1f2a')
    // Podesty dla aut, na które nie wolno chuchać
    for (const [i, zz] of [0.26, 0.98].entries()) {
      s.box(m * 0.86, 0, zz, 0.94, 0.05, 0.5, '#33343c', {top: '#474a54'})
      s.box(m * 0.86, 0.05, zz, 0.86, 0.012, 0.42, marmur)
      auto(s, nth(['rolls', 'aston', 'gklasa', 'bugatka'], i * 2 + (m > 0 ? 1 : 0) + v), m * 0.86, zz, m > 0 ? PI + 0.12 : -0.12, i, {
        y: 0.064,
        ...(m < 0 && i === 1 && {blisko: true as const})
      })
    }
  }
  figure(s, -0.36, -0.06, 0.34, '#23252c', {hair: '#cfd0cc'})
  figure(s, 0.08, 1.1, 0.34, '#6a4f7a', {hair: '#e2c15a'})
  for (const x of [-1.38, 1.38]) for (const zz of [-0.1, 0.62, 1.36]) thuja(s, x, zz, 0.46, v + 1)
  return shine(shine(shine(s, 0, -0.1, 2, '#ffe2a8', 1.2), -0.9, 0.7, 1.3, '#ffe8c8', 0.6), 0.9, 0.7, 1.3, '#ffe8c8', 0.6)
})

// --- Usługi ---

const warsztat = variants(3, (v, random) => {
  const s = new Shape()
  const a = nth(['#d8a43a', '#4f8fb0', '#b5563f'], v)
  patch(s, 0, 0, 1.98, 1.98, '#8d8a84', 0)
  s.as({gloss: 0.6}, q => placek(q, 0.3, 0.42, 0.2, '#4a4742', v + 3, 0.014))
  const [x, z, w, d, h] = [-0.14, -0.46, 1.58, 0.96, 0.66]
  shell(s, x, 0, z, w, h, d, T.cegla, T.ceglaC)
  const f = wallOf(x, z, w, d, 0)
  // Dwie bramy: w jednej auto na podnośniku, w drugiej Heniek szuka śrubki
  for (const [i, m] of [-0.44, 0.14].entries()) {
    plate(s, f, m, 0, 0.5, 0.52, '#2e2a28', 0.006)
    slab(s, f, m, 0.52, 0.56, 0.05, 0.03, a)
    for (const k of [-1, 1]) slab(s, f, m + k * 0.265, 0, 0.03, 0.52, 0.03, a, {bottom: false})
    neon(s, q => plate(q, f, m, 0.44, 0.3, 0.035, '#fff0c8', 0.012), 0.9)
    if (!i) {
      for (const k of [-1, 1]) s.box(x + m + k * 0.19, 0, z + d / 2 + 0.1, 0.05, 0.42, 0.05, '#c8302a')
      for (const dz of [-0.08, 0.12]) s.box(x + m, 0.19, z + d / 2 + 0.14 + dz, 0.36, 0.025, 0.04, T.stal, {bottom: true})
    }
  }
  auto(s, nth(['polonez', 'golf', 'maluch'], v), x - 0.44, z + d / 2 + 0.16, ULICA, 1, {y: 0.215, blisko: true})
  door(s, f, 0.6, '#5a4030', {step: false})
  sign(s, wall(x, z + d / 2 + 0.03, 0), 'U HEŃKA', 0.1, 0.67, 0.13, '#2a2b33', a, {neon: 0.8, deep: 0.04})
  panes(s, wallOf(x, z, w, d, 1), spread(2, d * 0.8), [0.26], 0.24, 0.2, random, {frame: '#4a4f58', bars: [2, 1]})
  flatRoof(s, x, h, z, w, d, '#6a4034', {h: 0.05, floor: '#77757a'})
  // Klucz płaski rozmiar trzynaście, metrów trzynaście
  const k = czesc({gloss: 0.5})
  k.box(0, 0, 0, 0.13, 0.05, 0.86, '#b9c0c8', {top: '#cfd5db', bottom: true})
  for (const e of [-1, 1]) {
    // Dwie szczęki, a między nimi miejsce na nakrętkę
    k.box(0, -0.01, e * 0.45, 0.3, 0.07, 0.13, '#b9c0c8', {top: '#cfd5db', bottom: true})
    for (const m of [-1, 1]) k.box(m * 0.11, -0.01, e * 0.58, 0.08, 0.07, 0.14, '#b9c0c8', {top: '#cfd5db', bottom: true})
  }
  s.add(turned(k, 0, 0.9), x - 0.05, h + 0.14, z - 0.02)
  for (const m of [-0.3, 0.3]) s.box(x - 0.05 + m, h, z - 0.02 - m * 0.78, 0.05, 0.14, 0.05, T.stal)
  auto(s, 'pomocnik', 0.76, 0.42, ULICA, 0)
  auto(s, nth(['trabant', 'syrena', 'nyska'], v), -0.76, 0.66, 0.24, 0)
  auto(s, 'duzyfiat', 0.76, -0.56, ULICA, 2)
  for (const [ox, oz, n] of [
    [0.3, 0.78, 4],
    [0.46, 0.82, 2],
    [0.36, 0.9, 1]
  ] as const)
    for (let i = 0; i < n; i++) opona(s, ox, 0.01 + i * 0.046, oz, 0.075)
  beczka(s, 0.56, 0.1, '#4a78a0')
  beczka(s, 0.54, -0.04, RDZA, 0.15)
  figure(s, x + 0.2, 0.12, 0.34, '#3f6f9a', {hair: '#cfd0cc'})
  return shine(shine(s, x - 0.1, 0.2, 1.5, '#ffe0a8', 1), 0.7, 0.4, 0.9, '#ffe0b0', 0.4)
})

const skp = variants(2, (v, random) => {
  const s = new Shape()
  const [blue, zolty] = ['#2f6fa8', '#f0c21a']
  patch(s, 0, 0, 1.98, 1.98, '#8b8f97', 0)
  // Hala na wylot: wjazd z przodu, wyrok z tyłu
  const [x, z, w, d, h] = [-0.2, -0.24, 1.0, 1.3, 0.72]
  for (const m of [-1, 1] as const) {
    s.box(x + (m * w) / 2, 0, z, 0.06, h, d, '#e6e9eb')
    const side = wall(x + (m * w) / 2 + m * 0.03, z, (m * PI) / 2)
    slab(s, side, 0, 0.1, d, 0.12, 0.008, blue)
    panes(s, side, spread(3, d * 0.9), [0.34], 0.28, 0.2, random, {frame: blue, lit: 1})
  }
  s.box(x, h, z, w + 0.12, 0.06, d + 0.08, blue, {top: '#8f959d', bottom: true})
  s.box(x, 0.55, z + d / 2, w, 0.17, 0.05, '#e6e9eb', {bottom: true}).box(x, 0.55, z - d / 2, w, 0.17, 0.05, '#e6e9eb', {bottom: true})
  sign(s, wall(x, z + d / 2 + 0.03, 0), 'PRZEGLĄD', 0, 0.65, 0.12, blue, '#ffffff', {neon: 0.9, deep: 0.03, wide: w + 0.08})
  neon(
    s,
    q =>
      q
        .box(x - 0.28, 0.66, z, 0.05, 0.03, 0.9, '#f4fbff', {bottom: true})
        .box(x + 0.28, 0.66, z, 0.05, 0.03, 0.9, '#f4fbff', {bottom: true}),
    0.9
  )
  // Kanał w paski, żeby było wiadomo, gdzie wpaść
  patch(s, x, z, 0.16, 0.92, '#26272e', 2)
  for (const m of [-1, 1])
    for (let i = 0; i < 9; i++) patch(s, x + m * 0.11, z - 0.41 + i * 0.103, 0.05, 0.052, i % 2 ? zolty : '#26272e', 3)
  auto(s, nth(['lada', 'golf'], v), x, z + 0.16, ULICA, 1, {blisko: true, y: 0.03})
  auto(s, 'passerati', x, 0.72, ULICA, 0)
  auto(s, 'zuk', 0.78, 0.6, ULICA, 0)
  // Pieczątka na dachu: cała reszta to formalność
  const [px, pz, y] = [x, z - 0.14, h + 0.06]
  const p = czesc()
  p.box(0, 0, 0, 0.52, 0.1, 0.4, '#33343c', {bottom: true}).box(0, -0.03, 0, 0.48, 0.03, 0.36, '#c8302a', {bottom: true})
  p.lathe(
    0,
    0.1,
    0,
    [
      [0.12, 0],
      [0.07, 0.08],
      [0.06, 0.24],
      [0.12, 0.32],
      [0.12, 0.42],
      [0, 0.5]
    ],
    ['#7a4a30', '#8a5838', '#8a5838', '#9a6644', '#8a5838'],
    10
  )
  s.add(turned(p, 0.12, 0.3, 0.16), px, y + 0.09, pz)
  s.as({season: 'odsniezany'}, q => q.box(px + 0.1, y, pz + 0.36, 0.5, 0.012, 0.3, T.biel))
  s.as({season: 'odsniezany'}, q => {
    for (const [k, c] of ['#c8302a', '#8f959d', '#8f959d'].entries())
      q.box(px + 0.1, y + 0.012, pz + 0.28 + k * 0.08, 0.4 - k * 0.08, 0.004, 0.03, c)
  })
  // Biuro z kolejką
  const [bx, bz] = [0.66, -0.44]
  shell(s, bx, 0, bz, 0.56, 0.5, 0.8, '#dfe3e6', '#d2d7db')
  door(s, wallOf(bx, bz, 0.56, 0.8, 0), -0.12, blue, {step: false})
  panes(s, wallOf(bx, bz, 0.56, 0.8, 0), [0.13], [0.2], 0.2, 0.18, random, {frame: blue, lit: 1})
  panes(s, wallOf(bx, bz, 0.56, 0.8, 1), spread(2, 0.7), [0.2], 0.22, 0.18, random, {frame: blue})
  flatRoof(s, bx, 0.5, bz, 0.56, 0.8, blue, {h: 0.045})
  // Światła, które mówią, czy wolno wjechać. Zwykle nie.
  s.box(0.38, 0, 0.5, 0.026, 0.5, 0.026, T.stal).box(0.38, 0.4, 0.52, 0.08, 0.17, 0.05, '#26272e')
  neon(s, q => q.box(0.38, 0.5, 0.547, 0.045, 0.045, 0.01, '#ff3a30'))
  s.box(0.38, 0.43, 0.547, 0.045, 0.045, 0.01, '#2a4a34')
  figure(s, 0.4, 0.12, 0.34, zolty, {hair: '#cfd0cc'})
  figure(s, 0.56, 0.2, 0.34, '#7a6a9a', {hair: '#33343c'})
  s.cylinder(-0.86, 0.01, 0.62, 0.04, 0.11, '#f0702a', {sides: 6, r2: 0.012})
  return shine(shine(s, x, 0.3, 1.4, '#e8f2ff', 1), 0.6, 0.1, 1, '#ffe8c8', 0.7)
})

const tuning = variants(2, v => {
  const s = new Shape()
  const [a, b] = v ? ['#e83a9a', '#3ad8e8'] : ['#8a4fe8', '#7af03a']
  patch(s, 0, 0, 0.98, 0.98, '#4f525c', 0)
  const [z, w, d, h] = [-0.22, 0.84, 0.48, 0.52]
  shell(s, 0, 0, z, w, h, d, '#33353f', '#2c2e37')
  const f = wallOf(0, z, w, d, 0)
  // Brama w płomienie, prosto z wzornika „ogień”
  plate(s, f, -0.12, 0, 0.5, 0.4, '#1f2027', 0.006)
  neon(
    s,
    q => {
      for (let i = 0; i < 5; i++) {
        const l = -0.36 + i * 0.1
        q.tri(on(f, l, 0.01, 0.01), on(f, l + 0.1, 0.01, 0.01), on(f, l + 0.07, 0.17 + (i % 3) * 0.06, 0.01), i % 2 ? '#ff7a2a' : '#ffb52e')
      }
      plate(q, f, -0.12, 0.4, 0.54, 0.022, a, 0.02)
      for (const m of [-1, 1]) plate(q, f, -0.12 + m * 0.26, 0, 0.02, 0.4, a, 0.02)
    },
    0.9
  )
  // Ściana głośników; najcichszy słychać w sąsiedniej gminie
  for (let i = 0; i < 2; i++) {
    slab(s, f, 0.31, 0.01 + i * 0.22, 0.19, 0.21, 0.05, '#1f2027')
    const g = wall(0.31, z + d / 2 + 0.05, 0)
    for (const [r, c, o] of [
      [0.08, '#4a4d58', 0.004],
      [0.05, b, 0.007],
      [0.026, '#1f2027', 0.01]
    ] as const)
      for (let k = 0; k < 9; k++) {
        const at = (n: number): Vec => on(g, cos((n / 9) * PI * 2) * r, 0.115 + i * 0.22 + sin((n / 9) * PI * 2) * r, o)
        s.tri(on(g, 0, 0.115 + i * 0.22, o), at(k), at(k + 1), c)
      }
  }
  flatRoof(s, 0, h, z, w, d, '#23252c', {h: 0.04, floor: '#4a4d58'})
  sign(s, wall(0, z + d / 2 + 0.02, 0), 'TUNING', 0, 0.63, 0.13, '#1f2027', b, {neon: 1, deep: 0.03, pad: 0.03})
  // Spojler: budynek jest od niego o sekundę szybszy
  const k = czesc({gloss: 0.6})
  k.box(0, 0.24, 0, 0.94, 0.035, 0.2, a, {bottom: true})
  for (const m of [-1, 1]) k.box(m * 0.46, 0.18, 0, 0.022, 0.13, 0.24, shade(a, 0.8)).box(m * 0.26, 0, 0.02, 0.03, 0.25, 0.07, '#23252c')
  s.add(turned(k, 0.16), 0, h + 0.02, z - 0.1)
  // Auto przyszło po lakier, wyszło z dyskoteką
  neon(s, q => patch(q, -0.02, 0.26, 0.62, 0.32, b, 2, 'czysty'), 0.8)
  auto(s, v ? 'golf' : 'supra', -0.02, 0.26, PI + 0.1, v ? 2 : 1, {blisko: true, y: 0.018})
  opona(s, 0.4, 0.01, 0.4, 0.055)
  opona(s, 0.4, 0.056, 0.4, 0.055)
  figure(s, -0.4, 0.14, 0.34, b, {hair: '#33343c'})
  return shine(shine(s, 0, 0.3, 1, a, 1.1), 0, 0, 0.7, b, 0.6)
})

/** Klucz to id z katalogu; front patrzy w +Z, środek kwadratu leży w (0, 0) */
export const MODELE_SALONY: Record<string, (seed: number) => Shape> = {
  szopa,
  'komis-mietka': mietek,
  gielda,
  'salon-zimowy': zaspa,
  jednoslady,
  'salon-rolniczy': rolniczy,
  'salon-dziwny': dziwny,
  'salon-klasyk': klasyk,
  'salon-popularny': popularny,
  'salon-dostawczy': dostawczy,
  'salon-teren': teren,
  'salon-teslunia': teslunia,
  'salon-sport': sport,
  'salon-premium': premium,
  warsztat,
  skp,
  tuning
}
