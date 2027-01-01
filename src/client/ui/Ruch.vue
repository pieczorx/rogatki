<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import type {Makietka} from './makietki.ts'
import {zdjecie} from './model.ts'

/** Krótka pętla z modeli gry. Klatki powstają po jednej, gdy przychodzi ich kolej, a potem tylko się powtarzają. */
const props = defineProps<{klucz: string; makietka: Makietka; szer: number; wys: number; opis?: string}>()

const KLATEK = 24
const CO_ILE = 125
/** Bez animacji zostaje chwila, w której widać, o co chodzi */
const W_BEZRUCHU = 9

const plotno = ref<HTMLCanvasElement>()
const klatki: (HTMLCanvasElement | null)[] = []
let numer = 0
let zegar = 0
let czeka = false

async function rysuj(): Promise<void> {
  if (czeka) return
  const i = numer
  if (klatki[i] === undefined) {
    czeka = true
    const {klucz, makietka, szer, wys} = props
    klatki[i] = await zdjecie({klucz: `${klucz}#${i}`, ksztalt: () => makietka(i / KLATEK), widok: 'dom', w: szer, h: wys, klatka: true})
    czeka = false
  }
  const c = plotno.value
  const obraz = klatki[i]
  if (!c || !obraz) return
  if (c.width !== obraz.width || c.height !== obraz.height) Object.assign(c, {width: obraz.width, height: obraz.height})
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.drawImage(obraz, 0, 0)
  numer = (i + 1) % KLATEK
}

onMounted(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    numer = W_BEZRUCHU
    // W schowanej karcie zdjęcie poczeka na swoją kolej, aż ktoś do niej wróci
    void rysuj()
  } else zegar = window.setInterval(() => void (document.hidden || rysuj()), CO_ILE)
})
onBeforeUnmount(() => clearInterval(zegar))
</script>

<template>
  <canvas
    ref="plotno"
    :style="{width: `${szer}px`, height: `${wys}px`}"
    :role="opis ? 'img' : undefined"
    :aria-label="opis"
    :aria-hidden="opis ? undefined : 'true'"
  />
</template>

<style scoped>
canvas {
  display: block;
  max-width: 100%;
  object-fit: contain;
}
</style>
