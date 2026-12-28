<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {type GestureId, GESTURES} from '../../shared/characters.ts'
import {STAMPS} from '../../shared/album.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {party, play, pressRod, reelIn} from '../party.ts'
import {openPanel, type Panel, ui} from '../state.ts'
import Gesty from './Gesty.vue'
import Ikona from './Ikona.vue'
import Stempel from './Stempel.vue'
import Wedka from './Wedka.vue'

/** Wszystko, co zabawy rysują na wierzchu: megafon, wędka, koło gestów, świeże zdjęcie i plama po pomidorze */
const PANELE: Partial<Record<string, Panel>> = {
  KeyJ: {kind: 'zlecenia'},
  KeyK: {kind: 'kalendarz'},
  KeyL: {kind: 'album'},
  KeyH: {kind: 'garaz'}
}
const ID = Object.keys(GESTURES) as GestureId[]

/** Klawisze zabaw. Łapiemy je przed grą, bo spacja przy wędce ma zacinać, a nie krzyczeć. */
function klawisz(e: KeyboardEvent): void {
  if (ui.phase !== 'gra' || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return
  const {code} = e
  const moje = (): void => {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  if (party.wheel) {
    const cyfra = /^Digit([1-8])$/.exec(code)
    if (code === 'Escape' || code === 'KeyG') party.wheel = false
    else if (cyfra) play.gesture(ID[Number(cyfra[1]) - 1]!)
    else if (code === 'KeyF') {
      party.wheel = false
      play.throwIt()
    } else return
    moje()
    return
  }
  if (party.rod && !ui.panel) {
    if (code === 'Space' || code === 'KeyE') {
      if (!e.repeat) pressRod()
      moje()
    } else if (code === 'Escape') {
      reelIn()
      moje()
    }
    return
  }
  if (e.repeat) return
  const panel = PANELE[code]
  if (panel) openPanel(ui.panel?.kind === panel.kind ? null : panel)
  else if (ui.panel || ui.hud || ui.tool) return
  else if (code === 'KeyG') party.wheel = true
  else if (code === 'KeyF') play.throwIt()
  else if (code === 'KeyP') play.photo()
}
onMounted(() => addEventListener('keydown', klawisz, {capture: true}))
onBeforeUnmount(() => removeEventListener('keydown', klawisz, {capture: true}))

// Pad i strzałki chodzą po kole tak samo jak po każdym innym oknie
watch(
  () => party.wheel,
  jest => (ui.hud = jest)
)
watch(
  () => ui.hud,
  jest => {
    if (!jest) party.wheel = false
  }
)

const zdjecie = computed(() => party.photo)
let budzik = 0
watch(zdjecie, z => {
  clearTimeout(budzik)
  if (z) budzik = window.setTimeout(() => (party.photo = null), 3600)
})

const plama = ref<typeof party.splat>(null)
let zmywanie = 0
watch(
  () => party.splat,
  s => {
    plama.value = s
    clearTimeout(zmywanie)
    if (s) zmywanie = window.setTimeout(() => (plama.value = null), 1300)
  }
)
</script>

<template>
  <div class="zabawa">
    <Transition name="plama">
      <svg v-if="plama" :key="plama.id" class="plama" :class="[plama.what, {prawa: plama.id % 2}]" viewBox="0 0 220 260" aria-hidden="true">
        <path
          d="M96 22l14 24 26-18 4 27 34-9-12 26 40 4-26 21 34 22-37 6 18 28-31-8 2 34-22-20-4 62-12-2-2-58-18 22-3 38-10-2 1-46-28 18 8-34-36 7 21-28-39-8 33-16-26-26 38 3-9-30 29 14z"
        />
        <path class="jasna" d="M101 56l13 14 20-7 2 18 20 3-13 14 16 15-22 3 3 18-20-7-14 14-8-19-21 6 5-18-18-9 17-10-8-18 20 1z" />
        <path d="M20 40l14-6 7 12-11 11-14-5zM196 176l13-3 5 12-11 9-11-7zM34 196l9-3 6 9-8 8-9-6z" />
      </svg>
    </Transition>

    <Transition name="megafon">
      <div v-if="party.megafon" :key="party.megafon.id" class="megafon tablica" role="status">
        <Ikona znak="megafon" /> <span>{{ party.megafon.text }}</span>
      </div>
    </Transition>

    <Transition name="odbitka">
      <button v-if="zdjecie" :key="zdjecie.id" type="button" class="odbitka" @click="openPanel({kind: 'album'})">
        <span class="kadr"><img :src="zdjecie.picture" alt="" /></span>
        <strong>{{ tr(STAMPS[zdjecie.stamp].name) }}</strong>
        <Stempel class="znaczek" :napis="zdjecie.page ? tr('Komplet!') : tr('Do albumu')" />
      </button>
    </Transition>

    <Wedka />
    <Gesty />
  </div>
</template>

<style scoped>
.zabawa {
  position: absolute;
  z-index: 4;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.megafon {
  --faza: 14px;
  --ikona: 30px;
  position: absolute;
  top: calc(var(--gora) + 66px);
  left: calc(var(--wolne, 100vw) / 2);
  display: flex;
  align-items: center;
  gap: 14px;
  width: max-content;
  max-width: min(520px, var(--wolne, 100vw) - 24px);
  padding: 13px 24px 13px 18px;
  font: 700 23px/1.08 var(--napis);
  text-wrap: balance;
  translate: -50%;
}

:global(.interfejs.panel:not(.ciasno) .megafon) {
  left: calc((var(--lewo) + 316px + var(--wolne)) / 2);
  max-width: min(520px, var(--wolne) - var(--lewo) - 316px - 28px);
}

.megafon .ikona {
  color: var(--zolty);
  animation: gada 0.5s ease-in-out 8 alternate;
}

@keyframes gada {
  to {
    rotate: -12deg;
    scale: 1.16;
  }
}

.megafon-enter-from,
.megafon-leave-to {
  opacity: 0;
  translate: -50% -60px;
}

.megafon-enter-active {
  transition:
    translate 0.6s var(--sprezyna),
    opacity 0.2s;
}

.megafon-leave-active {
  transition:
    translate 0.3s,
    opacity 0.3s;
}

.odbitka {
  position: absolute;
  top: 24%;
  left: 50%;
  display: grid;
  gap: 8px;
  width: 268px;
  padding: 12px 12px 14px;
  border: 0;
  background: #fffdf6;
  box-shadow: 0 22px 40px -12px rgb(9 18 38 / 0.7);
  color: var(--druk);
  rotate: -3deg;
  translate: -50%;
}

.odbitka .kadr {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #22252e;
}

.odbitka img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: wywolaj 1.5s ease-out backwards;
}

@keyframes wywolaj {
  from {
    filter: brightness(2.6) saturate(0) sepia(0.6);
  }
}

.odbitka strong {
  font: 760 27px/1 var(--napis);
}

.znaczek {
  position: absolute;
  right: -14px;
  bottom: 52px;
  background: rgb(255 253 246 / 0.75);
  animation-delay: 0.9s;
  animation-fill-mode: backwards;
}

.odbitka-enter-from {
  opacity: 0;
  rotate: 14deg;
  translate: -50% 120px;
}

.odbitka-leave-to {
  opacity: 0;
  scale: 0.2;
  translate: calc(-50% + 40vw) -30vh;
}

.odbitka-enter-active {
  transition: all 0.6s var(--sprezyna);
}

.odbitka-leave-active {
  transition: all 0.4s ease-in;
}

/* Obok środka, bo trafienie ma śmieszyć, a nie oślepiać */
.plama {
  position: absolute;
  top: 14%;
  left: 9%;
  width: min(40vw, 380px);
  fill: #d8321f;
  opacity: 0.9;
}

.plama .jasna {
  fill: #f0644a;
}

.plama.prawa {
  right: 9%;
  left: auto;
  scale: -1 1;
}

.plama.sniezka {
  fill: #dbe8f6;
}

.plama.sniezka .jasna {
  fill: #fff;
}

.plama-enter-from {
  opacity: 0;
  scale: 0.3;
}

.plama-enter-active {
  transition: all 0.18s cubic-bezier(0.2, 1.6, 0.5, 1);
}

/* Spływa po szybie */
.plama-leave-to {
  opacity: 0;
  translate: 0 60%;
}

.plama-leave-active {
  transition:
    translate 1.5s ease-in,
    opacity 1.5s ease-in;
}

:global(.ciasno .megafon) {
  font-size: 20px;
}

/* Pod kartą celu i na lewo od guzików */
:global(.ciasno:not(.lezy) .megafon) {
  top: calc(var(--gora) + 196px);
  left: calc(50% - 30px);
  max-width: calc(100% - 84px);
}
</style>
