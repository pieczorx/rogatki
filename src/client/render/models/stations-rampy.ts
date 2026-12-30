import {Shape, shade, type Vec} from '../kit.ts'
import {
  ac,
  bin,
  canopy,
  door,
  dumpsters,
  figure,
  flatRoof,
  gableRoof,
  letters,
  neon,
  pane,
  parked,
  plate,
  shell,
  sign,
  slab,
  T,
  wall,
  wallOf
} from './miasto/klocki.ts'
import {chodnik} from './stations-autobus.ts'
import * as K from './stations-czesci.ts'
import {beczka, boki, bruk, jezdnia, kolo, mewa, poler, rampa, szlaban} from './stations-woda.ts'
import {widlowy} from './suwnice.ts'
import {beam, flat, stick} from './tools.ts'

/**
 * Rampy towarowe: sam towar, bez ludzi. Sterty, suwnice, dźwigi i wózki widłowe stawia `render/zapasy.ts` w miejscach
 * z sklady.ts, więc tu zostaje dla nich pusto. Nad torem ma być wolno: pilnuje tego `tests/modele-przystankow.test.ts`.
 */

type Work = K.Work

const BETON = ['#918b81', '#b9b3a8', '#aea89d', '#c2bcb1'] as const
const DECHY = ['#8a6238', '#b98a55', '#a87b48', '#c79a63'] as const

/** Szyna suwnicy wzdłuż toru */
const szyna = (s: Shape, long: number, y: number, z: number): void => {
  s.look({season: 'odsniezany'})
  s.box(0, y, z, long, 0.012, 0.1, '#7d7a78').box(0, y + 0.012, z, long, 0.018, 0.03, '#9aa4b2')
  for (const m of [-1, 1]) s.box(m * (long / 2 - 0.03), y, z, 0.05, 0.1, 0.07, '#d8322a')
  s.look()
}

/** Wysoki maszt z reflektorami: tu pracuje się także w nocy, choć nikt nie wie po co */
function maszt(w: Work, x: number, z: number, h: number, tyl = false): void {
  const {s, top} = w
  s.look({season: 'odsniezany'})
  s.box(x, top, z, 0.11, 0.05, 0.11, T.betonC)
  s.cylinder(x, top + 0.05, z, 0.03, h, '#8d97a5', {sides: 6, r2: 0.018})
  s.box(x, top + h + 0.03, z, 0.34, 0.03, 0.05, '#6d7684', {bottom: true})
  const k = tyl ? 1 : -1
  for (const e of [-0.12, 0, 0.12]) {
    s.box(x + e, top + h - 0.02, z + k * 0.03, 0.08, 0.075, 0.03, '#4d5566', {bottom: true})
    s.as(
      {neon: 1, season: 'czysty'},
      q => plate(q, wall(x + e, z + k * 0.045, tyl ? 0 : Math.PI, top + h - 0.012), 0, 0, 0.062, 0.058, '#fff3d6', 0.002)
    )
  }
  s.look()
  w.lamps.push({x, z: z + k * 0.5, r: 2.6, color: '#fff0cf', power: 1})
}

/** Pas w żółto-czarne ukosy na krawędzi rampy, licem w stronę toru albo ulicy */
function krawedz(s: Shape, x: number, y: number, z: number, long: number, h: number): void {
  const w = wall(x, z, Math.PI, y)
  const n = Math.max(2, Math.round(long / 0.09))
  s.look({season: 'odsniezany'})
  for (let i = 0; i < n; i++) plate(s, w, ((i + 0.5) / n - 0.5) * long, 0, long / n, h, i % 2 ? '#23262e' : '#f6c915', 0.003)
  s.look()
}

/** Stary kontener, który został, bo nikt nie pamięta, czyj był */
function kontener(s: Shape, x: number, y: number, z: number, long: number, color: string, napis: string, turn = 0): void {
  const q = new Shape().look({season: 'zwykly', gloss: 0.3})
  q.box(0, 0, 0, long, 0.32, 0.36, color, {top: shade(color, 1.12)})
  for (const side of [0, 1, 2, 3] as const) {
    const w = wallOf(0, 0, long, 0.36, side)
    const dl = side % 2 ? 0.36 : long
    const n = Math.round(dl / 0.075)
    for (let i = 0; i < n; i++) plate(q, w, -dl / 2 + ((i + 0.5) * dl) / n, 0.03, (dl / n) * 0.45, 0.26, shade(color, 0.86), 0.004)
    for (const b of [0, 0.295]) slab(q, w, 0, b, dl, 0.025, 0.008, shade(color, 0.7))
    if (side % 2 === 0) {
      plate(q, w, 0, 0.1, Math.min(long * 0.86, napis.length * 0.085), 0.13, color, 0.0045)
      letters(q, w, napis, 0, 0.165, 0.09, '#f4f1e8', {out: 0.006})
    }
  }
  s.add(q, x, y, z, turn)
}

