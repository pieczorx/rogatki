<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {ui} from '../state.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {type Skrot, skroty, uzyj} from './skroty.ts'
import {uklad} from './uklad.ts'

/** Na komputerze wszystkie przyciski, na telefonie tylko widok i menu z resztą */
const menu = ref(false)
const lista = computed(() => skroty().filter(s => (uklad.ciasno ? s.zawsze : !s.tylkoTelefon)))
const reszta = computed(() => skroty().filter(s => !s.zawsze))

function wybierz(s: Skrot): void {
  menu.value = false
  uzyj(s)
}
watch([() => ui.panel, () => ui.tool, () => ui.drive, () => ui.chatOpen], () => (menu.value = false))
</script>

<template>
  <div class="skroty">
    <button
      v-for="s in lista"
      :key="s.id"
      type="button"
      class="kafel szklo"
      :title="s.nazwa"
      :aria-label="s.nazwa"
      :aria-pressed="s.wcisniety?.()"
      @click="wybierz(s)"
    >
      <Bryla :znak="s.bryla" :wys="uklad.ciasno ? 34 : 36" />
    </button>
    <template v-if="uklad.ciasno">
      <button type="button" class="kafel szklo" aria-label="Menu" :aria-expanded="menu" @click="menu = !menu">
        <Ikona :znak="menu ? 'zamknij' : 'menu'" />
      </button>
      <template v-if="menu">
        <button type="button" class="obok" tabindex="-1" aria-label="Zamknij menu" @click="menu = false" />
        <nav class="menu szklo" aria-label="Menu" data-nawigacja>
          <button v-for="s in reszta" :key="s.id" type="button" @click="wybierz(s)">
            <Bryla :znak="s.bryla" :wys="46" /> {{ s.nazwa }}
          </button>
        </nav>
      </template>
    </template>
  </div>
</template>

<style scoped>
.skroty {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.kafel {
  --faza: 9px;
  display: grid;
  place-items: center;
  flex: 1 0 52px;
  max-width: 62px;
  height: 46px;
  padding: 0;
  border: 0;
  transition:
    translate 0.35s var(--sprezyna),
    background 0.12s;
}

.kafel:hover {
  background: var(--szklo-j);
  translate: 0 -2px;
}

.kafel:active {
  translate: 0 2px;
  transition-duration: 0.05s;
}

/* Figurka wychyla się z kafelka, zamiast siedzieć w nim jak obrazek */
.kafel .bryla {
  transition: scale 0.4s var(--sprezyna);
}

.kafel:hover .bryla {
  scale: 1.18;
}

.kafel[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow:
    inset 0 1.5px 0 rgb(255 255 255 / 0.6),
    0 4px 0 var(--zolty-c),
    var(--cien);
}

.ciasno .skroty {
  position: relative;
  flex-direction: column;
  align-items: flex-end;
}

.ciasno .kafel {
  --ikona: 22px;
  flex: none;
  width: 48px;
  height: 46px;
}

.obok {
  position: fixed;
  z-index: 7;
  inset: 0;
  border: 0;
  background: none;
}

.menu {
  --faza: 14px;
  position: absolute;
  z-index: 8;
  top: 0;
  right: 54px;
  display: grid;
  grid-template-columns: repeat(3, 84px);
  gap: 4px;
  max-height: calc(100dvh - var(--gora) - 190px);
  overflow-y: auto;
  padding: 8px;
  background: rgb(17 32 62 / 0.92);
  animation: otworz 0.4s var(--sprezyna);
  transform-origin: 100% 40px;
}

@keyframes otworz {
  from {
    opacity: 0;
    scale: 0.7;
  }
}

.menu button {
  display: grid;
  justify-items: center;
  gap: 4px;
  min-height: 78px;
  padding: 6px 2px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: none;
  color: #fff;
  font: 680 17px/1 var(--napis);
}

.menu button:active {
  background: var(--szklo-j);
}

.lezy .menu {
  max-height: calc(100dvh - var(--gora) - 12px);
  grid-template-columns: repeat(4, 78px);
}
</style>
