<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {act, ui} from '../state.ts'
import StawkaTorow from './StawkaTorow.vue'

/** Kto może jeździć po moich torach. Obcy płacą za każde pole, więc domyślnie wjeżdża każdy. */
const ustaw = (on: boolean): void => void (ui.me?.closed !== on && act({t: 'tylko-moje', on}))
</script>

<template>
  <div>
    <h3>{{ tr('Kto jeździ po twoich torach?') }}</h3>
    <div class="wybor" role="group" :aria-label="tr('Kto jeździ po twoich torach?')">
      <button type="button" :aria-pressed="!ui.me?.closed" @click="ustaw(false)">{{ tr('Każdy, za opłatą') }}</button>
      <button type="button" :aria-pressed="ui.me?.closed" @click="ustaw(true)">{{ tr('Tylko moje pociągi') }}</button>
    </div>
    <StawkaTorow v-if="ui.me && !ui.me.closed" />
  </div>
</template>