// --- Kolej ---

/** Betonowa rampa z drewnianą krawędzią, suwnica z epoki i magazynier, który ją pamięta */
function ladownia(w: Work): void {
  const {s, v, top} = w
  K.apron(w, 6.96, 2.46, K.WORN, true)
  // Krawędź z podkładów, bo beton już się raz ukruszył
  s.look({season: 'odsniezany'})
  for (let i = 0; i < 17; i++) s.box(-3.27 + i * 0.408, top, 0.45, 0.39, 0.018, 0.12, DECHY[(i * 7 + v) % 4]!)
  szyna(s, 5.4, 0, -0.43)
  s.look({season: 'odsniezany'}).box(-0.55, top, 2.2, 5.3, 0.014, 0.05, '#8d97a5')
  // Magazyn z szerokim okapem i wagą przy wrotach
  const [x, z, sz, gl, h] = [2.62, 1.68, 1.5, 1.1, 0.68]
  const mur = ['#a5563f', '#8a6a48', '#9c6b4a', '#7a5a42'][v]!
  shell(s, x, top, z, sz, h, gl, mur, shade(mur, 0.92))
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, sz, gl, side, top)
    const dl = side % 2 ? gl : sz
    for (let i = 1; i < Math.round(dl / 0.11); i++) plate(s, q, -dl / 2 + i * 0.11, 0, 0.008, h, shade(mur, 0.76), 0.003)
    for (const a of [-dl / 2 + 0.03, dl / 2 - 0.03]) slab(s, q, a, 0, 0.05, h, 0.015, shade(mur, 1.25))
  }
  gableRoof(s, x, top + h, z, sz, 0.36, gl, '#6f5a50', {wall: mur, eave: 0.22, verge: 0.1})
  const front = wallOf(x, z, sz, gl, 2, top)
  slab(s, front, 0.28, 0.0, 0.52, 0.52, 0.03, '#6f4a2c')
  beam(s, [x - 0.52, top + 0.03, z - gl / 2 - 0.035], [x - 0.04, top + 0.49, z - gl / 2 - 0.035], 0.012, 0.03, '#c79a63')
  slab(s, front, 0.05, 0.53, 1.05, 0.02, 0.045, '#39424e', {bottom: true})
  pane(s, front, -0.45, 0.2, 0.24, 0.24, w.random, {frame: T.biel, lit: 1, bars: [1, 1], sill: T.biel})
  sign(s, front, 'WYDAJE ZENEK', 0, 0.62, 0.075, '#f4ead0', '#7a3b2a', {deep: 0.02, neon: 0.4})
  for (const e of [-0.68, 0.68]) stick(s, [x + e, top + 0.42, z - gl / 2], [x + e, top + 0.66, z - gl / 2 - 0.2], 0.016, '#6f4a2c')
  // Waga, na której wszystko waży tyle, ile trzeba
  s.box(1.72, top, 0.8, 0.26, 0.035, 0.24, '#4d5566', {top: '#8d97a5'})
  s.box(1.72, top + 0.035, 0.94, 0.05, 0.3, 0.04, '#4fa26a').box(1.72, top + 0.33, 0.93, 0.13, 0.12, 0.05, '#4fa26a', {bottom: true})
  s.as({neon: 0.3, season: 'czysty'}, q => plate(q, wall(1.72, 0.905, Math.PI), 0, top + 0.345, 0.1, 0.09, '#fbf3d4', 0.002))
  figure(s, 2.12, 0.74, 0.3, '#3f6b58', {y: top, hair: '#d8d2c4'})
  // Ławka z dwoma ładowaczami: czekają na towar od rana
  s.add(K.seat(), 3.2, top, 0.82)
  for (const e of [-0.08, 0.07]) figure(s, 3.2 + e, 0.8, 0.24, e > 0 ? '#2f6b8f' : '#c8322a', {y: top + 0.05, hair: '#5a4130'})
  bin(s.look(), 3.36, 1.02)
  // Skrzynia kierownika na środku: nikt nie wie, co w niej jest
  s.look({season: 'odsniezany'}).box(-3.2, top, 1.1, 0.3, 0.24, 0.3, '#a8753f', {top: '#c79a63'})
  for (const e of [-0.1, 0.1]) s.box(-3.2 + e, top, 0.945, 0.04, 0.24, 0.012, '#6f4a2c')
  s.add(beczka(), -3.22, top, 1.5).add(beczka(), -3.08, top, 1.64)
  s.look()
  K.posted(w, -3.0, top + 0.6, 2.3, 0.9, 0.15)
  w.boards.push({x, y: top + h + 0.13, z: z - gl / 2 - 0.235, w: 0.95, h: 0.14})
  K.lampAt(w, K.oldLamp(), 1.86, 1.2)
  K.lampAt(w, K.oldLamp(), -3.32, 0.74)
  K.lampAt(w, K.oldLamp(), -0.56, 2.36)
  w.lamps.push({x: x - 0.2, z: z - gl / 2 - 0.3, r: 1.5, color: '#ffce86', power: 0.9})
  K.birds(w, 3, 5)
}

