<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {PICK_MS} from '../../shared/jazda.ts'
import type {Crime} from '../../shared/protocol.ts'
import {serverNow, ui, wheel} from '../state.ts'
import Ikona from './Ikona.vue'
import {kwota} from './slowa.ts'

/** Pościg: za co, ile radiowozów i jak blisko, a gdy znikniesz im z oczu, jak blisko jest zgubienia ich na dobre */
const ZA_CO: Record<Crime, string> = {
  predkosc: tr('Za prędkość'),
  kradziez: tr('Za kradzież auta'),
  potracenie: tr('Za potrącenie'),
  ucieczka: tr('Za ucieczkę'),
  wymuszenie: tr('Za wymuszenie na tramwaju'),
  podprad: tr('Za jazdę pod prąd'),
  staranowanie: tr('Za staranowanie radiowozu')
}
/** Od tylu pól pasek zaczyna się wypełniać */
const DALEKO = 26

const pogon = computed(() => ui.me?.wanted ?? null)
const blisko = computed(() => (wheel.near === null ? 0 : Math.max(0.04, 1 - Math.max(0, wheel.near - 1) / DALEKO)))
/** Nikt cię nie widzi: pasek pokazuje już nie zderzaki, tylko ile brakuje do spokoju */
const gubi = computed(() => (pogon.value && !pogon.value.widza ? (pogon.value.gubi ?? 0) : 0))
/** Radiowóz stoi przy zderzaku i zaraz będzie po wszystkim: pasek pokazuje, ile jeszcze można zrobić */
const lapie = computed(() => pogon.value?.lapie ?? 0)
/** Kto po zgubieniu patrolu dalej pędzi, tego ktoś zaraz wyda, więc mówimy to, zanim do tego dojdzie */
const pedzi = computed(() => !!wheel.auto?.limit && wheel.auto.speed > wheel.auto.limit * 1.05)
const slowami = computed(() =>
  lapie.value
    ? wheel.auto
      ? tr('Ruszaj, bo cię mają!')
      : tr('Uciekaj, bo cię mają!')
    : gubi.value
    ? pedzi.value
      ? tr('Zwolnij, bo ktoś cię wyda')
      : gubi.value > 0.7
        ? tr('Prawie ich masz z głowy')
        : tr('Zgubili cię. Nie daj się znaleźć.')
    : pogon.value?.late
      ? tr('Zajeżdżają ci drogę!')
      : wheel.near === null
        ? tr('Jeszcze ich nie widać')
        : wheel.near < 3
          ? tr('Siedzą na zderzaku')
          : tr('{n} m za tobą', {n: wheel.near * 10})
)

