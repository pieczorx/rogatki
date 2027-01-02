import {clamp, type Dir, DX, DY, hasDir, opposite, type Point, turn} from '../../shared/geo.ts'
import {plaster, punktPlastra} from '../../shared/pasy.ts'
import {hash} from '../../shared/random.ts'
import {type Rura, SCIANA, szerokaRura} from '../../shared/tunele.ts'
import {isRock} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {type Kartka, Pedzel, poziom, rysujPlaster} from './jezdnie.ts'
import {Shape, shade, type Vec} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {flank, TUBE, VAULT} from './models/portals.ts'
import {AKCENTY, DACH, grafiti, SKOS, STROP, szerokiPortal, TRAWA, wentylator, wyjscie} from './models/portalSzeroki.ts'
import {murawa} from './paleta.ts'
import type {Pen} from './tracks.ts'

// Tunel szerokiej drogi: jedna betonowa skrzynia na całą jezdnię, z rzędem filarów między kierunkami.
// Zwykłą rurę na jeden tor albo jedną jezdnię rysuje tunnel.ts.

const PLYTKI = ['#efe8d6', '#e9e1cd', '#f3eddd'] as const
const MURAWA = ['#7f8f49', '#93954f', '#869a4c'] as const

/** Otwór w ścianie na końcu tunelu: środek od osi i połowa szerokości; `luk` to sklepienie zwykłej rury */
interface Otwor {
  o: number
  half: number
  luk: boolean
}
interface Kraniec {
  /** Którym końcem plastra jest: 0 albo 1 */
  t: 0 | 1
  d: Dir
  co: 'dalej' | 'wylot' | 'sciana'
  otwory: readonly Otwor[]
  /** Ścianę na końcu widać też z zewnątrz, bo obok nie ma już skały */
  zewnatrz?: boolean
}

const pola = ({x, y, dir, przekroj}: Rura): Point[] => {
  const r = turn(dir, 2)
  return Array.from({length: przekroj.wide}, (_, i) => ({x: x + DX[r] * i, y: y + DY[r] * i}))
}
const srodekDrogi = ({x, y, przekroj}: Rura, r: Dir): number => x * DX[r] + y * DY[r] + ((przekroj.wide - 1) / 2) * (DX[r] + DY[r])

/** Co jest za końcem plastra: ten sam tunel, wyjście na świat czy skała z otworem na węższą drogę */
function kraniec(q: Rura, t: 0 | 1): Kraniec {
  const d = t ? q.dir : opposite(q.dir)
  const r = turn(q.dir, 2)
  const za = pola(q).map(p => ({p, n: {x: p.x + DX[d], y: p.y + DY[d]}}))
  const obok = za.map(({n}) => szerokaRura(world, n.x, n.y)).find(k => k !== null)
  if (obok && obok.przekroj.id === q.przekroj.id && obok.dir === q.dir && srodekDrogi(obok, r) === srodekDrogi(q, r))
    return {t, d, co: 'dalej', otwory: []}
  const otwory: Otwor[] = []
  let droga = false
  for (const [i, {p, n}] of za.entries()) {
    if (!hasDir(world.road(p.x, p.y), d)) continue
    droga = true
    const k = szerokaRura(world, n.x, n.y)
    if (k) otwory.push({o: srodekDrogi(k, r) - srodekDrogi(q, r), half: k.przekroj.wide / 2 - SCIANA, luk: false})
    else if (isRock(world.kind(n.x, n.y))) otwory.push({o: i - (q.przekroj.wide - 1) / 2, half: TUBE.half, luk: true})
  }
  const skala = za.every(({n}) => isRock(world.kind(n.x, n.y)))
  return {t, d, co: otwory.length || (skala && !droga) ? 'sciana' : 'wylot', otwory, zewnatrz: !skala}
}

export interface Swiatla {
  bulbs: Vec[]
  mouths: {at: Vec}[]
}

/** Nad którymi miejscami jezdni wiszą lampy: nad środkiem każdego kierunku */
const rzedyLamp = ({przekroj: p}: Rura): number[] => {
  if (p.srodek === 'linia') return p.wide > 1 ? [-p.wide / 4, p.wide / 4] : [0]
  const o = (p.przerwa + p.half) / 2
  return [-o, o]
}

const wDrodze = (q: Rura, n: number): Rura => ({...q, x: q.x + DX[q.dir] * n, y: q.y + DY[q.dir] * n})

