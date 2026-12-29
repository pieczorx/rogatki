<script setup lang="ts">
import {computed} from 'vue'
import {WIADUKTY} from '../../shared/catalog/wiadukty.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Szyny} from '../../shared/rail.ts'
import {dostepneWiadukty} from '../plany/tory.ts'
import {gora, tory, ui} from '../state.ts'
import Klawisz from './Klawisz.vue'
import {kwota} from './slowa.ts'

/** Tor trafił na inny tor albo drogę: przeciąć je w poziomie czy przejść górą. Obie ceny widać od razu. */
const {layer} = defineProps<{layer: Szyny}>()
const przejscie = computed(() => ui.plan?.przejscie ?? null)
/** Którędy pójdzie tor po kliknięciu: czasem tylko górą się da, choćby nikt o to nie prosił */
const nad = computed(() => {
  const p = przejscie.value
  return p ? p.gora !== null && (gora[layer] || p.poziom === null) : gora[layer]
})
const zCena = (napis: string, cena: number | null | undefined): string => (cena == null ? napis : `${napis} · ${kwota(cena)}`)
const typ = computed(() => WIADUKTY.get(tory.wiadukt ?? przejscie.value?.typ ?? '') ?? null)

/** Po ostatnim rodzaju wraca wybór zostawiony grze */
function nastepny(): void {
  const wolno = dostepneWiadukty()
  const i = wolno.findIndex(w => w.id === (tory.wiadukt ?? przejscie.value?.typ))
  tory.wiadukt = wolno[i + 1]?.id ?? null
}
</script>

<template>
  <div v-if="dostepneWiadukty().length" role="group" :aria-label="tr('Jak minąć przeszkody')">
    <button type="button" class="drugi" :aria-pressed="!nad" :disabled="przejscie?.poziom === null" @click="gora[layer] = false">
      {{ zCena(tr('W poziomie'), przejscie?.gora == null ? null : przejscie.poziom) }}
    </button>
    <button type="button" class="drugi" :aria-pressed="nad" @click="gora[layer] = true">
      {{ zCena(tr('Górą'), przejscie?.gora) }}
      <Klawisz k="N" />
    </button>
    <button
      v-if="nad && dostepneWiadukty().length > 1"
      type="button"
      class="drugi"
      :title="typ ? tr(typ.joke) : undefined"
      @click="nastepny"
    >
      {{ typ ? tr(typ.name) : tr('Wiadukt dobiorę') }}
    </button>
  </div>
</template>
