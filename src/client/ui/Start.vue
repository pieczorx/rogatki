<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {cleanName, NAME_LENGTH} from '../../shared/characters.ts'
import {profile} from '../profile.ts'
import type {Trick} from '../render/chars/moves.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {Scena} from './scena.ts'
import Szafa from './Szafa.vue'
import {uklad} from './uklad.ts'

/** Wejście do gry: postać stoi przed zamkniętymi rogatkami, a przycisk je podnosi */
const emit = defineEmits<{graj: []}>()

const otwarte = computed(() => ui.phase !== 'start')
const imie = ref(profile.name)
const plotno = ref<HTMLCanvasElement>()
const miejsce = ref<HTMLElement>()
const chwyt = ref(false)
let scena: Scena | null = null
let miara: ResizeObserver | null = null

function zmierz(): void {
  const r = miejsce.value?.getBoundingClientRect()
  if (r?.height) scena?.frame(r)
}

onMounted(() => {
  try {
    scena = new Scena(plotno.value!, profile.look, profile.quality !== 'niska')
  } catch (blad) {
    // Bez drugiego kontekstu WebGL zostaje samo niebo z panelem i dalej da się wejść do gry
    console.error('[start]', blad)
    return
  }
  if (import.meta.env.DEV) Object.assign(window, {scena})
  zmierz()
  miara = new ResizeObserver(zmierz)
  miara.observe(miejsce.value!)
  miara.observe(document.documentElement)
})
onBeforeUnmount(() => {
  miara?.disconnect()
  scena?.dispose()
  scena = null
})

const przebierz = (jak: Trick): void => scena?.dress(profile.look, jak)
watch(otwarte, tak => tak && scena?.open())

function graj(): void {
  if (otwarte.value) return
  profile.name = cleanName(imie.value, profile.name)
  imie.value = profile.name
  emit('graj')
}

// --- Obracanie postaci palcem ---

let ostatni = 0
let droga = 0

function zlap(e: PointerEvent): void {
  if (otwarte.value || !(e.currentTarget instanceof HTMLElement)) return
  e.currentTarget.setPointerCapture(e.pointerId)
  ostatni = e.clientX
  droga = 0
  chwyt.value = true
  scena?.grab(true)
}

function kreci(e: PointerEvent): void {
  if (!chwyt.value) return
  const ruch = e.clientX - ostatni
  ostatni = e.clientX
  droga += Math.abs(ruch)
  scena?.turn(ruch * 0.012)
}

function pusc(): void {
  if (!chwyt.value) return
  chwyt.value = false
  scena?.grab(false)
  // Samo dotknięcie to klepnięcie w ramię, a nie obrót
  if (droga < 6) scena?.poke()
}
</script>

<template>
  <main class="start niebo" :class="{ciasno: uklad.ciasno, lezy: uklad.lezy, otwarte}" data-nawigacja>
    <canvas ref="plotno" class="swiat" aria-hidden="true" />

    <div
      class="scena"
      :class="{chwyt}"
      @pointerdown="zlap"
      @pointermove="kreci"
      @pointerup="pusc"
      @pointercancel="pusc"
      @lostpointercapture="pusc"
    >
      <header class="tablica szyld">
        <h1>Rogatki</h1>
        <p>Budujesz tory i miasta w jednym świecie ze wszystkimi, a kierowcy i tak utkną ci na przejeździe.</p>
      </header>
      <div ref="miejsce" class="miejsce" />
      <p v-if="otwarte" class="plakat laczenie" role="status">Szlaban idzie w górę, łączymy ze światem…</p>
      <label v-else class="tablica imie" @pointerdown.stop>
        <span>Twoje imię</span>
        <input v-model="imie" :maxlength="NAME_LENGTH" autocomplete="nickname" spellcheck="false" enterkeyhint="go" @keydown.enter="graj" />
      </label>
    </div>

    <Transition name="zjazd">
      <section v-if="!otwarte" class="przebieralnia">
        <Szafa @zmiana="przebierz" />
        <button type="button" class="plakat graj" data-start @click="graj">Graj <Ikona znak="dalej" /></button>
      </section>
    </Transition>
  </main>
</template>

<style scoped>
.start {
  position: absolute;
  z-index: 10;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr minmax(420px, 500px);
  overflow: hidden;
}

.start.start.otwarte {
  grid-template-rows: 100%;
  grid-template-columns: 1fr;
}

/* Zjeżdżający panel nie może dostać własnego wiersza w nowym układzie */
.zjazd-leave-active {
  position: absolute !important;
  inset: 0 0 0 auto;
  width: min(500px, 100%);
}

.ciasno:not(.lezy) .zjazd-leave-active {
  inset: 48dvh 0 0;
  width: auto;
}

