<script setup lang="ts">
import {computed} from 'vue'
import {TOOL_LEVEL} from '../../shared/balance.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Powod} from '../../shared/protocol.ts'
import {type Layer, poSzynach} from '../../shared/rail.ts'
import {act, type BuildTool, openPanel, ui, useTool} from '../state.ts'
import {postawZnacznik} from '../trop.ts'
import Ikona from './Ikona.vue'
import {pokazywanie} from './miejsce.ts'
import {mojeMiejsce} from './pamiec.ts'
import {zdanie} from './slowa.ts'

/** Dlaczego pojazd stoi: jedno zdanie, miejsce na mapie i narzędzie, które to naprawi */
const props = defineProps<{powod: Powod; layer: Layer}>()

/** Dalej niż tyle pól budować się nie da, więc strzałka prowadzi na miejsce */
const BLISKO = 24

const rada = computed((): {napis: string; ikona: string; reka: BuildTool; poziom: number} | null => {
  const {layer} = props
  switch (props.powod.rada) {
    case 'mijanka':
      // Autobusy mijają się na jezdni, a promy na wodzie
      return !poSzynach(layer) ? null : {napis: tr('Postaw mijankę'), ikona: 'tory', reka: {kind: 'mijanka'}, poziom: 1}
    case 'drut':
      return {napis: tr('Powieś drut'), ikona: 'trakcja', reka: {kind: 'trakcja'}, poziom: TOOL_LEVEL.trakcja}
    case 'siec':
      return {napis: tr('Powieś druty'), ikona: 'siec', reka: {kind: 'siec'}, poziom: TOOL_LEVEL.trolejbus}
    case 'tor':
      return !poSzynach(layer) ? null : {napis: tr('Dołóż tory'), ikona: 'tory', reka: {kind: 'tor', layer}, poziom: 1}
    default:
      return null
  }
})
const wolno = computed(() => (rada.value?.poziom ?? 1) <= (ui.me?.level ?? 1))

const naMiejsce = pokazywanie()
const pokaz = (): void => naMiejsce(props.powod)
function napraw(): void {
  const {x, y} = props.powod
  const tu = mojeMiejsce()
  if (Math.hypot(x - tu.x, y - tu.y) > BLISKO) postawZnacznik(x, y)
  useTool({...rada.value!.reka})
  pokaz()
}
</script>

<template>
  <div class="powod sciete" role="status">
    <p><Ikona znak="krzyk" /> {{ zdanie(powod.text) }}</p>
    <div class="rzad">
      <button type="button" class="guzik" @click="pokaz"><Ikona znak="oko" /> {{ tr('Pokaż miejsce') }}</button>
      <button v-if="rada" type="button" class="guzik" :disabled="!wolno" @click="napraw">
        <Ikona :znak="wolno ? rada.ikona : 'klodka'" /> {{ wolno ? rada.napis : tr('Drut od poziomu {n}', {n: rada.poziom}) }}
      </button>
      <button v-if="powod.drugi" type="button" class="guzik" @click="openPanel({kind: 'pociag', id: powod.drugi.id})">
        <Ikona :znak="layer === 'bus' ? 'autobus' : layer === 'tram' ? 'tramwaj' : 'pociag'" /> {{ tr(powod.drugi.name) }}
        <small v-if="powod.drugi.kto">{{ powod.drugi.kto }}</small>
      </button>
      <button v-if="powod.zawadza !== undefined" type="button" class="guzik" @click="act({t: 'odeslij', train: powod.zawadza})">
        <Ikona znak="laweta" /> {{ tr('Odeślij go') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.powod {
  --faza: 10px;
  display: grid;
  gap: 10px;
  padding: 11px 14px 13px;
  background: #fdeccb;
}

p {
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--druk);
  font: 700 21px/1.08 var(--napis);
}

p .ikona {
  color: var(--czerwien);
}

.guzik {
  --ikona: 20px;
}

.guzik small {
  color: var(--szary);
  font: 640 17px/1 var(--napis);
}
</style>
