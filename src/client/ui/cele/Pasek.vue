<script setup lang="ts">
import {computed} from 'vue'

/** Cienki pasek tam, gdzie tor z wagonikiem by się nie zmieścił: na karcie i przy kamieniach milowych */
const props = defineProps<{ile: number; z: number; opis: string}>()
const czesc = computed(() => (props.z > 0 ? Math.min(1, Math.max(0, props.ile / props.z)) : 1))
</script>

<template>
  <span
    class="pasek"
    role="progressbar"
    aria-valuemin="0"
    :aria-valuemax="z"
    :aria-valuenow="Math.min(ile, z)"
    :aria-label="opis"
    :style="{'--czesc': czesc}"
  />
</template>

<style scoped>
.pasek {
  display: block;
  position: relative;
  height: 7px;
  overflow: hidden;
  border-radius: 3.5px;
  corner-shape: bevel;
  background: rgb(27 35 56 / 0.16);
}

.pasek::before {
  position: absolute;
  inset: 0;
  background: linear-gradient(rgb(255 255 255 / 0.35) 50%, #0000 0), var(--kolor, var(--zielen));
  content: '';
  translate: calc((var(--czesc) - 1) * 100%) 0;
  transition: translate 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}

:is(.szklo, .tablica, .ciemne) .pasek {
  --kolor: var(--zolty);
  background: rgb(255 255 255 / 0.22);
}
</style>
