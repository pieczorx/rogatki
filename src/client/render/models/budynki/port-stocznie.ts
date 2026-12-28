import {hash} from '../../../../shared/random.ts'
import {Shape, shade, type Vec} from '../../kit.ts'
import {statekModel} from '../../statki/index.ts'
import {kontener} from '../../statki/ladunek.ts'
import {beczka, lina, reling, skrzynia} from '../../statki/osprzet.ts'
import {
  chimney,
  door,
  fence,
  figure,
  flowers,
  gableRoof,
  neon,
  nth,
  pane,
  patch,
  plate,
  shine,
  sign,
  slab,
  spin,
  spread,
  T,
  wall,
  wallOf
} from '../miasto/klocki.ts'
import {beam, stick, variants} from '../tools.ts'
import {lampaMorska, mewa, szyld} from './port-klocki.ts'

// Stocznie: im większa suwnica, tym dłuższa przerwa śniadaniowa. Brama od +Z, wodowanie na -Z.

/** Blachy ułożone w stos, trochę krzywo */
function blachy(s: Shape, x: number, z: number, w: number, d: number, n: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const h = hash(i, seed, 5)
    s.box(
      x + ((h & 3) - 1.5) * 0.012,
      i * 0.026,
      z + (((h >> 3) & 3) - 1.5) * 0.012,
      w,
      0.02,
      d,
      i % 3 === 2 ? '#a8623f' : i % 2 ? '#8b94a1' : '#7a8390'
    )
  }
}

/** Spawacz: maska, iskry i nikt nie patrzy w światło */
function spawacz(s: Shape, x: number, y: number, z: number): void {
  s.box(x, y, z, 0.09, 0.16, 0.1, '#33506b', {taper: 0.85})
    .box(x, y + 0.16, z, 0.08, 0.08, 0.075, '#f0bf2a')
    .box(x, y + 0.15, z - 0.05, 0.075, 0.07, 0.02, T.czern)
  stick(s, [x, y + 0.13, z - 0.03], [x, y + 0.1, z - 0.15], 0.012, '#33506b')
  neon(s, q => {
    q.ico(x, y + 0.09, z - 0.18, 0.026, '#d8f0ff')
    for (let i = 0; i < 5; i++)
      q.box(
        x + Math.cos(i * 1.3) * 0.07,
        y + 0.04 + (i % 3) * 0.035,
        z - 0.18 + Math.sin(i * 1.3) * 0.05,
        0.009,
        0.009,
        0.009,
        i % 2 ? '#ffcf6a' : '#ff9a3a'
      )
  })
  shine(s, x, z - 0.18, 0.9, '#bfe4ff', 1)
}

/** Rusztowanie wzdłuż kadłuba: rurki, dwa pomosty i ktoś z wałkiem */
function rusztowanie(s: Shape, x: number, z0: number, z1: number, h: number, color = '#e0a92e'): void {
  const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 0.55))
  const at = (i: number): number => z0 + ((z1 - z0) * i) / n
  for (let i = 0; i <= n; i++) for (const dx of [-0.09, 0.09]) stick(s, [x + dx, 0, at(i)], [x + dx, h, at(i)], 0.012, color)
  for (const y of [h * 0.45, h * 0.9]) {
    s.box(x, y, (z0 + z1) / 2, 0.2, 0.022, Math.abs(z1 - z0), T.drewnoJ, {bottom: true})
    for (const dx of [-0.09, 0.09]) stick(s, [x + dx, y + 0.12, z0], [x + dx, y + 0.12, z1], 0.008, color)
  }
  for (let i = 0; i < n; i++) stick(s, [x + 0.09, i % 2 ? h * 0.45 : 0, at(i)], [x + 0.09, i % 2 ? 0 : h * 0.45, at(i + 1)], 0.008, color)
}

