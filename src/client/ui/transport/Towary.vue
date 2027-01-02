<script setup lang="ts">
import {computed} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {nazwaTowaru} from '../surowce.ts'

/** Co wolno nosić. Null = sami wiedzą, i to starcza prawie każdemu, więc stoi pierwsze i jest włączone od początku. */
const {wybrane, mozliwe, sami} = defineProps<{wybrane: readonly Goods[] | null; mozliwe: readonly Goods[]; sami: string}>()
const emit = defineEmits<{zmien: [towary: Goods[] | null]}>()

/** Towar ustawiony dawniej zostaje na liście, choć dziś nikt by go tu nie nosił: inaczej nie dałoby się go odkliknąć */
const lista = computed(() => [...new Set([...mozliwe, ...(wybrane ?? [])])])

function kliknij(g: Goods): void {
  const teraz = wybrane ?? []
  const nowe = teraz.includes(g) ? teraz.filter(o => o !== g) : [...teraz, g]
  // Odkliknięty ostatni znaczy „wszystko jedno”, a nie „nic”
  emit('zmien', nowe.length ? nowe : null)
}
</script>

<template>
  <div class="towary" role="group" :aria-label="tr('Towary')">
    <button type="button" class="sami" :aria-pressed="wybrane === null" @click="emit('zmien', null)">
      <Ikona :znak="wybrane === null ? 'gotowe' : 'kolko'" /> <span>{{ sami }}</span>
    </button>
    <button v-for="g in lista" :key="g" type="button" :aria-pressed="wybrane?.includes(g) ?? false" @click="kliknij(g)">
      <Rzecz :towar="g" :wys="28" /> <span>{{ nazwaTowaru(g) }}</span> <Ikona v-if="wybrane?.includes(g)" znak="gotowe" />
    </button>
  </div>
</template>

<style scoped>
.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

button {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 4px 11px 4px 7px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: inset 0 0 0 2px var(--linia);
  font: 680 19px/1 var(--napis);
  text-align: left;
}

button:hover {
  box-shadow: inset 0 0 0 2px var(--granat);
}

.sami {
  --ikona: 17px;
  padding-left: 11px;
}

[aria-pressed='true'] {
  background: #dff1e5;
  box-shadow: inset 0 0 0 2px var(--zielen);
}

[aria-pressed='true'] .ikona {
  color: var(--zielen-c);
}

[aria-pressed='false'] .ikona {
  color: var(--szary);
}
</style>
