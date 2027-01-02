import type {Friend} from '../../shared/protocol.ts'
import {phone} from '../state.ts'
import {type Kadr, naEkran} from './mapa.ts'

const KOLORY = ['#ef8a3a', '#3f9fc7', '#c05fa8', '#6fae45', '#8c6bb8', '#e2543c'] as const
/** Ten sam kolor na mapie i w telefonie */
export const kolorZnajomego = (id: number): string => KOLORY[id % KOLORY.length]!

/** Gdzie na ekranie stoi strzałka: w kadrze nad osobą, a poza nim przy brzegu */
function miejsceStrzalki(k: Kadr, at: {x: number; y: number}): {x: number; y: number; px: number; py: number; poza: boolean} {
  const [px, py] = naEkran(k, at.x, at.y)
  const brzeg = 26
  const x = Math.max(brzeg, Math.min(k.w - brzeg, px))
  const y = Math.max(brzeg + 14, Math.min(k.h - brzeg, py))
  return {x, y, px, py, poza: Math.hypot(px - x, py - y) > 2}
}

/** Znajomy pod palcem, także ten, którego strzałka trzyma się brzegu */
export function znajomyPod(k: Kadr, x: number, y: number): Friend | null {
  let best: Friend | null = null
  let near = 22
  for (const z of phone.state?.friends ?? []) {
    if (!z.at) continue
    const s = miejsceStrzalki(k, z.at)
    const d = Math.hypot(s.x - x, s.y - (s.poza ? 0 : 12) - y)
    if (d < near) [best, near] = [z, d]
  }
  return best
}

/** Strzałki znajomych, którzy są w grze. Kto jest poza kadrem, tego strzałka trzyma się brzegu i pokazuje kierunek. */
export function rysujZnajomych(ctx: CanvasRenderingContext2D, k: Kadr): void {
  const podpisy: {x: number; y: number}[] = []
  for (const z of phone.state?.friends ?? []) {
    if (!z.at) continue
    const {x, y, px, py, poza} = miejsceStrzalki(k, z.at)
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
    let nad = poza ? (y > k.h / 2 ? -24 : 24) : -34
    // Kto stoi razem, tego imiona układają się jedno nad drugim
    const w = nad > 0 ? 19 : -19
    for (const p of podpisy) if (Math.abs(p.x - x) < 90 && Math.abs(p.y - y - nad) < 18) nad = p.y - y + w
    podpisy.push({x, y: y + nad})
    ctx.strokeText(z.name, 0, nad)
    ctx.fillStyle = '#fff'
    ctx.fillText(z.name, 0, nad)
    ctx.restore()
  }
}