/** Hala z blachy: pasy, wysoka brama i świetliki na dachu */
function hala(s: Shape, x: number, z: number, w: number, d: number, h: number, paint: string, roofing: string): void {
  s.box(x, 0, z, w, h, d, paint)
  for (const side of [1, 3] as const) {
    const q = wallOf(x, z, w, d, side)
    for (const a of spread(Math.round(d / 0.3), d)) plate(s, q, a, 0.12, 0.03, h - 0.14, shade(paint, 0.88), 0.008)
    slab(s, q, 0, 0, d, 0.1, 0.02, T.betonC, {bottom: false})
    s.as({season: 'czysty', gloss: 0.8}, g => {
      for (const a of spread(Math.round(d / 0.6), d)) plate(g, q, a, h * 0.68, 0.42, h * 0.18, T.szyba, 0.014, 1)
    })
  }
  gableRoof(s, x, h, z, w, w * 0.2, d, roofing, {along: 'z', wall: shade(paint, 1.05), eave: 0.05, verge: 0.04})
}

/** Śruba okrętowa na cokole, wypolerowana na odbiór */
function srubaPomnik(s: Shape, x: number, z: number, r: number): void {
  s.box(x, 0, z, r * 1.1, 0.12, r * 0.8, T.beton, {top: T.plyta})
  s.as({gloss: 0.9, season: 'czysty'}, q => {
    q.barrel(x, 0.14 + r, z, r * 0.24, r * 0.4, '#e0a92e', {along: 'z', sides: 7})
    for (let i = 0; i < 4; i++) {
      const g = (i / 4) * Math.PI * 2 + 0.4
      const at = (k: number, a: number, dz: number): Vec => [x + Math.cos(g + a) * k, 0.14 + r + Math.sin(g + a) * k, z + dz]
      const p = [
        at(r * 0.2, -0.3, 0.05),
        at(r * 0.9, -0.42, 0.07),
        at(r, 0.1, 0),
        at(r * 0.86, 0.5, -0.07),
        at(r * 0.2, 0.5, -0.05)
      ] as const
      for (let k = 1; k < 4; k++) q.tri(p[0], p[k]!, p[k + 1]!, k % 2 ? '#e8b545' : '#d9a02a').tri(p[0], p[k + 1]!, p[k]!, '#b9862a')
    }
  })
}

