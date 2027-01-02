<script setup lang="ts">
import {computed} from 'vue'
import type {BridgeType} from '../../shared/catalog/mosty.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {ciasnoPod, przejscieW, szerokoscPrzejscia} from '../../shared/przejscie.ts'
import type {StatekInfo} from '../../shared/protocol.ts'
import Ikona from './Ikona.vue'
import {wysokoOf} from './slowa.ts'

/** Co przepłynie pod mostem, zanim się za niego zapłaci: ile jest miejsca i które z moich statków się zmieszczą */
const props = defineProps<{most: BridgeType; n: number; statki: readonly StatekInfo[]}>()

const przejscie = computed(() => przejscieW(props.most, props.n))
/** Groblą, po której woda nie ma którędy przejść, nie przepłynie nawet kajak */
const grobla = computed(() => przejscie.value.szeroko < 0.2)
const wynik = computed(() => {
  const nie = props.statki.filter(s => ciasnoPod(statekType(s.type), {type: props.most.id, x: 0, y: 0, dir: 0, n: props.n}) !== null)
  return {nie, tak: props.statki.length - nie.length}
})
const ktore = computed(() => {
  const nazwy = wynik.value.nie.slice(0, 2).map(s => s.name)
  const reszta = wynik.value.nie.length - nazwy.length
  return nazwy.join(', ') + (reszta ? ` +${reszta}` : '')
})
</script>

<template>
  <span class="przeswit">
    <span v-if="grobla" class="miejsce"><Ikona znak="woda" /> {{ tr('Statki nie przepłyną') }}</span>
    <span v-else class="miejsce" :title="tr('Miejsce dla statków przy długości {n}', {n})">
      <Ikona znak="woda" />
      <span>
        <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 2v12M2.5 5 6 1.5 9.5 5M2.5 11 6 14.5 9.5 11" /></svg>
        {{ przejscie.otwiera ? tr('podnosi się') : wysokoOf(przejscie.wysoko) }}
      </span>
      <span>
        <svg viewBox="0 0 16 12" aria-hidden="true"><path d="M2 6h12M5 2.5 1.5 6 5 9.5M11 2.5 14.5 6 11 9.5" /></svg>
        {{ say(szerokoscPrzejscia(przejscie.szeroko)) }}
      </span>
    </span>
    <span v-if="statki.length && !grobla" class="moje" :class="wynik.nie.length ? 'nie' : 'tak'">
      <Ikona :znak="wynik.nie.length ? 'uwaga' : 'gotowe'" />
      {{ wynik.nie.length ? tr('Nie przepłynie: {co}', {co: ktore}) : tr('Twoje statki przepłyną') }}
    </span>
  </span>
</template>

<style scoped>
.przeswit {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  font: 680 18px/1 var(--napis);
}

.miejsce,
.miejsce span,
.moje {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.miejsce {
  gap: 9px;
  padding: 4px 10px 4px 7px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #d5ecf4;
  color: #1f5672;
}

svg {
  height: 15px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2.2;
}

.tak {
  color: var(--zielen-c);
}

.nie {
  color: #8a5a00;
}
</style>
