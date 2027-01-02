<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {Shape} from '../render/kit.ts'
import Obraz from './Obraz.vue'
import {Podglad} from './podglad.ts'

/** Model, który można obejrzeć z każdej strony. `klucz` musi opisywać wszystko, od czego zależy kształt. */
const props = defineProps<{klucz: string; ksztalt: () => Shape; opis: string}>()

const plotno = ref<HTMLCanvasElement>()
/** Bez kolejnego kontekstu WebGL zostaje zwykłe zdjęcie */
const plaski = ref(false)
let podglad: Podglad | null = null
let ostatni: number | null = null

onMounted(() => {
  try {
    podglad = new Podglad(plotno.value!)
    podglad.show(props.ksztalt())
  } catch (blad) {
    console.error('[podgląd]', blad)
    plaski.value = true
  }
})
onBeforeUnmount(() => podglad?.dispose())
watch(
  () => props.klucz,
  () => podglad?.show(props.ksztalt())
)

function zlap(e: PointerEvent): void {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  ostatni = e.clientX
  podglad?.grab(true)
}
function kreci(e: PointerEvent): void {
  if (ostatni === null) return
  podglad?.turn((e.clientX - ostatni) * 0.014)
  ostatni = e.clientX
}
function pusc(): void {
  ostatni = null
  podglad?.grab(false)
}
</script>

<template>
  <div
    class="obrot"
    role="img"
    :aria-label="opis"
    @pointerdown="zlap"
    @pointermove="kreci"
    @pointerup="pusc"
    @pointercancel="pusc"
    @lostpointercapture="pusc"
  >
    <Obraz v-if="plaski" :klucz="klucz" :ksztalt="ksztalt" :szer="260" :wys="130" widok="skos" />
    <canvas v-else ref="plotno" aria-hidden="true" />
  </div>
</template>

<style scoped>
.obrot {
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  cursor: var(--mysz-chwyt);
  touch-action: pan-y;
}

.obrot:active {
  cursor: var(--mysz-trzyma);
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
