import {trop} from '../trop.ts'
import {type Kadr, naEkran} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'

const wielokat = (ctx: CanvasRenderingContext2D, farba: string, punkty: readonly (readonly [number, number])[]): void => {
  ctx.beginPath()
  for (const [x, y] of punkty) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = farba
  ctx.fill()
}

/** Własny znacznik: chorągiewka na swoim polu, a poza kadrem strzałka na brzegu z odległością */
export function rysujZnacznik(ctx: CanvasRenderingContext2D, k: Kadr): void {
  const {znacznik} = trop
  if (!znacznik) return
  const [px, py] = naEkran(k, znacznik.x + 0.5, znacznik.y + 0.5)
  const maly = k.w < 260
  const brzeg = maly ? 15 : 30
  const x = Math.max(brzeg, Math.min(k.w - brzeg, px))
  const y = Math.max(brzeg, Math.min(k.h - brzeg, py))
  const poza = Math.hypot(px - x, py - y) > 2
  const s = maly ? 0.72 : 1.15
  ctx.save()
  ctx.lineJoin = 'round'
  if (!poza) {
    ctx.translate(px, py)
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
    wielokat(ctx, '#ffd668', [
      [0, -30],
      [20, -22],
      [0, -22]
    ])
    wielokat(ctx, '#e09a1c', [
      [0, -22],
      [20, -22],
      [0, -14]
    ])
    ctx.restore()
    return
  }
  ctx.translate(x, y)
  ctx.save()
  ctx.rotate(Math.atan2(py - y, px - x) + Math.PI / 2)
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
  ctx.font = `780 ${maly ? 16 : 20}px 'Sofia Sans Extra Condensed Variable', sans-serif`
  ctx.textAlign = x < k.w * 0.3 ? 'left' : x > k.w * 0.7 ? 'right' : 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 4
  ctx.strokeStyle = 'rgb(16 31 60 / 0.9)'
  // Liczba odsuwa się od strzałki w stronę środka mapy
  const dx = ctx.textAlign === 'left' ? 13 * s : ctx.textAlign === 'right' ? -13 * s : 0
  const dy = dx ? 0 : (y > k.h / 2 ? -20 : 20) * s
  const tu = mojeMiejsce()
  const ile = String(Math.round(Math.hypot(znacznik.x + 0.5 - tu.x, znacznik.y + 0.5 - tu.y)))
  ctx.strokeText(ile, dx, dy)
  ctx.fillStyle = '#ffe9b0'
  ctx.fillText(ile, dx, dy)
  ctx.restore()
}
