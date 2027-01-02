<script setup lang="ts">
import {coDaje, NAPIS_PLAKIETKI, type Plakietka} from '../../shared/co-daje.ts'
import {say} from '../../shared/i18n/tlumacz.ts'
import Ikona from './Ikona.vue'

/** Czy budynek przynosi pieniądze: to pierwsze, o co się pyta, zanim się za niego zapłaci */
defineProps<{typ: string}>()
const ZNAK: Record<Plakietka, string> = {zarabia: 'moneta', towar: 'towary', nie: 'minus'}
</script>

<template>
  <span class="plakietka" :class="coDaje(typ).plakietka"
    ><Ikona :znak="ZNAK[coDaje(typ).plakietka]" />{{ say(NAPIS_PLAKIETKI[coDaje(typ).plakietka]) }}</span
  >
</template>

<style scoped>
.plakietka {
  --ikona: 14px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px 3px 7px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #1f8a4f;
  color: #fff;
  font: 760 17px/1 var(--napis);
  white-space: nowrap;
}

.towar {
  background: #b4571d;
}

.nie {
  background: #6c7387;
}
</style>
