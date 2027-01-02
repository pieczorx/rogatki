<script setup lang="ts">
import {computed, onBeforeUnmount, ref, useTemplateRef, watch} from 'vue'
import {W_ROZDZIALE} from '../../../shared/cele/rozdzialy.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ui} from '../../state.ts'
import Bryla from '../Bryla.vue'
import {brylaCelu} from '../cele.ts'
import Ikona from '../Ikona.vue'
import {sypnijZ} from '../konfetti.ts'
import {uklad} from '../uklad.ts'
import {krotko, naCzas, opisz, tydzien, useTeraz, type Wiersz, wReku, zostalo} from './dalej.ts'
import Pasek from './Pasek.vue'

/**
 * Karta po głównej liście: trzy cele po jednym wierszu, a pod nimi rozdział i tydzień całego serwera.
 * Zrobiony cel zostaje chwilę na swoim miejscu jako żółta płytka, zanim wejdzie następny.
 */
const SCHNIE_MS = 3200
const karta = useTemplateRef('karta')
const gotowe = ref<Wiersz[]>([])
let budzik = 0

watch(
  () => ui.me?.cele,
  (c, old) => {
    if (!c || !old || c.ile <= old.ile) return
    const nowe = new Set(c.teraz.map(x => `${x.id}:${x.ile}`))
    gotowe.value = old.teraz.filter(x => !nowe.has(`${x.id}:${x.ile}`)).map(x => ({...opisz(x), ile: x.ile}))
    clearTimeout(budzik)
    budzik = window.setTimeout(() => (gotowe.value = []), SCHNIE_MS)
    setTimeout(() => sypnijZ(karta.value, {ile: 54, sila: 760, rozrzut: 1.5}), 120)
  }
)
onBeforeUnmount(() => clearTimeout(budzik))

/** Nowe cele wchodzą na koniec, więc zrobione stoją tam, gdzie za chwilę one */
const wiersze = computed(() => {
  const ile = gotowe.value.length
  return [
    ...wReku.value.slice(0, Math.max(0, wReku.value.length - ile)).map(w => ({...w, gotowy: false})),
    ...(ile ? gotowe.value.map(w => ({...w, gotowy: true})) : [])
  ]
})
const teraz = useTeraz()
const zrobione = computed(() => (ui.me?.cele.ile ?? 0) % W_ROZDZIALE)
const procent = computed(() => (tydzien.value ? Math.min(100, Math.floor((tydzien.value.suma / tydzien.value.cel) * 100)) : 0))
</script>

<template>
  <span ref="karta" class="dalej">
    <span v-for="c in naCzas" :key="c.id" class="wiersz-celu zegarowy">
      <Ikona znak="zegar" class="figurka" />
      <span class="nazwa">{{ c.tekst }}</span>
      <b class="liczba" :class="{goni: c.do - teraz < 60_000}">{{ zostalo(c.do - teraz) }}</b>
      <Pasek v-if="c.z" :ile="c.ile" :z="c.z" :opis="c.tekst" />
    </span>
    <TransitionGroup name="wiersz">
      <span v-for="w in wiersze" :key="w.klucz" class="wiersz-celu" :class="{gotowy: w.gotowy}">
        <Bryla class="figurka" :znak="brylaCelu(w.stat)" :wys="uklad.ciasno ? 30 : 38" :wybrana="w.gotowy" />
        <span class="nazwa">{{ w.tekst }}</span>
        <b class="liczba">{{ w.gotowy ? tr('Zrobione') : krotko(w) }}</b>
        <Pasek :ile="w.ile" :z="w.z" :opis="w.tekst" />
      </span>
    </TransitionGroup>
    <span class="dol">
      <span class="rozdzial" :aria-label="tr('Rozdział: {n} z {z} celów', {n: zrobione, z: W_ROZDZIALE})">
        {{ tr('Rozdział') }} <i v-for="n in W_ROZDZIALE" :key="n" :class="{jest: n <= zrobione}" />
      </span>
      <span v-if="tydzien" class="tydzien liczba" :class="{zrobiony: tydzien.zrobiony}">
        <Ikona znak="ludzie" /> {{ tr('tydzień {n}%', {n: procent}) }}
      </span>
    </span>
  </span>
</template>

<style scoped>
.dalej {
  display: grid;
  gap: 5px;
}

.wiersz-celu {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 2px 8px;
  padding: 1px 2px 2px 0;
  border-radius: 7px;
  corner-shape: bevel;
}

.figurka {
  grid-row: 1 / 3;
}

.nazwa {
  overflow: hidden;
  font: 720 19px/1.1 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

b {
  color: var(--zolty);
  font: 800 19px/1.1 var(--napis);
}

.wiersz-celu > .pasek {
  grid-column: 2 / -1;
}

/* Zegar idzie, więc stoi na samej górze i nie wygląda jak reszta */
.zegarowy {
  --ikona: 24px;
  padding: 4px 8px 5px 7px;
  background: rgb(226 84 60 / 0.55);
}

.zegarowy .figurka {
  justify-self: center;
}

.zegarowy b {
  color: #fff;
  font-size: 23px;
}

.goni {
  animation: goni 1s steps(1) infinite;
}

@keyframes goni {
  50% {
    color: var(--zolty);
  }
}

.gotowy {
  padding-right: 8px;
  background:
    var(--scianki) center / 100% 100%,
    var(--zolty);
  color: var(--druk);
  box-shadow: 0 3px 0 var(--zolty-c);
  animation: tupnij 0.5s var(--sprezyna);
}

.gotowy b {
  color: inherit;
}

.gotowy > .pasek {
  --kolor: var(--zielen-c);
}

@keyframes tupnij {
  12% {
    translate: 0 4px;
    rotate: -1deg;
  }
}

.dol {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 1px;
  padding: 0 2px 0 6px;
  color: rgb(255 255 255 / 0.9);
  font: 680 16px/1 var(--napis);
}

.rozdzial {
  display: flex;
  align-items: center;
  gap: 4px;
}

.rozdzial i {
  width: 12px;
  height: 12px;
  border-radius: 6px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.24);
}

.rozdzial i:first-of-type {
  margin-left: 3px;
}

.rozdzial i.jest {
  background: var(--zolty);
}

.tydzien {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 5px;
}

.tydzien.zrobiony {
  color: #8ff0ab;
}

.wiersz-enter-active,
.wiersz-leave-active {
  transition:
    opacity 0.25s,
    translate 0.25s;
}

/* Stary wiersz znika od razu, żeby karta nie rosła o czwarty */
.wiersz-leave-active {
  display: none;
}

.wiersz-enter-from {
  translate: 0 8px;
  opacity: 0;
}

.ciasno .dalej {
  gap: 3px;
}

.ciasno .nazwa,
.ciasno b {
  font-size: 17px;
}

.ciasno .wiersz-celu {
  column-gap: 6px;
}

.ciasno .dol {
  font-size: 15px;
}
</style>
