<script setup lang="ts">
import Plakat from '../landing/Plakat.vue'
import {useHere} from '../strona.ts'
import {TRESC_BILETU} from '../tresc/bilet.ts'

const {lang} = useHere()
const t = TRESC_BILETU[lang].zostaje
</script>

<template>
  <section class="zostaje">
    <Plakat nazwa="bilet-zostaje" :opis="t.obraz" />
    <div class="napis">
      <h2>{{ t.tytul }}</h2>
      <p>{{ t.tekst }}</p>
      <p>{{ t.dopisek }}</p>
    </div>
  </section>
</template>
