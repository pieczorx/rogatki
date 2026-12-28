<script setup lang="ts">
import type {Look} from '../../shared/characters.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {lookKey} from '../render/chars/figure.ts'
import {portrait} from '../render/chars/portrait.ts'
import Obraz from './Obraz.vue'

/** Zdjęcie znajomego w kolorowej ramce; ten sam kolor ma jego strzałka na mapie */
withDefaults(defineProps<{look: Look; kolor: string; wys?: number; online?: boolean}>(), {wys: 52, online: false})
</script>

<template>
  <span class="twarz" :style="{'--kolor': kolor, width: `${wys}px`, height: `${wys}px`}">
    <Obraz
      :klucz="`twarz:${lookKey({...look, outfit: 'brak'})}`"
      :ksztalt="() => portrait({...look, outfit: 'brak'}, true)"
      widok="bok"
      :wys="wys - 6"
      :szer="wys - 6"
    />
    <i v-if="online" :title="tr('w grze')" />
  </span>
</template>

<style scoped>
.twarz {
  position: relative;
  display: grid;
  flex: none;
  place-items: end center;
  padding-bottom: 3px;
  border-radius: 13px;
  corner-shape: bevel;
  background: linear-gradient(140deg, color-mix(in oklab, var(--kolor), #fff 48%) 50%, color-mix(in oklab, var(--kolor), #fff 18%) 0);
}

i {
  position: absolute;
  right: -3px;
  bottom: -2px;
  width: 16px;
  height: 16px;
  border: 3px solid var(--biel);
  border-radius: 6px;
  corner-shape: bevel;
  background: #35b76a;
}
</style>
