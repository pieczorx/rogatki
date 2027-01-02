<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {coords} from '../../shared/wspolrzedne.ts'
import {kopiuj} from '../trop.ts'
import {krainaNa} from './kraina.ts'
import {mojeMiejsce} from './pamiec.ts'

/** Kraina i pole, na którym stoję. Klik kopiuje, żeby dało się je komuś wysłać. */
const tu = ref(mojeMiejsce())
const kraina = computed(() => krainaNa(tu.value.x, tu.value.y))
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (tu.value = mojeMiejsce()), 200)))
onBeforeUnmount(() => clearInterval(zegar))
</script>

<template>
  <button
    type="button"
    class="gdzie liczba"
    :title="tr('Moje współrzędne. Kliknij, żeby skopiować.')"
    :aria-label="tr('{kraina}. Skopiuj współrzędne: {gdzie}', {kraina: kraina.nazwa, gdzie: coords(tu.x, tu.y)})"
    @click="kopiuj(tu.x, tu.y)"
  >
    <b :style="{'--kraina': kraina.kolor}">{{ kraina.nazwa }}</b>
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

/* Pasek w kolorze krainy, tym samym co ziemia na mapce powyżej */
b {
  display: block;
  margin-bottom: 4px;
  padding-bottom: 4px;
  border-bottom: 3px solid var(--kraina);
  font-size: 21px;
  font-weight: 800;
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

/* Mapka jest węższa niż „Tropikalne wybrzeże” w jednym wierszu */
.ciasno b {
  max-width: 78px;
  margin-bottom: 3px;
  padding-bottom: 2px;
  border-bottom-width: 2px;
  font-size: 16px;
  line-height: 0.95;
  text-wrap: balance;
  white-space: normal;
}

/* Telefon w poziomie ma niewiele wysokości, a pod zegarem stoją już przyciski */
.lezy b {
  max-width: 70px;
  margin-bottom: 1px;
  padding-bottom: 1px;
  font-size: 15px;
  line-height: 0.9;
}

.lezy .gdzie {
  padding-block: 2px 3px;
  font-size: 15px;
}

/* Tabliczka jest niska, więc na dotyk łapie też trochę wokół siebie */
.ciasno .gdzie::after {
  position: absolute;
  inset: -9px -6px;
  content: '';
}
</style>
