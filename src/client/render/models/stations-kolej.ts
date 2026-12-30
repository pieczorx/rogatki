import {hash} from '../../../shared/random.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import * as K from './stations-czesci.ts'
import {beam, C, decal, disc, flat, hip, roof, stick, turned} from './tools.ts'

/** Perony i dworce kolejowe. Każdy mieści się w swoim obrysie z katalogu: tyle pól wzdłuż i tyle w bok, ani kroku dalej. */

const {TOP, STYLES, OUT, set} = K

// --- Budynki: stoją na zerze wokół środka, a skalę i miejsce daje im `wstaw` ---

function naDziko(w: K.Work): void {
  const {s, v, random} = w
  K.apron(w, 0.96, 1.18, K.WORN, true)
  const paint = ['#5f8f7a', '#c98a4a', '#6d86a8', '#b0584a'][v % 4]!
  const [x, z] = [-0.14, 0.95]
  // Wiata z desek: jedna już odpadła, druga się zastanawia
  for (let i = 0; i < 8; i++) {
    if (i === 5) continue
    const px = x - 0.24 + i * 0.0686
    s.box(px, TOP + (i === 6 ? -0.02 : 0), z + 0.13, 0.062, 0.4 - (i === 2 ? 0.05 : 0), 0.016, shade(paint, 0.9 + (i % 3) * 0.09))
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) s.box(x + k * 0.27, TOP, z - 0.02 + i * 0.062, 0.014, 0.36, 0.056, shade(paint, 0.84 + i * 0.07))
    s.box(x + k * 0.27, TOP, z - 0.1, 0.03, 0.5, 0.03, '#7a5638')
    s.box(x + k * 0.27, TOP, z + 0.13, 0.03, 0.41, 0.03, '#7a5638')
  }
  // Blacha falista, trochę krzywo
  s.look({season: 'zwykly'})
  for (let i = 0; i < 12; i++) {
    const [a, b] = [x - 0.33 + i * 0.055, x - 0.33 + (i + 1) * 0.055]
    const up = (px: number): number => TOP + 0.5 + (px - x) * 0.07
    const c = i % 2 ? '#a4553f' : i % 5 === 0 ? '#8d8f94' : '#8f4633'
    const lift = i % 2 ? 0.012 : 0
    s.quad(
      [a, up(a) - 0.09 + lift, z + 0.2],
      [b, up(b) - 0.09 + lift, z + 0.2],
      [b, up(b) + 0.02 + lift, z - 0.19],
      [a, up(a) + 0.02 + lift, z - 0.19],
      c
    )
    s.quad(
      [a, up(a) + 0.008, z - 0.19],
      [b, up(b) + 0.008, z - 0.19],
      [b, up(b) - 0.102, z + 0.2],
      [a, up(a) - 0.102, z + 0.2],
      shade(c, 0.6)
    )
  }
  s.look({season: 'odsniezany'})
  // Cegła pilnuje dachu, żeby nie odleciał
  s.box(x + 0.12, TOP + 0.5, z + 0.02, 0.07, 0.04, 0.045, '#b5533a')
  s.box(x, TOP + 0.09, z + 0.07, 0.44, 0.02, 0.09, '#b98a55', {bottom: true})
  for (const k of [-0.16, 0.16]) s.box(x + k, TOP, z + 0.07, 0.03, 0.09, 0.06, '#8a5c34')
  write(s, 2, x + 0.05, TOP + 0.29, z + 0.122, ['KASIA', 'WCZORAJ', 'NUDY', 'ECH'][v % 4]!, 0.05, '#f3efe2', {fit: 0.26})
  decal(s, 2, x - 0.15, TOP + 0.28, z + 0.122, 0.1, 0.13, '#f2dfa0', 0, 0.006)
  for (let i = 0; i < 4; i++) decal(s, 2, x - 0.15, TOP + 0.32 - i * 0.025, z + 0.122, 0.07 - (i % 2) * 0.02, 0.008, '#8a5638', 0, 0.01)
  s.look()
  K.posted(w, 0.3, TOP + 0.42, 0.86, 0.3, 0.12, 0.13)
  set(w, K.tyre(), 0.36, 1.02)
  set(w, K.bin(), 0.2, 0.98)
  K.lampAt(w, K.oldLamp(), 0.43, 0.92)
  K.birds(w, 2, 0.8)
  for (let i = 0; i < 5; i++) {
    const [px, pz] = [(random() - 0.5) * 0.9, 0.84 + random() * 0.3]
    s.look({season: 'trawa', sway: 0.2})
    for (const k of [-1, 0, 1])
      s.tri([px + k * 0.012 - 0.008, TOP, pz], [px + k * 0.012 + 0.008, TOP, pz], [px + k * 0.03, TOP + 0.07, pz - 0.01], '#7d9a48').tri(
        [px + k * 0.012 + 0.008, TOP, pz],
        [px + k * 0.012 - 0.008, TOP, pz],
        [px + k * 0.03, TOP + 0.07, pz - 0.01],
        '#6b8a3f'
      )
    s.look()
  }
}
/** Wiata z cegły z zegarem w szczycie */
function ceglana(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[v]!
  s.box(0, 0, 0.18, 0.78, 0.5, 0.05, st.wall)
  s.box(0, 0, 0.18, 0.8, 0.06, 0.07, shade(st.trim, 0.72))
  for (const k of [-1, 1]) {
    s.box(k * 0.38, 0, 0.06, 0.05, 0.5, 0.24, st.wall)
    s.box(k * 0.38, 0, -0.2, 0.045, 0.56, 0.045, st.trim)
    beam(s, [k * 0.38, 0.42, -0.2], [k * 0.26, 0.55, -0.2], 0.022, 0.022, st.trim)
    K.pane(s, k > 0 ? 1 : 3, k * 0.405, 0.17, 0.06, 0.12, 0.2, st.trim, {arch: true, sill: false})
  }
  for (const px of [-0.2, 0, 0.2]) K.pane(s, 0, px, 0.17, 0.205, 0.12, 0.2, st.trim, {arch: true})
  K.tiled(s, 0, 0.54, 0, 0.96, 0.24, 0.56, st.roof, st.trim)
  // Szczyt z zegarem od strony peronu
  s.box(0, 0.52, -0.17, 0.26, 0.17, 0.2, st.wall)
  roof(s, 0, 0.69, -0.17, 0.32, 0.1, 0.26, st.roof, {along: 'z', wall: st.wall})
  K.dial(w, 2, 0, 0.62, -0.27, 0.062)
  s.add(K.seat(), -0.17, 0, 0.08).add(K.seat(), 0.17, 0, 0.08)
  w.lamps.push({x: 0, z: -0.1, r: 1.5, color: '#ffce86', power: 0.8})
  s.as({neon: 0.9, season: 'czysty'}, q => q.box(0, 0.52, 0, 0.2, 0.014, 0.04, '#fff0cc', {bottom: true}))
}

/** Domek z cegły jak z pocztówki: kasa, zegar i pelargonie z obu stron */
function domek(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[v]!
  K.block(s, 0, 0, 0, 1.12, 0.6, 0.52, st)
  K.tiled(s, 0, 0.6, 0, 1.26, 0.38, 0.68, st.roof, st.wall)
  // Ryzalit z zegarem po obu stronach
  s.box(0, 0, 0, 0.36, 0.86, 0.58, st.wall)
  roof(s, 0, 0.86, 0, 0.46, 0.25, 0.68, shade(st.roof, 1.08), {along: 'z', wall: st.wall})
  for (const side of [0, 2] as const) {
    const zz = side ? -0.29 : 0.29
    const wall = side ? -0.26 : 0.26
    K.dial(w, side, 0, 0.735, zz, 0.088)
    K.door(s, side, 0, 0, zz, 0.17, 0.36, st)
    decal(s, side, 0, 0.53, zz, 0.3, 0.075, st.trim, 0, 0.004)
    write(s, side, 0, 0.53, zz, side ? 'WYJŚCIE' : 'WEJŚCIE', 0.045, '#4b3a30', {lift: 0.008, fit: 0.26})
    for (const px of [-0.44, -0.29, 0.29, 0.44]) {
      K.pane(s, side, px, 0.18, wall, 0.095, 0.25, st.trim, {arch: true})
      // Skrzynka z pelargoniami
      const k = side ? -1 : 1
      s.box(px, 0.115, wall + k * 0.035, 0.12, 0.035, 0.045, '#8a5c34', {bottom: true})
      for (const dx of [-0.035, 0, 0.035])
        s.look({season: 'czysty'})
          .ico(px + dx, 0.163, wall + k * 0.035, 0.02, dx ? '#e8508a' : '#d8322a', {seed: 1})
          .look()
    }
    for (const k of [-1, 1]) {
      // Koronka z desek pod szczytem
      beam(s, [k * 0.23, 0.855, side ? -0.345 : 0.345], [0, 1.11, side ? -0.345 : 0.345], 0.022, 0.035, st.trim, {caps: true})
    }
  }
  for (const side of [1, 3] as const) {
    K.pane(s, side, side === 1 ? 0.56 : -0.56, 0.2, 0, 0.11, 0.24, st.trim, {arch: true})
    K.pane(s, side, side === 1 ? 0.56 : -0.56, 0.66, 0, 0.09, 0.12, st.trim, {sill: false})
  }
  K.chimney(s, 0.36, 0.78, 0.05, 0.28)
  K.chimney(s, -0.4, 0.76, -0.06, 0.26)
}

/** Środek miejskiego dworca: dwa piętra, naczółek z zegarem i flagi */
function ratusz(w: K.Work, flagi = true): void {
  const {s, v} = w
  const st = STYLES[(v + 1) % 4]!
  K.block(s, 0, 0, 0, 0.84, 1, 0.58, st)
  s.box(0, 0.5, 0, 0.87, 0.03, 0.61, st.trim, {bottom: true})
  hip(s, 0, 1, 0, 0.94, 0.26, 0.68, st.roof, 0.5, 0.03)
  for (const side of [0, 2] as const) {
    const zz = side ? -0.29 : 0.29
    const k = side ? -1 : 1
    for (const px of [-0.27, 0, 0.27]) K.door(s, side, px, 0, zz, 0.17, 0.42, st)
    for (const px of [-0.3, -0.15, 0.15, 0.3]) K.pane(s, side, px, 0.62, zz, 0.085, 0.24, st.trim, {arch: true})
    // Naczółek z zegarem
    s.box(0, 0.56, zz, 0.2, 0.62, 0.05, st.wall)
    s.box(0, 1.18, zz, 0.25, 0.025, 0.066, st.trim, {bottom: true})
    roof(s, 0, 1.205, zz, 0.25, 0.1, 0.066, st.trim, {along: 'z', wall: st.trim})
    K.dial(w, side, 0, 1.03, zz + k * 0.025, 0.085)
    K.pane(s, side, 0, 0.62, zz + k * 0.025, 0.1, 0.25, st.trim, {arch: true})
  }
  for (const k of [-1, 1]) {
    K.chimney(s, k * 0.3, 1.12, 0, 0.24)
    if (flagi) K.flagShape(s, k * 0.42, 1.03, 0.29, 0.34)
  }
}

/** Skrzydło miejskiego dworca, z balustradą na dachu */
function skrzydlo(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[(v + 1) % 4]!
  K.block(s, 0, 0, 0, 0.52, 0.56, 0.5, st)
  s.box(0, 0.56, 0, 0.54, 0.02, 0.52, '#8a857c')
  for (const zz of [-0.245, 0.245]) {
    s.box(0, 0.655, zz, 0.54, 0.02, 0.03, st.trim, {bottom: true})
    for (let i = 0; i < 7; i++) s.box(-0.24 + i * 0.08, 0.56, zz, 0.022, 0.1, 0.022, st.trim)
  }
  for (const side of [0, 2] as const)
    for (const px of [-0.15, 0, 0.15]) K.pane(s, side, px, 0.15, side ? -0.25 : 0.25, 0.095, 0.3, st.trim, {arch: true})
  for (const k of [-1, 1]) {
    K.pane(s, k > 0 ? 1 : 3, k * 0.26, 0.15, 0, 0.12, 0.3, st.trim, {arch: true})
    s.ico(k * 0.2, 0.74, 0.22, 0.05, ['#6d8f3f', '#7c9e48'], {seed: 3, jag: 0.2})
  }
}

const MIEDZ = '#5fa08c'

/** Hala głównego: wielki łuk po obu stronach i kolebkowy dach */
function halaGlowna(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[(v + 3) % 4]!
  const [hw, hd] = [1.12, 0.6]
  K.block(s, 0, 0, 0, hw, 0.72, hd, st)
  const r = hw / 2
  const spring = 0.72
  const arc = (i: number, n: number): [number, number] => [Math.cos((i / n) * Math.PI) * r, spring + Math.sin((i / n) * Math.PI) * r * 0.82]
  for (let i = 0; i < 12; i++) {
    const [a, b] = [arc(i, 12), arc(i + 1, 12)]
    const f = hd / 2 + 0.03
    const n = -hd / 2 - 0.03
    const glass = i > 3 && i < 8
    s.as({gloss: glass ? 0.9 : 0.15}, q =>
      q.quad(
        [a[0], a[1], f],
        [a[0], a[1], n],
        [b[0], b[1], n],
        [b[0], b[1], f],
        glass ? '#a9d3e0' : i % 2 ? MIEDZ : shade(MIEDZ, 1.1),
        glass ? 0.5 : 0
      )
    )
    for (const zz of [n, -0.1, 0.1, f])
      beam(s, [a[0], a[1], zz], [b[0], b[1], zz], 0.024, 0.03, zz === f || zz === n ? st.trim : '#39424e', {caps: true})
    for (const [side, zz] of [
      [0, hd / 2],
      [2, -hd / 2]
    ] as const) {
      const c: Vec = [0, spring, zz]
      const [p, q]: Vec[] = [
        [a[0], a[1], zz],
        [b[0], b[1], zz]
      ]
      if (side) s.tri(c, q!, p!, st.wall)
      else s.tri(c, p!, q!, st.wall)
    }
  }
  for (const side of [0, 2] as const) {
    const k = side ? -1 : 1
    const zz = (k * hd) / 2
    // Okno wielkości małego kościoła
    K.arched(s, side, 0, 0.47, zz, 0.82, 0.62, st.trim, 0, 0.006)
    s.as({gloss: 0.8}, q => K.arched(q, side, 0, 0.5, zz, 0.75, 0.555, '#7fb3cc', 1, 0.011))
    for (const px of [-0.25, -0.125, 0, 0.125, 0.25])
      decal(s, side, px, 0.5 + (0.53 - px * px * 1.6) / 2, zz, 0.014, 0.53 - px * px * 1.6, st.trim, 0, 0.017)
    for (const y of [0.63, 0.77]) decal(s, side, 0, y, zz, 0.75, 0.014, st.trim, 0, 0.017)
    for (const px of [-0.36, -0.12, 0.12, 0.36]) {
      K.door(s, side, px, 0, zz, 0.16, 0.36, st)
      // Kolumny między drzwiami
      const cx = px + 0.12
      if (px < 0.3) {
        s.cylinder(cx, 0, zz + k * 0.035, 0.026, 0.4, st.trim, {sides: 7, r2: 0.021})
        s.box(cx, 0.4, zz + k * 0.03, 0.065, 0.03, 0.065, st.trim, {bottom: true})
      }
    }
    s.box(0, 0.43, zz + k * 0.03, 0.94, 0.035, 0.075, st.trim, {bottom: true})
  }
}

