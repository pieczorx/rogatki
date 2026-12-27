<script setup lang="ts">
import Ikona from './Ikona.vue'

/** Podpowiedź klawisza. Na padzie zamienia się w jego przycisk, a na dotyku znika. */
defineProps<{k: string; pad?: string}>()
</script>

<template>
  <span class="klawisz" aria-hidden="true">
    <kbd :class="{sam: !pad}">{{ k }}</kbd>
    <span v-if="pad" class="przycisk">
      <Ikona v-if="pad === 'krzyzyk' || pad === 'kolko'" :znak="pad" />
      <template v-else>{{ pad }}</template>
    </span>
  </span>
</template>

<style scoped>
.klawisz {
  display: inline-flex;
  flex: none;
}

kbd,
.przycisk {
  display: grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  padding: 0 6px;
  border: 2px solid currentColor;
  border-radius: 5px;
  font: 700 17px/1 var(--napis);
}

.przycisk {
  display: none;
  border-radius: 13px;
  --ikona: 16px;
}

:root[data-wejscie='pad'] kbd {
  display: none;
}

:root[data-wejscie='pad'] .przycisk {
  display: grid;
}

:root[data-wejscie='dotyk'] .klawisz {
  display: none;
}
</style>
