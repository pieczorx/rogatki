<script setup lang="ts">
import {type Brand, znakMarki} from '../../shared/catalog/marki.ts'

/** Znak marki z tych samych wielokątów, które w grze leżą na koszulkach. Bez stylów z klienta, bo strona ma swoje. */
const {marka} = defineProps<{marka: Brand}>()
const kawalki = znakMarki(marka.znak).map(({kolor, p}) => ({
  kolor: marka.kolory[kolor],
  p: p.map(([x, y]) => `${Number(x.toFixed(2))},${Number((-y).toFixed(2))}`).join(' ')
}))
</script>

<template>
  <svg class="znak" viewBox="-12 -12 24 24" aria-hidden="true">
    <polygon v-for="(k, i) in kawalki" :key="i" :points="k.p" :fill="k.kolor" />
  </svg>
</template>