/** Dwie suwnice na jednej szynie, wieża, maszty i kontener z kapciami */
function terminal(w: Work): void {
  const {s, v, top} = w
  K.apron(w, 10.96, 3.46, BETON)
  szyna(s, 9.6, 0, -0.43)
  s.look({season: 'odsniezany'}).box(-0.9, top, 2.5, 8.6, 0.014, 0.05, '#8d97a5')
  // Droga dla ciężarówek za składem
  flat(s, -0.6, top + 0.003, 3.02, 9.4, 0.72, '#6c6f78')
  for (let i = 0; i < 12; i++) flat(s, -5 + i * 0.78, top + 0.006, 3.02, 0.36, 0.028, '#f7f5ee')
  // Pola na sterty, z numerami
  for (let i = 0; i < 9; i++) flat(s, -5.115 + i * 1.0286, top + 0.004, 1.31, 0.022, 1.5, '#f6c915')
  s.look()
  // Wieża dyspozytora: widać z niej wszystko, więc woli nie patrzeć
  const [x, z] = [4.3, 1.5]
  const akcent = ['#e0502c', '#2f78b0', '#2f8a5c', '#d9a42a'][v]!
  shell(s, x, top, z, 0.62, 1.32, 0.62, '#eef0f1', '#dfe3e6')
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, 0.62, 0.62, side, top)
    plate(s, q, 0, 0.18, 0.62, 0.07, akcent, 0.004)
    for (const y of [0.42, 0.78]) pane(s, q, side % 2 ? 0 : 0.12, y, 0.18, 0.2, w.random, {frame: akcent})
  }
  door(s, wallOf(x, z, 0.62, 0.62, 2, top), -0.14, akcent, {wide: 0.17, h: 0.34, y: 0, frame: T.biel, lamp: true})
  s.look({season: 'odsniezany'}).box(x, top + 1.32, z, 0.98, 0.05, 0.98, '#8d97a5', {bottom: true})
  s.as({gloss: 0.9}, q => q.box(x, top + 1.37, z, 0.74, 0.27, 0.74, '#6fa3bd', {taper: 1.14, taperZ: 1.14}))
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, 0.78, 0.78, side, top)
    s.as({neon: 0.45, season: 'czysty'}, o => plate(o, q, 0, 1.39, 0.6, 0.06, '#ffdf9c', 0.004))
    for (const a of [-0.36, 0, 0.36]) slab(s, q, a, 1.37, 0.03, 0.27, 0.03, '#eef0f1')
  }
  flatRoof(s, x, top + 1.64, z, 0.92, 0.92, akcent, {h: 0.05})
  stick(s, [x + 0.2, top + 1.68, z], [x + 0.2, top + 2.12, z], 0.01, T.stal)
  neon(s, q => q.box(x + 0.2, top + 2.12, z, 0.035, 0.035, 0.035, '#ff4a35'))
  w.boards.push({x, y: top + 1.86, z: z - 0.42, w: 1.1, h: 0.18})
  for (const e of [-0.4, 0.4]) stick(s, [x + e, top + 1.68, z - 0.42], [x + e, top + 1.82, z - 0.42], 0.012, T.stal)
  // Kontenery, po które nikt nie przyjechał, i ten jeden otwarty, z kapciami
  const y2 = top + 0.325
  kontener(s, 3.32, top, 2.16, 0.82, '#2f8a6a', 'DO WCZORAJ')
  kontener(s, 3.32, y2, 2.16, 0.82, '#c9a22a', 'NIE RZUCAĆ')
  kontener(s, 5.06, top, 0.86, 0.72, '#b8483a', 'KAPCIE')
  kontener(s, 5.06, top, 2.24, 0.72, '#4d6f9c', 'TEŻ KAPCIE')
  for (const [px, pz, t, c] of [
    [4.5, 0.62, 0.4, '#d8622a'],
    [4.42, 0.82, 1.2, '#d8622a'],
    [4.62, 0.98, -0.5, '#4f8fc0']
  ] as const) {
    const but = (q: Shape): Shape => q.box(0, 0, 0, 0.13, 0.016, 0.062, '#f2eee4').box(0.03, 0.016, 0, 0.07, 0.034, 0.062, c, {taper: 0.8})
    s.add(but(new Shape()), px, top, pz, t)
  }
  // Ciągnik czeka na naczepę, a kierowca na numerek
  parked(s, 1.8, 3.02, Math.PI / 2, 12, 1, top + 0.006)
  s.look({season: 'odsniezany'}).box(-5.2, top, 3.18, 0.3, 0.44, 0.3, '#eef0f1', {top: akcent})
  s.as({gloss: 0.8}, q => {
    for (const side of [1, 2, 3] as const) plate(q, wallOf(-5.2, 3.18, 0.3, 0.3, side, top), 0, 0.2, 0.2, 0.15, T.szyba, 0.004, 1)
  })
  szlaban(w, -4.98, 3.32, 0.62, true)
  figure(s.look(), 3.86, 0.86, 0.29, '#f0a020', {y: top, hair: '#f0bf2a'})
  figure(s, -5.16, 0.96, 0.29, '#9ad03a', {y: top, hair: '#f4f1e8'})
  s.add(widlowy('#f0a82a'), 3.2, top, 0.96, 2.6)
  dumpsters(s, 5.1, 1.56, 2, -Math.PI / 2)
  maszt(w, -5.3, 1.4, 2.5)
  maszt(w, -1.0, 2.7, 2.7)
  maszt(w, 3.0, 2.72, 2.7)
  w.lamps.push({x, z: z - 0.7, r: 1.8, color: '#ffe2a8', power: 0.9})
}

