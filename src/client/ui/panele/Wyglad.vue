<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {cleanName, NAME_LENGTH} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {bodyChanged, type BodyLook, bodyPrice} from '../../../shared/ludzie.ts'
import {sendProfile} from '../../net.ts'
import {profile} from '../../profile.ts'
import type {Trick} from '../../render/chars/moves.ts'
import {act, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Cialo from '../Cialo.vue'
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

// --- Ciało: w lustrze widać je od razu, a naprawdę zmienia się dopiero po zapłacie ---

const dzial = ref<'ubranie' | 'cialo'>('ubranie')
const szkic = ref<BodyLook | null>(null)
const nowe = computed(() => szkic.value !== null && bodyChanged(szkic.value, profile.look))
const cena = computed(() => bodyPrice(ui.me?.level ?? 1))
const zajete = ref(false)

function przymierz(cialo: BodyLook, jak: Trick): void {
  szkic.value = cialo
  lustro?.dress({...cialo, wear: profile.look.wear}, jak)
}

function otworz(co: typeof dzial.value): void {
  if (dzial.value === co) return
  dzial.value = co
  if (nowe.value) lustro?.dress(profile.look, 'obrot')
  szkic.value = null
}

async function zmien(): Promise<void> {
  const cialo = szkic.value
  if (!cialo || zajete.value) return
  zajete.value = true
  if (await act({t: 'cialo', look: cialo})) {
    profile.look = {...cialo, wear: profile.look.wear}
    lustro?.dress(profile.look, 'taniec')
  }
  zajete.value = false
}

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
    <div class="wybor">
      <button type="button" :aria-pressed="dzial === 'ubranie'" @click="otworz('ubranie')">{{ tr('Ubranie') }}</button>
      <button type="button" :aria-pressed="dzial === 'cialo'" @click="otworz('cialo')">{{ tr('Ciało') }}</button>
    </div>
    <Szafa v-if="dzial === 'ubranie'" @zmiana="przebierz" />
    <Cialo v-else :cialo="szkic ?? profile.look" @zmiana="przymierz" />
    <template #dol>
      <button v-if="nowe" type="button" class="guzik zmien" :disabled="zajete" @click="zmien">
        {{ cena ? tr('Zmień za {cena:zl}', {cena}) : tr('Zmień, na razie za darmo') }}
      </button>
      <button v-else type="button" class="guzik pelny" @click="openPanel(null)">{{ tr('Gotowe') }}</button>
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
  cursor: var(--mysz-chwyt);
  touch-action: none;
}

.podglad:active {
  cursor: var(--mysz-trzyma);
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

.wybor {
  margin-bottom: 8px;
}

.zmien {
  --lico: var(--zolty);
  --bok: var(--zolty-c);
  color: var(--druk);
}

.guzik {
  width: 100%;
  min-height: 50px;
  font-size: 23px;
}

/* Lustro zabiera dużo miejsca, a pod nim ma się zmieścić choć dwa rzędy wieszaków */
.ciasno .arkusz.wyglad {
  max-height: 86dvh;
}

.lezy .arkusz.wyglad {
  max-height: none;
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
