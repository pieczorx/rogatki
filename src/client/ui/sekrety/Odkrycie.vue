<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue'
import {isSekret, PUNKTY_ZA_SEKRET, SEKRET_IDS, type SekretId, sekretOf} from '../../../shared/sekrety/index.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {audio} from '../../audio/audio.ts'
import {openPanel, ui} from '../../state.ts'
import {sypnijZ} from '../konfetti.ts'
import Stempel from '../Stempel.vue'
import {ileZIlu} from './dzialy.ts'
import Obrazek from './Obrazek.vue'

/** Chwila odkrycia: kartka z dziennika wpada na ekran, dostaje stempel i odlatuje. Kliknięta otwiera dziennik na swojej stronie. */
const POKAZ_MS = 5600
const kolejka = ref<SekretId[]>([])
/** Awans zajmuje to samo miejsce na środku i ma pierwszeństwo (Nagrody.vue), więc kartka czeka, aż zniknie */
const AWANS_MS = 5400
/** Punkty za sekret przychodzą tuż po nim i same mogą dać awans, dlatego kartka wchodzi z małym opóźnieniem */
const ODDECH_MS = 300
const awans = ref(false)
const teraz = computed(() => (awans.value ? undefined : kolejka.value[0]))
/** Który to z kolei; liczba nie rośnie, gdy w trakcie wpadnie następny */
const numer = computed(() => (teraz.value ? (ui.me?.sekrety.indexOf(teraz.value) ?? 0) + 1 : 0))
const karta = ref<HTMLElement>()
let znane: {gracz: number; mam: ReadonlySet<SekretId>} | null = null
let budzik = 0
let poAwansie = 0

// To, z czym gracz wszedł do gry, nie jest odkryciem. Karta otwarta sprzed aktualizacji może też nie znać najnowszych sekretów.
watch(
  () => ui.me?.sekrety,
  sekrety => {
    const {me} = ui
    if (!me || !sekrety) return
    const nowe = znane?.gracz === me.id ? sekrety.filter(id => isSekret(id) && !znane!.mam.has(id)) : []
    if (nowe.length) window.setTimeout(() => kolejka.value.push(...nowe), ODDECH_MS)
    znane = {gracz: me.id, mam: new Set(sekrety)}
  },
  {immediate: true}
)

watch(
  () => ui.me?.level,
  (jest, bylo) => {
    if (jest === undefined || bylo === undefined || jest <= bylo) return
    awans.value = true
    clearTimeout(poAwansie)
    poAwansie = window.setTimeout(() => (awans.value = false), AWANS_MS)
  }
)

async function pokaz(): Promise<void> {
  audio.play('zbierz', {volume: 0.8, rate: 0.82})
  audio.play('pieczatka', {volume: 0.7, delay: 0.95})
  await nextTick()
  sypnijZ(karta.value, {ile: 46, sila: 560, rozrzut: 2.6})
}
watch(teraz, id => {
  clearTimeout(budzik)
  if (!id) return
  void pokaz()
  budzik = window.setTimeout(dalej, POKAZ_MS)
})
function dalej(): void {
  kolejka.value.shift()
}
function otworz(): void {
  const id = teraz.value
  kolejka.value = []
  openPanel({kind: 'sekrety', ...(id && {id})})
}
onBeforeUnmount(() => {
  clearTimeout(budzik)
  clearTimeout(poAwansie)
})
</script>

<template>
  <Transition name="odkrycie" mode="out-in">
    <button
      v-if="teraz"
      :key="teraz"
      ref="karta"
      type="button"
      class="odkrycie"
      :aria-label="tr('Sekret odkryty: {co}', {co: tr(sekretOf(teraz).nazwa)})"
      @click="otworz"
    >
      <span class="promienie" aria-hidden="true" />
      <span class="tekst">
        <small>{{ tr('Sekret odkryty') }}</small>
        <strong>{{ tr(sekretOf(teraz).nazwa) }}</strong>
        <span>{{ tr(sekretOf(teraz).opis) }}</span>
        <b class="liczba">{{ ileZIlu(numer, SEKRET_IDS.length) }} · {{ tr('+{n} pkt', {n: PUNKTY_ZA_SEKRET}) }}</b>
      </span>
      <span class="obraz"><Obrazek :id="teraz" :szer="150" :wys="132" /></span>
      <Stempel class="znaczek" :napis="tr('Do dziennika')" />
    </button>
  </Transition>
