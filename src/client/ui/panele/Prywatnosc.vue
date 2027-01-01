<script setup lang="ts">
import {addressOf} from '../../../shared/i18n/adresy.ts'
import {lang, tr} from '../../../shared/i18n/tlumacz.ts'
import {zapytajJeszczeRaz} from '../../../strona/klient/google.ts'
import {reklama} from '../../reklamy.ts'
import {toast} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Zgoda from '../Zgoda.vue'

/** Zmiana zgód w trakcie gry; prowadzą tu ustawienia i panel reklam */
const zapisane = (): void => toast(tr('Zapisane. Zmienisz to tu, kiedy zechcesz.'), 'dobrze')
</script>

<template>
  <Arkusz :tytul="tr('Prywatność')" :podtytul="tr('Co o tobie zapisujemy')">
    <section class="sekcja">
      <Zgoda wybor class="w-panelu" @zapisane="zapisane" />
    </section>
    <section v-if="reklama.gotowe" class="sekcja">
      <h3>{{ tr('Reklamy Google') }}</h3>
      <p class="odstep">{{ tr('Szczegóły zgody na reklamy trzyma okno Google.') }}</p>
      <button type="button" class="guzik" @click="zapytajJeszczeRaz">{{ tr('Otwórz okno Google') }}</button>
    </section>
    <section class="sekcja">
      <h3>{{ tr('Polityka prywatności') }}</h3>
      <p class="odstep">{{ tr('Jest tam wszystko: co zapisujemy, na jak długo i jak to usunąć.') }}</p>
      <a class="guzik" :href="addressOf('prywatnosc', lang())" target="_blank" rel="noopener">{{ tr('Przeczytaj') }}</a>
    </section>
  </Arkusz>
</template>

<style scoped>
.w-panelu {
  padding: 0;
  background: none;
  box-shadow: none;
}

.odstep {
  margin-bottom: 10px;
}
</style>