.swiat {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.scena {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  min-height: 0;
  padding: calc(var(--gora) + 10px) 24px calc(var(--dol) + 14px) calc(var(--lewo) + 12px);
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.scena.chwyt {
  cursor: grabbing;
}

.szyld {
  align-self: flex-start;
  width: min(430px, 100%);
  padding: 20px 26px 22px;
  animation: spusc 0.7s var(--sprezyna) backwards;
}

/* Tablica wisi na dwóch prętach wychodzących za górną krawędź ekranu */
.szyld::before,
.szyld::after {
  position: absolute;
  z-index: -1;
  bottom: 100%;
  width: 8px;
  height: 200px;
  background: #4a5568;
  content: '';
}

.szyld::before {
  left: 44px;
}

.szyld::after {
  right: 44px;
}

.szyld {
  position: relative;
}

@keyframes spusc {
  from {
    translate: 0 -260px;
  }
}

h1 {
  font-size: clamp(76px, 8vw, 116px);
  font-weight: 800;
  line-height: 0.78;
  letter-spacing: -0.01em;
}

.szyld p {
  margin-top: 16px;
  font-size: 17px;
  font-weight: 550;
  line-height: 1.32;
  text-wrap: pretty;
}

.miejsce {
  flex: 1;
  align-self: stretch;
  min-height: 0;
}

.imie {
  flex: none;
  width: min(400px, 90%);
  padding: 11px 22px 13px;
  cursor: text;
}

.imie span {
  display: block;
  font: 640 18px/1 var(--napis);
  text-align: center;
  opacity: 0.88;
}

.imie input {
  width: 100%;
  padding: 0;
  border: 0;
  border-bottom: 2px dashed rgb(255 255 255 / 0.55);
  background: transparent;
  color: #fff;
  font: 760 42px/1.08 var(--napis);
  text-align: center;
}

.imie input:focus {
  border-bottom: 2px solid var(--zolty);
  outline: none;
  box-shadow: none;
}

.przebieralnia {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  margin: calc(var(--gora) + 4px) calc(var(--prawo) + 4px) calc(var(--dol) + 8px) 0;
  padding: 10px 16px 16px;
  border-radius: 18px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 6px 0 var(--linia),
    var(--cien);
}

.przebieralnia .szafa {
  flex: 1;
}

.przebieralnia.zjazd-leave-active {
  transition: translate 0.55s cubic-bezier(0.6, 0, 0.8, 0.4);
}

.zjazd-leave-to {
  translate: 0 108%;
}

.laczenie {
  flex: none;
  padding: 16px 30px 18px;
  font: 740 30px/1.05 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.graj {
  --ikona: 32px;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 78px;
  margin-bottom: 4px;
  border: 0;
  font: 800 46px/1 var(--napis);
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s,
    filter 0.12s;
}

.graj:hover:not(:disabled) {
  filter: brightness(1.05);
  translate: 0 -2px;
}

.graj:active:not(:disabled) {
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 1px 0 var(--zolty-c);
  translate: 0 4px;
  transition-duration: 0.05s;
}

.graj:focus-visible {
  outline-color: var(--granat);
}

/* --- Telefon pionowo: postać u góry, szafa pod nią --- */

.start.ciasno:not(.lezy) {
  grid-template-rows: 48dvh 1fr;
  grid-template-columns: 1fr;
}

.ciasno .scena {
  padding: 0 12px 10px;
}

.ciasno .szyld {
  align-self: center;
  width: auto;
  padding: calc(var(--gora) + 2px) 26px 12px;
  text-align: center;
}

.ciasno h1 {
  font-size: 54px;
}

.ciasno .szyld p {
  display: none;
}

.ciasno .imie {
  display: flex;
  align-items: baseline;
  gap: 12px;
  width: 100%;
  padding: 9px 18px 10px;
}

.ciasno .imie span {
  flex: none;
}

.ciasno .imie input {
  min-width: 0;
  min-height: 40px;
  font-size: 30px;
  text-align: left;
}

.ciasno .przebieralnia {
  gap: 8px;
  margin: 0;
  padding: 4px 12px calc(var(--dol) + 2px);
  border-radius: 18px 18px 0 0;
}

.ciasno .graj {
  min-height: 60px;
  font-size: 36px;
}

/* „Losuj” staje obok „Graj”, żeby na kafelki zostało więcej wysokości */
.ciasno .przebieralnia :deep(.losuj) {
  position: absolute;
  bottom: calc(var(--dol) + 6px);
  left: 12px;
  width: 62px;
  height: 60px;
  margin: 0;
  padding: 0;
}

.ciasno .przebieralnia :deep(.losuj span) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.ciasno .graj.graj {
  margin-left: 74px;
}

/* --- Telefon poziomo --- */

.start.lezy {
  grid-template-columns: 1fr minmax(320px, 52vw);
}

.lezy .scena {
  padding: 0 10px var(--dol) var(--lewo);
}

.lezy h1 {
  font-size: 40px;
}

.lezy .szyld {
  align-self: flex-start;
  padding: 10px 20px 9px;
}

.lezy .miejsce {
  margin-top: -40px;
}

.lezy .przebieralnia {
  margin: 6px var(--prawo) 0 0;
  border-radius: 14px 14px 0 0;
}

.lezy .graj {
  min-height: 50px;
  font-size: 30px;
}

.lezy .przebieralnia :deep(.losuj) {
  height: 50px;
}
</style>
