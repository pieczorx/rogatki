<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {CHUNK, chunkOf, clamp, LIMIT} from '../../../shared/geo.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import {actions} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {atlas, type Kadr, naSwiat, rysujZnaki} from '../mapa.ts'
import {mojeMiejsce, mojePociagi} from '../pamiec.ts'
import {ile} from '../slowa.ts'

const MIN = 0.12
const MAKS = 9

const plotno = ref<HTMLCanvasElement>()
const kadr: Kadr = {...mojeMiejsce(), skala: 1.6, w: 0, h: 0, px: 1}
/** Na początek widać wszystko, co odkryte w okolicy, ale nie z tak wysoka, żeby zginęły nazwy */
function dopasuj(): void {
  let zasieg = CHUNK * 1.5
  for (const {x: cx, y: cy} of [...world.explored].map(chunkOf)) {
    const d = Math.max(Math.abs((cx + 0.5) * CHUNK - kadr.x), Math.abs((cy + 0.5) * CHUNK - kadr.y)) + CHUNK / 2
    if (d < CHUNK * 9) zasieg = Math.max(zasieg, d)
  }
  kadr.skala = clamp(Math.min(kadr.w, kadr.h) / 2 / (zasieg * 1.08), 1.2, 5)
}

const wskazane = ref<{x: number; y: number} | null>(null)
let pociagi: TrainSummary[] = []
let petla = 0
let zegar = 0
let ostatnio = 0
let brudne = true
let dopasowane = false

function klatka(teraz: number): void {
  petla = requestAnimationFrame(klatka)
  const c = plotno.value
  // Bez ruchu ręką wystarczy osiem razy na sekundę: tyle trzeba jadącym pociągom
  if (!c || (!brudne && teraz - ostatnio < 120)) return
  ostatnio = teraz
  kadr.px = Math.min(2, devicePixelRatio || 1)
  kadr.w = c.clientWidth
  kadr.h = c.clientHeight
  if (!kadr.w || !kadr.h) return
  if (!dopasowane) {
    dopasowane = true
    dopasuj()
  }
  const w = Math.round(kadr.w * kadr.px)
  const h = Math.round(kadr.h * kadr.px)
  if (c.width !== w || c.height !== h) {
    c.width = w
    c.height = h
  }
  const ctx = c.getContext('2d')!
  brudne = atlas.rysuj(ctx, kadr)
  rysujZnaki(ctx, kadr, {nazwy: true, pociagi, wskazane: wskazane.value})
}

const spis = async (): Promise<void> => {
  pociagi = (await mojePociagi()) ?? pociagi
}
onMounted(() => {
  petla = requestAnimationFrame(klatka)
  zegar = window.setInterval(spis, 5000)
  void spis()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(petla)
  clearInterval(zegar)
})

// --- Przesuwanie, zbliżanie i dotknięcie ---

const palce = new Map<number, {x: number; y: number}>()
let przejechane = 0
let rozstaw = 0

