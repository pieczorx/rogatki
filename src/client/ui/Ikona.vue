<script setup lang="ts">
import {IKONY} from './ikony.ts'

defineProps<{znak: string; opis?: string}>()
</script>

<template>
  <svg
    class="ikona"
    viewBox="0 0 24 24"
    fill="currentColor"
    :role="opis ? 'img' : undefined"
    :aria-label="opis"
    :aria-hidden="opis ? undefined : 'true'"
    v-html="(IKONY as Record<string, string>)[znak] ?? IKONY.cel"
  />
</template>

<style scoped>
.ikona {
  flex: none;
  width: var(--ikona, 24px);
  height: var(--ikona, 24px);
}
</style>
