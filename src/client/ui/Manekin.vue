<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {HumanLook} from '../../shared/ludzie.ts'
import type {Trick} from '../render/chars/moves.ts'
import {Lustro} from './lustro.ts'

/** Własna postać na podstawce, którą można kręcić palcem, myszą i przyciskiem */
const props = defineProps<{look: HumanLook; /** Jak ma zareagować na następne przebranie */ ruch?: Trick}>()

const plotno = ref<HTMLCanvasElement>()
let lustro: Lustro | null = null
let ostatni: number | null = null

onMounted(() => {
  try {
    lustro = new Lustro(plotno.value!, props.look)
  } catch (blad) {
    // Bez kolejnego kontekstu WebGL zostają obrazki na wieszakach
    console.error('[przymierzalnia]', blad)
  }
})
onBeforeUnmount(() => {
  lustro?.dispose()
  lustro = null
})
watch(
  () => props.look,
  look => lustro?.dress(look, props.ruch ?? 'obrot'),
  {flush: 'post'}
)

function zlap(e: PointerEvent): void {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  ostatni = e.clientX
  lustro?.grab(true)
}
function kreci(e: PointerEvent): void {
  if (ostatni === null) return
  lustro?.turn((e.clientX - ostatni) * 0.014)
  ostatni = e.clientX
}
function pusc(): void {
  ostatni = null
  lustro?.grab(false)
}
defineExpose({obroc: (o: number): void => lustro?.turn(o)})
</script>

<template>
  <div class="manekin" @pointerdown="zlap" @pointermove="kreci" @pointerup="pusc" @pointercancel="pusc" @lostpointercapture="pusc">
    <canvas ref="plotno" aria-hidden="true" />
  </div>
</template>

<style scoped>
.manekin {
  position: absolute;
  inset: 0;
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

.manekin:active {
  cursor: var(--mysz-trzyma);
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