/** Średnia stocznia: hala, pochylnia i jeden statek w rusztowaniach */
const stocznia = variants(3, (v, random) => {
  const s = new Shape()
  const [paint, roofing] = nth(
    [
      ['#8fa3b0', '#4d6a7f'],
      ['#b8a88c', '#8a4a38'],
      ['#7f9a8a', '#4b505b']
    ] as const,
    v
  )
  patch(s, 0, 0, 4.98, 4.98, '#a8a59b', 0)
  for (let i = 0; i < 7; i++) patch(s, 0.55 + (i % 3) * 0.7, 2.1 - i * 0.66, 0.6, 0.5, i % 2 ? '#9b988f' : '#b2afa5', 1)
  hala(s, -1.36, -0.24, 2.1, 3.5, 1.06, paint, roofing)
  // Brama na wodę: ciemne wnętrze, tory i rufa następnego klienta
  const back = wallOf(-1.36, -0.24, 2.1, 3.5, 2)
  plate(s, back, 0, 0, 1.3, 0.86, '#23262d', 0.01)
  for (const a of [-0.76, 0.76]) slab(s, back, a, 0, 0.3, 0.9, 0.03, shade(paint, 0.8), {from: 0.012})
  for (const a of [-0.3, 0.3]) s.box(-1.36 + a, 0, -2.2, 0.05, 0.04, 0.56, T.stal)
  const f = wallOf(-1.36, -0.24, 2.1, 3.5, 0)
  plate(s, f, -0.42, 0, 0.8, 0.72, shade(paint, 0.7), 0.01)
  for (let i = 0; i < 6; i++) plate(s, f, -0.42, 0.08 + i * 0.11, 0.78, 0.014, shade(paint, 0.55), 0.014)
  door(s, f, 0.36, '#cf3a2e', {wide: 0.2, h: 0.42, frame: T.biel, step: false, lamp: true})
  pane(s, f, 0.72, 0.2, 0.28, 0.22, random, {frame: T.biel, lit: 1, bars: [1, 0]})
  sign(s, f, 'STOCZNIA', 0, 1.02, 0.2, '#1d3157', '#fff4d6', {deep: 0.04, pad: 0.05, neon: 0.8})
  chimney(s, -2.1, 1.1, 0.8, 0.6, '#8f8c84', 0.12)
  // Pochylnia ze statkiem na wózku
  const [px, pz] = [1.0, -0.62]
  for (const m of [1, -1]) s.box(px + 0.26 * m, 0, -0.7, 0.07, 0.05, 3.56, T.stal)
  for (let i = 0; i < 10; i++) s.box(px, 0, 0.92 - i * 0.36, 0.84, 0.028, 0.1, i % 2 ? '#7a5a3a' : '#8a6844')
  for (const z of [0.62, 0, -0.62]) {
    s.box(px, 0.05, pz + z, 0.9, 0.07, 0.12, '#cf3a2e')
    for (const m of [1, -1]) beam(s, [px + 0.42 * m, 0.1, pz + z], [px + 0.3 * m, 0.34, pz + z], 0.07, 0.07, '#cf3a2e', {caps: true})
  }
  const [id, color] = nth(
    [
      ['holownik', '#d2382c'],
      ['kuter', '#2f6f9c'],
      ['kabinowka', '#2f6f9c']
    ] as const,
    v
  )
  s.add(statekModel(id, color), px, 0.35, pz, Math.PI / 2)
  rusztowanie(s, px + 0.72, pz + 0.85, pz - 0.85, 0.86)
  spawacz(s, px - 0.62, 0, pz + 0.1)
  figure(s, px + 0.72, pz - 0.3, 0.3, '#e5822c', {y: 0.41, hair: '#f0bf2a'})
  // Żuraw na słupie podaje blachę
  const [cx, cz] = [0.12, 0.98]
  s.box(cx, 0, cz, 0.36, 0.1, 0.36, T.betonC)
  s.box(cx, 0.1, cz, 0.14, 1.9, 0.14, '#f0bf2a')
  for (let i = 0; i < 6; i++) s.box(cx, 0.3 + i * 0.3, cz, 0.15, 0.05, 0.15, T.czern)
  const end: Vec = [1.62, 2.02, -0.12]
  beam(s, [cx - 0.22, 2.02, cz + 0.16], end, 0.1, 0.1, '#f0bf2a', {caps: true})
  stick(s, [cx, 2.4, cz], end, 0.012, T.czern)
  s.box(cx, 2.0, cz, 0.08, 0.42, 0.08, '#f0bf2a').box(cx - 0.18, 1.86, cz + 0.13, 0.18, 0.2, 0.18, T.czern)
  const hook: Vec = [1.3, 1.98, 0.1]
  stick(s, hook, [hook[0], 1.5, hook[2]], 0.008, T.czern)
  s.box(hook[0], 1.36, hook[2], 0.46, 0.03, 0.3, '#a8623f', {bottom: true})
  for (const m of [1, -1]) lina(s, [hook[0], 1.5, hook[2]], [hook[0] + 0.2 * m, 1.39, hook[2]], 0.005, T.czern)
  blachy(s, 1.96, 1.2, 0.66, 0.5, 7, v)
  blachy(s, 1.96, 0.62, 0.66, 0.44, 4, v + 3)
  srubaPomnik(s, 0.62, 2.0, 0.3)
  flowers(s, 0.62, 2.3, 0.5, 0.12)
  for (const [i, [x, z]] of (
    [
      [2.2, -0.6],
      [2.32, -0.42],
      [2.2, -0.26]
    ] as const
  ).entries())
    beczka(s, x, 0, z, 0.08, nth(['#2f78b0', '#cf3a2e', '#2f8a5c'], i))
  skrzynia(s, 2.24, 0, -1.2, 0.24, undefined, 0.3)
  skrzynia(s, 2.2, 0.21, -1.2, 0.16, undefined, 0.8)
  for (const [x0, x1] of [
    [-2.44, -0.1],
    [1.2, 2.44]
  ] as const)
    fence(s, x0, 2.42, x1, 2.42, 'siatka', '#8b94a1', 0.3)
  s.box(1.12, 0, 2.38, 0.09, 0.5, 0.09, '#cf3a2e').box(0.02, 0, 2.38, 0.09, 0.5, 0.09, '#cf3a2e')
  lampaMorska(s, 2.38, -2.3, 0, 0.8)
  lampaMorska(s, 0.0, -2.3, 0, 0.8)
  figure(s, 1.5, 1.7, 0.33, '#33506b', {hair: '#f0bf2a'})
  figure(s, 1.72, 1.78, 0.31, '#e5822c', {hair: '#f0bf2a'})
  mewa(s, -1.36, 1.5, -1.2, 2)
  mewa(s, 0.9, 2.1, 0.4, random() * 6)
  return shine(s, -1.2, 1.9, 1.6, '#ffd9a0', 0.8)
})

