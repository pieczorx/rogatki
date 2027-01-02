<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'
import {cleanName, NAME_LENGTH} from '../../shared/characters.ts'
import {addressOf} from '../../shared/i18n/adresy.ts'
import {language} from '../../shared/i18n/jezyki.ts'
import {lang, locale, tr} from '../../shared/i18n/tlumacz.ts'
import {countryName} from '../../shared/kraje.ts'
import type {BodyLook} from '../../shared/ludzie.ts'
import {offerFor, TEXT} from '../../strona/pasek.ts'
import {gameIn, rememberLang} from '../jezyk.ts'
import {profile} from '../profile.ts'

import type {Trick} from '../render/chars/moves.ts'
import {ui} from '../state.ts'
import Cialo from './Cialo.vue'
import Flaga from './Flaga.vue'
import Glosnik from './Glosnik.vue'
import Ikona from './Ikona.vue'
import Jezyk from './Jezyk.vue'
import KontoNaStart from './konto/KontoNaStart.vue'
import Kraje from './Kraje.vue'
import Online from './Online.vue'
import {Scena} from './scena.ts'
import {uklad} from './uklad.ts'
import {pytaOZgode} from '../zgoda.ts'
import Zgoda from './Zgoda.vue'

/** Wejście do gry: postać stoi przed zamkniętymi rogatkami, a przycisk je podnosi */
const emit = defineEmits<{graj: []}>()

const otwarte = computed(() => ui.phase !== 'start')
const imie = ref(profile.name)
const plotno = ref<HTMLCanvasElement>()
const miejsce = ref<HTMLElement>()
const chwyt = ref(false)
let scena: Scena | null = null
let miara: ResizeObserver | null = null

function zmierz(): void {
  const r = miejsce.value?.getBoundingClientRect()
  if (r?.height) scena?.frame(r)
}

onMounted(() => {
  try {
    scena = new Scena(plotno.value!, profile.look, profile.quality !== 'niska')
  } catch (blad) {
    // Bez drugiego kontekstu WebGL zostaje samo niebo z panelem i dalej da się wejść do gry
    console.error('[start]', blad)
    return
  }
  if (import.meta.env.DEV) Object.assign(window, {scena})
  zmierz()
  miara = new ResizeObserver(zmierz)
  miara.observe(miejsce.value!)
  miara.observe(document.documentElement)
})
onBeforeUnmount(() => {
  miara?.disconnect()
  scena?.dispose()
  scena = null
})

// Zanim ktoś wejdzie, liczbę osób zna tylko serwer. Bez odpowiedzi tabliczki po prostu nie ma.
async function policz(): Promise<void> {
  const stan = (await fetch('/api/stan').then(
    r => r.json(),
    () => null
  )) as {online?: number} | null
  if (ui.phase === 'start' && typeof stan?.online === 'number') ui.online = stan.online
}
const licznik = window.setInterval(() => void policz(), 15_000)
void policz()
onBeforeUnmount(() => clearInterval(licznik))

function zmien(cialo: BodyLook, jak: Trick): void {
  profile.edited = true
  profile.look = {...cialo, wear: profile.look.wear}
  scena?.dress(profile.look, jak)
}
watch(otwarte, tak => tak && scena?.open())
// Ktoś wkleił kod swojej postaci, więc przed szlabanem staje ona, a nie ktoś wylosowany
watch(
  () => profile.czyj,
  () => {
    if (otwarte.value) return
    imie.value = profile.name
    scena?.dress(profile.look, 'salut')
  }
)

function zapisz(): void {
  const nowe = cleanName(imie.value, profile.name)
  if (nowe !== profile.name) profile.edited = true
  profile.name = imie.value = nowe
}

function graj(): void {
  if (otwarte.value) return
  zapisz()
  emit('graj')
}

// --- Kraj i język ---

const kraje = useTemplateRef('kraje')
const nazwaKraju = computed(() => countryName(profile.country, locale()) || tr('Nie powiem'))

function wybierzKraj(kod: string): void {
  if (kod !== profile.country) profile.edited = true
  profile.country = kod
}

/** Ktoś trafił na wersję w cudzym języku: ta sama propozycja co pasek nad stroną, w języku przeglądarki */
const propozycja = ref(offerFor(lang(), {cookie: document.cookie, 'accept-language': navigator.languages.join()}))
function przejdz(): void {
  if (propozycja.value) rememberLang(propozycja.value)
  zapisz()
}
function zostan(): void {
  rememberLang(lang())
  propozycja.value = null
}

// --- Obracanie postaci palcem ---

let ostatni = 0
let droga = 0

