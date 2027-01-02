<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {podroz} from '../podroz.ts'
import {profile} from '../profile.ts'
import Ikona from './Ikona.vue'
import {mojeMiejsce} from './pamiec.ts'
import {zl} from './slowa.ts'
import {naTrasie} from './trasa.ts'

/** Ile razem kosztują bramki, które są jeszcze przed kierowcą. Cena ma być znana, zanim ruszy, a nie dopiero przy szlabanie. */
const props = defineProps<{tyk: number}>()

const przed = computed(() => {
  void props.tyk
  const autem = podroz.plan?.autem
  if (!autem?.myta?.length) return null
  const {ile} = naTrasie(autem.trasa, mojeMiejsce())
  const myta = autem.myta.filter(one => one.za > ile)
  return myta.length ? {ile: myta.length, zl: myta.reduce((sum, one) => sum + one.zl, 0)} : null
})
</script>

<template>
  <p v-if="przed" class="myta" role="status">
    <Ikona znak="bramki" />
    <span>
      {{ przed.ile > 1 ? tr('Bramki po drodze: {ile}', {ile: przed.ile}) : tr('Bramki po drodze') }}
      <small v-if="profile.bezOplat">{{ tr('Bez nich dużo dalej albo wcale') }}</small>
    </span>
    <b class="liczba">{{ zl(przed.zl) }}</b>
  </p>
</template>

<style scoped>
.myta {
  --ikona: 22px;
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: 9px;
  margin: 0 14px;
  padding: 8px 0 11px;
  border-top: 1.5px solid rgb(255 255 255 / 0.35);
  color: #fff;
  font: 680 18px/1.1 var(--napis);
}

span {
  flex: 1;
  min-width: 0;
}

small {
  display: block;
  margin-top: 3px;
  color: #d3f0e0;
  font: 620 16px/1.1 var(--napis);
}

/* Ta sama tablica, która wisi nad bramkami */
b {
  padding: 5px 10px 4px;
  border-radius: 7px;
  corner-shape: bevel;
  background: #14264a;
  box-shadow: inset 0 0 0 1.5px var(--zolty);
  color: var(--zolty);
  font: 800 19px/1 var(--napis);
  white-space: nowrap;
}
</style>
