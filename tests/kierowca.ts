import {pasTrasy} from '../src/server/sim/auta.ts'
import {nearestRoad, tedy} from '../src/server/sim/trasa.ts'
import type {Auto, Player} from '../src/server/types.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {clamp, DIRS, DX, DY, hasDir, type Point, tileKey} from '../src/shared/geo.ts'
import {type Pedals, placeFor, type Rig, roll, zwrotnosc} from '../src/shared/jazda.ts'
import {LEKKO, zderz} from '../src/shared/zderzenie.ts'
import type {TestGame} from './pomoc.ts'

export interface Styl {
  /** Prędkość w zakręcie pod kątem prostym */
  ostro: number
  /** Jaką część mocy auta wykorzystuje; zero to postój */
  gaz: number
  /** Szansa, że na skrzyżowaniu skręci */
  skreca: number
  /** Zwalnia, gdy tylko nikt go nie widzi */
  zwalnia?: boolean
}

const bend = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/**
 * Kierowca z przeglądarki, który sam trzyma kierownicę: ta sama fizyka i te same stłuczki co na ekranie gracza. Zwraca to,
 * co robi się raz na takt.
 */
export function kierowca(g: TestGame, p: Player, a: Auto, styl: Styl, random: () => number): () => void {
  const r: Rig = {x: a.x, y: a.y, angle: a.angle, v: 0, side: 0, wheel: 0, z: a.z ?? 0}
  const type = autoType(a.type)
  const pol = placeFor(type) / 2 - 0.05
  const body = {front: pol, back: -pol, half: 0.14}
  const path: Point[] = [nearestRoad(g.world, a, 4)!]
  const uderzone = new Map<number, number>()
  const byl = new Map<number, number>()
  let i = 0
  let stoi = 0
  let cofa = 0
  let skret = 0
  const kierunek = (k: number): number => Math.atan2(path[k + 1]!.y - path[k]!.y, path[k + 1]!.x - path[k]!.x)
  /** Dokłada następne pole: prosto albo w ulicę, w której był najrzadziej */
  const dalej = (): void => {
    const at = path.at(-1)!
    const prev = path.at(-2)
    const kurs = prev ? Math.atan2(at.y - prev.y, at.x - prev.x) : r.angle
    const all = DIRS.map(d => ({d, x: at.x + DX[d], y: at.y + DY[d], skos: Math.abs(bend(kurs, Math.atan2(DY[d], DX[d])))})).filter(
      o => hasDir(g.world.road(at.x, at.y), o.d) && tedy(g.world, at.x, at.y, o.d) && !(prev && o.x === prev.x && o.y === prev.y)
    )
    const [prosto, ...inne] = all.toSorted((m, n) => m.skos - n.skos)
    if (!prosto) return void path.push(prev ?? at)
    const razy = (o: Point): number => byl.get(tileKey(o.x, o.y)) ?? 0
    const nowa = inne.toSorted((m, n) => razy(m) - razy(n))[0]
    const wybor = nowa && random() < styl.skreca ? nowa : prosto
    byl.set(tileKey(wybor.x, wybor.y), razy(wybor) + 1)
    path.push({x: wybor.x, y: wybor.y})
  }
  const pedaly = (): Pedals => {
    const out: Pedals = {gas: 0, brake: 0, wheel: 0, hand: false}
    if (!styl.gaz) return {...out, hand: true}
    if (cofa > g.game.time) return {...out, brake: 1, wheel: skret}
    for (let razy = 0; razy < 12; razy++) {
      while (path.length < i + 14) dalej()
      const q = pasTrasy(g.game, path, i)
      const far = Math.hypot(q.x - r.x, q.y - r.y)
      const minal = (r.x - q.x) * Math.cos(kierunek(i)) + (r.y - q.y) * Math.sin(kierunek(i)) > 0
      if (far >= 0.4 && (far >= 1.3 || !minal)) break
      i++
    }
    let from: Point = r
    let left = 0.55 + Math.abs(r.v) * 0.2
    let cel = pasTrasy(g.game, path, i)
    let v = type.speed * styl.gaz
    if (styl.zwalnia && p.wanted?.gubi && !p.wanted.widza) v = Math.min(v, 4.6)
    let droga = 0
    for (let k = i; k < i + 12; k++) {
      const q = pasTrasy(g.game, path, k)
      const far = Math.hypot(q.x - from.x, q.y - from.y)
      if (left > 0) {
        const u = Math.min(1, left / (far || 1))
        cel = {x: from.x + (q.x - from.x) * u, y: from.y + (q.y - from.y) * u}
        left -= far
      }
      droga += far
      const skos = Math.abs(bend(k > i ? kierunek(k - 1) : r.angle, kierunek(k)))
      if (skos > 0.3)
        v = Math.min(v, Math.sqrt((styl.ostro * clamp(1.57 / skos, 1, 1.6)) ** 2 + 12 * Math.max(0, droga - 0.8)))
      from = q
    }
    const kat = bend(r.angle, Math.atan2(cel.y - r.y, cel.x - r.x))
    const szybko = Math.max(0.3, Math.abs(r.v))
    const luk = (2 * Math.sin(kat)) / Math.max(0.25, Math.hypot(cel.x - r.x, cel.y - r.y))
    out.wheel = Math.abs(kat) > 1.7 ? Math.sign(kat) : clamp((luk * szybko) / zwrotnosc(szybko), -1, 1)
    const want = Math.abs(kat) > 1.1 ? Math.min(v, 1.5) : v
    if (r.v < want) out.gas = clamp((want - r.v) * 2, 0.2, 1)
    else if (r.v > want + 0.25) out.brake = clamp((r.v - want) * 1.6, 0.2, 1)
    return out
  }
  return () => {
    if (p.auto !== a.id) return
    // Serwer przestawił albo zatrzymał auto
    if (Math.hypot(a.x - r.x, a.y - r.y) > 0.6) Object.assign(r, {x: a.x, y: a.y, v: 0, side: 0})
    const [ox, oy] = [r.x, r.y]
    for (let s = 0; s < 6; s++) {
      roll(r, pedaly(), type, g.world, 1 / 60, a.fuel === 0, body)
      for (const id of g.world.autoGrid.near(r.x, r.y, 1.5)) {
        const b = g.world.autos.get(id)!
        if (b === a) continue
        const znowu = g.game.time < (uderzone.get(id) ?? 0)
        const o = {x: b.x, y: b.y, angle: b.angle, v: b.v, body: {front: 0.3, back: -0.3, half: 0.13}}
        if (zderz(r, body, o, g.world, znowu ? 0.1 : LEKKO) > 0.4 && !znowu) uderzone.set(id, g.game.time + 350)
      }
    }
    stoi = styl.gaz && cofa < g.game.time && Math.hypot(r.x - ox, r.y - oy) < 0.03 ? stoi + 1 : 0
    if (stoi > 5) {
      stoi = 0
      cofa = g.game.time + 700
      skret = random() < 0.5 ? 1 : -1
    }
    g.game.steer(p.id, r.x, r.y, r.angle, r.v)
  }
}
