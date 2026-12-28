<script setup lang="ts">
/** Gotowy obraz sceny, osobny kadr na telefon. Zostaje na zawsze, gdy nie ma skryptów, WebGL albo ochoty na ruch. */
defineProps<{nazwa: string; opis: string; pilny?: boolean}>()
</script>

<template>
  <picture class="plakat">
    <source media="(max-aspect-ratio: 4/5)" :srcset="`/obrazy/landing/${nazwa}-pion.webp`" width="780" height="1688" />
    <img
      :src="`/obrazy/landing/${nazwa}-poziom.webp`"
      :alt="opis"
      width="1920"
      height="1200"
      :loading="pilny ? 'eager' : 'lazy'"
      :fetchpriority="pilny ? 'high' : undefined"
      :decoding="pilny ? 'sync' : 'async'"
    />
  </picture>
</template>
