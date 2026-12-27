<script setup lang="ts">
import {computed} from 'vue'
import {consistOf} from '../../shared/consist.ts'
import {act, actions, ui} from '../state.ts'
import {world} from '../world.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import Podpowiedzi from './Podpowiedzi.vue'
import {naKmh, odmien} from './slowa.ts'
import {uklad} from './uklad.ts'

/** Pulpit maszynisty, niski, bo tor przed pociągiem jest ważniejszy: lewa ręka wybiera kierunek na rozjeździe, prawa trzyma nastawnik */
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

/** Ile celów zmieści się z pełną nazwą. Reszta to sama liczba, bo i tak nikt nie czyta sześciu wierszy w biegu. */
const widac = computed(() => (uklad.lezy ? 2 : uklad.ciasno || ludzie.value.grupy.length > 2 ? 1 : 2))
const ukryte = computed(() => (uklad.lezy ? 0 : ludzie.value.grupy.length - widac.value))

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
    <div class="blat tablica">
      <div class="podrozni">
        <template v-if="sklad?.seats">
          <span class="ile liczba"><Ikona znak="ludzie" /> <b>{{ ludzie.razem }}</b> z {{ ludzie.miejsc }}</span>
          <i class="miejsca" :style="{'--czesc': ludzie.miejsc ? ludzie.razem / ludzie.miejsc : 0}" />
          <ul v-if="ludzie.grupy.length">
            <li v-for="g in ludzie.grupy.slice(0, widac)" :key="g.id"><span>{{ g.nazwa }}</span> <b class="liczba">{{ g.n }}</b></li>
            <li v-if="ukryte > 0" class="wiecej">
              {{ uklad.ciasno ? `+${ukryte}` : `i ${ukryte} ${odmien(ukryte, 'inne miejsce', 'inne miejsca', 'innych miejsc')}` }}
            </li>
          </ul>
          <span v-else class="pusto">{{ uklad.ciasno && !uklad.lezy ? 'Czekaj na stacji' : 'Stań na stacji i poczekaj na ludzi' }}</span>
        </template>
        <span v-else class="pusto">Skład towarowy</span>
      </div>

      <div class="rozjazd" :class="{teraz: drive.junction}" role="group" aria-label="Kierunek na rozjeździe">
        <span class="napis">{{ drive.junction ? 'Rozjazd! Dokąd?' : 'Na rozjeździe' }}</span>
        <button
          v-for="k in KIERUNKI"
          :key="k.v"
          type="button"
          :aria-pressed="drive.steer === k.v"
          :aria-label="k.nazwa"
          @click="actions.steer(k.v)"
        >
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
        <span class="napis">{{ drive.throttle > 0 ? 'Jedzie' : stoi ? 'Stoi' : drive.throttle < 0 ? 'Hamuje' : 'Toczy się' }}</span>
        <button type="button" class="hamulec" :aria-pressed="drive.throttle === -1" @click="nastaw(-1)">
          <Ikona znak="hamulec" /> Hamuj
        </button>
        <button type="button" class="gaz" :aria-pressed="drive.throttle === 1" @click="nastaw(1)"><Ikona znak="gaz" /> Jedź</button>
      </div>

      <div class="reszta">
        <button type="button" class="trab" @click="actions.honk()">
          <span class="znaki"><Ikona znak="trabka" /> <Klawisz k="Spacja" pad="□" /></span> Trąb
        </button>
        <button type="button" :disabled="!stoi" :title="stoi ? undefined : 'Najpierw zatrzymaj pociąg'" @click="zawroc">
          <span class="znaki"><Ikona znak="zawroc" /> <Klawisz k="T" pad="R3" /></span> Zawróć
        </button>
        <button type="button" @click="act({t: 'wysiadz'})">
          <span class="znaki"><Ikona znak="wysiadz" /></span> Wysiądź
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
  gap: 8px;
  container-type: inline-size;
  pointer-events: none;
}

.teraz-mozna {
  max-width: 100%;
}

