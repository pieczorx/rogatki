<script setup lang="ts">
import {useHere} from '../strona.ts'
import {CENA} from '../tresc/bilet.ts'
import {TRESC} from '../tresc/landing.ts'
import Plakat from './Plakat.vue'

/** Zaraz po paragonie z zerami: jedyne, co zera nie kosztuje. Obraz jest ze strony o bilecie, więc po kliknięciu już tam czeka. */
const {lang, href} = useHere()
const t = TRESC[lang].bilet
</script>

<template>
  <section class="zaproszenie">
    <Plakat nazwa="sklad-8" :opis="t.obraz" />
    <div class="karton">
      <h2>{{ t.tytul }}</h2>
      <p>{{ t.tekst }}</p>
      <div>
        <p class="kwota"><b>{{ CENA[lang] }}</b> {{ t.za }}</p>
        <a class="guzik duzy" :href="href('bilet')">{{ t.przycisk }}</a>
      </div>
    </div>
  </section>
</template>
