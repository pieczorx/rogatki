<script setup lang="ts">
/** Miejsce na coś, co zna tylko działający serwer: ranking albo liczbę osób w grze. Treść robi `PARTS` w `src/server/strona.ts`. */
defineProps<{nazwa: string}>()
</script>

<template>
  <div class="wstawka" :data-wstawka="nazwa" v-html="`<!--wstaw:${nazwa}-->`" />
</template>
