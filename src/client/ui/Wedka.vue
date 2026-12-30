<script setup lang="ts">
import {computed} from 'vue'
import {CALM, fishOf} from '../../shared/fish.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {party, pressRod, reelIn} from '../party.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import Skarb from './Skarb.vue'
import {zl} from './slowa.ts'
import Stempel from './Stempel.vue'

/** Łowienie jednym przyciskiem. Rybę widać na torze do brzegu, a żyłkę trzeba utrzymać w zielonym polu. */
const w = computed(() => party.rod)
const hol = computed(() => w.value?.pull?.now ?? null)
const zlow = computed(() => w.value?.catch ?? null)
const ryba = computed(() => (zlow.value ? fishOf(zlow.value.fish) : null))
const napiecie = computed(() => {
  const t = hol.value?.tension ?? 0
  return t < CALM[0] ? 'luz' : t > CALM[1] ? 'mocno' : 'dobrze'
})
const stuka = computed(() => w.value?.state === 'bierze' || w.value?.state === 'hol')
</script>

<template>
  <div v-if="w" class="wedka" :class="{poklad: ui.me?.statek != null}">
    <!-- Cały ekran jest przyciskiem, bo branie trwa sekundę i nie ma czasu celować -->
    <button v-if="stuka" type="button" class="lapacz" tabindex="-1" :aria-label="tr('Ciągnij')" @pointerdown.prevent="pressRod" />

    <div v-if="w.state === 'czeka'" class="karta szklo czekaj" role="status">
      <svg viewBox="0 0 60 44" aria-hidden="true">
        <path fill="#7fc3e0" d="M0 28q7.500-6 15 0t15 0 15 0 15 0v16H0z" />
        <g class="splawik">
          <path fill="#fbf6ea" d="M26 20h8v8l-4 5-4-5z" />
          <path fill="#e2543c" d="M26 20l2-9h4l2 9z" />
          <path fill="#1b2338" d="M29.200 3h1.600v8h-1.600z" />
        </g>
        <path fill="#4f9cc0" d="M0 33q7.500-6 15 0t15 0 15 0 15 0v11H0z" />
      </svg>
      <strong>{{ w.ice ? tr('Zimno. Czekaj.') : tr('Czekaj, aż pociągnie') }}</strong>
      <button type="button" class="zwin" @click="reelIn">{{ tr('Zwiń') }}</button>
    </div>

    <div v-else-if="w.state === 'bierze'" class="bierze" role="alert">
      <b class="plakat">{{ tr('Zacinaj!') }} <Klawisz :k="tr('Spacja')" pad="krzyzyk" /></b>
    </div>

    <div v-else-if="hol" class="karta szklo hol" :class="napiecie">
      <div class="droga" role="progressbar" :aria-label="tr('Droga ryby do brzegu')" :aria-valuenow="Math.round((1 - hol.far) * 100)">
        <i class="brzeg" />
        <span class="ryba" :style="{left: `${6 + hol.far * 84}%`}"><Ikona znak="ryba" /></span>
      </div>
      <div
        class="zylka"
        :style="{'--od': CALM[0], '--do': CALM[1]}"
        role="meter"
        :aria-label="tr('Napięcie żyłki')"
        :aria-valuenow="Math.round(hol.tension * 100)"
      >
        <i class="pole-dobre" />
        <i class="wskaznik" :style="{left: `${Math.min(1, hol.tension) * 100}%`}" />
      </div>
      <p>
        <strong>{{ napiecie === 'luz' ? tr('Ciągnij!') : napiecie === 'mocno' ? tr('Puść, bo pęknie!') : tr('Tak trzymaj') }}</strong>
        <Klawisz :k="tr('Spacja')" pad="krzyzyk" />
      </p>
    </div>

    <div v-else class="karta wynik" :class="zlow ? 'plakat' : 'szklo'" role="status">
      <template v-if="zlow && ryba">
        <Skarb :ryba="zlow.fish" :szer="230" :wys="118" />
        <h2>{{ tr(ryba.name) }}</h2>
        <p class="liczby liczba"><span>{{ zlow.size }} cm</span> <span v-if="zlow.price">+{{ zl(zlow.price) }}</span></p>
        <p>{{ tr(ryba.joke) }}</p>
        <Stempel v-if="zlow.record || zlow.best" class="rekord" :napis="zlow.record ? tr('Rekord!') : tr('Największa')" maly />
      </template>
      <template v-else>
        <h2>{{ w.lost === 'zerwana' ? tr('Żyłka pękła') : tr('Uciekła') }}</h2>
        <p>{{ w.lost === 'zerwana' ? tr('Ryba ma teraz kolczyk.') : tr('Podobno była ogromna.') }}</p>
      </template>
      <div class="rzad">
        <button type="button" class="guzik pelny" @click="pressRod">{{ tr('Jeszcze raz') }}</button>
        <button type="button" class="guzik" @click="reelIn">{{ tr('Wystarczy') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wedka {
  position: absolute;
  z-index: 4;
  inset: 0;
  pointer-events: none;
}

.lapacz {
  position: absolute;
  inset: 0;
  border: 0;
  background: none;
  touch-action: none;
}

.karta {
  --faza: 14px;
  position: absolute;
  bottom: 190px;
  left: 50%;
  translate: -50%;
  animation: wyskocz 0.45s var(--sprezyna);
}

@keyframes wyskocz {
  from {
    opacity: 0;
    scale: 0.7;
  }
}

.czekaj {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 8px 8px 14px;
  font: 720 23px/1 var(--napis);
}

.czekaj svg {
  width: 66px;
}

.splawik {
  animation: kolysz 2.2s ease-in-out infinite;
  transform-origin: 30px 28px;
}

@keyframes kolysz {
  50% {
    rotate: 7deg;
    translate: 0 3px;
  }
}

.zwin {
  min-width: 64px;
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.16);
  color: #fff;
  font: 680 19px/1 var(--napis);
}

.zwin:hover {
  background: rgb(255 255 255 / 0.28);
}

.bierze {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 12px var(--zolty);
  animation: miga 0.28s steps(2) infinite;
}

@keyframes miga {
  50% {
    box-shadow: inset 0 0 0 12px var(--czerwien);
  }
}

.bierze b {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: -16vh;
  padding: 14px 34px 16px;
  font: 860 clamp(48px, 9vw, 84px) / 0.9 var(--napis);
  animation: trzesie 0.16s linear infinite;
}

@keyframes trzesie {
  25% {
    translate: -5px 3px;
    rotate: -1.5deg;
  }
  75% {
    translate: 5px -3px;
    rotate: 1.5deg;
  }
}

.hol {
  display: grid;
  gap: 11px;
  width: min(480px, 100vw - 24px);
  padding: 14px 20px 13px;
}

.droga {
  position: relative;
  height: 44px;
  border-radius: 9px;
  corner-shape: bevel;
  background: linear-gradient(90deg, #d9bd7c 0 9%, #8fcbe0 9% 24%, #4a94ba 24% 60%, #2b6a94 60%);
}

.brzeg {
  position: absolute;
  bottom: 100%;
  left: 2.5%;
  width: 4px;
  height: 0;
}

.ryba {
  --ikona: 34px;
  position: absolute;
  top: 5px;
  color: #fff;
  translate: -50%;
  animation: pluska 0.5s ease-in-out infinite;
}

.mocno .ryba {
  animation-duration: 0.16s;
}

@keyframes pluska {
  50% {
    translate: -50% 3px;
    rotate: -9deg;
  }
}

.zylka {
  position: relative;
  height: 30px;
  border-radius: 7px;
  corner-shape: bevel;
  background: linear-gradient(90deg, #7f8ba3 calc(var(--od) * 100%), #45a772 0 calc(var(--do) * 100%), #e2543c 0);
}

.pole-dobre {
  position: absolute;
  inset: 0 calc((1 - var(--do)) * 100%) 0 calc(var(--od) * 100%);
  background: repeating-linear-gradient(115deg, rgb(255 255 255 / 0.16) 0 9px, transparent 9px 18px);
}

.wskaznik {
  position: absolute;
  top: -7px;
  width: 14px;
  height: 44px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #fff;
  box-shadow:
    0 0 0 3px var(--druk),
    0 4px 6px rgb(0 0 0 / 0.4);
  translate: -50%;
}

.hol p {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font: 780 27px/1 var(--napis);
}

.hol.mocno {
  animation: trzesie 0.16s linear infinite;
}

.mocno p {
  color: #ffb4a4;
}

.wynik {
  display: grid;
  justify-items: center;
  gap: 5px;
  width: min(360px, 100vw - 24px);
  padding: 16px 20px 18px;
  text-align: center;
  pointer-events: auto;
}

.wynik h2 {
  font-size: 40px;
  font-weight: 840;
}

.liczby {
  display: flex;
  gap: 18px;
  font: 780 26px/1 var(--napis);
}

.wynik .rzad {
  justify-content: center;
  margin-top: 9px;
}

.rekord {
  position: absolute;
  top: 16px;
  right: 14px;
  background: rgb(255 255 255 / 0.55);
  font-size: 22px;
}

/* Na telefonie karta stoi wyżej, bo dół zajmują podpowiedzi i kciuk */
.ciasno .karta {
  bottom: 250px;
}

/* Na statku podpowiedzi stoją nad zegarami */
.poklad .karta {
  bottom: 268px;
}

.ciasno .poklad .karta {
  bottom: 330px;
}

.lezy .karta,
.lezy .poklad .karta {
  bottom: 86px;
}

.lezy .wynik :deep(.skarb) {
  display: none;
}
</style>
