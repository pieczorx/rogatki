<script setup lang="ts">
import type {StatekType} from '../../shared/catalog/statki.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {szerokoscStatku} from '../../shared/przejscie.ts'
import {airOf} from '../../shared/zegluga.ts'
import {glebokoOf, wysokoOf} from './slowa.ts'

/** Trzy liczby, od których zależy, gdzie statek wpłynie: ile wystaje nad wodę, jaki jest szeroki i ile ma pod wodą */
defineProps<{typ: StatekType}>()
</script>

<template>
  <span class="miary">
    <span :title="tr('Wysokość nad wodą, czyli tyle miejsca musi być pod mostem')">
      <i>{{ tr('wysokość') }}</i> {{ wysokoOf(airOf(typ)) }}
    </span>
    <span :title="tr('Szerokość: tyle wody musi być między podporami mostu')">
      <i>{{ tr('szerokość') }}</i> {{ say(szerokoscStatku(typ)) }}
    </span>
    <span :title="tr('Zanurzenie: płycej nie popłynie')">
      <i>{{ tr('zanurzenie') }}</i> {{ glebokoOf(typ.zanurzenie) }}
    </span>
  </span>
</template>

<style scoped>
.miary {
  display: flex;
  justify-content: center;
  gap: 5px;
}

.miary > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.9);
  color: var(--granat);
  font: 780 18px/1 var(--napis);
  white-space: nowrap;
}

i {
  color: var(--szary);
  font-weight: 620;
  font-style: normal;
}
</style>
