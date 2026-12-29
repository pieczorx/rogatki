import {type Dir, DIRS, DX, DY, hasDir, opposite, tileKey, tileOf} from '../../shared/geo.ts'
import type {TrainSummary} from '../../shared/protocol.ts'
import {atlas, type Kadr} from './mapa.ts'
import {znaneStacje} from './pamiec.ts'

/**
 * Własne linie autobusowe na mapie: każda innym kolorem, ulicami od przystanku do przystanku. Prawdziwą trasę po pasach zna serwer,
 * a tu wystarczy najkrótsza po zapamiętanych ulicach, bo na mapie i tak nie widać, po której stronie jezdni ktoś jedzie.
 */
const BARWY = ['#d8432f', '#2f78b7', '#2b8056', '#8c4fb0', '#d9780f', '#128c8c', '#c23b7a', '#6b4a2f'] as const
/** Po tylu polach szukanie się poddaje i zostaje prosta kreska */
const NAJWIECEJ = 40_000
/** Tyle czekamy, zanim policzymy odcinek od nowa: w tym czasie gracz mógł odkryć albo zburzyć ulicę */
const WAZNE_MS = 20_000

interface Odcinek {
  path: Path2D
  kiedy: number
}
const odcinki = new Map<string, Odcinek>()

/** Pola od przystanku do przystanku albo null, gdy tych ulic nikt jeszcze nie widział */
function ulicami(ax: number, ay: number, bx: number, by: number): [number, number][] | null {
  const cel = tileKey(bx, by)
  const skad = new Map<number, number>([[tileKey(ax, ay), -1]])
  const kolej = [tileKey(ax, ay)]
  for (let i = 0; i < kolej.length && i < NAJWIECEJ; i++) {
    const key = kolej[i]!
    if (key === cel) {
      const out: [number, number][] = []
      for (let k = key; k !== -1; k = skad.get(k)!) out.push([tileOf(k).x, tileOf(k).y])
      return out
    }
    const {x, y} = tileOf(key)
    const maska = atlas.ulica(x, y)
    for (const d of DIRS) {
      if (!hasDir(maska, d)) continue
      const [nx, ny] = [x + DX[d], y + DY[d]]
      const dalej = tileKey(nx, ny)
      if (skad.has(dalej) || !hasDir(atlas.ulica(nx, ny), opposite(d as Dir))) continue
      skad.set(dalej, key)
      kolej.push(dalej)
    }
  }
  return null
}

export function rysujLinieAutobusow(ctx: CanvasRenderingContext2D, k: Kadr, pojazdy: readonly TrainSummary[]): void {
  const linie = new Map<string, readonly number[]>()
  for (const p of pojazdy)
    if (p.layer === 'bus' && p.stops.length > 1) linie.set([...new Set(p.stops)].toSorted((a, b) => a - b).join(), p.stops)
  if (!linie.size) return
  const stacje = znaneStacje()
  const teraz = performance.now()
  // Jeden odcinek na klatkę: mapa ma się przesuwać płynnie, a linie mogą dojść chwilę później
  let wolno = 1
  const obok = Math.min(3, 1 + k.skala * 0.5)
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const [i, stops] of [...linie.values()].entries()) {
    const bok = (i - (linie.size - 1) / 2) * obok
    ctx.save()
    ctx.translate(k.w / 2 - k.x * k.skala + bok, k.h / 2 - k.y * k.skala + bok)
    ctx.scale(k.skala, k.skala)
    for (const [n, id] of stops.entries()) {
      const [a, b] = [stacje.get(id), stacje.get(stops[(n + 1) % stops.length]!)]
      if (!a || !b || a === b) continue
      const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`
      let o = odcinki.get(key)
      if (wolno && (!o || teraz - o.kiedy > WAZNE_MS)) {
        wolno--
        const path = new Path2D()
        for (const [x, y] of ulicami(a.x, a.y, b.x, b.y) ?? [
          [a.x, a.y],
          [b.x, b.y]
        ])
          path.lineTo(x + 0.5, y + 0.5)
        odcinki.set(key, (o = {path, kiedy: teraz}))
      }
      if (!o) continue
      for (const [barwa, gruba] of [
        ['rgb(255 247 226 / 0.85)', 4.4],
        [BARWY[i % BARWY.length]!, 2.6]
      ] as const) {
        ctx.strokeStyle = barwa
        ctx.lineWidth = gruba / k.skala
        ctx.stroke(o.path)
      }
    }
    ctx.restore()
  }
  ctx.restore()
}
