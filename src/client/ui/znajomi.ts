import {phone} from '../state.ts'
import {type Kadr, naEkran} from './mapa.ts'

const KOLORY = ['#ef8a3a', '#3f9fc7', '#c05fa8', '#6fae45', '#8c6bb8', '#e2543c'] as const
/** Ten sam kolor na mapie i w telefonie */
export const kolorZnajomego = (id: number): string => KOLORY[id % KOLORY.length]!

/** Strzałki znajomych, którzy są w grze. Kto jest poza kadrem, tego strzałka trzyma się brzegu i pokazuje kierunek. */
export function rysujZnajomych(ctx: CanvasRenderingContext2D, k: Kadr): void {
  for (const z of phone.state?.friends ?? []) {
    if (!z.at) continue
    const [px, py] = naEkran(k, z.at.x, z.at.y)
    const brzeg = 26
    const x = Math.max(brzeg, Math.min(k.w - brzeg, px))
    const y = Math.max(brzeg + 14, Math.min(k.h - brzeg, py))
    const poza = Math.hypot(px - x, py - y) > 2
    ctx.save()
    ctx.translate(x, y)
    ctx.save()
    // W kadrze ostrze wskazuje miejsce od góry
    ctx.rotate(poza ? Math.atan2(py - y, px - x) + Math.PI / 2 : Math.PI)
    if (!poza) ctx.translate(0, 13)
    ctx.beginPath()
    ctx.moveTo(0, -14)
    ctx.lineTo(10, 7)
    ctx.lineTo(0, 2)
    ctx.lineTo(-10, 7)
    ctx.closePath()
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = '#fff7e2'
    ctx.stroke()
    ctx.fillStyle = kolorZnajomego(z.id)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(0, -14)
    ctx.lineTo(10, 7)
    ctx.lineTo(0, 2)
    ctx.closePath()
    ctx.fillStyle = 'rgb(0 0 0 / 0.18)'
    ctx.fill()
    ctx.restore()
    ctx.font = "760 18px/1 'Sofia Sans Extra Condensed Variable', sans-serif"
    ctx.textAlign = x < 80 ? 'left' : x > k.w - 80 ? 'right' : 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = 'rgb(16 31 60 / 0.85)'
    const nad = poza ? (y > k.h / 2 ? -24 : 24) : -34
    ctx.strokeText(z.name, 0, nad)
    ctx.fillStyle = '#fff'
    ctx.fillText(z.name, 0, nad)
    ctx.restore()
  }
}
