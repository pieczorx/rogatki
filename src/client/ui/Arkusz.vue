<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {type Msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {audio} from '../audio/audio.ts'
import {openPanel, ui} from '../state.ts'
import Bilet from './Bilet.vue'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'
import {jak, tematPanelu} from './jak.ts'
import JakKarta from './JakKarta.vue'
import {NARZEDZIA} from './narzedzia.ts'
import {cenaNazwy, type Nazywane} from './nazwy.ts'
import NowosciTu from './NowosciTu.vue'
import Znaczek from './Znaczek.vue'
import ZnakZapytania from './ZnakZapytania.vue'

/**
 * Oprawa każdego panelu: emaliowana tablica z nazwą, a pod nią przyklejony arkusz rozkładu.
 * Tablica jest szersza od papieru, bo wisi na nim, a nie jest jego nagłówkiem.
 */
const props = defineProps<{
  tytul: string
  podtytul?: string
  /** Kraj osoby, o której mówi podtytuł */
  kraj?: string | undefined
  /** Ta osoba ma bilet miesięczny */
  bilet?: boolean | undefined
  /** miasto = zielona tablica miejscowości, jak przy drodze */
  rodzaj?: 'stacja' | 'miasto'
  szeroki?: boolean
  /** Najwyżej tyle znaków; bez tego nazwy nie da się zmienić */
  zmiana?: number
  /** Od czego zależy cena nowej nazwy; bez tego zmiana jest za darmo */
  nazywane?: Nazywane | undefined
  /** Od razu otwarte pole na nową nazwę */
  pisz?: boolean | undefined
}>()
/** Drugi parametr to cena, którą widać: więcej serwer nie weźmie. Trzeci pokazuje odmowę tuż pod polem, gdzie patrzy gracz. */
const emit = defineEmits<{nazwij: [name: string, price: number, odmowa: (powod: Msg) => void]}>()

/** Pod tymi hasłami szuka się nowości: sam panel i przyciski, które go otwierają */
const miejsca = ui.panel
  ? [
      `panel:${ui.panel.kind}`,
      `przycisk:${ui.panel.kind}`,
      ...NARZEDZIA.filter(n => n.panel?.kind === ui.panel!.kind).map(n => `przycisk:${n.id}`)
    ]
  : []

const temat = tematPanelu()

const nowa = ref<string | null>(null)
const pole = ref<HTMLInputElement>()
const odmowa = ref('')
/** Serwer przy zajętej nazwie podaje podobną wolną */
const wolna = ref('')
const oplata = ref<HTMLElement>()
const spokoj = matchMedia('(prefers-reduced-motion: reduce)')
const teraz = ref(0)
const cena = computed(() => (void teraz.value, props.nazywane && nowa.value !== null ? cenaNazwy(props.nazywane) : null))
let zegar = 0
let wyslano = 0

async function zacznij(): Promise<void> {
  odmowa.value = ''
  nowa.value = props.tytul
  await nextTick()
  pole.value?.focus()
  pole.value?.select()
}

/** Kręci głową tam, gdzie właśnie stoi powód */
function nie(dzwiek: 'ui-blad' | 'brak-pieniedzy'): void {
  audio.play(dzwiek, {volume: 0.7})
  if (!spokoj.matches) oplata.value?.animate({translate: ['0', '-6px', '6px', '-6px', '6px', '0']}, 400)
}

/** Pole znika dopiero, gdy nazwa naprawdę się zmieni: po odmowie nikt nie wpisuje jej drugi raz */
function zapisz(): void {
  const tekst = nowa.value?.trim()
  if (!tekst || tekst === props.tytul) return void (nowa.value = null)
  // Bilet sam mówi, ile brakuje i ile schnie farba, więc nie ma o co pytać serwera
  if (cena.value?.powod) return nie('ui-blad')
  if ((cena.value?.cena ?? 0) > (ui.me?.money ?? 0)) return nie('brak-pieniedzy')
  if (performance.now() - wyslano < 700) return
  wyslano = performance.now()
  odmowa.value = ''
  emit('nazwij', tekst, cena.value?.cena ?? 0, async powod => {
    odmowa.value = say(powod)
    const podobna = typeof powod === 'object' ? powod.p?.wolna : undefined
    wolna.value = typeof podobna === 'string' ? podobna : ''
    pole.value?.focus()
    await nextTick()
    nie('ui-blad')
  })
}
function wezWolna(): void {
  nowa.value = wolna.value
  odmowa.value = wolna.value = ''
  pole.value?.focus()
}
watch(
  () => props.tytul,
  () => (nowa.value = null)
)
onMounted(() => {
  zegar = window.setInterval(() => teraz.value++, 1000)
  if (props.pisz && props.zmiana) void zacznij()
})
onBeforeUnmount(() => clearInterval(zegar))
defineExpose({zacznij})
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
          :aria-invalid="!!odmowa"
          :maxlength="zmiana"
          enterkeyhint="done"
          @input="odmowa = ''"
          @keydown.esc.stop.prevent="nowa = null"
        />
        <button type="submit" class="znak" :aria-label="tr('Zapisz nazwę')"><Ikona znak="gotowe" /></button>
      </form>
      <template v-else>
        <div class="nazwa">
          <h2 :class="{dluga: tytul.length > 18}">{{ tytul }}</h2>
          <p v-if="podtytul">{{ podtytul }} <Flaga :kraj="kraj" za /><Znaczek :bilet="bilet" /></p>
        </div>
        <button v-if="zmiana" type="button" class="znak olowek" :title="tr('Zmień nazwę')" :aria-label="tr('Zmień nazwę')" @click="zacznij">
          <Ikona znak="olowek" />
        </button>
        <ZnakZapytania v-if="temat" class="znak" :o="temat" />
      </template>
      <button v-if="nowa !== null" type="button" class="znak" :aria-label="tr('Zostaw starą nazwę')" @click="nowa = null">
        <Ikona znak="zamknij" />
      </button>
      <button v-else type="button" class="znak" data-krok="zamknij-panel" :aria-label="tr('Zamknij')" @click="openPanel(null)">
        <Ikona znak="zamknij" />
      </button>
    </header>
    <div class="papier">
      <div v-if="nowa !== null && (cena || odmowa)" ref="oplata" class="oplata">
        <p v-if="odmowa" class="odmowa sciete" role="alert"><Ikona znak="zamknij" /> {{ odmowa }}</p>
        <button v-if="odmowa && wolna" type="button" class="guzik wolna" @click="wezWolna">
          <Ikona znak="olowek" /> {{ tr('Wolna jest: {nazwa}', {nazwa: wolna}) }}
        </button>
        <Bilet v-if="cena" :opis="cena.opis" :cena="cena.cena" :powod="cena.powod" @kup="zapisz" />
      </div>
      <div v-if="temat && jak.otwarte === temat.id" class="jak"><JakKarta :o="temat" @zamknij="jak.otwarte = null" /></div>
      <NowosciTu v-if="ui.panel" :miejsca="miejsca" />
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

.jak {
  flex: none;
  padding: 12px 12px 10px;
  background: var(--papier-c);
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

/* Kto może zmienić nazwę, ma to zobaczyć bez szukania */
.znak.olowek {
  --ikona: 21px;
  height: 40px;
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
  color: var(--druk);
}

.znak.olowek:hover {
  background: var(--zolty-j);
}

.oplata {
  flex: none;
  padding: 14px 14px 16px;
  background: var(--papier-c);
  animation: wsun 0.3s var(--sprezyna);
}

/* Wygląda jak dymek z odmową, ale przychodzi tam, gdzie patrzy gracz */
.odmowa {
  --faza: 8px;
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 12px;
  padding: 9px 14px 10px 12px;
  background: #c43f2d;
  box-shadow: 0 4px 0 #7f2116;
  color: #fff;
  font: 700 20px/1.1 var(--napis);
}

.wolna {
  width: 100%;
  margin-bottom: 12px;
}

form .pole[aria-invalid='true'] {
  border-color: var(--czerwien);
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
