<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {samouczek} from '../samouczek.ts'

/**
 * Żółta ramka wokół przycisku, o którym mówi kartka z celem. Przycisk przedstawia się atrybutem `data-krok`, więc panel
 * nie musi nic wiedzieć o samouczku. Ramka przepuszcza kliknięcia.
 */
const props = defineProps<{widac: boolean}>()

const ramka = ref<{x: number; y: number; w: number; h: number} | null>(null)
/** Zasłonięty albo przewinięty poza panel przycisk to nie ten, który trzeba wskazać */
function naWierzchu(el: Element, r: DOMRect): boolean {
  if (r.width < 4 || r.height < 4) return false
  const pod = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
  return pod !== null && (el === pod || el.contains(pod))
}

/** Do przycisku schowanego niżej panel przewija się sam, ale tylko raz: potem gracz przewija, jak chce */
let przewiniete = ''
function mierz(): void {
  const pokaz = props.widac ? (samouczek.krok?.pokaz ?? []) : []
  for (const co of pokaz) {
    const el = document.querySelector(co)
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (naWierzchu(el, r)) {
      const {x, y, width: w, height: h} = r
      const stara = ramka.value
      const ruch = stara ? Math.abs(stara.x - x) + Math.abs(stara.y - y) + Math.abs(stara.w - w) + Math.abs(stara.h - h) : Infinity
      if (ruch > 1) ramka.value = {x, y, w, h}
      return
    }
    if (r.width && przewiniete !== co) {
      przewiniete = co
      el.scrollIntoView({block: 'nearest'})
    }
  }
  ramka.value = null
}

let zegar = 0
onMounted(() => (zegar = window.setInterval(mierz, 120)))
onBeforeUnmount(() => clearInterval(zegar))
watch(
  () => samouczek.krok,
  () => (przewiniete = '')
)
</script>

<template>
  <i
    v-if="ramka"
    class="wskaznik"
    aria-hidden="true"
    :style="{translate: `${ramka.x}px ${ramka.y}px`, width: `${ramka.w}px`, height: `${ramka.h}px`}"
  />
</template>

<style scoped>
.wskaznik {
  position: fixed;
  z-index: 40;
  top: 0;
  left: 0;
  pointer-events: none;
}

.wskaznik::before {
  position: absolute;
  inset: -6px;
  border: 4px solid #ffd92e;
  border-radius: 12px;
  corner-shape: bevel;
  box-shadow:
    0 0 0 2px rgb(27 35 56 / 0.75),
    0 0 18px 4px rgb(255 217 46 / 0.55);
  content: '';
  animation: puls 1.1s ease-in-out infinite;
}

/* Palec wskazujący, tylko ze ściętych klocków: ten sam trójkąt co strzałka w świecie */
.wskaznik::after {
  position: absolute;
  bottom: calc(100% + 10px);
  left: calc(50% - 15px);
  width: 30px;
  height: 22px;
  background: #ffd92e;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  filter: drop-shadow(0 2px 0 #1b2338);
  content: '';
  animation: skok 0.7s ease-in-out infinite alternate;
}

@keyframes puls {
  50% {
    inset: -10px;
    opacity: 0.65;
  }
}

@keyframes skok {
  to {
    translate: 0 -9px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wskaznik::before,
  .wskaznik::after {
    animation: none;
  }
}
</style>
