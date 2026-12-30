<script setup lang="ts">
import {computed, onMounted, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {LINIA_MAX, oznaczenie, tenSamKurs} from '../../shared/linia.ts'
import type {TrainInfo, TrainSummary} from '../../shared/protocol.ts'
import {act} from '../state.ts'
import Ikona from './Ikona.vue'
import Linia from './Linia.vue'
import {mojePociagi} from './pamiec.ts'
import Przelacznik from './Przelacznik.vue'

/** Oznaczenie linii na wyświetlaczu: samo idzie za kursem, a gracz może wpisać własne */
const {t} = defineProps<{t: TrainInfo}>()
const emit = defineEmits<{zmiana: []}>()

const spis = ref<TrainSummary[]>([])
const odswiez = async (): Promise<void> => void (spis.value = (await mojePociagi()) ?? spis.value)
onMounted(odswiez)
watch(() => `${t.id} ${t.stops.join()}`, odswiez)
const razem = computed(() => spis.value.filter(o => tenSamKurs(o, t)).length)

const wpis = ref(t.linia ?? '')
watch(
  () => t.linia,
  linia => (wpis.value = linia ?? '')
)
const wszystkie = ref(true)
const nowe = computed(() => oznaczenie(wpis.value))
const czeka = ref(false)

async function zapisz(linia: string): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  const ok = await act({t: 'nazwij-linie', train: t.id, linia, ...(razem.value > 0 && wszystkie.value && {wszystkie: true})})
  czeka.value = false
  if (ok) emit('zmiana')
}
</script>

<template>
  <section class="sekcja">
    <h3>{{ tr('Numer linii') }}</h3>
    <form class="rzad" @submit.prevent="nowe && zapisz(nowe)">
      <Linia v-if="t.linia" :numer="t.linia" />
      <input
        v-model="wpis"
        class="pole"
        type="text"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        enterkeyhint="done"
        :maxlength="LINIA_MAX"
        :aria-label="tr('Numer linii')"
        @keydown.stop
      />
      <button type="submit" class="guzik" :disabled="!nowe || nowe === t.linia || czeka">
        <Ikona znak="gotowe" /> {{ tr('Zmień numer') }}
      </button>
      <button v-if="t.wlasna" type="button" class="guzik" :disabled="czeka" @click="zapisz('')">{{ tr('Numer z kursu') }}</button>
    </form>
    <Przelacznik v-if="razem" :wlaczony="wszystkie" @zmien="wszystkie = $event">
      {{ tr('Także w {n} {n|innym pojeździe|innych pojazdach|innych pojazdach} z tym kursem', {n: razem}) }}
    </Przelacznik>
    <p class="cicho">
      {{
        t.wlasna
          ? tr('Ten numer zostanie na wyświetlaczu także po zmianie kursu.')
          : tr('Stoi na wyświetlaczu przed celem. Pojazdy z tym samym kursem mają ten sam.')
      }}
    </p>
  </section>
</template>

<style scoped>
.rzad {
  align-items: center;
}

.guzik {
  --ikona: 20px;
}

.pole {
  width: 92px;
  min-width: 0;
  text-align: center;
  text-transform: uppercase;
}
</style>
