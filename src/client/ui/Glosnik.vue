<script setup lang="ts">
import {onBeforeUnmount, onMounted, useTemplateRef} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {glosnosc} from '../profile.ts'
import Dzwiek from './Dzwiek.vue'
import Ikona from './Ikona.vue'

/** Głośnik na ekranie startowym: rozwija suwaki, zanim ktokolwiek wejdzie do gry */
const lista = useTemplateRef('lista')
const zwin = (): void => void lista.value?.removeAttribute('open')
const obok = (e: PointerEvent): void => {
  if (!lista.value?.contains(e.target as Node)) zwin()
}
onMounted(() => document.addEventListener('pointerdown', obok, true))
onBeforeUnmount(() => document.removeEventListener('pointerdown', obok, true))
</script>

<template>
  <details ref="lista" class="glosnik" @keydown.esc="zwin">
    <summary class="szklo" :aria-label="tr('Dźwięk')" :title="tr('Dźwięk')">
      <Ikona :znak="glosnosc().some(ile => ile > 0) ? 'dzwiek' : 'cisza'" />
    </summary>
    <div class="karta"><Dzwiek /></div>
  </details>
</template>

<style scoped>
.glosnik {
  position: relative;
}

summary {
  --faza: 9px;
  --ikona: 23px;
  display: grid;
  place-items: center;
  width: 48px;
  min-height: 44px;
  cursor: var(--mysz-dlon);
  list-style: none;
  user-select: none;
}

summary::-webkit-details-marker {
  display: none;
}

[open] summary {
  background: var(--szklo-j);
}

.karta {
  position: absolute;
  z-index: 3;
  top: calc(100% + 6px);
  left: 0;
  width: min(340px, calc(100vw - 24px));
  padding: 8px 16px 6px;
  border-radius: 11px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 4px 0 var(--linia),
    var(--cien);
  color: var(--druk);
}
</style>
