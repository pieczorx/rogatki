<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {UTKNIECIE_MS} from '../../shared/utkniecie.ts'
import {utkniecie, zostaw} from '../utkniecie.ts'

/** Odliczanie do wyciągnięcia z zaułka. Krok w dowolną stronę odwołuje je samo. */
const teraz = ref(0)
let zegar = 0
watch(
  () => utkniecie.do,
  trwa => {
    clearInterval(zegar)
    teraz.value = performance.now()
    if (trwa) zegar = window.setInterval(() => (teraz.value = performance.now()), 80)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearInterval(zegar))
const zostalo = computed(() => Math.max(0, utkniecie.do - teraz.value))
</script>

<template>
  <section v-if="utkniecie.do" class="utkniecie tablica" role="status">
    <span class="tarcza liczba" :style="{'--czesc': 1 - zostalo / UTKNIECIE_MS}" aria-hidden="true">{{ Math.ceil(zostalo / 1000) }}</span>
    <span class="opis">
      <b>{{ tr('Zaraz cię stąd wyciągniemy') }}</b>
      <small>{{ tr('Nie ruszaj się. Staniesz na najbliższym wolnym miejscu.') }}</small>
    </span>
    <button type="button" class="guzik" @click="zostaw">{{ tr('Nie trzeba') }}</button>
  </section>
</template>

<style scoped>
.utkniecie {
  display: flex;
  align-items: center;
  gap: 14px;
  max-width: min(100%, 100vw - 24px);
  padding: 11px 16px 9px 14px;
  pointer-events: auto;
}

.tarcza {
  display: grid;
  flex: none;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, var(--granat) 74%, transparent 76%),
    conic-gradient(var(--zolty) calc(var(--czesc) * 1turn), rgb(255 255 255 / 0.22) 0);
  color: var(--zolty);
  font: 800 27px/1 var(--napis);
}

.opis {
  display: grid;
  gap: 4px;
  min-width: 0;
}

b {
  font: 760 23px/1.05 var(--napis);
}

small {
  color: #d5e0f2;
  font: 650 18px/1.1 var(--napis);
}

.guzik {
  flex: none;
}
</style>
