import {DROGA_TORNADA, zywiolOf} from '../../shared/zywioly.ts'
import {serverNow, ui} from '../state.ts'
import {niebo, srodekZywiolu} from '../zywioly.ts'
import {type Kadr, naEkran} from './mapa.ts'

/** Groźna pogoda na mapie i na mapce: gdzie uderzy, kratery z kamieniem i własne rzeczy do naprawy */
export function rysujZywioly(ctx: CanvasRenderingContext2D, k: Kadr): void {
  const {teraz, kratery} = niebo.stan
  for (const one of ui.me?.szkody ?? []) {
    const [x, y] = naEkran(k, one.x, one.y)
    romb(ctx, x, y, 7, '#e2543c', '#fff7e2')
    ctx.fillStyle = '#fff7e2'
    ctx.fillRect(x - 1, y - 4, 2, 5)
    ctx.fillRect(x - 1, y + 2.2, 2, 2)
  }
  for (const c of kratery) if (c.kamien) romb(ctx, ...naEkran(k, c.x, c.y), 7, '#ff9a4a', '#3a2a24')
  if (!teraz) return
  const now = serverNow()
  const at = srodekZywiolu(teraz, Math.max(now, teraz.start))
  const trwa = now >= teraz.start
  const [x, y] = trwa ? naEkran(k, at.x, at.y) : naEkran(k, teraz.x, teraz.y)
  const r = Math.max(13, (teraz.co === 'tornado' ? DROGA_TORNADA / 3 : zywiolOf(teraz.co).r) * k.skala)
  // Koło oddycha raz na sekundę, żeby na mapie pełnej kropek było widać, że to nie kropka
  const puls = 0.5 + 0.5 * Math.sin(now / 320)
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = `rgb(226 84 60 / ${0.16 + puls * 0.14})`
  ctx.fill()
  ctx.strokeStyle = trwa ? '#e2543c' : '#ffc83d'
  ctx.lineWidth = 2.5
  ctx.setLineDash(trwa ? [] : [7, 5])
  ctx.stroke()
  ctx.restore()
  romb(ctx, x, y, 9, trwa ? '#e2543c' : '#ffc83d', '#1b2338')
}

function romb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, farba: string, brzeg: string): void {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.lineTo(x + r, y)
  ctx.lineTo(x, y + r)
  ctx.lineTo(x - r, y)
  ctx.closePath()
  ctx.fillStyle = farba
  ctx.fill()
  ctx.strokeStyle = brzeg
  ctx.lineWidth = 1.8
  ctx.stroke()
}
