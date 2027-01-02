<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {TrainInfo} from '../../shared/protocol.ts'
import {audio} from '../audio/audio.ts'
import {act} from '../state.ts'
import Ikona from './Ikona.vue'

/** Na promie, który stoi w przystani: prośba do kapitana, żeby nie czekał na resztę kolejki */
const props = defineProps<{statek: number; kurs: TrainInfo}>()

/** Krótki postój i tak zaraz się kończy, a przycisk mignąłby pod palcem */
const CHWILA_MS = 1500
const stoi = computed(() => props.kurs.driver?.kind === 'maszynista' && props.kurs.status === 'stacja')
const widac = ref(false)
const proszony = ref(false)
let zegar = 0
watch(
  stoi,
  tak => {
    clearTimeout(zegar)
    widac.value = proszony.value = false
    if (tak) zegar = window.setTimeout(() => (widac.value = true), CHWILA_MS)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearTimeout(zegar))

async function popros(): Promise<void> {
  proszony.value = true
  if (await act({t: 'odplywaj', statek: props.statek})) audio.play('dzwonek-tramwaju', {rate: 0.62, volume: 0.8})
  else proszony.value = false
}
</script>

<template>
  <button v-if="stoi && widac" type="button" class="guzik" :disabled="proszony" @click="popros">
    <Ikona znak="kotwica" /> {{ proszony ? tr('Kapitan rzuca cumy…') : tr('Odpływaj!') }}
  </button>
</template>
