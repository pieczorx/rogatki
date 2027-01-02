<script setup lang="ts">
import {computed} from 'vue'
import {WYZWANIA} from '../../../shared/cele/czasowe.ts'
import type {Gmina} from '../../../shared/cele/typy.ts'
import {distance} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {act, openPanel, ui} from '../../state.ts'
import Bryla from '../Bryla.vue'
import {brylaCelu} from '../cele.ts'
import Ikona from '../Ikona.vue'
import {liczba, odleglosc} from '../slowa.ts'
import Tor from '../Tor.vue'
import {uklad} from '../uklad.ts'
import {naCzas, pora, useTeraz, zaCo, zostalo} from './dalej.ts'

/** Trzy sprawy z zegarem: wyzwanie, zamówienie gminy i pora roku */
const teraz = useTeraz()
const cele = computed(() => ui.me?.cele)

const wyzwanie = computed(() => {
  const w = cele.value?.wyzwanie
  const co = w && WYZWANIA[w.id]
  if (!w || !co) return null
  const biegnie = naCzas.value.find(c => c.id === 'wyzwanie')
  return {stat: co.stat, tekst: tr(co.text, {n: w.ile, m: co.minuty}), hint: tr(co.hint), ile: biegnie?.ile ?? 0, z: w.ile, do: w.do}
})
const gmina = computed(() => {
  const z = cele.value?.gmina
  return z ? {...z, far: distance(z.a.x, z.a.y, z.b.x, z.b.y)} : null
})
const czekaWyzwanie = computed(() => Math.max(0, (cele.value?.wyzwaniePo ?? 0) - teraz.value))
const czekaGmina = computed(() => Math.max(0, (cele.value?.gminaPo ?? 0) - teraz.value))
const naMapie = (m: Gmina): void => openPanel({kind: 'mapa', x: m.x, y: m.y, nazwa: m.name})
</script>

<template>
  <section class="sekcja">
    <h3>{{ tr('Z zegarem') }}</h3>
    <div class="karty">
      <article class="karta wyzwanie ciemne" :class="{biegnie: wyzwanie?.do}">
        <template v-if="wyzwanie">
          <Bryla :znak="brylaCelu(wyzwanie.stat)" :wys="64" />
          <div>
            <small>{{ tr('Wyzwanie') }}</small>
            <h4>{{ wyzwanie.tekst }}</h4>
            <p v-if="!wyzwanie.do">{{ wyzwanie.hint }}</p>
          </div>
          <div v-if="wyzwanie.do" class="tablica-czasu">
            <b class="czas liczba">{{ zostalo(wyzwanie.do - teraz) }}</b>
            <Tor class="tor-czasu" :ile="wyzwanie.ile" :z="wyzwanie.z" :opis="wyzwanie.tekst" />
            <span class="liczba ile">{{ liczba(wyzwanie.ile) }}/{{ liczba(wyzwanie.z) }}</span>
          </div>
          <div v-else class="stopka">
            <span class="nagroda liczba">{{ tr('+{n} pkt', {n: zaCo('wyzwanie').xp}) }}</span>
            <button type="button" class="guzik" @click="act({t: 'wyzwanie'})"><Ikona znak="zegar" /> {{ tr('Start') }}</button>
          </div>
        </template>
        <p v-else class="pusto"><Ikona znak="zegar" /> {{ tr('Następne wyzwanie za {czas}', {czas: zostalo(czekaWyzwanie)}) }}</p>
      </article>

      <article class="karta gmina ciemne">
        <template v-if="gmina">
          <Bryla znak="zlecenie" :wys="64" />
          <div>
            <small>{{ tr('Zamówienie gminy') }}</small>
            <h4>{{ gmina.a.name }} <Ikona znak="strzalka" class="w-prawo" /> {{ gmina.b.name }}</h4>
            <p>{{ tr('Puść kurs między nimi w 3 dni w grze, czyli w 48 minut. To {ile}.', {ile: odleglosc(gmina.far)}) }}</p>
          </div>
          <div class="stopka">
            <b v-if="gmina.do" class="czas liczba">{{ zostalo(gmina.do - teraz) }}</b>
            <span v-else class="nagroda liczba">{{ tr('+{n} pkt', {n: zaCo('gmina').xp}) }}</span>
            <button type="button" class="guzik" @click="naMapie(gmina.b)">
              <Ikona v-if="!uklad.ciasno" znak="mapa" /> {{ tr('Mapa') }}
            </button>
            <button v-if="!gmina.do" type="button" class="guzik" @click="act({t: 'zamowienie-gminy', biore: true})">
              {{ tr('Biorę') }}
            </button>
            <button type="button" class="nie" @click="act({t: 'zamowienie-gminy', biore: false})">
              {{ gmina.do ? tr('Rezygnuję') : tr('Nie teraz') }}
            </button>
          </div>
        </template>
        <p v-else class="pusto">
          <Ikona znak="miasto" />
          {{
            czekaGmina
              ? tr('Gmina odezwie się za {czas}', {czas: zostalo(czekaGmina)})
              : tr('Gmina szuka miejscowości, do której jeszcze nie jeździsz. Im więcej mapy odkryjesz, tym szybciej coś znajdzie.')
          }}
        </p>
      </article>

      <article v-if="pora" class="karta pora" :class="{gotowa: pora.gotowe}">
        <Bryla :znak="brylaCelu(pora.stat)" :wys="64" />
        <div>
          <small
            >{{ tr('Na tę porę roku') }} <span class="liczba">{{ tr('jeszcze {czas}', {czas: zostalo(pora.do - teraz)}) }}</span></small
          >
          <h4>{{ pora.tekst }}</h4>
          <p>{{ pora.gotowe ? tr('Zrobione. Następny cel przyjdzie z nową porą roku.') : pora.hint }}</p>
        </div>
        <div v-if="!pora.gotowe" class="tablica-czasu">
          <Tor class="tor-czasu" :ile="pora.ile" :z="pora.z" :opis="pora.tekst" />
          <span class="liczba ile">{{ liczba(pora.ile) }}/{{ liczba(pora.z) }}</span>
          <span class="nagroda liczba">{{ tr('+{n} pkt', {n: zaCo('pora').xp}) }}</span>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.karty {
  display: grid;
  gap: 11px;
}

