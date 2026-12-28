<script setup lang="ts">
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'

const {lang} = useHere()
const t = TRESC[lang]
// Adres sklejony w kodzie, bo wpisany wprost Vite zabrałby do swoich plików i zmienił mu nazwę
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
</script>

<template>
  <section class="wszedzie">
    <div class="srodek">
      <h2>{{ t.wszedzie.tytul }}</h2>
      <p>{{ t.wszedzie.tekst }}</p>
      <div class="sprzet">
        <figure class="laptop">
          <img :src="obraz(`gra-komputer-${lang}`)" :alt="t.wszedzie.komputer" width="1280" height="800" loading="lazy" decoding="async" />
        </figure>
        <figure class="komorka">
          <img :src="obraz(`gra-telefon-${lang}`)" :alt="t.wszedzie.telefon" width="520" height="1125" loading="lazy" decoding="async" />
        </figure>
        <figure class="pad">
          <svg viewBox="0 0 240 160" role="img" :aria-label="t.wszedzie.pad">
            <path
              d="M58 18h34l8 10h40l8-10h34l24 20 26 84-14 24-26-4-32-38H80l-32 38-26 4-14-24 26-84z"
              fill="#f7f4ec"
              stroke="#d3c8b0"
              stroke-width="3"
            />
            <path d="M58 18h34l8 10h40l8-10h34l24 20-6 8H40l-6-8z" fill="#fff" />
            <path d="M52 52h12v-12h14v12h12v14H78v12H64V66H52z" fill="#1d3560" />
            <path d="M168 38l9 9-9 9-9-9z" fill="#45a772" />
            <path d="M168 66l9 9-9 9-9-9z" fill="#2f5190" />
            <path d="M154 52l9 9-9 9-9-9z" fill="#e2543c" />
            <path d="M182 52l9 9-9 9-9-9z" fill="#ffc83d" />
            <path d="M94 74l10 4 4 10-4 10-10 4-10-4-4-10 4-10zM146 74l10 4 4 10-4 10-10 4-10-4-4-10 4-10z" fill="#1b2338" />
            <path d="M94 80l6 2 2 6-2 6-6 2-6-2-2-6 2-6zM146 80l6 2 2 6-2 6-6 2-6-2-2-6 2-6z" fill="#3a4a74" />
            <path d="M104 36h32v24h-32z" fill="#101f3c" />
          </svg>
        </figure>
      </div>
    </div>
  </section>
</template>
