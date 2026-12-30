<script setup lang="ts">
import {computed, onBeforeUnmount, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {NazwaBryly} from './bryly.ts'
import Bryla from './Bryla.vue'
import Ikona from './Ikona.vue'
import {polka, wez, wybrane, zamkniete} from './narzedzia.ts'
import {doszlo, NOWE_MS, nowyPrzycisk} from './nowosci.ts'

/** Półka z figurkami. Na telefonie ten sam zestaw jest siatką, która otwiera się przyciskiem. */
const emit = defineEmits<{wybrano: []}>()

const lista = computed(() =>
  polka().map(n => ({
    n,
    poziom: zamkniete(n),
    w: wybrane() === n.id,
    nowe: doszlo.polka.includes(n.id),
    zmiana: !zamkniete(n) && nowyPrzycisk(n.id, n.panel?.kind)
  }))
)

// Podczas jazdy półki nie ma, więc czas nowości płynie dopiero, gdy ją widać
let zegar = 0
watch(
  () => doszlo.polka.length,
  ile => {
    clearTimeout(zegar)
    if (ile) zegar = window.setTimeout(() => (doszlo.polka = []), NOWE_MS)
  },
  {immediate: true}
)
onBeforeUnmount(() => clearTimeout(zegar))
/** Kreska oddziela budowanie od przeglądania, a pociągi dochodzą później niż mapa */
const przerwa = computed(() => lista.value.find(({n}) => n.id === 'pociagi' || n.id === 'mapa')?.n.id)
</script>

<template>
  <nav class="narzedzia" :class="{gesto: lista.length > 16}" :aria-label="tr('Narzędzia')">
    <button
      v-for="{n, poziom, w, nowe, zmiana} in lista"
      :key="n.id"
      type="button"
      :class="{w, zamkniete: poziom, przerwa: n.id === przerwa, nowe}"
      :disabled="poziom !== null"
      :aria-pressed="w"
      :data-krok="`narzedzie:${n.id}`"
      :title="poziom ? tr('{co}: od poziomu {n}', {co: n.nazwa, n: poziom}) : n.nazwa"
      @click="(wez(n), emit('wybrano'))"
    >
      <Bryla class="figurka" :znak="n.ikona as NazwaBryly" :wys="62" :wybrana="w" />
      <kbd v-if="n.klawisz && !poziom" aria-hidden="true">{{ n.klawisz }}</kbd>
      <span v-if="poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: poziom}) }}</span>
      <span v-else class="nazwa" :class="{'nowosc znaczek': nowe}">{{ nowe ? tr('Nowe: {co}', {co: n.nazwa}) : n.nazwa }}</span>
      <em v-if="zmiana && !nowe" class="zmiana znaczek">{{ tr('Nowe') }}</em>
    </button>
  </nav>
</template>

<style scoped>
/* Figurki wystają ponad półkę, więc tło leży osobno, niżej niż one */
.narzedzia {
  position: relative;
  display: flex;
  gap: 1px;
  max-width: 100%;
  padding: 0 12px;
}

.narzedzia::before {
  position: absolute;
  inset: 26px 0 0;
  border-radius: 14px;
  corner-shape: bevel;
  background: var(--szklo);
  box-shadow:
    inset 0 1.5px 0 rgb(255 255 255 / 0.28),
    inset 0 -3px 0 rgb(8 16 34 / 0.45),
    var(--cien);
  backdrop-filter: var(--rozmyj);
  content: '';
}

button {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  /* Obok panelu pierwsze zwężają się krótkie nazwy, bo mają z czego */
  width: 66px;
  min-width: min-content;
  height: 84px;
  padding: 0 0 8px;
  border: 0;
  background: none;
  color: #fff;
  font: 700 18px/1 var(--napis);
}

/* Płytka pod wybraną figurką */
button::before {
  position: absolute;
  inset: 34px 3px 5px;
  border-radius: 8px;
  corner-shape: bevel;
  background: transparent;
  content: '';
  transition:
    background 0.15s,
    inset 0.4s var(--sprezyna);
}

.figurka {
  position: absolute;
  top: 0;
  filter: drop-shadow(0 3px 2px rgb(9 18 38 / 0.42));
  transition:
    translate 0.45s var(--sprezyna),
    scale 0.45s var(--sprezyna);
}

button > span,
kbd {
  position: relative;
}

.nazwa {
  padding: 0 3px;
}

button:hover:not(:disabled) .figurka,
button:focus-visible .figurka {
  scale: 1.14;
  translate: 0 -7px;
}

button:hover:not(:disabled)::before {
  background: rgb(255 255 255 / 0.13);
}

button:active:not(:disabled) .figurka {
  scale: 0.94;
  translate: 0 3px;
  transition-duration: 0.06s;
}

/* To, co w ręku, stoi wyżej na żółtej płytce: widać je kątem oka */
button.w {
  color: var(--druk);
}

button.w .figurka,
button.w:hover:not(:disabled) .figurka {
  scale: 1.22;
  translate: 0 -13px;
}

button.w::before,
button.w:hover:not(:disabled)::before {
  inset: 26px 1px 3px;
  background: var(--zolty);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.55),
    0 4px 0 var(--zolty-c);
}