// --- Ulica ---

/** Betonowy próg za sklepem, roleta i karteczka, że kierowca był */
function rampaZaSklepem(w: Work): void {
  const {s, v, top} = w
  chodnik(w, 0.98, 1.48)
  s.look({season: 'odsniezany'})
  // Niski podest na dwie palety, z gumowymi odbojami od ulicy
  s.box(0, top, 0.64, 0.92, 0.05, 0.36, BETON[1], {top: BETON[3]})
  krawedz(s, 0, top + 0.004, 0.46, 0.92, 0.042)
  s.look({season: 'odsniezany'})
  for (const e of [-0.42, 0.42]) s.box(e, top, 0.44, 0.06, 0.075, 0.035, '#26282f')
  // Tył sklepu
  const mur = ['#c9a27a', '#a4b89d', '#93acc2', '#c67c5b'][v]!
  const [z, gl, h] = [1.17, 0.58, 0.96]
  shell(s.look(), 0, top, z, 0.92, h, gl, mur, shade(mur, 0.93))
  const f = wallOf(0, z, 0.92, gl, 2, top)
  s.look({season: 'odsniezany'})
  slab(s, f, 0.12, 0.05, 0.5, 0.5, 0.012, '#5b6069')
  for (let i = 0; i < 8; i++) plate(s, f, 0.12, 0.06 + i * 0.059, 0.44, 0.05, i % 2 ? '#c3c9d0' : '#aeb5bd', 0.014)
  slab(s, f, 0.12, 0.54, 0.5, 0.06, 0.05, '#7d838d', {bottom: true})
  door(s, f, -0.31, T.zielen, {wide: 0.14, h: 0.34, y: 0.05, step: false, frame: T.biel, lamp: true})
  // „Byłem, nikogo nie zastałem”
  s.as({neon: 0.25, season: 'czysty'}, q => plate(q, f, 0.16, 0.24, 0.13, 0.1, '#fff6c9', 0.018))
  letters(s, f, 'BYŁEM', 0.16, 0.295, 0.028, '#c4302a', {out: 0.021})
  canopy(s, f, 0.06, 0.63, 0.76, 0.22, ['#cf3a2e', '#2f7f9a', '#e0a92e', '#3f9a6a'][v]!)
  sign(s, f, 'DOSTAWY', 0.02, 0.865, 0.07, '#1d3157', '#fff3d0', {deep: 0.02, neon: 0.7})
  flatRoof(s, 0, top + h, z, 0.92, gl, shade(mur, 0.75), {h: 0.06, over: 0.012})
  ac(s, 0.2, top + h, z + 0.06, 0.24)
  s.look({season: 'odsniezany'}).cylinder(-0.26, top + h, z + 0.1, 0.03, 0.22, T.stal, {sides: 7, top: T.czern})
  // Kot pilnuje rampy, bo ktoś musi
  s.as({season: 'czysty'}, q => {
    q
      .box(-0.38, top, 0.86, 0.045, 0.06, 0.06, '#e8a04a', {taper: 0.7})
      .box(-0.38, top + 0.055, 0.84, 0.045, 0.04, 0.045, '#f0b25a', {bottom: true})
    for (const e of [-0.013, 0.013]) q.box(-0.38 + e, top + 0.095, 0.84, 0.014, 0.018, 0.012, '#c8803a', {taper: 0.2})
  })
  for (const e of [-0.4, -0.08]) stick(s, [e, top, 0.95], [e, top + 0.3, 0.95], 0.008, '#39424e')
  w.boards.push({x: 0, y: top + h + 0.19, z: 0.9, w: 0.8, h: 0.13})
  for (const e of [-0.3, 0.3]) stick(s, [e, top + h, 0.9], [e, top + h + 0.17, 0.9], 0.009, '#39424e')
  w.lamps.push({x: 0, z: 0.7, r: 1.4, color: '#ffce86', power: 0.95})
  s.look()
}

