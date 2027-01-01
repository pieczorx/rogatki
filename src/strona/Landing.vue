<script setup lang="ts">
import Bilet from './landing/Bilet.vue'
import Final from './landing/Final.vue'
import Garaz from './landing/Garaz.vue'
import Hero from './landing/Hero.vue'
import Imperium from './landing/Imperium.vue'
import Kraksa from './landing/Kraksa.vue'
import Ludzie from './landing/Ludzie.vue'
import Paragon from './landing/Paragon.vue'
import Port from './landing/Port.vue'
import Przypiety from './landing/Przypiety.vue'
import Pytania from './landing/Pytania.vue'
import Wszedzie from './landing/Wszedzie.vue'
import {useHere} from './strona.ts'
import {TRESC} from './tresc/landing.ts'

/** Najpierw rogatki i pociągi, a miasto dopiero potem, jako mały dodatek */
const {podroz} = TRESC[useHere().lang]
</script>

<template>
  <Hero />
  <Garaz />
  <Przypiety scena="podroz" :kroki="podroz.kroki" :obrazy="podroz.obrazy" :jasne="[3]" />
  <Ludzie />
  <Kraksa />
  <Imperium />
  <Port />
  <Paragon />
  <Bilet />
  <Wszedzie />
  <Pytania />
  <Final />
</template>
