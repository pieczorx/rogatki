<script setup lang="ts">
/** Datownik kasowy: jedyny znak, że coś jest zrobione. Uderza w papier, a potem leży krzywo. */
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
  padding: 6px 13px 5px;
  border: 3.5px solid var(--czerwien-c);
  border-radius: 9px;
  corner-shape: bevel;
  color: var(--czerwien-c);
  font: 840 29px/0.95 var(--napis);
  rotate: -6deg;
  /* Tusz nie dochodzi wszędzie jednakowo */
  mask:
    radial-gradient(circle at 18% 30%, #000a 0 6%, #000 14%) 0 0 / 34px 27px,
    linear-gradient(#000, #000);
  mask-composite: intersect;
  animation: bij 0.42s cubic-bezier(0.3, 0, 0.2, 1);
}

@keyframes bij {
  0% {
    opacity: 0;
    rotate: 8deg;
    scale: 2.4;
  }
  50% {
    opacity: 1;
    rotate: -7deg;
    scale: 0.9;
  }
  72% {
    scale: 1.05;
  }
}

i {
  font: 720 18px/1 var(--napis);
}

.maly {
  padding: 3px 8px 2px;
  border-width: 2.5px;
  border-radius: 6px;
  font-size: 18px;
  animation: none;
}
</style>