button.zamkniete {
  color: #b9c6de;
}

.zamkniete .figurka {
  opacity: 0.62;
  filter: grayscale(1) brightness(0.85) contrast(0.75);
  scale: 0.86;
  translate: 0 4px;
}

.poziom {
  --ikona: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 16px;
}

kbd {
  position: absolute;
  top: 34px;
  right: 6px;
  display: none;
  min-width: 17px;
  padding: 1px 4px 0;
  border-radius: 4px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  font: 760 15px/1.05 var(--napis);
}

:root[data-wejscie='klawiatura'] kbd {
  display: block;
}

.przerwa {
  margin-left: 17px;
}

.przerwa::after {
  position: absolute;
  top: 40px;
  bottom: 12px;
  left: -10px;
  width: 2px;
  background: rgb(255 255 255 / 0.28);
  content: '';
}

/* Nowa figurka wskakuje na półkę i przez chwilę mówi, kim jest. Sąsiadki się rozsuwają, więc podpis niczego nie zasłania. */
button.nowe {
  flex: none;
  width: auto;
  min-width: 66px;
  animation: wskocz 0.7s var(--sprezyna);
}

.nowosc {
  margin: 0 4px -5px;
  font-size: 18px;
}

.zmiana {
  position: absolute;
  top: 6px;
  left: 0;
  font-style: normal;
  rotate: -7deg;
}

@keyframes wskocz {
  from {
    opacity: 0;
    scale: 0.3;
  }
}

/* Otwarty panel zabiera miejsce, więc półka się ściska */
@container rece (max-width: 780px) {
  .narzedzia {
    padding: 0 8px;
  }

  button {
    width: 58px;
    font-size: 17px;
  }
}

/* Cała półka zdobyta, a obok panel na małym monitorze: bez tego ostatnie figurki wjeżdżały pod papier */
@container rece (max-width: 960px) {
  .gesto button {
    width: 44px;
    font-size: 15.5px;
  }

  .gesto .nazwa {
    padding: 0 1px;
  }
}

.ciasno .narzedzia {
  display: grid;
  grid-template-columns: repeat(4, 74px);
  gap: 2px;
  padding: 12px 8px 8px;
  animation: otworz 0.4s var(--sprezyna);
  transform-origin: 90% 100%;
}

.ciasno .narzedzia::before {
  inset: 0;
  background: rgb(17 32 62 / 0.9);
}

.ciasno button {
  width: auto;
  min-width: 0;
  height: 82px;
}

.ciasno .przerwa {
  margin-left: 0;
}

.ciasno .przerwa::after {
  display: none;
}

@keyframes otworz {
  from {
    opacity: 0;
    scale: 0.75;
  }
}

.lezy .narzedzia {
  grid-template-columns: repeat(6, 72px);
}
</style>
