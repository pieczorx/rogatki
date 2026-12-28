<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {coords} from '../../shared/wspolrzedne.ts'
import {kopiuj} from '../trop.ts'
import {mojeMiejsce} from './pamiec.ts'

/** Pole, na którym stoję. Klik kopiuje, żeby dało się je komuś wysłać. */
const tu = ref(mojeMiejsce())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (tu.value = mojeMiejsce()), 200)))
onBeforeUnmount(() => clearInterval(zegar))
</script>

<template>
  <button
    type="button"
    class="gdzie liczba"
    :title="tr('Moje współrzędne. Kliknij, żeby skopiować.')"
    :aria-label="tr('Skopiuj współrzędne: {gdzie}', {gdzie: coords(tu.x, tu.y)})"
    @click="kopiuj(tu.x, tu.y)"
  >
    {{ coords(tu.x, tu.y) }}
  </button>
</template>

<style scoped>
.gdzie {
  position: relative;
  justify-self: center;
  min-width: 92px;
  padding: 5px 12px 6px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--szklo);
  color: #fff;
  font: 720 19px/1 var(--napis);
  text-align: center;
  white-space: nowrap;
  transition: background 0.12s;
}

.gdzie:hover {
  background: var(--szklo-j);
}

.gdzie:active {
  translate: 0 1px;
}

.ciasno .gdzie {
  min-width: 0;
  padding: 3px 9px 4px;
  border: 2px solid #fff4d9;
  background: var(--granat);
  box-shadow: 0 3px 0 var(--granat-c);
  font-size: 16px;
}

/* Tabliczka jest niska, więc na dotyk łapie też trochę wokół siebie */
.ciasno .gdzie::after {
  position: absolute;
  inset: -9px -6px;
  content: '';
}
</style>
