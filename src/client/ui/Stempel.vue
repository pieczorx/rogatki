<script setup lang="ts">
/** Datownik kasowy: jedyny znak, że coś jest zrobione */
defineProps<{napis: string; data?: string; maly?: boolean}>()
</script>

<template>
  <span class="stempel" :class="{maly}">
    <b>{{ napis }}</b>
    <i v-if="data" class="liczba">{{ data }}</i>
  </span>
</template>

<style scoped>
.stempel {
  display: inline-grid;
  justify-items: center;
  gap: 1px;
  padding: 5px 12px 4px;
  border: 3px solid var(--czerwien-c);
  border-radius: 6px;
  color: var(--czerwien-c);
  font: 800 30px/0.95 var(--napis);
  rotate: -6deg;
  /* Tusz nie dochodzi wszędzie jednakowo */
  mask:
    radial-gradient(circle at 18% 30%, #000a 0 6%, #000 14%) 0 0 / 34px 27px,
    linear-gradient(#000, #000);
}

i {
  font: 700 18px/1 var(--napis);
}

.maly {
  padding: 2px 7px 1px;
  border-width: 2px;
  border-radius: 4px;
  font-size: 18px;
}
</style>