/** Skrzydło głównego: arkady na dole, lukarny na dachu */
function arkady(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[(v + 3) % 4]!
  K.block(s, 0, 0, 0, 0.84, 0.7, 0.54, st)
  K.tiled(s, 0, 0.7, 0, 0.9, 0.2, 0.6, MIEDZ, st.wall)
  for (const side of [0, 2] as const) {
    const zz = side ? -0.27 : 0.27
    for (const px of [-0.28, 0, 0.28]) {
      K.pane(s, side, px, 0.08, zz, 0.18, 0.3, st.trim, {arch: true, bars: 2})
      for (const dx of [-0.055, 0.055]) K.pane(s, side, px + dx, 0.47, zz, 0.07, 0.14, st.trim, {bars: 0})
    }
  }
  K.pane(s, 1, 0.42, 0.1, 0, 0.2, 0.34, st.trim, {arch: true, bars: 2})
  for (const px of [-0.24, 0.24]) {
    // Lukarny
    s.box(px, 0.74, 0.17, 0.11, 0.12, 0.12, st.wall)
    roof(s, px, 0.86, 0.16, 0.15, 0.06, 0.16, MIEDZ, {along: 'z', wall: st.wall})
    K.pane(s, 0, px, 0.77, 0.23, 0.05, 0.07, st.trim, {bars: 0, sill: false})
  }
}

/** Wieża z zegarem na cztery strony; każda pokazuje to samo, co jest nowością */
function wieza(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[(v + 3) % 4]!
  const tw = 0.42
  K.block(s, 0, 0, 0, tw, 1.5, tw, st)
  for (const y of [0.52, 1.02]) s.box(0, y, 0, tw + 0.03, 0.03, tw + 0.03, st.trim, {bottom: true})
  s.box(0, 1.5, 0, tw + 0.09, 0.05, tw + 0.09, st.trim, {bottom: true})
  s.box(0, 1.55, 0, tw - 0.04, 0.3, tw - 0.04, st.wall)
  for (const side of [0, 1, 2, 3] as const) {
    const [ox, oz] = [OUT[side]![0], OUT[side]![2]]
    K.dial(w, side, (ox * tw) / 2, 1.28, (oz * tw) / 2, 0.135)
    K.pane(s, side, (ox * tw) / 2, 0.62, (oz * tw) / 2, 0.1, 0.32, st.trim, {arch: true})
    if (side !== 1) K.pane(s, side, (ox * tw) / 2, 0.14, (oz * tw) / 2, 0.14, 0.3, st.trim, {arch: true})
    const g = (tw - 0.04) / 2
    K.arched(s, side, ox * g, 1.58, oz * g, 0.17, 0.22, '#3b3440', 0, 0.006)
  }
  s.box(0, 1.85, 0, tw + 0.05, 0.035, tw + 0.05, st.trim, {bottom: true})
  s.lathe(
    0,
    1.885,
    0,
    [
      [0.29, 0],
      [0.24, 0.07],
      [0.13, 0.22],
      [0.09, 0.3],
      [0.1, 0.33],
      [0.05, 0.42],
      [0.012, 0.6],
      [0, 0.61]
    ],
    [shade(MIEDZ, 0.92), MIEDZ, shade(MIEDZ, 1.1), st.trim, MIEDZ, shade(MIEDZ, 1.1), C.gold],
    8,
    Math.PI / 8
  )
  s.ico(0, 2.51, 0, 0.03, C.gold, {seed: 2})
  for (const kx of [-1, 1])
    for (const kz of [-1, 1])
      s.lathe(
        kx * 0.2,
        1.55,
        kz * 0.2,
        [
          [0.034, 0],
          [0.04, 0.05],
          [0.012, 0.12],
          [0, 0.17]
        ],
        st.trim,
        5
      )
}

// --- Sprzed katalogu: każdy na jednym polu, bo tyle dostał ziemi ---

function dawnyCeglany(w: K.Work): void {
  K.apron(w, 0.96, 1.3, K.STONE)
  K.wstaw(w, -0.03, TOP, 1.02, 0.86, ceglana)
  K.posted(w, 0.26, TOP + 0.62, 1.24, 0.3, 0.1)
  K.lampAt(w, K.oldLamp(), 0.43, 0.84)
  set(w, K.bin(), -0.42, 0.8)
  K.birds(w, 2, 0.8)
}

function dawnaStacyjka(w: K.Work): void {
  K.apron(w, 0.96, 1.48, K.STONE)
  K.wstaw(w, 0, TOP, 1.18, 0.74, domek)
  K.posted(w, 0.2, TOP + 0.4, 0.84, 0.36, 0.11)
  set(w, K.seat(), -0.26, 0.86)
  K.lampAt(w, K.oldLamp(), -0.44, 0.84)
  K.birds(w, 3, 0.8)
}

function dawnyMiejski(w: K.Work): void {
  K.apron(w, 0.96, 1.48, K.GRANITE)
  K.wstaw(w, 0, TOP, 1.18, 0.92, m => ratusz(m, false))
  w.s.look({neon: 0.75, season: 'czysty'})
  write(w.s, 0, 0, TOP + 0.46, 1.475, 'DWORZEC', 0.08, '#ffcf6a', {fit: 0.66, bold: 1.3})
  w.s.look()
  K.posted(w, 0, TOP + 0.52, 0.84, 0.5, 0.12)
  set(w, K.seat(), -0.26, 0.86)
  set(w, K.bin(), 0.02, 0.84)
  set(w, K.planter(), 0.3, 0.84)
  w.lamps.push({x: 0, z: 0.7, r: 1.8, color: '#ffce86', power: 1})
  K.birds(w, 3, 0.8)
}

function dawnyGlowny(w: K.Work): void {
  const st = STYLES[(w.v + 3) % 4]!
  K.apron(w, 0.96, 1.48, K.GRANITE)
  K.block(w.s, 0.2, 1.17, TOP, 0.5, 0.72, 0.5, st)
  K.tiled(w.s, 0.2, TOP + 0.72, 1.17, 0.54, 0.2, 0.56, MIEDZ, st.wall)
  for (const side of [0, 2] as const) {
    const zz = side ? 0.92 : 1.42
    K.door(w.s, side, 0.27, TOP, zz, 0.2, 0.38, st)
    for (const x of [0.17, 0.37]) K.pane(w.s, side, x, TOP + 0.47, zz, 0.09, 0.16, st.trim)
  }
  K.pane(w.s, 1, 0.45, TOP + 0.16, 1.17, 0.18, 0.34, st.trim, {arch: true})
  K.wstaw(w, -0.21, TOP, 1.17, 1, wieza)
  K.posted(w, 0.24, TOP + 0.5, 0.82, 0.4, 0.12)
  set(w, K.seat(), 0.26, 0.86)
  w.lamps.push({x: 0.1, z: 0.7, r: 2, color: '#ffce86', power: 1.1})
  K.birds(w, 4, 0.8)
}

// --- Małe ---

/** Wielka rękawica na sprężynie macha za tych, którzy się wstydzą */
function naMachniecie(w: K.Work): void {
  const {s, v} = w
  K.apron(w, 0.96, 1.24, K.WORN, true)
  const [x, z] = [-0.2, 1.0]
  const c = ['#f6c915', '#e8653a', '#3f9a6a', '#4f86c4'][v]!
  s.look({season: 'odsniezany'})
  s.cylinder(x, TOP, z, 0.13, 0.05, '#8d867c', {r2: 0.11, sides: 9})
  s.cylinder(x, TOP + 0.05, z, 0.022, 0.42, '#f7f5ee', {sides: 6})
  for (let i = 0; i < 3; i++) s.cylinder(x, TOP + 0.09 + i * 0.13, z, 0.0235, 0.065, '#d8322a', {sides: 6})
  const reka = new Shape().look({season: 'odsniezany'})
  reka.cylinder(0, 0, 0, 0.075, 0.05, shade(c, 0.8), {r2: 0.085, sides: 8})
  reka.bevel(0, 0.045, 0, 0.23, 0.2, 0.09, c, {r: 0.035, bottom: true})
  for (const [i, h] of [0.15, 0.18, 0.165, 0.12].entries())
    reka.bevel(-0.087 + i * 0.058, 0.215, 0, 0.05, h, 0.07, i % 2 ? shade(c, 1.06) : c, {r: 0.02})
  reka.add(
    turned(new Shape().look({season: 'odsniezany'}).bevel(0, 0, 0, 0.055, 0.15, 0.07, shade(c, 0.95), {r: 0.02, bottom: true}), 0, 0, 0.8),
    -0.1,
    0.1,
    0
  )
  // Uśmiech na dłoni: od razu wiadomo, że to przyjazny przystanek
  for (const side of [0, 2] as const) {
    const zz = side ? -0.045 : 0.045
    for (const k of [-1, 1]) decal(reka, side, k * 0.04, 0.17, zz, 0.022, 0.034, '#26262e', 0, 0.003)
    for (const [px, py] of [
      [-0.05, 0.105],
      [-0.025, 0.092],
      [0, 0.088],
      [0.025, 0.092],
      [0.05, 0.105]
    ] as const)
      decal(reka, side, px, py, zz, 0.027, 0.014, '#26262e', 0, 0.003)
  }
  s.add(turned(reka.look(), 0, 0, -0.16), x, TOP + 0.46, z)
  // Słupek z guzikiem i lampą, którą widzi maszynista
  s.box(0.2, TOP, 0.86, 0.06, 0.34, 0.06, '#f6c915')
  for (const y of [0.05, 0.15, 0.25]) s.box(0.2, TOP + y, 0.86, 0.063, 0.045, 0.063, '#23262e', {bottom: true})
  s.as({neon: 0.8, gloss: 0.8, season: 'czysty'}, q =>
    q.lathe(
      0.2,
      TOP + 0.34,
      0.86,
      [
        [0.04, 0],
        [0.038, 0.016],
        [0.02, 0.034],
        [0, 0.038]
      ],
      '#ff3b30',
      8
    )
  )
  s.bevel(0.2, TOP + 0.5, 0.88, 0.3, 0.11, 0.022, '#23262e', {r: 0.01, bottom: true})
  for (const k of [-0.11, 0.11]) stick(s, [0.2 + k, TOP, 0.885], [0.2 + k, TOP + 0.51, 0.885], 0.008, '#39424e')
  for (const side of [0, 2] as const)
    s.as({neon: 0.8, season: 'czysty'}, q =>
      write(q, side, 0.2, TOP + 0.555, 0.88 + (side ? -0.011 : 0.011), 'MACHAJ', 0.05, '#ffd25a', {fit: 0.26, lift: 0.004, bold: 1.3})
    )
  // Ławka z pnia
  s.look({season: 'zwykly'}).barrel(0.2, TOP + 0.07, 1.1, 0.045, 0.34, '#8a5c34', {sides: 7, cap: '#d5a765'})
  for (const k of [-0.11, 0.11]) s.box(0.2 + k, TOP, 1.1, 0.05, 0.04, 0.07, '#6f4a2c')
  s.look()
  K.posted(w, 0.14, TOP + 0.36, 1.2, 0.5, 0.11, -0.06)
  set(w, K.tyre(), -0.4, 1.12)
  K.lampAt(w, K.oldLamp(), 0.43, 1.02)
  K.birds(w, 2, 0.8)
}

