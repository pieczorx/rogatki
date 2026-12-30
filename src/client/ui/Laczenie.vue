<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {tory} from '../state.ts'
import Klawisz from './Klawisz.vue'

/** Tor łączy się z leżącym tam, gdzie gracz go wskaże. Kto prowadzi linię tuż obok innej, ten może to całkiem wyłączyć. */
</script>

<template>
  <button
    type="button"
    class="drugi"
    :aria-pressed="tory.laczy"
    :title="tr('Połączenie powstaje tylko tam, gdzie wskażesz tor. Wyłącz, gdy prowadzisz nową linię tuż obok starej.')"
    @click="tory.laczy = !tory.laczy"
  >
    {{ tr('Łącz z torami') }}
    <Klawisz k="N" />
  </button>
</template>
