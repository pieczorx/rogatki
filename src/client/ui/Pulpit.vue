<script setup lang="ts">
import {computed} from 'vue'
import {consistOf} from '../../shared/consist.ts'
import {act, actions, ui} from '../state.ts'
import {world} from '../world.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import Podpowiedzi from './Podpowiedzi.vue'
import {naKmh, odmien} from './slowa.ts'

/** Pulpit maszynisty: lewa ręka wybiera kierunek na rozjeździe, prawa trzyma nastawnik */
const drive = computed(() => ui.drive!)
const pociag = computed(() => world.trains.get(drive.value.train))
const sklad = computed(() => (pociag.value ? consistOf(pociag.value.cars, pociag.value.layer) : null))
const vmax = computed(() => naKmh(sklad.value?.speed ?? 7))
const kmh = computed(() => Math.round(drive.value.speed * vmax.value))
const stoi = computed(() => drive.value.speed < 0.02)

const ludzie = computed(() => {
  const t = pociag.value
  const grupy = [...(t?.passengers ?? [])].sort((a, b) => b[1] - a[1])
  return {
    razem: grupy.reduce((s, g) => s + g[1], 0),
    miejsc: t?.seats ?? 0,
    grupy: grupy.map(([id, n]) => ({id, n, nazwa: world.towns.get(id)?.name ?? 'Nieznana stacja'}))
  }
})

const KIERUNKI = [
  {v: -1, znak: 'lewo', nazwa: 'W lewo'},
  {v: 0, znak: 'prosto', nazwa: 'Prosto'},
  {v: 1, znak: 'prawo', nazwa: 'W prawo'}
] as const

async function zawroc(): Promise<void> {
  if (!(await act({t: 'zawroc'}))) return
  actions.throttle(0)
  actions.steer(0)
}

/** Nastawnik zostaje tam, gdzie się go ustawi, bo trzymanie palca przez całą trasę męczy */
const nastaw = (v: -1 | 1): void => actions.throttle(drive.value.throttle === v ? 0 : v)

// Tarcza: 240 stopni, od lewego dołu do prawego dołu
const LUK = 240
const wskazowka = computed(() => -LUK / 2 + Math.min(1, drive.value.speed) * LUK)
const kreski = computed(() => {
  const krok = vmax.value > 160 ? 50 : vmax.value > 80 ? 20 : 10
  const wynik: {kat: number; v: number}[] = []
  for (let v = 0; v <= vmax.value; v += krok) wynik.push({kat: -LUK / 2 + (v / vmax.value) * LUK, v})
  return wynik
})
</script>

<template>
  <section class="pulpit" aria-label="Pulpit maszynisty">
    <Podpowiedzi class="teraz-mozna" :bez="['zawroc', 'wysiadz', 'trab']" />
    <div class="podrozni">
      <Ikona znak="ludzie" />
      <template v-if="sklad?.seats">
        <span class="ile liczba"><b>{{ ludzie.razem }}</b> z {{ ludzie.miejsc }}</span>
        <i class="miejsca" :style="{'--czesc': ludzie.miejsc ? ludzie.razem / ludzie.miejsc : 0}" />
        <ul v-if="ludzie.grupy.length">
          <li v-for="g in ludzie.grupy.slice(0, 3)" :key="g.id"><Ikona znak="dalej" /> <span>{{ g.nazwa }}</span> <b class="liczba">{{ g.n }}</b></li>
          <li v-if="ludzie.grupy.length > 3" class="wiecej">i {{ ludzie.grupy.length - 3 }} {{ odmien(ludzie.grupy.length - 3, 'inne miejsce', 'inne miejsca', 'innych miejsc') }}</li>
        </ul>
        <span v-else class="pusto">Pusto. Stań na stacji i poczekaj na ludzi.</span>
      </template>
      <span v-else class="pusto">Skład towarowy, bez miejsc dla ludzi</span>
    </div>

    <div class="blat tablica">
      <div class="rozjazd" :class="{teraz: drive.junction}" role="group" aria-label="Kierunek na rozjeździe">
        <span class="napis">{{ drive.junction ? 'Rozjazd! Dokąd?' : 'Na rozjeździe' }}</span>
        <button v-for="k in KIERUNKI" :key="k.v" type="button" :aria-pressed="drive.steer === k.v" :aria-label="k.nazwa" @click="actions.steer(k.v)">
          <Ikona :znak="k.znak" />
        </button>
      </div>

      <div class="predkosc" role="img" :aria-label="`Prędkość ${kmh} kilometrów na godzinę`">
        <svg viewBox="-60 -60 120 104" aria-hidden="true">
          <circle r="57" fill="#f7f5ee" />
          <g v-for="k in kreski" :key="k.v" :transform="`rotate(${k.kat})`">
            <path d="M0-54v9" stroke="#1a1a1f" stroke-width="2.6" />
            <text :transform="`translate(0 -36) rotate(${-k.kat})`" text-anchor="middle" dominant-baseline="central">{{ k.v }}</text>
          </g>
          <g class="wskazowka" :style="{rotate: `${wskazowka}deg`}">
            <path d="M-3 9-1-27H1L3 9z" fill="#d8322a" />
          </g>
          <circle r="5.500" fill="#1a1a1f" />
        </svg>
        <span class="liczba"><b>{{ kmh }}</b> km/h</span>
      </div>

      <div class="nastawnik" role="group" aria-label="Nastawnik">
        <span class="napis">{{ drive.throttle > 0 ? 'Jedzie' : drive.throttle < 0 ? 'Hamuje' : stoi ? 'Stoi' : 'Toczy się' }}</span>
        <button type="button" class="hamulec" :aria-pressed="drive.throttle === -1" @click="nastaw(-1)"><Ikona znak="hamulec" /> Hamuj</button>
        <button type="button" class="gaz" :aria-pressed="drive.throttle === 1" @click="nastaw(1)"><Ikona znak="gaz" /> Jedź</button>
      </div>
    </div>

    <div class="reszta">
      <button type="button" class="trab" @click="actions.honk()"><Ikona znak="trabka" /> Trąb <Klawisz k="Spacja" pad="□" /></button>
      <button type="button" :disabled="!stoi" :title="stoi ? undefined : 'Najpierw zatrzymaj pociąg'" @click="zawroc"><Ikona znak="zawroc" /> Zawróć</button>
      <button type="button" @click="act({t: 'wysiadz'})"><Ikona znak="wysiadz" /> Wysiądź</button>
    </div>
  </section>
