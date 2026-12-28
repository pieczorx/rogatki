<script setup lang="ts">
import {useHere} from './strona.ts'
import {dateText, LABELS, legalText} from './tresc/prawne/dokument.ts'

/** Regulamin, prywatność i pliki cookie: tekst z `tresc/prawne/<język>/<strona>.md` */
const here = useHere()
const {lang, page, pick} = here
const {lead, html, chapters} = legalText(here)
const l = LABELS[lang]
</script>

<template>
  <div class="prawne">
    <header>
      <h1>{{ pick(page.title) }}</h1>
      <p class="wstep" v-html="lead" />
      <p class="data">{{ l.changed }}: <time :datetime="page.updated">{{ dateText(lang, page.updated!) }}</time></p>
    </header>
    <nav class="spis" :aria-label="l.list">
      <a v-for="c in chapters" :key="c.id" :href="`#${c.id}`">{{ c.title }}</a>
    </nav>
    <article v-html="html" />
  </div>
</template>
