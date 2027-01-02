<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {FARBY, odcien, SWIATLA, zOdcienia} from './drobiazgi.ts'

/** Wybór koloru: gotowe próbki, tęcza pod palcem i okno systemu dla tych, którzy znają swój odcień na pamięć */
const props = defineProps<{
  kolor: string
  /** Światło ma inne próbki niż farba */
  swiatlo?: boolean
  /** Z suwakiem tęczy */
  tecza?: boolean
}>()
const emit = defineEmits<{zmien: [string]}>()

const probki = computed(() => (props.swiatlo ? SWIATLA : FARBY))
const inny = computed(() => !probki.value.some(([c]) => c === props.kolor))
</script>

<template>
  <div class="kolory" :class="{swiatlo}">
    <div class="probki" role="group" :aria-label="tr('Kolor')">
      <button
        v-for="[c, nazwa] in probki"
        :key="c"
        type="button"
        class="probka"
        :style="{'--k': c}"
        :aria-label="nazwa"
        :aria-pressed="c === kolor"
        :title="nazwa"
        @click="emit('zmien', c)"
      />
      <label class="probka dowolny" :class="{wybrany: inny}" :style="{'--k': kolor}" :title="tr('Dowolny odcień')">
        <span class="ukryte">{{ tr('Dowolny odcień') }}</span>
        <input type="color" :value="kolor" @input="emit('zmien', ($event.target as HTMLInputElement).value)" />
      </label>
    </div>
    <input
      v-if="tecza"
      class="tecza"
      type="range"
      min="0"
      max="360"
      step="3"
      :value="odcien(kolor)"
      :aria-label="tr('Odcień')"
      @input="emit('zmien', zOdcienia(Number(($event.target as HTMLInputElement).value), !!swiatlo))"
    />
  </div>
</template>

<style scoped>
.kolory {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.probki {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  /* Miejsce na obwódkę wybranej próbki */
  padding: 4px;
}

.probka {
  position: relative;
  flex: none;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: linear-gradient(160deg, color-mix(in oklab, var(--k), #fff 24%) 48%, var(--k) 0);
  box-shadow:
    inset 0 0 0 1.5px rgb(27 35 56 / 0.28),
    0 3px 0 color-mix(in oklab, var(--k), #1b2338 45%);
  cursor: var(--mysz-dlon);
  transition: scale 0.3s var(--sprezyna);
}

/* Żarówka jaśnieje w środku, farba nie */
.swiatlo .probka {
  background: radial-gradient(circle at 50% 42%, #fff 4%, color-mix(in oklab, var(--k), #fff 30%) 26%, var(--k) 62%);
}

.probka:hover {
  scale: 1.07;
}

.probka[aria-pressed='true'],
.probka.wybrany {
  box-shadow:
    0 0 0 3px var(--biel),
    0 0 0 6px var(--druk);
}

.probka.dowolny {
  background: conic-gradient(#ff4b3e, #ffd23f, #45d96a, #2fd0ff, #6a5bff, #ff4fb0, #ff4b3e);
}

.probka.wybrany::after {
  position: absolute;
  inset: 9px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--k);
  box-shadow: 0 0 0 2px #fff;
  content: '';
}

.dowolny input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: var(--mysz-dlon);
}

.dowolny:focus-within {
  outline: 3px solid var(--zolty);
  outline-offset: 2px;
}

.tecza::-webkit-slider-runnable-track {
  background: linear-gradient(90deg, #ff4040, #ffd940 17%, #40ff5c 33%, #40f2ff 50%, #4a5cff 67%, #ff40e6 83%, #ff4040);
  border-radius: 7px;
}

.tecza::-moz-range-track {
  background: linear-gradient(90deg, #ff4040, #ffd940 17%, #40ff5c 33%, #40f2ff 50%, #4a5cff 67%, #ff40e6 83%, #ff4040);
  border-radius: 7px;
}
</style>
