<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {bezMiejsca} from '../banery.ts'
import {ui} from '../state.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {czekaTu, doszlo, NOWE_MS, nowyPrzycisk, obok, swieze} from './nowosci.ts'
import {jeszczeNie, poDzialach, type Skrot, skroty, uzyj} from './skroty.ts'
import {uklad} from './uklad.ts'

/** Na wierzchu stoją najwyżej trzy przyciski, a reszta ma podpisy i działy w menu */
const menu = ref(false)
const lista = computed(() => skroty().filter(s => (uklad.ciasno ? s.zawsze : s.wierzch)))
const reszta = computed(() => skroty().filter(s => (uklad.ciasno ? !s.zawsze : !s.wierzch && !s.tylkoTelefon)))
const dzialy = computed(() => poDzialach(reszta.value))
const W_RZEDZIE = 6
const pozniej = computed(() => (menu.value ? jeszczeNie() : []))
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
/** Esc zamyka najpierw menu, a dopiero następny odkłada narzędzie */
function klawisz(e: KeyboardEvent): void {
  if (e.key !== 'Escape' || !menu.value) return
  e.stopImmediatePropagation()
  menu.value = false
}
onMounted(() => addEventListener('keydown', klawisz, true))
onBeforeUnmount(() => removeEventListener('keydown', klawisz, true))

/** Ikona pod myszą albo z ramką: jej nazwa ma być widoczna od razu, a nie po sekundzie czekania na dymek przeglądarki */
const pod = shallowRef<{nazwa: string; y: number} | null>(null)
function podpisz({nazwa}: Skrot, e: PointerEvent | FocusEvent): void {
  const kafel = e.target as HTMLElement
  if ('pointerType' in e ? e.pointerType === 'mouse' : kafel.matches(':focus-visible'))
    pod.value = {nazwa, y: kafel.offsetTop + kafel.offsetHeight / 2}
}
/** Nową rzecz przedstawia przycisk menu, bo tam trzeba jej szukać */
const nowa = computed(() => reszta.value.findLast(s => doszlo.ikony.includes(s.id) && !naKartce(s)))
/** Na telefonie napis zasłoniłby kartkę o banerze bez miejsca, a ona mówi to samo i nie znika */
const naKartce = (s: Skrot): boolean => uklad.ciasno && s.id === 'banery' && bezMiejsca.value.length > 0
const zmianaWMenu = computed(() => reszta.value.some(zmiana))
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
  <div class="skroty" data-licz>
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
    <button
      type="button"
      class="kafel guzik-menu szklo"
      data-krok="menu"
      :aria-label="tr('Menu')"
      :aria-expanded="menu"
      @click="menu = !menu"
    >
      <Ikona :znak="menu ? 'zamknij' : 'menu'" />
      <span v-if="!uklad.ciasno">{{ tr('Menu') }}</span>
      <b v-if="!menu && (pilne || swieze.length)" class="licznik liczba" :class="{znaczek: !pilne}">{{ pilne || swieze.length }}</b>
      <em v-else-if="!menu && zmianaWMenu" class="zmiana znaczek">{{ tr('Nowe') }}</em>
      <em v-if="nowa && !menu" class="nowosc znaczek">{{ tr('Nowe: {co}', {co: nowa.nazwa}) }}</em>
    </button>
    <template v-if="menu">
      <button type="button" class="obok" tabindex="-1" :aria-label="tr('Zamknij menu')" @click="menu = false" />
      <nav class="menu szklo" :aria-label="tr('Menu')" data-nawigacja>
        <section v-for="d in dzialy" :key="d.id" :style="{'--ile': Math.min(d.w.length, W_RZEDZIE)}">
          <h3>{{ d.nazwa }}</h3>
          <div class="kafle">
            <button v-for="s in d.w" :key="s.id" type="button" :data-krok="`skrot:${s.id}`" @click="wybierz(s)">
              <Bryla :znak="s.bryla" :wys="uklad.ciasno ? 38 : 46" /> {{ s.nazwa }}
              <b v-if="s.licznik?.()" class="licznik liczba" :class="{znaczek: s.id === 'nowosci'}">{{ s.licznik() }}</b>
              <em v-else-if="zmiana(s)" class="zmiana znaczek">{{ tr('Nowe') }}</em>
            </button>
          </div>
        </section>
        <p v-if="pozniej.length" class="pozniej">
          <Ikona znak="klodka" /> {{ tr('Przyjdą z następnymi celami: {co}.', {co: pozniej.join(', ')}) }}
        </p>
      </nav>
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

.pozniej {
  --ikona: 17px;
  max-width: 46ch;
  margin: 10px 4px 2px;
  color: #cfdcf2;
  font: 640 18px/1.15 var(--napis);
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

/* Jedyny przycisk z napisem, więc zajmuje cały rząd */
.guzik-menu {
  --ikona: 22px;
  flex: 1 0 100%;
  grid-auto-flow: column;
  justify-content: center;
  gap: 10px;
  max-width: none;
  color: #fff;
  font: 760 22px/1 var(--napis);
}

/* Menu zaczyna się od samej góry, żeby zmieściło się także na niskim ekranie */
.interfejs:not(.ciasno) .skroty {
  position: static;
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
  right: calc(100% + 10px);
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  width: calc(6 * 80px + 32px);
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

.menu h3 {
  padding: 2px 6px 1px;
  color: var(--zolty);
  font: 740 17px/1 var(--napis);
}

.kafle {
  display: grid;
  grid-template-columns: repeat(var(--ile), 80px);
}

.ciasno .menu {
  right: 54px;
  gap: 6px;
  width: min(356px, 100vw - 24px);
}

.ciasno .menu section {
  flex: 1 0 100%;
}

.ciasno .kafle {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ciasno .menu button {
  gap: 2px;
  min-height: 62px;
  padding: 3px 2px;
}

.menu button {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: start;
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
  gap: 2px;
  width: min(500px, 100vw - var(--lewo) - var(--prawo) - 160px);
}

/* W poziomie brakuje wysokości, więc nazwa działu stoi obok kafelków */
.lezy .menu section {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr);
  align-items: center;
}

.lezy .kafle {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}
</style>
