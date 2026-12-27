<script setup lang="ts">
import {computed, ref} from 'vue'
import {cleanName, NAME_LENGTH} from '../../shared/characters.ts'
import type {Face} from '../art/types.ts'
import {profile} from '../profile.ts'
import {ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Postac from './Postac.vue'
import Szafa from './Szafa.vue'
import {uklad} from './uklad.ts'

/** Wejście do gry: postać stoi przed zamkniętymi rogatkami, a przycisk je podnosi */
const emit = defineEmits<{graj: []}>()

const mina = ref<Face>('idle')
let spokoj = 0
const otwarte = computed(() => ui.phase !== 'start')
const imie = ref(profile.name)

function ucieszSie(): void {
  mina.value = 'happy'
  clearTimeout(spokoj)
  spokoj = window.setTimeout(() => (mina.value = 'idle'), 1200)
}

function graj(): void {
  if (otwarte.value) return
  profile.name = cleanName(imie.value, profile.name)
  imie.value = profile.name
  mina.value = 'happy'
  emit('graj')
}
</script>

<template>
  <main class="start" :class="{ciasno: uklad.ciasno, lezy: uklad.lezy, otwarte}" data-nawigacja>
    <!-- Droga, tor i rogatki: jedyny obrazek na tej stronie i od razu cały pomysł gry -->
    <svg class="krajobraz" viewBox="0 0 1200 800" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <path fill="#cfe8f1" d="M0 0h1200v800H0z" />
      <circle cx="905" cy="150" r="58" fill="#fff6d2" />
      <path
        fill="#fff"
        opacity=".9"
        d="M110 170h190a34 34 0 0 0-10-66 52 52 0 0 0-98-14 40 40 0 0 0-64 22 30 30 0 0 0-18 58zM610 250h150a26 26 0 0 0-8-51 42 42 0 0 0-78-10 32 32 0 0 0-50 17 23 23 0 0 0-14 44z"
      />
      <path fill="#7fb045" d="M0 470c180-60 330-50 520-18s430 30 680-32v380H0z" />
      <path
        fill="#5a9a45"
        d="M0 470c40-30 80-30 120-14 30-34 80-30 110-6 40-22 80-12 100 4-120 0-220 10-330 40zM880 462c30-40 80-40 104-14 34-34 86-30 110-2 40-16 80-14 106 0v14c-110 22-210 24-320 14z"
      />
      <path fill="#f2cf2e" d="M0 520c200-46 420-34 600-12s400 20 600-22v314H0z" />
      <path fill="#e0b62a" d="M0 566c260-34 480-20 660-8s360 6 540-18v260H0z" opacity=".55" />
      <path fill="#a98a5c" d="M0 640h1200v160H0z" />
      <path fill="#8a7a68" d="M0 652h1200v36H0z" />
      <g fill="#5b3a1f">
        <path v-for="n in 30" :key="n" :d="`M${n * 42 - 40} 654h20v28h-20z`" />
      </g>
      <path fill="#39404d" d="M0 658h1200v6H0zM0 672h1200v6H0z" />
      <path fill="#4d5566" d="M0 700h1200v100H0z" />
      <path
        fill="#f7f5ee"
        d="M20 748h90v8H20zM200 748h90v8h-90zM380 748h90v8h-90zM560 748h90v8h-90zM740 748h90v8h-90zM920 748h90v8h-90zM1100 748h90v8h-90z"
      />
    </svg>

    <div class="scena">
      <h1>Rogatki</h1>
      <p class="opis">Budujesz tory i miasta w jednym świecie ze wszystkimi, a kierowcy i tak utkną ci na przejeździe.</p>

      <div class="peron">
        <label class="tablica imie">
          <span>Twoje imię</span>
          <input
            v-model="imie"
            :maxlength="NAME_LENGTH"
            :disabled="otwarte"
            autocomplete="nickname"
            spellcheck="false"
            enterkeyhint="go"
            @keydown.enter="graj"
          />
        </label>
        <Postac class="ludek" :look="profile.look" :mina="mina" />
        <div class="szlaban" aria-hidden="true"><i /><b /></div>
      </div>
    </div>

    <section class="przebieralnia">
      <Szafa v-if="!otwarte" @zmiana="ucieszSie" />
      <p v-else class="laczenie" role="status">Szlaban idzie w górę, łączymy ze światem…</p>
      <button type="button" class="graj" :disabled="otwarte" data-start @click="graj">
        {{ otwarte ? 'Chwila' : 'Graj' }} <Ikona v-if="!otwarte" znak="dalej" />
      </button>
    </section>
  </main>
</template>

<style scoped>
.start {
  position: absolute;
  z-index: 10;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr minmax(420px, 520px);
  overflow: hidden;
  background: #cfe8f1;
}

.krajobraz {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.scena {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: calc(var(--gora) + 16px) 24px 0 64px;
}

/* Podniesiony szlaban przechodzi za napisami */
h1,
.opis {
  position: relative;
  z-index: 1;
}

h1 {
  color: var(--granat);
  font-size: clamp(84px, 11vw, 168px);
  font-weight: 800;
  line-height: 0.8;
  letter-spacing: -0.01em;
}

.opis {
  max-width: 24em;
  margin-top: 18px;
  color: var(--granat);
  font-size: 19px;
  font-weight: 550;
  line-height: 1.35;
  text-wrap: pretty;
}

.peron {
  position: absolute;
  right: 0;
  bottom: 13.5%;
  left: 0;
  height: min(52%, 420px);
}

.imie {
  position: absolute;
  bottom: 40%;
  left: 72px;
  width: min(430px, 48%);
  padding: 12px 20px 14px;
  cursor: text;
}

/* Nogi tablicy */
.imie::before,
.imie::after {
  position: absolute;
  z-index: -1;
  top: 100%;
  width: 12px;
  height: 200px;
  background: #5d6674;
  content: '';
}

.imie::before {
  left: 36px;
}

.imie::after {
  right: 36px;
}

.imie span {
  display: block;
  font: 600 18px/1 var(--napis);
  opacity: 0.85;
}

.imie input {
  width: 100%;
  padding: 0;
  border: 0;
  border-bottom: 2px dashed rgb(255 255 255 / 0.55);
  background: transparent;
  color: #fff;
  font: 750 46px/1.05 var(--napis);
}

.imie input:focus {
  border-bottom-color: var(--zolty);
  outline: none;
  box-shadow: none;
}

.ludek {
  position: absolute;
  bottom: 0;
  left: calc(76px + min(430px, 48%));
  width: auto;
  height: 82%;
  aspect-ratio: 400 / 610;
}

/* Rogatka: słupek z lewej, ramię z przeciwwagą obraca się na sworzniu */
.szlaban {
  position: absolute;
  bottom: -5%;
  left: max(20px, calc(var(--lewo) + 8px));
  width: 34px;
  height: 38%;
}

.szlaban i {
  position: absolute;
  inset: 0;
  border-radius: 4px 4px 0 0;
  background: repeating-linear-gradient(#f7f5ee 0 22px, var(--czerwien) 22px 44px);
  box-shadow: 0 0 0 3px #39404d;
}

.szlaban b {
  position: absolute;
  top: 14px;
  left: -18px;
  width: 57vw;
  height: 26px;
  border-radius: 4px 13px 13px 4px;
  background: repeating-linear-gradient(110deg, var(--czerwien) 0 44px, #f7f5ee 44px 88px);
  box-shadow: 0 0 0 3px #39404d;
  transform-origin: 35px 50%;
  transition: rotate 1.1s cubic-bezier(0.5, 0, 0.3, 1.15);
}

.otwarte .szlaban b {
  rotate: -90deg;
}

.przebieralnia {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: calc(var(--gora) + 8px) calc(var(--prawo) + 16px) calc(var(--dol) + 8px) 20px;
  background: var(--biel);
}

.przebieralnia .szafa {
  flex: 1;
}

.laczenie {
  flex: 1;
  align-content: center;
  font: 700 30px/1.1 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.graj {
  --ikona: 30px;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 78px;
  border: 0;
  border-bottom: 5px solid var(--druk);
  background: var(--zolty);
  color: var(--druk);
  font: 800 44px/1 var(--napis);
}

.graj:hover:not(:disabled) {
  background: #ffd83a;
}

.graj:active:not(:disabled) {
  translate: 0 2px;
}

.graj:disabled {
  opacity: 0.75;
}

.start.ciasno:not(.lezy) {
  grid-template-rows: 46dvh 1fr;
  grid-template-columns: 1fr;
}

.ciasno .krajobraz {
  height: 46dvh;
}

.ciasno .scena {
  padding: calc(var(--gora) + 2px) 16px 0;
}

.ciasno h1 {
  font-size: 68px;
}

.ciasno .opis {
  margin-top: 8px;
  font-size: 16px;
  line-height: 1.25;
}

.ciasno .peron {
  bottom: 12%;
  height: 50%;
}

.ciasno .imie {
  right: 12px;
  left: auto;
  bottom: 42%;
  width: 58%;
  padding: 8px 14px 9px;
}

.ciasno .imie input {
  font-size: 28px;
}

.ciasno .ludek {
  left: 13%;
  height: 100%;
}

.ciasno .szlaban {
  bottom: -9%;
  left: 12px;
  width: 20px;
  height: 40%;
}

.ciasno .szlaban b {
  top: 8px;
  left: -10px;
  width: 78vw;
  height: 17px;
  transform-origin: 20px 50%;
}

.ciasno .przebieralnia {
  gap: 8px;
  padding: 6px 14px var(--dol);
}

.ciasno .graj {
  min-height: 60px;
  font-size: 34px;
}

.start.lezy {
  grid-template-columns: 1fr 52vw;
}

.lezy .krajobraz {
  height: 100%;
}

.lezy h1 {
  font-size: 58px;
}

.lezy .opis {
  font-size: 15px;
}

.lezy .przebieralnia {
  padding: var(--gora) var(--prawo) 8px 14px;
}

.lezy .graj {
  min-height: 50px;
  font-size: 30px;
}

/* Losowanie staje obok „Graj”, żeby zwierzęta zmieściły się bez przewijania */
.lezy .przebieralnia :deep(.losuj) {
  position: absolute;
  bottom: 8px;
  left: 14px;
  min-height: 50px;
}

.lezy .graj {
  margin-left: 158px;
}
</style>