/** Plac z wózkami, magazynek na dwa doki i termos wysoki jak wieża ciśnień */
function baza(w: Work): void {
  const {s, v, top} = w
  chodnik(w, 2.98, 2.47)
  s.look({season: 'odsniezany'})
  flat(s, -0.4, top + 0.002, 0.56, 2.1, 0.16, '#8a8c94')
  for (let i = 0; i < 9; i++) flat(s, -1.36 + i * 0.24, top + 0.004, 0.56, 0.12, 0.016, '#f6c915')
  s.look()
  // Magazynek: dwa doki na ulicę, a na dachu szyld
  const akcent = ['#d8622a', '#2f7f9a', '#3f9a6a', '#cf3a2e'][v]!
  const [x, z, sz, gl, h] = [0.74, 1.92, 1.4, 1.06, 0.72]
  shell(s, x, top, z, sz, h, gl, '#e9e4d6', '#dcd6c6')
  for (const side of [0, 1, 2, 3] as const) plate(s, wallOf(x, z, sz, gl, side, top), 0, h - 0.13, side % 2 ? gl : sz, 0.09, akcent, 0.004)
  flatRoof(s, x, top + h, z, sz, gl, akcent, {h: 0.06})
  const f = wallOf(x, z, sz, gl, 2, top)
  for (const [i, a] of [-0.36, 0.2].entries()) {
    slab(s, f, a, 0.04, 0.42, 0.46, 0.014, '#39424e')
    s.as({neon: 0.75, season: 'czysty'}, q => plate(q, f, a, 0.05, 0.34, 0.4, '#ffd89a', 0.0165))
    s.look({season: 'odsniezany'})
    for (let k = 0; k < 3 + i * 3; k++) plate(s, f, a, 0.42 - k * 0.05, 0.34, 0.045, k % 2 ? '#c3c9d0' : '#aeb5bd', 0.019)
    for (const e of [-0.2, 0.2]) slab(s, f, a + e, 0.02, 0.035, 0.1, 0.06, '#26282f')
    s.look()
    letters(s, f, String(i + 1), a, 0.54, 0.06, akcent, {out: 0.006, bold: 1.4})
  }
  slab(s, f, -0.08, 0, 1.16, 0.045, 0.1, BETON[1])
  door(s, f, 0.56, T.drewnoC, {wide: 0.15, h: 0.34, y: 0, frame: T.biel, step: false, lamp: true})
  ac(s, x + 0.35, top + h, z + 0.2, 0.26)
  // Termos: zapas kawy na cztery zmiany
  const [tx, tz] = [-1.1, 2.12]
  s.look({season: 'odsniezany', gloss: 0.5})
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const)
    beam(s, [tx + a * 0.19, top, tz + b * 0.19], [tx + a * 0.13, top + 0.62, tz + b * 0.13], 0.035, 0.035, '#4d5566')
  for (const y of [0.22, 0.44]) for (const e of [-1, 1]) {
    stick(s, [tx - 0.17, top + y, tz + e * 0.17], [tx + 0.17, top + y, tz + e * 0.17], 0.01, '#4d5566')
    stick(s, [tx + e * 0.17, top + y, tz - 0.17], [tx + e * 0.17, top + y, tz + 0.17], 0.01, '#4d5566')
  }
  s.lathe(
    tx,
    top + 0.6,
    tz,
    [
      [0.24, 0],
      [0.26, 0.05],
      [0.26, 0.24],
      [0.265, 0.25],
      [0.265, 0.4],
      [0.26, 0.41],
      [0.26, 0.6],
      [0.17, 0.72],
      [0.16, 0.78]
    ],
    ['#8d97a5', akcent, '#f4f1e8', '#f4f1e8', '#f4f1e8', akcent, '#c3c9d0', '#c3c9d0'],
    14
  )
  s.cylinder(tx, top + 1.38, tz, 0.2, 0.2, '#e4e7ea', {sides: 14, r2: 0.18, top: '#c3c9d0'})
  // Ucho kubka i para, bo kawa jest świeża od poniedziałku
  s.tube(
    [[tx + 0.18, top + 1.54, tz], [tx + 0.29, top + 1.54, tz], [tx + 0.29, top + 1.43, tz], [tx + 0.19, top + 1.42, tz]],
    0.018,
    '#c3c9d0',
    {sides: 5}
  )
  s.as({season: 'czysty', sway: 0.35}, q => {
    for (let i = 0; i < 3; i++) q.ico(tx + 0.03 * i, top + 1.66 + i * 0.1, tz, 0.05 + i * 0.018, '#eef0f1', {seed: i, jag: 0.12})
  })
  s.look()
  // Każda litera osobno, bo termos jest okrągły
  neon(
    s,
    q => {
      for (const strona of [Math.PI, Math.PI / 2, -Math.PI / 2])
        for (const [i, c] of [...'KAWA'].entries()) {
          const kat = strona + (i - 1.5) * 0.3
          letters(
            q,
            wall(tx + Math.sin(kat) * 0.262, tz + Math.cos(kat) * 0.262, kat, top),
            c,
            0,
            0.925,
            0.082,
            '#7a3b2a',
            {out: 0.006, bold: 1.3}
          )
        }
    },
    0.4
  )
  // Kierowcy przy termosie: przerwa trwa od otwarcia
  figure(s, -0.52, 2.2, 0.29, '#2f6b8f', {y: top, hair: '#c8322a'})
  figure(s, -0.34, 2.05, 0.28, '#7a8a5a', {y: top, hair: '#5a4130'})
  s.look({season: 'odsniezany'}).cylinder(-0.42, top, 1.94, 0.08, 0.13, '#a8753f', {sides: 8, top: '#d9b07a'})
  for (const e of [-0.03, 0.03]) s.cylinder(-0.42 + e, top + 0.13, 1.94, 0.014, 0.03, '#f4f1e8', {sides: 6, top: '#5a3a24'})
  s.look()
  w.boards.push({x, y: top + h + 0.21, z: z - gl / 2 + 0.05, w: 1.2, h: 0.17})
  for (const e of [-0.45, 0.45]) stick(s, [x + e, top + h, z - gl / 2 + 0.05], [x + e, top + h + 0.18, z - gl / 2 + 0.05], 0.011, '#39424e')
  K.lampAt(w, K.newLamp(), 1.36, 0.98)
  K.lampAt(w, K.newLamp(), -1.4, 0.44)
  w.lamps.push({x: x - 0.1, z: z - gl / 2 - 0.4, r: 1.7, color: '#ffd89a', power: 1})
}