/** Lampy i wyloty w zasięgu trzech pól */
function swiatla(q: Rura, at: Pedzel['at']): Swiatla {
  const out: Swiatla = {bulbs: [], mouths: []}
  const z = (o: number, t: number): number => at(o, t).z!
  for (const way of [1, -1] as const)
    for (let n = way > 0 ? 0 : 1; n <= 3; n++) {
      const k = szerokaRura(world, q.x + DX[q.dir] * n * way, q.y + DY[q.dir] * n * way)
      if (!k || k.przekroj.id !== q.przekroj.id || k.dir !== q.dir) break
      const tam = wDrodze(q, n * way)
      for (const o of rzedyLamp(q)) {
        const p = punktPlastra({...tam, przod: null, tyl: null, slepy: {przod: false, tyl: false}}, o, 0.5)
        out.bulbs.push([p.x, z(0, 0.5) + STROP - 0.08, p.y])
      }
      for (const t of [0, 1] as const) {
        if (kraniec(tam, t).co !== 'wylot') continue
        const half = q.przekroj.wide / 2
        for (let o = -half + 0.5; o < half; o++) {
          const p = punktPlastra({...tam, przod: null, tyl: null, slepy: {przod: false, tyl: false}}, o, t)
          out.mouths.push({at: [p.x, z(0, t) + 0.6, p.y]})
        }
      }
    }
  return out
}

/**
 * Rysuje plaster szerokiego tunelu: `s` to wnętrze, `dach` to, co wystaje z góry, a `pen` portal i głazy przed nią.
 * Zwraca światła, które trzeba wypiec w ściankach wnętrza.
 */