function zlap(e: PointerEvent): void {
  if (otwarte.value || !(e.currentTarget instanceof HTMLElement)) return
  e.currentTarget.setPointerCapture(e.pointerId)
  ostatni = e.clientX
  droga = 0
  chwyt.value = true
  scena?.grab(true)
}

function kreci(e: PointerEvent): void {
  if (!chwyt.value) return
  const ruch = e.clientX - ostatni
  ostatni = e.clientX
  droga += Math.abs(ruch)
  scena?.turn(ruch * 0.012)
}

function pusc(): void {
  if (!chwyt.value) return
  chwyt.value = false
  scena?.grab(false)
  // Samo dotknięcie to klepnięcie w ramię, a nie obrót
  if (droga < 6) scena?.poke()
}
</script>

<template>
  <main class="start niebo" :class="{ciasno: uklad.ciasno, lezy: uklad.lezy, otwarte}" data-nawigacja>
    <canvas ref="plotno" class="swiat" aria-hidden="true" />

    <div
      class="scena"
      :class="{chwyt}"
      @pointerdown="zlap"
      @pointermove="kreci"
      @pointerup="pusc"
      @pointercancel="pusc"
      @lostpointercapture="pusc"
    >
      <header class="tablica szyld">
        <h1>Wykolejka</h1>
        <p>{{ tr('Budujesz tory i miasta w jednym świecie ze wszystkimi, a kierowcy i tak utkną ci na przejeździe.') }}</p>
      </header>
      <aside v-if="propozycja && !otwarte" class="szklo propozycja" :lang="propozycja" @pointerdown.stop>
        <Flaga :kraj="language(propozycja).flag" :wys="20" opis="" />
        <p>{{ TEXT[propozycja].here }}</p>
        <a :href="gameIn(propozycja)" :hreflang="propozycja" @click="przejdz">{{ TEXT[propozycja].go }}</a>
        <button type="button" :aria-label="TEXT[propozycja].close" :title="TEXT[propozycja].close" @click="zostan">
          <Ikona znak="zamknij" />
        </button>
      </aside>
      <nav v-if="!otwarte" class="drogowskazy" :aria-label="tr('Poza grą')" data-licz @pointerdown.stop>
        <a class="szklo do-domu" :href="addressOf('start', lang())"><Ikona znak="dom" /> <span>{{ tr('Strona główna') }}</span></a>
        <a class="szklo" :href="addressOf('regulamin', lang())">{{ tr('Regulamin') }}</a>
        <Glosnik />
        <Jezyk @wybor="zapisz" />
      </nav>
      <div ref="miejsce" class="miejsce" />
      <p v-if="otwarte" class="plakat laczenie" role="status">{{ tr('Szlaban idzie w górę, łączymy ze światem…') }}</p>
      <div v-else class="tablica wizytowka" @pointerdown.stop>
        <button
          type="button"
          class="kraj"
          :aria-label="tr('Kraj: {nazwa}', {nazwa: nazwaKraju})"
          :title="nazwaKraju"
          @click="kraje?.otworz()"
        >
          <span class="podpis">{{ tr('Kraj') }}</span>
          <Flaga v-if="profile.country" :kraj="profile.country" opis="" />
          <span v-else class="nikt" aria-hidden="true">?</span>
          <Ikona znak="dalej" />
        </button>
        <label class="imie">
          <span class="podpis">{{ tr('Twoje imię') }}</span>
          <input
            v-model="imie"
            :maxlength="NAME_LENGTH"
            autocomplete="nickname"
            spellcheck="false"
            enterkeyhint="go"
            @keydown.enter="graj"
          />
        </label>
      </div>
    </div>

    <Transition name="zjazd">
      <section v-if="!otwarte" class="przebieralnia" :class="{powrot: profile.paid}">
        <div v-if="profile.paid" class="witaj">
          <h2>{{ tr('Szlaban czeka tam, gdzie był') }}</h2>
          <p>{{ tr('Tory leżą, kierowcy stoją, wszystko po staremu. Nową twarz i ubranie zmienisz w grze, w panelu Postać.') }}</p>
        </div>
        <Cialo v-else :cialo="profile.look" @zmiana="zmien" />
        <button type="button" class="plakat graj" data-start data-licz @click="graj">
          {{ tr('Graj') }} <Ikona znak="dalej" />
          <Online v-if="ui.online" />
        </button>
        <KontoNaStart />
      </section>
    </Transition>
    <Kraje ref="kraje" :kraj="profile.country" @wybor="wybierzKraj" />
    <Zgoda v-if="pytaOZgode() && !otwarte" class="pytanie" />
  </main>
