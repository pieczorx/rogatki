<script setup lang="ts">
import {act, ui} from '../state.ts'

/** Kto może jeździć po moich torach. Obcy płacą za każde pole, więc domyślnie wjeżdża każdy. */
const ustaw = (on: boolean): void => void (ui.me?.closed !== on && act({t: 'tylko-moje', on}))
</script>

<template>
  <div>
    <h3>Kto jeździ po twoich torach?</h3>
    <div class="wybor" role="group" aria-label="Kto jeździ po twoich torach">
      <button type="button" :aria-pressed="!ui.me?.closed" @click="ustaw(false)">Każdy, za opłatą</button>
      <button type="button" :aria-pressed="ui.me?.closed" @click="ustaw(true)">Tylko moje pociągi</button>
    </div>
  </div>
</template>
