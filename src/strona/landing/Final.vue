<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Wstawka from '../Wstawka.vue'
import Plakat from './Plakat.vue'

const {lang, href} = useHere()
const t = TRESC[lang]
</script>

<template>
  <section class="rozdzial final" data-scena="final">
    <div class="ekran">
      <Plakat nazwa="final" :opis="t.final.obraz" />
      <div class="napis">
        <h2>{{ t.final.tytul }}</h2>
        <p class="zdanie">{{ t.final.tekst }}</p>
        <a class="guzik wielki-guzik" :href="href('gra')">{{ t.final.przycisk }} <Wstawka nazwa="online" /></a>
        <p class="dopisek">{{ t.hero.dopisek }}</p>
      </div>
    </div>
  </section>
</template>