const lokalnie = (e: MouseEvent): {x: number; y: number} => {
  const r = plotno.value!.getBoundingClientRect()
  return {x: e.clientX - r.left, y: e.clientY - r.top}
}
/** Zbliża tak, żeby punkt pod kursorem został na swoim miejscu */
function zbliz(razy: number, x = kadr.w / 2, y = kadr.h / 2): void {
  const [wx, wy] = naSwiat(kadr, x, y)
  kadr.skala = clamp(kadr.skala * razy, MIN, MAKS)
  const [nx, ny] = naSwiat(kadr, x, y)
  przesun(wx - nx, wy - ny)
}
function przesun(dx: number, dy: number): void {
  kadr.x = clamp(kadr.x + dx, -LIMIT, LIMIT)
  kadr.y = clamp(kadr.y + dy, -LIMIT, LIMIT)
  brudne = true
}
function dol(e: PointerEvent): void {
  plotno.value!.setPointerCapture(e.pointerId)
  palce.set(e.pointerId, lokalnie(e))
  if (palce.size === 1) przejechane = 0
  rozstaw = 0
}
function ruch(e: PointerEvent): void {
  const stary = palce.get(e.pointerId)
  if (!stary) return
  const nowy = lokalnie(e)
  palce.set(e.pointerId, nowy)
  przejechane += Math.hypot(nowy.x - stary.x, nowy.y - stary.y)
  przesun(-(nowy.x - stary.x) / kadr.skala / palce.size, -(nowy.y - stary.y) / kadr.skala / palce.size)
  if (palce.size === 2) {
    const [a, b] = [...palce.values()] as [{x: number; y: number}, {x: number; y: number}]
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
  const [wx, wy] = naSwiat(kadr, x, y)
  pokaz(wx, wy)
}
function pokaz(x: number, y: number): void {
  wskazane.value = {x, y}
  brudne = true
  actions.lookAt(x, y)
}
function idz(x: number, y: number): void {
  Object.assign(kadr, {x, y, skala: Math.max(kadr.skala, 1.2)})
  pokaz(x, y)
}
function doMnie(): void {
  Object.assign(kadr, mojeMiejsce())
  wskazane.value = null
  brudne = true
}

/** Lista najbliższych miast: dla klawiatury i pada to jedyna droga po mapie, a dla reszty skrót */
const miasta = computed(() => {
  const tu = mojeMiejsce()
  return [...world.towns.values()]
    .map(t => ({t, d: Math.hypot(t.x - tu.x, t.y - tu.y)}))
    .sort((a, b) => a.d - b.d)
    .slice(0, 14)
})
</script>

<template>
  <Arkusz
    tytul="Mapa"
    :podtytul="`Zadrukowane to odkryte. ${ile(world.explored.size, 'arkusz', 'arkusze', 'arkuszy')}`"
    szeroki
    class="mapa"
  >
    <template #gora>
      <div class="arkusz-mapy">
        <canvas
          ref="plotno"
          @pointerdown="dol"
          @pointermove="ruch"
          @pointerup="gora"
          @pointercancel="gora"
          @wheel.prevent="e => zbliz(Math.exp(-e.deltaY * 0.0016), lokalnie(e).x, lokalnie(e).y)"
        />
        <div class="lupa">
          <button type="button" aria-label="Przybliż" @click="zbliz(1.6)"><Ikona znak="plus" /></button>
          <button type="button" aria-label="Oddal" @click="zbliz(1 / 1.6)"><Ikona znak="minus" /></button>
          <button type="button" aria-label="Pokaż, gdzie jestem" data-start @click="doMnie"><Ikona znak="strzalka" /></button>
        </div>
      </div>
      <nav v-if="miasta.length" class="miasta" aria-label="Najbliższe miejscowości">
        <button v-for="{t, d} in miasta" :key="t.id" type="button" @click="idz(t.x, t.y)">
          {{ t.name }} <small class="liczba">{{ Math.round(d) }}</small>
        </button>
      </nav>
    </template>
  </Arkusz>
</template>

<style scoped>
.arkusz-mapy {
  position: relative;
  flex: 1;
  min-height: 0;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #efece2;
  cursor: grab;
  touch-action: none;
}

canvas:active {
  cursor: grabbing;
}

.lupa {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: grid;
  gap: 4px;
}

.lupa button {
  --ikona: 20px;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border: 0;
  border-radius: 6px;
  background: var(--granat);
  color: #fff;
}

.lupa button:hover {
  background: var(--granat-j);
}

.miasta {
  display: flex;
  flex: none;
  gap: 4px 18px;
  overflow-x: auto;
  padding: 0 16px;
  border-top: 2px solid var(--druk);
  scrollbar-width: none;
}

.miasta button {
  flex: none;
  min-height: 48px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--granat);
  font: 720 21px/1 var(--napis);
}

.miasta button:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.miasta small {
  color: var(--szary);
  font-weight: 550;
  font-size: 17px;
}

.mapa :deep(.tresc) {
  display: none;
}
</style>