.karta {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 6px 11px;
  padding: 11px 13px 12px 9px;
  border-radius: 13px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
}

.ciemne {
  background:
    var(--scianki) center / 100% 100%,
    var(--granat);
  box-shadow: 0 4px 0 var(--granat-c);
  color: #fff;
}

.wyzwanie.biegnie {
  background:
    var(--scianki) center / 100% 100%,
    var(--czerwien-c);
  box-shadow: 0 4px 0 #6d1b10;
}

/* Zielona tablica miejscowości, jak przy drodze */
.gmina {
  background:
    var(--scianki) center / 100% 100%,
    #2b8056;
  box-shadow: 0 4px 0 #134a30;
}

.gotowa {
  background: #e4f2e2;
}

small {
  display: flex;
  justify-content: space-between;
  font: 700 17px/1 var(--napis);
  opacity: 0.85;
}

h4 {
  margin: 2px 0 3px;
  font: 790 25px/0.98 var(--napis);
  text-wrap: balance;
}

.w-prawo {
  --ikona: 17px;
  display: inline-block;
  rotate: 90deg;
  translate: 0 1px;
}

p {
  font-size: 15px;
  line-height: 1.28;
}

.stopka,
.tablica-czasu {
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  align-items: center;
  gap: 8px;
  padding-left: 5px;
}

.stopka .guzik:first-of-type {
  margin-left: auto;
}

.tor-czasu {
  flex: 1;
}

.ile {
  font: 700 20px/1 var(--napis);
}

.czas {
  font: 840 34px/1 var(--napis);
}

.ciemne :deep(.tor) {
  --podklad: #d09c68;
  --szyna: #cfd8e6;
  --pusty: rgb(255 255 255 / 0.24);
}

.nagroda {
  padding: 5px 9px 4px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  color: var(--druk);
  font: 780 19px/1 var(--napis);
  white-space: nowrap;
}

.nie {
  min-height: 44px;
  padding: 4px 6px;
  border: 0;
  background: none;
  color: inherit;
  font: 690 18px/1 var(--napis);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.pusto {
  --ikona: 24px;
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: 11px;
  padding: 2px 5px;
  font: 680 19px/1.15 var(--napis);
}
</style>
