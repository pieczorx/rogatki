import type {Random} from '../../../shared/random.ts'
import {Shape, shade} from '../kit.ts'
import {beam, C, decal, disc, flat, hip, roof as pitched, type Side, stick, variants, walls, windows} from './tools.ts'

/** Talerz anteny satelitarnej, zawsze zwrócony na południe */
function dish(s: Shape, x: number, y: number, z: number, r: number, color = '#eef0f3'): void {
  const at = (i: number): readonly [number, number, number] => {
    const a = (i / 6) * Math.PI * 2
    return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, z - Math.sin(a) * r * 0.42]
  }
  for (let i = 0; i < 6; i++) s.tri([x, y, z - r * 0.1], at(i), at(i + 1), color)
}

/** Tuja: stożek bez dna, najtańszy polski żywopłot */
const thuja = (s: Shape, x: number, z: number, h: number, color: string = C.hedge): Shape =>
  s.cylinder(x, 0, z, 0.075, h, color, {sides: 4, r2: 0})

const chimney = (s: Shape, x: number, y: number, z: number, h: number, color: string = C.brick): Shape =>
  s.box(x, y, z, 0.085, h, 0.085, color, {top: C.black})

// --- Dom ---

/** Kostka: sześcian z kopertowym dachem i trójkątną facjatką */
function kostka(s: Shape, v: number, random: Random): void {
  const wall = ['#f3e6c8', '#e9b872', '#9cc5b0', '#f0a9a0', '#d9d2c0', '#b9c7e0', '#f2dc8c', '#e6a184'][v]!
  const roof = ['#b8452f', '#7a3b35', '#4d5566', '#c4583a', '#8d4a36', '#3f6b5a', '#a83f34', '#5c6472'][v]!
  const base = ['#8a6f5a', '#7a4d3a', '#5d6b62', '#8d4a4a', '#5d5a58', '#5a6280', '#7a6a3a', '#6b4a40'][v]!
  const z = -0.06
  const w = 0.64
  s.box(0, 0, z, w + 0.03, 0.1, w + 0.03, base)
  walls(s, 0, 0.1, z, w, 0.55, w, wall)
  hip(s, 0, 0.65, z, w + 0.14, 0.26, w + 0.14, roof, 0, 0.045)
  // Facjatka: trójkąt nad wejściem, po którym poznaje się tę kostkę
  pitched(s, 0, 0.695, z + 0.2, 0.34, 0.2, 0.36, shade(roof, 1.12), {along: 'z', wall: C.white})
  decal(s, 0, 0, 0.75, z + 0.38, 0.1, 0.08, C.glassDark, 1)
  chimney(s, 0.16, 0.8, z - 0.14, 0.22)
  const f = z + w / 2
  const frame = {frame: C.white, edge: 0.04}
  windows(s, 0, f, [-0.18, 0.19], [0.5], 0.13, 0.13, random, frame)
  windows(s, 0, f, [-0.18], [0.24], 0.13, 0.13, random, frame)
  for (const side of [1, 3] as const) {
    decal(s, side, side === 1 ? w / 2 : -w / 2, 0.5, z, 0.15, 0.15, C.white)
    decal(s, side, side === 1 ? w / 2 : -w / 2, 0.5, z, 0.11, 0.11, C.glass, random() < 0.6 ? 1 : 0, 0.012)
    decal(s, side, side === 1 ? w / 2 : -w / 2, 0.24, z + 0.12, 0.12, 0.12, C.glass, random() < 0.6 ? 1 : 0)
  }
  for (const y of [0.24, 0.5]) decal(s, 2, y > 0.4 ? 0.14 : -0.14, y, z - w / 2, 0.14, 0.13, C.glass, 1)
  // Schody, drzwi i balkon z czasów, gdy każdy spawał sobie sam
  decal(s, 0, 0.19, 0.22, f, 0.13, 0.24, C.woodDark)
  s.box(0.19, 0, f + 0.05, 0.2, 0.07, 0.1, C.concrete)
  s.box(-0.18, 0.36, f + 0.06, 0.26, 0.09, 0.12, shade(wall, 0.72), {top: C.concrete})
  if (v % 2) dish(s, 0.3, 0.6, f + 0.05, 0.075)
  flat(s, 0.19, 0.008, 0.42, 0.12, 0.16, C.path)
  if (v % 3 === 0) for (let i = 0; i < 4; i++) thuja(s, -0.42, 0.42 - i * 0.2, 0.3 + (i % 2) * 0.06)
  else if (v % 3 === 1) {
    // Trampolina stoi w co trzecim ogrodzie w tym kraju
    s.cylinder(-0.34, 0.08, 0.36, 0.13, 0.03, C.blue, {sides: 6, top: '#4f97d6'})
    disc(s, -0.34, 0.116, 0.36, 0.09, C.black, 6)
    for (const [dx, dz] of [
      [-0.12, 0],
      [0.06, 0.1],
      [0.06, -0.1]
    ] as const)
      stick(s, [-0.34 + dx, 0, 0.36 + dz], [-0.34 + dx, 0.3, 0.36 + dz], 0.011, C.yellow)
  } else for (let i = 0; i < 3; i++) thuja(s, 0.42, 0.2 - i * 0.22, 0.26, '#3f8a4a')
}