</template>

<style scoped>
.odkrycie {
  position: absolute;
  top: max(84px, calc(env(safe-area-inset-top) + 74px));
  left: calc(var(--wolne, 100vw) / 2);
  display: grid;
  grid-template-columns: 158px minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  width: min(480px, calc(var(--wolne, 100vw) - 24px));
  padding: 12px 20px 14px 10px;
  border: 0;
  border-radius: 18px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 6px 0 var(--linia),
    0 24px 44px -14px rgb(9 18 38 / 0.75);
  color: var(--druk);
  text-align: left;
  pointer-events: auto;
  translate: -50%;
}

/* Promienie chodzą powoli za obrazkiem, przycięte do kartki */
.promienie {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  corner-shape: bevel;
}

.promienie::before {
  position: absolute;
  top: 50%;
  left: 89px;
  width: 460px;
  height: 460px;
  background: repeating-conic-gradient(rgb(255 200 61 / 0.5) 0 15deg, transparent 15deg 30deg);
  content: '';
  mask: radial-gradient(closest-side, #000 12%, transparent 62%);
  translate: -50% -50%;
  animation: krec 22s linear infinite;
}

@keyframes krec {
  to {
    rotate: 1turn;
  }
}

.obraz {
  position: relative;
  grid-row: 1;
  grid-column: 1;
  display: grid;
  place-items: center;
  height: 136px;
  animation: wyskocz 0.7s 0.18s var(--sprezyna) backwards;
}

@keyframes wyskocz {
  from {
    opacity: 0;
    rotate: -24deg;
    scale: 0.2;
  }
}

.tekst {
  position: relative;
  grid-row: 1;
  grid-column: 2;
  display: grid;
  gap: 4px;
  font-size: 15.5px;
  line-height: 1.28;
  text-wrap: pretty;
}

.tekst small {
  color: var(--czerwien-c);
  font: 760 18px/1 var(--napis);
}

.tekst strong {
  font: 800 31px/0.96 var(--napis);
}

.tekst b {
  margin-top: 4px;
  color: var(--nowe);
  font: 760 20px/1 var(--napis);
}

.znaczek {
  position: absolute;
  right: -12px;
  bottom: -20px;
  background: rgb(255 253 246 / 0.86);
  font-size: 23px;
  animation-delay: 0.9s;
  animation-fill-mode: backwards;
}

.odkrycie-enter-from {
  opacity: 0;
  rotate: -5deg;
  scale: 0.7;
  translate: -50% -90px;
}

.odkrycie-leave-to {
  opacity: 0;
  scale: 0.3;
  translate: calc(-50% + 36vw) -24vh;
}

.odkrycie-enter-active {
  transition: all 0.6s var(--sprezyna);
}

.odkrycie-leave-active {
  transition: all 0.38s ease-in;
}

.ciasno .odkrycie {
  grid-template-columns: 112px minmax(0, 1fr);
  gap: 10px;
  padding: 8px 14px 12px 6px;
}

.ciasno .promienie::before {
  left: 62px;
}

.ciasno .obraz {
  height: 104px;
}

.ciasno .tekst {
  font-size: 14.5px;
}

.ciasno .tekst strong {
  font-size: 26px;
}

.ciasno .znaczek {
  right: 6px;
  font-size: 20px;
}

.lezy .odkrycie {
  top: 8px;
}

@media (prefers-reduced-motion: reduce) {
  .promienie::before,
  .obraz {
    animation: none;
  }
}
</style>
