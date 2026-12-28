<script setup lang="ts">
import {useBaza} from './baza/uzyj.ts'
import {glue} from './baza/slowa.ts'
import Ogloszenie from './Ogloszenie.vue'
import {RANKING} from './tresc/ranking.ts'
import {SHARED} from './tresc/wspolne.ts'
import Wstawka from './Wstawka.vue'

/** Najlepsi gracze: sama lista przychodzi z działającego serwera */
const {lang, pick, href, guides} = useBaza()
const reading = guides(['jak-zarobic', 'poziomy-i-cele', 'czynsz', 'miasta-i-burmistrz'])
</script>

<template>
  <div class="ranking">
    <h1>{{ pick(RANKING.heading) }}</h1>
    <p class="wstep">{{ glue(pick(RANKING.lead)) }}</p>
    <Wstawka nazwa="na-zywo" />
    <Wstawka nazwa="ranking" />
    <Ogloszenie />
    <section class="dolacz">
      <div>
        <h2>{{ pick(RANKING.joinTitle) }}</h2>
        <p>{{ glue(pick(RANKING.join)) }}</p>
      </div>
      <a class="guzik duzy" :href="href('gra')">{{ SHARED[lang].play }}</a>
    </section>
    <section v-if="reading.length" class="czytaj">
      <h2>{{ pick(RANKING.guides) }}</h2>
      <a v-for="g in reading" :key="g.href" class="guzik cichy" :href="g.href">{{ g.name }}</a>
    </section>
  </div>
</template>
