import {Shape, shade, type Vec} from '../kit.ts'
import {write} from './napisy.ts'
import * as K from './stations-czesci.ts'
import {beam, C, decal, stick} from './tools.ts'

/** Przystanki tramwajowe przy własnym torowisku. Te, które mieszczą się w samej ulicy, są w `przystanki-tram.ts`. */

const {TOP, LIVERY, set} = K
type Work = K.Work

// --- Sprzed katalogu: każdy na jednym polu ---

function slupek(w: Work): void {
  K.apron(w, 0.96, 0.98, K.PAVING, true)
  w.s.add(K.post(), 0.36, TOP, 0.83)
  set(w, K.seat(), -0.05, 0.86)
  set(w, K.bin(), 0.2, 0.86)
  set(w, K.tyre(), -0.36, 0.87)
  K.posted(w, -0.06, TOP + 0.43, 0.93, 0.36, 0.11, -0.07)
  w.lamps.push({x: 0.2, z: 0.7, r: 1.2, color: '#ffce86', power: 0.6})
  K.birds(w, 2, 0.8)
}

function szyba(w: Work, wide = 0.6): void {
  K.apron(w, 0.96, 1.2, K.PAVING)
  K.glassShelter(w, -0.1, 0.96, wide, LIVERY[w.v]!)
  w.s.add(K.post(), 0.39, TOP, 0.82)
  K.posted(w, -0.1, TOP + 0.68, 0.96, 0.5, 0.11)
}

function dawnaWiata(w: Work): void {
  szyba(w)
  set(w, K.bin(), 0.36, 1.08)
  K.birds(w, 2, 0.8)
}

function dawnyWezel(w: Work): void {
  szyba(w, 0.56)
  w.s.add(K.screen(), 0.27, TOP, 1.14, 0, 1.1)
  set(w, K.planter(), -0.3, 1.14)
  K.birds(w, 3, 0.8)
}

function dawneCentrum(w: Work): void {
  K.apron(w, 0.96, 1.36, K.PAVING)
  K.wave(w, -0.47, 0.47, 0.98, LIVERY[w.v]!, 1.5)
  set(w, K.seat(), -0.24, 0.96)
  w.s.add(K.screen(), 0.12, TOP, 0.94)
  set(w, K.vending(), 0.36, 1.08)
  set(w, K.timetable(), -0.2, 1.16)
  w.s.add(K.post(), 0.42, TOP, 0.8)
  K.wisi(w, -0.12, 0.86, 0.6, 0.46, 1.0)
  K.birds(w, 3, 0.8)
}

/** Szklana rotunda z zegarem i neonem */
function rotunda(w: Work, R: number, c: string, napis: string): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  s.cylinder(0, top, 0, R + 0.01, 0.06, '#8d8f98', {sides: 12})
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
    const at = (t: number, r: number, y: number): Vec => [Math.cos(t) * r, top + y, -Math.sin(t) * r]
    const wayIn = i === 2 || i === 3 || i === 8 || i === 9
    s.as({gloss: 1}, q =>
      q.quad(at(a, R, 0.06), at(b, R, 0.06), at(b, R, 0.74), at(a, R, 0.74), wayIn ? '#ffdf9c' : i % 2 ? '#8fc0d2' : '#a3d0de', 1)
    )
    beam(s, at(a, R + 0.005, 0.04), at(a, R + 0.005, 0.76), 0.022, 0.022, '#f3efe4')
    let [r0, y0] = [R + 0.03, 0.78]
    for (const [k, h] of [
      [0.86, 0.16],
      [0.56, 0.3],
      [0.18, 0.38]
    ] as const) {
      const [r1, y1] = [(R + 0.03) * k, 0.78 + h]
      s.as({gloss: 1}, q => q.quad(at(a, r0, y0), at(b, r0, y0), at(b, r1, y1), at(a, r1, y1), i % 2 ? '#8fc0d2' : '#a9d6e2', 0.7))
      stick(s, at(a, r0, y0), at(a, r1, y1), 0.008, '#f3efe4')
      r0 = r1
      y0 = y1
    }
  }
  s.cylinder(0, top + 0.73, 0, R + 0.06, 0.06, c, {sides: 12})
  s.cylinder(0, top + 1.14, 0, 0.08, 0.05, c, {sides: 8, r2: 0.05})
  K.neon(w, 0, top + 1.36, 0, napis, 0.13, Math.min(0.74, R * 2.2), '#5fe0c8')
  w.lamps.push({x: 0, z: -0.4, r: 1.8, color: '#ffe3b0', power: 1.1})
}