export function rysujSzeroki(s: Shape, dach: Shape, pen: Pen, lamps: Lamp[], q: Rura): Swiatla {
  const {przekroj: p, dir} = q
  const pl = plaster(world, q.x, q.y)!
  const r = turn(dir, 2)
  const W = p.wide / 2 - SCIANA
  const krance = [kraniec(q, 0), kraniec(q, 1)] as const
  const poza = (p.wide - 1) / 2
  const at = (o: number, t: number): Point & {z: number} => {
    const m = punktPlastra(pl, o, t)
    const c = punktPlastra(pl, clamp(o, -poza, poza), t)
    const wSrodku = poziom(c.x, c.y)
    // Przy wylocie jezdnia schodzi się z drogą przed górą, a tamta patrzy też na grunt obok siebie
    const far = Math.min(...krance.map(k => (k.co === 'wylot' ? Math.abs(k.t - t) : 1)))
    return {...m, z: far < 0.5 ? poziom(m.x, m.y) * (1 - far * 2) + wSrodku * far * 2 : wSrodku}
  }
  const rytm = (dir === 0 || dir === 4 ? q.y : q.x) & 0xffff
  const akcent = AKCENTY[hash(dir === 0 || dir === 4 ? q.x : q.y, p.id, 19) % AKCENTY.length]!

  const k: Kartka = {
    s,
    batch: {add: (shape, x, y, z, a, scale) => void s.add(shape, x, y, z, a, scale)},
    lamps: [],
    high: false,
    street: () => false,
    tunel: {
      at,
      // Chodnik dla obsługi: od krawędzi jezdni do samej ściany
      bok(b, edge, side) {
        const mur = side * W
        b.sciana(edge, 0, 1, 0, 0.062, '#e0b04a', -side as 1 | -1)
        b.pas(side > 0 ? edge : mur, side > 0 ? mur : edge, 0, 1, 0.062, '#a8a49a')
        for (const t of [0, 1] as const) {
          const e = typeof edge === 'number' ? edge : edge(t)
          b.czolo(Math.min(e, mur), Math.max(e, mur), t, -0.1, 0.062, '#8a867f', t ? 1 : -1)
        }
      }
    }
  }
  const b = new Pedzel(k, at, 4)
  rysujPlaster(k, q.x, q.y)

  // --- Ściany i strop ---
  const odcinki = 4
  for (let i = 0; i < odcinki; i++) {
    const [t0, t1] = [i / odcinki, (i + 1) / odcinki]
    for (const side of [-1, 1] as const) {
      const mur = side * W
      const lico = -side as 1 | -1
      const h = hash(rytm * 4 + i, side, 41)
      b.sciana(mur, t0, t1, -0.02, 0.2, shade('#8a867f', 0.95 + (h % 3) * 0.04), lico)
      b.sciana(mur, t0, t1, 0.2, 0.46, PLYTKI[h % 3]!, lico)
      b.sciana(mur, t0, t1, 0.46, 0.72, PLYTKI[(h >>> 3) % 3]!, lico)
      b.sciana(mur, t0, t1, 0.72, 0.79, akcent, lico)
      b.sciana(mur, t0, t1, 0.79, STROP - SKOS, shade('#b3b0a8', 0.96 + ((h >>> 6) % 3) * 0.03), lico)
      // Ścięty róg i strop patrzą w dół, więc rogi idą w odwrotnej kolejności
      const skos = [
        [mur, t0, STROP - SKOS],
        [mur, t1, STROP - SKOS],
        [mur - side * SKOS, t1, STROP],
        [mur - side * SKOS, t0, STROP]
      ] as const
      b.plat(side > 0 ? [...skos].reverse() : skos, '#a39f96')
    }
    const c = shade('#8f8b84', 0.97 + (hash(rytm * 4 + i, 7) % 3) * 0.03)
    b.plat(
      [
        [-W + SKOS, t1, STROP],
        [W - SKOS, t1, STROP],
        [W - SKOS, t0, STROP],
        [-W + SKOS, t0, STROP]
      ],
      c
    )
  }

  /** Klocek ustawiony wzdłuż drogi: `wO` w poprzek, `wT` wzdłuż */
  const klocek = (o: number, t: number, up: number, wO: number, h: number, wT: number, color: string): void => {
    const [x, y, z] = b.punkt(o, t, up)
    const wzdluzZ = dir === 0 || dir === 4
    s.box(x, y, z, wzdluzZ ? wO : wT, h, wzdluzZ ? wT : wO, color, {bottom: true})
  }
  /** Rzecz na ścianie, przodem do jezdni */
  const naScianie = (shape: Shape, side: 1 | -1, t: number, up: number): void => {
    const [x, y, z] = b.punkt(side * W, t, up)
    s.add(shape, x, y, z, Math.atan2(-DX[r] * side, -DY[r] * side))
  }

  // --- Lampy, filary i wyposażenie ---
  for (const o of rzedyLamp(q)) {
    klocek(o, 0.5, STROP - 0.03, 0.11, 0.03, 0.62, '#5b636e')
    s.as({neon: 1}, () => klocek(o, 0.5, STROP - 0.045, 0.075, 0.016, 0.56, '#fff0c8'))
    if (rytm % 2 === 0) {
      const m = b.at(o, 0.5)
      lamps.push({x: m.x, z: m.y, r: 2.4, color: '#ffdca4', power: 0.9})
    }
  }
  const zweza = pl.przod !== null || pl.tyl !== null
  if (p.srodek !== 'linia' && !zweza) {
    const rzad = p.srodek === 'torowisko' ? [-p.przerwa + 0.09, p.przerwa - 0.09] : [0]
    for (const o of rzad) {
      klocek(o, 0.5, 0.02, 0.1, STROP - 0.02, 0.17, '#cfcbc1')
      klocek(o, 0.5, STROP - 0.09, 0.16, 0.09, 0.3, '#b9b5ab')
      for (let i = 0; i < 4; i++) klocek(o, 0.5, 0.13 + i * 0.07, 0.108, 0.07, 0.178, i % 2 ? '#2b2c33' : '#f0c52a')
    }
  }
  for (const side of [-1, 1] as const) {
    // Odblask co plaster, żeby było widać, dokąd biegnie ściana
    s.as({neon: 0.8}, () => klocek(side * (W - 0.012), 0.02, 0.27, 0.02, 0.035, 0.05, side > 0 ? '#ff8a3a' : '#f4f1e8'))
    // Kable na drabince pod stropem
    for (const [h, c] of [
      [0.9, '#c4452f'],
      [0.925, '#2b2c33'],
      [0.95, '#2f78b7']
    ] as const)
      klocek(side * (W - 0.02), 0.5, h, 0.014, 0.014, 1, c)
  }
  if (!zweza) {
    if (rytm % 7 === 3) naScianie(wyjscie(), 1, 0.5, 0.05)
    if (rytm % 7 === 0) naScianie(wyjscie(), -1, 0.5, 0.05)
    if (rytm % 11 === 5) naScianie(grafiti(), -1, 0.5, 0)
  }
  if (rytm % 4 === 1 && W > 0.6) {
    const obrot = Math.atan2(-DY[dir], DX[dir])
    for (const o of rzedyLamp(q)) {
      const [x, y, z] = b.punkt(o + (o < 0 ? -0.26 : 0.26), 0.5, STROP - 0.12)
      s.add(wentylator(), x, y, z, obrot)
    }
  }

  for (const e of krance) {
    if (e.co === 'sciana') koniecSkrzyni(b, W, e)
    if (e.zewnatrz && e.co === 'sciana') {
      // Ten sam mur od strony łąki
      const mur = new Pedzel({...k, s: dach}, at, 1)
      koniecSkrzyni(mur, p.wide / 2, e, e.t ? 1 : -1)
    }
    if (e.co === 'wylot') wylot(pen, lamps, q, e, at)
  }
  galeria(dach, q, at)
  return swiatla(q, at)
}