/** Wiejska chata: wysoki dach, białe ściany, niebieskie okna i malwy */
function chata(s: Shape, v: number, random: Random): void {
  const wood = v % 2 === 1
  const wall = wood ? '#a9743f' : '#fbf6ea'
  const roof = ['#c9a052', '#a8432f', '#6b6470', '#b8542f'][v % 4]!
  const trim = ['#3f86c0', '#f7f5ee', '#2f8a68', '#3f86c0'][v % 4]!
  const z = -0.08
  s.box(0, 0, z, 0.8, 0.06, 0.52, C.stone)
  walls(s, 0, 0.06, z, 0.78, 0.33, 0.5, wall)
  pitched(s, 0, 0.37, z, 0.88, 0.4, 0.62, roof, {wall: wood ? shade(wall, 0.85) : '#c08a52'})
  chimney(s, 0.14, 0.62, z, 0.24, wood ? C.brick : C.white)
  const f = z + 0.25
  // Okiennice: szeroka kolorowa plama pod oknem
  for (const x of [-0.25, 0.27]) {
    decal(s, 0, x, 0.21, f, 0.24, 0.15, trim)
    decal(s, 0, x, 0.21, f, 0.12, 0.13, C.glass, 1, 0.012)
  }
  decal(s, 0, 0.01, 0.17, f, 0.13, 0.23, wood ? '#2f6f55' : trim)
  s.box(0.01, 0, f + 0.05, 0.2, 0.04, 0.1, C.stone)
  for (const side of [1, 3] as const) {
    const x = side === 1 ? 0.39 : -0.39
    decal(s, side, x, 0.21, z, 0.2, 0.15, trim)
    decal(s, side, x, 0.21, z, 0.11, 0.13, C.glass, 1, 0.012)
    decal(s, side, x * 1.0, 0.46, z, 0.1, 0.1, C.glassDark, random() < 0.5 ? 1 : 0)
  }
  decal(s, 2, 0.1, 0.21, z - 0.25, 0.14, 0.13, C.glass, 1)
  for (let i = 0; i < 4; i++) {
    const x = [-0.4, -0.12, 0.14, 0.42][i]!
    const h = 0.2 + random() * 0.1
    s.cylinder(x, 0, f + 0.06, 0.035, h, '#4f8a3a', {sides: 3, r2: 0})
    s.cylinder(x, h * 0.62, f + 0.06, 0.05, 0.08, ['#e8508a', '#f6c915', '#f28fb0', '#f6c915'][(i + v) % 4]!, {sides: 4, r2: 0})
  }
  // Sztachety od drogi, z przerwą na furtkę
  for (const [x, w] of [
    [-0.28, 0.4],
    [0.3, 0.36]
  ] as const)
    s.box(x, 0, 0.46, w, 0.11, 0.02, v % 2 ? C.woodLight : C.white)
}

