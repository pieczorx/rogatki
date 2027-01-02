<script setup lang="ts">
import {computed, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {cenaTorow, KROK_STAWKI, MAX_STAWKA, WZOR_DLUGOSCI, WZOR_POL, ZMIANA_MS} from '../../shared/oplaty.ts'
import {act, serverNow, ui} from '../state.ts'
import Ikona from './Ikona.vue'
import Przelacznik from './Przelacznik.vue'
import {zl} from './slowa.ts'

/** Własna opłata za tory. Zmienia się dopiero po naciśnięciu przycisku, bo sam suwak płoszyłby przewoźników przy każdym ruchu. */
const moja = computed(() => ({razy: ui.me?.stawka?.razy ?? 1, zgodaPlaci: ui.me?.stawka?.zgodaPlaci === true}))
const szkic = ref<{razy: number; zgodaPlaci: boolean} | null>(null)
const teraz = computed(() => szkic.value ?? moja.value)
const zmieniona = computed(() => teraz.value.razy !== moja.value.razy || teraz.value.zgodaPlaci !== moja.value.zgodaPlaci)
const drozej = computed(() => teraz.value.razy > moja.value.razy || (teraz.value.zgodaPlaci && !moja.value.zgodaPlaci))

const cena = (razy: number): string => zl(Math.round(cenaTorow(WZOR_POL, WZOR_DLUGOSCI, razy)))
const slownie = computed(() => {
  const {razy} = teraz.value
  return razy === 0 ? tr('za darmo') : razy === 1 ? tr('zwykła cena') : tr('{n} razy zwykła cena', {n: razy})
})

const czeka = ref(false)
async function zapisz(): Promise<void> {
  czeka.value = true
  if (await act({t: 'stawka-torow', ...teraz.value})) szkic.value = null
  czeka.value = false
}
/** Ile minut do następnej zmiany. Liczy się przy każdym ruchu suwaka, a to wystarcza. */
const zaIle = computed(() => (void teraz.value, Math.ceil(((ui.me?.stawka?.od ?? -Infinity) + ZMIANA_MS - serverNow()) / 60_000)))
</script>

<template>
  <div class="stawka">
    <p class="cena">
      <b class="liczba">{{ teraz.razy ? cena(teraz.razy) : tr('0 zł') }}</b>
      <span>{{ tr('za {n} pól pociągiem jak EN57', {n: WZOR_POL}) }}<small>{{ slownie }}</small></span>
    </p>
    <input
      type="range"
      min="0"
      :max="MAX_STAWKA"
      :step="KROK_STAWKI"
      :value="teraz.razy"
      :aria-label="tr('Ile biorę za jazdę po moich torach')"
      :aria-valuetext="slownie"
      @input="szkic = {...teraz, razy: Number(($event.target as HTMLInputElement).value)}"
    />
    <div class="skala liczba" aria-hidden="true">
      <span>{{ tr('za darmo') }}</span>
      <span>{{ cena(1) }}</span>
      <span>{{ cena(2) }}</span>
      <span>{{ cena(MAX_STAWKA) }}</span>
    </div>
    <Przelacznik :wlaczony="!teraz.zgodaPlaci" @zmien="szkic = {...teraz, zgodaPlaci: !$event}">
      {{ tr('Znajomi ze zgodą jadą za darmo') }}
    </Przelacznik>
    <template v-if="zmieniona">
      <p v-if="drozej" class="nota">
        <Ikona znak="zegar" /> {{ tr('Kto już tu jeździ, zapłaci więcej dopiero za 24 godziny i od razu się o tym dowie.') }}
      </p>
      <div class="rzad">
        <button type="button" class="guzik pelny" :disabled="czeka || zaIle > 0" @click="zapisz">
          <Ikona znak="gotowe" /> {{ zaIle > 0 ? tr('Następna zmiana za {n} min', {n: zaIle}) : tr('Ustaw cenę') }}
        </button>
        <button type="button" class="guzik" @click="szkic = null">{{ tr('Cofnij zmiany') }}</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stawka {
  margin-top: 10px;
}

.guzik {
  --ikona: 20px;
}

/* Kartonowy bilet, jak każda cena w grze */
.cena {
  --faza: 9px;
  display: flex;
  align-items: center;
  gap: 14px;
  width: fit-content;
  max-width: 100%;
  padding: 7px 18px 8px 14px;
  border-radius: var(--faza);
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
}

.cena b {
  font: 830 36px/0.95 var(--napis);
  white-space: nowrap;
}

.cena span {
  font: 680 19px/1.05 var(--napis);
}

.cena small {
  display: block;
  margin-top: 2px;
  color: #6b4d22;
  font: 620 17px/1.05 var(--napis);
}

/* Napisy pod kreskami: wagonik ma 42 px, więc skrajne leżą pod jego środkiem w obu końcach */
.skala {
  display: flex;
  justify-content: space-between;
  margin: -6px 0 8px;
  color: var(--szary);
  font: 640 17px/1 var(--napis);
}

.skala span {
  width: 42px;
  text-align: center;
  white-space: nowrap;
}

.skala span:first-child {
  text-align: left;
}

.skala span:last-child {
  text-align: right;
}

.nota {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 10px 0;
  font-size: 15px;
  line-height: 1.3;
}

.nota .ikona {
  flex: none;
  color: var(--granat-j);
}

.rzad {
  margin-top: 10px;
}
</style>
