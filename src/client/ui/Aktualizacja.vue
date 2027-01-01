<script setup lang="ts">
import {computed, onBeforeUnmount, ref, useTemplateRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {ZPada} from '../input/menu.ts'
import {aktualizuje, ui} from '../state.ts'
import {nowa, odswiez} from '../wersja.ts'
import {MAKIETKI} from './makietki.ts'
import Ruch from './Ruch.vue'
import {uklad} from './uklad.ts'

/**
 * Plansza na czas aktualizacji. Najpierw szlaban jest zamknięty i gra sama łączy się z serwerem. Gdy wróci w innej wersji,
 * szlaban idzie w górę i zostaje jeden przycisk. Zamknąć się jej nie da, bo stara gra nie ma już z kim rozmawiać.
 */
const gotowa = computed(() => ui.phase === 'nowa-wersja')

/** Po tylu milisekundach „chwila” brzmiałaby jak żart */
const DLUGO = 90_000
const dlugo = ref(false)
let zegar = 0
watch(
  () => ui.phase,
  faza => {
    clearTimeout(zegar)
    dlugo.value = false
    if (faza === 'aktualizacja') zegar = window.setTimeout(() => (dlugo.value = true), DLUGO)
  },
  {immediate: true}
)

const okno = useTemplateRef('okno')
const guzik = useTemplateRef('guzik')
/** Najwyższa warstwa dokumentu: reszta gry, także otwarte okna i ramka wiki, przestaje reagować na mysz, palec i Tab */
function otworz(): void {
  if (okno.value && !okno.value.open) okno.value.showModal()
}
watch(
  [okno, guzik],
  ([, el]) => {
    otworz()
    const {wejscie} = document.documentElement.dataset
    // Okno samo stawia tu fokus, ale z obwódką, której mysz ani palec nie potrzebują
    el?.blur()
    el?.focus({focusVisible: wejscie === 'klawiatura' || wejscie === 'pad'})
  },
  {flush: 'post'}
)

/** Słucha przed całą grą. Puszczenia przechodzą dalej, bo klawisz trzymany przy kierownicy musi się kiedyś skończyć. */
function klawisz(e: KeyboardEvent): void {
  if (!aktualizuje()) return
  e.stopImmediatePropagation()
  // Esc zamknąłby okno, a klawisz trzymany jeszcze z jazdy od razu wcisnąłby przycisk
  if (e.key === 'Escape' || e.repeat) e.preventDefault()
  else if (e.key === 'Enter' && gotowa.value && document.activeElement !== guzik.value) void odswiez()
}
addEventListener('keydown', klawisz, {capture: true})

/** Kółko na padzie zamyka okna dialogowe, a krzyżyk ma tu jedyny przycisk */
const zPada = (e: CustomEvent<ZPada>): void => {
  if (e.detail.przycisk !== 'krzyzyk' || e.detail.repeat) e.preventDefault()
}

onBeforeUnmount(() => {
  clearTimeout(zegar)
  removeEventListener('keydown', klawisz, {capture: true})
})

/** Zdjęcie ma najwyżej 512 pikseli wysokości, więc na gęstym ekranie jest mniejsze, a do pełnej wielkości rozciąga je styl */
const wys = computed(() => Math.min(uklad.lezy ? 220 : uklad.ciasno ? 260 : 420, Math.floor(512 / Math.min(2, devicePixelRatio || 1))))
</script>

<template>
  <dialog
    v-if="aktualizuje()"
    ref="okno"
    class="aktualizacja"
    :class="{gotowa, ciasno: uklad.ciasno, lezy: uklad.lezy}"
    aria-modal="true"
    aria-labelledby="aktualizacja-tytul"
    aria-describedby="aktualizacja-opis"
    data-nawigacja
    @cancel.prevent
    @close="otworz"
    @pad="zPada"
  >
    <div class="tlo niebo" aria-hidden="true" />
    <header class="tablica szyld">
      <p v-if="gotowa && nowa.wersja" class="numer">{{ tr('Wersja {n}', {n: nowa.wersja}) }}</p>
      <h2 id="aktualizacja-tytul">{{ gotowa ? tr('Nowa aktualizacja') : tr('Gra się aktualizuje') }}</h2>
      <div id="aktualizacja-opis" role="status">
        <ul v-if="gotowa && nowa.tytuly.length">
          <li v-for="t in nowa.tytuly" :key="t">{{ t }}</li>
        </ul>
        <p v-else-if="gotowa">{{ tr('Szlaban w górze. Odśwież grę, żeby jechać dalej.') }}</p>
        <p v-else-if="dlugo">{{ tr('Trwa to dłużej niż zwykle, ale dalej próbujemy. Nic nie trzeba robić.') }}</p>
        <p v-else>{{ tr('To potrwa chwilę: nowa wersja właśnie przejeżdża. Wszystko, co stoi, jest zapisane.') }}</p>
      </div>
    </header>
    <div class="makietka">
      <Ruch
        :key="`${ui.phase}${wys}`"
        :klucz="`plansza:${ui.phase}:${wys}`"
        :makietka="gotowa ? MAKIETKI.wolnaDroga : MAKIETKI.przejazd"
        :szer="Math.round(wys * 1.45)"
        :wys="wys"
      />
    </div>
    <div v-if="gotowa" class="dol">
      <p v-if="nowa.wDrodze" class="szklo wiesc" role="alert">
        {{ tr('Nowa wersja jest jeszcze w drodze. Spróbuj ponownie za chwilę.') }}
      </p>
      <button ref="guzik" type="button" class="plakat" data-start :aria-busy="nowa.odswieza" @click="odswiez">
        {{ nowa.odswieza ? tr('Odświeżamy…') : tr('Odśwież i graj dalej') }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.aktualizacja {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  padding: 0 var(--prawo) calc(var(--dol) + 12px) var(--lewo);
  overflow: hidden auto;
  border: 0;
  background: none;
  color: var(--druk);
}

.aktualizacja[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 14px;
}

.aktualizacja::backdrop {
  background: rgb(12 26 51 / 0.62);
}

.tlo {
  position: fixed;
  z-index: -2;
  inset: 0;
  opacity: 0;
  transition: opacity 0.6s;
}

.gotowa .tlo {
  opacity: 1;
}

/* Ta sama tablica na prętach co na ekranie startowym */
.szyld {
  position: relative;
  width: min(620px, 100%);
  margin-top: clamp(36px, 9vh, 96px);
  padding: 22px 30px 26px;
  animation: spusc 0.7s var(--sprezyna) backwards;
}

.szyld::before,
.szyld::after {
  position: absolute;
  z-index: -1;
  bottom: 100%;
  width: 8px;
  height: 260px;
  background: #4a5568;
  content: '';
}

.szyld::before {
  left: 52px;
}

.szyld::after {
  right: 52px;
}

@keyframes spusc {
  from {
    translate: 0 -320px;
  }
}

.numer {
  margin-bottom: 4px;
  color: var(--zolty);
  font: 720 26px/1 var(--napis);
}

h2 {
  font-size: 68px;
  font-weight: 800;
  line-height: 0.9;
}

.szyld [role='status'] > p {
  margin-top: 12px;
  font-size: 19px;
  font-weight: 540;
  line-height: 1.35;
  text-wrap: pretty;
}

li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
  font: 700 25px/1.05 var(--napis);
}

li + li {
  border-top: 2px dashed rgb(255 255 255 / 0.3);
}

ul {
  margin: 10px 0 -8px;
}

/* Trójkąt jak strzałka przy relacji na tablicy odjazdów */
li::before {
  flex: none;
  width: 11px;
  height: 16px;
  background: var(--zolty);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  content: '';
}

.makietka {
  position: relative;
  align-self: stretch;
  justify-self: stretch;
  min-height: 110px;
}

.makietka :deep(canvas) {
  position: absolute;
  inset: 0;
  width: 100% !important;
  height: 100% !important;
  max-height: 430px;
  margin: auto;
}

.dol {
  display: grid;
  justify-items: center;
  gap: 12px;
  width: min(480px, 100%);
}

.wiesc {
  padding: 10px 18px 11px;
  font-size: 17px;
  font-weight: 560;
  line-height: 1.3;
  text-align: center;
  text-wrap: balance;
}

.plakat {
  width: 100%;
  min-height: 78px;
  margin-bottom: 5px;
  padding: 10px 20px 12px;
  border: 0;
  font: 800 40px/1 var(--napis);
  text-wrap: balance;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s,
    filter 0.12s;
}

.plakat:hover {
  filter: brightness(1.05);
  translate: 0 -2px;
}

.plakat:active,
.plakat[aria-busy='true'] {
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 1px 0 var(--zolty-c);
  translate: 0 4px;
  transition-duration: 0.05s;
}

.plakat:focus-visible {
  outline-color: var(--granat);
}

/* --- Telefon --- */

.ciasno .szyld {
  margin-top: calc(var(--gora) + 22px);
  padding: 16px 20px 19px;
}

.ciasno h2 {
  font-size: clamp(40px, 13vw, 54px);
}

.ciasno .numer {
  font-size: 22px;
}

.ciasno .szyld [role='status'] > p {
  margin-top: 9px;
  font-size: 17px;
}

.ciasno li {
  padding: 7px 0;
  font-size: 22px;
}

.ciasno .plakat {
  min-height: 66px;
  font-size: 33px;
}

/* Poziomo tablica stoi obok szlabanu i przycisku */
.lezy.aktualizacja[open] {
  grid-template-rows: minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 8px 18px;
}

.lezy .szyld {
  grid-row: 1 / 3;
  align-self: start;
}

.lezy h2 {
  font-size: 42px;
}

.lezy:not(.gotowa) .makietka {
  grid-row: 1 / 3;
}

.lezy .plakat {
  min-height: 58px;
  font-size: 29px;
}

.lezy .wiesc {
  padding: 7px 12px 8px;
  font-size: 15px;
}
</style>