/** „Gargamel”: wieżyczka, kolumny i tynk w kolorze budyniu */
function gargamel(s: Shape, v: number, random: Random): void {
  const wall = ['#f6b8c4', '#f7e08a', '#c9e29a', '#ffc79a'][v % 4]!
  const roof = ['#3f7a5c', '#a8352a', '#2f5f9c', '#7a3b35'][v % 4]!
  const z = -0.08
  const f = z + 0.27
  walls(s, 0.05, 0, z, 0.72, 0.52, 0.54, wall)
  hip(s, 0.05, 0.52, z, 0.84, 0.36, 0.66, roof, 0.3)
  pitched(s, 0.12, 0.52, z + 0.16, 0.36, 0.24, 0.4, shade(roof, 1.12), {along: 'z', wall: C.white})
  decal(s, 0, 0.12, 0.59, z + 0.36, 0.11, 0.09, C.glass, 1)
  // Wieżyczka na rogu, bo sąsiad ma tylko garaż
  s.cylinder(-0.3, 0, f - 0.05, 0.155, 0.76, shade(wall, 1.05), {sides: 6})
  s.cylinder(-0.3, 0.76, f - 0.05, 0.2, 0.36, roof, {sides: 6, r2: 0})
  decal(s, 0, -0.3, 0.6, f + 0.085, 0.1, 0.14, C.glass, 1)
  decal(s, 0, -0.3, 0.25, f + 0.085, 0.1, 0.16, C.glass, random() < 0.6 ? 1 : 0)
  // Ganek z kolumnami
  s.box(0.14, 0.3, f + 0.08, 0.38, 0.045, 0.18, C.white)
  for (const x of [-0.02, 0.3]) s.cylinder(x, 0, f + 0.14, 0.03, 0.3, C.white, {sides: 4})
  decal(s, 0, 0.14, 0.15, f, 0.13, 0.27, C.woodDark)
  windows(s, 0, f, [0.12], [0.43], 0.18, 0.1, random, {frame: C.white})
  for (const y of [0.2, 0.41]) decal(s, 1, 0.41, y, z, 0.16, 0.12, C.glass, random() < 0.6 ? 1 : 0)
  for (const y of [0.2, 0.41]) decal(s, 3, -0.31, y, z - 0.1, 0.14, 0.12, C.glass, random() < 0.6 ? 1 : 0)
  decal(s, 2, 0.05, 0.4, z - 0.27, 0.24, 0.13, C.glass, 1)
  chimney(s, 0.3, 0.68, z - 0.08, 0.24, C.white)
  // Lwy na słupkach, w wersji oszczędnej: kule
  for (const x of [-0.06, 0.34]) s.box(x, 0, 0.44, 0.07, 0.17, 0.07, C.white, {taper: 0.7, top: C.gold})
  flat(s, 0.14, 0.008, 0.36, 0.2, 0.24, '#e3c7a8')
}

