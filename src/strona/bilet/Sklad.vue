<script setup lang="ts">
import {ROZKLAD} from '../baza/bilet.ts'
import {imageOf, nameOf, show, splitRef} from '../baza/dzialy.ts'
import {glue} from '../baza/slowa.ts'
import {useBaza} from '../baza/uzyj.ts'
import {KROKOW, OKAZY} from '../klient/bilet/okazy.ts'
import Plakat from '../landing/Plakat.vue'
import {CENA, TRESC_BILETU} from '../tresc/bilet.ts'
import Wstawka from '../Wstawka.vue'
import Kup from './Kup.vue'

/**
 * Skład specjalny: przewijanie przeciąga przez przejazd wagon za wagonem, a każdy kasuje pole na karnecie przy dole ekranu.
 * Bez skryptów to zwykłe obrazy z podpisami, jeden pod drugim.
 */
const {say, lang, hrefTo} = useBaza()
const t = TRESC_BILETU[lang]
const naBilet = ROZKLAD.flatMap(r => r.bilet)
const wagony = OKAZY.map(o => {
  const {ref, item, poziom} = naBilet.find(r => r.item.id === o.id)!
  const {section} = splitRef(ref)
  return {
    id: o.id,
    poziom,
    nazwa: nameOf(say, item),
    zart: glue(say.game(item.joke!)),
    cena: show(say, 'cena', item.measures.cena!),
    adres: hrefTo(section, item),
    zdjecie: imageOf(section, item)
  }
})
</script>

<template>
  <section class="rozdzial przypiety sklad" data-scena="sklad" :style="{'--ile': KROKOW}">
    <div class="ekran">
      <div class="krok jest">
        <Plakat nazwa="sklad-1" :opis="t.hero.obraz" pilny />
        <div class="napis karton powitanie">
          <p class="kasa-nr">{{ t.hero.kasa }}</p>
          <h1>{{ t.hero.tytul }}</h1>
          <p class="zdanie">{{ t.hero.tekst }}</p>
          <dl class="rubryki">
            <div v-for="[nazwa, wpis] in t.hero.rubryki" :key="nazwa">
              <dt>{{ nazwa }}</dt>
              <dd>{{ wpis }}</dd>
            </div>
          </dl>
          <div class="do-kasy">
            <p class="kwota"><b>{{ CENA[lang] }}</b> {{ t.hero.za }}</p>
            <Kup />
          </div>
          <Wstawka nazwa="bilet" />
          <p class="pieczatka" aria-hidden="true"><b>{{ t.hero.pieczatka[0] }}</b>{{ t.hero.pieczatka[1] }}</p>
        </div>
        <p class="przewijaj" aria-hidden="true">{{ t.hero.przewijaj }}</p>
      </div>
      <div v-for="(w, i) in wagony" :key="w.id" class="krok">
        <Plakat :nazwa="`sklad-${i + 2}`" :opis="w.nazwa" />
        <div class="napis karton list">
          <p class="nadruk">{{ t.sklad.wagon }} {{ i + 1 }} <span>{{ t.sklad.od }} {{ w.poziom }}</span></p>
          <h2>{{ w.nazwa }}</h2>
          <p class="zart">{{ w.zart }}</p>
          <p class="stopka-listu">
            <span><b>{{ w.cena }}</b> {{ t.sklad.zGry }}</span> <a :href="w.adres">{{ t.sklad.baza }}</a>
          </p>
        </div>
      </div>
      <div class="krok">
        <Plakat :nazwa="`sklad-${KROKOW}`" :opis="t.koniecSkladu.obraz" />
        <div class="napis karton list">
          <h2>{{ t.koniecSkladu.tytul }}</h2>
          <p class="zart">{{ t.koniecSkladu.tekst }}</p>
          <p><a class="guzik duzy" href="#rozklad">{{ t.koniecSkladu.przycisk }}</a></p>
        </div>
      </div>
      <p class="obroc" aria-hidden="true">{{ t.sklad.obroc }}</p>
      <div class="karnet" role="group" :aria-label="t.sklad.karnet">
        <button v-for="(w, i) in wagony" :key="w.id" type="button" :data-wagon="i + 1" :aria-label="w.nazwa">
          <span class="pole"><img :src="w.zdjecie" alt="" width="640" height="480" /><i>{{ i + 1 }}</i></span>
        </button>
      </div>
    </div>
  </section>
</template>
