<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {celZa, obieg} from '../../shared/kursy.ts'
import type {TrainInfo} from '../../shared/protocol.ts'
import {act, ui} from '../state.ts'
import {world} from '../world.ts'
import {wsiadanie} from '../wsiadanie.ts'
import {getOff} from '../wysiadka.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import Odplywaj from './Odplywaj.vue'
import {dokad, mojeMiejsce, nazwaCelu} from './pamiec.ts'
import {liczba} from './slowa.ts'
import {uklad} from './uklad.ts'

/**
 * Tablica nad drzwiami: dokąd jedzie ten pojazd i gdzie teraz staje. Stuknięty przystanek to „wysiadam tam”:
 * gdy pojazd na nim stanie, pasażer wychodzi na peron sam.
 */
const teraz = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => teraz.value++, 400)))
onBeforeUnmount(() => clearInterval(zegar))

const kurs = computed((): TrainInfo | null => {
  const {me} = ui
  if (me?.riding != null) return world.trains.get(me.riding) ?? null
  // Statki w świecie nie są reaktywne, więc opis kursu odświeża zegar
  void teraz.value
  return me?.statek == null ? null : (world.statki.get(me.statek)?.info.kurs ?? null)
})
const stoi = computed(() => kurs.value?.status === 'stacja')

/** Przystanek, na którym pojazd właśnie stoi: kurs wskazuje już następny */
const tu = computed(() => {
  const k = kurs.value
  return k && stoi.value && k.stops.length > 1 ? k.stops[celZa(k, -1).next]! : null
})

/** Tyle przystanków mieści się w jednym wierszu; dalsze i tak zdążą się pokazać */
const ILE = 5
const przystanki = computed(() => {
  const k = kurs.value
  if (!k || k.stops.length < 2) return []
  const n = Math.min(uklad.ciasno ? 3 : ILE, obieg(k.stops.length, k.tryb).length)
  const ids = Array.from({length: n}, (_, i) => k.stops[celZa(k, i).next]!)
  // Na tym, na którym się stoi, wysiada się od razu dużym przyciskiem
  const lista = [...new Set(ids)].filter(id => id !== tu.value)
  // Wybrany przystanek zostaje na tablicy, choćby był daleko
  const {cel} = wsiadanie
  if (cel !== null && k.stops.includes(cel) && !lista.includes(cel)) lista.splice(-1, 1, cel)
  return lista
})
const daleko = computed(() => {
  void teraz.value
  const cel = przystanki.value[0]
  const at = cel === undefined ? undefined : dokad(cel)
  if (!at || stoi.value) return ''
  const {x, y} = mojeMiejsce()
  const far = Math.hypot(at.x + 0.5 - x, at.y + 0.5 - y)
  return far >= 100 ? `${liczba(Math.round(far / 10) / 10)} km` : `${liczba(Math.round(far) * 10)} m`
})

async function wybierz(id: number): Promise<void> {
  const cel = wsiadanie.cel === id ? null : id
  if (await act({t: 'wysiade', station: cel})) wsiadanie.cel = cel
}
</script>

<template>
  <section v-if="kurs" class="pasazer tablica" :aria-label="tr('Tablica w pojeździe')">
    <p class="gdzie" role="status">
      <Ikona :znak="stoi ? 'stacja' : 'dalej'" />
      <b v-if="tu !== null">{{ nazwaCelu(tu) }}</b>
      <b v-else-if="przystanki.length">{{ nazwaCelu(przystanki[0]!) }}</b>
      <b v-else>{{ tr(kurs.name) }}</b>
      <span v-if="daleko" class="liczba">{{ daleko }}</span>
    </p>
    <div v-if="przystanki.length" class="trasa" role="group" :aria-label="tr('Gdzie wysiadasz?')">
      <span class="pytanie">{{ wsiadanie.cel === null ? tr('Gdzie wysiadasz?') : tr('Wysiadasz na:') }}</span>
      <button
        v-for="id in przystanki"
        :key="id"
        type="button"
        class="przystanek sciete"
        :aria-pressed="wsiadanie.cel === id"
        :title="wsiadanie.cel === id ? tr('Jadę dalej') : tr('Wysiadam na przystanku {nazwa}', {nazwa: nazwaCelu(id)})"
        @click="wybierz(id)"
      >
        <Ikona v-if="wsiadanie.cel === id" znak="wysiadz" /> <span>{{ nazwaCelu(id) }}</span>
      </button>
    </div>
    <Odplywaj v-if="ui.me?.statek != null" :key="ui.me.statek" class="odbijaj" :statek="ui.me.statek" :kurs="kurs" />
    <button type="button" class="guzik wyjscie" data-krok="wysiadz" :class="{teraz: stoi}" @click="getOff()">
      <Ikona znak="wysiadz" /> {{ stoi ? tr('Wysiądź tutaj') : tr('Wysiądź') }} <Klawisz k="X" pad="△" />
    </button>
  </section>
</template>

<style scoped>
.pasazer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px 16px;
  max-width: 100%;
  padding: 12px 15px 11px 17px;
  pointer-events: auto;
}

.gdzie {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--zolty);
  font: 760 24px/1.05 var(--napis);
}

.gdzie b {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gdzie .liczba {
  flex: none;
  color: #d5e0f2;
  font-size: 19px;
  font-weight: 650;
}

.trasa {
  display: flex;
  grid-column: 1 / -1;
  grid-row: 2;
  align-items: center;
  gap: 7px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.pytanie {
  flex: none;
  margin-right: 4px;
  color: #d5e0f2;
  font: 650 18px/1 var(--napis);
}

.przystanek {
  --faza: 7px;
  --ikona: 16px;
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 6px;
  min-width: 64px;
  max-width: 190px;
  min-height: 38px;
  padding: 4px 11px;
  border: 0;
  background: rgb(255 255 255 / 0.13);
  color: #fff;
  font: 700 18px/1.05 var(--napis);
}

.przystanek span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.przystanek:hover {
  background: rgb(255 255 255 / 0.24);
}

.przystanek[aria-pressed='true'] {
  flex-shrink: 0;
  background: var(--zolty);
  color: var(--druk);
}

.wyjscie {
  grid-column: 2;
  grid-row: 1;
}

.pasazer:has(.odbijaj) {
  grid-template-columns: minmax(0, 1fr) auto auto;
  column-gap: 10px;
}

.odbijaj {
  grid-column: 2;
  grid-row: 1;
}

.odbijaj + .wyjscie {
  grid-column: 3;
}

/* Wąski ekran nie mieści trzech rzeczy obok siebie, więc prośba do kapitana staje pod spodem, na całą szerokość */
.ciasno .pasazer:has(.odbijaj) {
  grid-template-columns: minmax(0, 1fr) auto;
}

.ciasno .odbijaj {
  grid-column: 1 / -1;
  grid-row: 3;
}

.ciasno .odbijaj + .wyjscie {
  grid-column: 2;
}

.wyjscie.teraz {
  --lico: var(--zolty);
  --bok: var(--zolty-c);
  color: var(--druk);
}

.ciasno .pasazer {
  max-width: calc(100vw - 24px);
  padding-inline: 13px 11px;
}

.ciasno .pytanie {
  display: none;
}

.ciasno .przystanek {
  flex-shrink: 1;
  min-height: 44px;
  max-width: 150px;
  text-align: left;
}

/* Sąsiednie przystanki różnią się często samą końcówką nazwy, więc zamiast ją uciąć, nazwa schodzi do drugiego wiersza */
.ciasno .przystanek span {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 16.5px;
  white-space: normal;
}
</style>
