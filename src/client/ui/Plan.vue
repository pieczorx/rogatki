<script setup lang="ts">
import {computed} from 'vue'
import {TRACK_ERRORS, type TrackError} from '../../shared/rail.ts'
import {ui, useTool} from '../state.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import {opisNarzedzia} from './narzedzia.ts'
import {kwota, liczba, odmien} from './slowa.ts'

/** Narzędzie w ręku: co to jest, co teraz wskazać, ile to będzie kosztować i dlaczego się nie da */
const opis = computed(() => (ui.tool ? opisNarzedzia(ui.tool) : null))
const plan = computed(() => ui.plan)
const cena = computed(() => plan.value?.cost ?? opis.value?.cena ?? null)
const brakuje = computed(() => Math.max(0, (cena.value ?? 0) - (ui.me?.money ?? 0)))
const blad = computed(() => {
  const e = plan.value?.error
  return e ? (TRACK_ERRORS[e as TrackError] ?? e) : null
})
const sklad = computed(() => {
  const p = plan.value
  if (!p) return []
  return [
    {n: p.length, ikona: '', slowo: odmien(p.length, 'pole', 'pola', 'pól')},
    {n: p.bridges, ikona: 'most', slowo: odmien(p.bridges, 'pole mostu', 'pola mostu', 'pól mostu')},
    {n: p.tunnels, ikona: 'tunel', slowo: odmien(p.tunnels, 'pole tunelu', 'pola tunelu', 'pól tunelu')},
    {n: p.crossings, ikona: 'przejazd', slowo: odmien(p.crossings, 'przejazd', 'przejazdy', 'przejazdów')}
  ].filter(s => s.n > 0)
})
const tramwaj = computed(() => (ui.tool?.kind === 'tor' || ui.tool?.kind === 'stacja') && ui.tool.layer === 'tram')
</script>

<template>
  <section v-if="opis" class="plan plakat" aria-label="Narzędzie w ręku">
    <div class="co"><Ikona :znak="opis.ikona" /></div>
    <div class="tekst">
      <h3>{{ opis.nazwa }}</h3>
      <p v-if="blad" class="blad" role="status"><Ikona znak="zamknij" /> {{ blad }}</p>
      <p v-else>{{ opis.krok }}</p>
      <ul v-if="sklad.length && !blad">
        <li v-for="s in sklad" :key="s.slowo" class="liczba"><Ikona v-if="s.ikona" :znak="s.ikona" /> {{ liczba(s.n) }} {{ s.slowo }}</li>
      </ul>
      <div v-if="tramwaj" class="rodzaj" role="group" aria-label="Co stawiasz">
        <button type="button" :aria-pressed="ui.tool?.kind === 'tor'" @click="useTool({kind: 'tor', layer: 'tram'})">Tory</button>
        <button type="button" :aria-pressed="ui.tool?.kind === 'stacja'" @click="useTool({kind: 'stacja', layer: 'tram'})">
          Przystanek
        </button>
      </div>
    </div>
    <div v-if="cena" class="cena liczba" :class="{brak: brakuje}">
      {{ kwota(cena) }}
      <small v-if="brakuje">brakuje {{ liczba(brakuje) }}</small>
    </div>
    <button type="button" class="odloz" @click="useTool(null)">
      <Klawisz k="Esc" pad="kolko" />
      <span>Odłóż</span>
    </button>
  </section>
</template>

<style scoped>
.plan {
  display: flex;
  align-items: stretch;
  min-width: 470px;
  max-width: min(720px, 100vw - 24px);
  min-height: 72px;
  pointer-events: none;
}

.co {
  --ikona: 38px;
  display: grid;
  flex: none;
  place-items: center;
  width: 70px;
  background: var(--druk);
  color: var(--zolty);
}

.tekst {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding: 9px 14px;
}

h3 {
  font-size: 25px;
  line-height: 0.95;
}

p {
  font-size: 16px;
  font-weight: 500;
  line-height: 1.25;
}

.blad {
  --ikona: 13px;
  display: flex;
  align-items: center;
  align-self: start;
  gap: 7px;
  padding: 3px 9px;
  background: var(--czerwien-c);
  color: #fff;
  font-weight: 600;
}

ul {
  --ikona: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  font: 700 19px/1.1 var(--napis);
}

li {
  display: flex;
  align-items: center;
  gap: 5px;
}

.cena {
  display: grid;
  flex: none;
  align-content: center;
  justify-items: center;
  align-self: center;
  min-width: 88px;
  padding: 9px 12px 7px;
  border-radius: 3px;
  background: #fff6d8;
  font: 780 27px/1 var(--napis);
  box-shadow: 0 2px 0 rgb(26 26 31 / 0.4);
  white-space: nowrap;
}

.cena small {
  margin-top: 3px;
  color: var(--czerwien-c);
  font: 700 17px/1 var(--napis);
}

.odloz {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 74px;
  margin-left: 12px;
  border: 0;
  border-left: 2px dashed rgb(26 26 31 / 0.5);
  background: transparent;
  font: 700 19px/1 var(--napis);
}

.odloz:hover {
  background: rgb(26 26 31 / 0.1);
}

.rodzaj {
  display: flex;
  margin-top: 2px;
}

.rodzaj button {
  min-height: 44px;
  padding: 4px 14px;
  border: 2px solid var(--druk);
  background: transparent;
  font: 700 19px/1 var(--napis);
}

.rodzaj button + button {
  border-left: 0;
}

.rodzaj [aria-pressed='true'] {
  background: var(--druk);
  color: var(--zolty);
}

.ciasno .plan {
  flex-wrap: wrap;
  justify-content: flex-end;
  width: 262px;
  min-width: 0;
}

.ciasno .co {
  --ikona: 26px;
  width: 46px;
}

.ciasno .tekst {
  flex-basis: calc(100% - 46px);
  padding: 8px 10px;
}

.ciasno h3 {
  font-size: 22px;
}

.ciasno p {
  font-size: 15px;
}

.ciasno .cena {
  flex: 1;
  align-self: stretch;
  min-width: 0;
  margin: 2px 0 8px 8px;
  padding: 5px;
  font-size: 23px;
}

.ciasno .odloz {
  flex: 1;
  min-height: 48px;
  margin: 0;
  border: 0;
  font-size: 21px;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.lezy .plan {
  width: 330px;
}
</style>