/** Wiata z falistej blachy: łuk jak z hangaru i trzy ławki */
function zBlachy(w: K.Work): void {
  const {s, v, random} = w
  K.apron(w, 2.96, 1.4, K.WORN, true)
  const paint = [
    ['#6f8f86', '#7d9d93', '#8f5a42'],
    ['#b0663f', '#a4553f', '#8d8f94'],
    ['#7f8ea3', '#8d9bb0', '#9a5a40'],
    ['#a89048', '#b59c52', '#8f5a42']
  ][v]!
  const [x0, x1] = [-1.2, 0.86]
  const up = (t: number): number => TOP + 0.56 + Math.sin(0.35 + t * 2.1) * 0.24 - t * 0.1
  blachaTyl(w, x0, x1, paint)
  K.blacha(s, x0 - 0.06, x1 + 0.06, 0.66, 1.4, up, paint, 5)
  s.look({season: 'odsniezany'})
  for (let i = 0; i <= 3; i++) {
    const x = x0 + ((x1 - x0) * i) / 3
    s.box(x, TOP, 0.75, 0.035, up(0.12) - TOP - 0.01, 0.035, '#7a5638')
    s.box(x, TOP, 1.3, 0.035, up(0.88) - TOP - 0.01, 0.035, '#7a5638')
    beam(s, [x, up(0.12) - 0.05, 0.75], [x, up(0.88) - 0.05, 1.3], 0.03, 0.04, '#8a6242')
    if (i < 3) {
      const mid = x + (x1 - x0) / 6
      s.box(mid, TOP + 0.09, 1.2, 0.5, 0.02, 0.1, '#b98a55', {bottom: true}).box(mid, TOP + 0.2, 1.255, 0.5, 0.06, 0.018, '#c89a62', {
        bottom: true
      })
      for (const k of [-0.2, 0.2]) s.box(mid + k, TOP, 1.2, 0.03, 0.09, 0.07, '#8a5c34')
      s.as({neon: 0.9, season: 'czysty'}, q => q.cylinder(mid, up(0.4) - 0.1, 0.96, 0.05, 0.05, '#ffe2a3', {r2: 0.02, sides: 7}))
      w.lamps.push({x: mid, z: 0.85, r: 1.4, color: '#ffce86', power: 0.8})
    }
  }
  write(s, 2, -0.17, TOP + 0.36, 1.318, ['TU BYŁEM', 'NUDY', 'LOKO GÓRĄ', 'KTO TU SPAŁ'][v]!, 0.07, '#f3efe2', {fit: 0.6})
  // Wiadro pod dziurą w dachu
  s.cylinder(0.62, TOP, 0.98, 0.04, 0.075, '#8d97a5', {r2: 0.055, sides: 8, top: '#6fa3bd'})
  s.look()
  K.posted(w, 1.14, TOP + 0.46, 0.96, 0.46, 0.13, 0.05)
  set(w, K.timetable(), 1.1, 1.24)
  set(w, K.tyre(), 1.34, 1.2)
  set(w, K.tyre(), -1.38, 1.22)
  set(w, K.bin(), 0.98, 0.86)
  K.lampAt(w, K.oldLamp(), 1.4, 0.86)
  K.lampAt(w, K.oldLamp(), -1.36, 0.9)
  s.add(K.speaker(), 1.4, TOP + 0.56, 0.86)
  for (let i = 0; i < 7; i++) kepka(s, (random() - 0.5) * 2.8, 1.32 + random() * 0.05)
  K.birds(w, 3, 2.6)
}

/** Ściana z desek, z której jedna ma już dość */
function blachaTyl(w: K.Work, x0: number, x1: number, paint: readonly string[]): void {
  const n = Math.round((x1 - x0) / 0.085)
  for (let i = 0; i < n; i++) {
    if (i % 11 === 6) continue
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n
    w.s.box(
      x,
      TOP + (i % 7 === 3 ? 0.03 : 0),
      1.33,
      (x1 - x0) / n - 0.008,
      0.5 - (i % 5) * 0.012,
      0.018,
      shade(i % 9 === 4 ? paint[2]! : paint[0]!, 0.88 + (i % 4) * 0.07)
    )
  }
}

function kepka(s: Shape, x: number, z: number): void {
  s.look({season: 'trawa', sway: 0.2})
  for (const k of [-1, 0, 1]) {
    const [a, b, c]: Vec[] = [
      [x + k * 0.012 - 0.008, TOP, z],
      [x + k * 0.012 + 0.008, TOP, z],
      [x + k * 0.03, TOP + 0.07, z - 0.01]
    ]
    s.tri(a!, b!, c!, '#7d9a48').tri(b!, a!, c!, '#6b8a3f')
  }
  s.look()
}

const paleta = (s: Shape, x: number, y: number, z: number): void => {
  for (const k of [-0.09, 0, 0.09]) s.box(x + k, y, z, 0.03, 0.03, 0.2, '#a87444')
  for (const k of [-0.08, 0, 0.08]) s.box(x, y + 0.03, z + k, 0.24, 0.012, 0.055, '#c89a62', {bottom: true})
}
const skrzynia = (s: Shape, x: number, y: number, z: number, k: number, color: string): void => {
  s.box(x, y, z, k, k * 0.8, k * 0.8, color)
  for (const side of [0, 1, 2, 3] as const) {
    const [ox, oz] = [OUT[side]![0], OUT[side]![2]]
    const w = side & 1 ? k * 0.8 : k
    for (const t of [0.08, 0.72]) decal(s, side, x + (ox * k) / 2, y + k * t, z + oz * k * 0.4, w, k * 0.12, shade(color, 0.72), 0, 0.004)
  }
}

/** Magazyn na wysokiej rampie, dźwig i wszystko, co czeka na pociąg towarowy */
function rampa(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[v]!
  K.apron(w, 2.96, 1.46, K.WORN)
  const [x, z, up] = [-0.5, 1.1, TOP + 0.13]
  s.look({season: 'odsniezany'})
  s.box(x, TOP, z, 1.88, 0.13, 0.72, '#a59c8e', {top: '#b9b0a1'})
  // Żółto-czarna krawędź, bo ktoś już kiedyś spadł
  for (let i = 0; i < 16; i++)
    decal(s, 2, x - 0.94 + 0.0587 + i * 0.1175, TOP + 0.105, z - 0.36, 0.1175, 0.04, i % 2 ? '#23262e' : '#f6c915', 0, 0.003)
  for (let i = 0; i < 3; i++) s.box(0.49 + i * 0.05, TOP, 0.94, 0.05, 0.1 - i * 0.032, 0.3, '#b9b0a1')
  // Magazyn z drzwiami na całą ścianę
  K.block(s, -0.72, 1.16, up, 1.26, 0.56, 0.5, st, false)
  for (let i = 0; i < 6; i++) s.box(-1.32 + i * 0.24, up, 1.16, 0.05, 0.53, 0.53, shade(st.wall, 0.86))
  K.tiled(s, -0.72, up + 0.56, 1.13, 1.42, 0.24, 0.72, st.roof, st.wall)
  for (const px of [-1.02, -0.42]) {
    s.box(px, up, 0.905, 0.4, 0.42, 0.02, '#6d5a48')
    s.as({neon: 0.2, season: 'czysty'}, q => decal(q, 2, px - 0.09, up + 0.2, 0.895, 0.17, 0.4, '#ffdf9c', 1, 0.003))
    for (let i = 0; i < 3; i++) s.box(px + 0.04 + i * 0.075, up, 0.885, 0.066, 0.41, 0.016, i % 2 ? '#8f6a42' : '#a27a4e')
    beam(s, [px + 0.02, up + 0.04, 0.872], [px + 0.22, up + 0.37, 0.872], 0.02, 0.03, '#6f4a2c')
  }
  s.box(-0.72, up + 0.44, 0.88, 1.24, 0.02, 0.03, '#39424e', {bottom: true})
  K.pane(s, 3, -1.35, up + 0.18, 1.16, 0.2, 0.18, st.trim)
  for (const px of [-1.0, -0.44]) K.pane(s, 0, px, up + 0.2, 1.41, 0.26, 0.16, st.trim, {bars: 3})
  s.as({neon: 0.6, season: 'czysty'}, q =>
    write(q, 0, -0.72, up + 0.47, 1.425, 'SKUP WSZYSTKIEGO', 0.075, '#ffcf6a', {fit: 1.1, bold: 1.3})
  )
  // Towar
  paleta(s, 0.12, up, 0.88)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      for (const dz of [-0.05, 0.05])
        s.box(0.12 - 0.081 + c * 0.054, up + 0.042 + r * 0.034, 0.88 + dz, 0.05, 0.031, 0.094, (r + c) % 3 ? '#b5533a' : '#a04631')
  skrzynia(s, 0.14, up, 1.2, 0.2, '#c08a50')
  skrzynia(s, 0.3, up, 1.32, 0.16, '#b07a42')
  skrzynia(s, 0.16, up + 0.16, 1.21, 0.14, '#cf9c60')
  for (const [px, pz, c] of [
    [-0.08, 0.82, '#3f7f78'],
    [0.33, 0.8, '#c4513a'],
    [0.36, 0.92, '#3f7f78']
  ] as const) {
    s.cylinder(px, up, pz, 0.045, 0.12, c, {sides: 8, top: shade(c, 1.2)})
    for (const y of [0.03, 0.08]) s.cylinder(px, up + y, pz, 0.048, 0.012, shade(c, 0.75), {sides: 8})
  }
  // Żuraw, który dziś tylko się kłania
  s.cylinder(0.72, TOP, 1.24, 0.09, 0.07, '#8d867c', {sides: 8})
  s.cylinder(0.72, TOP + 0.07, 1.24, 0.04, 0.62, '#e0a92e', {r2: 0.028, sides: 6})
  beam(s, [0.72, TOP + 0.66, 1.24], [0.44, TOP + 0.98, 0.86], 0.045, 0.06, '#e0a92e', {tip: 0.6, caps: true})
  beam(s, [0.72, TOP + 0.3, 1.24], [0.58, TOP + 0.82, 1.05], 0.022, 0.022, '#c4513a')
  stick(s, [0.44, TOP + 0.97, 0.86], [0.44, TOP + 0.5, 0.86], 0.006, '#39424e')
  skrzynia(s, 0.44, TOP + 0.3, 0.86, 0.17, '#d5a765')
  for (const kx of [-1, 1]) stick(s, [0.44, TOP + 0.52, 0.86], [0.44 + kx * 0.08, TOP + 0.43, 0.86], 0.005, '#39424e')
  s.look()
  // Kawałek dla ludzi
  set(w, K.seat(), 1.08, 1.12)
  K.posted(w, 1.06, TOP + 0.45, 1.26, 0.5, 0.13)
  set(w, K.timetable(), 1.36, 1.14)
  set(w, K.bin(), 0.86, 0.92)
  K.lampAt(w, K.newLamp(), 1.4, 0.9)
  K.lampAt(w, K.oldLamp(), -1.42, 0.84)
  w.lamps.push({x: -0.72, z: 0.75, r: 1.7, color: '#ffce86', power: 0.9})
  K.birds(w, 4, 2.6)
}

const MOZAIKA = ['#e8653a', '#f2b233', '#2f8f9a', '#f3ecd8', '#24506b', '#8fc4b8'] as const
const GOLAB = [
  '..........oo....',
  '.........oooo...',
  '..oo....ooooo...',
  '...ooooooooo....',
  '....ooooooooooxx',
  '.....oooooooo...',
  '..ooooooooo.....',
  '.oo...ooo.......'
] as const

/** Betonowe skrzydło dachu i ściana, na którą zużyto cały zapas kafelków z Pionek */
function mozaika(w: K.Work): void {
  const {s, v} = w
  K.apron(w, 2.96, 1.46, K.PAVING)
  const z = 1.3
  const [wide, tall, y0] = [1.92, 0.62, TOP + 0.06]
  s.look({season: 'odsniezany'})
  s.box(-0.16, TOP, z, wide + 0.1, tall + 0.1, 0.08, '#c9c2b4')
  const [cols, rows] = [40, 13]
  const [cw, ch] = [wide / cols, tall / rows]
  for (const side of [0, 2] as const)
    s.as({gloss: 0.55}, q => {
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const line = GOLAB[7 - Math.floor((r - 2.5) * 0.85)]
          const bird = line?.[c - 18]
          const sun = Math.hypot(c - 8, r - 7) < 3.6
          const ray = !sun && Math.hypot(c - 8, r - 7) < 7 && Math.round((Math.atan2(r - 7, c - 8) / Math.PI) * 8) % 2 === 0
          const wave = r < 2 + Math.sin(c * 0.5 + v) * 1.1
          const color =
            bird === 'o'
              ? '#fbf8ee'
              : bird === 'x'
                ? '#e8653a'
                : sun
                  ? '#f2b233'
                  : ray
                    ? '#e8894a'
                    : wave
                      ? MOZAIKA[2 + (c & 1) * 2]!
                      : ['#5fa8b4', '#e2b9a0', '#8fb98a', '#c9a8c0'][v]!
          const px = side ? -0.16 + wide / 2 - cw * (c + 0.5) : -0.16 - wide / 2 + cw * (c + 0.5)
          decal(
            q,
            side,
            px,
            y0 + ch * (r + 0.5),
            z + (side ? -0.04 : 0.04),
            cw - 0.006,
            ch - 0.006,
            shade(color, 0.92 + (hash(c, r, v) % 5) * 0.04),
            0,
            0.003
          )
        }
    })
  // Dach jak skrzydło mewy na czterech ukośnych nogach
  const ridge = TOP + 0.86
  s.look({season: 'zwykly'})
  const folds = 6
  for (let i = 0; i < folds; i++) {
    const [a, b] = [-1.42 + (2.52 * i) / folds, -1.42 + (2.52 * (i + 1)) / folds]
    const [ya, yb] = i % 2 ? [0.13, 0] : [0, 0.13]
    const [f, n] = [1.48, 0.44]
    const lift = 0.1
    K.plat(
      s,
      [a, ridge + ya, f],
      [b, ridge + yb, f],
      [b, ridge + yb + lift, n],
      [a, ridge + ya + lift, n],
      i % 2 ? '#d9d2c4' : '#c9c2b4',
      '#a59d90'
    )
    for (const [zz, up] of [
      [f, 0],
      [n, lift]
    ] as const) {
      const [p, q]: Vec[] = [
        [a, ridge + ya + up - 0.035, zz],
        [b, ridge + yb + up - 0.035, zz]
      ]
      const [p2, q2]: Vec[] = [
        [a, ridge + ya + up, zz],
        [b, ridge + yb + up, zz]
      ]
      K.plat(s, p!, q!, q2!, p2!, '#e8e1d3', '#e8e1d3')
    }
  }
  s.look({season: 'odsniezany'})
  for (const x of [-1.21, -0.37, 0.47]) {
    beam(s, [x, TOP, 0.84], [x + 0.2, TOP + 0.92, 0.78], 0.045, 0.05, '#bcb4a5')
    beam(s, [x + 0.42, TOP, 0.84], [x + 0.22, TOP + 0.92, 0.78], 0.045, 0.05, '#bcb4a5')
    // Kule na drutach: szczyt elegancji w roku 1974
    s.as({neon: 1, season: 'czysty'}, q => q.ico(x + 0.21, TOP + 0.72, 0.6, 0.05, ['#fff0cc', '#ffe6b0'], {seed: 1}))
    stick(s, [x + 0.21, TOP + 0.76, 0.6], [x + 0.21, TOP + 0.95, 0.6], 0.005, '#39424e')
    w.lamps.push({x: x + 0.21, z: 0.62, r: 1.5, color: '#ffe3b0', power: 0.85})
  }
  // Ławki wylane z betonu razem z podłogą
  for (const x of [-0.8, 0.02]) {
    s.box(x, TOP + 0.075, 1.14, 0.56, 0.03, 0.13, '#d9d2c4', {bottom: true})
    for (const k of [-0.2, 0.2]) s.box(x + k, TOP, 1.14, 0.05, 0.075, 0.09, '#a59d90')
  }
  // Ażurowa ścianka z pustaków
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const [px, py] = [1.05 + c * 0.1, TOP + 0.02 + r * 0.11]
      for (const k of [-0.045, 0.045])
        s.box(px + k, py, 1.3, 0.012, 0.1, 0.06, '#d2cabb').box(px, py + 0.045 + k, 1.3, 0.1, 0.012, 0.06, '#d2cabb', {bottom: true})
    }
  s.look()
  K.wisi(w, -0.16, TOP + 0.76, 0.52, 0.62, TOP + 0.95, 0.13)
  set(w, K.vending(), 1.1, 1.14)
  set(w, K.bin(), 0.9, 0.9)
  set(w, K.planter(), 1.32, 1.12)
  K.lampAt(w, K.newLamp(), 1.36, 0.86)
  K.birds(w, 5, 2.6)
}

