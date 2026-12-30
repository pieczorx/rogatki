<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, shallowRef} from 'vue'
import {consistOf} from '../../shared/consist.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {lookAhead, stacjaPociagu} from '../ahead.ts'
import {aboard, cargoOf} from '../../shared/zapelnienie.ts'
import {act, actions, openPanel, ui} from '../state.ts'
import {world} from '../world.ts'
import {getOff} from '../wysiadka.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import {nazwaCelu} from './pamiec.ts'
import Podpowiedzi from './Podpowiedzi.vue'
import {kwota, liczba, naKmh} from './slowa.ts'
import {uklad} from './uklad.ts'
import Zapelnienie from './Zapelnienie.vue'

/**
 * Pulpit maszynisty: lewa ręka wybiera kierunek na rozjeździe, prawa trzyma nastawnik, a nad nimi przesuwa się trasa.
 * W kabinie 3D zegary wiszą w świecie, więc zostaje z niego tylko trasa i zwrotnica.
 */
const drive = computed(() => ui.drive!)
const pociag = computed(() => world.trains.get(drive.value.train))
const sklad = computed(() => (pociag.value ? consistOf(pociag.value.cars, pociag.value.layer) : null))
const vmax = computed(() => naKmh(sklad.value?.speed ?? 7))
const kmh = computed(() => Math.round(drive.value.speed * vmax.value))
const stoi = computed(() => drive.value.speed < 0.02)
const ludzi = computed(() => aboard(pociag.value?.passengers ?? []))
const towar = computed(() => cargoOf(pociag.value?.cars ?? []))
/** Skład mieszany pokazuje towar tylko wtedy, gdy nikt nie jedzie; tak samo robi tabliczka nad pociągiem */
const towarowy = computed(() => towar.value.room > 0 && !ludzi.value)
const razem = computed(() => (pociag.value?.due ?? []).reduce((s, d) => s + d[1], 0))
const cele = computed(() =>
  (pociag.value?.passengers ?? []).toSorted((a, b) => b[1] - a[1]).map(([to, n]) => ({to, n, nazwa: nazwaCelu(to)}))
)
/** Na telefonie jeden cel, ale z całą nazwą: z dwóch zostawało „D.” i „Ponied…” */
const dokadJada = computed(() => cele.value.slice(0, uklad.ciasno ? 1 : 3))
const pozostali = computed(() => cele.value.slice(dokadJada.value.length))

const KIERUNKI = [
  {v: -1, znak: 'lewo', nazwa: tr('W lewo')},
  {v: 0, znak: 'prosto', nazwa: tr('Prosto')},
  {v: 1, znak: 'prawo', nazwa: tr('W prawo')}
] as const

async function zawroc(): Promise<void> {
  if (!(await act({t: 'zawroc'}))) return
  actions.throttle(0)
  actions.steer(0)
}

/** Nastawnik zostaje tam, gdzie się go ustawi, bo trzymanie palca przez całą trasę męczy */
const nastaw = (v: -1 | 1): void => actions.throttle(drive.value.throttle === v ? 0 : v)

const autobus = computed(() => pociag.value?.layer === 'bus')
/** Pociąg dostaje wtedy przycisk „Jedź na czerwonym”, a autobus po prostu czeka, więc trzeba powiedzieć, na co */
const czerwone = computed(() => autobus.value && stoi.value && pociag.value?.status === 'czerwone')
const nazwaZwrotu = computed(() => (autobus.value ? tr('Zawróć') : tr('Zmień kierunek')))
const opisZwrotu = computed(() => {
  if (!stoi.value) return autobus.value ? tr('Zawrócisz, gdy autobus stanie') : tr('Kierunek zmienisz, gdy pociąg stanie')
  return `${nazwaZwrotu.value} (T)`
})
/** Na telefonie te przyciski są już na pulpicie. Zostaje tylko zmiana kierunku, gdy dalej nie ma dokąd jechać. */
const naPulpicie = computed(() => {
  if (!uklad.ciasno || ui.eyes) return []
  return ['jedz', 'zawroc', 'wysiadz', 'oczy'].filter(id => id !== 'zawroc' || ui.prompts[0]?.id !== id)
})