/** Nowoczesna stodoła: ostry dach bez okapu, szyba na całą ścianę i panele */
function stodola(s: Shape, v: number, random: Random): void {
  const dark = v === 0
  const wall = ['#4a4d56', '#f7f5ee', '#b98a55'][v]!
  const roof = ['#343842', '#5a606c', '#7a3b35'][v]!
  const z = -0.05
  walls(s, -0.08, 0, z, 0.5, 0.36, 0.8, wall)
  pitched(s, -0.08, 0.36, z, 0.52, 0.42, 0.8, roof, {along: 'z', wall})
  const f = z + 0.4
  // Przeszklony szczyt świeci nocą jak latarnia
  decal(s, 0, -0.08, 0.19, f, 0.4, 0.32, '#6fa0bd', 1)
  s.tri([-0.27, 0.38, f + 0.006], [0.11, 0.38, f + 0.006], [-0.08, 0.7, f + 0.006], '#6fa0bd', 1)
  decal(s, 0, -0.08, 0.365, f, 0.42, 0.03, dark ? C.woodLight : C.steelDark, 0, 0.014)
  decal(s, 0, -0.08, 0.28, f, 0.025, 0.56, dark ? C.woodLight : C.steelDark, 0, 0.014)
  // Panele na połaci od słońca
  const at = (t: number, pz: number): readonly [number, number, number] => [0.18 - t * 0.26 + 0.008, 0.36 + t * 0.42 + 0.008, pz]
  for (const [a, b] of [
    [-0.34, -0.09],
    [-0.05, 0.2]
  ] as const) {
    s.quad(at(0.18, b), at(0.18, a), at(0.52, a), at(0.52, b), '#24407c').quad(at(0.56, b), at(0.56, a), at(0.9, a), at(0.9, b), '#2f4f94')
  }
  // Drewniany garaż i nieunikniony biały SUV w środku
  s.box(0.3, 0, z - 0.05, 0.3, 0.27, 0.5, C.woodLight, {top: C.steelDark})
  decal(s, 0, 0.3, 0.12, z + 0.2, 0.22, 0.2, C.white)
  windows(s, 3, 0.33, [-0.22, 0.1], [0.2], 0.16, 0.2, random)
  decal(s, 2, -0.08, 0.22, z - 0.4, 0.22, 0.18, C.glass, 1)
  chimney(s, -0.17, 0.56, z - 0.2, 0.22, C.steelDark)
  flat(s, 0.3, 0.008, 0.33, 0.26, 0.3, '#c9c4ba')
  for (let i = 0; i < 4; i++) thuja(s, -0.42, 0.41 - i * 0.22, 0.34, '#2f7048')
}

/** Dom z lat osiemdziesiątych: stromy dach, garaż w parterze, balkon na całą szerokość, a tynk „w przyszłym roku” */
function stromy(s: Shape, v: number, random: Random): void {
  const raw = v % 2 === 1
  const wall = raw ? '#c9826a' : ['#efe3c4', '#d8e2c0'][(v >> 1) % 2]!
  const roof = ['#7a3b35', '#4d5566', '#a34a32', '#5a4a48'][v % 4]!
  const z = -0.07
  s.box(0, 0, z, 0.72, 0.3, 0.62, raw ? C.concrete : shade(wall, 0.86))
  walls(s, 0, 0.3, z, 0.66, 0.16, 0.6, wall)
  pitched(s, 0, 0.44, z, 0.82, 0.62, 0.7, roof, {along: 'z', wall})
  const f = z + 0.31
  s.box(0, 0.28, f + 0.07, 0.72, 0.03, 0.17, C.concrete)
  s.box(0, 0.31, f + 0.145, 0.72, 0.09, 0.02, raw ? C.steel : C.wood)
  decal(s, 0, -0.17, 0.12, f, 0.24, 0.2, raw ? C.steel : '#8a5a34')
  decal(s, 0, 0.17, 0.14, f, 0.13, 0.24, C.woodDark)
  const gable = f + 0.04
  decal(s, 0, 0, 0.56, gable, 0.28, 0.16, C.white)
  decal(s, 0, 0, 0.56, gable, 0.24, 0.12, C.glass, 1, 0.012)
  decal(s, 0, 0, 0.8, gable, 0.12, 0.11, C.glass, random() < 0.6 ? 1 : 0)
  windows(s, 1, 0.36, [-0.2, 0.08], [0.18], 0.13, 0.12, random)
  windows(s, 3, 0.36, [-0.2, 0.08], [0.18], 0.13, 0.12, random)
  windows(s, 2, 0.42, [-0.13, 0.13], [0.55], 0.13, 0.13, random)
  chimney(s, 0.14, 0.78, z - 0.12, 0.3)
  dish(s, -0.33, 0.42, f + 0.16, 0.08)
  flat(s, -0.17, 0.008, 0.4, 0.24, 0.2, '#b5b0a8')
  if (raw) {
    // Paleta pustaków czeka od osiemdziesiątego dziewiątego
    s.box(0.36, 0, 0.4, 0.2, 0.12, 0.14, '#d0694a', {top: '#e08a6a'})
    s.box(0.36, 0.12, 0.4, 0.1, 0.06, 0.12, '#d0694a')
  } else for (let i = 0; i < 3; i++) thuja(s, 0.42, 0.41 - i * 0.2, 0.32)
}

