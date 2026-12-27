<script setup lang="ts">
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'

const ZNAK = {info: 'cel', dobrze: 'gotowe', zle: 'zamknij'} as const
</script>

<template>
  <TransitionGroup tag="ul" name="dymek" class="dymki" role="status" aria-live="polite">
    <li v-for="t in ui.toasts" :key="t.id" :class="t.tone"><Ikona :znak="ZNAK[t.tone]" /> {{ t.text }}</li>
  </TransitionGroup>
</template>

<style scoped>
.dymki {
  display: grid;
  justify-items: center;
  gap: 6px;
}

li {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  padding: 9px 16px 9px 12px;
  border-left: 8px solid var(--granat);
  background: var(--biel);
  box-shadow: var(--cien);
  font: 680 21px/1.08 var(--napis);
  text-wrap: balance;
}

.info {
  color: var(--granat);
}

.dobrze {
  border-color: var(--zielen-c);
}

.dobrze .ikona {
  color: var(--zielen-c);
}

.zle {
  border-color: #fff;
  background: var(--czerwien-c);
  color: #fff;
}

.dymek-enter-active {
  transition:
    translate 0.24s cubic-bezier(0.2, 1.3, 0.4, 1),
    opacity 0.16s;
}

.dymek-leave-active {
  position: absolute;
  transition: opacity 0.25s;
}

.dymek-move {
  transition: transform 0.2s;
}

.dymek-enter-from {
  translate: 0 -18px;
  opacity: 0;
}

.dymek-leave-to {
  opacity: 0;
}

.ciasno li {
  font-size: 19px;
}
</style>
