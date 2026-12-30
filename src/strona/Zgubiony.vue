<script setup lang="ts">
import {useHere} from './strona.ts'
import {LOST} from './tresc/prawne/zgubiony.ts'

const {lang, page, href, pick} = useHere()
const t = LOST[lang]
</script>

<template>
  <div class="zguba">
    <img src="/obrazy/404.webp" :alt="t.picture" width="1600" height="900" />
    <div class="tablica">
      <p class="numer" aria-hidden="true">404</p>
      <h1>{{ pick(page.title) }}</h1>
      <p>{{ t.text }}</p>
      <p class="guziki">
        <a class="guzik duzy" :href="href('gra')" data-graj>{{ t.play }}</a>
        <a class="guzik cichy" :href="href('wiki')">{{ t.wiki }}</a>
        <a class="guzik cichy" :href="href('start')" data-graj>{{ t.home }}</a>
      </p>
    </div>
  </div>
</template>
