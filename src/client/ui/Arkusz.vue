<script setup lang="ts">
import {nextTick, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {openPanel} from '../state.ts'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'

/**
 * Oprawa każdego panelu: emaliowana tablica z nazwą, a pod nią przyklejony arkusz rozkładu.
 * Tablica jest szersza od papieru, bo wisi na nim, a nie jest jego nagłówkiem.
 */
const props = defineProps<{
  tytul: string
  podtytul?: string
  /** Kraj osoby, o której mówi podtytuł */
  kraj?: string | undefined
  /** miasto = zielona tablica miejscowości, jak przy drodze */
  rodzaj?: 'stacja' | 'miasto'
  szeroki?: boolean
  /** Najwyżej tyle znaków; bez tego nazwy nie da się zmienić */
  zmiana?: number
}>()
const emit = defineEmits<{nazwij: [string]}>()

const nowa = ref<string | null>(null)
const pole = ref<HTMLInputElement>()

async function pisz(): Promise<void> {
  nowa.value = props.tytul
  await nextTick()
  pole.value?.select()
}

function zapisz(): void {
  const tekst = nowa.value?.trim()
  nowa.value = null
  if (tekst && tekst !== props.tytul) emit('nazwij', tekst)
}
</script>

<template>
  <section class="arkusz" :class="{szeroki}" role="dialog" :aria-label="tytul" data-nawigacja>
    <header class="tablica" :class="rodzaj">
      <form v-if="nowa !== null" class="nazwa" @submit.prevent="zapisz">
        <input
          ref="pole"
          v-model="nowa"
          class="pole"
          :aria-label="tr('Nowa nazwa')"
          :maxlength="zmiana"
          enterkeyhint="done"
          @keydown.esc.stop.prevent="nowa = null"
        />
        <button type="submit" class="znak" :aria-label="tr('Zapisz nazwę')"><Ikona znak="gotowe" /></button>
      </form>
      <template v-else>
        <div class="nazwa">
          <h2 :class="{dluga: tytul.length > 18}">{{ tytul }}</h2>
          <p v-if="podtytul">{{ podtytul }} <Flaga :kraj="kraj" za /></p>
        </div>
        <button v-if="zmiana" type="button" class="znak" :aria-label="tr('Zmień nazwę')" @click="pisz"><Ikona znak="olowek" /></button>
      </template>
      <button type="button" class="znak" :aria-label="tr('Zamknij')" @click="openPanel(null)"><Ikona znak="zamknij" /></button>
    </header>
    <div class="papier">
      <slot name="gora" />
      <div class="tresc przewijane">
        <slot />
      </div>
      <footer v-if="$slots.dol"><slot name="dol" /></footer>
    </div>
  </section>
</template>

<style scoped>
.arkusz {
  position: absolute;
  z-index: 5;
  top: var(--gora);
  right: var(--prawo);
  bottom: var(--dol);
  display: flex;
  flex-direction: column;
  width: 432px;
  pointer-events: none;
  animation: wsun 0.42s var(--sprezyna);
}

.arkusz.szeroki {
  width: min(860px, 100vw - var(--reklama, 0px) - 400px);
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
  padding: 10px 10px 10px 20px;
  pointer-events: auto;
}

header.miasto {
  background:
    var(--scianki) center / 100% 100%,
    #2b8056;
  box-shadow:
    inset 0 0 0 4px #2b8056,
    inset 0 0 0 5.5px rgb(255 250 235 / 0.8),
    0 5px 0 #134a30,
    var(--cien);
}

.nazwa {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

form.nazwa {
  flex-direction: row;
  gap: 6px;
}

form .pole {
  border-color: #fff;
  color: var(--druk);
}

h2 {
  font-size: 34px;
  line-height: 0.95;
  overflow-wrap: anywhere;
}

h2.dluga {
  font-size: 27px;
}

header p {
  margin-top: 3px;
  font: 600 18px/1.1 var(--napis);
  opacity: 0.88;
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
  pointer-events: auto;
  transition: scale 0.35s var(--sprezyna);
}

.znak:active {
  scale: 0.85;
}

.znak:hover {
  background: rgb(255 255 255 / 0.18);
}

.papier {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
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

.szeroki .papier {
  flex: 1;
}

.tresc {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 16px 6px;
}

/* Pierwsza sekcja przylega do tablicy, więc nie potrzebuje kreski */
.tresc :deep(> .sekcja:first-child) {
  border-top: 0;
}

footer {
  flex: none;
  padding: 12px 16px 14px;
  background: var(--papier-c);
}

.ciasno .arkusz,
.ciasno .arkusz.szeroki {
  inset: auto 0 0;
  width: auto;
  max-height: 60dvh;
  animation-name: wjedz;
}

.ciasno .arkusz.szeroki {
  height: 60dvh;
}

.ciasno header {
  min-height: 58px;
  margin: 0 4px;
  padding: 6px 6px 6px 16px;
}

.ciasno h2 {
  font-size: 28px;
}

.ciasno h2.dluga {
  font-size: 23px;
}

.ciasno .papier {
  flex: 1 1 auto;
  margin: -5px 0 0;
  border-radius: 0;
  padding-bottom: env(safe-area-inset-bottom);
}

@keyframes wjedz {
  from {
    translate: 0 60px;
    opacity: 0;
  }
}

.lezy .arkusz,
.lezy .arkusz.szeroki {
  inset: 6px max(6px, env(safe-area-inset-right)) 0 auto;
  width: min(420px, 52vw);
  height: auto;
  max-height: none;
}

.lezy .arkusz.szeroki {
  width: 58vw;
}

.lezy header {
  min-height: 50px;
}

.lezy footer {
  padding-block: 8px 10px;
}
</style>