/** Stacyjka z ogródkiem i dyżurką, w której zawsze gwiżdże czajnik */
function stacyjka(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[v]!
  K.apron(w, 2.96, 1.48, K.STONE)
  K.wstaw(w, -0.5, TOP, 1.13, 1.02, domek)
  K.canopy(w, 0.2, 0.86, 0.98, st.roof)
  K.wisi(w, 0.53, 0.9, 0.6, 0.46, 1.03)
  K.posted(w, -1.02, TOP + 0.5, 0.78, 0.4)
  // Dyżurka: mała, krzywa i najcieplejsza w okolicy
  const x = 1.12
  s.look({season: 'odsniezany'})
  s.box(x, TOP, 1.2, 0.42, 0.42, 0.42, '#d9b878')
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) s.box(x - 0.17 + i * 0.085, TOP, 1.2 + k * 0.212, 0.01, 0.42, 0.006, '#b8935a')
  roof(s, x, TOP + 0.42, 1.2, 0.54, 0.22, 0.54, st.door, {along: 'z', wall: '#d9b878'})
  K.pane(s, 2, x - 0.1, TOP + 0.16, 0.99, 0.13, 0.15, st.trim)
  K.door(s, 2, x + 0.09, TOP, 0.99, 0.13, 0.31, st, false)
  K.pane(s, 1, x + 0.21, TOP + 0.16, 1.2, 0.14, 0.15, st.trim)
  K.chimney(s, x - 0.12, TOP + 0.5, 1.28, 0.2)
  s.look({season: 'czysty'})
  for (const [i, r] of [0.03, 0.045, 0.06].entries())
    s.ico(x - 0.12 + i * 0.03, TOP + 0.8 + i * 0.085, 1.28, r, ['#f3f0e8', '#e4e0d6'], {seed: i, jag: 0.15})
  // Czajnik na parapecie
  s.cylinder(x - 0.1, TOP + 0.145, 0.955, 0.028, 0.035, '#d8322a', {r2: 0.02, sides: 7})
  stick(s, [x - 0.125, TOP + 0.155, 0.955], [x - 0.15, TOP + 0.18, 0.95], 0.006, '#d8322a')
  s.look()
  set(w, K.seat(), 0.36, 0.84)
  set(w, K.seat(), 0.7, 0.84)
  set(w, K.tickets(), 0.3, 1.06)
  set(w, K.timetable(), 0.62, 1.12)
  set(w, K.luggage(), 0.86, 0.86)
  for (const px of [0.36, 0.7]) set(w, K.planter(), px, 1.36)
  for (const px of [-1.3, -1.34]) set(w, K.tyre(), px, px < -1.32 ? 1.34 : 1.06)
  K.lampAt(w, K.oldLamp(), 0.06, 0.82)
  K.lampAt(w, K.oldLamp(), -1.32, 0.84)
  K.lampAt(w, K.oldLamp(), 1.4, 0.84)
  s.add(K.speaker(), 0.06, TOP + 0.56, 0.8)
  w.lamps.push({x: -0.5, z: 1.4, r: 1.6, color: '#ffce86', power: 0.8}, {x, z: 0.85, r: 1.2, color: '#ffb765', power: 0.9})
  K.birds(w, 5, 2.7)
}

// --- Długie ---

/** Peron, który kończy się dopiero wtedy, gdy kończą się dobre chęci */
function bezKonca(w: K.Work): void {
  const {s} = w
  K.apron(w, 10.96, 1.26, K.PAVING)
  for (const x of [-3.7, 0, 3.7]) {
    K.canopy(w, x - 0.92, x + 0.92, 1.0, '#5f7a86', {back: 1.2, modern: true})
    K.wisi(w, x, 0.92, 0.6, 0.6, 1.08, 0.13)
    for (const k of [-0.5, 0.5]) set(w, K.seat(), x + k, 0.94)
    set(w, x ? K.timetable() : K.tickets(), x + 0.05, 1.1)
  }
  // Literki sektorów i rady dla tych, którzy pomylili wagon
  const RADY = ['A', 'B', 'C', 'D', 'E'] as const
  for (const [i, litera] of RADY.entries()) {
    const x = -4.8 + i * 2.4
    s.look({season: 'odsniezany'}).box(x, TOP, 1.0, 0.03, 0.86, 0.03, '#39424e')
    s.bevel(x, TOP + 0.72, 1.0, 0.22, 0.22, 0.22, ['#d8433a', '#2f7f9a', '#e0a92e', '#3f9a6a', '#8a5fc0'][i]!, {r: 0.02, bottom: true})
    for (const side of [0, 1, 2, 3] as const)
      s.as({neon: 0.8, season: 'czysty'}, q =>
        write(q, side, x + OUT[side]![0] * 0.11, TOP + 0.83, 1.0 + OUT[side]![2] * 0.11, litera, 0.15, '#fffaf0', {lift: 0.004, bold: 1.5})
      )
    s.look()
  }
  for (const [x, text] of [
    [-2.05, 'JESZCZE DALEJ'],
    [2.05, 'NO JUŻ BLISKO'],
    [5.1, 'TU JUŻ NIC']
  ] as const) {
    s.look({season: 'odsniezany'})
    for (const k of [-0.16, 0.16]) stick(s, [x + k, TOP, 1.12], [x + k, TOP + 0.5, 1.12], 0.01, '#39424e')
    s.bevel(x, TOP + 0.4, 1.12, 0.5, 0.13, 0.022, '#f6c915', {r: 0.008, bottom: true})
    for (const side of [0, 2] as const)
      write(s, side, x, TOP + 0.465, 1.12 + (side ? -0.011 : 0.011), text, 0.055, '#23262e', {fit: 0.45, lift: 0.004, bold: 1.3})
    s.look()
  }
  for (const x of [-5.3, -2.5, -1.4, 1.4, 2.6, 5.36]) K.lampAt(w, K.newLamp(), x, 0.92)
  for (const x of [-4.3, -1.7, 1.9, 4.4]) set(w, K.bin(), x, 0.92)
  for (const x of [-3.0, 3.0, 5.2]) set(w, K.planter(), x, 1.16)
  set(w, K.vending(), 0.4, 1.12)
  set(w, K.luggage(), -5.0, 0.86)
  // Zegar pośrodku, żeby było wiadomo, o ile się człowiek spóźni na drugi koniec
  s.box(1.15, TOP, 0.98, 0.035, 0.8, 0.035, '#39424e')
  s.bevel(1.15, TOP + 0.76, 0.98, 0.24, 0.24, 0.07, '#39424e', {r: 0.02, bottom: true})
  for (const side of [0, 2] as const) K.dial(w, side, 1.15, TOP + 0.88, 0.98 + (side ? -0.035 : 0.035), 0.09)
  K.birds(w, 9, 10.4)
}

/** Peron między dwoma torami: dach jak rozłożona książka i zejście do tunelu, w którym nikt nie jest pierwszy raz na dobrym peronie */
function wyspa(w: K.Work): void {
  const {s, v} = w
  const c = ['#4f7f8f', '#a4493a', '#4a7d70', '#8a6a3f'][v]!
  K.apron(w, 8.96, 1.5, K.PAVING)
  flat(s, 0, TOP + 0.006, 1.42, 8.94, 0.03, '#f6c915')
  const [x0, x1] = [-3.3, 3.3]
  const n = 22
  s.look({season: 'odsniezany'})
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n]
    const glass = i % 3 === 1
    for (const k of [-1, 1]) {
      const [mid, edge] = [1.0, 1.0 + k * 0.5]
      const p: Vec[] = [
        [a, 1.02, mid],
        [b, 1.02, mid],
        [b, 1.17, edge],
        [a, 1.17, edge]
      ]
      s.as({gloss: glass ? 0.9 : 0, season: glass ? 'odsniezany' : 'zwykly'}, q => {
        const col = glass ? '#a9d3e0' : shade(c, i % 2 ? 1 : 1.07)
        if (k > 0) K.plat(q, p[3]!, p[2]!, p[1]!, p[0]!, col)
        else K.plat(q, p[0]!, p[1]!, p[2]!, p[3]!, col)
      })
      s.box((a + b) / 2, 1.155, edge - k * 0.01, b - a, 0.035, 0.02, '#f7f2e4', {bottom: true})
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = x0 + 0.3 + i
    s.cylinder(x, TOP, 1.0, 0.045, 0.08, '#2c4a40', {r2: 0.026, sides: 6}).cylinder(x, TOP + 0.08, 1.0, 0.02, 0.78, '#2c4a40', {sides: 6})
    s.cylinder(x, 0.86, 1.0, 0.03, 0.03, '#c9a24a', {sides: 6})
    for (const k of [-1, 1])
      s.tube(
        [
          [x, 0.8, 1.0],
          [x, 0.98, 1.0 + k * 0.12],
          [x, 1.12, 1.0 + k * 0.4]
        ],
        0.012,
        '#2c4a40',
        {sides: 4}
      )
    if (i < 6) s.as({neon: 0.9, season: 'czysty'}, q => q.box(x + 0.5, 1.0, 1.0, 0.3, 0.018, 0.05, '#fff0cc', {bottom: true}))
    w.lamps.push({x, z: 0.75, r: 1.6, color: '#ffd594', power: 0.7})
  }
  // Zejście do tunelu pod torami
  for (const k of [-1, 1]) s.box(-0.95, TOP, 1.0 + k * 0.17, 1.0, 0.2, 0.025, '#e2dccf')
  s.box(-0.46, TOP, 1.0, 0.025, 0.2, 0.36, '#e2dccf')
  for (let i = 0; i < 7; i++) flat(s, -1.38 + i * 0.13, TOP + 0.008 - i * 0.001, 1.0, 0.1, 0.31, shade('#8d8a90', 1 - i * 0.12))
  s.as({neon: 0.8, season: 'czysty'}, q => {
    q.bevel(-1.42, TOP + 0.62, 1.0, 0.03, 0.12, 0.34, '#2467b0', {r: 0.006, bottom: true})
    for (const side of [1, 3] as const)
      write(q, side, -1.42 + (side === 1 ? 0.015 : -0.015), TOP + 0.68, 1.0, 'TUNEL', 0.06, '#fffaf0', {fit: 0.28, lift: 0.004, bold: 1.3})
  })
  for (const k of [-1, 1]) stick(s, [-1.42, TOP, 1.0 + k * 0.17], [-1.42, TOP + 0.62, 1.0 + k * 0.17], 0.012, '#39424e')
  // Szklane schronienia przed wiatrem, który wieje z obu torów naraz
  for (const x of [0.75, 2.4]) {
    for (const k of [-1, 1]) s.as({gloss: 1}, q => q.box(x + k * 0.36, TOP + 0.05, 1.0, 0.012, 0.42, 0.36, '#98c6d6', {bottom: true}))
    s.as({gloss: 1}, q => q.box(x, TOP + 0.05, 1.0, 0.72, 0.42, 0.012, '#a9d3e0', {bottom: true}))
    s.add(K.seat(), x, TOP, 0.93).add(K.seat(), x, TOP, 1.08, Math.PI)
  }
  s.look()
  for (const x of [-2.6, 0.1, 1.6]) K.wisi(w, x, 0.88, 1.0, 0.56, 1.02, 0.13)
  s.bevel(-0.1, 0.62, 1.0, 0.05, 0.22, 0.22, '#39424e', {r: 0.02, bottom: true})
  for (const side of [1, 3] as const) K.dial(w, side, -0.1 + (side === 1 ? 0.025 : -0.025), 0.73, 1.0, 0.085)
  stick(s, [-0.1, 0.84, 1.0], [-0.1, 1.02, 1.0], 0.012, '#39424e')
  set(w, K.vending(), -2.1, 0.99)
  set(w, K.timetable(), 3.3, 0.98)
  for (const x of [-3.05, 1.55]) set(w, K.bin(), x, 1.0)
  for (const x of [-3.9, 3.9]) {
    K.lampAt(w, K.newLamp(), x, 0.98)
    set(w, K.planter(), x - 0.3, 1.0)
  }
  // Palma. Plastikowa, bo morze też jest umowne.
  s.look({season: 'czysty'}).cylinder(4.3, TOP, 1.0, 0.07, 0.09, '#a87444', {r2: 0.085, sides: 8, top: '#5a4030'})
  s.tube(
    [
      [4.3, TOP + 0.08, 1.0],
      [4.28, TOP + 0.3, 1.0],
      [4.33, TOP + 0.5, 1.0]
    ],
    0.02,
    '#a8804a',
    {sides: 5, r2: 0.013}
  )
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    s.tube(
      [
        [4.33, TOP + 0.5, 1.0],
        [4.33 + dx * 0.09, TOP + 0.55, 1.0 + dz * 0.09],
        [4.33 + dx * 0.15, TOP + 0.46, 1.0 + dz * 0.17]
      ],
      0.02,
      i % 2 ? '#3f9a5a' : '#58b06a',
      {sides: 3, r2: 0.004}
    )
  }
  s.look()
  K.birds(w, 7, 8.4)
}

