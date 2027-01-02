<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {clamp, type Point} from '../../shared/geo.ts'
import type {Wycena} from '../../shared/taksowka.ts'
import {atlas, type Kadr, rysujZnaki} from './mapa.ts'
import {mojeMiejsce} from './pamiec.ts'
import {rysujKurs} from './trasaNaMapie.ts'

/** Wycinek prawdziwej mapy z całą drogą taksówki od drzwi do drzwi */
const props = defineProps<{wycena: Wycena; cel: Point}>()
const plotno = ref<HTMLCanvasElement>()
let petla = 0
let ostatnio = 0
function klatka(teraz: number): void {
  petla = requestAnimationFrame(klatka)
  const c = plotno.value
  if (!c || teraz - ostatnio < 90) return
  ostatnio = teraz
  const px = Math.min(2, devicePixelRatio || 1)
  const [w, h] = [c.clientWidth, c.clientHeight]
  if (!w || !h) return
  if (c.width !== Math.round(w * px)) c.width = Math.round(w * px)
  if (c.height !== Math.round(h * px)) c.height = Math.round(h * px)
  const tu = mojeMiejsce()
  const xs = [tu.x, props.cel.x + 0.5, ...props.wycena.trasa.filter((_, i) => i % 2 === 0)]
  const ys = [tu.y, props.cel.y + 0.5, ...props.wycena.trasa.filter((_, i) => i % 2)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const skala = clamp(Math.min((w - 56) / (x1 - x0 + 4), (h - 56) / (y1 - y0 + 4)), 0.1, 5)
  const kadr: Kadr = {x: (x0 + x1) / 2, y: (y0 + y1) / 2, skala, w, h, px}
  const ctx = c.getContext('2d')!
  atlas.rysuj(ctx, kadr)
  rysujZnaki(ctx, kadr, {nazwy: skala > 0.8})
  rysujKurs(ctx, kadr, props.wycena, props.cel, tu)
}
onMounted(() => (petla = requestAnimationFrame(klatka)))
onBeforeUnmount(() => cancelAnimationFrame(petla))
</script>

<template>
  <canvas ref="plotno" aria-hidden="true" />
</template>

<style scoped>
canvas {
  display: block;
  width: 100%;
  background: #17294d;
}
</style>
