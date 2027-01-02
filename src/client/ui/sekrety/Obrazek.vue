<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {type SekretId, sekretOf} from '../../../shared/sekrety/index.ts'
import Ikona from '../Ikona.vue'
import {zdjecie} from '../model.ts'
import {OBRAZKI, ZNAKI_DZIALOW} from './obrazki.ts'

/** Obrazek odkrytego sekretu; kto nie ma swojej scenki, dostaje pieczątkę działu */
const props = defineProps<{id: SekretId; szer: number; wys: number}>()
const plotno = ref<HTMLCanvasElement>()
const ksztalt = computed(() => OBRAZKI[props.id])
let widac = false
let obserwator: IntersectionObserver | null = null

async function rysuj(): Promise<void> {
  const {id, szer: w, wys: h} = props
  if (!widac || !ksztalt.value) return
  const px = Math.min(2, devicePixelRatio || 1)
  const obraz = await zdjecie({klucz: `s:${id}|${w}|${h}|${px}`, ksztalt: ksztalt.value, widok: 'skos', w, h})
  const cel = plotno.value
  if (!obraz || !cel || props.id !== id) return
  cel.width = obraz.width
  cel.height = obraz.height
  cel.getContext('2d')?.drawImage(obraz, 0, 0)
}

onMounted(() => {
  if (!plotno.value) return
  obserwator = new IntersectionObserver(
    wpisy => {
      widac = wpisy.at(-1)!.isIntersecting
      if (widac) void rysuj()
    },
    {rootMargin: '120px'}
  )
  obserwator.observe(plotno.value)
})
onBeforeUnmount(() => obserwator?.disconnect())
watch(props, rysuj)
</script>

<template>
  <canvas v-if="ksztalt" ref="plotno" class="obrazek" :style="{width: `${szer}px`, height: `${wys}px`}" aria-hidden="true" />
  <span v-else class="pieczatka" :style="{'--bok': `${Math.round(wys * 0.86)}px`}" aria-hidden="true">
    <Ikona :znak="ZNAKI_DZIALOW[sekretOf(id).dzial]" />
  </span>
</template>

<style scoped>
.obrazek {
  display: block;
  max-width: 100%;
  object-fit: contain;
}

/* Okrągły datownik: podwójna obręcz i znak działu w środku */
.pieczatka {
  --ikona: calc(var(--bok) * 0.5);
  display: grid;
  place-items: center;
  width: var(--bok);
  height: var(--bok);
  border: 3.5px solid currentColor;
  border-radius: 50%;
  outline: 1.5px solid currentColor;
  outline-offset: -9px;
  color: var(--czerwien-c);
  rotate: -8deg;
}
</style>
