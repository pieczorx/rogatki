<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Wstawka from '../Wstawka.vue'
import Plakat from './Plakat.vue'

const {lang} = useHere()
const t = TRESC[lang]
// Adres sklejony w kodzie, bo wpisany wprost Vite zabrałby do swoich plików i zmienił mu nazwę
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
</script>

<template>
  <section class="rozdzial ludzie" data-scena="peron">
    <div class="ekran">
      <Plakat nazwa="peron" :opis="t.ludzie.obraz" />
      <div class="napis">
        <h2>{{ t.ludzie.tytul }}</h2>
        <p>{{ t.ludzie.tekst }}</p>
      </div>
    </div>
  </section>
  <section class="znajomi">
    <div class="srodek">
      <div class="teraz">
        <h2>{{ t.ludzie.naZywo }}</h2>
        <Wstawka nazwa="na-zywo" />
      </div>
      <ul class="karty">
        <li v-for="k in t.ludzie.karty" :key="k.id" :class="`karta-${k.id}`">
          <img :src="obraz(`karta-${k.id}`)" :alt="k.obraz" width="960" height="720" loading="lazy" decoding="async" />
          <div>
            <h3>{{ k.tytul }}</h3>
            <p>{{ k.tekst }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
