<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {CZEKA_NA_PELNY_MS, type Postoj} from '../../../shared/surowce.ts'
import {zegarem} from '../dostawy.ts'
import Rzecz from '../Rzecz.vue'
import {nazwaTowaru} from '../surowce.ts'

/** Co pociąg robi z towarem na jednym przystanku. Domyślnie sam wie, a każda zmiana zapisuje się od razu. */
const props = defineProps<{postoj: Postoj | undefined; towary: Goods[]; nazwa: string}>()
const emit = defineEmits<{ustaw: [postoj: Postoj | null]}>()

/** Wybrane, zanim padnie pierwszy towar: serwer nie zapisuje pustego „tylko te” inaczej niż „nic” */
const wybiera = ref(false)
type Tryb = 'sam' | 'wybrane' | 'nic'
const tryb = computed((): Tryb => {
  const {laduj} = props.postoj ?? {}
  return wybiera.value || laduj?.length ? 'wybrane' : laduj ? 'nic' : 'sam'
})
const TRYBY: readonly (readonly [Tryb, string])[] = [
  ['sam', tr('Co trzeba')],
  ['wybrane', tr('Tylko te')],
  ['nic', tr('Nic')]
]

function zapisz(zmiana: {laduj?: Goods[] | null; nieWyladowuj?: boolean; pelny?: boolean}): void {
  const {laduj = props.postoj?.laduj, nieWyladowuj = !!props.postoj?.nieWyladowuj, pelny = !!props.postoj?.pelny} = zmiana
  const nowy: Postoj = {...(laduj && {laduj}), ...(nieWyladowuj && {nieWyladowuj}), ...(pelny && {pelny})}
  emit('ustaw', Object.keys(nowy).length ? nowy : null)
}
function ustawTryb(t: Tryb): void {
  wybiera.value = t === 'wybrane'
  if (t !== 'wybrane') zapisz({laduj: t === 'nic' ? [] : null, ...(t === 'nic' && {pelny: false})})
}
function przelacz(g: Goods): void {
  const mam = props.postoj?.laduj ?? []
  const nowe = mam.includes(g) ? mam.filter(x => x !== g) : [...mam, g]
  // Odznaczony ostatni towar wraca do „sam wie”, bo „nic” ma własny przycisk
  zapisz({laduj: nowe.length ? nowe : null})
}
</script>

<template>
  <div class="postoj">
    <p class="co">{{ tr('Co tu ładuje') }}</p>
    <div class="wybor" role="group" :aria-label="tr('Co ładuje na przystanku {nazwa}', {nazwa})">
      <button v-for="[id, napis] in TRYBY" :key="id" type="button" :aria-pressed="tryb === id" @click="ustawTryb(id)">{{ napis }}</button>
    </div>
    <div v-if="tryb === 'wybrane'" class="towary" role="group" :aria-label="tr('Tylko te towary')">
      <button v-for="g in towary" :key="g" type="button" :aria-pressed="!!postoj?.laduj?.includes(g)" @click="przelacz(g)">
        <Rzecz :towar="g" :wys="30" /> {{ nazwaTowaru(g) }}
      </button>
    </div>
    <label class="przelacznik">
      <input type="checkbox" :checked="!postoj?.nieWyladowuj" @change="zapisz({nieWyladowuj: !postoj?.nieWyladowuj})" />
      {{ tr('Wyładowuje tutaj') }}
    </label>
    <label v-if="tryb !== 'nic'" class="przelacznik">
      <input type="checkbox" :checked="!!postoj?.pelny" @change="zapisz({pelny: !postoj?.pelny})" />
      <span>{{ tr('Czeka na pełne wagony') }} <small>{{ tr('najwyżej {ile}', {ile: zegarem(CZEKA_NA_PELNY_MS)}) }}</small></span>
    </label>
  </div>
</template>

<style scoped>
.postoj {
  display: grid;
  flex-basis: 100%;
  gap: 8px;
  margin: 0 0 10px 40px;
  padding: 11px 14px 9px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--papier-c);
}

.co {
  font: 700 19px/1 var(--napis);
}

.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.towary button {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 44px;
  padding: 4px 12px 4px 7px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  font: 680 19px/1 var(--napis);
}

.towary [aria-pressed='true'] {
  background: var(--granat);
  color: #fff;
}

.przelacznik {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font: 660 20px/1.05 var(--napis);
  cursor: var(--mysz-dlon);
}

.przelacznik input {
  flex: none;
  width: 26px;
  height: 26px;
  margin: 0;
  accent-color: var(--granat);
  cursor: var(--mysz-dlon);
}

small {
  color: var(--szary);
  font: 600 17px/1 var(--napis);
}
</style>