// --- Trasa: co jest przed pociągiem i jak daleko ---

/** Tyle pól mieści się na pasku */
const ZASIEG = 60
interface Trasa {
  stacja: {nazwa: string; far: number; wysiada: number} | null
  rozjazd: number | null
  koniec: number | null
}
const trasa = shallowRef<Trasa>({stacja: null, rozjazd: null, koniec: null})
/** Stacja, z której pociąg rusza, nie jest następną */
let skad: number | null = null
function rozejrzyj(): void {
  const t = pociag.value
  const m = world.moving.get(drive.value.train)?.motion
  if (!t || !m) return
  if (m.v === 0) skad = stacjaPociagu(t)?.id ?? null
  const {station, junction, end} = lookAhead(m, t.layer, drive.value.steer, 170, skad)
  trasa.value = {
    stacja: station && {
      nazwa: station.info.name,
      far: Math.max(0, station.far),
      wysiada: (t.passengers ?? []).reduce((n, g) => n + (g[0] === station.info.town || Math.abs(g[0]) === station.info.id ? g[1] : 0), 0)
    },
    rozjazd: junction && junction.far > 0 && junction.far < ZASIEG ? junction.far : null,
    koniec: end !== null && end < ZASIEG ? Math.max(0, end) : null
  }
}
let zegar = 0
onMounted(() => {
  rozejrzyj()
  zegar = window.setInterval(rozejrzyj, 160)
})
onBeforeUnmount(() => clearInterval(zegar))

const gdzie = (far: number): string => `${Math.min(1, far / ZASIEG) * 100}%`
/** Pole ma na oko dziesięć metrów */
const daleko = (far: number): string => (far >= 100 ? `${liczba(Math.round(far / 10) / 10)} km` : `${liczba(Math.round(far) * 10)} m`)

// --- Prędkościomierz z klocków: 240 stopni od lewego dołu do prawego ---

const KLOCKOW = 25
const KLOCKI = Array.from({length: KLOCKOW}, (_, i) => {
  const t = i / (KLOCKOW - 1)
  return {t, kat: -120 + t * 240, barwa: t < 0.55 ? '#6fd394' : t < 0.82 ? '#ffc83d' : '#ff6f55'}
})
</script>

