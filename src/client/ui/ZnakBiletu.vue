<script setup lang="ts">
import type {Polka} from '../../shared/bilet.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {bezBiletu} from '../bilet.ts'
import Ikona from './Ikona.vue'

/** Żółty bilet w rogu kafla: ta rzecz jest na bilet miesięczny. Widzi go każdy, także ten, kto bilet ma. */
defineProps<{polka: Polka; id: string}>()
</script>

<template>
  <span class="znak-biletu" :class="{mam: !bezBiletu(polka, id)}" :title="tr('Z biletem miesięcznym')">
    <Ikona znak="bilet" :opis="tr('Z biletem miesięcznym')" />
  </span>
</template>

<style scoped>
.znak-biletu {
  --ikona: 34px;
  position: absolute;
  top: 1px;
  right: 5px;
  z-index: 1;
  display: grid;
  color: var(--zolty);
  rotate: -9deg;
  /* Obrys zostaje czytelny i na niebie, i na białym kartonie */
  filter: drop-shadow(0 0 1px var(--granat-c)) drop-shadow(0 0 1px var(--granat-c)) drop-shadow(0 2px 0 rgb(16 31 60 / 0.45));
  pointer-events: none;
}

.mam {
  --ikona: 24px;
}

/* Wybrana karta jest żółta tak samo jak bilet */
[aria-pressed='true'] > .znak-biletu {
  color: #fff;
}

.ciasno .znak-biletu {
  --ikona: 28px;
}

.ciasno .mam {
  --ikona: 22px;
}
</style>
