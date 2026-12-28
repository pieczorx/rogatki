<script setup lang="ts">
import {nextTick, onBeforeUnmount, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import Ikona from './Ikona.vue'

/** Przycisk nieodwracalnej czynności: pierwsze kliknięcie pyta, drugie robi. Bez osobnego okna. */
defineProps<{opis: string; pytanie: string; ikona: string; disabled?: boolean}>()
const emit = defineEmits<{tak: []}>()

const pyta = ref(false)
const tak = ref<HTMLButtonElement>()
let budzik = 0

async function zapytaj(): Promise<void> {
  pyta.value = true
  budzik = window.setTimeout(() => (pyta.value = false), 5000)
  await nextTick()
  tak.value?.focus()
}
function koniec(zgoda: boolean): void {
  clearTimeout(budzik)
  pyta.value = false
  if (zgoda) emit('tak')
}
onBeforeUnmount(() => clearTimeout(budzik))
</script>

<template>
  <div class="rzad">
    <button v-if="!pyta" type="button" class="guzik grozny" :disabled="disabled" @click="zapytaj">
      <Ikona :znak="ikona" /> {{ opis }}
    </button>
    <template v-else>
      <button ref="tak" type="button" class="guzik grozny pelny" @click="koniec(true)">{{ pytanie }}</button>
      <button type="button" class="guzik" @click="koniec(false)">{{ tr('Zostaw') }}</button>
    </template>
  </div>
</template>

<style scoped>
.guzik {
  --ikona: 20px;
}
</style>
