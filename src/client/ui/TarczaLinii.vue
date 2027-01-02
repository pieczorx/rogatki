<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Layer} from '../../shared/rail.ts'
import Ikona from './Ikona.vue'
import {BARWY} from './trasaNaMapie.ts'

/** Duży numer linii na tle w kolorze rodzaju pojazdu, tak samo jak trasa nawigacji. Bez numeru zostaje sam znak pojazdu. */
defineProps<{linia?: string | undefined; layer: Layer; wys?: number}>()
const ZNAK: Record<Layer, string> = {rail: 'pociag', tram: 'tramwaj', bus: 'autobus', woda: 'kotwica'}
</script>

<template>
  <b
    class="numer"
    :style="{'--tlo': BARWY[layer], '--wys': `${wys ?? 54}px`}"
    :title="linia ? tr('Linia {numer}', {numer: linia}) : undefined"
    ><template v-if="linia">{{ linia }}</template
    ><Ikona v-else :znak="ZNAK[layer]" /></b
  >
</template>

<style scoped>
.numer {
  --ikona: calc(var(--wys) * 0.55);
  display: grid;
  flex: none;
  place-items: center;
  min-width: var(--wys);
  height: var(--wys);
  padding: 2px calc(var(--wys) * 0.2) 0;
  border-radius: calc(var(--wys) * 0.2);
  corner-shape: bevel;
  background: var(--tlo);
  box-shadow: inset 0 0 0 2.5px rgb(255 255 255 / 0.85);
  color: #fff;
  font: 820 calc(var(--wys) * 0.66) / 1 var(--napis);
  text-align: center;
  white-space: nowrap;
}
</style>