/** Duża stocznia: suwnica bramowa nad dokiem, w doku statek dla kogoś poważnego */
const stoczniaDuza = variants(3, (v, random) => {
  const s = new Shape()
  const [farba, paint] = nth(
    [
      ['#2f8a5c', '#b8a88c'],
      ['#e0a92e', '#8fa3b0'],
      ['#cf3a2e', '#a9a79f']
    ] as const,
    v
  )
  patch(s, 0, 0, 7.98, 7.98, '#a3a097', 0)
  for (let i = 0; i < 9; i++) patch(s, -0.6 + (i % 4) * 1.2, 3.3 - (i % 5) * 1.5, 1.1, 0.7, i % 2 ? '#98958c' : '#aeaba1', 1)
  // Hala z dachem w zęby, żeby światło wchodziło tylko z jednej strony
  const [hx, hz, w, d, h] = [-2.95, -0.55, 1.9, 5.6, 1.3]
  s.box(hx, 0, hz, w, h, d, paint)
  const n = 7
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [hz + d / 2 - (i * d) / n, hz + d / 2 - ((i + 1) * d) / n]
    const [a, b, c, e] = [
      [hx - w / 2, h, z0],
      [hx + w / 2, h, z0],
      [hx + w / 2, h + 0.4, z1],
      [hx - w / 2, h + 0.4, z1]
    ] as [Vec, Vec, Vec, Vec]
    s.quad(a, b, c, e, i % 2 ? '#8a4a38' : '#96523f')
    s.as({season: 'czysty', gloss: 0.8}, q => q.quad([hx + w / 2, h, z1], [hx - w / 2, h, z1], e, c, T.szyba, 1))
    s.tri(b, [hx + w / 2, h, z1], c, shade(paint, 1.05)).tri([hx - w / 2, h, z1], a, e, shade(paint, 0.95))
  }
  const side = wallOf(hx, hz, w, d, 1)
  for (const a of spread(5, d)) {
    plate(s, side, a, 0, 0.72, 0.82, '#33506b', 0.01)
    for (let i = 0; i < 4; i++) plate(s, side, a, 0.12 + i * 0.17, 0.7, 0.014, '#22384e', 0.014)
  }
  s.as({season: 'czysty', gloss: 0.8}, q => {
    for (const a of spread(5, d)) plate(q, side, a, 0.96, 0.78, 0.2, T.szyba, 0.012, 1)
    for (const a of spread(8, d)) plate(q, wallOf(hx, hz, w, d, 3), a, 0.7, 0.4, 0.34, T.szyba, 0.012, 1)
  })
  const front = wallOf(hx, hz, w, d, 0)
  door(s, front, 0, '#cf3a2e', {wide: 0.4, h: 0.5, frame: T.biel, step: false, lamp: true})
  for (const a of [-0.62, 0.62]) pane(s, front, a, 0.3, 0.34, 0.3, random, {frame: T.biel, lit: 1, bars: [1, 1]})
  // Od wody: brama, którą wyjeżdżają gotowe sekcje
  const rear = wallOf(hx, hz, w, d, 2)
  plate(s, rear, 0, 0, 1.24, 0.86, '#33506b', 0.01)
  for (let i = 0; i < 5; i++) plate(s, rear, 0, 0.12 + i * 0.15, 1.22, 0.014, '#22384e', 0.014)
  for (const a of [-0.78, 0.78]) slab(s, rear, a, 0, 0.12, h, 0.03, shade(paint, 0.84), {bottom: false})
  slab(s, rear, 0, 0.9, 1.44, 0.08, 0.05, '#f0bf2a')
  sign(s, front, 'KADŁUBOWNIA', 0, 0.96, 0.15, '#1d3157', '#fff4d6', {deep: 0.03, pad: 0.04, neon: 0.6})
  // Dok z krawędzią w żółte pasy
  const [dx, dz] = [1.02, -0.9]
  s.box(dx - 1.02, 0, dz, 0.18, 0.14, 6.0, T.beton).box(dx + 1.02, 0, dz, 0.18, 0.14, 6.0, T.beton)
  patch(s, dx, dz, 1.86, 6.0, '#6f7f86', 2)
  for (let i = 0; i < 12; i++)
    for (const m of [1, -1]) if (i % 2) s.box(dx + 1.02 * m, 0.14, dz - 2.75 + i * 0.5, 0.182, 0.006, 0.26, '#f0bf2a')
  const [id, color] = nth(
    [
      ['lodolamacz', '#b5402f'],
      ['soltysek', '#26262e'],
      ['gawron', '#7f8d96']
    ] as const,
    v
  )
  for (const z of [-1.9, -0.6, 0.7, 1.7]) s.box(dx, 0, dz + z, 0.9, 0.14, 0.2, '#5a4430')
  s.add(statekModel(id, color), dx, 0.42, dz, Math.PI / 2)
  rusztowanie(s, dx - 0.78, dz + 2.0, dz - 1.2, 0.98)
  // Suwnica z napisem: widać ją z trzech miejscowości
  const [x0, x1, gz, gy] = [-0.55, 3.55, -0.7, 3.3]
  for (const x of [x0, x1]) {
    for (const m of [1, -1]) {
      beam(s, [x, 0.16, gz + 0.86 * m], [x, gy, gz + 0.2 * m], 0.16, 0.16, farba)
      s.box(x, 0, gz + 0.86 * m, 0.22, 0.17, 0.4, T.czern)
    }
    beam(s, [x, 0.95, gz - 0.68], [x, 0.95, gz + 0.68], 0.1, 0.12, shade(farba, 0.86))
    beam(s, [x, 2.1, gz - 0.44], [x, 2.1, gz + 0.44], 0.08, 0.1, shade(farba, 0.86))
    s.box(x, 0, gz, 0.07, 0.03, 5.6, T.stal)
  }
  s.box((x0 + x1) / 2, gy, gz, x1 - x0 + 0.62, 0.42, 0.44, farba, {bottom: true, top: shade(farba, 0.8)})
  for (const [m, t] of [
    [1, 0],
    [-1, Math.PI]
  ] as const)
    sign(
      s,
      wall((x0 + x1) / 2, gz + 0.225 * m, t),
      nth(['STOCZNIA', 'RAZ DWA WODUJ', 'STOCZNIA'], v),
      0,
      gy + 0.21,
      0.25,
      null,
      '#fff4d6',
      {neon: 0.9}
    )
  reling(
    s,
    [
      [x0 - 0.2, gy + 0.42, gz + 0.2],
      [x1 + 0.2, gy + 0.42, gz + 0.2]
    ],
    0.14,
    shade(farba, 1.15),
    {step: 0.5, r: 0.01}
  )
  s.box(2.5, gy + 0.42, gz, 0.6, 0.24, 0.5, T.biel, {top: T.stal}).box(x0 + 0.5, gy - 0.34, gz + 0.02, 0.34, 0.34, 0.32, T.biel, {
    bottom: true
  })
  s.as({season: 'czysty', gloss: 0.9}, q => plate(q, wall(x0 + 0.5, gz + 0.18, 0), 0, gy - 0.26, 0.28, 0.18, T.szyba, 0.006, 1))
  neon(s, q => {
    for (const x of [x0 - 0.2, x1 + 0.2]) q.ico(x, gy + 0.6, gz, 0.045, '#ff5a3a')
  })
  // Sekcja kadłuba na linach, jeszcze w podkładzie
  const [bx, by] = [2.5, 1.62]
  for (const m of [1, -1])
    for (const k of [1, -1]) stick(s, [bx + 0.1 * m, gy, gz + 0.1 * k], [bx + 0.36 * m, by + 0.44, gz + 0.3 * k], 0.01, T.czern)
  s.box(bx, by, gz, 0.94, 0.44, 0.78, '#a8553c', {bottom: true, top: '#7a3f2e'})
  for (const x of [-0.3, 0, 0.3]) s.box(bx + x, by + 0.06, gz, 0.06, 0.32, 0.8, '#8a4632')
  blachy(s, 2.9, 2.5, 0.9, 0.7, 9, v)
  blachy(s, 2.9, 1.72, 0.9, 0.5, 5, v + 2)
  // Brama numer dwa, kwiaty i rower dyrektora
  for (const x of [-1.5, 0.7]) s.box(x, 0, 3.8, 0.2, 1.0, 0.16, T.cegla, {top: T.plyta})
  s.box(-0.4, 0.98, 3.8, 2.44, 0.1, 0.14, T.stal, {bottom: true})
  szyld(s, -0.4, 3.88, 'BRAMA NR 2', 0, 1.22, 0.2, T.biel, '#cf3a2e', {deep: 0.03, pad: 0.05, neon: 0.5})
  flowers(s, -1.84, 3.72, 0.4, 0.2)
  flowers(s, 1.04, 3.72, 0.4, 0.2)
  fence(s, -3.9, 3.85, -1.64, 3.85, 'prety', '#33506b', 0.34)
  fence(s, 0.84, 3.85, 3.9, 3.85, 'prety', '#33506b', 0.34)
  s.box(1.3, 0, 3.1, 0.6, 0.5, 0.5, T.krem, {top: '#8a4a38'})
  pane(s, wallOf(1.3, 3.1, 0.6, 0.5, 3), 0, 0.18, 0.3, 0.2, random, {frame: T.biel, lit: 1})
  srubaPomnik(s, 2.2, 3.3, 0.4)
  kontener(s, -1.5, 0, 1.8, 0.66, nth(['#2f78b7', '#c4392c', '#2f8a5c'], v), Math.PI / 2)
  spawacz(s, dx - 0.62, 0.14, dz + 2.62)
  for (const [i, [x, z]] of (
    [
      [-0.9, 3.2],
      [-0.6, 3.3],
      [-0.2, 2.6],
      [2.0, 2.4],
      [-1.3, -2.6]
    ] as const
  ).entries())
    figure(s, x, z, 0.31 + (i % 2) * 0.02, i % 2 ? '#e5822c' : '#33506b', {hair: '#f0bf2a'})
  for (const [x, z] of [
    [-1.75, 2.8],
    [3.7, 0.6],
    [-1.75, -3.5],
    [3.7, -3.5]
  ] as const)
    lampaMorska(s, x, z, 0, 1.0)
  mewa(s, 0.4, gy + 0.44, gz, 1)
  mewa(s, hx, h + 0.42, -2.0, random() * 6)
  // Wentylator na końcu hali kręci się nawet w niedzielę
  const fan = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 4; i++) fan.box(0, 0, 0, 0.44, 0.012, 0.07, '#c3cad0', {bottom: true})
  s.cylinder(hx, h + 0.02, hz + d / 2 - 0.12, 0.02, 0.3, T.stal, {sides: 5})
  return spin(s, {shape: fan, x: hx, y: h + 0.32, z: hz + d / 2 - 0.12, axis: 'y', spins: 240})
})

export const PORT_STOCZNIE: Record<string, (seed: number) => Shape> = {stocznia, 'stocznia-duza': stoczniaDuza}
