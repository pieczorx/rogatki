<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {StatekType} from '../../../shared/catalog/statki.ts'
import {clamp} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import Ikona from '../Ikona.vue'
import type {Edytor} from '../kurs.ts'
import {atlas, type Kadr, naEkran} from '../mapa.ts'
import {rysujPlycizny} from '../plycizny.ts'
import {przesuwanie} from '../przesuwanie.ts'

/**
 * Kurs na mapie: kreska przez przystanki po kolei, a obok wszystkie, do których ten pojazd jeszcze dojedzie.
 * Stuknięcie w przystanek dokłada go albo zdejmuje.
 */
const {k, statek} = defineProps<{
  k: Edytor
  /** Statek widzi na mapie także to, dokąd nie wpłynie */
  statek?: StatekType | undefined
}>()
/** Na cały panel, na telefonie i do długich linii */
const duza = defineModel<boolean>('duza', {default: false})

const plotno = ref<HTMLCanvasElement>()
const kadr: Kadr = {x: 0, y: 0, skala: 2, w: 0, h: 0, px: 1}
let petla = 0
let ostatnio = 0
let brudne = true
/** Kto sam przesunął mapę, temu nikt jej nie poprawia, dopóki nie poprosi o całą linię */
let swobodna = false

const NAPIS = "'Sofia Sans Extra Condensed Variable', sans-serif"
/** Palec jest szerszy od kropki na mapie */
const PALEC = 26
/** Tyle pikseli zostaje na nazwy i przyciski, żeby żaden przystanek nie leżał pod lupą */
const BRZEG = {lewy: 60, prawy: 108, gora: 44, dol: 66}

const stacje = (): readonly {id: number; name: string; x: number; y: number}[] => k.zasieg.value?.stops ?? []
const urwane = (): {x: number; y: number} | null => k.wynik.value?.powod ?? k.zasieg.value?.why ?? k.zasieg.value?.ostrzezenie ?? null

