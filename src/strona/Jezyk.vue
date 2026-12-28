<script setup lang="ts">
import {language, LANGUAGES} from '../shared/i18n/jezyki.ts'
import {useHere} from './strona.ts'
import {SHARED} from './tresc/wspolne.ts'

/** Lista języków, a nie przełącznik: działa bez skryptów i zmieści tyle języków, ile kiedyś przybędzie */
const {lang, page, href} = useHere()
</script>

<template>
  <details class="jezyk" data-lista>
    <summary :aria-label="SHARED[lang].language">
      <img :src="`/flagi/${language(lang).flag}.svg`" alt="" width="24" height="16" />
      <span>{{ language(lang).name }}</span>
    </summary>
    <ul>
      <li v-for="l in LANGUAGES" :key="l.id">
        <a :href="href(page.id, l.id)" :hreflang="l.id" :lang="l.id" :data-jezyk="l.id" :aria-current="l.id === lang ? 'true' : undefined">
          <img :src="`/flagi/${l.flag}.svg`" alt="" width="24" height="16" loading="lazy" />
          {{ l.name }}
        </a>
      </li>
    </ul>
  </details>
</template>
