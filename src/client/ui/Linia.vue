<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'

/** Numer linii tak, jak stoi na wyświetlaczu pojazdu */
defineProps<{numer: string}>()
</script>

<template>
  <b class="linia" :title="tr('Linia {numer}', {numer})">{{ numer }}</b>
</template>

<style scoped>
.linia {
  display: inline-block;
  flex: none;
  min-width: 30px;
  padding: 4px 7px 3px;
  border-radius: 5px;
  corner-shape: bevel;
  background: #1a1c20;
  color: #ffc23a;
  font: 780 20px/1 var(--napis);
  text-align: center;
  white-space: nowrap;
}
</style>