/** Druga strona ulicy: znak z ciężarówką i palety, które kiedyś ktoś odbierze */
export function naprzeciwRampy(w: Work, long: number): void {
  const {s, v, top} = w
  chodnik(w, long - 0.02, 0.5)
  const x = long / 2 - 0.14
  s.look({season: 'odsniezany'})
  s.cylinder(x, top, 0.42, 0.011, 0.6, '#8d97a5', {sides: 6})
  s.bevel(x, top + 0.46, 0.42, 0.19, 0.19, 0.02, '#1f5f9f', {r: 0.007, bottom: true})
  for (const turn of [0, Math.PI]) {
    // Ciężarówka z piktogramu: skrzynia, kabina i dwa koła
    const q = wall(x, 0.42 + (turn ? -0.01 : 0.01), turn, top + 0.46)
    plate(s, q, -0.022, 0.075, 0.095, 0.062, '#f7f5ee', 0.003)
    plate(s, q, 0.052, 0.075, 0.042, 0.044, '#f7f5ee', 0.003)
    for (const a of [-0.045, 0.045]) plate(s, q, a, 0.052, 0.026, 0.026, '#f7f5ee', 0.003)
  }
  for (let i = 0; i < Math.round(long * 1.4); i++) {
    const px = -long / 2 + 0.24 + i * 0.36
    for (let k = 0; k < 1 + ((i + v) % 3); k++) {
      const y = top + k * 0.034
      for (const e of [-0.07, 0, 0.07]) s.box(px + e, y, 0.42, 0.026, 0.018, 0.13, '#8a5f36')
      s.box(px, y + 0.018, 0.42, 0.18, 0.012, 0.13, DECHY[(i + k) % 4]!, {bottom: true})
    }
    if (i > 2) break
  }
  s.look()
  w.boards.push({x: long > 2 ? 0.7 : 0.1, y: top + 0.46, z: 0.45, w: Math.min(0.6, long * 0.4), h: 0.1})
  for (const e of [-0.16, 0.16])
    stick(
      s,
      [(long > 2 ? 0.7 : 0.1) + e * Math.min(1, long), top, 0.45],
      [(long > 2 ? 0.7 : 0.1) + e * Math.min(1, long), top + 0.46, 0.45],
      0.008,
      '#39424e'
    )
  w.lamps.push({x: 0, z: 0.4, r: 1.2, color: '#ffce86', power: 0.7})
}

// --- Woda ---

