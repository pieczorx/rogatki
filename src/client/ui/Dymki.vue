<script setup lang="ts">
import {party} from '../party.ts'
import {type ToastItem, ui} from '../state.ts'
import Ikona from './Ikona.vue'

const ZNAK = {info: 'cel', dobrze: 'gotowe', zle: 'zamknij'} as const

function wcisnij(t: ToastItem): void {
  t.guzik!.run()
  ui.toasts = ui.toasts.filter(one => one.id !== t.id)
}
</script>

<template>
  <TransitionGroup tag="ul" name="dymek" class="dymki" role="status" aria-live="polite">
    <!-- Megafon stoi w tym samym słupku co dymki, żeby nigdy na siebie nie wchodziły -->
    <li v-if="party.megafon" :key="`megafon-${party.megafon.id}`" class="megafon tablica">
      <Ikona znak="megafon" /> <span>{{ party.megafon.text }}</span>
    </li>
    <li v-for="t in ui.toasts" :key="t.id" class="dymek sciete" :class="t.tone">
      <span class="znak"><Ikona :znak="ZNAK[t.tone]" /></span> {{ t.text }}
      <button v-if="t.guzik" type="button" class="guzik" @click="wcisnij(t)">{{ t.guzik.napis }}</button>
    </li>
  </TransitionGroup>
</template>

<style scoped>
.dymki {
  display: grid;
  justify-items: center;
  gap: 7px;
}

li {
  display: flex;
  align-items: center;
  max-width: 100%;
  text-wrap: balance;
}

.megafon {
  --faza: 14px;
  --ikona: 30px;
  gap: 14px;
  padding: 13px 24px 13px 18px;
  font: 700 23px/1.08 var(--napis);
}

.megafon .ikona {
  color: var(--zolty);
  animation: gada 0.5s ease-in-out 8 alternate;
}

@keyframes gada {
  to {
    rotate: -12deg;
    scale: 1.16;
  }
}

.dymek {
  --faza: 9px;
  --lico: var(--biel);
  --bok: var(--linia);
  --znak: var(--granat);
  gap: 11px;
  padding: 7px 18px 7px 8px;
  background: var(--lico);
  box-shadow:
    0 4px 0 var(--bok),
    var(--cien);
  font: 700 21px/1.06 var(--napis);
}

.znak {
  --ikona: 16px;
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--znak);
  color: #fff;
}

.guzik {
  flex: none;
  margin-right: -8px;
  pointer-events: auto;
}

.dobrze {
  --znak: #2f9460;
}

.zle {
  --lico: #c43f2d;
  --bok: #7f2116;
  --znak: #fff;
  color: #fff;
}

.zle .znak {
  color: #c43f2d;
}

.dymek-enter-active {
  transition:
    translate 0.5s var(--sprezyna),
    scale 0.5s var(--sprezyna),
    opacity 0.12s;
}

.dymek-leave-active {
  position: absolute;
  transition:
    opacity 0.25s,
    translate 0.25s;
}

.dymek-move {
  transition: transform 0.25s;
}

.dymek-enter-from {
  translate: 0 -24px;
  scale: 0.8;
  opacity: 0;
}

.dymek-leave-to {
  translate: 0 -10px;
  opacity: 0;
}

.ciasno .dymek {
  font-size: 19px;
}

/* Na telefonie mieszczą się dwa komunikaty, a megafon ma pierwszeństwo. Trzeci wszedłby już na panel albo na podpowiedzi. */
.ciasno .dymek:nth-last-child(n + 3),
.ciasno .megafon ~ .dymek:nth-last-child(n + 2) {
  display: none;
}

.ciasno .megafon {
  --ikona: 24px;
  gap: 10px;
  padding: 10px 16px 10px 13px;
  font-size: 20px;
}
</style>