<template>
  <section class="pulpit" :class="{stoi, kabina: ui.view === 'oczy'}" :aria-label="tr('Pulpit maszynisty')">
    <Podpowiedzi class="teraz-mozna" :bez="['zawroc', 'wysiadz', 'trab']" :nigdy="naPulpicie" />
    <div class="blat">
      <div
        class="trasa"
        :class="{blisko: trasa.stacja && trasa.stacja.far < 14, pusta: !trasa.stacja && trasa.rozjazd === null && trasa.koniec === null}"
      >
        <span class="nastepna">
          <span v-if="czerwone" class="nazwa">{{ tr('Czeka na zielone') }}</span>
          <template v-else-if="trasa.stacja">
            <span class="nazwa">{{ trasa.stacja.nazwa }}</span>
            <b class="liczba">{{ daleko(trasa.stacja.far) }}</b>
          </template>
          <span v-else-if="trasa.koniec !== null" class="nazwa alarm">{{
            autobus
              ? tr('Koniec ulicy za {ile}', {ile: daleko(trasa.koniec)})
              : trasa.koniec < 1
                ? tr('Dalej nie ma toru')
                : tr('Koniec toru za {ile}', {ile: daleko(trasa.koniec)})
          }}</span>
          <span v-else class="nazwa pusto">{{
            autobus ? tr('Ulica wolna, przystanku nie widać') : tr('Szlak wolny, przystanku nie widać')
          }}</span>
        </span>
        <span class="linia" :class="{ulica: autobus}" aria-hidden="true">
          <i v-if="trasa.rozjazd !== null" class="zwrotnica" :style="{left: gdzie(trasa.rozjazd)}" />
          <i v-if="trasa.koniec !== null" class="koziol" :style="{left: gdzie(trasa.koniec)}" />
          <i v-if="trasa.stacja" class="peron" :style="{left: gdzie(trasa.stacja.far)}">
            <Ikona znak="stacja" /><u v-if="trasa.stacja.wysiada" class="liczba">−{{ trasa.stacja.wysiada }}</u>
          </i>
          <svg v-if="autobus" class="loko" viewBox="0 0 30 18">
            <path fill="#ff6f55" d="M2 2h23l3 4v8H2z" />
            <path fill="#b13425" d="M2 10h26v4H2z" />
            <path fill="#d8eef7" d="M4 4h5v4H4zM11 4h5v4h-5zM18 4h6l2 4h-8z" />
            <path fill="#1b2338" d="M5 13h5v4H5zM19 13h5v4h-5z" />
          </svg>
          <svg v-else class="loko" viewBox="0 0 30 18">
            <path fill="#ff6f55" d="M1 2h17l9 7v5H1z" />
            <path fill="#b13425" d="M1 10h26v5H1z" />
            <path fill="#d8eef7" d="M4 4.500h5v4H4zM11 4.500h6l4.500 4H11z" />
            <path fill="#1b2338" d="M4 14h5v3H4zM18 14h5v3h-5z" />
          </svg>
        </span>
      </div>

      <div
        class="rozjazd"
        :class="{teraz: drive.junction}"
        role="group"
        :aria-label="drive.junction ? tr('Rozjazd! Dokąd?') : tr('Kierunek na rozjeździe')"
      >
        <button
          v-for="k in KIERUNKI"
          :key="k.v"
          type="button"
          :aria-pressed="drive.steer === k.v"
          :aria-label="k.nazwa"
          :title="k.nazwa"
          @click="actions.steer(k.v)"
        >
          <Ikona :znak="k.znak" />
        </button>
      </div>

      <div class="predkosc" role="img" :aria-label="tr('Prędkość {n} kilometrów na godzinę', {n: kmh})">
        <svg viewBox="-60 -60 120 112" aria-hidden="true">
          <path class="tarcza" d="M-24-58h48L58-24v48L36 46h-72L-58 24v-48z" />
          <path fill="#fff" fill-opacity=".1" d="M-24-58h48L-58 24v-48z" />
          <path
            v-for="k in KLOCKI"
            :key="k.kat"
            :transform="`rotate(${k.kat})`"
            d="M-3.700-51h7.400l-.9 12h-5.600z"
            :fill="k.barwa"
            :opacity="drive.speed > 0.02 && drive.speed >= k.t - 0.015 ? 1 : 0.2"
          />
        </svg>
        <span class="liczba"><b>{{ kmh }}</b> km/h</span>
      </div>

      <div class="nastawnik" role="group" :aria-label="tr('Nastawnik')">
        <button type="button" class="hamulec" :aria-pressed="drive.throttle === -1" @click="nastaw(-1)">
          <Ikona znak="hamulec" /> {{ tr('Hamuj') }}
        </button>
        <button type="button" class="gaz" data-krok="gaz" :aria-pressed="drive.throttle === 1" @click="nastaw(1)">
          <Ikona znak="gaz" /> {{ tr('Jedź') }}
        </button>
      </div>

      <div v-if="pociag && (sklad?.seats || towar.room)" class="wioza">
        <button type="button" :title="tr('Skład i pasażerowie')" @click="openPanel({kind: 'pociag', id: drive.train})">
          <Zapelnienie v-if="towarowy" :ile="towar.amount" :miejsc="towar.room" towar slowo />
          <Zapelnienie v-else :ile="ludzi" :miejsc="pociag.seats" slowo />
        </button>
        <span v-for="d in dokadJada" :key="d.to" class="cel"><i>{{ d.nazwa }}</i> <b class="liczba">{{ d.n }}</b></span>
        <span v-if="pozostali.length" class="cel" :title="pozostali.map(d => `${d.nazwa} ${d.n}`).join(', ')">
          <b class="liczba">+{{ pozostali.reduce((s, d) => s + d.n, 0) }}</b>
        </span>
        <span v-if="razem" class="zaplata liczba">{{ tr('ok. {cena}', {cena: kwota(razem)}) }}</span>
      </div>

      <div class="reszta">
        <button type="button" class="trab" :title="tr('Trąb (Spacja)')" :aria-label="tr('Trąb')" @click="actions.honk()">
          <Ikona znak="trabka" />
        </button>
        <button type="button" data-krok="zawroc" :aria-label="nazwaZwrotu" :disabled="!stoi" :title="opisZwrotu" @click="zawroc">
          <Ikona znak="zawroc" />
        </button>
        <button type="button" class="wysiadka" data-krok="wysiadz" :title="tr('Wysiądź (X)')" :aria-label="tr('Wysiądź')" @click="getOff()">
          <Ikona znak="wysiadz" /> <span class="napis">{{ tr('Wysiądź') }}</span> <Klawisz k="X" pad="△" />
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pulpit {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 12px;
  width: max-content;
  max-width: calc(var(--wolne) - 24px);
  pointer-events: none;
}