/** Cały kurs w kadrze, z miejscem na nazwy; bez kursu wszystko, dokąd da się dojechać */
function dopasuj(): void {
  const kurs = k.naMapie.value
  const punkty: {x: number; y: number}[] = [...(kurs.length > 1 ? kurs : [...kurs, ...stacje()])]
  for (const p of [kurs.length > 1 ? null : k.miejsce(), urwane()]) if (p) punkty.push(p)
  if (!punkty.length) return
  const [xs, ys] = [punkty.map(p => p.x), punkty.map(p => p.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  kadr.skala = clamp(
    Math.min((kadr.w - BRZEG.lewy - BRZEG.prawy) / (x1 - x0 + 1), (kadr.h - BRZEG.gora - BRZEG.dol) / (y1 - y0 + 1)),
    0.1,
    7
  )
  kadr.x = (x0 + x1 + 1) / 2 + (BRZEG.prawy - BRZEG.lewy) / 2 / kadr.skala
  kadr.y = (y0 + y1 + 1) / 2 + (BRZEG.dol - BRZEG.gora) / 2 / kadr.skala
}

function linia(ctx: CanvasRenderingContext2D): void {
  const kurs = k.naMapie.value
  if (kurs.length < 2) return
  ctx.beginPath()
  const trasy = k.zasieg.value?.trasy
  if (trasy?.length)
    for (const t of trasy) {
      ctx.moveTo(...naEkran(kadr, t[0]!, t[1]!))
      for (let i = 2; i < t.length; i += 2) ctx.lineTo(...naEkran(kadr, t[i]!, t[i + 1]!))
    }
  else {
    for (const s of kurs) ctx.lineTo(...naEkran(kadr, s.x + 0.5, s.y + 0.5))
    if (k.kurs.value.tryb === 'petla') ctx.closePath()
  }
  ctx.lineJoin = 'round'
  for (const [barwa, gruba] of [
    ['rgb(255 247 226 / 0.9)', 8],
    ['#cf3f2b', 4]
  ] as const) {
    ctx.strokeStyle = barwa
    ctx.lineWidth = gruba
    ctx.stroke()
  }
}

type Pole = [number, number, number, number]

function przystanki(ctx: CanvasRenderingContext2D): void {
  const numery = new Map<number, number[]>()
  for (const [i, id] of k.kurs.value.stops.entries()) numery.set(id, [...(numery.get(id) ?? []), i + 1])
  const wKursie = [...new Map(k.naMapie.value.map(s => [s.id, s])).values()]
  const widac = [...wKursie, ...stacje().filter(s => !numery.has(s.id))]
    .map(s => ({s, nr: numery.get(s.id)?.join(', '), at: naEkran(kadr, s.x + 0.5, s.y + 0.5)}))
    .filter(({at: [x, y]}) => x > -20 && y > -20 && x < kadr.w + 20 && y < kadr.h + 20)
  const zajete: Pole[] = []
  const wolne = (p: Pole): boolean => !zajete.some(z => p[0] < z[2] && p[2] > z[0] && p[1] < z[3] && p[3] > z[1])
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Najpierw kropki, bo żadna nazwa nie może zasłonić przystanku, w który ktoś chce trafić
  for (const {nr, at} of widac) {
    const [x, y] = at
    ctx.font = `800 17px ${NAPIS}`
    const pol = nr ? Math.max(12, ctx.measureText(nr).width / 2 + 6) : 9
    ctx.beginPath()
    ctx.roundRect(x - pol, y - (nr ? 12 : 9), pol * 2, nr ? 24 : 18, nr ? 8 : 9)
    ctx.fillStyle = nr ? '#ffc83d' : '#1d3560'
    ctx.fill()
    ctx.strokeStyle = nr ? '#1b2338' : '#fff7e2'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.fillStyle = nr ? '#1b2338' : '#fff7e2'
    if (nr) ctx.fillText(nr, x, y + 1)
    else ctx.fillText('+', x, y)
    zajete.push([x - pol, y - 11, x + pol, y + 11])
  }
  for (const {s, nr, at} of widac) {
    const [x, y] = at
    ctx.font = `740 ${nr ? 20 : 18}px ${NAPIS}`
    const pol = ctx.measureText(s.name).width / 2 + 4
    const sx = clamp(x, pol + 4, kadr.w - pol - 4)
    // Nad kropką, pod nią albo wcale: nazwa na nazwie nie mówi nic
    const miejsce = [y - 25, y + 26].find(sy => wolne([sx - pol, sy - 9, sx + pol, sy + 9]))
    if (miejsce === undefined) continue
    zajete.push([sx - pol, miejsce - 9, sx + pol, miejsce + 9])
    ctx.strokeStyle = 'rgb(16 31 60 / 0.9)'
    ctx.lineWidth = 4.5
    ctx.strokeText(s.name, sx, miejsce)
    ctx.fillStyle = nr ? '#ffe9a8' : '#fff'
    ctx.fillText(s.name, sx, miejsce)
  }
}

function znaki(ctx: CanvasRenderingContext2D): void {
  const pojazd = k.miejsce()
  if (pojazd) {
    const [x, y] = naEkran(kadr, pojazd.x, pojazd.y)
    ctx.beginPath()
    ctx.roundRect(x - 9, y - 6, 18, 12, 3)
    ctx.fillStyle = '#e2543c'
    ctx.fill()
    ctx.strokeStyle = '#fff7e2'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }
  const koniec = urwane()
  if (!koniec) return
  // Znak zakazu w miejscu, w którym kończy się droga
  const [x, y] = naEkran(kadr, koniec.x + 0.5, koniec.y + 0.5)
  ctx.beginPath()
  ctx.arc(x, y, 12, 0, Math.PI * 2)
  ctx.fillStyle = '#cf3f2b'
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.fillRect(x - 7, y - 2, 14, 4)
}

function klatka(teraz: number): void {
  petla = requestAnimationFrame(klatka)
  const c = plotno.value
  // Bez ruchu ręką wystarczy osiem razy na sekundę: tyle trzeba jadącemu pojazdowi
  if (!c?.clientWidth || (!brudne && teraz - ostatnio < 120)) return
  ostatnio = teraz
  Object.assign(kadr, {px: Math.min(2, devicePixelRatio || 1), w: c.clientWidth, h: c.clientHeight})
  if (!swobodna) dopasuj()
  const [w, h] = [Math.round(kadr.w * kadr.px), Math.round(kadr.h * kadr.px)]
  if (c.width !== w || c.height !== h) Object.assign(c, {width: w, height: h})
  const ctx = c.getContext('2d')!
  brudne = atlas.rysuj(ctx, kadr)
  if (statek && rysujPlycizny(ctx, kadr, statek)) brudne = true
  ctx.lineJoin = ctx.lineCap = 'round'
  linia(ctx)
  przystanki(ctx)
  znaki(ctx)
}

function stuk(px: number, py: number): void {
  let najblizsza: number | null = null
  let ile = PALEC
  for (const s of [...k.naMapie.value, ...stacje()]) {
    const [x, y] = naEkran(kadr, s.x + 0.5, s.y + 0.5)
    const d = Math.hypot(x - px, y - py)
    if (d < ile) [ile, najblizsza] = [d, s.id]
  }
  if (najblizsza === null) return
  // Po stuknięciu mapa ma zostać tam, gdzie jest, bo palec celuje już w następny przystanek
  swobodna = true
  k.przelacz(najblizsza)
}

const reka = przesuwanie(plotno, kadr, {
  min: 0.1,
  maks: 9,
  ruszono: () => (brudne = swobodna = true),
  stuk
})
function calosc(): void {
  swobodna = false
  brudne = true
}
// Kurs ułożony przez grę ogląda się w całości
watch(k.wynik, calosc)
watch([k.naMapie, k.zasieg], () => (brudne = true))
onMounted(() => (petla = requestAnimationFrame(klatka)))
onBeforeUnmount(() => cancelAnimationFrame(petla))
</script>

<template>
  <div class="mapka" :class="{duza}">
    <!-- Klawiatura i pad wybierają z listy pod mapą -->
    <canvas
      ref="plotno"
      role="img"
      :aria-label="tr('Mapa kursu i przystanków, do których dojedzie ten pojazd')"
      @pointerdown="reka.dol"
      @pointermove="reka.ruch"
      @pointerup="reka.gora"
      @pointercancel="reka.gora"
      @wheel.prevent="reka.kolko"
    />
    <p v-if="k.uklada.value" class="liczy szklo" role="status">{{ tr('Szukamy najlepszej linii…') }}</p>
    <div class="lupa">
      <button type="button" :aria-label="tr('Przybliż')" @click="reka.zbliz(1.6)"><Ikona znak="plus" /></button>
      <button type="button" :aria-label="tr('Oddal')" @click="reka.zbliz(1 / 1.6)"><Ikona znak="minus" /></button>
      <button type="button" :aria-label="tr('Pokaż cały kurs')" :title="tr('Pokaż cały kurs')" @click="calosc"><Ikona znak="cel" /></button>
    </div>
    <button type="button" class="rozmiar" :aria-pressed="duza" @click="duza = !duza">
      <Ikona znak="mapa" /> {{ duza ? tr('Mniejsza mapa') : tr('Większa mapa') }}
    </button>
  </div>
</template>

<style scoped>
.mapka {
  position: relative;
  flex: none;
  height: 296px;
}

.mapka.duza {
  flex: 1 0 64%;
  height: auto;
}

.ciasno .mapka:not(.duza) {
  height: 31dvh;
}

.lezy .mapka:not(.duza) {
  height: 48dvh;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #17294d;
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

canvas:active {
  cursor: var(--mysz-trzyma);
}

.liczy {
  --faza: 9px;
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 8px 14px;
  font: 700 19px/1 var(--napis);
  pointer-events: none;
}

.lupa {
  position: absolute;
  right: 10px;
  bottom: 12px;
  display: grid;
  gap: 7px;
}

.lupa button,
.rozmiar {
  --ikona: 20px;
  display: grid;
  place-items: center;
  width: 46px;
  height: 44px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow:
    0 4px 0 #b3bfd4,
    var(--cien);
}

.rozmiar {
  position: absolute;
  bottom: 12px;
  left: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: auto;
  padding: 0 14px 0 11px;
  font: 700 19px/1 var(--napis);
}

.lupa button:active,
.rozmiar:active {
  translate: 0 3px;
  box-shadow: 0 1px 0 #b3bfd4;
}
</style>
