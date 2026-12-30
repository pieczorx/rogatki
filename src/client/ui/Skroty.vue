<script setup lang="ts">
import {computed, onBeforeUnmount, ref, shallowRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {ui} from '../state.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {czekaTu, doszlo, NOWE_MS, nowyPrzycisk, obok, swieze} from './nowosci.ts'
import {type Skrot, skroty, uzyj} from './skroty.ts'
import {uklad} from './uklad.ts'

/** Na komputerze wszystkie przyciski, na telefonie tylko widok i menu z resztą */
const menu = ref(false)
const lista = computed(() => skroty().filter(s => (uklad.ciasno ? s.zawsze : !s.tylkoTelefon)))
const reszta = computed(() => skroty().filter(s => !s.zawsze))
const pilne = computed(() => reszta.value.reduce((ile, s) => ile + (s.id === 'nowosci' ? 0 : (s.licznik?.() ?? 0)), 0))
/** Licznik na ikonie jest ważniejszy, a dwa znaczki naraz by się nie zmieściły */
const zmiana = (s: Skrot): boolean => !s.licznik?.() && nowyPrzycisk(s.id, s.panel)

function wybierz(s: Skrot): void {
  menu.value = false
  // Panel sam przedstawi, co w nim nowego, a gesty i widok nie mają gdzie
  if (!s.panel) obok.value = czekaTu([`przycisk:${s.id}`])[0] ?? obok.value
  uzyj(s)
}
watch([() => ui.panel, () => ui.wiki, () => ui.tool, () => ui.drive, () => ui.chatOpen], () => (menu.value = false))

/** Ikona pod myszą albo z ramką: jej nazwa ma być widoczna od razu, a nie po sekundzie czekania na dymek przeglądarki */
const pod = shallowRef<{nazwa: string; y: number} | null>(null)
function podpisz({nazwa}: Skrot, e: PointerEvent | FocusEvent): void {
  const kafel = e.target as HTMLElement
  if ('pointerType' in e ? e.pointerType === 'mouse' : kafel.matches(':focus-visible'))
    pod.value = {nazwa, y: kafel.offsetTop + kafel.offsetHeight / 2}
}
/** Podpis stoi obok całej kolumny, bo przy samej ikonie zasłaniałby sąsiadkę. Na telefonie przedstawia ją przycisk menu. */
const nowa = computed(() => (uklad.ciasno ? reszta : lista).value.findLast(s => doszlo.ikony.includes(s.id)))
let zegar = 0
watch(
  () => doszlo.ikony.length,
  ile => {
    clearTimeout(zegar)
    if (ile) zegar = window.setTimeout(() => (doszlo.ikony = []), NOWE_MS)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearTimeout(zegar))
</script>

<template>
  <div class="skroty">
    <button
      v-for="s in lista"
      :key="s.id"
      type="button"
      class="kafel szklo"
      :class="{nowy: doszlo.ikony.includes(s.id)}"
      :data-krok="`skrot:${s.id}`"
      :aria-label="s.nazwa"
      :aria-pressed="s.wcisniety?.()"
      @click="wybierz(s)"
      @pointerenter="podpisz(s, $event)"
      @pointerleave="pod = null"
      @focus="podpisz(s, $event)"
      @blur="pod = null"
    >
      <Bryla :znak="s.bryla" :wys="uklad.ciasno ? 34 : 36" />
      <b v-if="s.licznik?.()" class="licznik liczba" :class="{znaczek: s.id === 'nowosci'}">{{ s.licznik() }}</b>
      <em v-else-if="zmiana(s)" class="zmiana znaczek">{{ tr('Nowe') }}</em>
    </button>
    <span v-if="pod && !uklad.ciasno" class="nowosc podpis szklo" :style="{top: `${pod.y}px`}" aria-hidden="true">{{ pod.nazwa }}</span>
    <em v-else-if="nowa && !uklad.ciasno" class="nowosc znaczek">{{ tr('Nowe: {co}', {co: nowa.nazwa}) }}</em>
    <template v-if="uklad.ciasno">
      <button type="button" class="kafel szklo" data-krok="menu" :aria-label="tr('Menu')" :aria-expanded="menu" @click="menu = !menu">
        <Ikona :znak="menu ? 'zamknij' : 'menu'" />
        <b v-if="!menu && (pilne || swieze.length)" class="licznik liczba" :class="{znaczek: !pilne}">{{ pilne || swieze.length }}</b>
        <em v-if="nowa && !menu" class="nowosc znaczek">{{ tr('Nowe: {co}', {co: nowa.nazwa}) }}</em>
      </button>
      <template v-if="menu">
        <button type="button" class="obok" tabindex="-1" :aria-label="tr('Zamknij menu')" @click="menu = false" />
        <nav class="menu szklo" :aria-label="tr('Menu')" data-nawigacja>
          <button v-for="s in reszta" :key="s.id" type="button" :data-krok="`skrot:${s.id}`" @click="wybierz(s)">
            <Bryla :znak="s.bryla" :wys="46" /> {{ s.nazwa }}
            <b v-if="s.licznik?.()" class="licznik liczba" :class="{znaczek: s.id === 'nowosci'}">{{ s.licznik() }}</b>
            <em v-else-if="zmiana(s)" class="zmiana znaczek">{{ tr('Nowe') }}</em>
          </button>
        </nav>
      </template>
    </template>
  </div>
</template>

<style scoped>
.skroty {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.licznik {
  position: absolute;
  top: -5px;
  right: -4px;
  min-width: 22px;
  padding: 4px 5px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--czerwien);
  color: #fff;
  font: 780 16px/1 var(--napis);
  animation: licznik 0.5s var(--sprezyna);
}

/* Czerwona liczba czeka na odpowiedź, a zielona na obejrzenie */
.licznik.znaczek {
  background: var(--nowe);
}

.zmiana {
  position: absolute;
  top: -5px;
  right: -5px;
  font-style: normal;
  rotate: 6deg;
}

.menu .zmiana {
  top: 4px;
  right: 6px;
}

.kafel.nowy {
  box-shadow:
    inset 0 0 0 3px #fff,
    var(--cien);
  animation: licznik 0.7s var(--sprezyna);
}

.nowosc {
  position: absolute;
  z-index: 2;
  top: 23px;
  right: calc(100% + 8px);
  padding: 5px 10px 6px;
  box-shadow: var(--cien);
  font-size: 18px;
  font-style: normal;
  pointer-events: none;
  translate: 0 -50%;
  animation: licznik 0.5s var(--sprezyna);
}

.podpis {
  --faza: 8px;
  color: #fff;
  font: 740 21px/1 var(--napis);
  white-space: nowrap;
  animation: none;
}

@keyframes licznik {
  from {
    scale: 0;
  }
}

.menu .licznik {
  top: 3px;
  right: 12px;
}

.kafel {
  --faza: 9px;
  position: relative;
  display: grid;
  place-items: center;
  flex: 1 0 52px;
  max-width: 62px;
  height: 46px;
  padding: 0;
  border: 0;
  transition:
    translate 0.35s var(--sprezyna),
    background 0.12s;
}

.kafel:hover {
  background: var(--szklo-j);
  translate: 0 -2px;
}

.kafel:active {
  translate: 0 2px;
  transition-duration: 0.05s;
}

/* Figurka wychyla się z kafelka, zamiast siedzieć w nim jak obrazek */
.kafel .bryla {
  transition: scale 0.4s var(--sprezyna);
}

.kafel:hover .bryla {
  scale: 1.18;
}

.kafel[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow:
    inset 0 1.5px 0 rgb(255 255 255 / 0.6),
    0 4px 0 var(--zolty-c),
    var(--cien);
}

.ciasno .skroty {
  position: relative;
  flex-direction: column;
  align-items: flex-end;
}

.ciasno .kafel {
  --ikona: 22px;
  flex: none;
  width: 48px;
  height: 46px;
}

/* Dwa przyciski w rzędzie mają razem szerokość mapki */
.ciasno:not(.lezy) .skroty {
  flex-flow: row nowrap;
}

.ciasno:not(.lezy) .kafel {
  width: 45px;
}

.ciasno:not(.lezy) .menu {
  top: 54px;
  right: 0;
  max-height: calc(100dvh - var(--gora) - 256px);
  transform-origin: 100% 0;
}

.obok {
  position: fixed;
  z-index: 7;
  inset: 0;
  border: 0;
  background: none;
}

.menu {
  --faza: 14px;
  position: absolute;
  z-index: 8;
  top: 0;
  right: 54px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  width: min(356px, 100vw - 24px);
  max-height: calc(100dvh - var(--gora) - 190px);
  overflow-y: auto;
  padding: 8px;
  background: rgb(17 32 62 / 0.92);
  animation: otworz 0.4s var(--sprezyna);
  transform-origin: 100% 40px;
}

@keyframes otworz {
  from {
    opacity: 0;
    scale: 0.7;
  }
}

.menu button {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 4px;
  min-height: 78px;
  padding: 6px 2px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: none;
  color: #fff;
  font: 680 17px/1 var(--napis);
}

.menu button:active {
  background: var(--szklo-j);
}

.lezy .menu {
  max-height: calc(100dvh - var(--gora) - 12px);
  grid-template-columns: repeat(5, 78px);
  width: auto;
}
</style>
