<script setup lang="ts">
import {type Fuel, zielona} from '../../shared/catalog/auta.ts'

/** Tablica rejestracyjna; po niej poznaje się swoje auto na parkingu pełnym takich samych */
defineProps<{numer: string; fuel?: Fuel}>()
</script>

<template>
  <span class="rejestracja" :class="{zielona: fuel && zielona(fuel)}"><i aria-hidden="true">PL</i>{{ numer }}</span>
</template>

<style scoped>
.rejestracja {
  display: inline-flex;
  align-items: center;
  width: max-content;
  height: 27px;
  overflow: hidden;
  padding-right: 9px;
  border: 2px solid var(--druk);
  border-radius: 5px;
  background: #fff;
  color: var(--druk);
  font: 800 20px/1 var(--napis);
  letter-spacing: 0.05em;
  white-space: nowrap;
}

/* Auta na prąd i na wodór mają w Polsce zielone tło */
.zielona {
  background: #a9dfa4;
}

i {
  display: grid;
  place-items: end center;
  align-self: stretch;
  width: 17px;
  margin-right: 7px;
  padding-bottom: 2px;
  background: #1f4fb0;
  color: #fff;
  font: 700 11px/1 var(--napis);
  letter-spacing: 0;
}
</style>
