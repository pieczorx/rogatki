<script setup lang="ts">
import {computed} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import Bryla from '../Bryla.vue'
import {brylaCelu} from '../cele.ts'
import Ikona from '../Ikona.vue'
import {liczba} from '../slowa.ts'
import Tor from '../Tor.vue'
import {tydzien, useTeraz, zaCo, zostalo} from './dalej.ts'

/** Cel, na który pracuje cały serwer. Nagrodę bierze każdy, kto dołożył swoją część. */
const teraz = useTeraz()
const moje = computed(() => {
  const t = tydzien.value!
  return t.moje >= t.prog
    ? tr('Od ciebie: {n}. Nagroda jest twoja, gdy pasek dojdzie do końca.', {n: t.moje})
    : tr('Od ciebie: {n}. Do nagrody dołóż jeszcze {z}.', {n: t.moje, z: t.prog - t.moje})
})
</script>

<template>
  <section v-if="tydzien" class="sekcja">
    <h3>{{ tr('Cel tygodnia') }} <span class="cicho liczba">{{ tr('jeszcze {czas}', {czas: zostalo(tydzien.do - teraz)}) }}</span></h3>
    <div class="tydzien tablica" :class="{zrobiony: tydzien.zrobiony}">
      <Bryla :znak="brylaCelu(tydzien.stat)" :wys="70" />
      <div>
        <h4>{{ tydzien.tekst }}</h4>
        <p>{{ tydzien.hint }}</p>
      </div>
      <div class="pasek-serwera">
        <Tor :ile="tydzien.suma" :z="tydzien.cel" :opis="tydzien.tekst" />
        <p class="liczba suma"><b>{{ liczba(tydzien.suma) }}</b> / {{ liczba(tydzien.cel) }}</p>
      </div>
      <p class="moje">
        <Ikona :znak="tydzien.moje >= tydzien.prog ? 'gotowe' : 'osoba'" />
        <span>{{
          tydzien.zrobiony && tydzien.moje >= tydzien.prog ? tr('Zrobione, także dzięki tobie. Nagroda już u ciebie.') : moje
        }}</span>
        <span class="nagroda liczba">{{ tr('+{n} pkt', {n: zaCo('tydzien').xp}) }}</span>
      </p>
    </div>
  </section>
</template>

<style scoped>
.tydzien {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 6px 12px;
  margin-bottom: 5px;
  padding: 15px 17px 15px 13px;
}

.zrobiony {
  background:
    var(--scianki) center / 100% 100%,
    #2b8056;
  box-shadow:
    inset 0 0 0 4px #2b8056,
    inset 0 0 0 5.5px rgb(255 250 235 / 0.72),
    0 5px 0 #134a30;
}

h4 {
  margin: 0 0 3px;
  font: 790 25px/0.98 var(--napis);
  text-wrap: balance;
}

p {
  font-size: 15px;
  line-height: 1.28;
}

.pasek-serwera,
.moje {
  grid-column: 1 / -1;
}

.suma {
  margin-top: 4px;
  font: 660 20px/1 var(--napis);
  text-align: right;
}

.suma b {
  color: var(--zolty);
  font-size: 29px;
  font-weight: 840;
}

.moje {
  --ikona: 19px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 9px;
  padding-top: 9px;
  border-top: 2px solid rgb(255 255 255 / 0.2);
}

.nagroda {
  padding: 5px 9px 4px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  color: var(--druk);
  font: 780 19px/1 var(--napis);
  white-space: nowrap;
}
</style>
