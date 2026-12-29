import type {TrainSummary} from '../../shared/protocol.ts'
import type {Kadr} from './mapa.ts'

/** Moje linie promowe na mapie: przerywana kreska tą samą wodą, którą naprawdę płyną, bo trasę podaje serwer */
const BARWY = ['#0b5fa8', '#c2410c', '#6d3fb0', '#0f766e', '#b5236b', '#8a5a00'] as const

const sciezki = new WeakMap<readonly number[], Path2D>()
function sciezka(trasa: readonly number[]): Path2D {
  let path = sciezki.get(trasa)
  if (path) return path
  path = new Path2D()
  for (let i = 0; i < trasa.length; i += 2) path.lineTo(trasa[i]!, trasa[i + 1]!)
  sciezki.set(trasa, path)
  return path
}

export function rysujLiniePromow(ctx: CanvasRenderingContext2D, k: Kadr, pojazdy: readonly TrainSummary[]): void {
  const promy = pojazdy.filter(p => p.driver && p.trasy?.length)
  if (!promy.length) return
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.translate(k.w / 2 - k.x * k.skala, k.h / 2 - k.y * k.skala)
  ctx.scale(k.skala, k.skala)
  for (const [i, p] of promy.entries())
    for (const trasa of p.trasy!)
      for (const [barwa, gruba, kreska] of [
        ['rgb(255 247 226 / 0.8)', 4.6, []],
        [BARWY[i % BARWY.length]!, 2.6, [7, 6]]
      ] as const) {
        ctx.strokeStyle = barwa
        ctx.lineWidth = gruba / k.skala
        ctx.setLineDash(kreska.map(n => n / k.skala))
        ctx.stroke(sciezka(trasa))
      }
  ctx.restore()
}
