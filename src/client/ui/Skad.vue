<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import type {Goods} from '../../shared/catalog/types.ts'
import {msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {pochodzenie} from '../../shared/pochodzenie.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {krainaObraz, morzeObraz, PRZY_ZLOZU} from './krainaObraz.ts'
import Model from './Model.vue'
import Obraz from './Obraz.vue'
import Rzecz from './Rzecz.vue'
import {nazwaTowaru} from './surowce.ts'
import {uklad} from './uklad.ts'

/** Metryczka towaru: obrazek miejsca, z którego jest, i parę zdań o tym, jak je poznać. Do krainy trzeba już trafić samemu. */
const props = defineProps<{towar: Goods; /** Na ciemnej karcie narzędzia */ ciemno?: boolean}>()

/** Deski są z drewna, a drewno z lasu: po łańcuchu chodzi się tutaj, bez zamykania karty */
const teraz = ref(props.towar)
watch(
  () => props.towar,
  g => (teraz.value = g)
)
const p = computed(() => pochodzenie(teraz.value))
const obraz = computed(() => {
  const {kraina, zloze} = p.value
  if (kraina) return {klucz: `kraina ${kraina}`, ksztalt: () => krainaObraz(kraina)}
  if (zloze === 'ropa') return {klucz: 'kraina morze', ksztalt: morzeObraz}
  return zloze ? {klucz: `zloze ${zloze}`, ksztalt: () => krainaObraz(PRZY_ZLOZU[zloze], zloze)} : null
})
const szer = computed(() => (uklad.ciasno || props.ciemno ? 128 : 172))
const wys = computed(() => (uklad.ciasno || props.ciemno ? 92 : 112))
const poziom = computed(() => {
  const b = p.value.budynek
  return b && b.level > (ui.me?.level ?? 1) ? say(msg('Postawisz od poziomu {n}.', {n: b.level})) : ''
})
</script>

<template>
  <article class="metryczka" :class="{ciemno}" :aria-label="tr('Skąd to jest: {co}', {co: nazwaTowaru(teraz)})">
    <span class="okno niebo">
      <Obraz v-if="obraz" :key="obraz.klucz" :klucz="obraz.klucz" :ksztalt="obraz.ksztalt" widok="skos" :szer="szer" :wys="wys" />
      <Model v-else-if="p.budynek" :key="p.budynek.id" :budynek="p.budynek.id" :szer="szer" :wys="wys" />
      <span class="probka"><Rzecz :towar="teraz" :wys="uklad.ciasno ? 38 : 50" /></span>
    </span>
    <div class="slowa">
      <h4>
        <button v-if="teraz !== towar" type="button" class="wroc" :aria-label="tr('Wróć')" @click="teraz = towar">
          <Ikona znak="wstecz" />
        </button>
        {{ nazwaTowaru(teraz) }}
      </h4>
      <p>{{ say(p.skad) }} {{ poziom }}</p>
      <ul v-if="p.potrzeba.length" class="potrzeba" :aria-label="tr('Z czego to powstaje')">
        <li v-for="g in p.potrzeba" :key="g">
          <button type="button" @click="teraz = g"><Rzecz :towar="g" :wys="26" /> {{ nazwaTowaru(g) }} <Ikona znak="dalej" /></button>
        </li>
      </ul>
    </div>
    <div class="slowa rady">
      <p v-if="p.poznasz"><Ikona znak="oko" /><span>{{ say(p.poznasz) }}</span></p>
      <p v-if="p.kraina"><Ikona znak="sklep" /><span>{{ say(p.kupisz) }}</span></p>
      <p><Ikona znak="towary" /><span>{{ say(p.zamowisz) }} {{ p.kraina ? '' : say(p.kupisz) }}</span></p>
    </div>
  </article>
</template>

<style scoped>
.metryczka {
  --tlo: #fff;
  --cien: var(--linia);
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 9px 12px;
  align-items: start;
  padding: 10px 14px 12px 10px;
  border-radius: 12px;
  corner-shape: bevel;
  background: var(--tlo);
  box-shadow: 0 3px 0 var(--cien);
  animation: rozloz 0.35s var(--sprezyna);
}

.ciemno {
  --tlo: rgb(255 255 255 / 0.1);
  --cien: transparent;
  pointer-events: auto;
}

@keyframes rozloz {
  from {
    opacity: 0;
    translate: 0 -6px;
  }
}

.okno {
  position: relative;
  display: grid;
  place-items: center;
  overflow: clip;
  border-radius: 9px;
  corner-shape: bevel;
}

/* Sam towar stoi w rogu, jak metka z ceną przy eksponacie */
.probka {
  position: absolute;
  right: 3px;
  bottom: 2px;
  filter: drop-shadow(0 2px 2px rgb(9 18 38 / 0.4));
}

.slowa {
  display: grid;
  gap: 5px;
  font-size: 16px;
  font-weight: 540;
  line-height: 1.27;
}

h4 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font: 780 24px/1 var(--napis);
}

.wroc {
  --ikona: 18px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 36px;
  margin: -6px 0;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--papier-c);
  color: var(--granat);
}

.rady {
  --ikona: 16px;
  grid-column: 1 / -1;
}

.rady p {
  display: flex;
  gap: 8px;
}

.rady .ikona {
  margin-top: 2px;
  color: var(--granat);
}

.ciemno .rady .ikona {
  color: var(--zolty-j);
}

.potrzeba {
  --ikona: 13px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.potrzeba button {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 4px 11px 3px 7px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--papier-c);
  color: var(--druk);
  font: 720 18px/1 var(--napis);
}

.potrzeba button:hover {
  background: var(--karton);
}

.ciasno .metryczka {
  gap: 9px;
  padding: 8px 10px 10px 8px;
}

.ciasno .slowa {
  font-size: 15px;
  line-height: 1.22;
}
</style>
