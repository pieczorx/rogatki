import {type Linia, naLinii, PAS, type Przekroj} from '../../../shared/pasy.ts'
import {roadType} from '../../../shared/drogi.ts'
import {przekrojWezla, szkicWezla, typWezla, type TypWezla} from '../../../shared/wezly.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {carShape} from './cars.ts'
import {treeShape} from './nature.ts'
import {roadPicture} from './nawierzchnie.ts'

// Uproszczone drogi i węzły: duch pod wskaźnikiem i obrazki w panelu. Prawdziwe rysuje render/wezly.ts.

const ASFALT = '#5d616e'
const FARBA = '#f6f3ea'
const BETON = '#d8d2c4'

/** Pas jako wstęga ze strzałkami w stronę jazdy; punkt (ox, oy) trafia do środka modelu */
export function wstega(s: Shape, l: Linia, ox: number, oy: number, strzalki: boolean, grunt: (x: number, y: number) => number): void {
  const q = {x: 0, y: 0, z: 0, angle: 0}
  const at = (m: number, side: number, up: number): Vec => {
    naLinii(l, m, q)
    const [x, y] = [q.x - Math.sin(q.angle) * side, q.y + Math.cos(q.angle) * side]
    return [x - ox, (q.z || grunt(x, y)) + up, y - oy]
  }
  const half = PAS / 2 - 0.012
  const n = Math.max(1, Math.ceil(l.long / 0.3))
  for (let i = 0; i < n; i++) {
    const [a, b] = [(l.long * i) / n, (l.long * (i + 1)) / n]
    s.quad(at(a, -half, 0.04), at(a, half, 0.04), at(b, half, 0.04), at(b, -half, 0.04), ASFALT)
    naLinii(l, a, q)
    if (q.z < 0.1) continue
    s.quad(at(b, -half, -0.04), at(b, half, -0.04), at(a, half, -0.04), at(a, -half, -0.04), shade(ASFALT, 0.7))
    s.quad(at(a, half, -0.04), at(b, half, -0.04), at(b, half, 0.04), at(a, half, 0.04), BETON)
    s.quad(at(b, -half, -0.04), at(a, -half, -0.04), at(a, -half, 0.04), at(b, -half, 0.04), BETON)
  }
  if (!strzalki) return
  const ile = Math.max(1, Math.round(l.long / 1.4))
  for (let i = 0; i < ile; i++) {
    const m = (l.long * (i + 0.5)) / ile
    s.tri(at(m - 0.09, -0.075, 0.055), at(m - 0.09, 0.075, 0.055), at(m + 0.1, 0, 0.055), '#fff6d8')
  }
}

function pierscien(s: Shape, r0: number, r1: number, up: number, color: string): void {
  const at = (angle: number, m: number): Vec => [Math.cos(angle) * m, up, Math.sin(angle) * m]
  for (let i = 0; i < 40; i++) {
    const [a, b] = [(i / 40) * Math.PI * 2, ((i + 1) / 40) * Math.PI * 2]
    s.quad(at(b, r0), at(b, r1), at(a, r1), at(a, r0), color)
  }
}

const modele = new Map<string, Shape>()
/** Model węzła: środek w (0, 0), grunt na zerze */
export function modelWezla(type: TypWezla, turns = 0, n = 13, id = 0): Shape {
  const key = `${type.id} ${turns & 3} ${type.id === 'estakada' ? `${n} ${id}` : ''}`
  const known = modele.get(key)
  if (known) return known
  const s = new Shape()
  const szkic = szkicWezla(type, turns, n, id)
  const [cx, cy] = [szkic.w / 2, szkic.h / 2]
  for (const k of szkic.pasy) if (!k.zmiana) wstega(s, k.linia, cx, cy, !k.krzyz, () => 0)
  for (const f of szkic.filary) s.cylinder(f.x - cx, 0, f.y - cy, 0.07, Math.max(0.05, f.z - 0.05), BETON, {sides: 7})
  if (type.rondo) {
    for (const r of type.rondo.r) pierscien(s, r - PAS / 2 + 0.012, r + PAS / 2 - 0.012, 0.04, ASFALT)
    const wyspa = Math.min(...type.rondo.r) - PAS / 2 - 0.05
    s.cylinder(0, 0, 0, wyspa, 0.09, '#7fb24b', {sides: 24, top: '#8cc153'})
  }
  if (type.id === 'rondo-mini') {
    pierscien(s, 0.17, 0.45, 0.04, ASFALT)
    s.cylinder(0, 0.03, 0, 0.17, 0.05, FARBA, {sides: 18, r2: 0.12})
  }
  modele.set(key, s)
  return s
}

// --- Obrazki do panelu ---

const TRAWA = '#8fbd4c'
const TRAWA_C = '#97c552'
const obrazki = new Map<string, Shape>()
function raz(key: string, make: () => Shape): Shape {
  let s = obrazki.get(key)
  if (!s) obrazki.set(key, (s = make()))
  return s
}