function dawnyDworzec(w: Work): void {
  K.apron(w, 0.96, 1.48, K.PAVING)
  K.wstaw(w, 0, 0, 1.1, 1, m => rotunda(m, 0.33, LIVERY[w.v]!, 'TRAMWAJE'))
  K.wisi(w, 0, 0.72, 0.68, 0.52, 0.9)
  set(w, K.bin(), 0.42, 0.84)
  w.s.add(K.post(), -0.42, TOP, 0.84)
  K.birds(w, 4, 0.8)
}

// --- Z katalogu ---

/** Betonowy grzyb: kapelusz trzyma się na jednej nodze i na wierze w normy z roku 1965 */
function grzybek(w: Work): void {
  const {s, v} = w
  const kapelusz = ['#d8432f', '#e0a24a', '#a8583f', '#4f8f7a'][v]!
  K.apron(w, 0.96, 1.42, K.PAVING)
  const z = 0.96
  s.look({season: 'odsniezany'})
  s.lathe(
    0,
    TOP,
    z,
    [
      [0.1, 0],
      [0.065, 0.12],
      [0.06, 0.5],
      [0.13, 0.66],
      [0.3, 0.74],
      [0.455, 0.72]
    ],
    ['#e8e1d3', '#ded6c6', '#e8e1d3', '#d3cabb', '#c4baa9'],
    12
  )
  s.look({season: 'zwykly'})
  s.lathe(
    0,
    TOP,
    z,
    [
      [0.465, 0.71],
      [0.47, 0.77],
      [0.4, 0.9],
      [0.24, 0.99],
      [0, 1.03]
    ],
    [shade(kapelusz, 0.8), kapelusz, shade(kapelusz, 1.08), shade(kapelusz, 1.14)],
    12
  )
  s.look({season: 'czysty'})
  for (const [a, r, y, k] of [
    [0.4, 0.33, 0.945, 0.062],
    [1.7, 0.3, 0.965, 0.07],
    [2.9, 0.35, 0.93, 0.055],
    [4.0, 0.28, 0.975, 0.066],
    [5.2, 0.34, 0.94, 0.058],
    [2.3, 0.1, 1.02, 0.06]
  ] as const)
    s.ico(Math.cos(a) * r, TOP + y, z + Math.sin(a) * r, k, ['#fbf8ee', '#efe9dc'], {seed: k * 100, squash: 0.34})
  // Pierścień światła pod kapeluszem i ławka dookoła nogi
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
    const at = (t: number, r: number, y: number): Vec => [Math.cos(t) * r, TOP + y, z - Math.sin(t) * r]
    s.as({neon: 1}, q => q.quad(at(a, 0.24, 0.712), at(a, 0.28, 0.728), at(b, 0.28, 0.728), at(b, 0.24, 0.712), '#fff0cc'))
    s.look({season: 'odsniezany'})
    K.plat(s, at(a, 0.23, 0.085), at(b, 0.23, 0.085), at(b, 0.13, 0.085), at(a, 0.13, 0.085), i % 2 ? '#b07a42' : '#bd8850')
    if (i % 3 === 0) stick(s, at(a, 0.2, 0), at(a, 0.2, 0.08), 0.01, '#39424e')
  }
  s.look()
  K.posted(w, -0.08, TOP + 0.42, 1.36, 0.6, 0.13)
  w.s.add(K.post(), 0.42, TOP, 0.84)
  set(w, K.bin(), 0.4, 1.3)
  set(w, K.planter(), -0.34, 1.28)
  w.lamps.push({x: 0, z: 0.8, r: 1.8, color: '#ffe3b0', power: 1})
  K.birds(w, 3, 0.8)
}

