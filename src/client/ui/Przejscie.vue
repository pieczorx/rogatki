<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {wybierzWiadukt} from '../plany/wiadukt.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'

/** Trasa przecina coś w poziomie. Kto woli przejść górą, ten stąd trafia do menu wiaduktów, już z wybranym miejscem. */
</script>

<template>
  <div v-if="ui.plan?.nad" role="group" :aria-label="tr('Jak minąć przeszkody')">
    <button type="button" class="drugi" @click="wybierzWiadukt(ui.plan.nad)">
      <Ikona znak="wiadukt" />
      {{ tr('Wiadukt zamiast przejazdu') }}
    </button>
  </div>
</template>
