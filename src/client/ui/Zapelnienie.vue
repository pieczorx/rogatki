<script setup lang="ts">
import {computed} from 'vue'
import type {Goods} from '../../shared/catalog/types.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {fillOf} from '../../shared/zapelnienie.ts'
import Rzecz from './Rzecz.vue'
import {OSOBA, SKRZYNIA, STOPNIE} from './zapelnienie.ts'

/** Jak pełno: trzy ludziki (albo skrzynie), z których wypełnia się tyle, ile trzeba, i liczba. Ten sam znak wisi nad pociągiem. */
const props = defineProps<{ile: number; miejsc: number; towar?: boolean; co?: Goods | undefined; slowo?: boolean; maly?: boolean}>()

const fill = computed(() => fillOf(props.ile, props.miejsc))
const stopien = computed(() => STOPNIE[fill.value])
const opis = computed(() =>
  props.towar
    ? tr('Ładunek: {n} z {miejsc}, {jak}', {n: props.ile, miejsc: props.miejsc, jak: stopien.value.slowo})
    : tr('Pasażerowie: {n} z {miejsc}, {jak}', {n: props.ile, miejsc: props.miejsc, jak: stopien.value.slowo})
)
</script>

<template>
  <span class="zapelnienie" :class="[fill, {maly}]" role="img" :aria-label="opis" :title="opis" :style="{'--barwa': stopien.barwa}">
    <!-- W wagonie jest jeden towar, więc zamiast skrzyń widać, co to -->
    <Rzecz v-if="co" :towar="co" :wys="24" />
    <svg v-else viewBox="-1 0 50 19" aria-hidden="true">
      <path
        v-for="n in 3"
        :key="n"
        :d="towar ? SKRZYNIA : OSOBA"
        :transform="`translate(${(n - 1) * 16.2} 0)`"
        :class="{jest: n <= stopien.ile}"
      />
    </svg>
    <b class="liczba">{{ ile }}<small>/{{ miejsc }}</small></b>
    <span v-if="slowo" class="slowo">{{ stopien.slowo }}</span>
  </span>
</template>

<style scoped>
.zapelnienie {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: none;
  padding: 4px 11px 3px 8px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--granat);
  box-shadow: inset 0 -3px 0 var(--barwa);
  color: #fff;
  font: 760 20px/1.1 var(--napis);
  white-space: nowrap;
}

svg {
  height: 19px;
  overflow: visible;
}

path {
  fill: none;
  stroke: rgb(255 255 255 / 0.5);
  stroke-width: 1.4;
}

.jest {
  fill: var(--barwa);
  stroke: none;
}

/* Pełny odwraca kolory, więc widać go także bez rozróżniania barw */
.pelno {
  background: #c9402b;
  box-shadow: inset 0 -3px 0 #7d1f12;
}

.pelno .jest {
  fill: #fff;
}

b {
  font: inherit;
  font-weight: 800;
}

small {
  font-size: 0.78em;
  opacity: 0.8;
}

.slowo {
  font-size: 0.92em;
  font-weight: 700;
}

.maly {
  gap: 5px;
  padding: 3px 8px 3px 6px;
  font-size: 17px;
}

.maly svg {
  height: 14px;
}
</style>
