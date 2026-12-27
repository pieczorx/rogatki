<script setup lang="ts">
import {onMounted, ref, watch} from 'vue'
import type {Look} from '../../shared/characters.ts'
import {portret} from './portrety.ts'

/** Zdjęcie legitymacyjne postaci w tym przebraniu */
const props = defineProps<{look: Look; /** Sama głowa z czapką */ glowa?: boolean}>()

const plotno = ref<HTMLCanvasElement>()
const jest = ref(false)
let numer = 0

async function rysuj(): Promise<void> {
  const moj = ++numer
  const obraz = await portret(props.look, props.glowa ?? false)
  const cel = plotno.value
  // W międzyczasie kafelek mógł dostać inną postać albo zniknąć
  if (moj !== numer || !cel) return
  cel.width = obraz.width
  cel.height = obraz.height
  cel.getContext('2d')?.drawImage(obraz, 0, 0)
  jest.value = true
}

onMounted(rysuj)
watch(() => [props.look, props.glowa], rysuj)
</script>

<template>
  <canvas ref="plotno" class="miniatura" :class="{jest}" width="1" height="1" aria-hidden="true" />
</template>

<style scoped>
.miniatura {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
}

.jest {
  opacity: 1;
  transition: opacity 0.18s;
}
</style>