.teraz-mozna {
  max-width: 100%;
}

/* Trasa i klawisze leżą na jednym blacie, a zegar wystaje z niego jak prawdziwy */
.blat {
  position: relative;
  display: grid;
  grid-template-areas:
    'predkosc trasa trasa trasa'
    'predkosc wioza wioza wioza'
    'predkosc rozjazd nastawnik reszta';
  align-items: center;
  gap: 7px 13px;
  padding: 7px 16px 13px 12px;
}

.blat::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  border-radius: 16px;
  corner-shape: bevel;
  background:
    var(--scianki) center / 100% 100%,
    linear-gradient(rgb(29 53 96 / 0.94), rgb(20 38 72 / 0.96));
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.28),
    0 5px 0 var(--granat-c),
    var(--cien);
  content: '';
}

/* --- Trasa --- */

.trasa {
  display: grid;
  grid-area: trasa;
  grid-template-columns: minmax(0, 200px) minmax(0, 1fr);
  align-items: center;
  gap: 18px;
  min-width: 0;
  color: #fff;
}

.nastepna {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  font: 720 19px/1.1 var(--napis);
  white-space: nowrap;
}

.nazwa {
  overflow: hidden;
  text-overflow: ellipsis;
}

.pusto {
  color: #b9c6de;
}

.alarm {
  color: #ffb3a4;
}

.nastepna b {
  color: var(--zolty);
  font-size: 21px;
  font-weight: 800;
}

.linia {
  position: relative;
  height: 28px;
  margin: 0 20px 0 6px;
}

