import {bridgeType} from '../../../shared/catalog/mosty.ts'
import {countDirs, type Dir, dirsOf, distance, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey} from '../../../shared/geo.ts'
import {brakingDistance, distanceToTile, headingAt, poseAt, tileAt, tilesIn} from '../../../shared/motion.ts'
import {PRZEZ_ULICE_MS} from '../../../shared/sekrety/scenki.ts'
import {isRock, isWater} from '../../../shared/worldgen.ts'
import type {Game} from '../../game.ts'
import type {Player, Station, Train} from '../../types.ts'
import {kursuje, naPeronie, peronyObok, specjalnieZaczeka, zajety} from './ludzie.ts'
import {blisko, puscRuch, saZajete, trwa, type Trwa, trwajace, wystaw, zajetePrzezScenke, zmien} from './scenki.ts'

// Easter eggi zwierząt. Kto wchodzi na drogę albo na tory, ten schodzi z nich sam po kilkunastu sekundach.

const S = 1000
const MIN = 60 * S

// --- Szukanie miejsca ---

/** Pola wokół gracza w losowej kolejności, od `od` do `po` pól od niego */
export function* wokol(g: Game, p: Point, od: number, po: number, prob = 60): Generator<Point> {
  for (let i = 0; i < prob; i++) {
    const a = g.random() * Math.PI * 2
    const r = od + Math.sqrt(g.random()) * (po - od)
    yield {x: Math.floor(p.x + Math.cos(a) * r), y: Math.floor(p.y + Math.sin(a) * r)}
  }
}
/** Trawa, po której da się przejść i na której nic nie stoi */
export const wolne = (g: Game, x: number, y: number): boolean =>
  g.canStand(x + 0.5, y + 0.5) &&
  !g.world.blocked(x, y) &&
  !isWater(g.world.kind(x, y)) &&
  !g.world.road(x, y) &&
  !g.world.rail(x, y) &&
  !g.world.tram(x, y)

/** Prosty kawałek zwykłej ulicy z chodnikiem po obu stronach */
function ulica(g: Game, p: Player): {x: number; y: number; d: Dir} | null {
  const {world: w} = g
  for (const q of wokol(g, p, 3, 10, 120)) {
    const mask = w.road(q.x, q.y)
    if (countDirs(mask) !== 2 || w.pasy(q.x, q.y) || w.rail(q.x, q.y) || w.tram(q.x, q.y) || isWater(w.kind(q.x, q.y))) continue
    const d = dirsOf(mask)[0]!
    if (isDiagonal(d) || !hasDir(mask, opposite(d)) || w.podEstakada(q.x, q.y) || w.stationAt.has(tileKey(q.x, q.y))) continue
    const bok = ((d + 2) & 7) as Dir
    if ([bok, opposite(bok)].every(b => !w.road(q.x + DX[b], q.y + DY[b]) && g.canStand(q.x + DX[b] + 0.5, q.y + DY[b] + 0.5)))
      return {...q, d: bok}
  }
  return null
}

/** Przez ulicę: z jednego chodnika na drugi, a droga jest przez ten czas zamknięta */
function przezUlice(g: Game, p: Player, co: 'kaczki-gesiego' | 'jez-ze-stopem'): Trwa | null {
  const u = ulica(g, p)
  if (!u) return null
  const [cx, cy, dx, dy] = [u.x + 0.5, u.y + 0.5, DX[u.d], DY[u.d]]
  return wystaw(g, {
    co,
    x: cx,
    y: cy,
    kat: Math.atan2(dy, dx),
    tor: [
      [cx - dx * 0.95, cy - dy * 0.95],
      [cx + dx * 0.95, cy + dy * 0.95]
    ],
    do: g.time + PRZEZ_ULICE_MS + 2 * S,
    pola: [tileKey(u.x, u.y)],
    widac: {po: 2500, zasieg: 13}
  })
}
export const kaczki = (g: Game, p: Player): Trwa | null => przezUlice(g, p, 'kaczki-gesiego')
export const jez = (g: Game, p: Player): Trwa | null => przezUlice(g, p, 'jez-ze-stopem')

