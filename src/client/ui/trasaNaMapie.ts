import type {Layer} from '../../shared/rail.ts'
import {krokTeraz, jedzie, podroz} from '../podroz.ts'
import {trop} from '../trop.ts'
import {type Kadr, naEkran} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'
import {type Kreska, naTrasie, odMiejsca} from './trasa.ts'

/** Pojazd ma na trasie ten sam kolor co jego przystanki na mapie, tylko jaśniejszy, bo leży na torach i ulicach */
export const BARWY: Record<Layer, string> = {rail: '#2f6fe0', tram: '#d8432f', bus: '#d9780f', woda: '#1596bd'}
const PIESZO = '#ffd668'
const OBWODKA = 'rgb(16 31 60 / 0.9)'

function kreska(ctx: CanvasRenderingContext2D, k: Kadr, trasa: Kreska): void {
  ctx.beginPath()
  for (let i = 0; i < trasa.length; i += 2) ctx.lineTo(...naEkran(k, trasa[i]!, trasa[i + 1]!))
}

/** Droga, która została do pineski: pieszo kropkami, a pojazdem ciągłą kreską w kolorze linii */
export function rysujTrase(ctx: CanvasRenderingContext2D, k: Kadr): void {
  if (!trop.nawigacja || podroz.stan !== 'prowadzi' || !podroz.plan) return
  const gruba = k.w < 260 ? 3.4 : 5.5
  const teraz = krokTeraz()
  const tu = mojeMiejsce()
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  const kroki = podroz.plan.kroki.slice(podroz.nr)
  for (const one of kroki) {
    const wDrodze = one === teraz && (one.t === 'pieszo' || jedzie(one))
    kreska(ctx, k, wDrodze ? odMiejsca(one.trasa, naTrasie(one.trasa, tu).ile) : one.trasa)
    const pieszo = one.t === 'pieszo'
    ctx.setLineDash(pieszo ? [0, gruba * 1.9] : [])
    ctx.strokeStyle = pieszo ? OBWODKA : '#fff'
    ctx.lineWidth = gruba + (pieszo ? 2.6 : 3.4)
    ctx.stroke()
    ctx.strokeStyle = pieszo ? PIESZO : BARWY[one.layer]
    ctx.lineWidth = gruba
    ctx.stroke()
  }
  ctx.setLineDash([])
  // Kółka tam, gdzie się wsiada i wysiada
  for (const one of kroki)
    if (one.t === 'jazda')
      for (const p of one === teraz && jedzie(one) ? [one.na] : [one.z, one.na]) {
        ctx.beginPath()
        ctx.arc(...naEkran(k, p.x, p.y), gruba * 0.95, 0, Math.PI * 2)
        ctx.fillStyle = '#fff'
        ctx.fill()
        ctx.strokeStyle = BARWY[one.layer]
        ctx.lineWidth = gruba * 0.6
        ctx.stroke()
      }
  ctx.restore()
}
