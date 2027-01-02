import type {Layer} from '../../shared/rail.ts'
import {krokTeraz, jedzie, podroz} from '../podroz.ts'
import type {Point} from '../../shared/geo.ts'
import type {Wycena} from '../../shared/taksowka.ts'
import {ui} from '../state.ts'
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

const TAXI = '#ffc21f'

function ulicami(ctx: CanvasRenderingContext2D, k: Kadr, trasa: Kreska, barwa: string, obwodka: string): void {
  const gruba = k.w < 260 ? 3.4 : 5.5
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  kreska(ctx, k, trasa)
  ctx.strokeStyle = obwodka
  ctx.lineWidth = gruba + 3.6
  ctx.stroke()
  ctx.strokeStyle = barwa
  ctx.lineWidth = gruba
  ctx.stroke()
  ctx.restore()
}

function kropki(ctx: CanvasRenderingContext2D, k: Kadr, od: Point, na: Point): void {
  ctx.save()
  ctx.lineCap = 'round'
  kreska(ctx, k, [od.x, od.y, na.x, na.y])
  for (const [kolor, ile] of [
    [OBWODKA, 7],
    [PIESZO, 4.4]
  ] as const) {
    ctx.setLineDash([0, 9])
    ctx.strokeStyle = kolor
    ctx.lineWidth = ile
    ctx.stroke()
  }
  ctx.restore()
}

/** Kurs taksówki: dojście kropkami, droga żółtą wstęgą, a na końcu szachownica */
export function rysujKurs(ctx: CanvasRenderingContext2D, k: Kadr, w: Wycena, cel: Point, tu: Point | null): void {
  const srodek = ({x, y}: Point): Point => ({x: x + 0.5, y: y + 0.5})
  if (tu && w.dojscie > 2) kropki(ctx, k, tu, srodek(w.skad))
  if (w.reszta) kropki(ctx, k, srodek(w.dokad), srodek(cel))
  ulicami(ctx, k, w.trasa, TAXI, '#1c1d24')
  if (tu) {
    ctx.beginPath()
    ctx.arc(...naEkran(k, tu.x, tu.y), 7, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = '#1c1d24'
    ctx.stroke()
  }
  const [x, y] = naEkran(k, cel.x + 0.5, cel.y + 0.5)
  const a = k.w < 260 ? 4 : 6
  ctx.fillStyle = '#1c1d24'
  ctx.fillRect(x - a * 1.5 - 2, y - a * 1.5 - 2, a * 3 + 4, a * 3 + 4)
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#1c1d24' : TAXI
    ctx.fillRect(x + a * ((i % 3) - 1.5), y + a * (Math.floor(i / 3) - 1.5), a, a)
  }
}

/** Droga, która została do pineski: pieszo kropkami, a pojazdem ciągłą kreską w kolorze linii */
export function rysujTrase(ctx: CanvasRenderingContext2D, k: Kadr): void {
  const taxi = ui.me?.taxi
  if (taxi) {
    const wSrodku = ui.me!.auto === taxi.auto
    const jedzie = wSrodku && taxi.stan !== 'pasy'
    const trasa = jedzie ? odMiejsca(taxi.trasa, naTrasie(taxi.trasa, mojeMiejsce()).ile) : taxi.trasa
    return rysujKurs(ctx, k, {...taxi, trasa}, taxi.cel, wSrodku ? null : mojeMiejsce())
  }
  const autem = trop.nawigacja && podroz.plan?.autem
  if (autem) return ulicami(ctx, k, odMiejsca(autem.trasa, naTrasie(autem.trasa, mojeMiejsce()).ile), '#37b36f', '#fff')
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
