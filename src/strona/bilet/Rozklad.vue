<script setup lang="ts">
import {ROZKLAD, type Rzecz} from '../baza/bilet.ts'
import {nameOf, splitRef} from '../baza/dzialy.ts'
import {useBaza} from '../baza/uzyj.ts'
import {TRESC_BILETU} from '../tresc/bilet.ts'

/** Tablica odjazdów: co otwiera się na którym poziomie, z biletem i bez niego. Zawsze tyle, ile naprawdę jest w katalogu. */
const {say, lang, hrefTo} = useBaza()
const t = TRESC_BILETU[lang].rozklad
const wpis = (r: Rzecz): {nazwa: string; adres: string} => ({
  nazwa: nameOf(say, r.item),
  adres: hrefTo(splitRef(r.ref).section, r.item)
})
const wiersze = ROZKLAD.map(r => ({poziom: r.poziom, bilet: r.bilet.map(wpis), wolne: r.wolne.map(wpis)}))
</script>

<template>
  <section id="rozklad" class="rozklad">
    <div class="srodek">
      <h2>{{ t.tytul }}</h2>
      <p class="wstep">{{ t.tekst }}</p>
      <table class="tablica-odjazdow">
        <thead>
          <tr>
            <th scope="col">{{ t.poziom }}</th>
            <th scope="col">{{ t.bilet }}</th>
            <th scope="col">{{ t.wolne }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="w in wiersze" :key="w.poziom">
            <th scope="row">{{ w.poziom }}</th>
            <td :data-kolumna="t.bilet">
              <a v-for="r in w.bilet" :key="r.adres" :href="r.adres">{{ r.nazwa }}</a>
            </td>
            <td :data-kolumna="t.wolne">
              <a v-for="r in w.wolne" :key="r.adres" :href="r.adres">{{ r.nazwa }}</a>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="komunikat">{{ t.uwaga }}</p>
      <p class="dopisek">{{ t.dopisek }}</p>
    </div>
  </section>
</template>
