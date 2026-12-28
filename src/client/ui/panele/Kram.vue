<script setup lang="ts">
import Arkusz from '../Arkusz.vue'

defineProps<{id: number}>()
</script>

<template>
  <Arkusz tytul="Sklep">
    <p>Półki jeszcze puste.</p>
  </Arkusz>
</template>
