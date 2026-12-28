<script setup lang="ts">
import {computed, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {kwota} from './slowa.ts'

/**
 * Kartonowy bilet: jedyny sposób, w jaki ta gra pokazuje cenę.
 * Gdy brakuje pieniędzy, tektura wypełnia się tym, co już jest, a napis mówi, ile jeszcze.
 */
const props = defineProps<{
  opis: string
  cena: number
  /** Poziom, od którego wolno */
  poziom?: number
  /** Inny powód odmowy niż pieniądze i poziom */
  powod?: string
  czeka?: boolean
}>()
const emit = defineEmits<{kup: []}>()

const brakuje = computed(() => Math.max(0, props.cena - (ui.me?.money ?? 0)))
const zamkniete = computed(() => (props.poziom ?? 1) > (ui.me?.level ?? 1))
const czesc = computed(() => (props.cena ? Math.min(1, (ui.me?.money ?? 0) / props.cena) : 1))
const skasowany = ref(false)

function kasuj(): void {
  skasowany.value = true
  setTimeout(() => (skasowany.value = false), 900)
  emit('kup')
}
</script>

<template>
  <button
    type="button"
    class="bilet"
    :class="{skasowany, slaby: zamkniete || powod || brakuje > 0}"
    :disabled="zamkniete || !!powod || brakuje > 0 || czeka"
    :style="{'--czesc': zamkniete || powod ? 0 : czesc}"
    @click="kasuj"
  >
    <span v-if="$slots.default" class="obrazek"><slot /></span>
    <span class="opis">
      {{ opis }}
      <small v-if="zamkniete"><Ikona znak="klodka" /> {{ tr('od poziomu {n}', {n: poziom ?? 1}) }}</small>
      <small v-else-if="powod">{{ powod }}</small>
      <small v-else-if="brakuje">{{ tr('brakuje {ile:zl}', {ile: brakuje}) }}</small>
    </span>
    <span class="cena liczba">{{ cena ? kwota(cena) : tr('za darmo') }}</span>
  </button>
</template>

<style scoped>
.bilet {
  position: relative;
  display: flex;
  align-items: stretch;
  width: 100%;
  min-height: 56px;
  padding: 0;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: linear-gradient(90deg, var(--karton) calc(var(--czesc) * 100%), #e6dfcd 0);
  color: var(--druk);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 4px 0 var(--karton-c);
  font: 700 23px/1 var(--napis);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.1s,
    filter 0.12s;
}

/* Rzecz z biletu wystaje ponad kartonik */
.obrazek {
  display: grid;
  flex: none;
  align-items: end;
  margin: -14px 0 4px 10px;
}

.slaby .obrazek {
  opacity: 0.75;
}

.bilet:hover:not(:disabled) {
  filter: brightness(1.05);
  translate: 0 -1px;
}

.bilet:active:not(:disabled) {
  translate: 0 4px;
  box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.5);
  transition-duration: 0.05s;
}

.opis {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding: 8px 12px 8px 14px;
}

.cena {
  display: grid;
  flex: none;
  place-items: center;
  min-width: 92px;
  padding: 8px 14px;
  border-left: 2px dashed rgb(26 26 31 / 0.45);
  font-size: 26px;
  white-space: nowrap;
}

small {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--czerwien-c);
  font: 650 17px/1 var(--napis);
}

.slaby {
  box-shadow: 0 4px 0 #c6bca3;
}

.slaby .cena {
  color: var(--szary);
}

/* Kleszcze konduktora wygryzają półkole z brzegu */
.skasowany {
  mask: radial-gradient(circle 9px at 30px 100%, #0000 96%, #000);
  animation: kasuj 0.25s ease-out;
}

@keyframes kasuj {
  40% {
    translate: 0 3px;
    rotate: -0.6deg;
  }
}
</style>
