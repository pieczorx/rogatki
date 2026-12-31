<script setup lang="ts">
import {nextTick, onBeforeUnmount, ref, watch} from 'vue'
import type {TrainSummary} from '../../../shared/protocol.ts'
import Ikona from '../Ikona.vue'
import Dymek from './Dymek.vue'
import type {Znak} from './lista.ts'

/** Jedna ikonka zamiast całego bloku: kolor mówi, jak bardzo jest źle, a najechanie, dotknięcie albo fokus otwiera resztę */
const props = defineProps<{t: TrainSummary; znak: Znak; otwarty: boolean}>()
const emit = defineEmits<{dymek: [otwarty: boolean]}>()

/** Mysz tylko przejeżdża po liście, więc dymek czeka, czy ktoś się zatrzyma, a potem daje czas, żeby do niego dojechać */
const WEJSCIE = 110
const WYJSCIE = 260

const korzen = ref<HTMLElement>()
const guzik = ref<HTMLElement>()
/** Kliknięty zostaje, aż ktoś go zamknie, a pokazany najechaniem znika razem z myszą */
const przypiety = ref(false)
let zegar = 0
const zaraz = (otwarty: boolean, ms: number): void => {
  clearTimeout(zegar)
  zegar = window.setTimeout(() => emit('dymek', otwarty), ms)
}
watch(
  () => props.otwarty,
  otwarty => {
    if (!otwarty) przypiety.value = false
  }
)

function wjazd(e: PointerEvent): void {
  if (e.pointerType === 'mouse') zaraz(true, WEJSCIE)
}
function wyjazd(e: PointerEvent): void {
  if (e.pointerType === 'mouse' && !przypiety.value) zaraz(false, WYJSCIE)
}
function klik(): void {
  clearTimeout(zegar)
  przypiety.value = !(props.otwarty && przypiety.value)
  emit('dymek', przypiety.value)
}
function fokus(): void {
  if (guzik.value?.matches(':focus-visible')) emit('dymek', true)
}
/** Czynność w środku, na przykład wybór przystanku: dymek nie może uciec, gdy mysz na chwilę z niego zjedzie */
function wSrodku(e: Event): void {
  if (!guzik.value?.contains(e.target as Node)) przypiety.value = true
}
function bezFokusu(e: FocusEvent): void {
  if (e.relatedTarget instanceof Node && !korzen.value?.contains(e.relatedTarget)) emit('dymek', false)
}
function zamknij(klawiszem: boolean): void {
  clearTimeout(zegar)
  if (klawiszem && korzen.value?.contains(document.activeElement)) guzik.value?.focus({preventScroll: true})
  void nextTick(() => emit('dymek', false))
}

onBeforeUnmount(() => {
  clearTimeout(zegar)
  if (props.otwarty) emit('dymek', false)
  // Kłopot minął, gdy ktoś stał na jego ikonce: klawiatura zostaje przy tym samym pojeździe
  if (korzen.value?.contains(document.activeElement))
    korzen.value.parentElement?.querySelector<HTMLElement>('.otworz')?.focus({preventScroll: true})
})
</script>

<template>
  <span ref="korzen" class="miejsce" @pointerenter="wjazd" @pointerleave="wyjazd" @pointerdown="wSrodku" @focusout="bezFokusu">
    <button
      ref="guzik"
      type="button"
      class="znak"
      :class="znak.co"
      :aria-label="znak.opis"
      :aria-expanded="otwarty"
      @click="klik"
      @focus="fokus"
    >
      <Ikona :znak="znak.ikona" />
    </button>
    <Dymek v-if="otwarty && guzik" :t="t" :znak="znak" :kotwica="guzik" @zamknij="zamknij" />
  </span>
</template>

<style scoped>
.miejsce {
  display: flex;
}

.znak {
  --ikona: 20px;
  display: grid;
  flex: 1;
  place-items: center;
  padding: 0;
  border: 0;
  background: var(--tlo);
  color: #fff;
}

.znak:hover,
.znak[aria-expanded='true'] {
  background: color-mix(in oklab, var(--tlo), #fff 18%);
}

.znak:focus-visible {
  outline-offset: -4px;
}

.pomoc {
  --tlo: #c43f2d;
}

.czeka {
  --tlo: #a4660b;
}

.garaz,
.laweta {
  --tlo: var(--granat-j);
}

.zamowienia {
  --tlo: #5c6275;
}
</style>
