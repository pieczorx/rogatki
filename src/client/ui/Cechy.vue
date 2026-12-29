<script setup lang="ts">
import {say} from '../../shared/i18n/tlumacz.ts'
import type {Cecha, Roznica} from '../../shared/cechy-przystanku.ts'
import Ikona from './Ikona.vue'

/** Małe plakietki z cechami. Przy porównaniu zyski są zielone, a to, czego nowy nie umie, jest przekreślone. */
defineProps<{cechy: readonly (Cecha | Roznica)[]}>()
const ton = (c: Cecha | Roznica) => 'lepiej' in c && [c.lepiej ? 'zysk' : 'strata', c.znika && 'znika']
</script>

<template>
  <ul class="cechy">
    <li v-for="c in cechy" :key="c.id" :class="ton(c)" :title="say(c.tekst)"><Ikona :znak="c.ikona" /> {{ say(c.krotko) }}</li>
  </ul>
</template>

<style scoped>
.cechy {
  --ikona: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

li {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px 4px;
  border-radius: 5px;
  corner-shape: bevel;
  background: var(--papier-c);
  color: var(--granat);
  font: 700 17px/1 var(--napis);
  white-space: nowrap;
}

.zysk {
  background: #d9efdc;
  color: #14532d;
}

.strata {
  background: #fbdcd4;
  color: #7c1f12;
}

.znika {
  text-decoration: line-through 2px;
}
</style>
