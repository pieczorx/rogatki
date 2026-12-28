<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {ITEMS, wearable} from '../../shared/catalog/rzeczy.ts'
import {ANIMAL_IDS, ANIMALS, FUR_COUNT, GLASSES, HATS, type Look, OUTFITS} from '../../shared/characters.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {profile, randomLook} from '../profile.ts'
import type {Trick} from '../render/chars/moves.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Miniatura from './Miniatura.vue'
import {zapomnij} from './portrety.ts'

/** Szafa z przebraniami: ta sama na starcie i w grze. Zdarzenie mówi, jak postać ma zareagować. */
const emit = defineEmits<{zmiana: [Trick]}>()

type Tab = 'animal' | 'fur' | 'hat' | 'glasses' | 'outfit'
const TABS: readonly (readonly [Tab, string, Trick])[] = [
  ['animal', tr('Zwierzę'), 'podskok'],
  ['fur', tr('Futro'), 'podskok'],
  ['hat', tr('Czapka'), 'czapka'],
  ['glasses', tr('Okulary'), 'okulary'],
  ['outfit', tr('Ubranie'), 'obrot']
]
const tab = ref<Tab>('animal')
/** Zwierzę i ubranie to cała sylwetka, reszta mieści się na głowie */
const glowa = computed(() => tab.value !== 'animal' && tab.value !== 'outfit')

/** Reszta wisi w sklepach: tu jest tylko to, co darmowe, kupione albo już na grzbiecie */
const szafa = computed(() => ui.me?.wardrobe ?? [])
const doKupienia = computed(() => {
  const wisi = tab.value === 'hat' || tab.value === 'glasses' || tab.value === 'outfit' ? `${tab.value}:` : null
  return wisi ? [...ITEMS.keys()].filter(id => id.startsWith(wisi) && !szafa.value.includes(id)).length : 0
})

const wybory = computed((): {id: string | number; nazwa: string; look: Look}[] => {
  const {look} = profile
  const z = (lista: Record<string, string>, pole: 'hat' | 'glasses' | 'outfit') =>
    Object.entries(lista)
      .filter(([id]) => look[pole] === id || wearable(`${pole}:${id}`, szafa.value))
      .map(([id, nazwa]) => ({id, nazwa: tr(nazwa), look: {...look, [pole]: id} as Look}))
  switch (tab.value) {
    case 'animal':
      return ANIMAL_IDS.map(id => ({id, nazwa: tr(ANIMALS[id].name), look: {...look, animal: id}}))
    case 'fur':
      return Array.from({length: FUR_COUNT}, (_, id) => ({id, nazwa: tr('Futro {n}', {n: id + 1}), look: {...look, fur: id}}))
    case 'hat':
      return z(HATS, 'hat')
    case 'glasses':
      return z(GLASSES, 'glasses')
    default:
      return z(OUTFITS, 'outfit')
  }
})

watch(tab, zapomnij, {flush: 'pre'})
onBeforeUnmount(zapomnij)

function ubierz(look: Look, jak: Trick): void {
  profile.look = {...look}
  emit('zmiana', jak)
}
</script>

<template>
  <div class="szafa">
    <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Co zmieniasz')">
      <button v-for="[id, nazwa] in TABS" :key="id" type="button" role="tab" :aria-selected="tab === id" @click="tab = id">
        {{ nazwa }}
      </button>
    </nav>
    <ul :key="tab" class="przewijane" :class="{glowy: glowa, duze: tab === 'fur'}">
      <li v-for="w in wybory" :key="w.id">
        <button
          type="button"
          :aria-pressed="profile.look[tab] === w.id"
          :data-start="profile.look[tab] === w.id || undefined"
          :aria-label="w.nazwa"
          @click="ubierz(w.look, TABS.find(t => t[0] === tab)![2])"
        >
          <span class="kadr"><Miniatura :look="w.look" :glowa="glowa" /></span>
          <span v-if="tab !== 'fur'" class="nazwa">{{ w.nazwa }}</span>
        </button>
      </li>
    </ul>
    <div class="dol">
      <button type="button" class="guzik losuj" @click="ubierz(randomLook(false, szafa), 'taniec')">
        <Ikona znak="kostka" /> <span>{{ tr('Losuj całość') }}</span>
      </button>
      <p v-if="doKupienia" class="cicho"><Ikona znak="sklep" /> {{ tr('Jeszcze {n} wisi w sklepach', {n: doKupienia}) }}</p>
    </div>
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
  padding-inline: 6px;
  border-radius: 12px;
  corner-shape: bevel;
}

ul {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));
  align-content: start;
  gap: 10px 8px;
  min-height: 0;
  padding: 12px 2px;
}

ul.duze {
  grid-template-columns: repeat(3, 1fr);
}

li button {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 0;
  overflow: clip;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 680 17px/1 var(--napis);
  text-align: center;
  text-wrap: balance;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

li button:hover {
  translate: 0 -2px;
}

li button:active {
  translate: 0 2px;
  box-shadow: 0 1px 0 var(--linia);
  transition-duration: 0.05s;
}

li button[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow:
    inset 0 0 0 4px var(--zolty),
    0 4px 0 var(--zolty-c);
}

/* Żółty kafelek jest już wybrany, więc fokus musi mieć inny kolor */
li button:focus-visible {
  outline: 4px solid var(--granat);
  outline-offset: -4px;
}

.kadr {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  background: #cfe4ea;
}

[aria-pressed='true'] .kadr {
  scale: 0.9;
  border-radius: 6px;
}

.glowy .kadr {
  aspect-ratio: 1;
}

.nazwa {
  display: grid;
  flex: 1;
  place-items: center;
  min-height: 34px;
  padding: 3px 5px 5px;
}

.ciasno ul:not(.duze) {
  grid-template-columns: repeat(auto-fill, minmax(82px, 1fr));
}

.dol {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
  margin-top: 8px;
}

.dol p {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
