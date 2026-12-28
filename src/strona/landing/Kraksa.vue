<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Przypiety from './Przypiety.vue'

const {lang} = useHere()
const t = TRESC[lang]
</script>

<template>
  <Przypiety scena="kraksa" :kroki="t.kraksa.kroki" :obrazy="t.kraksa.obrazy" :jasne="[0, 1, 2]">
    <template #krok="{nr}">
      <p v-if="nr === 2" class="cofnij">{{ t.kraksa.cofnij }}</p>
    </template>
  </Przypiety>
</template>