/** Pomost z betonu na palach i nabrzeże na całą szerokość */
function pirs(w: Work, long: number, deep: number): void {
  const {s} = w
  boki(w, long, deep, BETON)
  bruk(w, -0.5, 0.5, 0.5, deep + 0.5, BETON)
  rampa(w)
  s.look({season: 'odsniezany'})
  s.box(0, 0.012, 0.46, 0.92, 0.02, 0.1, '#7b808c')
  for (const m of [-1, 1]) for (let x = 0.62; x < long / 2; x += 0.9) s.add(poler(), m * x, w.top, 0.6)
  s.look()
}

/** Nabrzeże ze starym dźwigiem: wieża na czterech nogach, a z góry widać morze */
function nabrzeze(w: Work): void {
  const {s, v, top} = w
  pirs(w, 3, 2)
  const kolor = '#d8432f'
  const [x, z, y] = [1.06, 0.98, 1.02]
  s.look({season: 'odsniezany', gloss: 0.3})
  const rog = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const
  for (const [a, b] of rog) {
    s.box(x + a * 0.26, top, z + b * 0.26, 0.13, 0.06, 0.13, '#23262e')
    beam(s, [x + a * 0.26, top + 0.05, z + b * 0.26], [x + a * 0.13, y - 0.05, z + b * 0.13], 0.055, 0.055, kolor)
  }
  for (const [i, [a, b]] of rog.entries()) {
    const [c, d] = rog[(i + 1) % 4]!
    const at = (p: number, q: number, t: number): Vec => [
      x + p * (0.26 - 0.13 * t),
      top + 0.05 + (y - 0.1 - top) * t,
      z + q * (0.26 - 0.13 * t)
    ]
    stick(s, at(a, b, 0.05), at(c, d, 0.5), 0.012, shade(kolor, 0.8))
    stick(s, at(a, b, 0.5), at(c, d, 0.95), 0.012, shade(kolor, 0.8))
    stick(s, at(a, b, 0.5), at(c, d, 0.5), 0.014, kolor)
  }
  s.box(x, y - 0.06, z, 0.46, 0.05, 0.46, '#4d5566', {bottom: true})
  // Schodki do kabiny, dokładnie o jeden za mało
  for (let i = 0; i < 8; i++) s.box(x + 0.32, top + 0.08 + i * 0.105, z + 0.02, 0.09, 0.01, 0.07, '#8d97a5', {bottom: true})
  for (const e of [-0.045, 0.045]) stick(s, [x + 0.32 + e, top, z + 0.02], [x + 0.32 + e, y - 0.05, z + 0.02], 0.009, '#8d97a5')
  s.look()
  // Buda bosmana
  const mur = ['#3f86c4', '#4fa26a', '#e0a92e', '#c8574a'][v]!
  const [bx, bz] = [0.16, 2.06]
  shell(s, bx, top, bz, 0.78, 0.46, 0.62, mur, shade(mur, 0.92))
  gableRoof(s, bx, top + 0.46, bz, 0.78, 0.22, 0.62, '#4b505b', {wall: '#f4f1e8', eave: 0.09, verge: 0.06})
  const f = wallOf(bx, bz, 0.78, 0.62, 2, top)
  door(s, f, 0.22, T.drewnoC, {wide: 0.15, h: 0.32, y: 0, step: false, frame: T.biel, lamp: true})
  pane(s, f, -0.12, 0.16, 0.24, 0.19, w.random, {frame: T.biel, lit: 1, bars: [1, 1], sill: T.biel})
  s.add(kolo(), bx + 0.4, top + 0.02, bz - 0.1, -Math.PI / 2, 0.8)
  w.boards.push({x: bx, y: top + 0.6, z: bz - 0.42, w: 0.74, h: 0.13})
  for (const e of [-0.28, 0.28]) stick(s, [bx + e, top + 0.46, bz - 0.38], [bx + e, top + 0.6, bz - 0.42], 0.009, '#39424e')
  // Beczki, sieć i mewa kierowniczka
  s.look({season: 'odsniezany'})
  for (const [px, pz] of [
    [-0.3, 2.3],
    [-0.16, 2.36],
    [-0.24, 2.18]
  ] as const)
    s.add(beczka(), px, top, pz)
  s.add(beczka(), -0.22, top + 0.14, 2.3)
  s.add(mewa(), -0.22, top + 0.28, 2.3, 2.4, 1.3).add(mewa(), -0.62, top + 0.09, 0.6, 1.2, 1.1)
  s.look()
  figure(s, -0.16, 1.32, 0.29, '#1d3157', {y: top, hair: '#f4f1e8'})
  K.lampAt(w, K.oldLamp(), 0.42, 1.5)
  K.lampAt(w, K.oldLamp(), -1.4, 0.72)
  w.lamps.push({x, z: 0.5, r: 1.9, color: '#ffe2a8', power: 0.9})
}

