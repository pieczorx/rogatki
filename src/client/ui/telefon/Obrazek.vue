<script setup lang="ts">
import type {Dar} from '../../../shared/dary.ts'
import Bryla from '../Bryla.vue'
import Rzecz from '../Rzecz.vue'
import Skarb from '../Skarb.vue'

/** Obrazek tego, co jest w paczce */
defineProps<{dar: Dar; wys: number}>()
</script>

<template>
  <Skarb v-if="dar.t === 'znalezisko'" :find="dar.co" :wys="wys" />
  <Rzecz v-else-if="dar.t === 'rzecz'" :id="dar.co" :wys="wys" />
  <Rzecz v-else-if="dar.t === 'towar'" :towar="dar.co" :wys="wys" />
  <Bryla v-else znak="prezent" :wys="wys" />
</template>
