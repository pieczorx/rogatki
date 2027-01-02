<script setup lang="ts">
import {computed} from 'vue'
import {rozdzial, W_ROZDZIALE, zamkniete} from '../../../shared/cele/rozdzialy.ts'
import {ozdobaType} from '../../../shared/catalog/ozdoby.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {obrazOzdoby} from '../../render/models/ozdoby/index.ts'
import {openPanel, ui} from '../../state.ts'
import Bryla from '../Bryla.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import {liczba} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import {zaCo} from './dalej.ts'

/** Plakat rozdziału: pięć miejsc na pieczątki i pomnik, który czeka na końcu */
const ile = computed(() => ui.me?.cele.ile ?? 0)
const nr = computed(() => zamkniete(ile.value))
const jest = computed(() => ile.value % W_ROZDZIALE)
const brakuje = computed(() => W_ROZDZIALE - jest.value)
const ten = computed(() => rozdzial(nr.value))
const pomnik = computed(() => (ten.value ? ozdobaType(ten.value.pomnik) : null))
/** Po ostatnim pomniku rozdziały idą dalej, z samą premią */
const nazwa = computed(() => (ten.value ? tr(ten.value.nazwa) : tr('Ciąg dalszy')))
const gotowePomniki = computed(() => (rozdzial(0) ? nr.value : 0))
</script>

<template>
  <section class="rozdzial plakat">
    <div class="slowa">
      <small>{{ tr('Rozdział {n}', {n: nr + 1}) }}</small>
      <h3>{{ nazwa }}</h3>
      <ol class="pieczatki" :aria-label="tr('Rozdział: {n} z {z} celów', {n: jest, z: W_ROZDZIALE})">
        <li v-for="n in W_ROZDZIALE" :key="n" :class="{jest: n <= jest}">
          <Ikona v-if="n <= jest" znak="gotowe" /><template v-else>{{ n }}</template>
        </li>
      </ol>
      <p v-if="pomnik">{{ tr('Jeszcze {n} {n|cel|cele|celów} i postawisz: {co}.', {n: brakuje, co: msg(pomnik.name)}) }}</p>
      <p v-else>{{ tr('Jeszcze {n} {n|cel|cele|celów} i premia: {xp} pkt.', {n: brakuje, xp: zaCo('rozdzial').xp}) }}</p>
    </div>
    <div class="okno niebo">
      <Obraz
        v-if="pomnik"
        :klucz="`ozdoba ${pomnik.id}`"
        :ksztalt="() => obrazOzdoby(pomnik!.id)"
        :szer="uklad.ciasno ? 92 : 118"
        :wys="uklad.ciasno ? 104 : 132"
        :opis="tr(pomnik.name)"
      />
      <Bryla v-else znak="ranking" :wys="uklad.ciasno ? 84 : 104" />
    </div>
    <button v-if="gotowePomniki" type="button" class="odnosnik" @click="openPanel({kind: 'ozdoby'})">
      {{ tr('Pomniki do postawienia: {n}', {n: liczba(Math.min(8, gotowePomniki))}) }}
    </button>
  </section>
</template>

<style scoped>
.rozdzial {
  --faza: 0px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 14px;
  margin: 0 -16px;
  padding: 15px 16px 15px 18px;
  box-shadow: inset 0 -4px 0 var(--zolty-c);
}

small {
  font: 720 18px/1 var(--napis);
  opacity: 0.8;
}

h3 {
  margin: 1px 0 10px;
  font-size: 34px;
  font-weight: 830;
  line-height: 0.95;
}

.pieczatki {
  display: flex;
  gap: 6px;
  margin-bottom: 9px;
}

.pieczatki li {
  --ikona: 19px;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.42);
  box-shadow: inset 0 2px 0 rgb(120 70 0 / 0.22);
  color: rgb(27 35 56 / 0.5);
  font: 760 20px/1 var(--napis);
}

.pieczatki .jest {
  background: var(--czerwien);
  box-shadow: 0 3px 0 var(--czerwien-c);
  color: #fff;
}

.pieczatki .jest:nth-child(odd) {
  rotate: -5deg;
}

.pieczatki .jest:nth-child(even) {
  rotate: 4deg;
}

p {
  font-weight: 560;
  line-height: 1.25;
}

.okno {
  display: grid;
  place-items: end center;
  padding: 6px 8px 8px;
  border-radius: 14px;
  corner-shape: bevel;
  box-shadow: 0 4px 0 var(--zolty-c);
}

.odnosnik {
  grid-column: 1 / -1;
  justify-self: start;
  margin-bottom: -8px;
  color: inherit;
}

.ciasno h3 {
  font-size: 29px;
}

.ciasno .pieczatki li {
  width: 31px;
  height: 31px;
}
</style>
