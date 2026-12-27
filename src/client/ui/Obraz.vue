<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {Shape} from '../render/kit.ts'
import {type Widok, zdjecie} from './model.ts'

/** Zdjęcie dowolnego kształtu z klocków. `klucz` musi opisywać wszystko, od czego kształt zależy. */
const props = withDefaults(
  defineProps<{
    klucz: string
    ksztalt: (/** Szerokość przez wysokość */ kadr: number) => Shape
    szer: number
    wys: number
    widok?: Widok
    opis?: string
  }>(),
  {
    widok: 'dom'
  }
)

const plotno = ref<HTMLCanvasElement>()
let widac = false
let numer = 0
let obserwator: IntersectionObserver | null = null

async function rysuj(): Promise<void> {
  if (!widac) return
  const moj = ++numer
  const {klucz, ksztalt, szer, wys, widok} = props
  const obraz = await zdjecie({
    klucz: [klucz, szer, wys, widok, Math.min(2, devicePixelRatio || 1)].join('|'),
    ksztalt: () => ksztalt(szer / wys),
    widok,
    w: szer,
    h: wys
  })
  const c = plotno.value
  if (!obraz || !c || moj !== numer) return
  c.width = obraz.width
  c.height = obraz.height
  c.getContext('2d')?.drawImage(obraz, 0, 0)
}

onMounted(() => {
  // Lista rysuje tylko to, co naprawdę wjechało na ekran
  obserwator = new IntersectionObserver(
    wpisy => {
      widac = wpisy.at(-1)!.isIntersecting
      if (widac) void rysuj()
    },
    {rootMargin: '120px'}
  )
  obserwator.observe(plotno.value!)
})
onBeforeUnmount(() => {
  numer++
  obserwator?.disconnect()
})
watch(() => [props.klucz, props.szer, props.wys, props.widok], rysuj)
</script>

<template>
  <canvas
    ref="plotno"
    class="obraz"
    :style="{width: `${szer}px`, height: `${wys}px`}"
    :role="opis ? 'img' : undefined"
    :aria-label="opis"
    :aria-hidden="opis ? undefined : 'true'"
  />
</template>

<style scoped>
.obraz {
  display: block;
  flex: none;
  max-width: 100%;
  object-fit: contain;
}
</style>
