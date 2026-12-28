<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel, ui} from '../state.ts'
import Ikona from './Ikona.vue'

const ZNAK = {info: 'cel', dobrze: 'gotowe', zle: 'zamknij'} as const
</script>

<template>
  <TransitionGroup tag="ul" name="dymek" class="dymki" role="status" aria-live="polite">
    <li v-for="t in ui.toasts" :key="t.id" class="sciete" :class="t.tone">
      <span class="znak"><Ikona :znak="ZNAK[t.tone]" /></span> {{ t.text }}
      <button v-if="t.baner !== undefined" type="button" class="guzik" @click="openPanel({kind: 'baner', id: t.baner})">
        {{ tr('Pokaż') }}
      </button>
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
  --faza: 9px;
  --lico: var(--biel);
  --bok: var(--linia);
  --znak: var(--granat);
  display: flex;
  align-items: center;
  gap: 11px;
  max-width: 100%;
  padding: 7px 18px 7px 8px;
  background: var(--lico);
  box-shadow:
    0 4px 0 var(--bok),
    var(--cien);
  font: 700 21px/1.06 var(--napis);
  text-wrap: balance;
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

.ciasno li {
  font-size: 19px;
}
</style>
