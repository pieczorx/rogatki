<script setup lang="ts">
import Arkusz from '../Arkusz.vue'

defineProps<{plot: number}>()
</script>

<template>
  <Arkusz tytul="Działka">
    <p>Czyja jest i za ile.</p>
  </Arkusz>
</template>
