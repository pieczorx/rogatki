<script setup lang="ts">
import {computed} from 'vue'
import {STOPS, stopTypeOf} from '../../../shared/catalog/przystanki.ts'
import type {MiejsceTransportu} from '../../../shared/transport.ts'
import {world} from '../../world.ts'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import {przystanek} from '../sceny.ts'

/** Zdjęcie drugiego końca trasy: budynek albo przystanek z rampą */
const {m, szer, wys} = defineProps<{m: MiejsceTransportu; szer: number; wys: number}>()
const kind = computed(() => {
  if (m.co !== 'przystanek') return undefined
  const s = world.stations.get(m.id)
  return s ? stopTypeOf(s) : STOPS.get(m.type)
})
</script>

<template>
  <Model v-if="m.co === 'budynek'" :budynek="m.type" :szer="szer" :wys="wys" />
  <Obraz v-else-if="kind" :klucz="`przystanek ${kind.id} 3`" :ksztalt="() => przystanek(kind!, 3)" widok="skos" :szer="szer" :wys="wys" />
</template>
