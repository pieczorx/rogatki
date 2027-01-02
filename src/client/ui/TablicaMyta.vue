<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'

/** Ta sama tablica, która wisi nad bramkami: granat, żółta ramka i jedna liczba */
defineProps<{zl: number; duza?: boolean}>()
</script>

<template>
  <b class="tablica liczba" :class="{duza}">{{ zl ? tr('{n} ZŁ', {n: zl}) : tr('GRATIS') }}</b>
</template>

<style scoped>
.tablica {
  display: grid;
  flex: none;
  place-items: center;
  min-width: 74px;
  height: 46px;
  padding: 2px 10px 0;
  border-radius: 4px;
  background: #16264a;
  box-shadow:
    inset 0 0 0 2px #16264a,
    inset 0 0 0 4px #f2c230,
    0 3px 0 rgb(9 18 38 / 0.5);
  color: #ffd23f;
  font: 850 30px/1 var(--napis);
  letter-spacing: 0.02em;
  text-shadow: 0 0 12px rgb(255 210 63 / 0.55);
  white-space: nowrap;
}

/* Daszek i słupki, jak w świecie */
.duza {
  position: relative;
  width: 236px;
  height: 104px;
  margin: 8px 0 20px;
  border-radius: 5px;
  font-size: 74px;
  box-shadow:
    inset 0 0 0 4px #16264a,
    inset 0 0 0 7px #f2c230,
    0 -7px 0 #dfe2e6,
    0 5px 0 rgb(9 18 38 / 0.28);
}

.duza::before,
.duza::after {
  position: absolute;
  top: 100%;
  width: 12px;
  height: 20px;
  background: #8d97a5;
  content: '';
}

.duza::before {
  left: 34px;
}

.duza::after {
  right: 34px;
}
</style>