</template>

<style scoped>
.start {
  position: absolute;
  z-index: 10;
  inset: 0;
  display: grid;
  grid-template-columns: 1fr minmax(420px, 500px);
  overflow: hidden;
}

.start.start.otwarte {
  grid-template-rows: 100%;
  grid-template-columns: 1fr;
}

/* Zjeżdżający panel nie może dostać własnego wiersza w nowym układzie */
.zjazd-leave-active {
  position: absolute !important;
  inset: 0 0 0 auto;
  width: min(500px, 100%);
}

.ciasno:not(.lezy) .zjazd-leave-active {
  inset: 48dvh 0 0;
  width: auto;
}

.swiat {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.scena {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  min-height: 0;
  padding: calc(var(--gora) + 10px) 24px calc(var(--dol) + 14px) calc(var(--lewo) + 12px);
  cursor: var(--mysz-chwyt);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.scena.chwyt {
  cursor: var(--mysz-trzyma);
}

.szyld {
  align-self: flex-start;
  width: min(430px, 100%);
  padding: 20px 26px 22px;
  animation: spusc 0.7s var(--sprezyna) backwards;
}

/* Tablica wisi na dwóch prętach wychodzących za górną krawędź ekranu */
.szyld::before,
.szyld::after {
  position: absolute;
  z-index: -1;
  bottom: 100%;
  width: 8px;
  height: 200px;
  background: #4a5568;
  content: '';
}

.szyld::before {
  left: 44px;
}

.szyld::after {
  right: 44px;
}

.szyld {
  position: relative;
}

@keyframes spusc {
  from {
    translate: 0 -260px;
  }
}

h1 {
  font-size: clamp(76px, 8vw, 116px);
  font-weight: 800;
  line-height: 0.78;
  letter-spacing: -0.01em;
}

.szyld p {
  margin-top: 16px;
  font-size: 17px;
  font-weight: 550;
  line-height: 1.32;
  text-wrap: pretty;
}

.miejsce {
  flex: 1;
  align-self: stretch;
  min-height: 0;
}

/* Małe tabliczki pod szyldem. Nie zajmują miejsca w układzie, więc postać stoi tam, gdzie stała. */
.drogowskazy {
  z-index: 2;
  display: flex;
  align-self: flex-start;
  gap: 8px;
  height: 44px;
  margin: 17px 0 -61px 10px;
  animation: spusc 0.8s var(--sprezyna) backwards;
}

.drogowskazy a.szklo {
  --faza: 9px;
  --ikona: 19px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 13px;
  color: #fff;
  font: 700 19px/1 var(--napis);
  text-decoration: none;
}

.drogowskazy a.szklo:hover {
  background: var(--szklo-j);
}

.propozycja {
  --faza: 11px;
  z-index: 1;
  display: flex;
  align-self: flex-start;
  align-items: center;
  gap: 6px 13px;
  max-width: min(520px, 100%);
  margin: 71px 0 -119px 10px;
  padding: 2px 2px 2px 14px;
  font: 640 19px/1.05 var(--napis);
  animation: spusc 0.9s var(--sprezyna) backwards;
}

.propozycja a {
  display: grid;
  place-items: center;
  min-height: 44px;
  color: var(--zolty);
  font-weight: 760;
}

.propozycja button {
  --ikona: 18px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: inherit;
}

/* Widzi je tylko ktoś, kto wraca do gry, więc na telefonie może na chwilę zasłonić szafę */
.pytanie {
  position: absolute;
  z-index: 5;
  top: 348px;
  left: calc(var(--lewo) + 12px);
  width: 430px;
}

/* Na telefonie leży na szafie, ale „Graj” i imię zostają na wierzchu: grać da się bez odpowiadania */
.ciasno .pytanie {
  top: auto;
  right: 12px;
  bottom: calc(var(--dol) + 76px);
  left: 12px;
  width: auto;
  max-width: 560px;
  max-height: calc(100dvh - var(--gora) - var(--dol) - 88px);
  margin: 0 auto;
  overflow-y: auto;
}

.lezy .pytanie {
  right: calc(max(320px, 52vw) + 8px);
  bottom: calc(var(--dol) + 8px);
  left: var(--lewo);
  max-height: calc(100dvh - var(--gora) - var(--dol) - 16px);
}

.wizytowka {
  display: flex;
  flex: none;
  align-items: stretch;
  width: min(450px, 96%);
  padding: 9px 22px 11px 10px;
}

.podpis {
  display: block;
  font: 640 18px/1 var(--napis);
  text-align: center;
  opacity: 0.88;
}

.kraj {
  --ikona: 13px;
  position: relative;
  display: grid;
  flex: none;
  justify-items: center;
  align-content: space-between;
  width: 98px;
  margin-right: 14px;
  padding: 2px 0 3px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: transparent;
  color: #fff;
}

.kraj:hover {
  background: rgb(255 255 255 / 0.13);
}

/* Kreska między flagą a imieniem, jak rubryki na druku */
.kraj::after {
  position: absolute;
  top: 6px;
  right: -8px;
  bottom: 4px;
  border-right: 2px dashed rgb(255 255 255 / 0.4);
  content: '';
}

.kraj > .flaga,
.kraj > .nikt {
  width: 60px;
  height: 40px;
  margin: 0;
  box-shadow: 0 0 0 1.5px rgb(255 250 235 / 0.72);
}

.kraj > .flaga {
  transition: scale 0.35s var(--sprezyna);
}

.kraj:hover > .flaga {
  scale: 1.07;
}

.kraj > .ikona {
  position: absolute;
  right: 3px;
  bottom: 17px;
  rotate: 90deg;
}

.nikt {
  display: grid;
  place-items: center;
  border: 0;
  font: 800 28px/1 var(--napis);
}

.imie {
  flex: 1;
  min-width: 0;
  padding-top: 2px;
  cursor: var(--mysz-pisanie);
}

.imie input {
  width: 100%;
  padding: 0;
  border: 0;
  border-bottom: 2px dashed rgb(255 255 255 / 0.55);
  background: transparent;
  color: #fff;
  font: 760 42px/1.08 var(--napis);
  text-align: center;
}

.imie input:focus {
  border-bottom: 2px solid var(--zolty);
  outline: none;
  box-shadow: none;
}

.przebieralnia {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  margin: calc(var(--gora) + 4px) calc(var(--prawo) + 4px) calc(var(--dol) + 8px) 0;
  padding: 10px 16px 16px;
  border-radius: 18px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 6px 0 var(--linia),
    var(--cien);
}

.przebieralnia .cialo {
  flex: 1;
}

/* Kto wraca, nie ma tu czego ustawiać: zostaje dwa zdania i duży przycisk */
.przebieralnia.powrot {
  align-self: end;
}

.witaj {
  padding: 10px 6px 4px;
}

.witaj h2 {
  font: 800 34px/1 var(--napis);
  text-wrap: balance;
}

.witaj p {
  margin-top: 9px;
  font-size: 18px;
  font-weight: 540;
  line-height: 1.35;
  text-wrap: pretty;
}

.przebieralnia.zjazd-leave-active {
  transition: translate 0.55s cubic-bezier(0.6, 0, 0.8, 0.4);
}

.zjazd-leave-to {
  translate: 0 108%;
}

.laczenie {
  flex: none;
  padding: 16px 30px 18px;
  font: 740 30px/1.05 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.graj {
  --ikona: 32px;
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 78px;
  margin-bottom: 4px;
  border: 0;
  font: 800 46px/1 var(--napis);
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s,
    filter 0.12s;
}

.graj .online {
  position: absolute;
  top: -14px;
  right: 18px;
}

.ciasno .graj .online {
  top: -13px;
  right: 10px;
  padding: 3px 9px 4px 8px;
  font-size: 17px;
}

.graj:hover:not(:disabled) {
  filter: brightness(1.05);
  translate: 0 -2px;
}

.graj:active:not(:disabled) {
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 1px 0 var(--zolty-c);
  translate: 0 4px;
  transition-duration: 0.05s;
}

.graj:focus-visible {
  outline-color: var(--granat);
}

/* --- Telefon pionowo: postać u góry, szafa pod nią --- */

.start.ciasno:not(.lezy) {
  grid-template-rows: 48dvh 1fr;
  /* Bez zera zakładki szafy rozpychały ekran węższy niż 376 pikseli */
  grid-template-columns: minmax(0, 1fr);
}

.ciasno .scena {
  padding: 0 12px 10px;
}

.ciasno .szyld {
  align-self: center;
  width: auto;
  padding: calc(var(--gora) + 2px) clamp(14px, 5.5vw, 26px) 12px;
  text-align: center;
}

/* Na wąskim telefonie tablica mieści się między domem a językiem */
.ciasno h1 {
  font-size: clamp(36px, 12.6vw, 54px);
}

.ciasno .szyld p {
  display: none;
}

.ciasno .wizytowka {
  width: 100%;
  padding: 8px 18px 9px 8px;
}

.ciasno .kraj {
  align-content: center;
  width: 74px;
}

.ciasno .kraj .podpis {
  position: absolute;
  overflow: hidden;
  clip-path: inset(50%);
}

.ciasno .kraj > .flaga,
.ciasno .kraj > .nikt {
  width: 48px;
  height: 32px;
  margin-right: 8px;
}

.ciasno .kraj > .ikona {
  right: 2px;
  bottom: calc(50% - 6px);
}

.ciasno .imie {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.ciasno .imie .podpis {
  flex: none;
}

/* Na telefonie dom i język stoją po bokach szyldu, a reszta pod nimi */
.ciasno .drogowskazy {
  --pasek: 0px;
  position: absolute;
  top: calc(var(--gora) - 4px + var(--pasek));
  right: 10px;
  left: 10px;
  display: grid;
  grid-template-columns: auto auto;
  justify-content: space-between;
  justify-items: start;
  height: auto;
  margin: 0;
  pointer-events: none;
}

.ciasno .drogowskazy > * {
  pointer-events: auto;
}

.ciasno:not(.lezy) .drogowskazy .jezyk {
  grid-area: 1 / 2;
}

/* Głośnik stoi przy prawej krawędzi, więc jego karta rozwija się w lewo */
.ciasno:not(.lezy) .drogowskazy .glosnik {
  justify-self: end;
}

.ciasno:not(.lezy) .drogowskazy :deep(.glosnik .karta) {
  right: 0;
  left: auto;
}

.ciasno .do-domu span,
.ciasno .drogowskazy :deep(summary span) {
  position: absolute;
  overflow: hidden;
  clip-path: inset(50%);
}

/* Pasek nad szyldem, jak na stronie: niżej zasłaniałby czapkę */
.ciasno .propozycja {
  order: -1;
  align-self: stretch;
  gap: 10px;
  max-width: none;
  margin: 0 -12px;
  padding: calc(var(--gora) - 12px) 2px 0 14px;
  border-radius: 0;
}

.ciasno .propozycja ~ .drogowskazy {
  --pasek: 45px;
}

.propozycja p {
  flex: 1;
}

.ciasno .imie input {
  min-width: 0;
  min-height: 40px;
  font-size: 30px;
  text-align: left;
}

.ciasno .przebieralnia {
  gap: 8px;
  margin: 0;
  padding: 4px 12px calc(var(--dol) + 2px);
  border-radius: 18px 18px 0 0;
}

.ciasno .graj {
  min-height: 60px;
  font-size: 36px;
}

/* „Zaskocz mnie” staje obok „Graj”, żeby na kafelki zostało więcej wysokości */
.przebieralnia :deep(.traf) {
  display: none;
}

.ciasno .przebieralnia :deep(.cialo) {
  position: static;
}

.ciasno .przebieralnia :deep(.losuj) {
  position: absolute;
  display: flex;
  z-index: 1;
  top: auto;
  right: auto;
  bottom: calc(var(--dol) + 6px);
  left: 12px;
  width: 62px;
  height: 60px;
  margin: 0;
  padding: 0;
}

.ciasno .przebieralnia :deep(.losuj span) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.ciasno .przebieralnia:not(.powrot) .graj {
  margin-left: 74px;
}

.ciasno .powrot .witaj h2 {
  font-size: 27px;
}

/* --- Telefon poziomo --- */

.start.lezy {
  grid-template-columns: 1fr minmax(320px, 52vw);
}

.lezy .scena {
  padding: 0 10px var(--dol) var(--lewo);
}

.lezy h1 {
  font-size: 40px;
}

.lezy .szyld {
  align-self: flex-start;
  padding: 10px 20px 9px;
}

.lezy .miejsce {
  margin-top: -40px;
}

/* Poziomo jest miejsce tylko z boku postaci */
.lezy .drogowskazy {
  top: calc(63px + var(--pasek));
  right: auto;
  left: var(--lewo);
  display: flex;
  flex-direction: column;
}

.lezy .drogowskazy > a,
.lezy .drogowskazy :deep(summary) {
  justify-content: center;
}

.lezy .drogowskazy :deep(.jezyk ul) {
  right: auto;
  left: 0;
}

.lezy .propozycja {
  margin: 0 -10px 0 calc(var(--lewo) * -1);
  padding: 0 2px 0 var(--lewo);
}

.lezy .przebieralnia {
  margin: 6px var(--prawo) 0 0;
  border-radius: 14px 14px 0 0;
}

.lezy .graj {
  min-height: 50px;
  font-size: 30px;
}

.lezy .przebieralnia :deep(.losuj) {
  height: 50px;
}
</style>