/** Krawędź od drugiego toru; dochodzi dopiero wtedy, gdy ten tor tam jest */
export function wyspaDrugi(w: K.Work): void {
  const {s} = w
  s.look({season: 'odsniezany'})
  s.box(0, -0.28, 1.56, 8.96, 0.28 + TOP - 0.004, 0.12, '#9d958a', {top: '#d5cdbf'})
  for (let i = 0; i < 74; i++)
    s.box(-4.48 + 0.1211 * (i + 0.5), TOP - 0.05, 1.6, 0.111, 0.053, 0.08, ['#dbd4c7', '#cfc7b8', '#d5cdbf'][i % 3]!, {bottom: true})
  s.look()
}

const KLADKA = 1.72

/** Winda, która jest w serwisie, i schody, które zawsze działają. `m` odwraca je na drugim peronie, żeby windy stały naprzeciw siebie. */
function wejscieNaKladke(w: K.Work, c: string, m: 1 | -1): void {
  const {s} = w
  // Szyb windy
  const [lx, lz] = [0.52 * m, 1.13]
  s.look({season: 'odsniezany'})
  s.box(lx, TOP, lz, 0.4, 0.08, 0.4, '#6d7684')
  s.as({gloss: 1}, q => q.box(lx, TOP + 0.08, lz, 0.34, KLADKA + 0.36, 0.34, '#9cc9d8', {glow: 0.4}))
  for (const kx of [-1, 1]) for (const kz of [-1, 1]) s.box(lx + kx * 0.175, TOP, lz + kz * 0.175, 0.035, KLADKA + 0.46, 0.035, '#f3efe4')
  for (const y of [0.55, 1.1, 1.62]) s.box(lx, TOP + y, lz, 0.385, 0.03, 0.385, '#f3efe4', {bottom: true})
  s.box(lx, TOP + KLADKA + 0.44, lz, 0.46, 0.05, 0.46, c, {bottom: true})
  K.arched(s, 2, lx, TOP + 0.02, lz - 0.2, 0.22, 0.42, '#5a5f6b', 0, 0.004)
  s.box(lx, TOP + 0.17, lz - 0.215, 0.24, 0.1, 0.006, '#f6c915', {bottom: true})
  write(s, 2, lx, TOP + 0.22, lz - 0.218, 'W SERWISIE', 0.035, '#23262e', {fit: 0.21, lift: 0.004, bold: 1.3})
  const steps = 16
  const [x0, x1, z] = [-2.35 * m, 0.28 * m, 1.2]
  const long = Math.abs(x1 - x0) / steps
  for (let i = 0; i < steps; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / steps
    s.box(x, TOP + (KLADKA * (i + 1)) / steps - 0.035, z, long + 0.03, 0.035, 0.34, i % 2 ? '#c9c5bc' : '#bdb9b0', {bottom: true})
  }
  for (const k of [-1, 1]) {
    const zz = z + k * 0.18
    beam(s, [x0, TOP + 0.02, zz], [x1, TOP + KLADKA - 0.02, zz], 0.025, 0.09, c, {caps: true})
    beam(s, [x0, TOP + 0.26, zz], [x1, TOP + KLADKA + 0.22, zz], 0.018, 0.025, '#f3efe4', {caps: true})
    for (let i = 0; i <= 8; i++) {
      const [x, y] = [x0 + ((x1 - x0) * i) / 8, TOP + (KLADKA * i) / 8]
      stick(s, [x, y, zz], [x, y + 0.25, zz], 0.008, '#f3efe4')
    }
  }
  for (const [x, h] of [
    [-0.95, 0.5],
    [0.05, 0.86]
  ] as const)
    s.box(x * m, TOP, z, 0.06, KLADKA * h + 0.02, 0.24, '#b9b3a8')
  s.look()
  w.lamps.push({x: -2.3 * m, z: 0.9, r: 1.5, color: '#ffe3b0', power: 0.9}, {x: lx, z: 0.7, r: 1.4, color: '#dff3ff', power: 0.8})
}

function bokKladki(w: K.Work, c: string, m: 1 | -1): void {
  K.apron(w, 6.96, 1.48, K.PAVING)
  wejscieNaKladke(w, c, m)
  K.canopy(w, Math.min(0.95 * m, 3.2 * m), Math.max(0.95 * m, 3.2 * m), 1.0, c, {back: 1.3, modern: true})
  K.wisi(w, 2.1 * m, 0.92, 0.6, 0.6, 1.08, 0.13)
  for (const x of [1.4, 2.7]) set(w, K.seat(), x * m, 0.94)
  set(w, K.timetable(), 2.05 * m, 1.2)
  set(w, K.vending(), 3.3 * m, 1.16)
  set(w, K.bin(), 0.98 * m, 0.94)
  K.posted(w, -2.8 * m, TOP + 0.5, 1.0, 0.56, 0.13)
  for (const x of [-3.3, -1.6]) K.lampAt(w, K.newLamp(), x * m, 0.86)
  set(w, K.planter(), -3.1 * m, 1.34)
  K.birds(w, 4, 6.4)
}

/** Dwa perony i kładka nad torami, które dzieli `rozstaw` */
export function kladka(w: K.Work, rozstaw = 1): void {
  const {s, v} = w
  const c = ['#d8433a', '#2f7f9a', '#d9912e', '#3f9a6a'][v]!
  bokKladki(w, c, 1)
  K.wstaw(w, 0, 0, -rozstaw, 1, m => bokKladki(m, c, -1), true)
  // Most leży nad drutem: spód ma być wyżej niż lina nośna
  const y = TOP + KLADKA
  const [n, f] = [-1.32 - rozstaw, 1.32]
  const x = 0.52
  s.look({season: 'odsniezany'})
  s.box(x, y - 0.05, (n + f) / 2, 0.5, 0.05, f - n - 0.36, '#bdb9b0', {bottom: true})
  for (const k of [-1, 1]) {
    const px = x + k * 0.25
    s.box(px, y - 0.09, (n + f) / 2, 0.03, 0.13, f - n - 0.36, c, {bottom: true})
    s.as({gloss: 1}, q => q.box(px, y + 0.04, (n + f) / 2, 0.012, 0.3, f - n - 0.4, '#a9d3e0', {bottom: true, glow: 0.35}))
    s.box(px, y + 0.34, (n + f) / 2, 0.03, 0.03, f - n - 0.36, '#f3efe4', {bottom: true})
    for (let i = 0; i <= 8; i++)
      stick(s, [px, y, n + 0.2 + ((f - n - 0.4) * i) / 8], [px, y + 0.46, n + 0.2 + ((f - n - 0.4) * i) / 8], 0.01, '#f3efe4')
  }
  // Łukowy dach nad kładką
  for (let i = 0; i < 5; i++) {
    const at = (j: number): [number, number] => [x - Math.cos((j / 5) * Math.PI) * 0.31, y + 0.44 + Math.sin((j / 5) * Math.PI) * 0.14]
    const [[xa, ya], [xb, yb]] = [at(i), at(i + 1)]
    K.plat(
      s.look({season: 'zwykly'}),
      [xa, ya, f - 0.18],
      [xb, yb, f - 0.18],
      [xb, yb, n + 0.18],
      [xa, ya, n + 0.18],
      i === 2 ? shade(c, 1.12) : c,
      '#e9dcc0'
    )
  }
  s.look({season: 'odsniezany'})
  // Podesty: ze schodów na kładkę
  for (const [px, pz] of [
    [0.2, 1.2],
    [0.2, -1.2 - rozstaw]
  ] as const)
    s.box(px, y - 0.05, pz, 0.24, 0.05, 0.4, '#bdb9b0', {bottom: true})
  for (const side of [1, 3] as const)
    s.as({neon: 0.8, season: 'czysty'}, q =>
      write(q, side, x + (side === 1 ? 0.27 : -0.27), y + 0.19, -rozstaw / 2, 'NA DRUGĄ STRONĘ', 0.12, '#fffaf0', {
        fit: 1.5,
        lift: 0.004,
        bold: 1.3
      })
    )
  s.look()
  w.lamps.push({x, z: -rozstaw / 2, r: 2, color: '#ffe3b0', power: 0.7})
}

// --- Dworce ---

/** Miejski z XIX wieku: dwa skrzydła, wieżyczka z zegarem, bar na peronie i ogródek od ulicy */
function zZegarem(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[(v + 1) % 4]!
  K.apron(w, 4.96, 1.98, K.GRANITE)
  K.plac(w, 4.96, 1.98, 2.48, K.STONE)
  const z = 1.52
  K.wstaw(w, -0.5, TOP, z, 1.28, ratusz)
  for (const x of [-1.42, -2.06, 0.42, 1.06]) K.wstaw(w, x, TOP, z, 1.24, skrzydlo)
  // Wieżyczka z zegarem na cztery strony, hełm jak filiżanka
  const t = 1.62
  K.block(s, t, z, TOP, 0.52, 1.42, 0.52, st)
  for (const y of [0.7, 1.12]) s.box(t, TOP + y, z, 0.55, 0.03, 0.55, st.trim, {bottom: true})
  for (const side of [0, 1, 2, 3] as const) {
    const [ox, oz] = [OUT[side]![0] * 0.26, OUT[side]![2] * 0.26]
    K.dial(w, side, t + ox, TOP + 1.28, z + oz, 0.13)
    K.pane(s, side, t + ox, TOP + 0.8, z + oz, 0.13, 0.26, st.trim, {arch: true})
    if (side !== 3) K.pane(s, side, t + ox, TOP + 0.18, z + oz, 0.16, 0.38, st.trim, {arch: true})
  }
  s.box(t, TOP + 1.42, z, 0.6, 0.045, 0.6, st.trim, {bottom: true})
  s.as({gloss: 0.3}, q =>
    q.lathe(
      t,
      TOP + 1.465,
      z,
      [
        [0.37, 0],
        [0.35, 0.06],
        [0.2, 0.2],
        [0.13, 0.34],
        [0.14, 0.38],
        [0.06, 0.5],
        [0.012, 0.72],
        [0, 0.73]
      ],
      [st.roof, shade(st.roof, 1.1), st.roof, st.trim, st.roof, shade(st.roof, 1.1), C.gold],
      8,
      Math.PI / 8
    )
  )
  s.ico(t, TOP + 2.2, z, 0.035, C.gold, {seed: 2})
  s.look({neon: 0.75, season: 'czysty'})
  write(s, 0, -0.5, TOP + 0.62, z + 0.42, 'DWORZEC', 0.11, '#ffcf6a', {fit: 0.94, bold: 1.3})
  s.look()
  K.canopy(w, -2.3, 1.2, 1.0, '#5f7a86', {back: 0.96})
  for (const x of [-1.7, -0.4, 0.8]) K.wisi(w, x, 0.91, 0.6, 0.54, 1.05)
  // Bar z ogródkiem na końcu peronu
  set(w, K.snack(), 2.16, 1.36)
  for (const [x, zz, c] of [
    [2.14, 0.92, '#d8433a'],
    [1.66, 0.96, '#2f7f9a']
  ] as const)
    K.stolik(s, x, TOP, zz, c)
  w.lamps.push({x: 2.16, z: 1.0, r: 1.5, color: '#ffb765', power: 1.1})
  for (const x of [-2.0, -1.1, 0.2]) set(w, K.seat(), x, 0.86)
  set(w, K.tickets(), -1.5, 1.0)
  set(w, K.vending(), -0.02, 1.02)
  set(w, K.bin(), -0.7, 0.86)
  set(w, K.luggage(), 0.56, 0.86)
  K.lampAt(w, K.oldLamp(), 1.3, 0.8)
  // Od ulicy: schody, klomby i drzewka
  K.schody(s, -0.5, 1.98, 1.0)
  for (const x of [-2.2, -1.5, 0.5, 1.15, 2.1]) K.drzewko(s, x, K.NISKO, 2.28, 0.72, Math.round(x * 10) & 7)
  for (const x of [-1.86, 0.82, 1.62]) {
    s.look({season: 'odsniezany'}).bevel(x, K.NISKO, 2.28, 0.32, 0.07, 0.2, '#d8d0c1', {r: 0.02, top: '#5a4030'}).look()
    K.flowers(s, x, 2.28, 0.26, 0.14, K.NISKO + 0.085, w.random)
  }
  w.lamps.push({x: -0.5, z: 2.4, r: 2.2, color: '#ffce86', power: 1}, {x: 1.4, z: 2.35, r: 1.6, color: '#ffce86', power: 0.8})
  K.birds(w, 7, 4.4)
}

