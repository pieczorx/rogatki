<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {przejscie, wezWiadukt} from '../przejscie.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import {kwota} from './slowa.ts'

/** Trasa przecina coś w poziomie. Kto woli przejść górą, ten stąd trafia do menu wiaduktów, już z wybranym miejscem. */
</script>

<template>
  <div v-if="przejscie.nad" role="group" :aria-label="tr('Jak minąć przeszkody')">
    <button type="button" :class="przejscie.nad.szeroka ? 'lepszy' : 'drugi'" @click="wezWiadukt()">
      <Ikona znak="wiadukt" />
      {{ tr('Wiadukt zamiast przejazdu') }}
      <span v-if="przejscie.nad.cena" class="liczba">{{ tr('od {cena}', {cena: kwota(przejscie.nad.cena)}) }}</span>
      <Klawisz k="G" pad="↑" />
    </button>
  </div>
</template>

<style scoped>
.liczba {
  color: var(--zolty-j);
}

/* Na szerokiej drodze szlabanów nie da się ulepszyć, więc ten przycisk jest ważniejszy od reszty */
[role='group'] button.lepszy {
  background: var(--zolty);
  color: var(--druk);
}

.lepszy .liczba {
  color: inherit;
}
</style>
