<script setup lang="ts">
import {computed} from 'vue'
import {liniowy, ludziNa, type StatekType} from '../../shared/catalog/statki.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import Ikona from './Ikona.vue'

/** Po co jest ten statek: znaczek na ludzi, na towar i na auta, a na niejednym promie wszystkie naraz */
const props = defineProps<{typ: StatekType; duze?: boolean}>()

const znaczki = computed(() => {
  const {typ} = props
  const ludzi = liniowy(typ) ? ludziNa(typ) : typ.seats
  return [
    {co: 'ludzie', ikona: ludzi > 1 ? 'ludzie' : 'osoba', n: ludzi, opis: tr('Ludzie: {n}', {n: ludzi})},
    {co: 'towar', ikona: 'towary', n: typ.hold ?? 0, opis: tr('Towar: {n} szt.', {n: typ.hold ?? 0})},
    {co: 'auta', ikona: 'auto', n: typ.auta ?? 0, opis: tr('Auta: {n}', {n: typ.auta ?? 0})}
  ].filter(z => z.n > 0)
})
</script>

<template>
  <span class="cowozi" :class="{duze}" role="img" :aria-label="znaczki.map(z => z.opis).join(', ')">
    <span v-for="z in znaczki" :key="z.co" :class="z.co" :title="z.opis"><Ikona :znak="z.ikona" />{{ z.n }}</span>
  </span>
</template>

<style scoped>
.cowozi {
  --ikona: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.cowozi > span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 7px 3px 5px;
  border-radius: 5px;
  corner-shape: bevel;
  color: #fff;
  font: 760 16px/1 var(--napis);
  font-variant-numeric: tabular-nums;
}

.ludzie {
  background: #2b6cb0;
}

.towar {
  background: #9a5a22;
}

.auta {
  background: var(--zielen-c);
}

.duze {
  --ikona: 19px;
  gap: 6px;
}

.duze > span {
  gap: 6px;
  padding: 5px 10px 5px 8px;
  border-radius: 7px;
  font-size: 20px;
}
</style>
