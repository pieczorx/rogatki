<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {cleanName, NAME_LENGTH} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {sendProfile} from '../../net.ts'
import {profile} from '../../profile.ts'
import type {Trick} from '../../render/chars/moves.ts'
import {openPanel} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {Lustro} from '../lustro.ts'
import Szafa from '../Szafa.vue'

const przed = JSON.stringify([profile.name, profile.look])
const imie = ref(profile.name)
const plotno = ref<HTMLCanvasElement>()
let lustro: Lustro | null = null
let ostatni: number | null = null

onMounted(() => {
  try {
    lustro = new Lustro(plotno.value!, profile.look)
  } catch (blad) {
    // Bez kolejnego kontekstu WebGL zostają same nazwy, a zmiany i tak widać na własnej postaci w świecie
    console.error('[lustro]', blad)
  }
})

// Zmiany widać od razu, więc zamknięcie panelu też jest zapisem
onBeforeUnmount(() => {
  lustro?.dispose()
  lustro = null
  profile.name = cleanName(imie.value, profile.name)
  if (JSON.stringify([profile.name, profile.look]) !== przed) sendProfile()
})

const przebierz = (jak: Trick): void => lustro?.dress(profile.look, jak)

function zlap(e: PointerEvent): void {
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  ostatni = e.clientX
  lustro?.grab(true)
}

function kreci(e: PointerEvent): void {
  if (ostatni === null) return
  lustro?.turn((e.clientX - ostatni) * 0.014)
  ostatni = e.clientX
}

function pusc(): void {
  ostatni = null
  lustro?.grab(false)
}
</script>

<template>
  <Arkusz :tytul="tr('Postać')" class="wyglad">
    <template #gora>
      <div class="lustro niebo">
        <div class="podglad" @pointerdown="zlap" @pointermove="kreci" @pointerup="pusc" @pointercancel="pusc" @lostpointercapture="pusc">
          <canvas ref="plotno" aria-hidden="true" />
        </div>
        <label>
          {{ tr('Imię') }}
          <input v-model="imie" class="pole" :maxlength="NAME_LENGTH" autocomplete="nickname" spellcheck="false" enterkeyhint="done" />
        </label>
      </div>
    </template>
    <Szafa @zmiana="przebierz" />
    <template #dol>
      <button type="button" class="guzik pelny" @click="openPanel(null)">{{ tr('Gotowe') }}</button>
    </template>
  </Arkusz>
</template>

<style scoped>
.lustro {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 0 16px 0 4px;
}

.podglad {
  position: relative;
  flex: none;
  width: 190px;
  height: 226px;
  cursor: grab;
  touch-action: none;
}

.podglad:active {
  cursor: grabbing;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

label {
  display: grid;
  flex: 1;
  gap: 6px;
  min-width: 0;
  color: var(--granat);
  font: 740 20px/1 var(--napis);
}

.pole {
  font-size: 26px;
}

.guzik {
  width: 100%;
  min-height: 50px;
  font-size: 23px;
}

.ciasno .podglad {
  width: 136px;
  height: 164px;
}

.lezy .podglad {
  width: 0;
  height: 0;
}

.lezy .lustro {
  padding: 10px 14px 8px;
}

.lezy label {
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 12px;
}
</style>