.teraz-mozna :deep(.glowna) {
  min-height: 48px;
  padding: 5px 16px;
  font-size: 24px;
}

.blat {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 108px auto auto;
  align-items: center;
  gap: 14px;
  box-sizing: border-box;
  width: 100%;
  padding: 9px 14px;
}

/* --- Pasażerowie: papierowa kartka wetknięta w pulpit --- */

.podrozni {
  display: grid;
  align-content: center;
  align-self: stretch;
  gap: 5px;
  min-width: 0;
  padding: 6px 10px;
  border-radius: 3px;
  background: var(--biel);
  color: var(--druk);
  font: 650 18px/1 var(--napis);
}

.ile {
  --ikona: 20px;
  display: flex;
  align-items: baseline;
  gap: 5px;
  white-space: nowrap;
}

.ile .ikona {
  align-self: center;
  margin-right: 2px;
}

.ile b {
  font-size: 25px;
  font-weight: 800;
}

.miejsca {
  height: 6px;
  background: linear-gradient(90deg, var(--granat) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

ul {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
}

li {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
}

li span {
  overflow: hidden;
  padding: 1px 0;
  text-overflow: ellipsis;
}

.pusto {
  line-height: 1.05;
}

.pusto,
.wiecej {
  color: var(--szary);
}

/* --- Rozjazd i nastawnik --- */

.napis {
  display: block;
  grid-column: 1 / -1;
  font: 700 17px/1 var(--napis);
  text-align: center;
}

.rozjazd,
.nastawnik {
  display: grid;
  gap: 6px;
}

.rozjazd {
  grid-template-columns: repeat(3, 50px);
}

.nastawnik {
  grid-template-columns: repeat(2, 88px);
}

.rozjazd button,
.nastawnik button {
  --ikona: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 50px;
  padding: 2px;
  border: 2px solid rgb(255 255 255 / 0.75);
  border-radius: 6px;
  background: transparent;
  color: #fff;
  font: 750 21px/1 var(--napis);
}

.nastawnik button {
  --ikona: 22px;
}

.rozjazd button:hover,
.nastawnik button:hover {
  background: var(--granat-j);
}

.rozjazd button[aria-pressed='true'] {
  border-color: #fff;
  background: #fff;
  color: var(--granat);
}

.nastawnik .hamulec[aria-pressed='true'] {
  border-color: #fff;
  background: var(--czerwien-c);
}

.nastawnik .gaz[aria-pressed='true'] {
  border-color: #fff;
  background: var(--zielen-c);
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
    box-shadow: 0 0 0 2px var(--zolty);
  }
}

.predkosc {
  position: relative;
  text-align: center;
}

.predkosc svg {
  display: block;
  width: 100%;
}

.predkosc text {
  fill: #1a1a1f;
  font: 700 14px var(--napis);
}

.wskazowka {
  transition: rotate 0.15s linear;
}

.predkosc > span {
  position: absolute;
  right: 0;
  bottom: 2px;
  left: 0;
  color: var(--druk);
  font: 650 15px/1 var(--napis);
}

.predkosc > span b {
  font-size: 23px;
  font-weight: 800;
}

/* --- Trąbienie, zawracanie, wysiadanie --- */

.reszta {
  display: flex;
  align-self: stretch;
  gap: 6px;
}

.reszta button {
  --ikona: 22px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 58px;
  min-height: 50px;
  padding: 4px 7px;
  border: 0;
  border-radius: 6px;
  background: var(--biel);
  color: var(--granat);
  font: 700 18px/1 var(--napis);
}

.znaki {
  display: flex;
  align-items: center;
  gap: 5px;
}

.reszta button:hover:not(:disabled) {
  background: #fff;
}

.reszta button:disabled {
  background: #c9cbd0;
  color: #50525c;
}

.reszta .trab {
  background: var(--zolty);
  color: var(--druk);
}

/* Otwarty panel zabiera miejsce, więc najpierw znikają klawisze, a potem to, co widać też w świecie */
@container (max-width: 900px) {
  .blat {
    grid-template-columns: minmax(0, 1fr) auto 92px auto auto;
    gap: 10px;
    padding: 9px 11px;
  }

  .nastawnik {
    grid-template-columns: repeat(2, 80px);
  }

  .reszta .klawisz {
    display: none;
  }

  .predkosc > span b {
    font-size: 19px;
  }
}

@container (max-width: 760px) {
  .blat {
    grid-template-columns: auto auto auto;
    justify-content: center;
  }

  .podrozni,
  .predkosc {
    display: none;
  }
}

/* --- Telefon: kierunek pod lewym kciukiem, nastawnik pod prawym --- */

.ciasno .pulpit {
  position: absolute;
  inset: auto var(--prawo) var(--dol) var(--lewo);
  grid-template-areas:
    'mozna mozna mozna'
    'podrozni predkosc reszta'
    'rozjazd rozjazd nastawnik';
  grid-template-columns: minmax(0, 1fr) 72px 150px;
  gap: 7px 6px;
  align-items: stretch;
  justify-items: stretch;
  width: auto;
  container-type: normal;
}

.ciasno .blat {
  display: contents;
}

.ciasno .teraz-mozna {
  grid-area: mozna;
  justify-self: end;
}

.ciasno .podrozni {
  grid-area: podrozni;
  gap: 3px;
  padding: 4px 9px;
  box-shadow: var(--cien);
}

.ciasno .miejsca {
  display: none;
}

.ciasno .ile b {
  font-size: 22px;
}

.ciasno ul {
  display: flex;
  gap: 5px;
  font-size: 17px;
}

.ciasno .wiecej {
  flex: none;
}

.ciasno .predkosc {
  display: grid;
  grid-area: predkosc;
  place-items: center;
  border-radius: 4px;
  background: var(--granat);
}

.ciasno .predkosc svg {
  display: none;
}

.ciasno .predkosc > span {
  position: static;
  display: grid;
  gap: 1px;
  color: #fff;
}

.ciasno .predkosc > span b {
  font-size: 28px;
}

.ciasno .reszta {
  grid-area: reszta;
}

.ciasno .reszta button {
  flex: 1;
  gap: 3px;
  min-width: 0;
  min-height: 52px;
  padding: 2px 0;
  box-shadow: var(--cien);
  font-size: 16px;
}

.ciasno .reszta .klawisz {
  display: none;
}

.ciasno .rozjazd,
.ciasno .nastawnik {
  padding: 8px;
  border-radius: 8px;
  background: var(--granat);
  color: #fff;
}

.ciasno .rozjazd {
  grid-area: rozjazd;
  grid-template-columns: repeat(3, 1fr);
}

.ciasno .nastawnik {
  grid-area: nastawnik;
  grid-template-columns: 1fr 1fr;
}

.ciasno .rozjazd button,
.ciasno .nastawnik button {
  min-height: 66px;
}

.ciasno .nastawnik button {
  --ikona: 26px;
  flex-direction: column;
}

.lezy .pulpit {
  grid-template-areas:
    'rozjazd mozna nastawnik'
    'rozjazd reszta nastawnik';
  grid-template-columns: 204px minmax(0, 1fr) 160px;
  align-items: end;
}

.lezy .teraz-mozna,
.lezy .reszta {
  justify-self: center;
}

.lezy .reszta button {
  flex: none;
  width: 60px;
}

/* Między celem a mapką jest akurat miejsce na jeden pasek: kto jedzie i jak szybko */
.lezy .podrozni {
  position: fixed;
  top: var(--gora);
  right: calc(var(--prawo) + 156px);
  left: calc(var(--lewo) + 312px);
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 56px;
  padding-right: 84px;
}

.lezy ul {
  flex-direction: column;
  gap: 1px;
}

.lezy li {
  justify-content: flex-start;
}

.lezy .predkosc {
  position: fixed;
  top: calc(var(--gora) + 4px);
  right: calc(var(--prawo) + 160px);
  width: 72px;
  height: 48px;
}

.lezy .predkosc > span b {
  font-size: 25px;
}
</style>