/** Dwie wielkie suwnice, plac na kontenery i kapitanat, w którym liczą do dziewięciuset */
function port(w: Work): void {
  const {s, v, top} = w
  pirs(w, 5, 3)
  s.look({season: 'odsniezany'})
  for (const m of [-1, 1]) for (const z of [0.66, 1.16]) s.box(m * 1.52, top, z, 1.9, 0.014, 0.05, '#8d97a5')
  jezdnia(w, 3, -0.44, 0.44)
  s.look({season: 'odsniezany'})
  for (let i = 0; i < 8; i++) flat(s, 0, 0.0145, 0.75 + i * 0.34, 0.028, 0.18, '#f7f5ee')
  for (const m of [-1, 1]) {
    for (let i = 0; i < 4; i++) flat(s, m * (0.75 + i * 0.58), top + 0.004, 1.85, 0.02, 1.3, '#f6c915')
    krawedz(s, m * 1.5, top - 0.075, 0.5, 1.96, 0.05)
  }
  s.look()
  // Kapitanat: szkło dookoła i zegar, który chodzi według Szanghaju
  const akcent = ['#2f78b0', '#e0502c', '#2f8a5c', '#d9a42a'][v]!
  const [x, z] = [1.55, 3.06]
  shell(s, x, top, z, 1.5, 0.5, 0.72, '#eef0f1', '#dfe3e6')
  for (const side of [0, 1, 2, 3] as const) {
    const q = wallOf(x, z, 1.5, 0.72, side, top)
    plate(s, q, 0, 0.4, side % 2 ? 0.72 : 1.5, 0.07, akcent, 0.004)
    for (const a of side % 2 ? [0] : [-0.5, 0, 0.5]) pane(s, q, a, 0.12, 0.3, 0.2, w.random, {frame: akcent})
  }
  flatRoof(s, x, top + 0.5, z, 1.5, 0.72, akcent, {h: 0.05})
  shell(s, x + 0.36, top + 0.5, z, 0.44, 0.62, 0.44, '#eef0f1', '#dfe3e6')
  s
    .look({season: 'odsniezany', gloss: 0.9})
    .box(x + 0.36, top + 1.12, z, 0.52, 0.24, 0.52, '#6fa3bd', {taper: 1.18, taperZ: 1.18, bottom: true})
  s.look()
  for (const side of [0, 1, 2, 3] as const)
    s.as({neon: 0.5, season: 'czysty'}, q => plate(q, wallOf(x + 0.36, z, 0.54, 0.54, side, top), 0, 1.14, 0.42, 0.05, '#ffdf9c', 0.012))
  flatRoof(s, x + 0.36, top + 1.36, z, 0.66, 0.66, akcent, {h: 0.045})
  stick(s, [x + 0.36, top + 1.4, z], [x + 0.36, top + 1.8, z], 0.01, T.stal)
  neon(s, q => q.box(x + 0.36, top + 1.8, z, 0.035, 0.035, 0.035, '#ff4a35'))
  w.boards.push({x: x - 0.32, y: top + 0.72, z: z - 0.3, w: 0.86, h: 0.17})
  for (const e of [-0.3, 0.3]) stick(s, [x - 0.32 + e, top + 0.52, z - 0.3], [x - 0.32 + e, top + 0.7, z - 0.3], 0.011, '#39424e')
  // Trzy kontenery, od których zaczęto liczenie, i rachmistrz z notesem
  kontener(s, -1.98, top, 3.16, 0.86, '#d8622a', 'NR 899')
  kontener(s, -1.98, top + 0.325, 3.16, 0.86, '#2f6db0', 'NR 900')
  kontener(s, -1.02, top, 3.16, 0.86, '#2f8a6a', 'NR 901 ?')
  figure(s, -0.62, 2.72, 0.29, '#f0a020', {y: top, hair: '#f4f1e8'})
  s.box(-0.6, top + 0.13, 2.66, 0.06, 0.075, 0.01, '#f4f1e8', {bottom: true})
  figure(s, 0.66, 2.74, 0.28, '#9ad03a', {y: top, hair: '#f0bf2a'})
  s.add(mewa(), -1.2, top + 0.32, 3.1, 0.4, 1.2).add(mewa(), 2.1, top + 0.55, 2.86, 2, 1.2)
  s.add(kolo(), 2.34, top, 0.86, -Math.PI / 2, 0.9)
  maszt(w, -2.33, 2.72, 2.5)
  maszt(w, 0.6, 3.3, 2.6)
  w.lamps.push({x: -1.5, z: 0.4, r: 2.2, color: '#fff0cf', power: 0.9})
  w.lamps.push({x: 1.5, z: 0.4, r: 2.2, color: '#fff0cf', power: 0.9})
}

export const RAMPY: Record<string, (w: Work) => void> = {
  'rail-ladownia': ladownia,
  'rail-terminal': terminal,
  'bus-rampa': rampaZaSklepem,
  'bus-baza': baza,
  'woda-nabrzeze': nabrzeze,
  'woda-kontenery': port
}
