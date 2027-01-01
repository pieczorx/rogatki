<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC_BILETU} from '../tresc/bilet.ts'
import Wstawka from '../Wstawka.vue'

const {lang, href} = useHere()
const t = TRESC_BILETU[lang]
</script>

<template>
  <section class="pytania">
    <div class="srodek">
      <div class="z-boku">
        <h2>{{ t.pytania.tytul }}</h2>
        <section class="kupon">
          <h3>{{ t.kod.tytul }}</h3>
          <p>{{ t.kod.tekst }}</p>
          <p class="kratki" aria-hidden="true"><span>{{ t.kod.kupon }}</span> <i v-for="n in 6" :key="n"></i></p>
        </section>
      </div>
      <div>
        <details v-for="[pytanie, odpowiedz, dopisek] in t.pytania.lista" :key="pytanie" name="pytania">
          <summary>{{ pytanie }}</summary>
          <p>{{ odpowiedz }}</p>
          <Wstawka v-if="dopisek" :nazwa="dopisek" />
        </details>
        <p>
          <a :href="href('regulamin')">{{ t.pytania.regulamin }}</a>
        </p>
      </div>
    </div>
  </section>
</template>
