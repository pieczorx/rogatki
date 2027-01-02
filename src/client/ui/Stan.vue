<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {xpForLevel} from '../../shared/balance.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {party} from '../party.ts'
import {openPanel, ui} from '../state.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {kwota, liczba} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Pieniądze i poziom. Każda zmiana pieniędzy wisi chwilę obok, żeby było widać, co ją zrobiło. */
const poziom = computed(() => {
  const level = ui.me?.level ?? 1
  const xp = ui.me?.xp ?? 0
  const od = xpForLevel(level)
  const doo = xpForLevel(level + 1)
  return {
    level,
    czesc: Math.min(1, Math.max(0, (xp - od) / (doo - od))),
    brakuje: Math.max(0, Math.ceil(doo - xp))
  }
})
const opis = computed(() => tr('Poziom {n}. Do następnego brakuje {ile} pkt', {n: poziom.value.level, ile: poziom.value.brakuje}))

const zmiana = ref(0)
/** Kwota na liczniku dobiega do prawdziwej, jak w taksometrze */
const licznik = ref(ui.me?.money ?? 0)
const podskok = ref(false)
const spokoj = matchMedia('(prefers-reduced-motion: reduce)')
let budzik = 0
let bieg = 0

function dobiegnij(cel: number): void {
  cancelAnimationFrame(bieg)
  const od = licznik.value
  const start = performance.now()
  if (spokoj.matches || Math.abs(cel - od) < 2) {
    licznik.value = cel
    return
  }
  const krok = (teraz: number): void => {
    const t = Math.min(1, (teraz - start) / 700)
    licznik.value = od + (cel - od) * (1 - (1 - t) ** 3)
    if (t < 1) bieg = requestAnimationFrame(krok)
  }
  bieg = requestAnimationFrame(krok)
}

watch(
  () => ui.me?.money,
  (teraz, przedtem) => {
    if (teraz === undefined) return
    dobiegnij(teraz)
    if (przedtem === undefined) return
    // Kilka wpływów pod rząd sumuje się w jedną kwotę zamiast migać
    zmiana.value += teraz - przedtem
    podskok.value = teraz > przedtem
    clearTimeout(budzik)
    budzik = window.setTimeout(() => {
      zmiana.value = 0
      podskok.value = false
    }, 2200)
  }
)
/** Równa kwota: licznik sam sobie klaszcze */
const brawo = ref(false)
let owacja = 0
watch(
  () => party.brawo,
  () => {
    brawo.value = true
    clearTimeout(owacja)
    owacja = window.setTimeout(() => (brawo.value = false), 5200)
  }
)
onBeforeUnmount(() => {
  clearTimeout(owacja)
  cancelAnimationFrame(bieg)
  clearTimeout(budzik)
})
</script>

<template>
  <div class="stan szklo">
    <button type="button" class="poziom" :title="opis" :aria-label="opis" @click="openPanel({kind: 'poziom'})">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path class="tlo" d="M16 3h16l13 13v16L32 45H16L3 32V16z" />
        <path class="xp" d="M24 3h8l13 13v16L32 45H16L3 32V16L16 3h8" pathLength="100" :stroke-dasharray="`${poziom.czesc * 100} 100`" />
        <path class="lico" d="M17.500 8h13L40 17.500v13L30.500 40h-13L8 30.500v-13z" />
        <path fill="#fff" fill-opacity=".45" d="M17.500 8h13L8 30.500v-13z" />
      </svg>
      <b class="liczba" :class="{dlugi: poziom.level > 99, 'bardzo-dlugi': poziom.level > 999}">{{ poziom.level }}</b>
    </button>
    <div class="kasa liczba" :class="{podskok, brawo}" aria-live="off">
      <Bryla class="moneta" znak="moneta" :wys="uklad.ciasno ? 24 : 30" :wybrana="podskok" />
      {{ kwota(licznik) }}
      <span v-if="brawo" class="dlonie" aria-hidden="true"><Ikona v-for="i in 5" :key="i" znak="macha" :style="{'--i': i}" /></span>
    </div>
    <Transition name="zmiana">
      <span v-if="Math.round(zmiana)" class="zmiana liczba sciete" :class="{minus: zmiana < 0}"
        >{{ zmiana > 0 ? '+' : '−' }}{{ liczba(Math.abs(zmiana)) }}</span
      >
    </Transition>
  </div>