/* Tor z podkładami */
.linia::before {
  position: absolute;
  inset: 11px -14px 9px 0;
  border-block: 2px solid #a9b6cc;
  background: repeating-linear-gradient(90deg, #8a6a48 0 4px, transparent 4px 11px);
  content: '';
}

/* Autobus: jezdnia z przerywaną linią */
.linia.ulica::before {
  border-color: #7f8ba3;
  background: repeating-linear-gradient(90deg, #e9e4d4 0 9px, transparent 9px 18px) 0 50% / 100% 2px no-repeat #565c6e;
}

.linia i {
  position: absolute;
  top: 50%;
  translate: -50% -50%;
  transition: left 0.18s linear;
}

.loko {
  position: absolute;
  top: 3px;
  left: -8px;
  width: 34px;
}

.zwrotnica {
  width: 15px;
  height: 15px;
  border: 2px solid var(--druk);
  background: var(--zolty);
  rotate: 45deg;
}

.koziol {
  width: 9px;
  height: 24px;
  background: repeating-linear-gradient(#ff6f55 0 6px, #fff 6px 12px);
}

.peron {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 27px;
  padding: 0 6px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #fff;
  color: var(--granat);
  box-shadow: 0 2px 0 #aab6cc;
}

.peron u {
  color: var(--zielen-c);
  font: 800 18px/1 var(--napis);
  text-decoration: none;
}

.blisko .peron {
  background: var(--zolty);
  box-shadow: 0 2px 0 var(--zolty-c);
}

/* --- Kto jedzie, dokąd i za ile --- */

.wioza {
  display: flex;
  grid-area: wioza;
  align-items: center;
  gap: 9px;
  min-width: 0;
  overflow: hidden;
  color: #dbe5f6;
  font: 680 19px/1.1 var(--napis);
  white-space: nowrap;
}

.blat .wioza button {
  flex: none;
  height: auto;
  min-width: 0;
  padding: 0;
  background: none;
  box-shadow: none;
  font: inherit;
  translate: none;
}

.cel {
  display: flex;
  gap: 5px;
  min-width: 0;
}

.cel:not(:has(i)) {
  flex: none;
}

/* Skraca się nazwa, a liczba zostaje cała */
.cel i {
  overflow: hidden;
  font-style: normal;
  text-overflow: ellipsis;
}

.cel b {
  color: #fff;
  font-weight: 800;
}

.zaplata {
  flex: none;
  margin-left: auto;
  color: var(--zolty);
  font-weight: 780;
}

/* --- Klawisze --- */

.rozjazd,
.nastawnik,
.reszta {
  display: flex;
  gap: 6px;
}

.rozjazd {
  grid-area: rozjazd;
}

.nastawnik {
  grid-area: nastawnik;
}

.reszta {
  grid-area: reszta;
}

.blat button {
  --lico: #35588f;
  --bok: #162a50;
  --ikona: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 48px;
  height: 50px;
  padding: 0 8px;
  border: 0;
  border-radius: 9px;
  corner-shape: bevel;
  background: var(--lico);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 5px 0 var(--bok);
  color: #fff;
  font: 790 23px/1 var(--napis);
  transition:
    translate 0.3s var(--sprezyna),
    box-shadow 0.1s,
    background 0.12s;
}

.blat button:hover:not(:disabled) {
  filter: brightness(1.1);
}

/* Wciśnięty klawisz zostaje na dole, dopóki trzyma */
.blat button:active:not(:disabled),
.blat button[aria-pressed='true'] {
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 1px 0 var(--bok);
  translate: 0 4px;
}

.rozjazd [aria-pressed='true'] {
  --lico: #fff4d9;
  color: var(--druk);
}

.rozjazd.teraz button {
  animation: mrugaj 0.55s steps(2, jump-none) infinite alternate;
}

.rozjazd.teraz [aria-pressed='true'] {
  --lico: var(--zolty);
  animation: none;
}

@keyframes mrugaj {
  to {
    background: #6b87b5;
    color: var(--zolty-j);
  }
}

.nastawnik button {
  --ikona: 24px;
  min-width: 100px;
  height: 58px;
}

.nastawnik .hamulec {
  --lico: #b93a29;
  --bok: #6d1c11;
}

.nastawnik .gaz {
  --lico: #2f8a58;
  --bok: #174a2e;
}

.nastawnik .hamulec[aria-pressed='true'] {
  --lico: #ef5b43;
}

.nastawnik .gaz[aria-pressed='true'] {
  --lico: #3fb274;
}

.reszta button {
  --ikona: 21px;
  height: 44px;
  background: rgb(255 255 255 / 0.13);
  box-shadow: inset 0 1.5px 0 rgb(255 255 255 / 0.22);
}

.reszta button:active:not(:disabled) {
  box-shadow: none;
}

.reszta button:disabled {
  opacity: 0.45;
}

.wysiadka .napis {
  display: none;
}

/* --- Zegar --- */

.predkosc {
  position: relative;
  grid-area: predkosc;
  width: 138px;
  height: 108px;
  margin: -34px 0 0 -4px;
}

.predkosc svg {
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 138px;
  filter: drop-shadow(0 4px 0 #0b1730) drop-shadow(0 6px 8px rgb(9 18 38 / 0.45));
}

.tarcza {
  fill: #14233f;
  stroke: #fff4d9;
  stroke-width: 3;
}

.predkosc > span {
  position: absolute;
  right: 0;
  bottom: 13px;
  left: 0;
  display: grid;
  justify-items: center;
  color: #b9c6de;
  font: 680 16px/1 var(--napis);
}

.predkosc b {
  color: #fff;
  font-size: 48px;
  font-weight: 840;
  line-height: 0.88;
}

/* --- Kabina: zegary i manetki są w świecie --- */

.kabina .blat {
  grid-template-areas: 'wioza trasa rozjazd reszta';
  padding: 6px 14px;
}

.interfejs:not(.ciasno) .kabina .pusta {
  display: none;
}

/* W kabinie wisi licznik, a nie cała lista: resztę widać za szybą */
.kabina .wioza > span {
  display: none;
}

.kabina .blat::before {
  background: var(--szklo);
  box-shadow: inset 0 1.5px 0 rgb(255 255 255 / 0.22);
  backdrop-filter: var(--rozmyj);
}

.kabina .trasa {
  width: 430px;
}

.kabina .predkosc,
.kabina .nastawnik,
.kabina .reszta > :not(.wysiadka),
.kabina .rozjazd:not(.teraz) {
  display: none;
}

/* --- Telefon: kierunek pod lewym kciukiem, nastawnik pod prawym --- */

.ciasno .pulpit {
  position: absolute;
  inset: auto var(--prawo) calc(var(--dol) + 4px) var(--lewo);
  width: auto;
  max-width: none;
  gap: 10px;
  justify-items: stretch;
}

.ciasno .blat {
  grid-template-areas:
    'predkosc reszta'
    'wioza wioza'
    'trasa trasa'
    'rozjazd nastawnik';
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px 6px;
  padding: 0;
}

.ciasno .blat::before {
  display: none;
}

.ciasno .teraz-mozna {
  justify-self: end;
}

.ciasno .trasa {
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
  padding: 7px 12px 4px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--szklo);
}

.ciasno .nastepna {
  justify-content: space-between;
}

.ciasno .linia {
  height: 26px;
}

.ciasno .predkosc {
  width: 104px;
  height: 92px;
  margin: 0;
}

.ciasno .predkosc svg {
  bottom: -4px;
  width: 104px;
}

.ciasno .predkosc > span {
  bottom: 10px;
  font-size: 15px;
}

.ciasno .predkosc b {
  font-size: 36px;
}

.ciasno .reszta,
.ciasno .nastawnik {
  align-self: end;
  justify-self: end;
}

.ciasno .reszta button {
  width: 48px;
  height: 46px;
  background: var(--szklo);
}

.ciasno .reszta {
  flex-wrap: wrap;
  justify-content: flex-end;
}

/* Na telefonie nie ma klawisza X, więc przycisk jest duży i podpisany */
.ciasno .reszta .wysiadka {
  order: -1;
  width: auto;
  height: 54px;
  padding: 0 18px;
  background: #35588f;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.3),
    0 4px 0 #162a50;
}

.ciasno .wysiadka .napis {
  display: inline;
}

.ciasno .wioza {
  padding: 4px 10px 4px 4px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--szklo);
}

.ciasno .rozjazd button {
  --ikona: 28px;
  width: 54px;
  height: 64px;
}

.ciasno .nastawnik button {
  --ikona: 26px;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  width: 86px;
  height: 64px;
  font-size: 20px;
}

.lezy .pulpit {
  grid-template-columns: minmax(0, 1fr);
}

.lezy .blat {
  grid-template-areas:
    'predkosc wioza reszta'
    'rozjazd trasa nastawnik';
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: end;
  gap: 8px 14px;
}

.lezy .reszta {
  justify-content: flex-end;
}

.lezy .teraz-mozna {
  position: absolute;
  right: 200px;
  bottom: 74px;
  left: 190px;
  justify-self: center;
  justify-content: center;
}

.lezy .pulpit:has(.wioza) .teraz-mozna {
  bottom: 120px;
}

/* Na dotyku nie ma klawiszy, więc manetki zostają także w kabinie, ale prześwitują */
.ciasno .kabina .blat {
  grid-template-areas:
    'wioza reszta'
    'trasa trasa'
    'rozjazd nastawnik';
}

.ciasno .kabina .trasa {
  width: auto;
}

@media (pointer: coarse) {
  .ciasno .kabina .nastawnik,
  .ciasno .kabina .rozjazd {
    display: flex;
    opacity: 0.8;
  }
}

.lezy .kabina .blat {
  grid-template-areas:
    'wioza . reszta'
    'rozjazd trasa nastawnik';
}
</style>
