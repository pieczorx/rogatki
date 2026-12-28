<script setup lang="ts">
import {computed} from 'vue'
import {type Brand, znakMarki} from '../../shared/catalog/marki.ts'

/** Znak marki z metki: te same wielokąty, które leżą na koszulkach */
const props = defineProps<{marka: Brand}>()
const kawalki = computed(() =>
  znakMarki(props.marka.znak).map(({kolor, p}) => ({kolor: props.marka.kolory[kolor], p: p.map(([x, y]) => `${x},${-y}`).join(' ')}))
)
</script>

<template>
  <svg class="znak-marki" viewBox="-11 -11 22 22" aria-hidden="true">
    <polygon v-for="(k, i) in kawalki" :key="i" :points="k.p" :fill="k.kolor" />
  </svg>
</template>

<style scoped>
.znak-marki {
  flex: none;
  width: var(--znak, 34px);
  height: var(--znak, 34px);
}
</style>
