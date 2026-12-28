<script setup lang="ts">
import {computed, onBeforeUnmount, ref, useTemplateRef, watch} from 'vue'
import {GOALS} from '../../shared/goals.ts'
import {locale, tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel, ui} from '../state.ts'
import Bryla from './Bryla.vue'
import {brylaCelu} from './cele.ts'
import {sypnijZ} from './konfetti.ts'
import {liczba, zl} from './slowa.ts'
import Stempel from './Stempel.vue'
import Tor from './Tor.vue'
import {uklad} from './uklad.ts'

/** Jedna rzecz do zrobienia i tor, którego przybywa. Podpowiedź pokazuje się na początku, a potem pod kursorem. */
const pokazany = ref(ui.me?.goal ?? 0)
const stempel = ref(false)
const kiedy = ref('')
const swiezy = ref(true)
const karta = useTemplateRef('karta')
let budzik = 0
let zwin = 0

const zwinPozniej = (): void => {
  swiezy.value = true
  clearTimeout(zwin)
  zwin = window.setTimeout(() => (swiezy.value = false), 14_000)
}
zwinPozniej()

watch(
  () => ui.me?.goal,
  (teraz, przedtem) => {
    if (teraz === undefined) return
    clearTimeout(budzik)
    if (przedtem === undefined || teraz <= przedtem) {
      stempel.value = false
      pokazany.value = teraz
      return
    }
    // Zrobiony cel zostaje na oczach, dopóki nie wyschnie na nim tusz
    pokazany.value = teraz - 1
    kiedy.value = new Date().toLocaleDateString(locale(), {day: 'numeric', month: 'short'})
    stempel.value = true
    // Skrawki lecą w chwili, gdy pieczątka uderza w kartkę
    setTimeout(() => sypnijZ(karta.value, {ile: 54, sila: 760, rozrzut: 1.5}), 190)
    budzik = window.setTimeout(() => {
      stempel.value = false
      pokazany.value = teraz
      zwinPozniej()
    }, 3000)
  }
)
onBeforeUnmount(() => {
  clearTimeout(budzik)
  clearTimeout(zwin)
})

const cel = computed(() => GOALS[pokazany.value])
const ile = computed(() => {
  const c = cel.value
  return c ? (stempel.value ? c.count : Math.min(c.count, Math.floor(ui.me?.stats[c.stat] ?? 0))) : 0
})
/** Pierwsze trzy cele uczą gry, więc ich podpowiedź nie znika. W kabinie i na telefonie ważniejszy jest świat. */
const jak = computed(() => !stempel.value && !ui.drive && (swiezy.value || (pokazany.value < 3 && !uklad.ciasno)))
</script>

<template>
  <button ref="karta" type="button" class="cel szklo" :class="{zaliczony: stempel, jak}" @click="openPanel({kind: 'cele'})">
    <Transition name="zmiana" mode="out-in">
      <span v-if="cel" :key="pokazany" class="druk">
        <Bryla class="figurka" :znak="brylaCelu(cel.stat)" :wys="uklad.ciasno ? 46 : 58" />
        <span class="tekst">
          <strong>{{ tr(cel.text) }}</strong>
          <span class="postep">
            <Tor :ile="ile" :z="cel.count" :opis="tr(cel.text)" />
            <span class="ile liczba"><b>{{ liczba(ile) }}</b>/{{ liczba(cel.count) }}</span>
          </span>
        </span>
        <span class="rozwijane">
          <span class="stopka">
            <span>{{ tr(cel.hint) }}</span>
            <span class="nagroda liczba sciete">+{{ zl(cel.reward) }}</span>
          </span>
        </span>
      </span>
      <span v-else key="koniec" class="druk koniec">
        <Bryla class="figurka" znak="ranking" :wys="uklad.ciasno ? 46 : 58" />
        <span class="tekst"><strong>{{ tr('Wszystkie cele zaliczone') }}</strong> {{ tr('Dalej jedziesz po swojemu.') }}</span>
      </span>
    </Transition>
    <Stempel v-if="stempel" class="stempel" :napis="tr('Zaliczone')" :data="kiedy" />
  </button>
</template>

<style scoped>
.cel {
  --faza: 14px;
  position: relative;
  display: block;
  width: 316px;
  margin-top: 8px;
  padding: 8px 14px 8px 8px;
  border: 0;
  text-align: left;
  transition:
    background 0.3s,
    translate 0.35s var(--sprezyna);
}

.cel:hover {
  background: var(--szklo-j);
}

.cel:active {
  translate: 0 2px;
}

.druk {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  column-gap: 10px;
}

.tekst {
  display: grid;
  gap: 4px;
  font-size: 15px;
  line-height: 1.25;
}

strong {
  font: 760 22px/1 var(--napis);
  text-wrap: balance;
}

.postep {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}

.ile {
  font: 660 19px/1 var(--napis);
}

.ile b {
  color: var(--zolty);
  font-size: 24px;
  font-weight: 820;
}

/* Wysokość od zera do pełnej bez liczenia pikseli */
.rozwijane {
  display: grid;
  grid-column: 1 / -1;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.stopka {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  overflow: hidden;
  min-height: 0;
  padding-left: 6px;
  font-size: 15px;
  font-weight: 480;
  line-height: 1.28;
}

.jak .rozwijane,
.cel:not(.zaliczony):hover .rozwijane,
.cel:not(.zaliczony):focus-visible .rozwijane {
  grid-template-rows: 1fr;
}

.stopka > * {
  margin-block: 7px 3px;
}

/* Nagroda to też pieniądz, więc też kartonik */
.nagroda {
  --faza: 5px;
  flex: none;
  padding: 5px 9px 4px;
  background: var(--karton);
  color: var(--druk);
  font: 780 19px/1 var(--napis);
}

/* Szkło zamienia się w żółtą płytkę, na której zostaje pieczątka */
.zaliczony {
  background:
    var(--scianki) center / 100% 100%,
    var(--zolty);
  color: var(--druk);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 5px 0 var(--zolty-c),
    var(--cien);
  animation: tupnij 0.5s 0.15s var(--sprezyna);
}

.zaliczony .ile b {
  color: inherit;
}

@keyframes tupnij {
  12% {
    translate: 0 5px;
    rotate: -1.2deg;
  }
}

.stempel {
  position: absolute;
  right: 12px;
  bottom: -34px;
  z-index: 1;
  background: rgb(255 214 104 / 0.95);
}

.zmiana-enter-active,
.zmiana-leave-active {
  transition:
    opacity 0.2s,
    translate 0.2s;
}

.zmiana-enter-from {
  translate: 0 12px;
  opacity: 0;
}

.zmiana-leave-to {
  translate: 0 -8px;
  opacity: 0;
}

.ciasno .cel {
  width: 100%;
  max-width: 300px;
  margin-top: 6px;
  padding: 5px 11px 5px 5px;
}

.ciasno .druk {
  column-gap: 7px;
}

.ciasno strong {
  font-size: 19px;
}

.ciasno .tekst {
  gap: 2px;
}

.ciasno .ile b {
  font-size: 21px;
}

.ciasno .postep {
  gap: 8px;
}
</style>