/** Drewniany zdrój: kamienny cokół, weranda na całą szerokość i dachy tak strome, że śnieg spada z nich do wtorku */
function zdrojowy(w: K.Work): void {
  const {s, v} = w
  const [log, dark, dach] = (
    [
      ['#b98350', '#7a4a2c', '#5b4038'],
      ['#c79a62', '#6f4a2c', '#3f5a4e'],
      ['#a9713f', '#5f3a26', '#6b3a34'],
      ['#c08a55', '#6a4630', '#4a5568']
    ] as const
  )[v]!
  K.apron(w, 4.96, 1.98, K.STONE)
  K.plac(w, 4.96, 1.98, 2.48, K.STONE)
  const z = 1.5
  const korpus = (x: number, wide: number, h: number, d: number): void => {
    s.look({season: 'odsniezany'})
    s.box(x, TOP, z, wide + 0.03, 0.12, d + 0.03, '#9a93a0')
    for (let i = 0; i < Math.round(wide / 0.13); i++)
      for (const k of [-1, 1])
        decal(
          s,
          k > 0 ? 0 : 2,
          x - wide / 2 + 0.065 + i * 0.13,
          TOP + 0.03 + (i % 2) * 0.05,
          z + (k * (d + 0.03)) / 2,
          0.11,
          0.045,
          i % 3 ? '#aba4b0' : '#86808e',
          0,
          0.003
        )
    s.box(x, TOP + 0.12, z, wide, h - 0.12, d, log)
    // Płazy i mchy, czyli bele jedna na drugiej
    for (let i = 0; i < Math.floor((h - 0.14) / 0.09); i++)
      s.box(x, TOP + 0.19 + i * 0.09, z, wide + 0.012, 0.014, d + 0.012, i % 2 ? shade(log, 0.72) : '#e8d7ae', {bottom: true})
    for (const kx of [-1, 1])
      for (const kz of [-1, 1])
        for (let i = 0; i < Math.floor((h - 0.14) / 0.09); i++)
          if (i % 2) s.box(x + kx * (wide / 2 + 0.02), TOP + 0.13 + i * 0.09, z + kz * (d / 2 - 0.02), 0.05, 0.05, 0.05, dark)
  }
  const okno = (side: 0 | 1 | 2 | 3, x: number, y: number, zz: number, ww = 0.15, h = 0.24): void => {
    K.pane(s, side, x, y, zz, ww, h, '#fbf3df')
    if (side & 1) return
    for (const k of [-1, 1])
      decal(s, side, x + k * (ww / 2 + 0.055), y + h / 2, zz, 0.06, h + 0.03, ['#3f7f5e', '#a4493a', '#2f6f8f', '#b0663f'][v]!, 0, 0.01)
  }
  /** Szczyt od strony `side` z promieniami słońca i śparogami */
  const szczyt = (x: number, y: number, zz: number, wide: number, h: number, k: 1 | -1): void => {
    for (let i = 1; i < 7; i++) {
      const a = (i / 7) * Math.PI
      beam(s, [x, y + 0.02, zz], [x + Math.cos(a) * wide * 0.2, y + 0.02 + Math.sin(a) * h * 0.62, zz], 0.012, 0.018, '#e8c27a')
    }
    s.barrel(x, y + 0.03, zz, 0.035, 0.02, '#e8c27a', {along: 'z', sides: 8})
    for (const m of [-1, 1]) {
      beam(s, [x + m * (wide / 2 + 0.07), y - 0.09, zz + k * 0.05], [x - m * 0.05, y + h + 0.07, zz + k * 0.05], 0.03, 0.045, dark, {
        caps: true
      })
      s.ico(x - m * 0.055, y + h + 0.08, zz + k * 0.05, 0.024, dark, {seed: 1})
    }
  }
  // Dom zdrojowy: środek wyższy, z balkonem
  korpus(-0.5, 1.5, 0.98, 0.62)
  roof(s.look({season: 'zwykly'}), -0.5, TOP + 0.96, z, 1.74, 0.72, 0.82, dach, {along: 'x', wall: log})
  for (let i = 0; i < 4; i++)
    for (const k of [-1, 1])
      beam(
        s,
        [-1.37, TOP + 1.05 + i * 0.16, z + k * (0.41 - i * 0.091 + 0.012)],
        [0.37, TOP + 1.05 + i * 0.16, z + k * (0.41 - i * 0.091 + 0.012)],
        0.02,
        0.014,
        shade(dach, i % 2 ? 1.18 : 0.82)
      )
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1] as const) {
    const zz = z + k * 0.31
    const side = k > 0 ? 0 : 2
    // Wystawka z balkonem i sercami
    s.box(-0.5, TOP + 0.5, zz + k * 0.03, 0.62, 0.62, 0.06, log)
    roof(s.look({season: 'zwykly'}), -0.5, TOP + 1.12, zz - k * 0.08, 0.8, 0.5, 0.38, dach, {along: 'z', wall: shade(log, 1.12)})
    s.look({season: 'odsniezany'})
    szczyt(-0.5, TOP + 1.14, zz + k * 0.112, 0.7, 0.44, k)
    okno(side, -0.5, TOP + 0.68, zz + k * 0.06, 0.2, 0.3)
    s.box(-0.5, TOP + 0.56, zz + k * 0.12, 0.72, 0.025, 0.14, dark, {bottom: true}).box(
      -0.5,
      TOP + 0.71,
      zz + k * 0.18,
      0.74,
      0.022,
      0.025,
      dark,
      {bottom: true}
    )
    for (let i = 0; i < 9; i++)
      s.box(-0.82 + i * 0.08, TOP + 0.58, zz + k * 0.18, 0.045, 0.13, 0.012, i % 2 ? '#d9b278' : '#e8c890', {bottom: true})
    K.door(s, side, -0.5, TOP, zz, 0.22, 0.44, {...st0, door: dark}, true)
    for (const x of [-1.05, -0.82, -0.18, 0.05]) okno(side, x, TOP + 0.2, zz, 0.11)
    for (const x of [-1.08, 0.08]) okno(side, x, TOP + 0.62, zz, 0.13, 0.2)
  }
  // Pijalnia: ośmiokątna, z latarnią na dachu
  const p = 1.42
  s.cylinder(p, TOP, z, 0.44, 0.1, '#9a93a0', {sides: 8, turn: Math.PI / 8})
  for (let i = 0; i < 8; i++) {
    const [a, b] = [((i + 0.5) / 8) * Math.PI * 2, ((i + 1.5) / 8) * Math.PI * 2]
    const at = (t: number, r: number, h: number): Vec => [p + Math.cos(t) * r, TOP + h, z - Math.sin(t) * r]
    s.as({gloss: 0.8}, q =>
      q.quad(at(a, 0.38, 0.28), at(b, 0.38, 0.28), at(b, 0.38, 0.62), at(a, 0.38, 0.62), i % 2 ? '#8fc0d2' : '#a3d0de', 1)
    )
    s.quad(at(a, 0.385, 0.1), at(b, 0.385, 0.1), at(b, 0.385, 0.28), at(a, 0.385, 0.28), i % 2 ? log : shade(log, 1.1))
    s.quad(at(a, 0.385, 0.62), at(b, 0.385, 0.62), at(b, 0.385, 0.72), at(a, 0.385, 0.72), '#e8c27a')
    beam(s, at(a, 0.39, 0.1), at(a, 0.39, 0.72), 0.035, 0.035, dark)
    K.plat(
      s.look({season: 'zwykly'}),
      at(a, 0.52, 0.7),
      at(b, 0.52, 0.7),
      at(b, 0.16, 1.06),
      at(a, 0.16, 1.06),
      i % 2 ? dach : shade(dach, 1.12)
    )
    s.as({neon: 0.7, season: 'czysty'}, q => q.quad(at(a, 0.13, 1.05), at(b, 0.13, 1.05), at(b, 0.13, 1.2), at(a, 0.13, 1.2), '#ffe2a3'))
    s.tri(at(a, 0.2, 1.19), at(b, 0.2, 1.19), [p, TOP + 1.42, z], dach).look({season: 'odsniezany'})
  }
  s.ico(p, TOP + 1.44, z, 0.03, C.gold, {seed: 1})
  s.look({neon: 0.6, season: 'czysty'})
  for (const side of [0, 2] as const)
    write(s, side, p, TOP + 0.67, z + (side ? -0.37 : 0.37), 'WODA', 0.07, '#fff6de', {fit: 0.26, bold: 1.3, lift: 0.01})
  s.look({season: 'odsniezany'})
  // Weranda łączy jedno z drugim
  for (let i = 0; i < 9; i++) {
    const x = -2.3 + i * 0.31
    if (i === 8) break
    s.box(x, TOP, 0.98, 0.03, 0.56, 0.03, dark)
    for (const k of [-1, 1]) beam(s, [x, TOP + 0.44, 0.98], [x + k * 0.09, TOP + 0.55, 0.98], 0.02, 0.02, dark)
  }
  s.look({season: 'zwykly'})
  for (const [x0, x1, back, up] of [
    [-2.4, -1.24, 1.2, 0.68],
    [-1.24, 0.05, 1.2, 0.68]
  ] as const)
    K.plat(
      s,
      [x0, TOP + up, back],
      [x1, TOP + up, back],
      [x1, TOP + 0.56, 0.9],
      [x0, TOP + 0.56, 0.9],
      shade(dach, x0 < -2 ? 1.1 : 1.2),
      '#d9b278'
    )
  s.look({season: 'odsniezany'})
  korpus(-1.86, 1.0, 0.62, 0.5)
  roof(s.look({season: 'zwykly'}), -1.84, TOP + 0.6, z, 1.18, 0.46, 0.68, shade(dach, 1.08), {along: 'x', wall: log})
  s.look({season: 'odsniezany'})
  for (const side of [0, 2] as const) for (const x of [-2.2, -1.9, -1.6]) okno(side, x, TOP + 0.2, z + (side ? -0.25 : 0.25), 0.12)
  okno(3, -2.36, TOP + 0.22, z, 0.14)
  K.chimney(s, -0.05, TOP + 1.35, z + 0.1, 0.34)
  K.chimney(s, -1.6, TOP + 0.86, z - 0.08, 0.28)
  // Kuracjusze: leżaki i kubek z dzióbkiem wielkości wiadra
  for (const [x, c] of [
    [0.62, '#d8433a'],
    [0.86, '#3f86c4']
  ] as const) {
    beam(s, [x, TOP + 0.06, 0.86], [x, TOP + 0.08, 1.04], 0.12, 0.01, c)
    beam(s, [x, TOP + 0.08, 1.04], [x, TOP + 0.24, 1.14], 0.12, 0.01, c)
    for (const k of [-0.065, 0.065]) stick(s, [x + k, TOP, 0.86], [x + k, TOP + 0.24, 1.14], 0.007, '#b07a42')
  }
  s.cylinder(2.1, TOP, 1.4, 0.13, 0.12, '#d8d0c1', {sides: 8})
  s.as({gloss: 0.7}, q => q.cylinder(2.1, TOP + 0.12, 1.4, 0.1, 0.24, '#fbf8ee', {r2: 0.12, sides: 9, top: '#7fc4d6'}))
  s.tube(
    [
      [2.2, TOP + 0.18, 1.4],
      [2.3, TOP + 0.26, 1.4],
      [2.3, TOP + 0.38, 1.4]
    ],
    0.018,
    '#3f86c4',
    {sides: 5}
  )
  for (let i = 0; i < 3; i++) s.ico(2.06 + i * 0.03, TOP + 0.42 + i * 0.07, 1.39 + i * 0.012, 0.028 + i * 0.008, '#eef7fa', {seed: i})
  s.look()
  K.posted(w, 0.98, TOP + 0.5, 0.82, 0.54, 0.13)
  K.wisi(w, -1.8, TOP + 0.44, 0.93, 0.5, TOP + 0.56, 0.11)
  for (const x of [-1.4, -0.86, -0.12]) set(w, K.seat(), x, 0.86)
  set(w, K.timetable(), 1.86, 0.98)
  set(w, K.luggage(), 0.34, 0.86)
  for (const x of [-2.36, 0.24, 1.3, 2.36]) K.lampAt(w, K.oldLamp(), x, 0.86)
  // Park zdrojowy
  K.schody(s, -0.5, 1.98, 0.6)
  for (const x of [-2.2, -1.6, 0.3, 1.0, 2.2]) K.drzewko(s, x, K.NISKO, 2.27, 0.8, Math.round(x * 10) & 7)
  for (const x of [-1.9, 0.65, 1.6]) K.flowers(s, x, 2.28, 0.34, 0.2, K.NISKO + 0.02, w.random)
  w.lamps.push(
    {x: -0.5, z: 0.9, r: 1.8, color: '#ffce86', power: 0.9},
    {x: p, z: 0.95, r: 1.6, color: '#ffe3b0', power: 1},
    {x: -0.5, z: 2.4, r: 2, color: '#ffce86', power: 0.9}
  )
  K.birds(w, 6, 4.4)
}
const st0 = {wall: '#b98350', trim: '#fbf3df', roof: '#5b4038', door: '#7a4a2c'}

/** Szklany pawilon z betonową łupiną: pod spodem schody, ciepło i przeciąg */
function pawilon(w: K.Work, c: string, k: 1 | -1): void {
  const {s} = w
  const [half, deep, z] = [0.78, 0.34, 1.1]
  s.look({season: 'odsniezany'})
  s.box(0, TOP, z, half * 2, 0.06, deep * 2, '#8d8f98')
  for (const side of [0, 2] as const)
    for (let i = 0; i < 6; i++) {
      const x = -half + (half * 2 * (i + 0.5)) / 6
      s.as({gloss: 1}, q =>
        decal(q, side, x, TOP + 0.31, z + (side ? -deep : deep), (half * 2) / 6, 0.5, i % 2 ? '#8fc0d2' : '#a9d6e2', 1, 0)
      )
    }
  s.as({gloss: 1}, q => decal(q, k > 0 ? 1 : 3, k * half, TOP + 0.31, z, deep * 2, 0.5, '#98c6d6', 1, 0))
  // Schody w głąb
  for (let i = 0; i < 6; i++)
    flat(s, k * (-half + 0.1 + i * 0.13), TOP + 0.064 - i * 0.0005, z, 0.11, deep * 1.7, shade('#a9a59d', 1 - i * 0.12))
  for (const kz of [-1, 0, 1])
    beam(s, [-k * half, TOP + 0.24, z + kz * deep * 0.86], [k * 0.1, TOP + 0.12, z + kz * deep * 0.86], 0.02, 0.02, '#c9a24a')
  // Łupina z trzech fałd: Warszawa, rok 1963
  for (let i = 0; i < 6; i++) {
    const [a, b] = [-half - 0.12 + ((half + 0.12) * 2 * i) / 6, -half - 0.12 + ((half + 0.12) * 2 * (i + 1)) / 6]
    const [ya, yb] = i % 2 ? [1.04, 0.74] : [0.74, 1.04]
    const [f, n] = [z + deep + 0.04, z - deep - 0.04]
    K.plat(
      s.look({season: 'zwykly'}),
      [a, ya, f],
      [b, yb, f],
      [b, yb + 0.06, n],
      [a, ya + 0.06, n],
      i % 2 ? '#e3ddd0' : '#d3ccbe',
      '#b3ab9d'
    )
    s.look({season: 'odsniezany'})
    beam(s, [a, ya + 0.01, f], [b, yb + 0.01, f], 0.02, 0.04, '#f3efe4', {caps: true})
    beam(s, [a, ya + 0.07, n], [b, yb + 0.07, n], 0.02, 0.04, c, {caps: true})
    if (i % 2)
      s.as({gloss: 1}, q =>
        q
          .tri([a, ya, z + deep], [a - 0.3, 0.74, z + deep], [b, yb, z + deep], '#8fc0d2', 1)
          .tri([a - 0.3, 0.74, z - deep], [a, ya + 0.04, z - deep], [b, yb, z - deep], '#8fc0d2', 1)
      )
  }
  s.look()
  w.lamps.push({x: -k * 0.7, z: 0.7, r: 1.7, color: '#dff3ff', power: 1})
}

