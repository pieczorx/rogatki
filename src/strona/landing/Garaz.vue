<script setup lang="ts">
import {AUTO_LIST} from '../../shared/catalog/auta.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {vehicle} from '../../shared/catalog/vehicles.ts'
import {EKSPONATY} from '../klient/landing/eksponaty.ts'
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Plakat from './Plakat.vue'

const {lang, game} = useHere()
const t = TRESC[lang]
const garaz = EKSPONATY.map(e => {
  const v = 'jazda' in e ? ITEMS.get(`gear:${e.id}`)! : 'auto' in e ? AUTO_LIST.find(a => a.id === e.id)! : vehicle(e.id)
  return {id: e.id, nazwa: game(v.name), zart: game(v.joke)}
})
// Adres sklejony w kodzie, bo wpisany wprost Vite zabrałby do swoich plików i zmienił mu nazwę
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
</script>

<template>
  <section class="rozdzial garaz" data-scena="garaz">
    <div class="ekran">
      <div class="napis">
        <h2>{{ t.garaz.tytul }}</h2>
        <p>{{ t.garaz.tekst }}</p>
      </div>
      <div v-for="(e, i) in garaz" :key="e.id" class="eksponat" :class="{jest: i === 0}" :data-eksponat="e.id">
        <Plakat :nazwa="`garaz-${e.id}`" :opis="e.nazwa" />
        <div class="o-modelu">
          <h3>{{ e.nazwa }}</h3>
          <p>{{ e.zart }}</p>
        </div>
      </div>
      <p class="obroc">{{ t.garaz.obroc }}</p>
      <div class="przyciski" role="group" :aria-label="t.garaz.wybierz">
        <button v-for="(e, i) in garaz" :key="e.id" type="button" :data-wybor="e.id" :aria-pressed="i === 0">
          <img :src="obraz(`ikona-${e.id}`)" alt="" width="160" height="96" loading="lazy" />
          <span>{{ e.nazwa }}</span>
        </button>
      </div>
    </div>
  </section>
</template>