// --- Krowa i dzik na peronie ---

const peronDla = (g: Game, p: Player): Station | null => {
  for (const s of peronyObok(g, p.x, p.y, 11)) if (s.layer === 'rail' && !s.waski && !zajety(g, s) && kursuje(g, s)) return s
  return null
}
export const krowa = (g: Game, p: Player): Trwa | null => {
  const s = peronDla(g, p)
  return s && wystaw(g, {co: 'krowa-pasazerka', ...naPeronie(s), do: g.time + 4 * MIN, widac: null})
}
export const dzik = (g: Game, p: Player): Trwa | null => {
  const s = peronDla(g, p)
  return s && wystaw(g, {co: 'dzik-z-walizka', ...naPeronie(s), do: g.time + 2.5 * MIN, widac: {po: 3500, zasieg: 10}})
}

/** Pociąg -> stacja, na której wsiadła krowa */
const krowy = new WeakMap<Train, number>()

export function zwierzetaNaPeronie(g: Game, t: Train, s: Station): void {
  const skad = krowy.get(t)
  if (skad !== undefined && skad !== s.id) {
    krowy.delete(t)
    wystaw(g, {co: 'krowa-wysiada', ...naPeronie(s), pociag: t.id, do: g.time + 16 * S, widac: null})
  }
  const k = trwa(g, 'krowa-pasazerka', s.id)
  if (k && !k.etap && skad === undefined && specjalnieZaczeka(g, t)) {
    zmien(g, k, {etap: 1, pociag: t.id, do: g.time + 7 * S})
    krowy.set(t, s.id)
    // Dopiero gdy wsiada: sama krowa na peronie to jeszcze nic dziwnego
    k.widac = {po: g.time - k.od + 1500, zasieg: 13}
  }
  const d = trwa(g, 'dzik-z-walizka', s.id)
  if (d) zmien(g, d, {etap: (d.etap ?? 0) + 1})
}

// --- Kot na dachu ---

export function kot(g: Game, p: Player): Trwa | null {
  for (const id of g.world.trainGrid.near(p.x, p.y, 12)) {
    const t = g.world.trains.get(id)!
    if (t.layer === 'woda' || t.driver === null || trwa(g, 'kot-na-dachu', id)) continue
    const at = g.trainSpot(t)
    if (distance(at.x, at.y, p.x, p.y) > 11) continue
    return wystaw(g, {co: 'kot-na-dachu', ...at, ref: id, do: g.time + 2 * MIN, widac: {po: 1200, zasieg: 12}})
  }
  return null
}

// --- Bocian z pocztą ---

export function bocian(g: Game, p: Player): Trwa | null {
  for (const q of wokol(g, p, 2, 7)) {
    if (!wolne(g, q.x, q.y) || !g.world.townNear(q.x, q.y, 10)) continue
    return wystaw(g, {
      co: 'bocian-listonosz',
      x: q.x + 0.5,
      y: q.y + 0.5,
      kat: g.random() * Math.PI * 2,
      do: g.time + 18 * S,
      widac: {po: 6000, zasieg: 12}
    })
  }
  return null
}

// --- Kret w tunelu ---

