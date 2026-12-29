<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import type {Resource} from '../../shared/worldgen.ts'
import {towarMalymi} from './budynki.ts'
import {drogowskaz, prowadz, prowadziDo} from './drogowskaz.ts'
import {gdzie} from './garaz.ts'
import Ikona from './Ikona.vue'
import {odleglosc} from './slowa.ts'
import {najblizszeZloze} from './zloza.ts'

/** Kto chce postawić kopalnię, musi najpierw znaleźć węgiel. Jeden wiersz do stopki katalogu i karty narzędzia. */
const props = defineProps<{co: Resource}>()

const zloza = ref(najblizszeZloze(props.co))
watch(
  () => props.co,
  co => (zloza.value = najblizszeZloze(co))
)
const droga = computed(() => zloza.value.cel && gdzie(zloza.value.cel))
const slowa = computed(() => {
  const {cel, strona} = zloza.value
  const co = towarMalymi(props.co)
  if (cel && strona) return tr('Podobno bliżej, {strona}, też coś leży.', {strona: say(strona)})
  if (cel) return null
  return strona
    ? tr('Nikt tu jeszcze nie widział: {co}. Ludzie mówią, że to {strona}.', {co, strona: say(strona)})
    : tr('W okolicy nie ma: {co}. Trzeba szukać dalej.', {co})
})
</script>

<template>
  <div class="zloze">
    <span v-if="droga" class="gdzie">
      <Ikona znak="strzalka" :style="{rotate: `${droga.kat}deg`}" /> {{ tr('Najbliżej: {ile}', {ile: odleglosc(droga.far)}) }}
    </span>
    <template v-if="zloza.cel">
      <button v-if="prowadziDo(zloza.cel)" type="button" class="guzik" @click="drogowskaz.cel = null">
        {{ tr('Zwiń strzałkę') }}
      </button>
      <button v-else type="button" class="guzik" @click="prowadz(zloza.cel)"><Ikona znak="mapa" /> {{ tr('Prowadź') }}</button>
    </template>
    <small v-if="slowa">{{ slowa }}</small>
  </div>
</template>

<style scoped>
.zloze {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
  pointer-events: auto;
}

.gdzie {
  display: flex;
  align-items: center;
  gap: 7px;
  font: 720 20px/1 var(--napis);
}

small {
  flex-basis: 100%;
  font-size: 15px;
  line-height: 1.25;
}
</style>
