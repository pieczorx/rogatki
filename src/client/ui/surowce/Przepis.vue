<script setup lang="ts">
import {computed} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {StanZakladu} from '../../../shared/surowce.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {liczba} from '../slowa.ts'
import {nazwaTowaru} from '../surowce.ts'

/** Przepis zakładu obrazkami: z czego, co i ile na minutę. To, czego brakuje, jest podkreślone na czerwono. */
const props = defineProps<{z: Pick<StanZakladu, 'type' | 'tempo' | 'klopot' | 'zbiornik' | 'stan'>}>()
const type = computed(() => buildingType(props.z.type))
const brak = computed(() => (props.z.klopot?.rodzaj === 'brak-surowca' ? props.z.klopot.goods : undefined))
</script>

<template>
  <p class="przepis">
    <template v-for="g in type.needs ?? []" :key="g">
      <span :class="{brak: brak === g}"><Rzecz :towar="g" :wys="34" /> {{ nazwaTowaru(g) }}</span>
    </template>
    <Ikona v-if="type.needs?.length && (type.makes || type.premia)" znak="dalej" class="strzalka" />
    <span v-if="type.makes"><Rzecz :towar="type.makes" :wys="34" /> {{ nazwaTowaru(type.makes) }}</span>
    <span v-if="type.premia">{{ tr('zarobek +{n}%', {n: Math.round(type.premia * 100)}) }}</span>
    <b v-if="z.zbiornik" class="liczba" :class="{stoi: (z.stan.paliwo ?? 0) < 1}"
      >{{ liczba(z.stan.paliwo ?? 0) }}/{{ liczba(z.zbiornik) }}</b
    >
    <b v-else-if="!type.premia" class="liczba" :class="{stoi: !z.tempo}">{{
      z.tempo ? tr('{n}/min', {n: liczba(z.tempo)}) : tr('stoi')
    }}</b>
  </p>
</template>

<style scoped>
.przepis {
  --ikona: 15px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 11px;
  margin-top: 10px;
  font: 680 20px/1 var(--napis);
}

.przepis span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.strzalka {
  color: var(--szary);
}

.brak {
  color: var(--czerwien-c);
  text-decoration: underline 2px;
  text-underline-offset: 3px;
}

b {
  margin-left: auto;
  font-size: 23px;
  font-weight: 820;
}

.stoi {
  color: var(--czerwien-c);
}
</style>
