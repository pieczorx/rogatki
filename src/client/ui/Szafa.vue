<script setup lang="ts">
import {computed, ref} from 'vue'
import {ANIMAL_IDS, ANIMALS, FUR_COUNT, GLASSES, HATS, type Look, OUTFITS} from '../../shared/characters.ts'
import {profile, randomLook} from '../profile.ts'
import Ikona from './Ikona.vue'
import Postac from './Postac.vue'

/** Szafa z przebraniami: ta sama na starcie i w grze */
const emit = defineEmits<{zmiana: []}>()

type Tab = 'animal' | 'fur' | 'hat' | 'glasses' | 'outfit'
const TABS: readonly (readonly [Tab, string])[] = [
  ['animal', 'Zwierzę'],
  ['fur', 'Futro'],
  ['hat', 'Czapka'],
  ['glasses', 'Okulary'],
  ['outfit', 'Ubranie']
]
const tab = ref<Tab>('animal')

const wybory = computed((): {id: string | number; nazwa: string; look: Look}[] => {
  const {look} = profile
  const z = (lista: Record<string, string>, pole: 'hat' | 'glasses' | 'outfit') =>
    Object.entries(lista).map(([id, nazwa]) => ({id, nazwa, look: {...look, [pole]: id} as Look}))
  switch (tab.value) {
    case 'animal':
      return ANIMAL_IDS.map(id => ({id, nazwa: ANIMALS[id].name, look: {...look, animal: id}}))
    case 'fur':
      return Array.from({length: FUR_COUNT}, (_, id) => ({id, nazwa: `Futro ${id + 1}`, look: {...look, fur: id}}))
    case 'hat':
      return z(HATS, 'hat')
    case 'glasses':
      return z(GLASSES, 'glasses')
    default:
      return z(OUTFITS, 'outfit')
  }
})

function ubierz(look: Look): void {
  profile.look = {...look}
  emit('zmiana')
}
</script>

<template>
  <div class="szafa">
    <nav class="zakladki" data-zakladki role="tablist" aria-label="Co zmieniasz">
      <button v-for="[id, nazwa] in TABS" :key="id" type="button" role="tab" :aria-selected="tab === id" @click="tab = id">
        {{ nazwa }}
      </button>
    </nav>
    <ul class="przewijane" :class="{malo: wybory.length <= 6}">
      <li v-for="w in wybory" :key="`${tab}-${w.id}`">
        <button
          type="button"
          :aria-pressed="profile.look[tab] === w.id"
          :data-start="profile.look[tab] === w.id || undefined"
          :aria-label="w.nazwa"
          @click="ubierz(w.look)"
        >
          <span class="kadr" :class="{caly: tab === 'outfit'}"><Postac :look="w.look" :portret="tab !== 'outfit'" /></span>
          <span v-if="tab !== 'fur'" class="nazwa">{{ w.nazwa }}</span>
        </button>
      </li>
    </ul>
    <button type="button" class="guzik losuj" @click="ubierz(randomLook())"><Ikona znak="kostka" /> Losuj całość</button>
  </div>
</template>

<style scoped>
.szafa {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.zakladki {
  flex: none;
}

ul {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  align-content: start;
  gap: 4px;
  min-height: 0;
  padding: 10px 0;
}

li button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 100%;
  height: 100%;
  padding: 8px 6px;
  border: 0;
  border-bottom: 4px solid transparent;
  background: transparent;
  font: 650 17px/1.05 var(--napis);
  text-align: center;
  text-wrap: balance;
}

li button:hover {
  background: #ece8da;
}

li button[aria-pressed='true'] {
  border-bottom-color: var(--druk);
  background: var(--zolty);
}

li button:focus-visible {
  outline-offset: -4px;
}

.kadr {
  display: block;
  width: 100%;
  height: 86px;
}

.kadr.caly {
  height: 112px;
}

/* Sześć zwierząt ma wypełnić szafę na dużym ekranie, a nie stać w rogu */
:global(.start:not(.ciasno) .szafa .malo) {
  grid-template-columns: repeat(2, 1fr);
  grid-auto-rows: minmax(120px, 210px);
}

:global(.start:not(.ciasno) .szafa .malo .kadr) {
  flex: 1;
  min-height: 0;
}

:global(.start:not(.ciasno) .szafa .malo button) {
  font-size: 22px;
}

:global(.start.lezy .szafa ul) {
  padding: 6px 0;
}

:global(.start.lezy .szafa .kadr:not(.caly)) {
  height: 74px;
}

.losuj {
  flex: none;
  align-self: start;
  margin-top: 8px;
}
</style>
