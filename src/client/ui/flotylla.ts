import {onBeforeUnmount, onMounted, ref, type Ref} from 'vue'
import type {Akwen} from '../../shared/catalog/statki.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PortStop, StatekInfo} from '../../shared/protocol.ts'
import {SINK_MS} from '../../shared/zegluga.ts'
import {act, serverNow, ui} from '../state.ts'
import {world} from '../world.ts'
import {type Kadr, naEkran} from './mapa.ts'
import {kat, liczba} from './slowa.ts'

/** Pole na sekundę to na oko 5,4 węzła; na wodzie nikt nie liczy w kilometrach */
export const wezly = (v: number): number => Math.round(v * 5.4)

export const WODY: readonly (readonly [Akwen, string])[] = [
  ['rzeka', 'Rzeka'],
  ['jezioro', 'Jezioro'],
  ['morze', 'Morze']
]

/** Moje statki stoją po całym świecie, a przeglądarka zna tylko te z okolicy, więc o resztę pyta się serwer */
export function mojeStatki(co = 3000): {statki: Ref<StatekInfo[] | null>; porty: Ref<PortStop[]>; odswiez: () => Promise<void>} {
  const statki = ref<StatekInfo[] | null>(null)
  const porty = ref<PortStop[]>([])
  const odswiez = async (): Promise<void> => {
    const wynik = await act({t: 'statki'})
    if (!wynik) return
    statki.value = wynik.statki ?? []
    porty.value = wynik.stops ?? []
  }
  let zegar = 0
  onMounted(() => {
    void odswiez()
    zegar = window.setInterval(odswiez, co)
  })
  onBeforeUnmount(() => clearInterval(zegar))
  return {statki, porty, odswiez}
}

export function gdzieStatek(s: StatekInfo): {napis: string; kat: number; far: number} {
  const {x, y} = world.statki.get(s.id) ?? s
  const me = ui.me ?? {x, y}
  const [dx, dy] = [x - me.x, y - me.y]
  const far = Math.hypot(dx, dy)
  const napis =
    ui.me?.statek === s.id
      ? tr('Jesteś na pokładzie')
      : far < 3
        ? tr('tuż obok')
        : far >= 100
          ? tr('{n} km stąd', {n: Math.round(far / 100)})
          : tr('{n} m stąd', {n: Math.round(far) * 10})
  return {far, kat: kat(dx, dy), napis}
}

/** Wrak leży w stoczni dopiero wtedy, gdy orkiestra skończy */
export const naDnie = (s: StatekInfo): boolean => s.sunk !== undefined && serverNow() > s.sunk + SINK_MS

export const ileCzasu = (ms: number): string =>
  ms >= 90_000 ? tr('{n} min', {n: Math.round(ms / 60_000)}) : tr('{n} s', {n: Math.max(1, Math.round(ms / 1000))})

/** Jaką część drogi laweta ma już za sobą */
export const drogaLawety = (s: StatekInfo): number =>
  s.hauled && s.haul ? Math.min(1, Math.max(0, (serverNow() - s.haul.since) / (s.hauled - s.haul.since))) : 0

export const odleglosc = (pola: number): string =>
  pola >= 100 ? tr('{n} km', {n: liczba(pola / 100)}) : tr('{n} m', {n: Math.round(pola) * 10})

/** Statki na mapie: kotwica tam, gdzie stoją, a przewożone jadą po przerywanej kresce */
export function rysujStatki(ctx: CanvasRenderingContext2D, k: Kadr, statki: readonly StatekInfo[]): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.font = "760 17px/1 'Sofia Sans Extra Condensed Variable', sans-serif"
  for (const s of statki) {
    let [x, y] = naEkran(k, s.x, s.y)
    let podpis = s.name
    if (s.hauled && s.haul) {
      const [ax, ay] = naEkran(k, ...s.haul.from)
      const [bx, by] = naEkran(k, ...s.haul.to)
      const t = drogaLawety(s)
      x = ax + (bx - ax) * t
      y = ay + (by - ay) * t
      podpis = `${s.name}: ${ileCzasu(s.hauled - serverNow())}`
      ctx.setLineDash([9, 8])
      for (const [w, c] of [
        [7, 'rgb(16 31 60 / 0.7)'],
        [3.5, '#ffc83d']
      ] as const) {
        ctx.lineWidth = w
        ctx.strokeStyle = c
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(bx, by)
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.fillStyle = '#ffc83d'
      ctx.beginPath()
      ctx.arc(bx, by, 5, 0, Math.PI * 2)
      ctx.fill()
    }
    if (x < -40 || y < -40 || x > k.w + 40 || y > k.h + 40) continue
    ctx.beginPath()
    ctx.moveTo(x - 12, y + 1)
    ctx.lineTo(x + 12, y + 1)
    ctx.lineTo(x + 7, y + 9)
    ctx.lineTo(x - 8, y + 9)
    ctx.closePath()
    ctx.moveTo(x - 1, y - 2)
    ctx.lineTo(x - 1, y - 14)
    ctx.lineTo(x + 9, y - 2)
    ctx.closePath()
    ctx.lineWidth = 5
    ctx.strokeStyle = '#fff7e2'
    ctx.stroke()
    ctx.fillStyle = s.sunk === undefined ? s.color : '#7f8b9c'
    ctx.fill()
    if (k.skala < 0.7 && !s.hauled) continue
    ctx.lineWidth = 5
    ctx.strokeStyle = 'rgb(16 31 60 / 0.85)'
    ctx.strokeText(podpis, x, y + 21)
    ctx.fillStyle = '#fff'
    ctx.fillText(podpis, x, y + 21)
  }
  ctx.restore()
}
