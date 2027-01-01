<script setup lang="ts">
import {useHere} from '../strona.ts'
import {CENA, TRESC_BILETU} from '../tresc/bilet.ts'
import Wstawka from '../Wstawka.vue'
import Kup from './Kup.vue'

/** Dwa bilety obok siebie, w tej samej cenie: różnica jest tylko w tym, co dzieje się po miesiącu */
const {lang} = useHere()
const t = TRESC_BILETU[lang].kasa
</script>

<template>
  <section id="kasa" class="okienko">
    <div class="srodek">
      <h2>{{ t.tytul }}</h2>
      <p class="wstep">{{ t.tekst }}</p>
      <div class="bilety">
        <section v-for="o in t.odmiany" :key="o.nazwa" class="karton odmiana">
          <h3>{{ o.nazwa }}</h3>
          <p class="kwota"><b>{{ CENA[lang] }}</b> {{ t.za }}</p>
          <ul>
            <li v-for="punkt in o.punkty" :key="punkt">{{ punkt }}</li>
          </ul>
        </section>
      </div>
      <div class="lada">
        <Kup />
        <p>{{ t.konto }}</p>
        <Wstawka nazwa="bilet" />
      </div>
    </div>
  </section>
</template>
