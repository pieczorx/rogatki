<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {klapa} from './klapa.ts'

/** Most zwodzony pod nogami: szlaban opada razem z odliczaniem, a kto nie zszedł, ten widzi, jak wisi */
const ZARTY = [
  tr('Opadnie, gdy przepłynie statek.'),
  tr('Widok za darmo. Bilet w dół też.'),
  tr('Kapitan macha. Odmachasz później.'),
  tr('Nogami można przebierać. To nic nie da.')
]
const CO_ILE = 4200
const wisi = computed(() => klapa.stan === 'wisi')
const nr = ref(0)
let zegar = 0
watch(
  wisi,
  tak => {
    clearInterval(zegar)
    nr.value = 0
    if (tak) zegar = window.setInterval(() => nr.value++, CO_ILE)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearInterval(zegar))
const zart = computed(() => ZARTY[nr.value % ZARTY.length]!)
</script>

<template>
  <Transition name="spad">
    <div v-if="klapa.stan" class="klapa szklo" :class="{wisi, zaraz: !wisi && klapa.sekund <= 2}" role="alert">
      <svg class="scena" viewBox="0 0 64 52" aria-hidden="true">
        <path class="woda" d="M0 46q4-3 8 0t8 0 8 0 8 0 8 0 8 0 8 0 8 0v6H0z" />
        <template v-if="wisi">
          <g class="przeslo"><rect x="8" y="39" width="38" height="4.4" rx="1" /></g>
          <rect class="filar" x="42" y="39" width="9" height="13" />
          <g class="ktos">
            <path d="M0 0v9M-3.4 0 0 9.5 3.4 0" />
            <circle cx="0" cy="6" r="3.7" />
            <path d="M0 9v11" class="tulow" />
            <path d="M0 20v9" class="noga" />
            <path d="M0 20v9" class="noga druga" />
          </g>
        </template>
        <template v-else>
          <rect class="przeslo" x="0" y="39" width="64" height="4.4" />
          <rect class="slup" x="52" y="15" width="6" height="25" rx="1" />
          <g :style="{transform: `rotate(${(1 - klapa.czesc) * 62}deg)`}" class="ramie">
            <rect x="4" y="16.5" width="52" height="5" rx="2.4" />
            <path d="M12 16.5h7v5h-7zM26 16.5h7v5h-7zM40 16.5h7v5h-7z" />
          </g>
        </template>
      </svg>
      <div class="tresc">
        <b>{{ wisi ? tr('Trzymasz się mostu') : klapa.stan === 'zjedz' ? tr('Zjedź z mostu!') : tr('Zejdź z mostu!') }}</b>
        <span>{{ wisi ? zart : tr('Zaraz idzie w górę, bo płynie statek.') }}</span>
      </div>
      <span v-if="!wisi" class="ile liczba" role="timer">{{ klapa.sekund }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.klapa {
  --faza: 12px;
  position: absolute;
  z-index: 3;
  top: var(--gora);
  left: calc(var(--wolne) / 2);
  display: flex;
  align-items: center;
  gap: 13px;
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  padding: 16px 20px 11px 13px;
  overflow: hidden;
  translate: -50%;
}

/* Taśma jak na rogatce: czerwono-biała, a gdy już się wisi, niebieska jak woda w dole */
.klapa::before {
  position: absolute;
  inset: 0 0 auto;
  height: 7px;
  background: repeating-linear-gradient(-55deg, #e2453c 0 13px, #fbf3df 13px 26px);
  content: '';
}

.wisi::before {
  background: repeating-linear-gradient(-55deg, #4b9fd2 0 13px, #a9dcf2 13px 26px);
}

.scena {
  flex: none;
  width: 72px;
  height: 58px;
  overflow: visible;
}

.woda {
  fill: #4b9fd2;
}

.przeslo {
  fill: #b98a55;
}

.filar {
  fill: #b8a688;
}

.slup {
  fill: #fbf3df;
}

.ramie {
  transform-origin: 55px 19px;
  transition: transform 0.25s linear;
}

.ramie rect {
  fill: #fbf3df;
}

.ramie path {
  fill: #e2453c;
}

g.przeslo {
  rotate: 72deg;
  transform-origin: 45px 41px;
}

.ktos {
  transform: translate(31px, 4px);
  animation: dynda 1.5s ease-in-out infinite alternate;
}

.ktos path {
  fill: none;
  stroke: #ffc83d;
  stroke-linecap: round;
  stroke-width: 3;
}

.ktos circle {
  fill: #ffe0b8;
}

.ktos .tulow {
  stroke-width: 5.4;
}

.noga {
  transform-origin: 0 20px;
  animation: majta 0.42s ease-in-out infinite alternate;
}

.druga {
  animation-delay: -0.42s;
}

@keyframes dynda {
  from {
    rotate: -7deg;
  }
  to {
    rotate: 7deg;
  }
}

@keyframes majta {
  from {
    rotate: -34deg;
  }
  to {
    rotate: 34deg;
  }
}

.tresc {
  display: grid;
  gap: 5px;
  min-width: 0;
}

.tresc b {
  font: 820 29px/0.95 var(--napis);
}

.tresc span {
  color: #d5e0f2;
  font: 650 18px/1.1 var(--napis);
}

.ile {
  min-width: 1.1ch;
  margin-left: 4px;
  color: var(--zolty);
  font: 860 54px/0.8 var(--napis);
  text-align: center;
}

.zaraz .ile {
  color: #ff6f55;
  animation: puls 0.5s ease-in-out infinite alternate;
}

@keyframes puls {
  to {
    scale: 1.14;
  }
}

.spad-enter-active,
.spad-leave-active {
  transition:
    translate 0.35s var(--sprezyna),
    opacity 0.2s;
}

.spad-enter-from,
.spad-leave-to {
  opacity: 0;
  translate: -50% -70px;
}

/* Na telefonie u góry stoją pieniądze, mapka i menu. Wisi się nieraz minutę, więc nic z tego nie może zniknąć pod spodem. */
.ciasno .klapa {
  top: calc(var(--gora) + 256px);
  left: 50%;
  gap: 10px;
  width: calc(100vw - var(--lewo) - var(--prawo));
  max-width: 380px;
  padding: 15px 13px 10px 10px;
}

.ciasno .scena {
  width: 58px;
  height: 47px;
}

.ciasno .tresc {
  flex: 1;
}

.ciasno .tresc b {
  font-size: 25px;
}

.ciasno .tresc span {
  font-size: 17px;
}

.ciasno .ile {
  font-size: 46px;
}

.lezy .klapa {
  top: var(--gora);
  width: max-content;
}

.ciasno.panel .klapa {
  visibility: hidden;
}

@media (prefers-reduced-motion: reduce) {
  .ktos,
  .noga,
  .zaraz .ile {
    animation: none;
  }
}
</style>