/** Dworzec pod ziemią: na górze widać dwa pawilony, wieżę wentylacji i dużo świateł w podłodze */
function podziemny(w: K.Work): void {
  const {s, v} = w
  const c = ['#d8433a', '#2f7f9a', '#e0912e', '#3f9a6a'][v]!
  K.apron(w, 6.96, 1.48, K.PAVING)
  K.wstaw(w, -2.1, 0, 0, 1, m => pawilon(m, c, 1))
  K.wstaw(w, 2.1, 0, 0, 1, m => pawilon(m, c, -1))
  // Czerpnia powietrza, z której wieje zawsze pod górę
  s.look({season: 'odsniezany'})
  s.cylinder(0.72, TOP, 1.16, 0.2, 0.85, '#d3ccbe', {r2: 0.16, sides: 10, top: '#4d5566'})
  for (let i = 0; i < 6; i++)
    s.cylinder(0.72, TOP + 0.5 + i * 0.055, 1.16, 0.185 - i * 0.002, 0.018, i % 2 ? '#8d97a5' : '#4d5566', {sides: 10})
  s.cylinder(0.72, TOP + 0.85, 1.16, 0.24, 0.05, c, {r2: 0.2, sides: 10})
  // Świetliki: z dołu widać buty
  for (let i = 0; i < 7; i++) {
    const x = -0.84 + i * 0.17
    s.as({neon: 0.6, season: 'czysty', gloss: 0.6}, q => q.cylinder(x, TOP, 1.3, 0.06, 0.012, i % 2 ? '#ffe9b0' : '#bfe6f2', {sides: 8}))
    s.cylinder(x, TOP, 1.3, 0.072, 0.008, '#8d97a5', {sides: 8})
  }
  // Totem ze strzałką w dół
  s.look({season: 'odsniezany'}).box(-0.5, TOP, 1.05, 0.09, 1.16, 0.06, '#39424e')
  s.bevel(-0.5, TOP + 0.86, 1.05, 0.34, 0.34, 0.09, c, {r: 0.03, bottom: true})
  for (const side of [0, 2] as const) {
    const zz = 1.05 + (side ? -0.045 : 0.045)
    s.as({neon: 1, season: 'czysty'}, q => {
      decal(q, side, -0.5, TOP + 1.07, zz, 0.05, 0.17, '#fffaf0', 0, 0.004)
      const at = K.onWall(side, -0.5, TOP + 0.91, zz, 0.004)
      q.tri(at(0, 0), at(0.09, 0.1), at(-0.09, 0.1), '#fffaf0')
    })
  }
  s.look()
  K.posted(w, 0.1, TOP + 0.5, 0.96, 0.62, 0.14)
  set(w, K.seat(), -0.96, 1.02)
  set(w, K.seat(), 0.18, 1.14)
  set(w, K.tickets(), 1.14, 1.2)
  set(w, K.bin(), 0.42, 0.9)
  set(w, K.planter(), -3.22, 1.2)
  set(w, K.planter(), 3.22, 1.2)
  for (const x of [-3.36, -0.9, 1.0, 3.36]) K.lampAt(w, K.newLamp(), x, 0.86)
  K.birds(w, 6, 6.4)
}

/** Fontanna z kaczką, bo na konia zabrakło */
function fontanna(s: Shape, x: number, z: number): void {
  const y = K.NISKO
  s.look({season: 'odsniezany'})
  s.lathe(
    x,
    y,
    z,
    [
      [0.44, 0],
      [0.46, 0.09],
      [0.4, 0.1],
      [0.38, 0.05]
    ],
    ['#cbc2b2', '#e2dccf', '#b9b0a1'],
    12
  )
  s.as({gloss: 0.95, season: 'czysty'}, q => disc(q, x, y + 0.06, z, 0.385, '#5fb4cf', 12))
  s.cylinder(x, y + 0.04, z, 0.07, 0.2, '#d8d0c1', {r2: 0.05, sides: 8}).lathe(
    x,
    y + 0.24,
    z,
    [
      [0.04, 0],
      [0.2, 0.05],
      [0.18, 0.06],
      [0, 0.04]
    ],
    ['#cbc2b2', '#e2dccf', '#8fd0e2'],
    10
  )
  s.look({season: 'czysty', gloss: 0.6})
  s.ico(x, y + 0.35, z, 0.075, [C.gold, '#f0c04e'], {seed: 2, squash: 0.8}).ico(x - 0.05, y + 0.44, z, 0.045, C.gold, {seed: 3})
  s.tri([x - 0.09, y + 0.45, z - 0.02], [x - 0.09, y + 0.45, z + 0.02], [x - 0.13, y + 0.435, z], '#e8653a').tri(
    [x - 0.09, y + 0.45, z + 0.02],
    [x - 0.09, y + 0.45, z - 0.02],
    [x - 0.13, y + 0.435, z],
    '#e8653a'
  )
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    s.tube(
      [
        [x + dx * 0.17, y + 0.3, z + dz * 0.17],
        [x + dx * 0.24, y + 0.33, z + dz * 0.24],
        [x + dx * 0.31, y + 0.07, z + dz * 0.31]
      ],
      0.008,
      '#dff3f8',
      {sides: 3}
    )
  }
  s.look()
}

/** Taksówka, która stoi tu od rana i nie jedzie tak blisko */
function taksowka(s: Shape, x: number, z: number, turn: number): void {
  const t = new Shape().look({season: 'odsniezany', gloss: 0.6})
  t.bevel(0, 0.035, 0, 0.5, 0.1, 0.23, '#f2b233', {r: 0.03, bottom: true}).bevel(-0.02, 0.125, 0, 0.28, 0.09, 0.2, '#35506b', {
    r: 0.03,
    top: '#f2b233'
  })
  for (const kx of [-0.15, 0.15])
    for (const kz of [-0.1, 0.1]) t.barrel(kx, 0.045, kz, 0.045, 0.04, '#26262e', {along: 'z', sides: 8, cap: '#8d97a5'})
  for (let i = 0; i < 6; i++)
    for (const side of [0, 2] as const)
      decal(t, side, -0.125 + i * 0.05, 0.085, side ? -0.115 : 0.115, 0.025, 0.025, i % 2 ? '#26262e' : '#fbf8ee', 0, 0.003)
  t.as({neon: 1}, q => q.box(-0.02, 0.215, 0, 0.09, 0.03, 0.04, '#fff2c8'))
  s.add(t.look(), x, K.NISKO, z, turn)
}

/** Główny: hala z łukiem, wieża, arkady aż po horyzont i plac, na którym wszyscy się umawiają */
function glowny(w: K.Work): void {
  const {s, v} = w
  const st = STYLES[(v + 3) % 4]!
  K.apron(w, 8.96, 2.26, K.GRANITE)
  K.plac(w, 8.96, 2.26, 3.48, K.GRANITE)
  const z = 1.68
  K.wstaw(w, 0, TOP, z, 1.72, halaGlowna)
  K.wstaw(w, -1.38, TOP, z, 1.5, wieza)
  for (const x of [1.58, 2.8, -2.34, -3.56]) K.wstaw(w, x, TOP, z, 1.42, arkady)
  // Narożny pawilon z kopułką i kawiarnią
  for (const [x, wide] of [[3.88, 0.94]] as const) {
    K.block(s, x, z, TOP, wide, 1.24, 0.92, st)
    s.box(x, TOP + 0.62, z, wide + 0.03, 0.03, 0.95, st.trim, {bottom: true})
    for (const side of [0, 1, 2] as const)
      for (const a of [-0.24, 0.24]) {
        const px = side === 1 ? x + wide / 2 : x + a
        const pz = side === 1 ? z + a : z + (side ? -0.46 : 0.46)
        K.pane(s, side, px, TOP + 0.12, pz, 0.24, 0.42, st.trim, {arch: true, bars: 2})
        K.pane(s, side, px, TOP + 0.74, pz, 0.15, 0.32, st.trim, {arch: true})
      }
    s.box(x, TOP + 1.24, z, wide + 0.06, 0.05, 0.98, st.trim, {bottom: true})
    s.as({gloss: 0.3}, q =>
      q.lathe(
        x,
        TOP + 1.29,
        z,
        [
          [0.44, 0],
          [0.42, 0.14],
          [0.3, 0.32],
          [0.1, 0.42],
          [0.1, 0.5],
          [0.02, 0.62],
          [0, 0.63]
        ],
        [MIEDZ, shade(MIEDZ, 1.1), MIEDZ, st.trim, MIEDZ, C.gold],
        8,
        Math.PI / 8
      )
    )
  }
  const top = TOP + (0.72 + 0.56 * 0.82) * 1.72
  K.neon(w, 0, top + 0.24, z, 'DWORZEC GŁÓWNY', 0.24, 1.9, '#ff5a48')
  for (const k of [-1, 1]) K.flagShape(s, k * 0.86, TOP + 1.7, z + 0.5, 0.5)
  K.canopy(w, -4.3, 4.3, 1.04, '#5f7a86', {back: 1.02})
  for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) K.wisi(w, x, 0.94, 0.6, 0.64, 1.09, 0.14)
  for (const x of [-3.8, -2.6, -2.0, 0.9, 2.2, 3.0]) set(w, K.seat(), x, 0.86)
  for (const x of [-4.1, 0.55]) set(w, K.vending(), x, 1.06)
  for (const x of [-3.0, 2.6]) set(w, K.tickets(), x, 1.12)
  for (const x of [-2.3, 1.3, 3.7]) set(w, K.bin(), x, 0.86)
  for (const x of [-0.6, 1.9]) set(w, K.luggage(), x, 0.86)
  // Plac: fontanna, drzewka, taksówki i ogródek kawiarni
  K.schody(s, 0, 2.26, 1.5)
  fontanna(s, 0, 2.98)
  for (const x of [-3.9, -3.1, -2.3, -1.5, 1.3, 2.1]) K.drzewko(s, x, K.NISKO, 2.62, 0.86, Math.round(x * 10) & 7)
  for (const x of [-1.0, 0.95]) {
    s.look({season: 'odsniezany'}).bevel(x, K.NISKO, 2.98, 0.5, 0.08, 0.3, '#d8d0c1', {r: 0.02, top: '#5a4030'}).look()
    K.flowers(s, x, 2.98, 0.42, 0.22, K.NISKO + 0.09, w.random)
  }
  for (const [i, x] of [-3.7, -3.05, -2.4].entries()) taksowka(s, x, 3.22, i === 1 ? 0.06 : 0)
  for (const [x, zz, c] of [
    [3.0, 2.72, '#d8433a'],
    [3.5, 2.9, '#2f7f9a'],
    [4.0, 2.7, '#d8433a'],
    [3.05, 3.2, '#2f7f9a'],
    [4.02, 3.2, '#e0a92e']
  ] as const)
    K.stolik(s, x, K.NISKO, zz, c)
  w.lamps.push(
    {x: 0, z: 2.5, r: 3, color: '#ffce86', power: 1.3},
    {x: -2.9, z: 2.6, r: 2.4, color: '#ffce86', power: 0.9},
    {x: 2.2, z: 2.6, r: 2.2, color: '#ffce86', power: 0.9},
    {x: 3.7, z: 2.8, r: 1.8, color: '#ffb765', power: 1.1}
  )
  K.birds(w, 12, 8.4)
}

