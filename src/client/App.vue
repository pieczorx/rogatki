<script setup lang="ts">
import {onMounted, shallowRef, useTemplateRef} from 'vue'
import {tr} from '../shared/i18n/tlumacz.ts'
import {Play} from './game.ts'
import {wracaZKasy} from './kasa.ts'
import {wracaZLogowania} from './konto.ts'
import {connect} from './net.ts'
import {reklama} from './reklamy.ts'
import {ui} from './state.ts'
import Aktualizacja from './ui/Aktualizacja.vue'
import Interfejs from './ui/Interfejs.vue'
import PasekReklam from './ui/PasekReklam.vue'
import Start from './ui/Start.vue'
import {uslugi} from './uslugi.ts'
import {wracaPoNowej} from './wersja.ts'

const canvas = useTemplateRef('canvas')
const problem = shallowRef('')

onMounted(() => {
  try {
    const play = new Play(canvas.value!)
    if (import.meta.env.DEV || new URLSearchParams(location.search).has('graj')) Object.assign(window, {wykolejka: play.debug})
  } catch (error) {
    console.error(error)
    problem.value = tr('Ta przeglądarka nie umie narysować świata 3D. Spróbuj w Chrome, Edge albo Firefoksie.')
    return
  }
  wracaZLogowania()
  // Skrót dla testów i zdjęć: ?graj wchodzi od razu, bez ekranu startowego
  // Powrót z kasy też, bo przed zapłatą i tak się już grało.
  if (new URLSearchParams(location.search).has('graj') || wracaZKasy() || wracaPoNowej()) connect()
})
</script>

<template>
  <canvas ref="canvas" class="swiat" tabindex="-1"></canvas>
  <p v-if="problem" class="awaria" role="alert">{{ problem }}</p>
  <Start v-else-if="!ui.widac" @graj="connect" />
  <template v-else>
    <Interfejs />
    <PasekReklam v-if="reklama.gotowe && uslugi.adsenseGra" />
  </template>
  <Aktualizacja />
</template>

<style scoped>
.swiat {
  position: fixed;
  inset: 0;
  width: calc(100% - var(--reklama, 0px));
  height: 100%;
  outline: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.awaria {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 2rem;
  font:
    600 1.25rem/1.5 'Sofia Sans Variable',
    sans-serif;
  text-align: center;
  color: #f7f5ee;
  background: #14284b;
}
</style>