/** Ośmiokątny kiosk: gazety, gumy do żucia i pani, która wie wszystko poza rozkładem */
function kiosk(w: Work, c: string): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  s.cylinder(0, top, 0, 0.33, 0.05, '#8d867c', {sides: 8, turn: Math.PI / 8})
  for (let i = 0; i < 8; i++) {
    const [a, b] = [((i + 0.5) / 8) * Math.PI * 2, ((i + 1.5) / 8) * Math.PI * 2]
    const at = (t: number, r: number, y: number): Vec => [Math.cos(t) * r, top + y, -Math.sin(t) * r]
    s.quad(at(a, 0.3, 0.05), at(b, 0.3, 0.05), at(b, 0.3, 0.2), at(a, 0.3, 0.2), i % 2 ? c : shade(c, 1.1))
    s.as({gloss: 0.7}, q => q.quad(at(a, 0.3, 0.2), at(b, 0.3, 0.2), at(b, 0.3, 0.5), at(a, 0.3, 0.5), '#ffd9a0', 1))
    // Okładki przyklejone od środka tak gęsto, że w kiosku jest zawsze wieczór
    const mid = (a + b) / 2
    if (i !== 1 && i !== 5)
      for (let r = 0; r < 2; r++)
        for (let k = -1; k < 2; k++) {
          const [ox, oz] = [Math.cos(mid), -Math.sin(mid)]
          const p = (u: number, y: number): Vec => [ox * 0.283 - oz * u * -1 * 1, top + y, oz * 0.283 - ox * u]
          const [u, y] = [k * 0.068, 0.24 + r * 0.11]
          const color = K.SPLASH[(i + r * 2 + k + 2) % 5]!
          s.quad(p(u + 0.027, y), p(u - 0.027, y), p(u - 0.027, y + 0.085), p(u + 0.027, y + 0.085), color)
          s.quad(p(u - 0.027, y), p(u + 0.027, y), p(u + 0.027, y + 0.085), p(u - 0.027, y + 0.085), color)
        }
    beam(s, at(a, 0.305, 0.05), at(a, 0.305, 0.54), 0.022, 0.022, '#f7f2e4')
    K.plat(s.look({season: 'zwykly'}), at(a, 0.355, 0.54), at(b, 0.355, 0.54), at(b, 0.2, 0.68), at(a, 0.2, 0.68), i % 2 ? c : '#f7f2e4')
    s.quad(at(a, 0.2, 0.68), at(b, 0.2, 0.68), at(b, 0.17, 0.78), at(a, 0.17, 0.78), shade(c, 0.85)).tri(
      at(a, 0.23, 0.78),
      at(b, 0.23, 0.78),
      [0, top + 0.95, 0],
      c
    )
    s.look({season: 'odsniezany'})
  }
  s.ico(0, top + 0.97, 0, 0.03, C.gold, {seed: 1})
  s.look()
  w.lamps.push({x: 0, z: -0.35, r: 1.4, color: '#ffb765', power: 1.1})
}

