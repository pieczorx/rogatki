<script setup lang="ts">
import {computed} from 'vue'
import {GOODS} from '../../shared/catalog/types.ts'
import {say} from '../../shared/i18n/tlumacz.ts'
import {TRACK_ERRORS, type TrackError} from '../../shared/rail.ts'
import {actions, turnable, ui, useTool} from '../state.ts'
import type {NazwaBryly} from './bryly.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import {opisNarzedzia} from './narzedzia.ts'
import {kwota, liczba, odmien} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Narzędzie w ręku: co to jest, co teraz wskazać, ile to będzie kosztować i dlaczego się nie da */
const opis = computed(() => (ui.tool ? opisNarzedzia(ui.tool) : null))
const plan = computed(() => ui.plan)
const cena = computed(() => plan.value?.cost ?? opis.value?.cena ?? null)
const brakuje = computed(() => Math.max(0, (cena.value ?? 0) - (ui.me?.money ?? 0)))
const blad = computed(() => {
  const e = plan.value?.error
  return e ? say(TRACK_ERRORS[e as TrackError] ?? e) : null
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
const figurka = computed((): NazwaBryly => opis.value?.ikona as NazwaBryly)
/** Ziemia jest w cenie, więc trzeba powiedzieć, ile z niej to sama ziemia */
const ziemia = computed(() => {
  const l = plan.value?.land
  if (!l?.cost || ui.tool?.kind === 'dzialka') return null
  return `w tym ziemia ${kwota(l.cost)}, ${odmien(l.plots, 'jedna działka', `${l.plots} działki`, `${l.plots} działek`)}`
})
const braki = computed(() => (plan.value?.lack ?? []).map(l => ({...l, ...GOODS[l.goods]})))
</script>

<template>
  <section v-if="opis" class="plan szklo" :class="{zle: blad}" aria-label="Narzędzie w ręku">
    <Bryla class="co" :znak="figurka" :wys="uklad.ciasno ? 50 : 72" />
    <div class="tekst">
      <h3>{{ opis.nazwa }}</h3>
      <p v-if="blad" class="blad" role="status"><Ikona znak="zamknij" /> {{ blad }}</p>
      <p v-else-if="!(ziemia && uklad.ciasno)">{{ opis.krok }}</p>
      <p v-if="ziemia && !blad" class="ziemia">{{ ziemia }}</p>
      <ul v-if="braki.length" class="braki">
        <li v-for="b in braki" :key="b.goods" class="liczba"><i :style="{background: b.color}" /> {{ b.name }} {{ liczba(b.n) }}</li>
      </ul>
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
    <div v-if="cena" class="cena liczba sciete" :class="{brak: brakuje}">
      {{ kwota(cena) }}
      <small v-if="brakuje">brakuje {{ liczba(brakuje) }}</small>
    </div>
    <button
      v-if="turnable(ui.tool)"
      type="button"
      class="odloz"
      aria-label="Obróć to, co stawiasz"
      title="Obróć"
      @click="actions.turnTool()"
    >
      <Ikona znak="zawroc" />
      <Klawisz k="R" pad="R3" />
    </button>
    <button type="button" class="odloz" aria-label="Odłóż narzędzie" title="Odłóż" @click="useTool(null)">
      <Ikona znak="zamknij" />
      <Klawisz k="Esc" pad="kolko" />
    </button>
  </section>
</template>

<style scoped>
.plan {
  --faza: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: min(680px, 100vw - 24px);
  min-height: 68px;
  padding: 7px 8px 7px 14px;
  pointer-events: none;
  animation: wejdz 0.45s var(--sprezyna);
}

@keyframes wejdz {
  from {
    opacity: 0;
    translate: 0 20px;
  }
}

/* Figurka jest większa niż płytka i wychyla się do góry */
.co {
  margin: -22px 0 -2px;
  filter: drop-shadow(0 4px 3px rgb(9 18 38 / 0.45));
}

.tekst {
  display: grid;
  flex: 1;
  gap: 3px;
  min-width: 170px;
}

h3 {
  font-size: 25px;
  line-height: 0.95;
}

p {
  font-size: 16px;
  font-weight: 480;
  line-height: 1.25;
}

.blad {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #ffb3a4;
  font-weight: 620;
}

.zle .co {
  filter: grayscale(0.7) drop-shadow(0 4px 3px rgb(9 18 38 / 0.45));
}

ul {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  color: var(--zolty-j);
  font: 720 19px/1.1 var(--napis);
}

.ziemia {
  color: var(--zolty-j);
}

.braki {
  color: #ffb3a4;
}

.braki i {
  width: 14px;
  height: 14px;
  border: 1.5px solid #fff;
}

li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cena {
  --faza: 7px;
  display: grid;
  flex: none;
  justify-items: center;
  min-width: 84px;
  padding: 9px 13px 7px;
  background: var(--karton);
  color: var(--druk);
  box-shadow: 0 3px 0 var(--karton-c);
  font: 800 27px/1 var(--napis);
  white-space: nowrap;
}

.cena.brak {
  background: #f6d2c8;
  box-shadow: 0 3px 0 #b8705f;
}

.cena small {
  margin-top: 3px;
  color: var(--czerwien-c);
  font: 720 17px/1 var(--napis);
}

.odloz {
  --ikona: 18px;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 46px;
  min-height: 52px;
  padding: 0 6px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: none;
  color: #fff;
}

.odloz:hover {
  background: rgb(255 255 255 / 0.15);
}

.rodzaj {
  display: flex;
  gap: 5px;
  margin-top: 3px;
}

.rodzaj button {
  min-height: 44px;
  padding: 4px 14px;
  border: 0;
  border-radius: 7px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.16);
  color: #fff;
  font: 720 19px/1 var(--napis);
}

.rodzaj [aria-pressed='true'] {
  background: var(--zolty);
  color: var(--druk);
}

.ciasno .plan {
  flex-wrap: wrap;
  gap: 4px 8px;
  width: 284px;
  padding: 7px 6px 7px 10px;
}

.ciasno .co {
  margin: -14px 0 0;
}

.ciasno .tekst {
  flex: 1 1 100px;
  min-width: 0;
}

.ciasno h3 {
  font-size: 22px;
}

.ciasno p {
  font-size: 15px;
}

.ciasno .cena {
  order: 1;
  flex: 1 0 100%;
  grid-auto-flow: column;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  min-height: 42px;
  align-items: center;
  font-size: 23px;
}

.ciasno .cena small {
  margin: 0;
}

.ciasno .odloz {
  align-self: flex-start;
  min-height: 46px;
}

.lezy .plan {
  width: 330px;
}
</style>
