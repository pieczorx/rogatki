<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {type Trait, traitName} from '../../shared/catalog/rzeczy.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {serverNow, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import type {IKONY} from './ikony.ts'

/** Co jeszcze działa po kawie i pierogach, razem z odliczaniem */
const ZNAKI: Partial<Record<Trait, keyof typeof IKONY>> = {bieg: 'meta', rece: 'zbierz', branie: 'ryba', nauka: 'ranking'}

const teraz = ref(serverNow())
const trwa = computed(() =>
  Object.entries(ui.me?.buffs ?? {}).flatMap(([trait, b]) =>
    b.until > teraz.value ? [{trait: trait as Trait, ms: b.until - teraz.value}] : []
  )
)
let zegar = 0
watch(
  () => ui.me?.buffs,
  () => {
    clearInterval(zegar)
    teraz.value = serverNow()
    zegar = window.setInterval(() => {
      teraz.value = serverNow()
      if (!trwa.value.length) clearInterval(zegar)
    }, 500)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearInterval(zegar))

const zostalo = (ms: number): string => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
</script>

<template>
  <ul v-if="trwa.length" class="dopalacze">
    <li v-for="d in trwa" :key="d.trait" class="szklo">
      <Ikona :znak="ZNAKI[d.trait] ?? 'zegar'" /> {{ tr(traitName(d.trait)) }} <b class="liczba">{{ zostalo(d.ms) }}</b>
    </li>
  </ul>
</template>

<style scoped>
.dopalacze {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 7px;
}

li {
  --faza: 7px;
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 11px 6px;
  font: 680 18px/1 var(--napis);
}

b {
  color: var(--zolty-j);
}
</style>