function koniecSwiata(w: Work): void {
  const {s, v} = w
  const c = LIVERY[(v + 1) % 4]!
  K.apron(w, 2.96, 1.48, K.PAVING)
  K.wstaw(w, 0.05, 0, 1.08, 1, m => kiosk(m, c))
  s.look({neon: 0.9, season: 'czysty'})
  for (const side of [0, 2] as const)
    write(s, side, 0.05, TOP + 0.735, 1.08 + (side ? -0.2 : 0.2), 'KIOSK', 0.07, '#ffb13d', {fit: 0.3, bold: 1.4})
  s.look()
  // Kantorek motorniczych: kanapa w środku, a na dachu antena do meczu
  const st = K.STYLES[v]!
  K.block(s, 1.06, 1.12, TOP, 0.7, 0.5, 0.56, st, false)
  s.box(1.06, TOP + 0.5, 1.1, 0.8, 0.045, 0.68, shade(st.roof, 0.95), {bottom: true})
  for (const side of [0, 2] as const) {
    const zz = side ? 0.84 : 1.4
    K.pane(s, side, 0.92, TOP + 0.17, zz, 0.24, 0.2, st.trim, {bars: 2})
    K.door(s, side, 1.26, TOP, zz, 0.15, 0.38, st, false)
  }
  s.as({neon: 0.7, season: 'czysty'}, q =>
    write(q, 2, 1.0, TOP + 0.44, 0.84, 'MOTORNICZY', 0.045, '#ffcf6a', {fit: 0.46, bold: 1.2, lift: 0.01})
  )
  stick(s, [1.3, TOP + 0.54, 1.26], [1.3, TOP + 0.9, 1.26], 0.008, '#8d97a5')
  for (let i = 0; i < 4; i++)
    stick(s, [1.3 - 0.09 + i * 0.012, TOP + 0.7 + i * 0.05, 1.26], [1.3 + 0.09 - i * 0.012, TOP + 0.7 + i * 0.05, 1.26], 0.005, '#8d97a5')
  // Szklana wiata, dzwon ze starego wagonu i rowery
  K.glassShelter(w, -0.86, 0.98, 0.78, c)
  s.add(K.post(), -0.32, TOP, 0.82)
  s.look({season: 'odsniezany'}).cylinder(-0.4, TOP, 1.34, 0.05, 0.08, '#8d867c', {sides: 7})
  for (const k of [-1, 1]) stick(s, [-0.4 + k * 0.09, TOP + 0.05, 1.34], [-0.4 + k * 0.05, TOP + 0.4, 1.34], 0.012, '#7a5638')
  s.as({gloss: 0.9}, q =>
    q.lathe(
      -0.4,
      TOP + 0.2,
      1.34,
      [
        [0.085, 0],
        [0.065, 0.05],
        [0.05, 0.12],
        [0.02, 0.15],
        [0, 0.15]
      ],
      [C.gold, '#f0c04e'],
      8
    )
  ).look()
  K.posted(w, 0.56, TOP + 0.47, 0.86, 0.44, 0.13)
  set(w, K.bikes(), -1.2, 1.34)
  set(w, K.bin(), 0.52, 1.1)
  set(w, K.planter(), 0.6, 1.34)
  K.stolik(s, 0.5, TOP, 1.18, c)
  K.lampAt(w, K.oldLamp(), -1.4, 0.86)
  w.lamps.push({x: 1.06, z: 0.7, r: 1.4, color: '#ffce86', power: 0.8})
  K.birds(w, 5, 2.6)
}

/** Złoty słonecznik; `turn` obraca go do widza */
function slonecznik(s: Shape, x: number, y: number, z: number, r: number, k: 1 | -1): void {
  s.as({gloss: 0.8, season: 'czysty'}, q => {
    for (let i = 0; i < 10; i++) {
      const [a, b] = [(i / 10) * Math.PI * 2, ((i + 0.5) / 10) * Math.PI * 2]
      const c = ((i + 1) / 10) * Math.PI * 2
      const p = (t: number, m: number): Vec => [x + Math.cos(t) * r * m * k, y + Math.sin(t) * r * m, z]
      q.tri(p(a, 0.45), p(b, 1), p(c, 0.45), i % 2 ? '#f0c04e' : '#e0a92e')
    }
    q.barrel(x, y, z, r * 0.48, 0.02, '#a8702a', {along: 'z', sides: 9, cap: '#8a5a24'})
  })
}

