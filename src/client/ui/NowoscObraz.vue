<script setup lang="ts">
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {bryla, type NazwaBryly} from './bryly.ts'
import Bryla from './Bryla.vue'
import Model from './Model.vue'
import {ksztaltNowosci} from './obrazNowosci.ts'
import Obraz from './Obraz.vue'

/** Trójwymiarowy obrazek nowości na tle nieba. `obraz` zapisany tak jak w `shared/nowosci`. */
const props = defineProps<{obraz: string; szer: number; wys: number}>()
const pojazd = props.obraz.startsWith('pojazd:') ? vehicle(props.obraz.slice(7)) : null
</script>

<template>
  <span class="okno niebo" :style="{width: `${szer}px`, height: `${wys}px`}">
    <Bryla v-if="!obraz.includes(':')" :znak="obraz as NazwaBryly" :wys="Math.min(szer, wys)" />
    <Model v-else-if="pojazd" :pojazd="pojazd" :szer="szer - 6" :wys="Math.round(wys * 0.8)" przytnij />
    <Obraz v-else :klucz="`nowosc:${obraz}`" :ksztalt="() => ksztaltNowosci(obraz) ?? bryla('megafon')!" :szer="szer - 6" :wys="wys - 6" />
  </span>
</template>

<style scoped>
.okno {
  --faza: 10px;
  display: grid;
  flex: none;
  place-items: center;
  overflow: clip;
  border-radius: 10px;
  corner-shape: bevel;
}
</style>
