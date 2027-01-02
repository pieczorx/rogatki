<script setup lang="ts">
import {computed, useTemplateRef, watch} from 'vue'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {lang, tr} from '../../shared/i18n/tlumacz.ts'
import type {ZPada} from '../input/menu.ts'
import {ui} from '../state.ts'
import {idz, jeszczeRaz, krok, podlacz, szukaj, wezKlawiature, wiki} from '../wiki/okno.ts'
import {padem} from '../wiki/pad.ts'
import Ikona from './Ikona.vue'

/**
 * Wiki na wierzchu gry. Pasek jest nasz, a pod nim stoi w ramce zwykła strona serwisu; to, co dzieje się między nimi,
 * jest w `wiki/okno.ts`. Zamknięte okno zostaje w dokumencie, bo razem z nim zniknęłoby miejsce, w którym się czytało.
 */
const ramka = useTemplateRef('ramka')
const pierwsza = useTemplateRef('pierwsza')

const dzialy = computed(() =>
  (
    [
      ['wiki', tr('Poradniki')],
      ['baza', tr('Baza')]
    ] as const
  ).map(([id, nazwa]) => {
    const adres = addressOf(id, lang())
    return {id, nazwa, adres, tu: wiki.adres.startsWith(adres)}
  })
)

watch(ramka, el => el && podlacz(el), {flush: 'post'})
watch(
  () => ui.wiki,
  otwarta => otwarta && wezKlawiature(),
  {flush: 'post'}
)

function pad(e: Event): void {
  const {detail} = e as CustomEvent<ZPada>
  const {przycisk, repeat} = detail
  if (przycisk === 'l1' || przycisk === 'r1') {
    if (!repeat) krok(przycisk === 'l1' ? -1 : 1)
  } else if (!ramka.value || !padem(detail, ramka.value, () => pierwsza.value?.[0]?.focus({focusVisible: true}))) return
  e.preventDefault()
}
</script>

<template>
  <section
    v-if="wiki.start"
    class="wiki"
    :class="{schowana: !ui.wiki}"
    :inert="!ui.wiki"
    role="dialog"
    :aria-label="tr('Wiki')"
    data-nawigacja
    @pad="pad"
  >
    <header class="tablica">
      <button type="button" class="znak" :disabled="!wiki.wstecz" :aria-label="tr('Poprzednia strona')" @click="krok(-1)">
        <Ikona znak="wstecz" />
      </button>
      <button type="button" class="znak" :disabled="!wiki.dalej" :aria-label="tr('Następna strona')" @click="krok(1)">
        <Ikona znak="dalej" />
      </button>
      <h2>{{ tr('Wiki') }}</h2>
      <nav>
        <a
          v-for="d in dzialy"
          :key="d.id"
          ref="pierwsza"
          :href="d.adres"
          target="_blank"
          rel="noopener"
          :aria-current="d.tu || undefined"
          @click.exact.prevent="idz(d.adres)"
          >{{ d.nazwa }}</a
        >
      </nav>
      <button type="button" class="znak lupa" :aria-label="tr('Szukaj')" @click="szukaj"><Ikona znak="lupa" /></button>
      <button type="button" class="znak" :aria-label="tr('Zamknij')" @click="ui.wiki = false"><Ikona znak="zamknij" /></button>
    </header>
    <div class="papier">
      <div v-if="wiki.stan === 'blad'" class="zamiast" role="alert">
        <p>{{ tr('Ta strona nie doszła. Sprawdź połączenie i spróbuj jeszcze raz.') }}</p>
        <button type="button" class="guzik pelny" @click="jeszczeRaz">{{ tr('Spróbuj jeszcze raz') }}</button>
      </div>
      <p v-else-if="wiki.stan === 'laduje'" class="zamiast czeka">{{ tr('Kartkujemy…') }}</p>
      <iframe ref="ramka" data-wiki :src="wiki.start" :title="tr('Wiki')" :class="{widac: wiki.stan === 'jest'}" />
    </div>
  </section>
</template>

<style scoped>
/* Nad panelami i menu, a pod kraksą i utratą połączenia, bo to musi zobaczyć każdy */
.wiki {
  position: absolute;
  z-index: 10;
  top: var(--gora);
  right: var(--prawo);
  bottom: var(--dol);
  display: flex;
  flex-direction: column;
  width: min(980px, 100vw - var(--reklama, 0px) - 400px);
  animation: wsun 0.42s var(--sprezyna);
}

/* Bez `display: none`: ramka zgubiłaby przewinięcie */
.wiki.schowana {
  visibility: hidden;
  animation: none;
}

@keyframes wsun {
  from {
    translate: 60px 0;
    opacity: 0;
  }
}

header {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  min-height: 68px;
  padding: 10px;
  pointer-events: auto;
}

h2 {
  margin: 0 14px 0 8px;
  font-size: 34px;
  line-height: 0.95;
}

nav {
  display: flex;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

nav a {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  min-height: 44px;
  padding: 2px 14px 4px;
  border-radius: 8px;
  corner-shape: bevel;
  color: inherit;
  font: 720 22px/1 var(--napis);
  text-decoration: none;
  white-space: nowrap;
}

nav a[aria-current] {
  color: var(--druk);
}

/* Płytka jest niższa od miejsca na palec, bo na telefonie wchodziłaby na obwódkę tablicy */
nav a[aria-current]::before {
  position: absolute;
  z-index: -1;
  inset: var(--nizej, 0) 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  content: '';
}

.znak {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: transparent;
  color: inherit;
  transition: scale 0.35s var(--sprezyna);
}

.znak:active:not(:disabled) {
  scale: 0.85;
}

.znak:hover:not(:disabled),
nav a:hover:not([aria-current]) {
  background: rgb(255 255 255 / 0.18);
}

.znak:disabled {
  cursor: var(--mysz);
  opacity: 0.35;
}

.papier {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: clip;
  margin: -5px 9px 0;
  padding-top: 5px;
  border-radius: 0 0 16px 16px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
  pointer-events: auto;
}

/* Strona pokazuje się dopiero bez swojego nagłówka, żeby nic nie mignęło */
iframe {
  flex: 1;
  width: 100%;
  border: 0;
  opacity: 0;
}

iframe.widac {
  opacity: 1;
}

iframe:not(.widac) {
  pointer-events: none;
}

iframe:focus-visible {
  outline: none;
  box-shadow: none;
}

.zamiast {
  position: absolute;
  z-index: 1;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 18px;
  padding: 24px;
  color: var(--szary);
  font-size: 19px;
  text-align: center;
}

/* Zwykle strona jest wcześniej, a migający napis tylko by przeszkadzał */
.czeka {
  animation: czeka 0.2s 0.7s backwards;
}

@keyframes czeka {
  from {
    opacity: 0;
  }
}

/* Telefon: cały ekran, bo obok nie zostałoby nic, w co da się trafić */
.ciasno .wiki {
  inset: 0;
  width: auto;
  background: var(--granat-c);
  pointer-events: auto;
}

.ciasno header {
  gap: 2px;
  min-height: 56px;
  margin: env(safe-area-inset-top) max(4px, env(safe-area-inset-right)) 0 max(4px, env(safe-area-inset-left));
  padding: 6px;
}

.ciasno h2 {
  display: none;
}

.ciasno nav {
  justify-content: center;
}

.ciasno nav a {
  --nizej: 5px;
  padding-inline: 12px;
  font-size: 21px;
}

.ciasno .papier {
  margin: -5px env(safe-area-inset-right) 0 env(safe-area-inset-left);
  border-radius: 0;
}

.lezy header {
  min-height: 52px;
  padding-block: 4px;
}
</style>