/** Pawilon ze złotymi słonecznikami na białym marmurze i zielonym żelazie */
function sloneczny(w: Work): void {
  const {s} = w
  const [zelazo, marmur] = ['#3f7f5e', '#f7f4ec']
  K.apron(w, 2.96, 1.48, K.GRANITE)
  const z = 1.1
  for (const x of [-0.92, 0.92]) {
    s.look({season: 'odsniezany'})
    s.box(x, TOP, z, 0.86, 0.09, 0.64, '#9c948a').box(x, TOP + 0.09, z, 0.78, 0.55, 0.56, marmur)
    for (const side of [0, 2] as const) {
      const k = side ? -1 : 1
      const zz = z + k * 0.28
      for (const px of [-0.39, -0.13, 0.13, 0.39]) s.box(x + px, TOP + 0.09, zz, 0.03, 0.58, 0.03, zelazo)
      for (const px of [-0.26, 0.26]) {
        K.pane(s, side, x + px, TOP + 0.16, zz, 0.15, 0.24, zelazo, {arch: true})
        slonecznik(s, x + px, TOP + 0.52, zz + k * 0.012, 0.062, k)
      }
      K.door(s, side, x, TOP + 0.09, zz, 0.16, 0.34, {wall: marmur, trim: zelazo, roof: zelazo, door: '#2f5f48'})
      s.box(x, TOP + 0.63, zz + k * 0.01, 0.86, 0.035, 0.035, C.gold, {bottom: true})
    }
    for (const side of [1, 3] as const) {
      const px = x + (side === 1 ? 0.39 : -0.39)
      K.pane(s, side, px, TOP + 0.16, z, 0.2, 0.28, zelazo, {arch: true})
    }
    // Dach wygięty jak wieko kufra, z miedzi
    for (let i = 0; i < 6; i++) {
      const at = (j: number): [number, number] => [z + Math.cos((j / 6) * Math.PI) * 0.34, TOP + 0.665 + Math.sin((j / 6) * Math.PI) * 0.2]
      const [[za, ya], [zb, yb]] = [at(i), at(i + 1)]
      K.plat(
        s.look({season: 'zwykly'}),
        [x - 0.44, ya, za],
        [x + 0.44, ya, za],
        [x + 0.44, yb, zb],
        [x - 0.44, yb, zb],
        i % 2 ? '#5fa08c' : '#6aae99'
      )
      s.look({season: 'odsniezany'})
      for (const k of [-1, 1])
        s.tri(
          [x + k * 0.44, TOP + 0.665, z],
          k > 0 ? [x + 0.44, ya, za] : [x - 0.44, yb, zb],
          k > 0 ? [x + 0.44, yb, zb] : [x - 0.44, ya, za],
          marmur
        )
    }
  }
  // Brama: wielki łuk ze słońcem pośrodku
  s.look({season: 'odsniezany'})
  for (const k of [-1, 1]) {
    s.box(k * 0.42, TOP, z, 0.07, 0.86, 0.12, zelazo)
    s.lathe(
      k * 0.42,
      TOP + 0.86,
      z,
      [
        [0.07, 0],
        [0.09, 0.05],
        [0.03, 0.12],
        [0.045, 0.17],
        [0, 0.22]
      ],
      [C.gold, '#f0c04e'],
      8
    )
  }
  for (let i = 0; i < 10; i++) {
    const at = (j: number, r: number): [number, number] => [
      Math.cos((j / 10) * Math.PI) * r,
      TOP + 0.62 + Math.sin((j / 10) * Math.PI) * r * 0.95
    ]
    const [[xa, ya], [xb, yb]] = [at(i, 0.42), at(i + 1, 0.42)]
    beam(s, [xa, ya, z], [xb, yb, z], 0.1, 0.05, zelazo, {caps: true})
    const [[xc, yc], [xd, yd]] = [at(i, 0.2), at(i + 1, 0.2)]
    s.as({gloss: 0.9}, q => {
      const c = i % 2 ? '#a9d3e0' : '#cfe6ee'
      q.quad([xa, ya, z], [xb, yb, z], [xd, yd, z], [xc, yc, z], c, 1).quad([xc, yc, z], [xd, yd, z], [xb, yb, z], [xa, ya, z], c, 1)
    })
    stick(s, [xc, yc, z], [xa, ya, z], 0.009, zelazo)
  }
  for (const k of [-1, 1] as const) slonecznik(s, 0, TOP + 0.66, z + k * 0.03, 0.2, k)
  // Szklany daszek nad peronem
  for (let i = 0; i < 14; i++) {
    const [a, b] = [-1.4 + i * 0.2, -1.2 + i * 0.2]
    s.as({gloss: 0.9}, q => K.plat(q, [a, 0.98, 0.5], [b, 0.98, 0.5], [b, 0.9, 0.84], [a, 0.9, 0.84], i % 2 ? '#a9d3e0' : '#bfe0e8'))
    stick(s, [a, 0.985, 0.5], [a, 0.905, 0.84], 0.009, zelazo)
  }
  s.box(0, 0.965, 0.5, 2.82, 0.03, 0.02, C.gold, {bottom: true})
  s.look()
  K.wisi(w, 0, 0.84, 0.56, 0.6, 0.97, 0.13)
  for (const x of [-0.92, 0.92]) set(w, K.seat(), x, 0.66 + 0.1)
  s.add(K.post(), 0.24, TOP, 1.34)
  set(w, K.planter(), -1.38, 1.32)
  set(w, K.planter(), 1.38, 1.32)
  for (const x of [-1.42, 1.42]) K.lampAt(w, K.oldLamp(), x, 0.9)
  w.lamps.push({x: 0, z: 0.8, r: 1.9, color: '#ffce86', power: 1.1}, {x: 0, z: 1.44, r: 1.7, color: '#ffce86', power: 0.8})
  K.birds(w, 5, 2.6)
}

