<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref} from 'vue'
import {pad, type WynikHid} from '../../input/pad.ts'
import {profile, secretKey, useKey} from '../../profile.ts'
import {openPanel, toast, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {STEROWANIE} from '../sterowanie.ts'
import {uklad} from '../uklad.ts'

const GLOSNOSC = [
  ['sound', 'Dźwięki', 'dzwiek'],
  ['music', 'Muzyka', 'nuta']
] as const
const JAKOSC = [
  [null, 'Sama dobierze'],
  ['niska', 'Niska'],
  ['wysoka', 'Wysoka']
] as const

// --- Pad ---

const info = ref(pad.stan.pad)
const koniec: (() => void)[] = []
onMounted(() => {
  koniec.push(
    pad.on('polaczono', p => (info.value = p)),
    pad.on('rozlaczono', () => (info.value = pad.stan.pad))
  )
})
onBeforeUnmount(() => koniec.forEach(k => k()))

const WYNIK: Record<WynikHid, string> = {
  polaczono: 'DualSense połączony',
  anulowano: 'Nie wybrano pada',
  'brak-wsparcia': 'Ta przeglądarka obsłuży tylko przyciski. Pełny tryb działa w Chrome i Edge.',
  'wymaga-gestu': 'Kliknij jeszcze raz',
  blad: 'Pad nie odpowiada. Odłącz go i podłącz znowu.'
}
async function polacz(): Promise<void> {
  const wynik = await pad.polaczHid()
  toast(WYNIK[wynik], wynik === 'polaczono' ? 'dobrze' : 'info')
}

// --- Przenoszenie postaci ---

const kod = ref('')
const pokazany = ref(false)
async function kopiuj(): Promise<void> {
  try {
    await navigator.clipboard.writeText(secretKey())
    toast('Kod skopiowany', 'dobrze')
  } catch {
    // Bez zgody na schowek zostaje przepisanie ręczne
    pokazany.value = true
  }
}
const pyta = ref(false)
function przejmij(): void {
  const k = kod.value.trim()
  if (k.length < 16) {
    toast('Ten kod jest za krótki', 'zle')
    return
  }
  if (!pyta.value) {
    pyta.value = true
    return
  }
  useKey(k)
  location.reload()
}

const jak = ref<keyof typeof STEROWANIE>(document.documentElement.dataset.wejscie === 'pad' ? 'pad' : uklad.ciasno ? 'dotyk' : 'klawiatura')
</script>

<template>
  <Arkusz tytul="Ustawienia" :podtytul="`Osoby w grze: ${ui.online}`">
    <section v-if="uklad.ciasno" class="sekcja">
      <div class="rzad">
        <button type="button" class="guzik" @click="openPanel({kind: 'postac'})"><Ikona znak="osoba" /> Postać</button>
        <button type="button" class="guzik" @click="openPanel({kind: 'ranking'})"><Ikona znak="ranking" /> Ranking</button>
        <button type="button" class="guzik" @click="openPanel({kind: 'cele'})"><Ikona znak="cel" /> Cele</button>
      </div>
    </section>

    <section class="sekcja">
      <label v-for="[pole, nazwa, znak] in GLOSNOSC" :key="pole" class="suwak">
        <span><Ikona :znak="znak" /> {{ nazwa }}</span>
        <input
          v-model.number="profile[pole]"
          type="range"
          min="0"
          max="1"
          step="0.05"
          :aria-valuetext="`${Math.round(profile[pole] * 100)} procent`"
        />
      </label>
    </section>

    <section class="sekcja">
      <h3>Jakość obrazu</h3>
      <div class="wybor" role="group" aria-label="Jakość obrazu">
        <button v-for="[q, nazwa] in JAKOSC" :key="nazwa" type="button" :aria-pressed="profile.quality === q" @click="profile.quality = q">
          {{ nazwa }}
        </button>
      </div>
    </section>

    <section class="sekcja">
      <h3>Sterowanie</h3>
      <div class="wybor" role="group" aria-label="Czym sterujesz">
        <button type="button" :aria-pressed="jak === 'klawiatura'" @click="jak = 'klawiatura'">Klawiatura</button>
        <button type="button" :aria-pressed="jak === 'dotyk'" @click="jak = 'dotyk'">Dotyk</button>
        <button type="button" :aria-pressed="jak === 'pad'" @click="jak = 'pad'">Pad</button>
      </div>
      <ul class="klawisze">
        <li v-for="[klawisze, co] in STEROWANIE[jak]" :key="co">
          <span>{{ co }}</span> <span class="kaps"><kbd v-for="k in klawisze" :key="k">{{ k }}</kbd></span>
        </li>
      </ul>
      <template v-if="jak === 'pad'">
        <p v-if="info?.zrodlo === 'hid'" class="odstep">DualSense działa w pełni: wibracje, spusty i światło.</p>
        <p v-else class="odstep">
          {{ info ? 'Przyciski już działają. Wibracje i spusty wymagają jednej zgody.' : 'Podłącz pada i naciśnij dowolny przycisk.' }}
        </p>
        <button v-if="info?.zrodlo !== 'hid'" type="button" class="guzik" @click="polacz"><Ikona znak="pad" /> Połącz DualSense</button>
      </template>
    </section>

    <section class="sekcja">
      <h3>Gra na innym urządzeniu</h3>
      <p class="odstep">Skopiuj kod i wklej go na drugim urządzeniu. Kto ma kod, ten ma twoją postać, więc nikomu go nie wysyłaj.</p>
      <div class="rzad">
        <button type="button" class="guzik" @click="kopiuj"><Ikona znak="kopiuj" /> Skopiuj kod</button>
        <input
          v-if="pokazany"
          class="pole"
          readonly
          :value="secretKey()"
          aria-label="Twój kod"
          @focus="($event.target as HTMLInputElement).select()"
        />
      </div>
      <form class="przejmij" @submit.prevent="przejmij">
        <input
          v-model="kod"
          class="pole"
          type="password"
          placeholder="Kod z innego urządzenia"
          aria-label="Kod z innego urządzenia"
          autocomplete="off"
          @input="pyta = false"
        />
        <button type="submit" class="guzik" :class="{'grozny pelny': pyta}" :disabled="!kod.trim()">
          {{ pyta ? 'Zamień' : 'Wczytaj' }}
        </button>
      </form>
      <p v-if="pyta" class="uwaga" role="status">Postać z tego urządzenia zniknie. Jeśli ma zostać, najpierw skopiuj jej kod.</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.suwak {
  display: grid;
  grid-template-columns: 112px 1fr;
  align-items: center;
  gap: 12px;
  min-height: 50px;
  font: 700 22px/1 var(--napis);
}

.suwak span {
  display: flex;
  align-items: center;
  gap: 9px;
}

.wybor {
  display: flex;
}

.wybor button {
  flex: 1;
  min-height: 46px;
  padding: 4px 8px;
  border: 2px solid var(--druk);
  border-left-width: 0;
  background: #fff;
  font: 680 20px/1 var(--napis);
}

.wybor button:first-child {
  border-left-width: 2px;
}

.wybor button:focus-visible {
  position: relative;
  z-index: 1;
}

.wybor [aria-pressed='true'] {
  background: var(--druk);
  color: #fff;
}

.klawisze {
  margin: 10px 0;
}

.klawisze li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 36px;
  border-bottom: 1px solid var(--linia);
}

.klawisze li:last-child {
  border: 0;
}

.kaps {
  display: flex;
  flex: none;
  gap: 4px;
}

kbd {
  min-width: 28px;
  padding: 4px 7px 3px;
  border: 2px solid var(--druk);
  border-radius: 5px;
  background: #fff;
  font: 700 18px/1 var(--napis);
  text-align: center;
}

.odstep {
  margin-bottom: 10px;
}

.przejmij {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.pole {
  flex: 1;
  min-width: 0;
}

.uwaga {
  margin-top: 8px;
}

.guzik {
  --ikona: 20px;
}
</style>
