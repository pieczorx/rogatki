<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {CoMam} from '../../shared/protocol.ts'
import {openPanel} from '../state.ts'
import Ikona from './Ikona.vue'
import {ileMam} from './ileMam.ts'

/** Tabliczka na rogu kafelka: ile tego mam. Prowadzi do listy, na której widać, gdzie to stoi. */
const props = defineProps<{co: CoMam; type: string}>()
const ile = computed(() => ileMam(props.co, props.type))
const opis = computed(() => {
  const [stoi, budowa] = ile.value
  return budowa ? tr('Masz {n}, w budowie {b}. Pokaż, gdzie.', {n: stoi, b: budowa}) : tr('Masz {n}. Pokaż, gdzie.', {n: stoi})
})
</script>

<template>
  <button v-if="ile[0] || ile[1]" type="button" class="mam" :aria-label="opis" :title="opis" @click="openPanel({kind: 'mam', co, type})">
    <span class="liczba">
      <template v-if="ile[0]"><small>{{ tr('masz') }}</small> {{ ile[0] }}</template>
      <i v-if="ile[1]"><Ikona znak="buduj" />{{ ile[1] }}</i>
    </span>
  </button>
</template>

<style scoped>
/* Palec trafia w cały róg, a widać tylko tabliczkę */
.mam {
  position: absolute;
  z-index: 1;
  top: 0;
  left: 0;
  display: grid;
  align-items: start;
  justify-items: start;
  min-width: 48px;
  min-height: 44px;
  padding: 6px;
  border: 0;
  background: none;
}

span {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  box-shadow: 0 2px 0 var(--granat-c);
  font: 800 20px/1 var(--napis);
  transition: translate 0.3s var(--sprezyna);
}

.mam:hover span {
  background: var(--granat-j);
  translate: 0 -1px;
}

small {
  font: 640 17px/1 var(--napis);
}

i {
  --ikona: 14px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--zolty);
  font-style: normal;
}
</style>
