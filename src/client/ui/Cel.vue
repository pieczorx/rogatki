<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {GOALS} from '../../shared/goals.ts'
import {openPanel, ui} from '../state.ts'
import {liczba} from './slowa.ts'
import Stempel from './Stempel.vue'
import Tor from './Tor.vue'

/** Pasek z żółtego plakatu Odjazdy: jedna rzecz do zrobienia, ile już jest i co za to */
const pokazany = ref(ui.me?.goal ?? 0)
const stempel = ref(false)
const kiedy = ref('')
let budzik = 0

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
    kiedy.value = new Date().toLocaleDateString('pl-PL', {day: 'numeric', month: 'short', year: 'numeric'})
    stempel.value = true
    budzik = window.setTimeout(() => {
      stempel.value = false
      pokazany.value = teraz
    }, 2600)
  }
)

const cel = computed(() => GOALS[pokazany.value])
const ile = computed(() => {
  const c = cel.value
  return c ? (stempel.value ? c.count : Math.min(c.count, Math.floor(ui.me?.stats[c.stat] ?? 0))) : 0
})
</script>

<template>
  <button type="button" class="cel plakat" @click="openPanel({kind: 'cele'})">
    <Transition name="zmiana" mode="out-in">
      <span v-if="cel" :key="pokazany" class="druk">
        <span class="glowa">
          <strong>{{ cel.text }}</strong>
          <span class="ile liczba"><b>{{ liczba(ile) }}</b> z {{ liczba(cel.count) }}</span>
        </span>
        <Tor :ile="ile" :z="cel.count" :opis="cel.text" />
        <span class="stopka">
          <span class="jak">{{ cel.hint }}</span>
          <span class="nagroda liczba">{{ liczba(cel.reward) }} zł</span>
        </span>
      </span>
      <span v-else key="koniec" class="druk">
        <strong>Wszystkie cele zaliczone</strong>
        <span class="jak">Rozkład się skończył. Dalej jedziesz po swojemu.</span>
      </span>
    </Transition>
    <Stempel v-if="stempel" class="stempel" napis="Zaliczone" :data="kiedy" />
  </button>
</template>

<style scoped>
.cel {
  position: relative;
  display: block;
  width: calc(100% - 12px);
  margin: -5px 6px 0;
  padding: 16px 14px 12px;
  border: 0;
  text-align: left;
}

.cel:hover {
  background: #ffd63a;
}

.druk {
  display: grid;
  gap: 8px;
}

.glowa {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
}

strong {
  font: 780 26px/0.98 var(--napis);
  text-wrap: balance;
}

.ile {
  flex: none;
  font: 650 21px/1 var(--napis);
}

.ile b {
  font-size: 30px;
  font-weight: 800;
}

.stopka {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.jak {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.25;
}

/* Nagroda to też pieniądz, więc też bilet */
.nagroda {
  flex: none;
  padding: 4px 9px 3px;
  border-radius: 2px;
  background: #fff6d8;
  font: 750 20px/1 var(--napis);
  box-shadow: 0 1px 0 rgb(26 26 31 / 0.4);
}

.stempel {
  position: absolute;
  top: 50%;
  right: 24px;
  translate: 0 -50%;
  background: rgb(246 201 21 / 0.86);
  animation: bij 0.32s cubic-bezier(0.3, 0, 0.2, 1);
}

@keyframes bij {
  0% {
    scale: 2.1;
    opacity: 0;
  }
  70% {
    scale: 0.93;
    opacity: 1;
  }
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
  padding: 13px 10px 9px;
}

.ciasno .druk {
  gap: 6px;
}

.ciasno strong {
  font-size: 21px;
}

.ciasno .ile {
  font-size: 18px;
}

.ciasno .ile b {
  font-size: 24px;
}

.ciasno .nagroda {
  font-size: 18px;
}

/* W poziomie telefon ma 390 px wysokości: podpowiedź czeka w panelu celów, a nagroda staje obok toru */
.lezy .jak {
  display: none;
}

.lezy .druk {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 5px 12px;
}

.lezy .glowa,
.lezy .druk > strong {
  grid-column: 1 / -1;
}

.lezy .cel {
  padding: 11px 10px 8px;
}
</style>
