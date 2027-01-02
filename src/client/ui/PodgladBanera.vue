<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import {ozdobaModel} from '../render/models/ozdoby/index.ts'
import type {Ekran} from '../render/tablice.ts'
import {type Rzut, rzuty, zdjecie} from './model.ts'

/**
 * Nośnik z grafiką gracza. Aparat w sklepie nie ma perspektywy, więc płaska tablica jest na zdjęciu równoległobokiem
 * i grafikę wystarczy na niego naciągnąć na zwykłym płótnie: przesuwanie idzie bez ani jednego rysowania w 3D.
 */
const props = defineProps<{
  type: string
  obraz: HTMLCanvasElement | HTMLImageElement | null
  /** Zmienia się, gdy na tym samym płótnie jest już co innego */
  wersja?: number
  szer: number
  wys: number
  opis: string
  /** Grafikę da się złapać i przesunąć */
  chwyt?: boolean
}>()
/** Przesunięcie w częściach szerokości i wysokości grafiki */
const emit = defineEmits<{przesun: [dx: number, dy: number]; skaluj: [ile: number]}>()

const plotno = ref<HTMLCanvasElement>()
let model: HTMLCanvasElement | null = null
/** Jak największa tablica leży na zdjęciu: wektor jej szerokości i wysokości w pikselach płótna */
let lezy = {ux: 1, uy: 0, vx: 0, vy: 1}

type Vec = [number, number, number]
const dot = (a: Vec, b: {x: number; y: number; z: number}): number => a[0] * b.x + a[1] * b.y + a[2] * b.z

function naklej(ctx: CanvasRenderingContext2D, r: Rzut, e: Ekran): number {
  const [t, l] = [e.turn ?? 0, e.lean ?? 0]
  const lico = dot([Math.cos(l) * Math.sin(t), Math.sin(l), Math.cos(l) * Math.cos(t)], r.kierunek)
  if (lico < 0.05) return 0
  const u: Vec = [Math.cos(t) * e.w, 0, -Math.sin(t) * e.w]
  const v: Vec = [Math.sin(l) * Math.sin(t) * e.h, -Math.cos(l) * e.h, Math.sin(l) * Math.cos(t) * e.h]
  const [ux, uy, vx, vy] = [dot(u, r.prawo), -dot(u, r.gora), dot(v, r.prawo), -dot(v, r.gora)].map(n => n * r.skala) as [
    number,
    number,
    number,
    number
  ]
  const {width, height} = ctx.canvas
  const srodek: Vec = [e.x, e.y, e.z]
  const x = (dot(srodek, r.prawo) - r.cx) * r.skala + width / 2 - (ux + vx) / 2
  const y = height / 2 - (dot(srodek, r.gora) - r.cy) * r.skala - (uy + vy) / 2
  ctx.setTransform(ux, uy, vx, vy, x, y)
  if (props.obraz) ctx.drawImage(props.obraz, 0, 0, 1, 1)
  else {
    ctx.fillStyle = '#f4f1e8'
    ctx.fillRect(0, 0, 1, 1)
  }
  // Boczna ściana słupa jest w cieniu, tak samo jak reszta modelu
  if (lico < 0.6 && !l) {
    ctx.fillStyle = 'rgb(20 26 44 / 0.22)'
    ctx.fillRect(0, 0, 1, 1)
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const pole = Math.abs(ux * vy - uy * vx)
  if (pole > Math.abs(lezy.ux * lezy.vy - lezy.uy * lezy.vx)) lezy = {ux, uy, vx, vy}
  return pole
}

function rysuj(): void {
  const c = plotno.value
  const r = model && rzuty.get(model)
  const ctx = c?.getContext('2d')
  if (!c || !model || !r || !ctx) return
  c.width = model.width
  c.height = model.height
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(model, 0, 0)
  lezy = {ux: 0, uy: 0, vx: 0, vy: 0}
  for (const e of ozdobaModel(props.type).screens) naklej(ctx, r, e)
}

async function ustaw(): Promise<void> {
  const {type, szer: w, wys: h} = props
  const klucz = ['nosnik', type, w, h, Math.min(2, devicePixelRatio || 1)].join('|')
  const nowy = await zdjecie({klucz, ksztalt: () => ozdobaModel(type).shape, widok: 'skos', w, h})
  if (type !== props.type || w !== props.szer) return
  model = nowy
  rysuj()
}
onMounted(ustaw)
watch(() => [props.type, props.szer, props.wys], ustaw)
watch(() => [props.obraz, props.wersja], rysuj)

// --- Łapanie grafiki ---

const palce = new Map<number, {x: number; y: number}>()
const rozstaw = (): number => {
  const [a, b] = [...palce.values()]
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
}

function lap(e: PointerEvent): void {
  if (!props.chwyt) return
  plotno.value?.setPointerCapture(e.pointerId)
  palce.set(e.pointerId, {x: e.clientX, y: e.clientY})
}
function ciagnij(e: PointerEvent): void {
  const byl = palce.get(e.pointerId)
  const c = plotno.value
  if (!byl || !c) return
  const przedtem = rozstaw()
  const k = c.width / c.clientWidth / palce.size
  const [px, py] = [(e.clientX - byl.x) * k, (e.clientY - byl.y) * k]
  palce.set(e.pointerId, {x: e.clientX, y: e.clientY})
  if (przedtem) emit('skaluj', rozstaw() / przedtem)
  const {ux, uy, vx, vy} = lezy
  const pole = ux * vy - uy * vx
  if (pole) emit('przesun', (px * vy - py * vx) / pole, (py * ux - px * uy) / pole)
}
const pusc = (e: PointerEvent): void => void palce.delete(e.pointerId)

const STRZALKI: Record<string, [number, number]> = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}
function klawisz(e: KeyboardEvent): void {
  const d = STRZALKI[e.key]
  // Shift + strzałka przesuwa grafikę, a sama strzałka chodzi po panelu jak wszędzie
  if (!props.chwyt || !d || !e.shiftKey) return
  e.preventDefault()
  e.stopPropagation()
  emit('przesun', d[0] * 0.03, d[1] * 0.03)
}
function kolko(e: WheelEvent): void {
  if (!props.chwyt) return
  e.preventDefault()
  emit('skaluj', Math.exp(-e.deltaY * 0.0014))
}
</script>

<template>
  <canvas
    ref="plotno"
    :class="{chwyt}"
    :style="{aspectRatio: `${szer} / ${wys}`, maxWidth: `${szer}px`}"
    role="img"
    :aria-label="opis"
    :tabindex="chwyt ? 0 : undefined"
    @pointerdown="lap"
    @pointermove="ciagnij"
    @pointerup="pusc"
    @pointercancel="pusc"
    @wheel="kolko"
    @keydown="klawisz"
  />
</template>

<style scoped>
canvas {
  display: block;
  width: 100%;
  margin: 0 auto;
}

.chwyt {
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

.chwyt:active {
  cursor: var(--mysz-trzyma);
}
</style>
