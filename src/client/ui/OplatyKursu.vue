<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {OplatyKursu} from '../../shared/protocol.ts'
import {serverNow} from '../state.ts'
import Ikona from './Ikona.vue'
import {ileCzasu, kwota} from './slowa.ts'

/** Komu i ile zapłaci ten kurs za cudze tory, zanim ktoś go zapisze. Bez cudzych torów nie ma tu nic. */
const {oplaty} = defineProps<{oplaty?: OplatyKursu | undefined}>()

const razem = computed(() => (oplaty?.komu ?? []).reduce((sum, o) => sum + o.zl, 0))
const naGodzine = (ile: number): number => Math.round((ile * 3600) / Math.max(1, oplaty?.obieg ?? 1))
/** Jaka część kompletu idzie na tory; towarowy nie ma kompletu, więc i paska */
const czesc = computed(() => (oplaty?.komplet ? Math.min(1, razem.value / oplaty.komplet) : null))
const zaIle = (od: number): string => {
  const ms = Math.max(0, od - serverNow())
  return ms > 5_400_000 ? tr('za {n} h', {n: Math.round(ms / 3_600_000)}) : tr('za {czas}', {czas: ileCzasu(ms)})
}
</script>

<template>
  <div v-if="oplaty?.komu.length" class="oplaty" role="group" :aria-label="tr('Opłaty za cudze tory')">
    <p class="tytul">
      <Ikona znak="tory" />
      <span>{{ tr('Cudze tory po drodze') }}<small>{{ tr('najwyżej {ile} na godzinę', {ile: kwota(naGodzine(razem))}) }}</small></span>
      <b class="liczba">−{{ kwota(razem) }}<small>{{ tr('za kurs') }}</small></b>
    </p>
    <div v-if="czesc !== null" class="pasek">
      <i :style="{width: `${czesc * 100}%`}" />
      <span v-if="razem < oplaty.komplet">{{ tr('z kompletu zostaje {ile}', {ile: kwota(oplaty.komplet - razem)}) }}</span>
      <span v-else>{{ tr('tory zjedzą cały komplet') }}</span>
    </div>
    <ul>
      <li v-for="o in oplaty.komu" :key="o.id">
        <span class="kto">{{ o.kto }}</span>
        <b class="liczba">{{ kwota(o.zl) }}</b>
        <span v-if="o.potem" class="potem liczba"><Ikona znak="zegar" /> {{ zaIle(o.potem.od) }}: {{ kwota(o.potem.zl) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.oplaty {
  --faza: 10px;
  margin-bottom: 12px;
  padding: 10px 14px 11px;
  border-radius: var(--faza);
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
}

.tytul {
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  font: 720 21px/1 var(--napis);
}

.tytul span {
  flex: 1;
  min-width: 0;
}

.tytul b {
  font: 830 30px/0.9 var(--napis);
  text-align: right;
  white-space: nowrap;
}

small {
  display: block;
  margin-top: 3px;
  color: #6b4d22;
  font: 620 17px/1 var(--napis);
}

.pasek {
  position: relative;
  height: 24px;
  margin: 9px 0 3px;
  overflow: hidden;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--zielen);
}

.pasek i {
  position: absolute;
  inset: 0 auto 0 0;
  min-width: 4px;
  background: #d2561f;
  transition: width 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.pasek span {
  position: absolute;
  inset: 0 9px 0 auto;
  color: #fff;
  font: 720 17px/24px var(--napis);
  text-shadow: 0 1px 2px rgb(12 50 28 / 0.75);
  white-space: nowrap;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
  padding-top: 7px;
  font: 660 19px/1.05 var(--napis);
}

.kto {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

li b {
  font-weight: 820;
}

.potem {
  --ikona: 15px;
  display: flex;
  flex-basis: 100%;
  align-items: center;
  gap: 5px;
  color: var(--czerwien-c);
}
</style>
