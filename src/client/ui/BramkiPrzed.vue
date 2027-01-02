<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {type Jak, myto} from '../myto.ts'
import {zl} from './slowa.ts'
import TablicaMyta from './TablicaMyta.vue'

/** Cena na desce rozdzielczej, zanim jeszcze widać szlaban. Zgoda jest przyciskiem w podpowiedziach obok. */
const przed = computed(() => myto.przed!)
/** Pole to dziesięć metrów; co 50 m, żeby liczba nie migała */
const metry = computed(() => Math.max(0, Math.round((przed.value.daleko * 10) / 50) * 50))
const CO: Record<Exclude<Jak, 'pyta'>, string> = {
  moje: tr('Twoje bramki'),
  wolne: tr('Szlaban otworzy się sam'),
  znajomy: tr('Znajomi jadą za darmo'),
  bilet: tr('Bilet jeszcze ważny'),
  dosc: tr('Na dziś już zapłacone'),
  reka: tr('Brak pieniędzy? Kasa machnie ręką'),
  zgoda: tr('Zapłaci się samo')
}
const co = computed(() => {
  const {jak, bylo} = przed.value
  if (jak !== 'pyta') return CO[jak]
  return bylo === undefined ? tr('Zapłać albo zawróć') : tr('Podrożało, było {ile}', {ile: zl(bylo)})
})
</script>

<template>
  <div class="bramki szklo" :class="{pyta: przed.jak === 'pyta'}" role="status">
    <TablicaMyta :zl="przed.zl" />
    <span>
      <strong>{{ metry ? tr('Bramki za {n} m', {n: metry}) : tr('Bramki') }}</strong>
      {{ co }}
    </span>
  </div>
</template>

<style scoped>
.bramki {
  display: flex;
  align-items: center;
  gap: 12px;
  width: fit-content;
  max-width: 100%;
  padding: 7px 16px 9px 9px;
  font: 620 17px/1.1 var(--napis);
}

strong {
  display: block;
  font: 760 21px/1.05 var(--napis);
}

.pyta strong {
  color: var(--zolty);
}
</style>
