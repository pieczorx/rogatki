<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import Ikona from './Ikona.vue'

/**
 * Strzałki na brzegach paska z `wBok.ts`: pojawiają się tylko po tej stronie, po której coś jeszcze jest. Klawiatura i pad ich nie
 * potrzebują, bo chodzą po samych elementach.
 */
defineProps<{jest: {lewo: boolean; prawo: boolean}}>()
const emit = defineEmits<{dalej: [znak: 1 | -1]}>()
</script>

<template>
  <Transition name="brzeg">
    <button v-if="jest.lewo" type="button" class="brzeg lewy" tabindex="-1" :aria-label="tr('Przewiń w lewo')" @click="emit('dalej', -1)">
      <span><Ikona znak="wstecz" /></span>
    </button>
  </Transition>
  <Transition name="brzeg">
    <button v-if="jest.prawo" type="button" class="brzeg prawy" tabindex="-1" :aria-label="tr('Przewiń w prawo')" @click="emit('dalej', 1)">
      <span><Ikona znak="dalej" /></span>
    </button>
  </Transition>
</template>

<style scoped>
/* Cały brzeg jest przyciskiem, więc trafia się w niego bez celowania */
.brzeg {
  position: absolute;
  z-index: 2;
  top: 0;
  bottom: 0;
  display: grid;
  align-items: center;
  width: 62px;
  padding: 0;
  border: 0;
  background: linear-gradient(90deg, rgb(23 41 77 / 0.5), rgb(23 41 77 / 0));
}

.lewy {
  left: 0;
  justify-items: start;
}

.prawy {
  right: 0;
  justify-items: end;
  background: linear-gradient(-90deg, rgb(23 41 77 / 0.5), rgb(23 41 77 / 0));
}

.brzeg span {
  --ikona: 22px;
  display: grid;
  place-items: center;
  width: 38px;
  height: 46px;
  margin: 0 6px;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow: 0 4px 0 #b3bfd4;
  transition: translate 0.35s var(--sprezyna);
}

.lewy:hover span {
  translate: -2px 0;
}

.prawy:hover span {
  translate: 2px 0;
}

.brzeg:active span {
  translate: 0 3px;
  box-shadow: 0 1px 0 #b3bfd4;
}

.brzeg-enter-active,
.brzeg-leave-active {
  transition: opacity 0.16s;
}

.brzeg-enter-from,
.brzeg-leave-to {
  opacity: 0;
}
</style>
