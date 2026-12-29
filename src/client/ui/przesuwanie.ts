import type {Ref} from 'vue'
import {clamp, LIMIT} from '../../shared/geo.ts'
import {type Kadr, naSwiat} from './mapa.ts'

type Punkt = {x: number; y: number}

/** Ręka na mapie: przesuwanie, szczypanie, kółko i stuknięcie. Wspólne dla dużej mapy i mapy kursu. */
export function przesuwanie(
  plotno: Ref<HTMLCanvasElement | undefined>,
  kadr: Kadr,
  na: {min: number; maks: number; ruszono: () => void; stuk: (px: number, py: number) => void}
) {
  const palce = new Map<number, Punkt>()
  let przejechane = 0
  let rozstaw = 0

  const lokalnie = (e: MouseEvent): Punkt => {
    const r = plotno.value!.getBoundingClientRect()
    return {x: e.clientX - r.left, y: e.clientY - r.top}
  }
  function przesun(dx: number, dy: number): void {
    kadr.x = clamp(kadr.x + dx, -LIMIT, LIMIT)
    kadr.y = clamp(kadr.y + dy, -LIMIT, LIMIT)
    na.ruszono()
  }
  /** Zbliża tak, żeby punkt pod kursorem został na swoim miejscu */
  function zbliz(razy: number, x = kadr.w / 2, y = kadr.h / 2): void {
    const [wx, wy] = naSwiat(kadr, x, y)
    kadr.skala = clamp(kadr.skala * razy, na.min, na.maks)
    const [nx, ny] = naSwiat(kadr, x, y)
    przesun(wx - nx, wy - ny)
  }
  function dol(e: PointerEvent): void {
    plotno.value!.setPointerCapture(e.pointerId)
    palce.set(e.pointerId, lokalnie(e))
    if (palce.size === 1) przejechane = 0
    rozstaw = 0
  }
  function ruch(e: PointerEvent): void {
    const nowy = lokalnie(e)
    const stary = palce.get(e.pointerId)
    if (!stary) return
    palce.set(e.pointerId, nowy)
    przejechane += Math.hypot(nowy.x - stary.x, nowy.y - stary.y)
    przesun(-(nowy.x - stary.x) / kadr.skala / palce.size, -(nowy.y - stary.y) / kadr.skala / palce.size)
    if (palce.size === 2) {
      const [a, b] = [...palce.values()] as [Punkt, Punkt]
      const teraz = Math.hypot(a.x - b.x, a.y - b.y)
      if (rozstaw) zbliz(teraz / rozstaw, (a.x + b.x) / 2, (a.y + b.y) / 2)
      rozstaw = teraz
    }
  }
  function gora(e: PointerEvent): void {
    const byl = palce.delete(e.pointerId)
    rozstaw = 0
    if (!byl || palce.size || przejechane > 8 || e.type === 'pointercancel') return
    const {x, y} = lokalnie(e)
    na.stuk(x, y)
  }
  const kolko = (e: WheelEvent): void => {
    const {x, y} = lokalnie(e)
    zbliz(Math.exp(-e.deltaY * 0.0016), x, y)
  }
  return {lokalnie, zbliz, dol, ruch, gora, kolko}
}
