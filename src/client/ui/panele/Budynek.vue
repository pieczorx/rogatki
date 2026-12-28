<script setup lang="ts">
import Arkusz from '../Arkusz.vue'

defineProps<{id: number}>()
</script>

<template>
  <Arkusz tytul="Budynek">
    <p>Kto tu mieszka i co da się przebudować.</p>
  </Arkusz>
</template>
