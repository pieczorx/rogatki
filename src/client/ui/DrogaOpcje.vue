<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {kladzenie, nastepnySkos, type Skos} from '../state.ts'
import Klawisz from './Klawisz.vue'

const NAPISY: Readonly<Record<Skos, string>> = {
  sam: tr('Skos, gdy krócej'),
  zawsze: tr('Zawsze na skos'),
  nigdy: tr('Bez skosów')
}
</script>

<template>
  <!-- Pad i strzałki zaczynają chodzenie po interfejsie właśnie tutaj -->
  <button type="button" data-start :title="tr('Jak prowadzić drogę')" @click="kladzenie.skos = nastepnySkos()">
    <svg viewBox="0 0 24 16" aria-hidden="true">
      <path :d="kladzenie.skos === 'nigdy' ? 'M2 13H20V3' : kladzenie.skos === 'zawsze' ? 'M4 14L18 2' : 'M2 13H8L18 3H22'" />
    </svg>
    {{ NAPISY[kladzenie.skos] }}
    <Klawisz k="R" pad="R3" />
  </button>
</template>

<style scoped>
button {
  display: flex;
  align-items: center;
  justify-self: start;
  gap: 7px;
  min-height: 44px;
  margin-top: 3px;
  padding: 4px 12px;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: none;
  color: #fff;
  box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.35);
  font: 720 19px/1 var(--napis);
}

svg {
  width: 26px;
  fill: none;
  stroke: var(--zolty-j);
  stroke-width: 3.4;
}

.ciasno button {
  flex: 1 0 100%;
  justify-content: center;
  order: 1;
  font-size: 17px;
}
</style>
