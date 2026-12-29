import type {Point} from '../../shared/geo.ts'
import {shade} from '../render/kit.ts'
import {phone} from '../state.ts'
import {trop} from '../trop.ts'
import {type Kadr, naEkran} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'
import {kolorZnajomego} from './znajomi.ts'

const wielokat = (ctx: CanvasRenderingContext2D, farba: string, punkty: readonly (readonly [number, number])[]): void => {
  ctx.beginPath()
  for (const [x, y] of punkty) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = farba
  ctx.fill()
}
const maly = (k: Kadr): boolean => k.w < 260

function choragiewka(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, jasny: string, ciemny: string): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.translate(x, y)
  ctx.scale(s, s)
  ctx.beginPath()
  ctx.ellipse(3, 1, 8, 3.5, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgb(10 20 44 / 0.35)'
  ctx.fill()
  ctx.strokeStyle = '#1b2338'
  ctx.lineWidth = 5
  ctx.stroke(new Path2D('M0 0V-30M0-30L20-22 0-14z'))
  ctx.strokeStyle = '#fff7e2'
  ctx.lineWidth = 3
  ctx.stroke(new Path2D('M0 0V-30'))
  wielokat(ctx, jasny, [
    [0, -30],
    [20, -22],
    [0, -22]
  ])
  wielokat(ctx, ciemny, [
    [0, -22],
    [20, -22],
    [0, -14]
  ])
  ctx.restore()
}

/** Znaczniki znajomych, w ich kolorze. Na dużej mapie podpisane, a te spoza kadru zostają poza nim: krawędź mapy należy do ludzi. */
export function rysujZnacznikiZnajomych(ctx: CanvasRenderingContext2D, k: Kadr): void {
  const s = maly(k) ? 0.6 : 1
  for (const z of phone.state?.friends ?? []) {
    if (!z.znak) continue
    const [x, y] = naEkran(k, z.znak.x + 0.5, z.znak.y + 0.5)
    if (x < 0 || y < 0 || x > k.w || y > k.h) continue
    const kolor = kolorZnajomego(z.id)
    choragiewka(ctx, x, y, s, kolor, shade(kolor, 0.72))
    if (maly(k)) continue
    ctx.save()
    ctx.font = "740 16px 'Sofia Sans Extra Condensed Variable', sans-serif"
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgb(16 31 60 / 0.85)'
    ctx.strokeText(z.name, x + 23 * s, y - 22 * s)
    ctx.fillStyle = '#fff'
    ctx.fillText(z.name, x + 23 * s, y - 22 * s)
    ctx.restore()
  }
}

/** Własny znacznik: chorągiewka na swoim polu, a poza kadrem strzałka na brzegu z odległością */
export function rysujZnacznik(ctx: CanvasRenderingContext2D, k: Kadr): void {
  const {znacznik} = trop
  if (!znacznik) return
  const [px, py] = naEkran(k, znacznik.x + 0.5, znacznik.y + 0.5)
  const brzeg = maly(k) ? 15 : 30
  const x = Math.max(brzeg, Math.min(k.w - brzeg, px))
  const y = Math.max(brzeg, Math.min(k.h - brzeg, py))
  const s = maly(k) ? 0.72 : 1.15
  if (Math.hypot(px - x, py - y) > 2) strzalka(ctx, k, {x, y}, Math.atan2(py - y, px - x), s, znacznik)
  else choragiewka(ctx, px, py, s, '#ffd668', '#e09a1c')
}

function strzalka(ctx: CanvasRenderingContext2D, k: Kadr, {x, y}: Point, kat: number, s: number, cel: Point): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.translate(x, y)
  ctx.save()
  ctx.rotate(kat + Math.PI / 2)
  ctx.scale(s, s)
  ctx.strokeStyle = '#1b2338'
  ctx.lineWidth = 6
  ctx.stroke(new Path2D('M0-13L11 8 0 3-11 8z'))
  wielokat(ctx, '#ffd668', [
    [0, -13],
    [0, 3],
    [-11, 8]
  ])
  wielokat(ctx, '#e09a1c', [
    [0, -13],
    [11, 8],
    [0, 3]
  ])
  ctx.restore()
  ctx.font = `780 ${maly(k) ? 16 : 20}px 'Sofia Sans Extra Condensed Variable', sans-serif`
  ctx.textAlign = x < k.w * 0.3 ? 'left' : x > k.w * 0.7 ? 'right' : 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 4
  ctx.strokeStyle = 'rgb(16 31 60 / 0.9)'
  // Liczba odsuwa się od strzałki w stronę środka mapy
  const dx = ctx.textAlign === 'left' ? 13 * s : ctx.textAlign === 'right' ? -13 * s : 0
  const dy = dx ? 0 : (y > k.h / 2 ? -20 : 20) * s
  const tu = mojeMiejsce()
  const ile = String(Math.round(Math.hypot(cel.x + 0.5 - tu.x, cel.y + 0.5 - tu.y)))
  ctx.strokeText(ile, dx, dy)
  ctx.fillStyle = '#ffe9b0'
  ctx.fillText(ile, dx, dy)
  ctx.restore()
}