/** Centralny: szklana skrzynia pod wygiętym dachem, neony w podziemiach i niebo nad parkingiem */
function centralny(w: K.Work): void {
  const {s, v} = w
  K.apron(w, 10.96, 2.72, K.GRANITE)
  K.plac(w, 10.96, 2.72, 3.48, K.PAVING)
  const z = 1.86
  const [half, deep, h] = [2.9, 0.72, 1.5]
  s.look({season: 'odsniezany'})
  s.box(0, TOP, z, half * 2 + 0.1, 0.07, deep * 2 + 0.1, '#5a5f6b')
  // Szklane ściany z pionowymi żebrami; nocą świeci cała hala
  const n = 26
  for (const side of [0, 2] as const)
    for (let i = 0; i < n; i++) {
      const x = -half + (half * 2 * (i + 0.5)) / n
      const zz = z + (side ? -deep : deep)
      const way = Math.abs(x) < 0.9
      s.as({gloss: 1}, q => {
        decal(q, side, x, TOP + 0.3, zz, (half * 2) / n, 0.44, way ? '#ffdf9c' : '#7fb3c6', 1, 0)
        decal(q, side, x, TOP + 1.03, zz, (half * 2) / n, 0.98, (i + (side >> 1)) % 3 ? '#8fc0d2' : '#a9d6e2', 1, 0)
      })
      s.box(x - half / n, TOP + 0.07, zz, 0.022, h - 0.07, 0.05, '#c9ced6')
    }
  for (const side of [1, 3] as const)
    for (let i = 0; i < 6; i++) {
      const zz = z - deep + (deep * 2 * (i + 0.5)) / 6
      s.as({gloss: 1}, q =>
        decal(q, side, side === 1 ? half : -half, TOP + 0.76, zz, (deep * 2) / 6 - 0.02, 1.36, i % 2 ? '#8fc0d2' : '#a9d6e2', 1, 0)
      )
    }
  s.box(0, TOP + 0.53, z, half * 2 + 0.08, 0.05, deep * 2 + 0.08, '#c9ced6', {bottom: true})
  // Dach: gruby, ciemny i podwinięty jak rant czapki
  const profil = [
    [0.02, 0],
    [0.24, 0.1],
    [0.36, 0.26],
    [0.4, 0.44]
  ] as const
  const ring = (out: number, y: number): Vec[] => [
    [-half - out, TOP + h + y, z + deep + out],
    [half + out, TOP + h + y, z + deep + out],
    [half + out, TOP + h + y, z - deep - out],
    [-half - out, TOP + h + y, z - deep - out]
  ]
  for (let k = 0; k < 3; k++) {
    const [a, b] = [ring(profil[k]![0], profil[k]![1]), ring(profil[k + 1]![0], profil[k + 1]![1])]
    for (let i = 0; i < 4; i++) s.quad(a[i]!, a[(i + 1) % 4]!, b[(i + 1) % 4]!, b[i]!, ['#6d7684', '#7d8796', '#8d97a5'][k]!)
  }
  for (let i = 0; i < 36; i++)
    for (const k of [-1, 1]) {
      const x = -half + (half * 2 * (i + 0.5)) / 36
      beam(s, [x, TOP + h + 0.1, z + k * (deep + 0.245)], [x, TOP + h + 0.44, z + k * (deep + 0.405)], 0.016, 0.02, '#5a6270')
    }
  const [dachX, dachZ] = [half * 2 + 0.8, deep * 2 + 0.8]
  s.look({season: 'zwykly'}).box(0, TOP + h + 0.42, z, dachX, 0.05, dachZ, '#9aa3b0', {top: '#8a8f99'})
  s.look({season: 'odsniezany'})
  for (const x of [-2.1, -1.0, 1.0, 2.1]) {
    s.box(x, TOP + h + 0.47, z, 0.46, 0.08, 0.7, '#c9ced6')
    s.as({gloss: 0.9}, q => flat(q, x, TOP + h + 0.552, z, 0.38, 0.6, '#8fc0d2', 1))
  }
  for (const [x, zz] of [
    [-1.55, 1.5],
    [1.55, 2.2],
    [0, 1.45]
  ] as const)
    s.box(x, TOP + h + 0.47, zz, 0.2, 0.14, 0.2, '#b9b3a8').cylinder(x, TOP + h + 0.61, zz, 0.07, 0.03, '#4d5566', {sides: 8})
  K.neon(w, 0, TOP + h + 0.74, z + 0.5, 'CENTRALNY', 0.3, 2.6, ['#ff5a48', '#5fe0c8', '#ffb13d', '#8fb8ff'][v]!)
  // Boczne pasaże ze sklepami, w których kupuje się rzeczy zapomniane w domu
  const SKLEPY = ['KEBAB', 'KAPCIE', 'KLUCZE', 'KSERO', 'LODY', 'SZALIKI'] as const
  for (const k of [-1, 1]) {
    s.look({season: 'odsniezany'}).box(k * 4.0, TOP, z, 1.96, 0.62, 1.2, '#b9b3a8')
    s.look({season: 'zwykly'})
      .box(k * 4.0, TOP + 0.62, z, 2.08, 0.07, 1.34, '#6d7684', {bottom: true, top: '#8a8f99'})
      .look()
    for (let i = 0; i < 3; i++) {
      const x = k * 4.0 - 0.64 + i * 0.64
      const text = SKLEPY[(i + (k > 0 ? 3 : 0) + v) % 6]!
      for (const side of [0, 2] as const) {
        const zz = z + (side ? -0.6 : 0.6)
        decal(s, side, x, TOP + 0.24, zz, 0.58, 0.44, '#39424e', 0, 0.003)
        s.as({gloss: 0.6}, q => decal(q, side, x, TOP + 0.23, zz, 0.53, 0.38, ['#ffd9a0', '#ffe6c0', '#ffcf9a'][i]!, 1, 0.006))
        decal(s, side, x + 0.14, TOP + 0.2, zz, 0.012, 0.36, '#39424e', 0, 0.01)
        s.as({neon: 1, season: 'czysty'}, q =>
          write(q, side, x, TOP + 0.53, zz, text, 0.09, ['#ff7a5a', '#7fe0c8', '#ffd25a'][(i + (side >> 1)) % 3]!, {
            fit: 0.5,
            bold: 1.35,
            lift: 0.008
          })
        )
      }
    }
    s.box(k * 5.1, TOP, z, 0.24, 0.12, 1.1, '#d8d0c1', {top: '#5a4030'})
    K.flowers(s, k * 5.1, z, 0.18, 1.0, TOP + 0.13, w.random)
    w.lamps.push({x: k * 4, z: 0.95, r: 2, color: '#ffb765', power: 1.1}, {x: k * 4, z: 2.9, r: 2, color: '#ffb765', power: 1})
  }
  for (const x of [-4.2, 0, 4.2]) {
    K.canopy(w, x - 1.2, x + 1.2, 1.02, '#7d8796', {back: 1.02, modern: true})
    K.wisi(w, x, 0.94, 0.6, 0.66, 1.1, 0.14)
  }
  K.posted(w, -2.1, TOP + 0.56, 0.86, 0.66, 0.14)
  for (const x of [-4.8, -3.6, -0.6, 0.6, 3.6, 4.8]) set(w, K.seat(), x, 0.9)
  for (const x of [-1.5, 2.0]) set(w, K.vending(), x, 0.94)
  set(w, K.tickets(), 1.7, 0.94)
  for (const x of [-3.0, 1.45, 5.2]) set(w, K.bin(), x, 0.88)
  set(w, K.luggage(), -1.2, 0.86)
  for (const x of [-5.32, -2.8, 2.8, 5.32]) K.lampAt(w, K.newLamp(), x, 0.86)
  // Zegar cyfrowy, którego nie da się nastawić
  s.look({season: 'odsniezany'})
    .box(2.4, TOP, 0.92, 0.05, 0.9, 0.05, '#39424e')
    .bevel(2.4, TOP + 0.8, 0.92, 0.42, 0.18, 0.08, '#23262e', {r: 0.02, bottom: true})
  for (const side of [0, 2] as const)
    s.as({neon: 1, season: 'czysty'}, q =>
      write(q, side, 2.4, TOP + 0.89, 0.92 + (side ? -0.04 : 0.04), '88:88', 0.11, '#ff5a48', {fit: 0.36, bold: 1.4, lift: 0.004})
    )
  s.look()
  // Od miasta: taksówki, drzewka i rowery
  K.schody(s, 0, 2.72, 1.9)
  for (const x of [-4.8, -3.9, -1.5, 1.5, 3.9, 4.8]) K.drzewko(s, x, K.NISKO, 3.02, 0.84, Math.round(x * 10) & 7)
  for (const x of [-3.1, -2.4, 2.4, 3.1]) taksowka(s, x, 3.24, 0)
  for (const x of [-0.9, 0.9]) s.add(K.bikes(), x, K.NISKO, 3.2)
  w.lamps.push(
    {x: 0, z: 0.9, r: 2.6, color: '#fff0cc', power: 1.3},
    {x: 0, z: 3, r: 3, color: '#fff0cc', power: 1.3},
    {x: -2.2, z: 2.95, r: 2, color: '#fff0cc', power: 0.8},
    {x: 2.2, z: 2.95, r: 2, color: '#fff0cc', power: 0.8}
  )
  K.birds(w, 12, 10.4)
}

/** Białe żebra wyrastają za peronem i przechodzą nad torem, jakby dworzec miał zaraz odlecieć */
function skrzydla(w: K.Work): void {
  const {s} = w
  K.apron(w, 8.96, 2.48, ['#b9b6ae', '#efece4', '#e3dfd5', '#f5f2ea'])
  const bialy = '#f7f6f2'
  const ribs = 30
  const parts = 9
  /** Skrzydło: najwyższe pośrodku, a na końcach schodzi do dachu wagonu */
  const at = (i: number, k: number): Vec => {
    const u = (i / ribs) * 2 - 1
    const t = k / parts
    const lift = 0.95 + 0.75 * Math.cos((u * Math.PI) / 2) ** 1.5
    const z = 2.42 - t * 2.86
    return [u * 4.42, 0.2 + Math.sin(t * 2.28) ** 0.72 * lift * 1.12 + t * 0.34, z]
  }
  for (let i = 0; i < ribs; i++)
    for (let k = 1; k < parts; k++) {
      const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
      if (k < 3 && i % 3 === 1) continue
      s.as({gloss: 1, season: 'odsniezany'}, q => {
        const glass = (i + k) % 5 ? '#cfe6ee' : '#b9dbe6'
        q.quad(a, b, c, d, glass, 0.35).quad(d, c, b, a, shade(glass, 0.92), 0.35)
      })
    }
  s.look({season: 'odsniezany'})
  for (let i = 0; i <= ribs; i++)
    for (let k = 0; k < parts; k++) {
      const thick = 0.075 * (1 - (k / parts) * 0.62)
      const [p, q] = [at(i, k), at(i, k + 1)]
      beam(s, [p[0], p[1] + 0.012, p[2]], [q[0], q[1] + 0.012, q[2]], 0.026, thick, bialy, {caps: k === parts - 1})
    }
  for (const k of [3, 6, parts]) for (let i = 0; i < ribs; i++) stick(s, at(i, k), at(i + 1, k), k === parts ? 0.022 : 0.014, bialy)
  // Kręgosłup, na którym to wszystko wisi, i ukośne nogi
  s.box(0, TOP, 2.41, 8.9, 0.1, 0.12, '#e3dfd5')
  for (let i = 0; i <= ribs; i += 5) {
    const p = at(i, 5)
    const x = p[0]
    // Na końcach jedna noga wystarczy, druga wyszłaby poza peron
    for (const m of [-0.16, 0.16].filter(m => Math.abs(x + m) < 4.4))
      s.tube(
        [
          [x, TOP, 1.02],
          [x + m * 0.5, p[1] * 0.6, 1.0],
          [x + m, p[1], p[2]]
        ],
        0.035,
        bialy,
        {sides: 6, r2: 0.016}
      )
    s.cylinder(x, TOP, 1.02, 0.07, 0.03, '#d3cfc6', {sides: 8})
    s.as({neon: 1, season: 'czysty'}, q => q.cylinder(x, TOP + 0.03, 1.02, 0.05, 0.02, '#dff3ff', {sides: 8}))
    w.lamps.push({x, z: 0.8, r: 2.1, color: '#eaf6ff', power: 1})
  }
  // Szklana kasa jak kropla
  for (const [x, text] of [
    [-2.2, 'KASY'],
    [2.2, 'KAWA']
  ] as const) {
    s.as({gloss: 1}, q =>
      q.lathe(
        x,
        TOP,
        1.72,
        [
          [0.34, 0],
          [0.42, 0.16],
          [0.38, 0.38],
          [0.22, 0.52],
          [0, 0.57]
        ],
        ['#8fc0d2', '#a9d6e2', '#bfe3ec', '#d8eff5'],
        12
      )
    )
    s.cylinder(x, TOP, 1.72, 0.36, 0.05, bialy, {sides: 12}).cylinder(x, TOP + 0.25, 1.72, 0.43, 0.02, bialy, {sides: 12})
    s.as({neon: 1, season: 'czysty'}, q => write(q, 2, x, TOP + 0.36, 1.3, text, 0.1, '#ff7a5a', {fit: 0.36, bold: 1.3}))
    w.lamps.push({x, z: 1.2, r: 1.5, color: '#ffe3b0', power: 1})
  }
  // Ławki jak otoczaki
  for (const [i, x] of [-3.6, -3.0, -1.0, -0.4, 0.4, 1.0, 3.0, 3.6].entries())
    s.as({gloss: 0.4}, q => q.ico(x, TOP + 0.05, 1.3 + (i % 2) * 0.2, 0.15, ['#fbfaf6', '#efece4'], {seed: i, squash: 0.45}))
  s.look()
  for (const x of [-3.3, 0, 3.3]) K.posted(w, x, TOP + 0.52, 0.9, 0.7, 0.14)
  set(w, K.timetable(), -1.5, 1.1)
  set(w, K.tickets(), 1.5, 1.14)
  for (const x of [-0.8, 2.8]) set(w, K.bin(), x, 1.0)
  for (const x of [-1.6, 0, 1.6]) K.drzewko(s, x, TOP, 2.05, 0.8, Math.round(x * 5) & 7)
  // Ptasie jajo na cokole. Architekt mówi, że to symbol.
  s.look({season: 'odsniezany'}).cylinder(0, TOP, 1.5, 0.13, 0.14, '#e3dfd5', {sides: 10})
  s.as({gloss: 0.9}, q => q.ico(0, TOP + 0.29, 1.5, 0.12, [C.gold, '#f0c04e', '#d8a02a'], {detail: 1, squash: 1.35}))
  s.look()
  K.birds(w, 10, 8.4)
}

export const KOLEJ: Record<string, (w: K.Work) => void> = {
  'rail-1': naDziko,
  'rail-2': dawnyCeglany,
  'rail-3': dawnaStacyjka,
  'rail-4': dawnyMiejski,
  'rail-5': dawnyGlowny,
  'rail-zadanie': naMachniecie,
  'rail-wiata': zBlachy,
  'rail-rampa': rampa,
  'rail-mozaika': mozaika,
  'rail-dlugi': bezKonca,
  'rail-stacyjka': stacyjka,
  'rail-wyspa': wyspa,
  'rail-kladka': w => kladka(w),
  'rail-zegar': zZegarem,
  'rail-kurort': zdrojowy,
  'rail-podziemny': podziemny,
  'rail-glowny': glowny,
  'rail-centralny': centralny,
  'rail-skrzydla': skrzydla
}
