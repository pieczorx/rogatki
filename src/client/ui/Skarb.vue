<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import type {GearId} from '../../shared/characters.ts'
import type {FindId} from '../../shared/finds.ts'
import type {FishId} from '../../shared/fish.ts'
import {gearShape} from '../render/chars/jednoslady.ts'
import {fishShape} from '../render/models/rybki.ts'
import {findShape} from '../render/models/skarby.ts'
import {type Zdjecie, zdjecie} from './model.ts'

/** Obrazek znaleziska, ryby albo osobistego pojazdu, zrobiony z tego samego modelu, który leży w świecie */
const props = withDefaults(
  defineProps<{
    find?: FindId
    ryba?: FishId
    pojazd?: GearId
    wys: number
    szer?: number
    /** Sam cień: tego jeszcze nie ma */
    cien?: boolean
    opis?: string
  }>(),
  {cien: false}
)

const plotno = ref<HTMLCanvasElement>()
let widac = false
let numer = 0
let obserwator: IntersectionObserver | null = null

function zamowienie(): Zdjecie | null {
  const {find, ryba, pojazd, wys: h, szer: w = h} = props
  const reszta = {w, h, widok: ryba ? 'bok' : 'skos'} as const
  const px = Math.min(2, devicePixelRatio || 1)
  if (find) return {klucz: `f:${find}|${w}|${h}|${px}`, ksztalt: () => findShape(find), ...reszta}
  if (ryba) return {klucz: `r:${ryba}|${w}|${h}|${px}`, ksztalt: () => fishShape(ryba), ...reszta}
  if (pojazd) return {klucz: `p:${pojazd}|${w}|${h}|${px}`, ksztalt: () => gearShape(pojazd), ...reszta}
  return null
}

async function rysuj(): Promise<void> {
  const z = zamowienie()
  if (!widac || !z) return
  const moj = ++numer
  const obraz = await zdjecie(z)
  const cel = plotno.value
  if (!obraz || moj !== numer || !cel) return
  cel.width = obraz.width
  cel.height = obraz.height
  cel.getContext('2d')?.drawImage(obraz, 0, 0)
}

onMounted(() => {
  obserwator = new IntersectionObserver(
    wpisy => {
      widac = wpisy.at(-1)!.isIntersecting
      if (widac) void rysuj()
    },
    {rootMargin: '120px'}
  )
  obserwator.observe(plotno.value!)
})
onBeforeUnmount(() => obserwator?.disconnect())
watch(props, rysuj)
</script>

<template>
  <canvas
    ref="plotno"
    class="skarb"
    :class="{cien}"
    :style="{width: `${szer ?? wys}px`, height: `${wys}px`}"
    :role="opis ? 'img' : undefined"
    :aria-label="opis"
    :aria-hidden="opis ? undefined : 'true'"
  />
</template>

<style scoped>
.skarb {
  display: block;
  flex: none;
  max-width: 100%;
  object-fit: contain;
}

.cien {
  opacity: 0.2;
  filter: brightness(0);
}
</style>
