<script setup lang="ts">
import {addressOf} from '../../shared/i18n/adresy.ts'
import {lang} from '../../shared/i18n/tlumacz.ts'
import {PYTANIE} from '../../strona/reklamy.ts'
import {odpowiedz} from '../reklamy.ts'

/** To samo pytanie, które widać na stronach: obie odpowiedzi są tak samo duże, a domyślnej nie ma */
const t = PYTANIE[lang()]
</script>

<template>
  <section class="zgoda" role="group" :aria-label="t.tytul">
    <h3>{{ t.tytul }}</h3>
    <p>{{ t.tresc }} <a :href="`${addressOf('cookies', lang())}#reklamy`" target="_blank" rel="noopener">{{ t.wiecej }}</a></p>
    <div>
      <button type="button" class="guzik" @click="odpowiedz(false)">{{ t.nie }}</button>
      <button type="button" class="guzik" @click="odpowiedz(true)">{{ t.tak }}</button>
    </div>
  </section>
</template>

<style scoped>
.zgoda {
  padding: 18px 20px 20px;
  border-radius: 16px;
  corner-shape: bevel;
  background: var(--biel);
  color: var(--druk);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
  font-size: 16px;
  line-height: 1.4;
}

h3 {
  font: 780 27px/1.02 var(--napis);
}

p {
  margin-top: 8px;
}

a {
  color: inherit;
  font-weight: 650;
}

div {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 14px;
}
</style>
