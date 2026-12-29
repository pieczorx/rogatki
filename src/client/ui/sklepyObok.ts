import {shallowRef} from 'vue'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {chunkAt} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import {rodzajeSklepu, type RodzajSklepu, type SklepyObok} from '../../shared/sklepy-obok.ts'
import {actions} from '../state.ts'
import {world} from '../world.ts'
import {IKONY} from './ikony.ts'
import {type Kadr, naEkran, tabliczka} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'

export const RODZAJE: Record<RodzajSklepu, {nazwa: string; poCo: string; ikona: keyof typeof IKONY; kolor: string}> = {
  kram: {nazwa: tr('Kram'), poCo: tr('Kanapki, parasol i wszystko po trochu'), ikona: 'sklep', kolor: '#c8452f'},
  ubrania: {nazwa: tr('Ubrania'), poCo: tr('Od czapki po skarpety'), ikona: 'ubranie', kolor: '#8a4fa8'},
  telefon: {nazwa: tr('Telefony'), poCo: tr('Telefon do pisania i zamawiania'), ikona: 'telefon', kolor: '#15808a'},
  komis: {nazwa: tr('Komis'), poCo: tr('Tanie auta z przeszłością'), ikona: 'auto', kolor: '#a8620c'},
  salon: {nazwa: tr('Salon'), poCo: tr('Lepsze auta i jazda próbna'), ikona: 'auto', kolor: '#2f5fb0'},
  stocznia: {nazwa: tr('Stocznia'), poCo: tr('Łódki i statki, zawsze nad wodą'), ikona: 'kotwica', kolor: '#1d3560'}
}

/** Co powiedział serwer. Zostaje po zamknięciu panelu, żeby następnym razem lista była od razu. */
export const obok = shallowRef<readonly SklepyObok[] | null>(null)

/** Sklepy na mapę: te z okolicy i te z ostatniej odpowiedzi serwera */
const naMapie = new Map<number, PlaceInfo & {co: RodzajSklepu}>()
function dopisz(p: PlaceInfo): void {
  const [co] = rodzajeSklepu(buildingType(p.type))
  if (co) naMapie.set(p.id, {...p, co})
}
world.on('building', b => {
  const {size} = buildingType(b.type)
  dopisz({id: b.id, type: b.type, x: b.x + size / 2, y: b.y + size / 2})
})
// Kawałek mapy, który został z tyłu, zabiera budynki z pamięci przeglądarki, ale sklep dalej tam stoi
world.on('building-gone', b => void (world.chunks.has(chunkAt(b.x, b.y)) && naMapie.delete(b.id)))
world.on('reset', () => naMapie.clear())

export async function odswiezSklepy(): Promise<void> {
  // Cicho: kto otwiera mapę dwa razy z rzędu, widzi poprzednią odpowiedź
  const wynik = await actions.act({t: 'sklepy-obok'})
  if (!wynik.ok || !wynik.sklepy) return
  obok.value = wynik.sklepy
  for (const p of wynik.sklepy.flatMap(s => s.znane)) dopisz(p)
}

const rysunki = new Map<string, Path2D>()
function rysunek(ikona: keyof typeof IKONY): Path2D {
  let r = rysunki.get(ikona)
  if (!r) {
    r = new Path2D()
    for (const [, d] of IKONY[ikona].matchAll(/ d="([^"]+)"/g)) r.addPath(new Path2D(d))
    rysunki.set(ikona, r)
  }
  return r
}

/** Połowa boku tabliczki. Na mapce mniejsza, bo tam liczy się każdy piksel. */
const pol = (k: Kadr): number => (k.w < 260 ? 7 : Math.max(9, Math.min(12, 6 + k.skala * 1.3)))

/** Tabliczki sklepów. W mieście stoi ich sto, więc bliższa zasłania dalszą, zamiast na nią wchodzić. */
export function rysujSklepy(ctx: CanvasRenderingContext2D, k: Kadr): void {
  if (k.skala < 0.55) return
  const s = pol(k)
  const ja = mojeMiejsce()
  const zajete: [number, number][] = [naEkran(k, ja.x, ja.y)]
  ctx.save()
  ctx.lineWidth = 1.8
  for (const p of naMapie.values()) {
    const [x, y] = naEkran(k, p.x, p.y)
    if (x < -s || y < -s || x > k.w + s || y > k.h + s) continue
    if (zajete.some(([zx, zy]) => Math.abs(zx - x) < s * 1.7 && Math.abs(zy - y) < s * 1.7)) continue
    zajete.push([x, y])
    const {kolor, ikona} = RODZAJE[p.co]
    tabliczka(ctx, x - s, y - s, s * 2, s * 2, s * 0.45)
    ctx.fillStyle = kolor
    ctx.fill()
    ctx.strokeStyle = '#fff7e2'
    ctx.stroke()
    ctx.save()
    ctx.translate(x - s * 0.72, y - s * 0.72)
    ctx.scale((s * 1.44) / 24, (s * 1.44) / 24)
    ctx.fillStyle = '#fff'
    ctx.fill(rysunek(ikona), 'evenodd')
    ctx.restore()
  }
  ctx.restore()
}

/** Sklep pod palcem na dużej mapie */
export function sklepPod(k: Kadr, x: number, y: number): PlaceInfo | null {
  if (k.skala < 0.55) return null
  let best: PlaceInfo | null = null
  let near = pol(k) + 6
  for (const p of naMapie.values()) {
    const [px, py] = naEkran(k, p.x, p.y)
    const d = Math.hypot(px - x, py - y)
    if (d < near) [best, near] = [p, d]
  }
  return best
}
