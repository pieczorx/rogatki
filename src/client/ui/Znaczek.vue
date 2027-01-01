<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import Ikona from './Ikona.vue'

/** Mały bilet za imieniem kogoś, kto ma bilet miesięczny. Bez biletu nie ma nic, więc można go wstawić przy każdym. */
defineProps<{bilet: boolean | undefined}>()
</script>

<template>
  <span v-if="bilet" class="znaczek-biletu" :title="tr('Ma bilet miesięczny')">
    <Ikona znak="bilet" :opis="tr('Ma bilet miesięczny')" />
  </span>
</template>

<style scoped>
.znaczek-biletu {
  --ikona: 0.98em;
  display: inline-block;
  margin-inline-start: 0.16em;
  vertical-align: -0.16em;
  line-height: 0;
  color: #d9930b;
}
</style>
