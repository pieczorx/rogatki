<script setup lang="ts">
import {ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import Rzecz from './Rzecz.vue'
import type {Grupa} from './wagony.ts'
import {przewijanyWBok} from './wBok.ts'

/** Pasek półek sklepu, przewijany w bok. Bez `wszystko` zawsze któraś jest wybrana. */
defineProps<{grupy: readonly Grupa[]; opis: string; wszystko?: boolean}>()
const wybrana = defineModel<string | null>({required: true})
const pasek = ref<HTMLElement>()
przewijanyWBok(pasek)
</script>

<template>
  <div ref="pasek" class="grupy" role="group" :aria-label="opis">
    <button v-if="wszystko" type="button" :aria-pressed="wybrana === null" @click="wybrana = null">{{ tr('Wszystko') }}</button>
    <button v-for="g in grupy" :key="g.id" type="button" :aria-pressed="wybrana === g.id" @click="wybrana = g.id">
      <Rzecz v-if="g.towar" :towar="g.towar" :wys="24" /> {{ g.nazwa }}
    </button>
  </div>
</template>

<style scoped>
.grupy {
  display: flex;
  flex: none;
  gap: 2px 16px;
  overflow-x: auto;
  padding: 0 16px;
  box-shadow: inset 0 -2px 0 var(--papier-c);
  scrollbar-width: none;
}

.grupy button {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 0;
  border-bottom: 4px solid transparent;
  background: transparent;
  color: var(--szary);
  font: 700 19px/1 var(--napis);
}

.grupy button:hover {
  color: var(--druk);
}

.grupy button:focus-visible {
  outline-offset: -4px;
}

.grupy [aria-pressed='true'] {
  border-bottom-color: var(--czerwien);
  color: var(--druk);
}
</style>