const teraz = ref(serverNow())
let zegar = 0
watch(
  pogon,
  p => {
    clearInterval(zegar)
    teraz.value = serverNow()
    if (p) zegar = window.setInterval(() => (teraz.value = serverNow()), 500)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearInterval(zegar))
const trwa = computed(() => {
  const s = Math.max(0, Math.floor((teraz.value - (pogon.value?.since ?? teraz.value)) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})
</script>

<template>
  <div class="poscig" role="status" aria-live="polite">
    <Transition name="spad" mode="out-in">
      <div v-if="wheel.verdict" :key="`w${wheel.verdict.id}`" class="wyrok" :class="{ucieczka: wheel.verdict.escaped}">
        <template v-if="wheel.verdict.escaped">
          <b>{{ tr('I tyle cię widzieli') }}</b>
          <span>{{ tr('Bez mandatu. Patrol szuka drogi do bazy.') }}</span>
        </template>
        <template v-else>
          <span>{{ wheel.verdict.radar ? tr('Fotoradar. Ładne zdjęcie.') : ZA_CO[wheel.verdict.crime] }}</span>
          <b class="liczba">{{ wheel.verdict.amount ? tr('Mandat {ile}', {ile: kwota(wheel.verdict.amount)}) : tr('Pouczenie') }}</b>
        </template>
      </div>

      <div
        v-else-if="pogon"
        key="pogon"
        class="pogon szklo"
        :class="{lapia: lapie > 0, tuz: !gubi && blisko > 0.8, zgubieni: !lapie && gubi > 0}"
      >
        <span class="kogut" aria-hidden="true"><i /><i /></span>
        <div class="tresc">
          <span class="gora"
            ><b>{{ lapie ? tr('Łapią cię!') : ZA_CO[pogon.crime] }}</b> <span class="liczba">{{ trwa }}</span></span
          >
          <span v-if="lapie" class="krata" role="img" :aria-label="tr('Złapanie: {n}%', {n: Math.round(lapie * 100)})">
            <i :style="{scale: `${lapie} 1`}" /><svg viewBox="0 0 46 24" aria-hidden="true">
              <path d="M17 12h12" />
              <circle cx="11" cy="12" r="8" />
              <circle cx="35" cy="12" r="8" />
            </svg>
          </span>
          <span v-else class="miara"><i :style="{width: `${(gubi || blisko) * 100}%`}" /></span>
          <span class="dol"
            ><span class="liczba">{{ slowami }}</span>
            <span class="auta" :aria-label="tr('{n} {n|radiowóz|radiowozy|radiowozów}', {n: pogon.cars})">
              <Ikona v-for="n in Math.max(1, pogon.cars)" :key="n" znak="auto" /></span
          ></span>
        </div>
      </div>

      <div v-else-if="wheel.pick !== null" key="zamek" class="zamek szklo">
        <Ikona znak="klodka" />
        <div class="tresc">
          <b>{{ tr('Zamek puszcza. Nie odchodź.') }}</b>
          <span class="miara"><i class="otwiera" :style="{animationDuration: `${PICK_MS}ms`}" /></span>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.poscig {
  position: absolute;
  z-index: 2;
  top: var(--gora);
  left: calc(var(--wolne) / 2);
  display: grid;
  justify-items: center;
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  translate: -50%;
}

.pogon,
.zamek {
  --faza: 12px;
  --ikona: 30px;
  display: flex;
  align-items: center;
  gap: 14px;
  width: 348px;
  padding: 10px 18px 11px 12px;
}

.tresc {
  display: grid;
  flex: 1;
  gap: 6px;
  min-width: 0;
}

.gora,
.dol {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font: 700 18px/1 var(--napis);
}

.gora b,
.zamek b {
  font: 800 25px/1 var(--napis);
}

.auta {
  --ikona: 20px;
  display: flex;
  gap: 4px;
  color: #a9c4ff;
}

.miara {
  height: 13px;
  background: repeating-linear-gradient(90deg, rgb(255 255 255 / 0.17) 0 9px, transparent 9px 12px);
}

.miara i {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, var(--zolty) 0 9px, transparent 9px 12px);
  transition: width 0.4s linear;
}

/* Łapanie: czerwień dochodzi do kajdanek dokładnie wtedy, gdy się zatrzasną */
.krata {
  position: relative;
  height: 22px;
  border-radius: 6px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.17);
}

.krata i {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  corner-shape: bevel;
  background: linear-gradient(#ff8a70, #f0452f);
  transform-origin: 0 50%;
  transition: scale 1s linear;
}

.krata svg {
  position: absolute;
  top: -5px;
  right: -4px;
  width: 58px;
  height: 32px;
  overflow: visible;
  fill: none;
  stroke: #fff;
  stroke-width: 4.4;
  filter: drop-shadow(0 2px 0 rgb(17 27 48 / 0.55));
}

.lapia {
  animation: lapia 0.5s ease-in-out infinite alternate;
}

@keyframes lapia {
  to {
    box-shadow:
      inset 0 0 0 3px #ff6f55,
      var(--cien);
  }
}

.tuz .miara i {
  background: repeating-linear-gradient(90deg, #ff6f55 0 9px, transparent 9px 12px);
}

.zgubieni .miara i {
  background: repeating-linear-gradient(90deg, #7fe08a 0 9px, transparent 9px 12px);
}

/* Kogut przygasa, bo słychać go już tylko z daleka */
.zgubieni .kogut {
  opacity: 0.4;
}

.miara .otwiera {
  animation: otwieraj linear both;
}

@keyframes otwieraj {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}

/* Kogut z dachu radiowozu, w tym samym rytmie co w świecie */
.kogut {
  display: flex;
  flex: none;
  gap: 3px;
}

.kogut i {
  width: 21px;
  height: 46px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #ff3b28;
  animation: kogut 0.26s steps(2, jump-none) infinite alternate;
}

.kogut i + i {
  background: #3f7dff;
  animation-delay: -0.26s;
}

@keyframes kogut {
  from {
    opacity: 0.22;
  }
  to {
    box-shadow: 0 0 18px 3px rgb(255 255 255 / 0.35);
  }
}

/* Mandat wygląda jak mandat: żółty świstek wsunięty za wycieraczkę */
.wyrok {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 14px 30px 16px;
  border-radius: 12px;
  corner-shape: bevel;
  background:
    var(--scianki) center / 100% 100%,
    var(--zolty);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 5px 0 var(--zolty-c),
    var(--cien);
  color: var(--druk);
  font: 700 20px/1 var(--napis);
  rotate: -1.6deg;
}

.wyrok b {
  font: 850 44px/0.95 var(--napis);
}

.ucieczka {
  background:
    var(--scianki) center / 100% 100%,
    var(--zielen);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.4),
    0 5px 0 var(--zielen-c),
    var(--cien);
  color: #fff;
}

.spad-enter-active {
  transition:
    translate 0.5s var(--sprezyna),
    opacity 0.15s;
}

.spad-leave-active {
  transition:
    translate 0.2s ease-in,
    opacity 0.2s;
}

.spad-enter-from,
.spad-leave-to {
  translate: 0 -70px;
  opacity: 0;
}

/* Na telefonie u góry stoją pieniądze i mapka, więc pościg idzie pod nie */
.ciasno .poscig {
  top: calc(var(--gora) + 206px);
  left: var(--lewo);
  justify-items: start;
  max-width: calc(100vw - var(--lewo) - var(--prawo));
  translate: none;
}

.ciasno .pogon,
.ciasno .zamek {
  width: min(316px, 80vw);
  /* Pod spodem bywa lista zadań, a dwóch napisów naraz nikt nie przeczyta */
  background: rgb(17 32 62 / 0.96);
}

.ciasno .wyrok b {
  font-size: 34px;
}

.lezy .poscig {
  top: var(--gora);
  left: 50%;
  translate: -50%;
}

.ciasno.panel .poscig {
  visibility: hidden;
}
</style>
