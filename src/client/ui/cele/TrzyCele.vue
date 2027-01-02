<script setup lang="ts">
import {computed, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {act, ui} from '../../state.ts'
import Bryla from '../Bryla.vue'
import {brylaCelu} from '../cele.ts'
import Ikona from '../Ikona.vue'
import {liczba, zl} from '../slowa.ts'
import Tor from '../Tor.vue'
import {uklad} from '../uklad.ts'
import {useTeraz, wReku, zostalo} from './dalej.ts'

/** Trzy cele naraz. Jeden z nich można wymienić, a potem trzeba chwilę poczekać. */
const teraz = useTeraz()
const czeka = computed(() => Math.max(0, (ui.me?.cele.wymiana ?? 0) - teraz.value))
const wymieniany = ref<string | null>(null)
async function wymien(id: string): Promise<void> {
  wymieniany.value = id
  await act({t: 'wymien-cel', id})
  wymieniany.value = null
}
</script>

<template>
  <section class="sekcja">
    <h3>
      {{ tr('Trzy cele naraz') }}
      <span class="cicho liczba">{{ czeka ? tr('wymiana za {czas}', {czas: zostalo(czeka)}) : tr('jeden możesz wymienić') }}</span>
    </h3>
    <TransitionGroup tag="ul" name="cel" class="lista">
      <li v-for="w in wReku" :key="w.klucz" class="karta" :class="{duzy: w.duzy}">
        <span class="figura"><Bryla :znak="brylaCelu(w.stat)" :wys="uklad.ciasno ? 62 : 76" /></span>
        <div class="tresc">
          <h4>{{ w.tekst }} <em v-if="w.duzy" class="znaczek lepsze">{{ tr('wielki') }}</em></h4>
          <p>{{ w.hint }}</p>
        </div>
        <div class="postep">
          <Tor :ile="w.ile" :z="w.z" :opis="w.tekst" />
          <span class="ile liczba"><b>{{ liczba(w.ile) }}</b>/{{ liczba(w.z) }}</span>
        </div>
        <div class="stopka">
          <span class="nagroda liczba">{{ tr('+{n} pkt', {n: w.xp}) }}</span>
          <span class="nagroda liczba">+{{ zl(w.money) }}</span>
          <button
            type="button"
            class="wymien"
            :disabled="czeka > 0 || wymieniany !== null"
            :aria-label="tr('Wymień cel: {co}', {co: w.tekst})"
            @click="wymien(w.id)"
          >
            <Ikona znak="odswiez" /> {{ tr('Wymień') }}
          </button>
        </div>
      </li>
    </TransitionGroup>
    <p v-if="!wReku.length" class="cicho">{{ tr('Cele już jadą. Będą za chwilę.') }}</p>
  </section>
</template>

<style scoped>
.lista {
  display: grid;
  gap: 11px;
}

.karta {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 2px 12px;
  padding: 10px 12px 11px 9px;
  border-radius: 13px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
}

/* Wielki cel ma złotą krawędź: widać go z drugiego końca listy */
.duzy {
  box-shadow:
    0 0 0 3px var(--zolty),
    0 6px 0 var(--zolty-c);
}

.figura {
  display: grid;
  place-items: center;
  margin: -4px 0;
}

h4 {
  margin: 0 0 3px;
  font: 790 25px/0.98 var(--napis);
  text-wrap: balance;
}

h4 .znaczek {
  display: inline-block;
  font-style: normal;
  translate: 0 -3px;
}

p {
  font-size: 15px;
  line-height: 1.28;
}

.postep {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin-top: 7px;
  padding-left: 4px;
}

.ile {
  font: 660 19px/1 var(--napis);
}

.ile b {
  font-size: 24px;
  font-weight: 830;
}

.stopka {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: 7px;
  margin-top: 6px;
  padding-left: 4px;
}

.nagroda {
  padding: 5px 9px 4px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 780 19px/1 var(--napis);
  white-space: nowrap;
}

.wymien {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 40px;
  margin: -4px -4px -5px auto;
  padding: 4px 10px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: none;
  color: var(--granat);
  font: 720 19px/1 var(--napis);
}

.wymien:hover:not(:disabled) {
  background: var(--papier-c);
}

.wymien:disabled {
  color: #a39c8b;
}

.cel-enter-active,
.cel-move {
  transition:
    opacity 0.35s,
    translate 0.45s var(--sprezyna),
    transform 0.35s;
}

.cel-enter-from {
  translate: 46px 0;
  opacity: 0;
}

.cel-leave-active {
  display: none;
}

.ciasno h4 {
  font-size: 23px;
}
</style>