function falaPrzesiadkowa(w: Work): void {
  const {s, v} = w
  const c = LIVERY[v]!
  K.apron(w, 4.96, 1.42, K.PAVING)
  K.wave(w, -2.4, 2.4, 1.0, c, 5, 0.42, 1.34)
  for (const x of [-1.95, -1.2, 0.3, 1.35, 2.0]) set(w, K.seat(), x, 1.0)
  for (const x of [-1.55, 0.72]) s.add(K.screen(), x, TOP, 0.98, 0, 1.05)
  set(w, K.snack(), -0.42, 1.14)
  set(w, K.tickets(), 1.06, 1.18)
  set(w, K.vending(), 0.04, 1.18)
  set(w, K.bikes(), 1.66, 1.24)
  set(w, K.timetable(), -0.88, 1.2)
  for (const x of [-2.2, 0.5]) set(w, K.planter(), x, 1.3)
  for (const x of [-1.0, 1.12]) set(w, K.bin(), x, 0.94)
  // Mapa połączeń, z której wynika, że wszędzie jest blisko
  s.look({season: 'odsniezany'}).box(-1.86, TOP + 0.1, 1.28, 0.6, 0.4, 0.03, '#39424e', {bottom: true})
  for (const k of [-0.26, 0.26]) s.box(-1.86 + k, TOP, 1.28, 0.02, 0.12, 0.02, '#39424e')
  s.as({neon: 0.4, season: 'czysty'}, q => decal(q, 2, -1.86, TOP + 0.3, 1.265, 0.55, 0.35, '#fbf8ee', 0, 0.003))
  for (const [i, color] of ['#d8433a', '#2f7f9a', '#e0a92e', '#3f9a6a'].entries()) {
    const at = (a: number, b: number): Vec => [-1.86 - a, TOP + 0.3 + b, 1.258]
    const y = -0.12 + i * 0.075
    stick(s, at(-0.24, y), at(-0.02, y), 0.006, color)
    stick(s, at(-0.02, y), at(0.1, 0.1 - i * 0.06), 0.006, color)
    stick(s, at(0.1, 0.1 - i * 0.06), at(0.24, 0.1 - i * 0.06), 0.006, color)
  }
  s.look()
  s.add(K.post(), 2.36, TOP, 0.82).add(K.post(), -2.36, TOP, 0.82)
  for (const x of [-1.4, 0, 1.4]) K.wisi(w, x, 0.88, 0.62, 0.58, 1.02)
  w.lamps.push({x: -0.42, z: 0.86, r: 1.4, color: '#ffb765', power: 1})
  K.birds(w, 8, 4.4)
}

