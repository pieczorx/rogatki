<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'

/** Wszystkie liczby gry na jednym paragonie, bo z paragonem nikt nie dyskutuje */
const {lang, href} = useHere()
const t = TRESC[lang].paragon
const zero = new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {minimumFractionDigits: 2}).format(0)
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
</script>

<template>
  <section class="rachunek">
    <div class="srodek">
      <div class="kasa">
        <h2>{{ t.tytul }}</h2>
        <p>{{ t.dopisek }}</p>
        <p><a :href="href('baza')">{{ t.baza }}</a></p>
      </div>
      <div class="paragon">
        <p class="glowka">Wykolejka</p>
        <p class="numer">{{ t.naglowek }} 0000001</p>
        <ul>
          <li v-for="[ile, co, uwaga] in t.lista" :key="co">
            <b>{{ ile }}</b>
            <span>{{ co }} <small>{{ uwaga }}</small></span>
            <i>{{ zero }}</i>
          </li>
        </ul>
        <p class="razem"><span>{{ t.razem }}</span> <b>{{ zero }} zł</b></p>
        <div class="kreski" aria-hidden="true"></div>
      </div>
    </div>
    <div class="parada" aria-hidden="true">
      <img :src="obraz('parada-1')" alt="" width="3600" height="150" loading="lazy" />
      <img :src="obraz('parada-2')" alt="" width="3600" height="150" loading="lazy" />
      <img :src="obraz('parada-3')" alt="" width="3600" height="150" loading="lazy" />
    </div>
  </section>
</template>
