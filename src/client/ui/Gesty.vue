<script setup lang="ts">
import {computed} from 'vue'
import {type GestureId, GESTURES} from '../../shared/characters.ts'
import {yearAt} from '../../shared/climate.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {snowyIn} from '../../shared/seasons.ts'
import {jest} from '../../shared/sekrety/daty.ts'
import {party, play} from '../party.ts'
import {serverNow, ui} from '../state.ts'
import Ikona from './Ikona.vue'

/** Koło gestów: osiem wycinków dookoła, a w środku to, czym akurat można rzucić */
const LISTA = Object.keys(GESTURES) as GestureId[]
const R = 118
const miejsce = (i: number): {left: string; top: string} => {
  const a = (i / LISTA.length) * Math.PI * 2 - Math.PI / 2
  return {left: `${Math.cos(a) * R}px`, top: `${Math.sin(a) * R}px`}
}
const rzut = computed(() => {
  const czas = serverNow()
  const {season} = yearAt(czas)
  if (jest('dyngus', czas)) return {znak: 'deszcz', opis: tr('Wiadro wody')}
  return snowyIn(ui.land, czas)
    ? {znak: 'sniezka', opis: tr('Śnieżka')}
    : season === 'lato' || season === 'jesien'
      ? {znak: 'pomidor', opis: tr('Pomidor')}
      : null
})
function rzuc(): void {
  party.wheel = false
  play.throwIt()
}
</script>

<template>
  <Transition name="kolo">
    <div v-if="party.wheel" class="tlo" @pointerdown.self="party.wheel = false">
      <div class="kolo" role="dialog" :aria-label="tr('Gesty')" data-nawigacja>
        <button
          v-for="(id, i) in LISTA"
          :key="id"
          type="button"
          class="szklo gest"
          :style="{...miejsce(i), '--nr': i}"
          :data-start="i === 0 || undefined"
          :data-krok="i === 0 ? 'gest' : undefined"
          @click="play.gesture(id)"
        >
          <Ikona :znak="id" /> <span>{{ tr(GESTURES[id]) }}</span> <kbd aria-hidden="true">{{ i + 1 }}</kbd>
        </button>
        <button v-if="rzut" type="button" class="rzut plakat" @click="rzuc">
          <Ikona :znak="rzut.znak" /> <span>{{ rzut.opis }}</span>
        </button>
        <button v-else type="button" class="rzut szklo" :aria-label="tr('Zamknij')" @click="party.wheel = false">
          <Ikona znak="zamknij" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.tlo {
  position: absolute;
  z-index: 6;
  inset: 0;
  pointer-events: auto;
  background: radial-gradient(circle at 50% 46%, rgb(12 26 51 / 0.45), transparent 260px);
}

.kolo {
  position: absolute;
  top: 46%;
  left: 50%;
}

.kolo button {
  position: absolute;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 4px;
  border: 0;
  translate: -50% -50%;
}

.gest {
  --faza: 16px;
  --ikona: 32px;
  width: 82px;
  height: 78px;
  color: #fff;
  font: 680 17px/1 var(--napis);
  animation: rozloz 0.42s calc(var(--nr) * 14ms) var(--sprezyna) backwards;
}

@keyframes rozloz {
  from {
    top: 0;
    left: 0;
    opacity: 0;
    scale: 0.4;
  }
}

.gest:is(:hover, :focus-visible) {
  background: var(--zolty);
  color: var(--druk);
  scale: 1.12;
}

kbd {
  position: absolute;
  top: 4px;
  right: 9px;
  font: 700 14px/1 var(--napis);
  opacity: 0.6;
}

:root:is([data-wejscie='pad'], [data-wejscie='dotyk']) kbd {
  display: none;
}

.rzut {
  --faza: 22px;
  --ikona: 40px;
  width: 96px;
  height: 96px;
  font: 740 18px/1 var(--napis);
}

.rzut:is(:hover, :focus-visible) {
  scale: 1.08;
}

.kolo-leave-active {
  transition: opacity 0.15s;
}

.kolo-leave-to {
  opacity: 0;
}
</style>