export const dom = variants(22, (v, random) => {
  const s = new Shape()
  // Kostek jest najwięcej, jak w życiu
  if (v < 8) kostka(s, v, random)
  else if (v < 12) chata(s, v - 8, random)
  else if (v < 15) gargamel(s, v - 12, random)
  else if (v < 18) stodola(s, v - 15, random)
  else stromy(s, v - 18, random)
  return s
})

// --- Kamienica ---

/** Szerokość całego pola, żeby sąsiednie kamienice stykały się w pierzeję */
export const kamienica = variants(10, (v, random) => {
  const s = new Shape()
  const wall = ['#e08a6a', '#9cc5b0', '#e9b872', '#b9c7e0', '#f0a9a0', '#d9c48a', '#8fb58a', '#c98a9a', '#f3e6c8', '#a9b8c9'][v]!
  const roof = ['#a8432f', '#7a3b35', '#8d4a36', '#4d5566'][v % 4]!
  const w = 0.98
  const d = 0.72
  const z = -0.08
  const f = z + d / 2
  const h = 1.22 + (v % 3) * 0.13
  const trim = shade(wall, 1.22)
  const blind = '#c4785a'
  // Szczyty bez okien są z gołej cegły, bo od stu lat ma tam stanąć następna
  s.quad([-w / 2, 0, f], [w / 2, 0, f], [w / 2, h, f], [-w / 2, h, f], wall)
  s.quad([w / 2, 0, z - d / 2], [-w / 2, 0, z - d / 2], [-w / 2, h, z - d / 2], [w / 2, h, z - d / 2], shade(wall, 0.85))
  for (const side of [1, 3] as const) decal(s, side, side === 1 ? w / 2 : -w / 2, h / 2, z, d, h, blind, 0, 0)
  pitched(s, 0, h, z, w, 0.28, d + 0.06, roof, {wall: blind})
  s.box(0, h - 0.05, f + 0.02, w, 0.06, 0.07, trim)
  const rows = [0.56, 0.86, 1.14].slice(0, v % 3 === 0 ? 2 : 3).map(y => y * (h / 1.42) + 0.04)
  windows(s, 0, f, [-0.32, 0, 0.32], rows, 0.12, 0.17, random, {frame: trim, edge: 0.05})
  windows(s, 2, 0.44, [-0.25, 0.25], [0.35, 0.7, 1.0], 0.13, 0.15, random)
  // Parter: brama i sklep pod markizą
  decal(s, 0, 0, 0.18, f, w, 0.36, shade(wall, 0.7), 0, 0.003)
  decal(s, 0, -0.33, 0.15, f, 0.17, 0.3, C.woodDark)
  decal(s, 0, 0.12, 0.17, f, 0.5, 0.2, '#7fb0c6', 1)
  const awn = [C.red, C.green, C.blue, C.yellow, '#8a3b6a'][v % 5]!
  for (let i = 0; i < 4; i++) {
    const x = -0.14 + i * 0.13
    s.quad([x, 0.27, f + 0.13], [x + 0.13, 0.27, f + 0.13], [x + 0.13, 0.35, f], [x, 0.35, f], i % 2 ? C.white : awn)
  }
  if (v % 3 === 0) {
    // Trójkątny szczyt z datą, której nikt nie potrafi odczytać
    pitched(s, 0, h, f - 0.18, 0.54, 0.3, 0.42, shade(roof, 1.15), {along: 'z', wall: trim})
    decal(s, 0, 0, h + 0.11, f + 0.03, 0.12, 0.12, C.glassDark, 1)
  } else if (v % 3 === 1) {
    // Schodkowy szczyt jak w Gdańsku
    s.box(0, h, f - 0.04, 0.72, 0.13, 0.12, wall, {top: trim})
    s.box(0, h + 0.13, f - 0.04, 0.42, 0.14, 0.12, wall, {top: trim})
    decal(s, 0, 0, h + 0.13, f + 0.02, 0.13, 0.15, C.glass, 1)
  } else {
    s.box(-0.3, h, f - 0.06, 0.3, 0.2, 0.16, wall)
    hip(s, -0.3, h + 0.2, f - 0.06, 0.36, 0.28, 0.22, shade(roof, 1.15))
    decal(s, 0, -0.3, h + 0.1, f + 0.02, 0.12, 0.13, C.glass, 1)
  }
  chimney(s, 0.34, h + 0.06, z - 0.08, 0.32)
  if (v % 2) {
    s.box(0, rows[0]! - 0.13, f + 0.06, 0.3, 0.03, 0.12, C.steelDark)
    decal(s, 0, 0, rows[0]! - 0.07, f + 0.11, 0.3, 0.09, C.steelDark, 0, 0.01)
  } else {
    // Mural na ślepej ścianie: reklama sprzed trzech ustrojów
    decal(s, 1, w / 2, h * 0.55, z, 0.5, 0.62, awn === C.white ? C.navy : awn)
    decal(s, 1, w / 2, h * 0.62, z, 0.26, 0.26, C.cream, 0, 0.01)
    decal(s, 1, w / 2, h * 0.36, z, 0.4, 0.07, C.cream, 0, 0.01)
  }
  return s
})

