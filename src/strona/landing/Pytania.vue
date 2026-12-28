<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Wstawka from '../Wstawka.vue'

const {lang, href} = useHere()
const t = TRESC[lang]
</script>

<template>
  <section class="pytania">
    <div class="srodek">
      <h2>{{ t.pytania.tytul }}</h2>
      <div>
        <details v-for="[pytanie, odpowiedz, dopisek] in t.pytania.lista" :key="pytanie" name="pytania">
          <summary>{{ pytanie }}</summary>
          <p>{{ odpowiedz }}</p>
          <Wstawka v-if="dopisek" :nazwa="dopisek" />
        </details>
        <p>
          <a :href="href('wiki')">{{ t.pytania.wiecej }}</a>
        </p>
      </div>
    </div>
  </section>
</template>
