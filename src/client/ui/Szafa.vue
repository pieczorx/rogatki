<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {wearable} from '../../shared/catalog/rzeczy.ts'
import {type Garment, GARMENT_LIST, garment} from '../../shared/catalog/ubrania.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {type HumanLook, putOn, type Slot, takeOff, type Wear} from '../../shared/ludzie.ts'
import {profile} from '../profile.ts'
import type {Trick} from '../render/chars/moves.ts'
import {ui} from '../state.ts'
import Miniatura from './Miniatura.vue'
import {zapomnij} from './portrety.ts'

/** Szafa z tym, co się ma: zakładanie jest za darmo. Zdarzenie mówi, jak postać ma zareagować. */
const emit = defineEmits<{zmiana: [Trick]}>()

const TABS: readonly {id: string; nazwa: string; slots: readonly Slot[]; jak: Trick}[] = [
  {id: 'glowa', nazwa: tr('Głowa'), slots: ['glowa', 'oczy'], jak: 'czapka'},
  {id: 'gora', nazwa: tr('Góra'), slots: ['calosc', 'tors', 'wierzch'], jak: 'obrot'},
  {id: 'dol', nazwa: tr('Dół'), slots: ['nogi', 'stopy'], jak: 'podskok'},
  {id: 'dodatki', nazwa: tr('Dodatki'), slots: ['szyja', 'rece', 'plecy'], jak: 'okulary'}
]
const karta = ref('gora')
const tab = computed(() => TABS.find(t => t.id === karta.value)!)
const glowa = computed(() => karta.value === 'glowa')

const rzeczy = computed((): {g: Garment; look: HumanLook; ma: boolean}[] => {
  const szafa = ui.me?.wardrobe ?? []
  const {look} = profile
  const mam = [...new Set([...GARMENT_LIST.map(g => g.id), ...szafa, ...Object.values(look.wear)])]
  return mam.flatMap(id => {
    const g = garment(id)
    const ma = look.wear[g?.slot ?? 'glowa'] === id
    if (!g || !tab.value.slots.includes(g.slot) || !(ma || wearable(id, szafa))) return []
    return [{g, ma, look: {...look, wear: putOn(look.wear, g)}}]
  })
})

watch(karta, zapomnij, {flush: 'pre'})
onBeforeUnmount(zapomnij)

function ubierz(wear: Wear): void {
  profile.look = {...profile.look, wear}
  emit('zmiana', tab.value.jak)
}
</script>

<template>
  <div class="szafa">
    <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Co zmieniasz')">
      <button v-for="t in TABS" :key="t.id" type="button" role="tab" :aria-selected="karta === t.id" @click="karta = t.id">
        {{ t.nazwa }}
      </button>
    </nav>
    <ul :key="karta" class="przewijane">
      <li v-for="{g, look, ma} in rzeczy" :key="g.id">
        <button type="button" :aria-pressed="ma" @click="ubierz(ma ? takeOff(profile.look.wear, g.slot) : look.wear)">
          <span class="kadr"><Miniatura :look="look" :glowa="glowa" /></span>
          <span class="nazwa">{{ tr(g.name) }}</span>
        </button>
      </li>
    </ul>
    <p v-if="!rzeczy.length" class="cicho">{{ tr('Pusto. Ubrania wiszą w sklepach.') }}</p>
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
  grid-template-columns: repeat(auto-fill, minmax(98px, 1fr));
  align-content: start;
  gap: 10px 8px;
  min-height: 0;
  padding: 12px 2px;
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
}

li button[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow:
    inset 0 0 0 4px var(--zolty),
    0 4px 0 var(--zolty-c);
}

li button:focus-visible {
  outline: 4px solid var(--granat);
  outline-offset: -4px;
}

.kadr {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  background: #cfe4ea;
}

.nazwa {
  display: grid;
  flex: 1;
  place-items: center;
  min-height: 34px;
  padding: 3px 5px 5px;
}
</style>
