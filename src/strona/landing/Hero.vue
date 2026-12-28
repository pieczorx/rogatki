<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Wstawka from '../Wstawka.vue'
import Plakat from './Plakat.vue'

/** Pierwszy ekran: auto stoi między rogatkami, a pociąg już widać */
const {lang, href} = useHere()
const t = TRESC[lang].hero
</script>

<template>
  <section class="rozdzial hero" data-scena="hero">
    <div class="ekran">
      <Plakat nazwa="hero" :opis="t.obraz" pilny />
      <div class="napis">
        <h1><span>{{ t.tytul[0] }}</span>{{ ' ' }}<span>{{ t.tytul[1] }}</span></h1>
        <p class="zdanie">{{ t.tekst }}</p>
        <div class="start">
          <a class="guzik wielki-guzik" :href="href('gra')">{{ t.przycisk }} <Wstawka nazwa="online" /></a>
          <p class="dopisek">{{ t.dopisek }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