/** Ściana na końcu szerokiej skrzyni, z otworami na węższe drogi, które idą dalej w skałę. Zwykle patrzy do środka. */
function koniecSkrzyni(b: Pedzel, W: number, e: Kraniec, way: 1 | -1 = e.t ? -1 : 1): void {
  let wolne: [number, number][] = [[-W, W]]
  for (const {o, half} of e.otwory)
    wolne = wolne.flatMap(([p, q]): [number, number][] => [
      [p, Math.min(q, o - half)],
      [Math.max(p, o + half), q]
    ])
  for (const [p, q] of wolne)
    if (q - p > 0.01) {
      b.czolo(p, q, e.t, -0.02, 0.2, '#8a867f', way)
      b.czolo(p, q, e.t, 0.2, STROP, '#b3b0a8', way)
    }
  for (const {o, luk} of e.otwory)
    if (luk)
      for (let i = 1; i < VAULT.length; i++) {
        const [[a, ya], [c, yc]] = [VAULT[i]!, VAULT[i - 1]!]
        const [u, v] = way > 0 ? ([[c, yc], [a, ya]] as const) : ([[a, ya], [c, yc]] as const)
        if (Math.min(ya, yc) >= STROP) continue
        b.k.s.quad(
          b.punkt(o + u[0], e.t, Math.min(STROP, u[1])),
          b.punkt(o + v[0], e.t, Math.min(STROP, v[1])),
          b.punkt(o + v[0], e.t, STROP),
          b.punkt(o + u[0], e.t, STROP),
          '#b3b0a8'
        )
      }
}

/** Portal na krawędzi góry i głazy po jego bokach */
function wylot(pen: Pen, lamps: Lamp[], q: Rura, e: Kraniec, at: (o: number, t: number) => Point & {z: number}): void {
  const {przekroj: p} = q
  // W głąb góry patrzy się od końca do środka
  const wGlab = opposite(e.d)
  const wPrzod = wGlab === q.dir
  const obrot = Math.atan2(-DY[wGlab], DX[wGlab])
  const prawo = turn(wGlab, 2)
  const m = at(0, e.t)
  const lewe = p.pasy.findLastIndex(k => k.way < 0)
  const dwie = lewe >= 0 && lewe < p.pasy.length - 1
  const pasy = p.pasy.map(k => ({z: (wPrzod ? 1 : -1) * (k.at - p.wide / 2), wjazd: k.way > 0 === wPrzod}))
  const v = hash(q.x + (e.t ? 7 : 0), q.y, 5)
  const trawa = murawa(TRAWA, Math.floor(m.x), Math.floor(m.y))
  pen.put(szerokiPortal({wide: p.wide, pasy, srodek: dwie && p.srodek !== 'linia' ? 0 : null, trawa, v}), m.x, m.z, m.y, obrot)
  const brzeg = p.wide / 2
  // Grunt przed samym wylotem bywa wyższy niż droga i jest tam wycięty, więc pod spodem leży próg
  const prog = (o: number, f: number): Vec => {
    const [x, y] = [m.x + DX[prawo] * o + DX[e.d] * f, m.y + DY[prawo] * o + DY[e.d] * f]
    return [x, poziom(x, y) + (Math.abs(o) > brzeg - 0.01 ? -0.02 : 0.004), y]
  }
  for (let i = 0; i < p.wide * 2; i++)
    for (const f of [-0.1, 0.25]) {
      const [a, c] = [-brzeg + i / 2, -brzeg + (i + 1) / 2]
      pen.s.quad(prog(a, f + 0.3), prog(c, f + 0.3), prog(c, f), prog(a, f), '#a99c84')
    }
  for (const side of [-1, 1] as const) {
    const o = side * (brzeg + 0.5)
    const [x, y] = [m.x + DX[prawo] * o + DX[e.d] * 0.5, m.y + DY[prawo] * o + DY[e.d] * 0.5]
    const [tx, ty] = [Math.floor(x), Math.floor(y)]
    // Obok biegnie druga droga albo ktoś tam mieszka
    if (world.road(tx, ty) || world.rail(tx, ty) || world.tram(tx, ty) || world.blocked(tx, ty)) continue
    const dalej = side * (brzeg - 0.42)
    const glazy = flank(v >>> (side > 0 ? 3 : 6), side, Math.max(0, m.z - world.level(tx, ty)))
    pen.put(glazy, m.x + DX[prawo] * dalej, m.z, m.y + DY[prawo] * dalej, obrot)
  }
  for (let o = -brzeg + 0.5; o < brzeg; o++)
    lamps.push({x: m.x + DX[prawo] * o + DX[e.d] * 0.5, z: m.y + DY[prawo] * o + DY[e.d] * 0.5, r: 2.2, color: '#ffe2b0', power: 1})
}