export function kret(g: Game, p: Player): Trwa | null {
  const {world: w} = g
  const [px, py] = [Math.floor(p.x), Math.floor(p.y)]
  for (let dx = -11; dx <= 11; dx++)
    for (let dy = -11; dy <= 11; dy++) {
      const [x, y] = [px + dx, py + dy]
      const mask = w.rail(x, y)
      if (!mask || isRock(w.kind(x, y))) continue
      const wGore = dirsOf(mask).find(d => w.rail(x + DX[d], y + DY[d]) && isRock(w.kind(x + DX[d], y + DY[d])))
      if (wGore === undefined || blisko(g, 'kret-w-kasku', x, y, 6)) continue
      // Wychodzi bokiem, obok szyn, więc pociąg ma wolną drogę
      const bok = ((wGore + 2) & 7) as Dir
      const l = Math.hypot(DX[bok], DY[bok])
      for (const b of [1, -1]) {
        const [bx, by] = [x + 0.5 + (DX[bok] / l) * 0.62 * b, y + 0.5 + (DY[bok] / l) * 0.62 * b]
        if (!g.canStand(bx, by) || w.blocked(Math.floor(bx), Math.floor(by))) continue
        return wystaw(g, {
          co: 'kret-w-kasku',
          x: bx,
          y: by,
          kat: Math.atan2(-DY[wGore], -DX[wGore]),
          do: g.time + 35 * S,
          widac: {po: 3500, zasieg: 12}
        })
      }
    }
  return null
}

// --- Żubr na torach ---

/** Dłużej niż tyle żaden pociąg na niego nie czeka */
const CIERPLIWY_MS = 12 * S
const czekaNaZubra = new WeakMap<Trwa, number>()

export function zubr(g: Game, p: Player): Trwa | null {
  const {world: w} = g
  if (p.riding !== null) return null
  for (const q of wokol(g, p, 3, 9, 150)) {
    const mask = w.rail(q.x, q.y)
    if (countDirs(mask) !== 2 || w.road(q.x, q.y) || w.tram(q.x, q.y) || w.bridge(q.x, q.y) || w.wiadukt(q.x, q.y)) continue
    const d = dirsOf(mask)[0]!
    if (!hasDir(mask, opposite(d)) || isRock(w.kind(q.x, q.y)) || isWater(w.kind(q.x, q.y)) || w.stationAt.has(tileKey(q.x, q.y))) continue
    if (!peronyObok(g, q.x + 0.5, q.y + 0.5, 4).next().done) continue
    // Nikt nie wjeżdża komuś przed samą lokomotywę
    if ([...w.trainGrid.near(q.x, q.y, 16)].some(id => naTorzeBlisko(g, w.trains.get(id)!, q))) continue
    const bok = ((d + 2) & 7) as Dir
    return wystaw(g, {
      co: 'zubr-na-torach',
      x: q.x + 0.5,
      y: q.y + 0.5,
      kat: Math.atan2(DY[bok], DX[bok]),
      do: g.time + 75 * S,
      pola: [tileKey(q.x, q.y)],
      widac: null
    })
  }
  return null
}
const naTorzeBlisko = (g: Game, t: Train, q: Point): boolean => {
  if (t.layer !== 'rail') return false
  const at = poseAt(t.motion)
  return distance(at.x, at.y, q.x, q.y) < (t.motion.v > 0.5 ? 15 : 4)
}

/** Żubr zszedł: po ukłonie albo dlatego, że ktoś już dość długo czekał */
function stepZubr(g: Game): void {
  for (const z of trwajace(g, 'zubr-na-torach')) {
    if (!z.pola) continue
    if (z.etap === 1) {
      if (g.time - z.zmiana! > 5000) puscRuch(g, z)
      continue
    }
    const od = czekaNaZubra.get(z)
    if ((od !== undefined && g.time - od > CIERPLIWY_MS) || z.do - g.time < 6000) ustap(g, z)
  }
}
function ustap(g: Game, z: Trwa): void {
  puscRuch(g, z)
  zmien(g, z, {etap: 2, do: g.time + 7000})
}

/** Tyle przed żubrem staje pociąg */
const ODSTEP = 0.75