</template>

<style scoped>
.pulpit {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  width: 640px;
  pointer-events: none;
}

.teraz-mozna {
  margin-bottom: 12px;
}

.podrozni {
  --ikona: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 100%;
  margin-bottom: -4px;
  padding: 9px 18px 13px;
  background: var(--biel);
  box-shadow: var(--cien);
  font: 650 20px/1 var(--napis);
}

.ile b {
  font-size: 27px;
  font-weight: 800;
}

.ile {
  white-space: nowrap;
}

.miejsca {
  flex: none;
  width: 72px;
  height: 12px;
  border: 2px solid var(--druk);
  background: linear-gradient(90deg, var(--druk) calc(var(--czesc) * 100%), #0000 0);
}

.podrozni ul {
  --ikona: 13px;
  display: flex;
  min-width: 0;
  gap: 16px;
}

.podrozni li {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  white-space: nowrap;
}

.podrozni li span {
  overflow: hidden;
  padding: 2px 0;
  text-overflow: ellipsis;
}

.pusto,
.wiecej {
  color: var(--szary);
}

.blat {
  display: grid;
  grid-template-columns: 1fr 150px 1fr;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 12px 18px;
}

.napis {
  display: block;
  grid-column: 1 / -1;
  font: 700 19px/1 var(--napis);
  text-align: center;
}

.rozjazd,
.nastawnik {
  display: grid;
  gap: 8px;
}

.rozjazd {
  grid-template-columns: repeat(3, 1fr);
}

.nastawnik {
  grid-template-columns: 1fr 1fr;
}

.blat button {
  --ikona: 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 72px;
  border: 2px solid rgb(255 255 255 / 0.75);
  border-radius: 6px;
  background: transparent;
  color: #fff;
  font: 750 21px/1 var(--napis);
}

.blat button:hover {
  background: var(--granat-j);
}

.blat button[aria-pressed='true'] {
  border-color: #fff;
  background: #fff;
  color: var(--granat);
}

.hamulec[aria-pressed='true'] {
  background: var(--czerwien-c) !important;
  color: #fff !important;
}

.gaz[aria-pressed='true'] {
  background: var(--zielen-c) !important;
  color: #fff !important;
}

.rozjazd.teraz .napis {
  color: var(--zolty);
}

.rozjazd.teraz button {
  border-color: var(--zolty);
  animation: mrugaj 0.7s steps(2, jump-none) infinite alternate;
}

.rozjazd.teraz button[aria-pressed='true'] {
  background: var(--zolty);
  color: var(--druk);
}

@keyframes mrugaj {
  to {
    box-shadow: 0 0 0 3px var(--zolty);
  }
}

.predkosc {
  position: relative;
  text-align: center;
}

.predkosc svg {
  width: 100%;
  filter: drop-shadow(0 0 0 2px #fff);
}

.predkosc text {
  fill: #1a1a1f;
  font: 700 12px var(--napis);
}

.wskazowka {
  transition: rotate 0.15s linear;
}

.predkosc > span {
  position: absolute;
  right: 0;
  bottom: 6px;
  left: 0;
  color: var(--druk);
  font: 650 15px/1 var(--napis);
}

.predkosc > span b {
  font-size: 25px;
  font-weight: 800;
}

.reszta {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.reszta button {
  --ikona: 22px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 6px 16px;
  border: 0;
  border-radius: 6px;
  background: var(--biel);
  color: var(--granat);
  box-shadow: var(--cien);
  font: 700 21px/1 var(--napis);
}

.reszta button:hover:not(:disabled) {
  background: #fff;
}

.reszta button:disabled {
  background: #dcd9ce;
  color: var(--szary);
  box-shadow: none;
}

.reszta .trab {
  background: var(--zolty);
  color: var(--druk);
}

/* --- Telefon: kierunek pod lewym kciukiem, nastawnik pod prawym --- */

.ciasno .pulpit {
  position: absolute;
  inset: auto var(--prawo) var(--dol) var(--lewo);
  display: grid;
  grid-template-areas:
    'mozna mozna'
    'podrozni podrozni'
    'reszta reszta'
    'rozjazd nastawnik';
  grid-template-columns: 1fr 132px;
  gap: 10px;
  align-items: end;
  justify-items: stretch;
  width: auto;
}

.ciasno .teraz-mozna {
  grid-area: mozna;
  margin: 0;
}

.ciasno .blat {
  display: contents;
}

.ciasno .podrozni {
  grid-area: podrozni;
  gap: 8px;
  margin: 0;
  padding: 8px 118px 8px 12px;
  min-height: 50px;
}

.ciasno .podrozni ul {
  flex-direction: column;
  gap: 4px;
}

.ciasno .podrozni li:nth-child(n + 3) {
  display: none;
}

.ciasno .miejsca {
  display: none;
}

.ciasno .predkosc {
  position: relative;
  z-index: 1;
  grid-area: podrozni;
  align-self: center;
  justify-self: end;
  padding: 7px 12px;
  margin-right: 8px;
  border-radius: 4px;
  background: var(--granat);
}

.ciasno .predkosc svg {
  display: none;
}

.ciasno .predkosc > span {
  position: static;
  color: #fff;
  font-size: 17px;
}

.ciasno .predkosc > span b {
  font-size: 32px;
}

.ciasno .reszta {
  grid-area: reszta;
  justify-content: space-between;
  margin: 0;
}

.ciasno .reszta button {
  padding: 6px 12px;
}

.ciasno .rozjazd {
  grid-area: rozjazd;
  gap: 6px;
  padding: 9px;
  border-radius: 8px;
  background: var(--granat);
  color: #fff;
}

.ciasno .nastawnik {
  display: flex;
  grid-area: nastawnik;
  flex-direction: column-reverse;
  gap: 6px;
  padding: 9px;
  border-radius: 8px;
  background: var(--granat);
  color: #fff;
}

.ciasno .nastawnik .napis {
  order: 1;
}

.ciasno .rozjazd button {
  min-height: 92px;
}

.ciasno .nastawnik button {
  min-height: 78px;
  font-size: 24px;
}

.ciasno .nastawnik .hamulec {
  min-height: 64px;
}

.lezy .pulpit {
  grid-template-areas:
    '. mozna nastawnik'
    'rozjazd reszta nastawnik';
  grid-template-columns: 218px 1fr 128px;
}

.lezy .rozjazd {
  gap: 9px 8px;
}

.lezy .reszta,
.lezy .teraz-mozna {
  justify-content: center;
  justify-self: center;
  gap: 8px;
}

/* Między celem a mapką jest akurat miejsce na jeden pasek: kto jedzie i jak szybko */
.lezy .podrozni {
  position: fixed;
  top: var(--gora);
  right: calc(var(--prawo) + 156px);
  left: calc(var(--lewo) + 312px);
  padding-right: 100px;
}

.lezy .podrozni li {
  max-width: 100%;
}

.lezy .podrozni ul {
  gap: 0;
}

.lezy .predkosc {
  position: fixed;
  top: calc(var(--gora) + 5px);
  right: calc(var(--prawo) + 156px);
}
</style>
