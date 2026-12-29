<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {jak, przelacz} from './jak.ts'
import type {Objasnienie} from './objasnienia.ts'

/** Mały przycisk „Jak to działa?” przy narzędziu i na tablicy panelu */
defineProps<{o: Objasnienie}>()
</script>

<template>
  <button
    type="button"
    class="pytajnik"
    :aria-label="tr('Jak to działa?')"
    :title="tr('Jak to działa?')"
    :aria-expanded="jak.otwarte === o.id"
    @click="przelacz(o)"
  >
    ?
  </button>
</template>
