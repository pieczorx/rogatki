import {tr} from '../../shared/i18n/tlumacz.ts'
import {poseAt} from '../../shared/motion.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import {type Kadr, naEkran} from './mapa.ts'

/** Nazwy pojazdów na dużej mapie, a pod cudzymi także właściciel. Z daleka widać tylko podpis tego, na który się najechało. */

/** Od tylu pikseli na pole podpisy mają gdzie się zmieścić */
const OD_SKALI = 3
/** Tak daleko w pikselach od pojazdu palec i wskaźnik jeszcze go wskazują */
const TRAFIA = 16
const ROZMIAR = 17

export interface NaMapie {
  id: number
  name: string
  x: number
  y: number
}

export function podpisyPociagow(
  ctx: CanvasRenderingContext2D,
  k: Kadr,
  dalekie: readonly NaMapie[],
  wskaznik: {x: number; y: number} | null | undefined
): void {
  const ja = ui.me?.id
  const spis = new Map<number, {x: number; y: number; name: string; kto: string}>()
  for (const p of dalekie) spis.set(p.id, {x: p.x, y: p.y, name: p.name, kto: ''})
  for (const m of world.moving.values()) {
    const t = world.trains.get(m.id)
    if (!t) continue
    const {x, y} = poseAt(m.motion, m.lag)
    spis.set(m.id, {x, y, name: t.name, kto: t.owner === ja ? '' : t.ownerName})
  }
  const [wx, wy] = wskaznik ? naEkran(k, wskaznik.x, wskaznik.y) : [Number.NaN, Number.NaN]
  const napisy = [...spis.values()]
    .map(t => {
      const [x, y] = naEkran(k, t.x, t.y)
      const far = Math.hypot(x - wx, y - wy)
      return {...t, x, y, far: far < TRAFIA ? far : Infinity}
    })
    .filter(t => t.x > -60 && t.y > -30 && t.x < k.w + 60 && t.y < k.h + 30)
    .sort((a, b) => a.far - b.far)
  const zajete: [number, number, number, number][] = []
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  for (const [i, t] of napisy.entries()) {
    // Pierwszy jest ten najbliżej wskaźnika, a pod nim może być tylko jeden
    if (k.skala < OD_SKALI && !(i === 0 && t.far < Infinity)) break
    const wiersze = [
      {text: tr(t.name), font: `760 ${ROZMIAR}px 'Sofia Sans Extra Condensed Variable', sans-serif`, barwa: '#fff7e2'},
      ...(t.kto ? [{text: t.kto, font: `640 ${ROZMIAR - 1}px 'Sofia Sans Extra Condensed Variable', sans-serif`, barwa: '#cfe0ff'}] : [])
    ]
    const szer = Math.max(
      ...wiersze.map(w => {
        ctx.font = w.font
        return ctx.measureText(w.text).width
      })
    )
    const gora = t.y + 11
    const pole: [number, number, number, number] = [t.x - szer / 2 - 3, gora, t.x + szer / 2 + 3, gora + wiersze.length * ROZMIAR]
    if (zajete.some(z => pole[0] < z[2] && pole[2] > z[0] && pole[1] < z[3] && pole[3] > z[1])) continue
    zajete.push(pole)
    for (const [n, w] of wiersze.entries()) {
      ctx.font = w.font
      ctx.lineWidth = 4
      ctx.strokeStyle = 'rgb(16 31 60 / 0.88)'
      ctx.strokeText(w.text, t.x, gora + (n + 0.82) * ROZMIAR)
      ctx.fillStyle = w.barwa
      ctx.fillText(w.text, t.x, gora + (n + 0.82) * ROZMIAR)
    }
  }
  ctx.restore()
}
