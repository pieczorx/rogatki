<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {nawiguj} from '../podroz.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {mojeMiejsce} from './pamiec.ts'
import {prowadzi} from './prowadzi.ts'
import {kat, odleglosc} from './slowa.ts'

/** Pasek po „Prowadź”: dokąd, jak daleko i w którą stronę, także wtedy, gdy żółtej strzałki przy nogach nie ma */
const tyk = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => tyk.value++, 250)))
onBeforeUnmount(() => clearInterval(zegar))

const teraz = computed(() => {
  void tyk.value
  const p = prowadzi()
  if (!p) return null
  const {x, y} = mojeMiejsce()
  return {
    ...p,
    obrot: kat(p.at.x - x, p.at.y - y) + (ui.heading * 180) / Math.PI,
    far: odleglosc(Math.hypot(p.at.x - x, p.at.y - y))
  }
})
</script>

<template>
  <section v-if="teraz" class="prowadzi szklo" :aria-label="tr('Dokąd prowadzi strzałka')">
    <i class="igla"><Ikona znak="strzalka" :style="{rotate: `${teraz.obrot}deg`}" /></i>
    <span class="co">
      <strong>{{ teraz.nazwa }} <b class="liczba">{{ teraz.far }}</b></strong>
      <small role="status">{{ teraz.jak }}</small>
    </span>
    <button
      type="button"
      :aria-label="tr('Poprowadź drogą, krok po kroku')"
      :title="tr('Poprowadź drogą, krok po kroku')"
      @click="nawiguj(teraz.at.x, teraz.at.y, teraz.nazwa, teraz.rozmiar)"
    >
      <Ikona znak="mapa" />
    </button>
    <button type="button" :aria-label="tr('Zwiń strzałkę')" :title="tr('Zwiń strzałkę')" @click="teraz.koniec()">
      <Ikona znak="zamknij" />
    </button>
  </section>
</template>

<style scoped>
.prowadzi {
  --faza: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 316px;
  margin-top: 8px;
  padding: 8px 4px 8px 10px;
}

.igla {
  --ikona: 24px;
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--zolty);
  color: #1a2c4d;
}

.co {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

strong {
  font: 740 20px/1.05 var(--napis);
  overflow-wrap: anywhere;
}

strong b {
  margin-left: 2px;
  color: var(--zolty);
  font-weight: 800;
  white-space: nowrap;
}

small {
  font: 650 17px/1 var(--napis);
  opacity: 0.85;
}

button {
  --ikona: 20px;
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  opacity: 0.85;
}

button:hover {
  opacity: 1;
}

.ciasno .prowadzi {
  width: 100%;
  max-width: 300px;
  margin-top: 6px;
  padding: 6px 2px 6px 8px;
}

.ciasno .igla {
  --ikona: 19px;
  width: 30px;
  height: 30px;
}

.ciasno strong {
  font-size: 18px;
}
</style>