// --- Blok i wieżowiec ---

const PASTELS = [
  ['#f7b48a', '#a8dcc4', '#f59a90', '#fbf3dc'],
  ['#f5dd84', '#a9cdea', '#f3a9bd', '#fbf3dc'],
  ['#c9b8e6', '#f8c48f', '#a9dbb0', '#fff6e4'],
  ['#9fd6de', '#f6a99a', '#f4e29a', '#fffaf0']
] as const

/** Balkony zabudowane różnie, bo każdy lokator miał inny pomysł i innego szwagra */
export const blok = variants(4, (v, random) => {
  const s = new Shape()
  const [a, b, c, base] = PASTELS[v]!
  const floors = 5
  const step = 0.36
  const w = 1.84
  const d = 0.72
  const z = -0.42
  const h = floors * step + 0.2
  const f = z + d / 2
  flat(s, 0, 0.006, 0.45, 1.96, 0.98, '#86b84a')
  // Morela, seledyn i łosoś: pionowe pasy na jednej ścianie
  const cut = [-w / 2, -0.44, 0.06, 0.5, w / 2]
  const paint = [a, base, b, c]
  for (let i = 0; i < 4; i++) {
    const l = cut[i]!
    const r = cut[i + 1]!
    s.quad([l, 0, f], [r, 0, f], [r, h, f], [l, h, f], paint[i]!)
    s.quad([r, 0, z - d / 2], [l, 0, z - d / 2], [l, h, z - d / 2], [r, h, z - d / 2], paint[3 - i]!)
  }
  for (const side of [1, 3] as const) {
    const x = side === 1 ? w / 2 : -w / 2
    decal(s, side, x, h / 2, z, d, h, base, 0, 0)
    // Wielkie słońce albo tęcza z trójkątów, zależnie od budżetu spółdzielni
    decal(s, side, x, h * 0.5, z, 0.44, h * 0.8, side === 1 ? a : b, 0, 0.004)
    decal(s, side, x, h * 0.62, z, 0.26, h * 0.42, c, 0, 0.008)
  }
  flat(s, 0, h, z, w, d, '#8a8a92')
  s.box(0, h, f - 0.02, w, 0.06, 0.04, C.concrete)
  for (const x of [-0.55, 0.45]) s.box(x, h, z - 0.05, 0.3, 0.16, 0.26, C.concrete, {top: C.steelDark})
  stick(s, [0.1, h, z], [0.1, h + 0.42, z], 0.012, C.steelDark)
  beam(s, [-0.02, h + 0.36, z], [0.22, h + 0.36, z], 0.015, 0.015, C.steelDark)

  const loggia = [-0.69, 0.28]
  const doors = [-0.19, 0.72]
  for (let i = 0; i < floors; i++) {
    const y = 0.32 + i * step
    if (i > 0) {
      for (const [k, x] of loggia.entries()) {
        const kind = Math.floor(random() * 4)
        const color = [a, '#f7f5ee', c, '#c9a06a', b][(i * 2 + k + v) % 5]!
        // Płyta z barierką, zabudowa albo sama barierka; każda wystaje trochę inaczej
        s.box(x, y - 0.13, f + 0.05, 0.38, kind === 0 ? 0.27 : 0.12, 0.1 + (kind === 1 ? 0.03 : 0), color)
        if (kind === 0) decal(s, 0, x, y + 0.05, f + 0.1, 0.33, 0.12, C.glass, 1)
        else decal(s, 0, x, y + 0.03, f, 0.3, 0.17, C.glassDark, random() < 0.6 ? 1 : 0)
        if (kind === 2) dish(s, x + 0.13, y + 0.06, f + 0.15, 0.075)
        // Pranie
        if (kind === 3) decal(s, 0, x - 0.05, y + 0.03, f + 0.09, 0.12, 0.1, ['#f7f5ee', '#e2564a', '#4f7fc0'][i % 3]!)
      }
    } else for (const x of loggia) decal(s, 0, x, y - 0.03, f, 0.3, 0.16, C.glass, 1)
    windows(s, 0, f, i ? [-0.32, -0.08, 0.62, 0.8] : [-0.4, 0.55], [y + 0.01], 0.13, 0.16, random, {lit: 0.6})
  }
  windows(s, 2, 0.78, [-0.75, -0.5, -0.2, 0.1, 0.4, 0.7], [0.32, 0.68, 1.04, 1.4, 1.76], 0.14, 0.16, random, {lit: 0.5})
  for (const x of doors) {
    decal(s, 0, x, 0.13, f, 0.15, 0.26, C.steelDark)
    s.box(x, 0.28, f + 0.07, 0.24, 0.03, 0.15, C.red)
    flat(s, x, 0.012, 0.2, 0.14, 0.52, C.path)
  }
  flat(s, 0, 0.014, 0.52, 1.96, 0.13, C.path)
  // Trzepak: centrum życia towarzyskiego
  for (const x of [-0.72, -0.32]) stick(s, [x, 0, 0.78], [x, 0.3, 0.78], 0.016, C.red)
  stick(s, [-0.72, 0.3, 0.78], [-0.32, 0.3, 0.78], 0.016, C.red)
  s.quad([-0.64, 0.12, 0.8], [-0.42, 0.12, 0.8], [-0.42, 0.31, 0.8], [-0.64, 0.31, 0.8], '#a83a52')
  s.box(0.2, 0.05, 0.72, 0.28, 0.03, 0.09, C.wood)
  for (const [x, r] of [
    [0.62, 0.15],
    [0.84, 0.11]
  ] as const)
    s.lathe(
      x,
      0,
      0.8,
      [
        [r * 0.8, 0],
        [r, r],
        [0, r * 2.2]
      ],
      [C.leafDark, C.leaf],
      5
    )
  return s
})

