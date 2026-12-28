<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {TRIAL_MS, TRIAL_REACH} from '../../shared/jazda.ts'
import {act, serverNow, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import {gdzie} from './garaz.ts'

/** Jazda próbna: ile jeszcze i jak daleko od salonu, bo sprzedawca patrzy na jedno i na drugie */
const proba = computed(() => ui.me?.trial ?? null)
const teraz = ref(serverNow())
let zegar = 0
watch(
  proba,
  p => {
    clearInterval(zegar)
    teraz.value = serverNow()
    if (p) zegar = window.setInterval(() => (teraz.value = serverNow()), 200)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearInterval(zegar))

const zostalo = computed(() => Math.max(0, (proba.value?.until ?? 0) - teraz.value))
const droga = computed(() => (void teraz.value, proba.value ? gdzie(proba.value) : null))
const zaDaleko = computed(() => (droga.value?.far ?? 0) > TRIAL_REACH * 0.72)
const oddaj = (): void => void act(ui.me?.auto === null ? {t: 'pojazd', gear: null} : {t: 'wysiadz-auto'})
</script>

<template>
  <Transition name="spad">
    <div v-if="proba && droga" class="proba szklo" :class="{pilne: zaDaleko || zostalo < 10_000}">
      <div class="tresc">
        <span class="gora"><b>{{ tr('Jazda próbna') }}</b> <span class="liczba">{{ Math.ceil(zostalo / 1000) }} s</span></span>
        <span class="miara"><i :style="{width: `${(zostalo / TRIAL_MS) * 100}%`}" /></span>
        <span class="dol">
          <Ikona znak="strzalka" :style="{rotate: `${droga.kat}deg`}" />
          {{ zaDaleko ? tr('Zawracaj, sprzedawca blednie') : tr('Salon {gdzie}', {gdzie: droga.napis}) }}
        </span>
      </div>
      <button type="button" class="guzik" @click="oddaj">{{ tr('Oddaj', undefined, 'pojazd z próby') }}</button>
    </div>
  </Transition>
</template>

<style scoped>
.proba {
  --faza: 12px;
  position: absolute;
  z-index: 2;
  top: var(--gora);
  left: calc(var(--wolne) / 2);
  display: flex;
  align-items: center;
  gap: 14px;
  width: 380px;
  max-width: calc(var(--wolne) - 24px);
  padding: 10px 14px 11px 18px;
  translate: -50%;
}

.tresc {
  display: grid;
  flex: 1;
  gap: 6px;
  min-width: 0;
}

.gora {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font: 800 25px/1 var(--napis);
}

.miara {
  height: 13px;
  background: repeating-linear-gradient(90deg, rgb(255 255 255 / 0.17) 0 9px, transparent 9px 12px);
}

.miara i {
  display: block;
  height: 100%;
  background: repeating-linear-gradient(90deg, var(--zolty) 0 9px, transparent 9px 12px);
  transition: width 0.2s linear;
}

.pilne .miara i {
  background: repeating-linear-gradient(90deg, #ff6f55 0 9px, transparent 9px 12px);
}

.dol {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 7px;
  font: 700 18px/1 var(--napis);
}

.guzik {
  margin-bottom: 2px;
}

.spad-enter-active,
.spad-leave-active {
  transition:
    translate 0.4s var(--sprezyna),
    opacity 0.2s;
}

.spad-enter-from,
.spad-leave-to {
  opacity: 0;
  translate: -50% -70px;
}

/* Na telefonie u góry stoją pieniądze i mapka, więc odliczanie idzie pod nie, tak jak pościg */
.ciasno .proba {
  top: calc(var(--gora) + 240px);
  left: 50%;
  width: calc(100vw - var(--lewo) - var(--prawo));
}

.lezy .proba {
  top: var(--gora);
  width: 340px;
}

.ciasno.panel .proba {
  visibility: hidden;
}
</style>
