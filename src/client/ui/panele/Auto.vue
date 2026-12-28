<script setup lang="ts">
import Arkusz from '../Arkusz.vue'

defineProps<{id: number}>()
</script>

<template>
  <Arkusz tytul="Auto">
    <p>Kluczyki w stacyjce.</p>
  </Arkusz>
</template>