export const wiezowiec = variants(3, (v, random) => {
  const s = new Shape()
  const [a, b, c, base] = PASTELS[v + 1]!
  const floors = 11
  const step = 0.335
  const bottom = 0.36
  const h = bottom + floors * step
  const w = 1.02
  flat(s, 0, 0.006, 0, 1.96, 1.96, '#a8a49c')
  // Dwa przesunięte trzony, bo jeden wyglądałby na pudełko
  const cores = [
    {x: -0.24, z: -0.2, h, color: base},
    {x: 0.3, z: 0.16, h: h - step * 1.5, color: a}
  ]
  for (const core of cores) {
    walls(s, core.x, 0, core.z, w * 0.86, core.h, w * 0.86, core.color)
    flat(s, core.x, core.h, core.z, w * 0.86, w * 0.86, '#83838c')
    s.box(core.x, core.h, core.z + w * 0.42, w * 0.86, 0.07, 0.04, c)
  }
  const half = w * 0.43
  const face = (side: Side, core: (typeof cores)[number], from: number, to: number, n: number): void => {
    for (let i = 0; i < floors; i++) {
      const y = bottom + i * step + 0.13
      if (y + 0.1 > core.h) break
      for (let k = 0; k < n; k++) {
        const t = from + ((to - from) * (k + 0.5)) / n
        const x = side === 0 || side === 2 ? core.x + t : core.x + (side === 1 ? half : -half)
        const z = side === 0 ? core.z + half : side === 2 ? core.z - half : core.z + t
        decal(s, side, x, y, z, 0.14, 0.17, C.glass, random() < 0.55 ? 1 : 0)
      }
    }
  }
  face(0, cores[0]!, -half, -0.02, 2)
  face(0, cores[1]!, -half, 0, 2)
  face(1, cores[1]!, -half, half, 3)
  face(3, cores[0]!, -half, half, 3)
  face(2, cores[0]!, -half, half, 3)
  face(2, cores[1]!, 0, 0.36, 1)
  // Pasy balkonów, każdy pion w swoim kolorze
  for (let i = 0; i < floors - 1; i++) {
    const y = bottom + i * step
    s.box(cores[1]!.x + 0.21, y, cores[1]!.z + half + 0.05, 0.36, 0.12, 0.1, [a, b, c][i % 3]!)
    if (i % 4 === 2) dish(s, cores[1]!.x + 0.34, y + 0.18, cores[1]!.z + half + 0.14, 0.08)
  }
  // Maszynownia windy z kartką „awaria”
  s.box(cores[0]!.x, h, cores[0]!.z, 0.42, 0.24, 0.4, C.concrete, {top: C.steelDark})
  decal(s, 0, cores[0]!.x, h + 0.12, cores[0]!.z + 0.2, 0.1, 0.12, C.yellow)
  stick(s, [cores[0]!.x + 0.1, h + 0.24, cores[0]!.z], [cores[0]!.x + 0.1, h + 0.82, cores[0]!.z], 0.018, C.white)
  s.box(cores[0]!.x + 0.1, h + 0.82, cores[0]!.z, 0.05, 0.05, 0.05, '#ff3a2a', {glow: 1})
  // Wejście i osiedlowy sklepik w parterze
  decal(s, 0, cores[1]!.x, 0.15, cores[1]!.z + half, 0.7, 0.22, '#7fb0c6', 1)
  s.box(cores[1]!.x, 0.28, cores[1]!.z + half + 0.09, 0.84, 0.05, 0.2, C.green)
  decal(s, 0, cores[0]!.x - 0.2, 0.15, cores[0]!.z + half, 0.18, 0.3, C.steelDark)
  flat(s, 0, 0.012, 0.86, 1.96, 0.16, C.asphalt)
  for (const x of [-0.8, -0.56]) thuja(s, x, 0.62, 0.34)
  return s
})