/**
 * Tam, gdzie góra jest jeszcze niska, skrzynia wystaje z ziemi. Dostaje wtedy własny dach z łąką i ściany z oknami,
 * jak galeria, która w górach chroni drogę przed kamieniami.
 */
function galeria(s: Shape, q: Rura, at: (o: number, t: number) => Point & {z: number}): void {
  const H = q.przekroj.wide / 2
  const grunt = (o: number, t: number): number => {
    const m = at(o, t)
    return world.gen.height(m.x, m.y) - m.z
  }
  const ile = Math.max(2, q.przekroj.wide * 2)
  const rzad = Array.from({length: ile + 1}, (_, i) => -H + (i * 2 * H) / ile)
  if (!rzad.some(o => [0, 0.5, 1].some(t => grunt(o, t) < DACH + 0.12))) return
  const punkt = (o: number, t: number): Vec => {
    const m = at(o, t)
    const brzeg = Math.abs(o) > H - 0.01
    // Ten sam róg w sąsiednim plastrze musi trafić w to samo miejsce
    const h = (hash(Math.round(m.x * 8), Math.round(m.y * 8), 51) & 255) / 255
    return [m.x, m.z + (brzeg ? DACH - 0.06 : DACH + h * 0.1 + 0.08 * (1 - (o / H) ** 2)), m.y]
  }
  const zielen = MURAWA.map(c => murawa(c, q.x, q.y))
  s.look({season: 'trawa'})
  for (const [t0, t1] of [
    [0, 0.5],
    [0.5, 1]
  ] as const)
    for (let i = 0; i < ile; i++) {
      const [a, c] = [rzad[i]!, rzad[i + 1]!]
      const h = hash(q.x * 7 + i, q.y, Math.round(t0 * 2) + 61)
      s.tri(punkt(a, t0), punkt(c, t0), punkt(c, t1), zielen[h % 3]!).tri(punkt(a, t0), punkt(c, t1), punkt(a, t1), zielen[(h >>> 4) % 3]!)
    }
  const h = hash(q.x, q.y, 71)
  if (h % 3 === 0 && zielen[0] === MURAWA[0]) {
    const [x, y, z] = punkt(((h >>> 4) % 7) / 7 - 0.4, 0.5)
    s.look({season: 'lisc', hue: h & 31, sway: 0.12})
    s.ico(x, y + 0.08, z, 0.14, ['#6d8f3f', '#7c9e48', '#5d8038'], {jag: 0.24, seed: h & 63, squash: 0.85})
  }
  s.look()
  const r = turn(q.dir, 2)
  for (const side of [-1, 1] as const) {
    if (![0, 0.5, 1].some(t => grunt(side * H, t) < DACH)) continue
    const [a, c] = side > 0 ? [0, 1] : [1, 0]
    const rog = (t: number, up: number): Vec => {
      const m = at(side * H, t)
      return [m.x, m.z + up, m.y]
    }
    s.quad(rog(a, -0.9), rog(c, -0.9), rog(c, DACH - 0.06), rog(a, DACH - 0.06), '#b3aea4')
    // Okno galerii i gzyms; ściana patrzy na zewnątrz
    const plyta = new Shape()
    plyta.box(0, DACH - 0.13, 0.02, 1, 0.07, 0.06, '#d8d3c9', {bottom: true})
    plyta.box(-0.5, -0.6, 0.02, 0.09, DACH + 0.5, 0.06, '#c6c1b7')
    plyta.box(0, 0.5, 0.008, 0.56, 0.36, 0.02, '#8a867f', {bottom: true})
    plyta.as({glow: 0.9}, k => k.box(0, 0.53, 0.014, 0.5, 0.3, 0.02, '#4a5a66', {bottom: true}))
    plyta.box(0, 0.53, 0.028, 0.025, 0.3, 0.012, '#8a867f')
    const m = at(side * H, 0.5)
    s.add(plyta, m.x, m.z, m.y, Math.atan2(DX[r] * side, DY[r] * side))
  }
}