/** Ile pól zostało do żubra, który stoi na torach przed tym pociągiem; Infinity, gdy droga jest wolna */
export function przedZwierzem(g: Game, t: Train, brake: number): number {
  if (!saZajete(g)) return Infinity
  const m = t.motion
  const droga = brakingDistance(m.v, brake)
  for (let i = m.seg + 1, far = 0; i < tilesIn(m) && far < droga + 4; i++) {
    far = distanceToTile(m, i) - ODSTEP
    const {x, y} = tileAt(m, i)
    const key = tileKey(x, y)
    if (!zajetePrzezScenke(g, key) || g.world.gora(t.layer, x, y, headingAt(m, i))) continue
    const z = [...trwajace(g, 'zubr-na-torach')].find(s => s.pola?.includes(key))
    if (!z) continue
    // Za późno na hamowanie: żubr jest uparty, ale nie głupi
    if (m.v > 1 && far < droga * 0.6) {
      ustap(g, z)
      return Infinity
    }
    if (!czekaNaZubra.has(z) && far < 2) czekaNaZubra.set(z, g.time)
    return Math.max(0, far)
  }
  return Infinity
}

// --- Lis detektyw ---

/** Chodnikiem wzdłuż ulicy: prawą stroną, tam gdzie akurat prowadzi */
export function spacer(g: Game, p: Player, ile: number): [number, number][] | null {
  const {world: w} = g
  for (const start of wokol(g, p, 2, 9, 80)) {
    if (!w.road(start.x, start.y) || w.pasy(start.x, start.y)) continue
    const kroki: {x: number; y: number; d: Dir}[] = []
    let [x, y] = [start.x, start.y]
    let d = dirsOf(w.road(x, y)).find(k => !isDiagonal(k))
    while (d !== undefined && kroki.length < ile) {
      kroki.push({x, y, d})
      x += DX[d]
      y += DY[d]
      const mask = w.road(x, y)
      if (!mask || w.rail(x, y) || w.tram(x, y) || w.pasy(x, y) || isWater(w.kind(x, y))) break
      d = hasDir(mask, d) ? d : dirsOf(mask).find(k => !isDiagonal(k) && k !== opposite(d!))
    }
    if (kroki.length < ile) continue
    return kroki.map(k => [k.x + 0.5 - DY[k.d] * 0.36, k.y + 0.5 + DX[k.d] * 0.36])
  }
  return null
}
export function lis(g: Game, p: Player): Trwa | null {
  const tor = spacer(g, p, 10)
  if (!tor) return null
  const [x, y] = tor[5]!
  return wystaw(g, {co: 'lis-detektyw', x, y, tor, do: g.time + 32 * S, widac: {po: 5000, zasieg: 12}})
}

// --- Bóbr i drewniany most ---

const Z_DREWNA: ReadonlySet<string> = new Set(['patyki', 'kladka', 'linowa', 'drewniany', 'zwodzony', 'kryty', 'kozlowy', 'ubein'])
export function bobr(g: Game, p: Player): Trwa | null {
  for (const id of g.world.bridgeGrid.near(p.x, p.y, 12)) {
    const b = g.world.bridges.get(id)
    if (!b || !Z_DREWNA.has(bridgeType(b.type).id) || blisko(g, 'bobr-rzeczoznawca', b.x, b.y, 8)) continue
    const back = opposite(b.dir)
    for (const [ex, ey, na] of [
      [b.x + DX[back], b.y + DY[back], b.dir],
      [b.x + DX[b.dir] * b.n, b.y + DY[b.dir] * b.n, back]
    ] as const)
      for (const k of [2, 6]) {
        const bok = ((na + k) & 7) as Dir
        const [x, y] = [ex + 0.5 + DX[bok] * 0.8, ey + 0.5 + DY[bok] * 0.8]
        if (distance(x, y, p.x, p.y) > 12 || !wolne(g, Math.floor(x), Math.floor(y))) continue
        const srodek = [b.x + 0.5 + DX[b.dir], b.y + 0.5 + DY[b.dir]] as const
        return wystaw(g, {
          co: 'bobr-rzeczoznawca',
          x,
          y,
          kat: Math.atan2(srodek[1] - y, srodek[0] - x),
          do: g.time + 30 * S,
          widac: {po: 5000, zasieg: 11}
        })
      }
  }
  return null
}

export const stepZwierzeta = stepZubr