/** Węzeł na kawałku trawy; pod estakadą biegnie tor, bo po to się ją stawia */
export const obrazWezla = (id: string, przekroj = 0): Shape =>
  raz(`wezel ${id} ${przekroj}`, () => {
    const type = typWezla(id)!
    const szkic = szkicWezla(type, 0, 13, przekroj)
    const [w, h] = type.id === 'rondo-mini' ? [2.4, 2.4] : [szkic.w + 0.6, Math.max(3, szkic.h + 0.6)]
    const s = new Shape()
    s.as({season: 'trawa'}, q => q.box(0, -0.14, 0, w, 0.14, h, TRAWA, {top: TRAWA_C}))
    // Dojazdy, żeby rondo nie wyglądało jak talerz na trawniku
    if (type.rondo || type.w === 1) {
      const r = type.rondo ? Math.max(...type.rondo.r) + PAS / 2 : 0.3
      for (const [x, z, long, deep] of [
        [(w / 2 + r) / 2, 0, w / 2 - r + 0.06, 0.58],
        [-(w / 2 + r) / 2, 0, w / 2 - r + 0.06, 0.58],
        [0, (h / 2 + r) / 2, 0.58, h / 2 - r + 0.06],
        [0, -(h / 2 + r) / 2, 0.58, h / 2 - r + 0.06]
      ] as const)
        s.box(x, 0, z, long, 0.036, deep, ASFALT)
    }
    if (type.id === 'estakada') {
      for (let i = 0; i < Math.floor(h / 0.24); i++) s.box(0, 0, -h / 2 + 0.12 + i * 0.24, 0.46, 0.04, 0.09, '#8a6a4a')
      for (const x of [-0.16, 0.16]) s.box(x, 0.04, 0, 0.04, 0.04, h, '#aab4c0')
    }
    s.add(modelWezla(type, 0, 13, przekroj))
    return s
  })

/** Kawałek drogi z autami: trzy pola wzdłuż osi X, a w poprzek tyle, ile zajmuje */
export const obrazDrogi = (kind: number, id: number): Shape =>
  raz(`droga ${kind} ${id}`, () => {
    const p = przekrojWezla(id)!
    const s = new Shape()
    const long = p.wide > 2 ? 4 : 3
    if (id === 0) s.add(roadPicture(kind, long))
    else {
      s.as({season: 'trawa'}, q => q.box(0, -0.14, 0, long, 0.14, p.wide + 0.3, TRAWA, {top: TRAWA_C}))
      jezdnia(s, p, long, roadType(kind).key === 'autostrada' ? '#4c5061' : ASFALT)
    }
    p.pasy.forEach((pas, i) => {
      if (pas.rodzaj === 'bus' || (p.pasy.length > 4 && i % 3 === 1)) return
      const auto = carShape(i * 5 + kind)
      s.add(auto, (((i * 7) % 5) / 5 - 0.4) * (long - 1), 0.035, pas.at - p.wide / 2, pas.way > 0 ? 0 : Math.PI)
    })
    return s
  })

function jezdnia(s: Shape, p: Przekroj, long: number, color: string): void {
  const z = (at: number): number => at - p.wide / 2
  s.box(0, 0, 0, long, 0.03, p.half * 2, color)
  const linia = (at: number, ciagla: boolean): void => {
    if (ciagla) s.box(0, 0.03, z(at), long, 0.004, 0.02, FARBA)
    else for (let x = -long / 2 + 0.2; x < long / 2; x += 0.5) s.box(x, 0.03, z(at), 0.26, 0.004, 0.02, FARBA)
  }
  linia(p.wide / 2 - p.half + 0.03 + p.awaryjny, true)
  linia(p.wide / 2 + p.half - 0.03 - p.awaryjny, true)
  for (const [i, b] of p.pasy.entries()) {
    const a = p.pasy[i - 1]
    if (b.rodzaj === 'bus') s.box(0, 0.03, z(b.at), long, 0.002, PAS - 0.03, '#a5544a')
    if (!a) continue
    const mid = (a.at + b.at) / 2
    if (a.way === b.way) linia(mid, false)
    else if (p.srodek === 'linia') for (const k of [-0.016, 0.016]) linia(mid + k, true)
    else srodek(s, p, long, z(mid), b.at - a.at - PAS)
  }
}

function srodek(s: Shape, p: Przekroj, long: number, z: number, wide: number): void {
  if (p.srodek === 'bariera') {
    s.box(0, 0.03, z, long, 0.1, 0.05, BETON, {taperZ: 0.5})
    return
  }
  s.box(0, 0.03, z, long, 0.03, wide, BETON).box(0, 0.06, z, long, 0.01, wide - 0.05, '#7fb24b')
  if (p.srodek === 'torowisko')
    for (const m of [-0.23, 0.23]) for (const k of [-0.09, 0.09]) s.box(0, 0.07, z + m + k, long, 0.012, 0.022, '#8e98a6')
  else for (let x = -long / 2 + 0.5; x < long / 2; x += 1) s.add(treeShape('krzak', x * 2 + 9), x, 0.06, z, x, 0.7)
}
