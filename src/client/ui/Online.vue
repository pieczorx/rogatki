<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {ui} from '../state.ts'
import {uklad} from './uklad.ts'
</script>

<template>
  <span class="online liczba" :title="tr('Osoby w grze: {n}', {n: ui.online})"
    ><i /> {{ uklad.ciasno ? ui.online : tr('{n} online', {n: ui.online}) }}</span
  >
</template>

<style scoped>
.online {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: max-content;
  padding: 5px 13px 6px 11px;
  border: 2px solid #fff4d9;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--granat);
  box-shadow: 0 3px 0 var(--granat-c);
  color: #fff;
  font: 760 19px/1 var(--napis);
  white-space: nowrap;
}

i {
  position: relative;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #7be08f;
}

/* Kropka oddycha, żeby było widać, że liczba jest żywa */
i::after {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: inherit;
  animation: puls 2.4s ease-out infinite;
  content: '';
}

@keyframes puls {
  70%,
  100% {
    scale: 2.6;
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  i::after {
    display: none;
  }
}
</style>
