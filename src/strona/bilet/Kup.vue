<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC_BILETU} from '../tresc/bilet.ts'

/** Prosto do panelu biletu w grze. Gdy serwer jeszcze nie sprzedaje, napis zmieniają style, a przycisk po prostu prowadzi do gry. */
defineProps<{maly?: boolean}>()
const {lang, href} = useHere()
const t = TRESC_BILETU[lang]
</script>

<template>
  <a class="guzik kup" :class="maly ? 'duzy' : 'wielki-guzik'" :href="`${href('gra')}?panel=bilet`">
    <span class="otwarte">{{ t.kup }}</span>
    <span class="zamkniete">{{ t.kupNiedlugo }}</span>
  </a>
</template>
