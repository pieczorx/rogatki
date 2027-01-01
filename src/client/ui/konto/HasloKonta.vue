<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {StanKonta} from '../../../shared/konto.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {konto, przejdz, ustawHaslo} from '../../konto.ts'
import PoleHasla from './PoleHasla.vue'

/** Hasło w panelu konta: pierwsze od ręki, a następne dopiero po podaniu obecnego */
const props = defineProps<{zmiana: boolean}>()
const emit = defineEmits<{gotowe: [stan: StanKonta]; zostaw: []}>()

const stare = ref('')
const nowe = ref('')
// Odmowa dotyczyła tego, co stało tu przed chwilą
watch([stare, nowe], () => (konto.blad = ''))

const pierwsze = ref<InstanceType<typeof PoleHasla>>()
// Na telefonie nie, bo klawiatura zasłoniłaby formularz, zanim ktoś go zobaczy
onMounted(() => matchMedia('(pointer: fine)').matches && pierwsze.value?.focus())

async function zapisz(): Promise<void> {
  const stan = await ustawHaslo(nowe.value, props.zmiana ? stare.value : undefined)
  if (stan) emit('gotowe', stan)
}
</script>

<template>
  <form :aria-busy="konto.czeka" @submit.prevent="zapisz">
    <label v-if="zmiana">
      {{ tr('Obecne hasło') }}
      <PoleHasla ref="pierwsze" v-model="stare" data-start :opis="tr('Obecne hasło')" />
    </label>
    <label>
      {{ tr('Nowe hasło') }}
      <PoleHasla v-if="zmiana" v-model="nowe" nowe :opis="tr('Nowe hasło')" />
      <PoleHasla v-else ref="pierwsze" v-model="nowe" nowe data-start :opis="tr('Nowe hasło')" />
    </label>
    <p v-if="konto.blad" class="uwaga" role="alert">{{ konto.blad }}</p>
    <div class="rzad">
      <button type="submit" class="guzik pelny" :disabled="konto.czeka">{{ tr('Zapisz hasło') }}</button>
      <button type="button" class="guzik" :disabled="konto.czeka" @click="emit('zostaw')">{{ tr('Zostaw') }}</button>
      <button v-if="zmiana" type="button" class="odnosnik" :disabled="konto.czeka" @click="przejdz('reset')">
        {{ tr('Nie pamiętam hasła') }}
      </button>
    </div>
    <p v-if="zmiana" class="cicho">{{ tr('Inne urządzenia trzeba będzie zalogować od nowa.') }}</p>
  </form>
</template>

<style scoped>
form {
  display: grid;
  gap: 10px;
}

label {
  display: grid;
  gap: 5px;
  font: 700 18px/1.1 var(--napis);
}
</style>
