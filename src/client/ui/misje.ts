import type {Rodzina} from '../../shared/misje.ts'
import {type Cel, celMisji, kluczMisji, propozycje, sprawy, trwajace} from '../misje.ts'
import {kluczZlecenia, mety} from '../prowadzenie.ts'
import {type Kadr, naEkran} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'

/** Znak i kolor rodziny: te same na mapie, w panelu i na planszy rozmowy */
export const WYGLAD: Record<Rodzina, {znak: string; kolor: string}> = {
  poslaniec: {znak: 'wyslij', kolor: '#3f9fc7'},
  zwierzaki: {znak: 'krowa', kolor: '#b07a45'},
  tropiciel: {znak: 'lupa', kolor: '#8c6bb8'},
  kolej: {znak: 'przejazd', kolor: '#e2543c'},
  kuchnia: {znak: 'zbierz', kolor: '#ef8a3a'},
  wyczyny: {znak: 'meta', kolor: '#45a772'},
  towarzyskie: {znak: 'gest', kolor: '#d96a9c'},
  przyroda: {znak: 'las', kolor: '#5f9a3c'},
  kierowca: {znak: 'auto', kolor: '#4f74c4'},
  rece: {znak: 'narzedzia', kolor: '#c98a2a'},
  historie: {znak: 'album', kolor: '#a3543f'}
}

/** Kartka z tablicy na stacji */
export const ZLECENIE = '#c08e58'

export const metry = (pola: number): string => (pola < 100 ? `${Math.round(pola) * 10} m` : `${(pola / 100).toFixed(1)} km`)

function krazek(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kolor: string): void {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.lineWidth = r * 0.55
  ctx.strokeStyle = '#fff7e2'
  ctx.stroke()
  ctx.fillStyle = kolor
  ctx.fill()
}

function wykrzyknik(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kolor: string): void {
  ctx.fillStyle = kolor
  ctx.beginPath()
  ctx.moveTo(x - r * 0.24, y - r * 0.68)
  ctx.lineTo(x + r * 0.24, y - r * 0.68)
  ctx.lineTo(x + r * 0.13, y + r * 0.2)
  ctx.lineTo(x - r * 0.13, y + r * 0.2)
  ctx.closePath()
  ctx.fill()
  ctx.fillRect(x - r * 0.15, y + r * 0.36, r * 0.3, r * 0.3)
}

/** Propozycje jako wykrzykniki, a trwające sprawy i zlecenia jako kropki; ta ze strzałką trzyma się brzegu, gdy jest poza kadrem */
export function rysujMisje(ctx: CanvasRenderingContext2D, k: Kadr, r = 9): void {
  const {x: mx, y: my} = mojeMiejsce()
  ctx.save()
  for (const m of propozycje()) {
    const [x, y] = naEkran(k, m.giver!.x, m.giver!.y)
    if (x < -r || y < -r || x > k.w + r || y > k.h + r) continue
    krazek(ctx, x, y, r, '#ffc83d')
    wykrzyknik(ctx, x, y, r, '#1b2338')
  }
  for (const z of mety()) kropka(ctx, k, {...z, r: 0, szuka: false}, ZLECENIE, kluczZlecenia(z.id) === sprawy.cel, r)
  for (const m of trwajace()) {
    const cel = celMisji(m, mx, my)
    if (cel) kropka(ctx, k, cel, WYGLAD[m.rodzina].kolor, kluczMisji(m.id) === sprawy.cel, r)
  }
  ctx.restore()
}

function kropka(ctx: CanvasRenderingContext2D, k: Kadr, cel: Omit<Cel, 'far'>, kolor: string, main: boolean, r: number): void {
  const [px, py] = naEkran(k, cel.x, cel.y)
  const kolo = cel.r * k.skala
  if (kolo > r * 0.8) {
    ctx.beginPath()
    ctx.arc(px, py, kolo, 0, Math.PI * 2)
    ctx.globalAlpha = main ? 0.34 : 0.2
    ctx.fillStyle = kolor
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.lineWidth = 2
    ctx.strokeStyle = '#fff7e2'
    ctx.setLineDash([6, 5])
    ctx.stroke()
    ctx.setLineDash([])
  }
  const brzeg = r + 5
  const x = Math.max(brzeg, Math.min(k.w - brzeg, px))
  const y = Math.max(brzeg, Math.min(k.h - brzeg, py))
  const poza = Math.hypot(px - x, py - y) > 2
  if (poza && !main) return
  if (cel.szuka && !poza) return
  if (poza) {
    // Dziób pokazuje, w którą stronę
    const a = Math.atan2(py - k.h / 2, px - k.w / 2)
    ctx.beginPath()
    ctx.moveTo(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7))
    ctx.lineTo(x + Math.cos(a + 0.9) * r, y + Math.sin(a + 0.9) * r)
    ctx.lineTo(x + Math.cos(a - 0.9) * r, y + Math.sin(a - 0.9) * r)
    ctx.closePath()
    ctx.fillStyle = '#fff7e2'
    ctx.fill()
  }
  krazek(ctx, x, y, main ? r : r * 0.8, kolor)
  ctx.beginPath()
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
}