/** Hala: szklana kolebka na stalowych łukach, w środku piekarnia, zegar i drzewa w donicach */
function hala(w: Work): void {
  const {s, v} = w
  const c = LIVERY[v]!
  K.apron(w, 4.96, 2.44, K.PAVING)
  const [f, b, bays] = [2.36, 0.78, 12]
  const [x0, x1] = [-2.3, 2.3]
  const arcs = 9
  const at = (i: number, k: number): Vec => {
    const t = (k / arcs) * Math.PI
    return [x0 + ((x1 - x0) * i) / bays, TOP + 0.62 + Math.sin(t) * 0.86, (f + b) / 2 + Math.cos(t) * ((f - b) / 2)]
  }
  for (let i = 0; i < bays; i++)
    for (let k = 0; k < arcs; k++) {
      const [p, q, r, t] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
      const color = k === 4 ? c : (i + k) % 3 ? '#a9d6e2' : '#8fc0d2'
      s.as({gloss: k === 4 ? 0.2 : 1, season: k === 4 ? 'zwykly' : 'odsniezany'}, o =>
        o.quad(p, q, r, t, color, k === 4 ? 0 : 0.6).quad(t, r, q, p, shade(color, 0.9), k === 4 ? 0 : 0.6)
      )
    }
  s.look({season: 'odsniezany'})
  for (let i = 0; i <= bays; i++) {
    const main = i % 3 === 0
    for (let k = 0; k < arcs; k++) beam(s, at(i, k), at(i, k + 1), main ? 0.05 : 0.022, main ? 0.06 : 0.022, '#f3efe4', {caps: main})
    if (main) for (const z of [f, b]) s.box(at(i, 0)[0], TOP, z, 0.055, 0.64, 0.055, '#39424e')
  }
  for (const z of [f, b]) {
    s.box(0, TOP + 0.58, z, x1 - x0 + 0.06, 0.06, 0.05, c, {bottom: true})
    if (z === f)
      for (let i = 0; i < 16; i++) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / 16
        s.as({gloss: 1}, q =>
          decal(q, 0, x, TOP + 0.31, f, 0.26, 0.5, i > 6 && i < 9 ? '#ffdf9c' : '#8fc0d2', 1, 0).add(
            new Shape().quad(
              [x + 0.13, TOP + 0.06, f - 0.01],
              [x - 0.13, TOP + 0.06, f - 0.01],
              [x - 0.13, TOP + 0.56, f - 0.01],
              [x + 0.13, TOP + 0.56, f - 0.01],
              '#8fc0d2',
              1
            )
          )
        )
      }
  }
  // Szczyty z promieniami jak w starej zajezdni
  for (const [x, k] of [
    [x0, -1],
    [x1, 1]
  ] as const) {
    const mid: Vec = [x, TOP + 0.62, (f + b) / 2]
    for (let i = 0; i < arcs; i++) {
      const [p, q] = [at(k > 0 ? bays : 0, i), at(k > 0 ? bays : 0, i + 1)]
      s.as({gloss: 1}, o =>
        o.tri(mid, k > 0 ? p : q, k > 0 ? q : p, i % 2 ? '#a9d6e2' : '#bfe3ec', 0.8).tri(mid, k > 0 ? q : p, k > 0 ? p : q, '#a9d6e2', 0.8)
      )
      stick(s, mid, p, 0.01, '#f3efe4')
    }
    for (const side of [1, 3] as const) K.dial(w, side, x + (side === 1 ? 0.03 : -0.03), TOP + 0.86, (f + b) / 2, 0.15)
  }
  K.neon(w, 0, TOP + 1.68, (f + b) / 2, 'TRAMWAJE', 0.2, 1.6, '#5fe0c8')
  // Piekarnia z obwarzankiem na dachu
  s.look({season: 'odsniezany'})
    .bevel(-1.35, TOP, 1.6, 0.8, 0.42, 0.42, '#f2d9a6', {r: 0.02})
    .box(-1.35, TOP, 1.6, 0.82, 0.08, 0.44, '#8a5638')
  s.as({neon: 0.5, season: 'czysty'}, q => decal(q, 2, -1.35, TOP + 0.25, 1.39, 0.62, 0.2, '#ffdf9c', 0, 0.004))
  for (let i = 0; i < 7; i++)
    s.look({season: 'czysty'}).ico(-1.6 + i * 0.084, TOP + 0.19, 1.37, 0.03, i % 2 ? '#d99a4e' : '#c4803a', {seed: i, squash: 0.7})
  s.box(-1.35, TOP + 0.155, 1.36, 0.7, 0.015, 0.1, '#b98a55', {bottom: true})
  const obwarzanek = Array.from({length: 11}, (_, i): Vec => [
    -1.35 + Math.cos((i / 10) * Math.PI * 2) * 0.13,
    TOP + 0.6 + Math.sin((i / 10) * Math.PI * 2) * 0.13,
    1.6
  ])
  s.tube(obwarzanek, 0.045, '#c4803a', {sides: 6, caps: false})
  for (let i = 0; i < 9; i++)
    s.ico(-1.35 + Math.cos(i * 0.7) * 0.14, TOP + 0.6 + Math.sin(i * 0.7) * 0.14, 1.555, 0.012, '#fbf3df', {seed: i})
  s.look({neon: 0.9, season: 'czysty'})
  write(s, 2, -1.35, TOP + 0.375, 1.385, 'BUŁKI', 0.06, '#ff7a5a', {fit: 0.5, bold: 1.4})
  s.look()
  w.lamps.push(
    {x: -1.35, z: 1.1, r: 1.6, color: '#ffb765', power: 1.2},
    {x: 0, z: 1.4, r: 2.2, color: '#ffe3b0', power: 1.1},
    {x: 1.4, z: 1.2, r: 1.9, color: '#ffe3b0', power: 1},
    {x: 0, z: 2.6, r: 2, color: '#ffe3b0', power: 0.9}
  )
  for (const [x, z] of [
    [-0.6, 1.84],
    [0.62, 1.84],
    [1.76, 1.84]
  ] as const)
    K.drzewko(s, x, TOP, z, 0.62, Math.round(x * 5) & 7)
  for (const x of [-0.62, 0.3, 0.9, 1.5]) set(w, K.seat(), x, 1.3)
  s.add(K.screen(), -0.2, TOP, 1.04, 0, 1.1).add(K.screen(), 1.18, TOP, 1.04, 0, 1.1)
  set(w, K.tickets(), 0.02, 1.72)
  set(w, K.vending(), 1.24, 1.72)
  set(w, K.timetable(), 0.6, 1.02)
  set(w, K.bin(), -0.76, 1.02)
  for (const x of [-2.4, 2.4]) s.add(K.post(), x, TOP, 0.84)
  for (const x of [-1.5, 0, 1.5]) K.wisi(w, x, TOP + 0.66, 0.8, 0.6, TOP + 0.72, 0.13)
  K.birds(w, 9, 4.4)
}

export const TRAMWAJ: Record<string, (w: Work) => void> = {
  'tram-1': slupek,
  'tram-2': dawnaWiata,
  'tram-3': dawnyWezel,
  'tram-4': dawneCentrum,
  'tram-5': dawnyDworzec,
  'tram-grzybek': grzybek,
  'tram-petla': koniecSwiata,
  'tram-secesja': sloneczny,
  'tram-wezel': falaPrzesiadkowa,
  'tram-hala': hala
}
