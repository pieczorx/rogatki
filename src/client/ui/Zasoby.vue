<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel, ui} from '../state.ts'
import Rzecz from './Rzecz.vue'
import {liczba} from './slowa.ts'
import {mojeTowary, nazwaTowaru, pokazSurowce} from './surowce.ts'
import {uklad} from './uklad.ts'

/** Drobnym drukiem pod pieniędzmi: co leży w składzie i magazynach oraz ile średnio wpada na minutę. Bez niczego nie ma go wcale. */
const towary = computed(mojeTowary)
const naMinute = computed(() => ui.me?.naMinute ?? 0)
/** Powyżej dziesięciu tysięcy liczą się tysiące, bo cyfry nie zmieściłyby się obok siebie */
const krotko = (n: number): string => (n < 10_000 ? liczba(n) : tr('{n} tys.', {n: Math.floor(n / 1000)}))
/** Ile towarów wejdzie w wiersz. Reszta czeka w panelu: pasek nie może być szerszy od kolumny. */
const widac = computed(() => {
  let miejsca = (uklad.ciasno ? 230 : 290) - (naMinute.value ? 58 + krotko(naMinute.value).length * 9 : 0)
  return towary.value.filter(t => (miejsca -= 38 + krotko(t.n).length * 9) >= 0)
})
const wiecej = computed(() => towary.value.length - widac.value.length)
const opis = computed(() =>
  tr('Twoje towary: {co}', {co: towary.value.map(t => `${nazwaTowaru(t.g)} ${liczba(t.n)}`).join(', ')})
)
</script>

<template>
  <div v-if="ui.me && (towary.length || naMinute)" class="zasoby szklo">
    <button v-if="towary.length" type="button" class="towary" :title="opis" :aria-label="opis" @click="pokazSurowce('magazyny')">
      <span v-for="t in widac" :key="t.g" class="towar"><Rzecz :towar="t.g" :wys="24" /> {{ krotko(t.n) }}</span>
      <span v-if="wiecej" class="wiecej">{{ widac.length ? `+${wiecej}` : tr('{n} {n|towar|towary|towarów}', {n: wiecej}) }}</span>
    </button>
    <button
      v-if="naMinute"
      type="button"
      class="minuta liczba"
      :title="tr('Średni zarobek na minutę. Pokaż, z czego')"
      @click="openPanel({kind: 'finanse'})"
    >
      {{ tr('+{n}/min', {n: krotko(naMinute)}) }}
    </button>
  </div>
</template>

<style scoped>
.zasoby {
  --faza: 9px;
  display: flex;
  width: max-content;
  max-width: 100%;
  margin-top: 5px;
}

button {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 12px;
  border: 0;
  background: none;
  color: #fff;
  font: 720 20px/1 var(--napis);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Pasek jest niski, a palec nie: pole dotyku wystaje poza niego */
button::after {
  position: absolute;
  inset: -4px 0 -6px;
  content: '';
}

button:hover {
  background: rgb(255 255 255 / 0.12);
}

.towar {
  display: flex;
  align-items: center;
  gap: 4px;
}

.wiecej {
  opacity: 0.8;
}

.towary + .minuta {
  box-shadow: inset 2px 0 0 rgb(255 255 255 / 0.22);
}

.minuta {
  color: #a9efb8;
}

.ciasno button {
  gap: 7px;
  height: 32px;
  padding: 0 9px;
  font-size: 18px;
}
</style>