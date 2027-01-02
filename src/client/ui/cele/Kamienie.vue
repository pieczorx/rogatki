<script setup lang="ts">
import {tr} from '../../../shared/i18n/tlumacz.ts'
import Bryla from '../Bryla.vue'
import {brylaCelu} from '../cele.ts'
import {kamienie, zaCo} from './dalej.ts'
import Pasek from './Pasek.vue'

/** Kamienie milowe: słupki przy drodze, na każdym następna okrągła liczba */
</script>

<template>
  <section v-if="kamienie.length" class="sekcja">
    <h3>{{ tr('Kamienie milowe') }} <span class="cicho liczba">{{ tr('za każdy {n} pkt', {n: zaCo('kamien').xp}) }}</span></h3>
    <ul class="kamienie">
      <li v-for="k in kamienie" :key="k.stat">
        <Bryla :znak="brylaCelu(k.stat)" :wys="42" />
        <span class="slowa"><small>{{ k.nazwa }}</small> <b class="liczba">{{ k.dalej }}</b></span>
        <Pasek :ile="k.czesc" :z="1" :opis="tr('{co}: następny próg {n}', {co: k.nazwa, n: k.dalej})" />
      </li>
    </ul>
    <p class="cicho">{{ tr('Milion, dwa, pięć, dziesięć i dalej. Ostatniego nie ma.') }}</p>
  </section>
</template>

<style scoped>
.kamienie {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(164px, 1fr));
  gap: 9px;
  margin-bottom: 10px;
}

/* Kamień przy drodze: góra zaokrąglona ścięciem, dół stoi w ziemi */
li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 5px 8px;
  padding: 7px 11px 10px 6px;
  border-radius: 14px 14px 4px 4px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.slowa {
  display: grid;
}

small {
  overflow: hidden;
  color: var(--szary);
  font: 680 16px/1.05 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

b {
  font: 820 23px/1 var(--napis);
  white-space: nowrap;
}

.pasek {
  grid-column: 1 / -1;
  margin-left: 5px;
}
</style>