</template>

<style scoped>
.stan {
  --faza: 14px;
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 10px;
  width: max-content;
  padding: 4px 18px 4px 5px;
}

.poziom {
  position: relative;
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  padding: 0;
  border: 0;
  background: none;
  transition: rotate 0.5s var(--sprezyna);
}

.poziom:hover {
  rotate: -8deg;
}

.poziom svg {
  position: absolute;
  inset: 0;
}

.tlo {
  fill: rgb(8 16 34 / 0.55);
}

.xp {
  fill: none;
  stroke: #7be08f;
  stroke-width: 5;
  transition: stroke-dasharray 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lico {
  fill: var(--zolty);
}

b {
  position: relative;
  color: var(--druk);
  font: 830 27px/1 var(--napis);
}

/* Trzy i cztery cyfry muszą zostać w ośmiokącie */
.stan b.dlugi {
  font-size: 20px;
}

.stan b.bardzo-dlugi {
  font-size: 15px;
}

.kasa {
  display: flex;
  align-items: center;
  gap: 7px;
  font: 800 33px/1 var(--napis);
  white-space: nowrap;
}

.podskok .moneta {
  animation: hop 0.6s var(--sprezyna);
}

.brawo {
  animation: owacja 0.26s ease-in-out 20 alternate;
}

@keyframes owacja {
  from {
    rotate: -1.5deg;
    scale: 1;
  }

  to {
    rotate: 1.5deg;
    scale: 1.05;
  }
}

.dlonie {
  --ikona: 30px;
  position: absolute;
  top: calc(100% + 6px);
  right: 8px;
  display: flex;
  gap: 4px;
  color: var(--zolty);
  filter: drop-shadow(0 2px 3px rgb(8 16 34 / 0.6));
}

.dlonie > * {
  animation: klask 0.24s calc(var(--i) * 70ms) ease-in-out infinite alternate;
}

@keyframes klask {
  from {
    translate: 0 4px;
    rotate: -14deg;
  }

  to {
    translate: 0 -7px;
    rotate: 12deg;
    scale: 1.18;
  }
}

@media (prefers-reduced-motion: reduce) {
  .brawo,
  .dlonie > * {
    animation: none;
  }
}

@keyframes hop {
  30% {
    translate: 0 -10px;
  }
}

.zmiana {
  --faza: 6px;
  position: absolute;
  top: 50%;
  left: calc(100% + 8px);
  margin-top: -16px;
  padding: 6px 11px 4px;
  background: #2f9460;
  color: #fff;
  box-shadow: 0 3px 0 #1b5b39;
  font: 800 23px/1 var(--napis);
}

.zmiana.minus {
  background: #c43f2d;
  box-shadow: 0 3px 0 #7f2116;
}

.zmiana-enter-active {
  transition:
    translate 0.5s var(--sprezyna),
    opacity 0.15s;
}

.zmiana-leave-active {
  transition:
    translate 0.3s,
    opacity 0.3s;
}

.zmiana-enter-from {
  translate: -26px 0;
  opacity: 0;
}

.zmiana-leave-to {
  translate: 0 -14px;
  opacity: 0;
}

.ciasno .stan {
  gap: 7px;
  padding: 3px 13px 3px 4px;
}

.ciasno .poziom {
  width: 44px;
  height: 44px;
}

.ciasno b {
  font-size: 24px;
}

.ciasno .stan b.dlugi {
  font-size: 18px;
}

.ciasno .stan b.bardzo-dlugi {
  font-size: 13px;
}

.ciasno .kasa {
  gap: 5px;
  font-size: 27px;
}
</style>
