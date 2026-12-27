<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {MAX_LEVEL, xpForLevel} from '../../shared/balance.ts'
import {openPanel, ui} from '../state.ts'
import {kwota, liczba} from './slowa.ts'

/** Pieniądze i poziom. Każda zmiana pieniędzy wisi chwilę obok, żeby było widać, co ją zrobiło. */
const poziom = computed(() => {
  const level = ui.me?.level ?? 1
  const xp = ui.me?.xp ?? 0
  const od = xpForLevel(level)
  const doo = xpForLevel(level + 1)
  return {
    level,
    czesc: level >= MAX_LEVEL ? 1 : Math.min(1, Math.max(0, (xp - od) / (doo - od))),
    brakuje: level >= MAX_LEVEL ? 0 : Math.max(0, Math.ceil(doo - xp))
  }
})

const zmiana = ref(0)
let budzik = 0
watch(
  () => ui.me?.money,
  (teraz, przedtem) => {
    if (teraz === undefined || przedtem === undefined) return
    // Kilka wpływów pod rząd sumuje się w jedną kwotę zamiast migać
    zmiana.value += teraz - przedtem
    clearTimeout(budzik)
    budzik = window.setTimeout(() => (zmiana.value = 0), 2200)
  }
)
</script>

<template>
  <div class="stan tablica">
    <button
      type="button"
      class="poziom"
      :aria-label="`Poziom ${poziom.level}. Do następnego brakuje ${poziom.brakuje} punktów`"
      @click="openPanel({kind: 'cele'})"
    >
      <b class="liczba">{{ poziom.level }}</b>
      <span>
        <span>poziom</span>
        <i :style="{'--czesc': poziom.czesc}" />
        <small v-if="poziom.brakuje" class="liczba">jeszcze {{ liczba(poziom.brakuje) }} pkt</small>
        <small v-else>najwyższy</small>
      </span>
    </button>
    <div class="kasa liczba" aria-live="off">
      {{ kwota(ui.me?.money ?? 0) }}
      <Transition name="zmiana">
        <span v-if="Math.round(zmiana)" class="zmiana" :class="{minus: zmiana < 0}"
          >{{ zmiana > 0 ? '+' : '−' }}{{ liczba(Math.abs(zmiana)) }}</span
        >
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.stan {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  min-height: 64px;
  padding: 5px;
}

.poziom {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px 0 12px;
  border: 0;
  border-radius: 4px 0 0 4px;
  background: transparent;
  color: #fff;
  text-align: left;
}

.poziom:hover {
  background: var(--granat-j);
}

/* Numer peronu: biały kwadrat na granacie */
b {
  display: grid;
  place-items: center;
  min-width: 38px;
  height: 40px;
  padding: 0 5px;
  border-radius: 3px;
  background: #fff;
  color: var(--granat);
  font: 800 32px/1 var(--napis);
}

.poziom > span {
  display: grid;
  gap: 4px;
  width: 92px;
  font: 650 17px/0.9 var(--napis);
}

i {
  display: block;
  height: 6px;
  background: linear-gradient(90deg, var(--zolty) calc(var(--czesc) * 100%), rgb(255 255 255 / 0.3) 0);
}

small {
  font-size: 16px;
  line-height: 0.9;
  opacity: 0.88;
}

.kasa {
  display: grid;
  place-items: center end;
  flex: 1;
  padding: 0 16px 0 10px;
  font: 800 34px/1 var(--napis);
  white-space: nowrap;
}

.zmiana {
  position: absolute;
  top: calc(100% - 13px);
  right: 14px;
  z-index: 2;
  padding: 4px 9px 3px;
  border-radius: 3px;
  background: var(--zielen-c);
  color: #fff;
  font-size: 24px;
  box-shadow: 0 0 0 2px #fff;
}

.zmiana.minus {
  background: var(--czerwien-c);
}

.zmiana-enter-active {
  transition:
    translate 0.25s cubic-bezier(0.2, 1.4, 0.4, 1),
    opacity 0.15s;
}

.zmiana-leave-active {
  transition: opacity 0.3s;
}

.zmiana-enter-from {
  translate: 0 -10px;
  opacity: 0;
}

.zmiana-leave-to {
  opacity: 0;
}

.ciasno .stan {
  min-height: 52px;
}

.ciasno .poziom {
  min-height: 44px;
  gap: 8px;
  padding: 0 6px 0 8px;
}

.ciasno b {
  min-width: 30px;
  height: 32px;
  font-size: 26px;
}

.ciasno .poziom > span {
  width: 74px;
  gap: 3px;
  font-size: 15px;
}

.ciasno small {
  font-size: 15px;
}

.ciasno .kasa {
  padding: 0 12px 0 4px;
  font-size: 27px;
}
</style>
