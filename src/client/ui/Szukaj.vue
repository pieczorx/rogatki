<script setup lang="ts">
import {computed, onBeforeUnmount, ref, shallowRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import Ikona from './Ikona.vue'
import {odleglosc} from './slowa.ts'
import {bezOgonkow, budynkiO, type Wynik, wyniki} from './szukaj.ts'

/** Pole „dokąd”: znajomi, miejscowości, przystanki i budynki, od najbliższego. Wiersz wybiera, a strzałka obok od razu prowadzi. */
defineProps<{podpis?: string; nawiguj?: boolean}>()
const emit = defineEmits<{wybor: [w: Wynik]; nawiguj: [w: Wynik]}>()

/** Serwer szuka budynków dopiero, gdy ręka odpocznie, a nie po każdej literze */
const CISZA_MS = 380

const fraza = ref('')
const budynki = shallowRef<readonly PlaceInfo[]>([])
const szuka = ref(false)
let zegar = 0
let pytanie = 0
watch(fraza, teraz => {
  clearTimeout(zegar)
  const nr = ++pytanie
  szuka.value = bezOgonkow(teraz).length > 1
  if (!szuka.value) return
  zegar = window.setTimeout(async () => {
    const jest = await budynkiO(teraz)
    if (nr !== pytanie) return
    budynki.value = jest
    szuka.value = false
  }, CISZA_MS)
})
onBeforeUnmount(() => {
  pytanie++
  clearTimeout(zegar)
})

const lista = computed(() => wyniki(fraza.value, budynki.value))
function wez(w: Wynik | undefined, prowadz = false): void {
  if (!w) return
  fraza.value = ''
  if (prowadz) emit('nawiguj', w)
  else emit('wybor', w)
}
</script>

<template>
  <div class="szukaj" role="search">
    <label class="pytanie">
      <Ikona znak="lupa" />
      <input
        v-model="fraza"
        type="text"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="search"
        maxlength="40"
        :placeholder="podpis ?? tr('Szukaj: miejsce albo znajomy')"
        :aria-label="podpis ?? tr('Szukaj: miejsce albo znajomy')"
        @keydown.stop
        @keydown.enter="wez(lista[0])"
        @keydown.esc="fraza ? (fraza = '') : ($event.target as HTMLInputElement).blur()"
      />
      <button v-if="fraza" type="button" :aria-label="tr('Wyczyść')" @click="fraza = ''"><Ikona znak="zamknij" /></button>
    </label>
    <ul v-if="bezOgonkow(fraza)" class="przewijane" :aria-label="tr('Wyniki szukania')">
      <li v-for="w in lista" :key="w.klucz">
        <button type="button" class="co" @click="wez(w)">
          <i><Ikona :znak="w.ikona" /></i>
          <span
            ><strong>{{ w.nazwa }}</strong> <small>{{ w.co }}</small></span
          >
          <b class="liczba">{{ odleglosc(w.far) }}</b>
        </button>
        <button v-if="nawiguj" type="button" class="prowadz" :aria-label="tr('Nawiguj do: {kto}', {kto: w.nazwa})" @click="wez(w, true)">
          <Ikona znak="strzalka" />
        </button>
      </li>
      <li v-if="!lista.length" class="pusto" role="status">
        {{ szuka ? tr('Szukam…') : tr('Nic takiego nie ma na twojej mapie.') }}
      </li>
    </ul>
  </div>
</template>

<style scoped>
.szukaj {
  display: grid;
  gap: 6px;
  min-height: 0;
}

.pytanie {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 4px 0 12px;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow:
    0 4px 0 #b3bfd4,
    var(--cien);
}

.pytanie:focus-within {
  outline: 3px solid var(--zolty);
}

input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: none;
  color: inherit;
  font: 680 20px/1 var(--napis);
}

/* Obwódkę ma całe pole razem z lupą */
input:focus-visible {
  outline: 0;
  box-shadow: none;
}

input::placeholder {
  color: #5d6b86;
}

.pytanie button {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
}

ul {
  display: grid;
  align-content: start;
  gap: 2px;
  max-height: min(340px, 46vh);
  margin: 0;
  padding: 6px;
  overflow-y: auto;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: var(--cien);
  list-style: none;
}

li {
  display: flex;
  align-items: stretch;
  gap: 4px;
}

.co {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 50px;
  padding: 4px 8px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: none;
  color: inherit;
  text-align: left;
}

.co:hover,
.co:focus-visible {
  background: var(--papier-c);
}

.co i {
  --ikona: 20px;
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  corner-shape: bevel;
  background: #2b8056;
  color: #fff;
}

.co span {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

strong {
  font: 740 20px/1.05 var(--napis);
  overflow-wrap: anywhere;
}

small {
  color: var(--szary);
  font: 620 17px/1 var(--napis);
}

.co b {
  font: 740 18px/1 var(--napis);
  white-space: nowrap;
}

.prowadz {
  --ikona: 20px;
  display: grid;
  flex: none;
  place-items: center;
  width: 46px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--zolty);
  color: var(--druk);
}

.prowadz:hover {
  filter: brightness(1.05);
}

.pusto {
  padding: 12px 10px;
  color: var(--szary);
  font: 640 19px/1.15 var(--napis);
}
</style>
