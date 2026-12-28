<script setup lang="ts">
import {vehicle} from '../shared/catalog/vehicles.ts'
import {AUTO_LIST} from '../shared/catalog/auta.ts'
import {EKSPONATY} from './klient/landing/eksponaty.ts'
import Plakat from './landing/Plakat.vue'
import Przypiety from './landing/Przypiety.vue'
import {useHere} from './strona.ts'
import {KONTO, TRESC} from './tresc/landing.ts'
import Wstawka from './Wstawka.vue'

const {lang, href, game} = useHere()
const t = TRESC[lang]
const kwota = new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {useGrouping: 'always'})
const garaz = EKSPONATY.map(({id, auto}) => {
  const v = auto ? AUTO_LIST.find(a => a.id === id)! : vehicle(id)
  return {id, nazwa: game(v.name), zart: game(v.joke)}
})
// Adres sklejony w kodzie, bo wpisany wprost Vite zabrałby do swoich plików i zmienił mu nazwę
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
</script>

<template>
  <section class="rozdzial hero" data-scena="hero">
    <div class="ekran">
      <Plakat nazwa="hero" :opis="t.hero.obraz" pilny />
      <div class="napis">
        <h1><span>{{ t.hero.tytul[0] }}</span>{{ ' ' }}<span>{{ t.hero.tytul[1] }}</span></h1>
        <p class="zdanie">{{ t.hero.tekst }}</p>
        <a class="guzik wielki-guzik" :href="href('gra')">{{ t.hero.przycisk }} <Wstawka nazwa="online" /></a>
        <p class="dopisek">{{ t.hero.dopisek }}</p>
      </div>
    </div>
  </section>

  <Przypiety scena="imperium" :kroki="t.imperium.kroki" :obrazy="t.imperium.obrazy" :jasne="[4]">
    <template #krok="{nr}">
      <p class="kwota" :data-stan="KONTO[nr]"><small>{{ t.imperium.konto }}</small> {{ kwota.format(KONTO[nr]!) }} zł</p>
    </template>
    <p class="kwota licznik" aria-hidden="true">
      <small>{{ t.imperium.konto }}</small> <span data-kwota>{{ kwota.format(KONTO[0]) }} zł</span>
    </p>
  </Przypiety>

  <section class="rozdzial garaz" data-scena="garaz">
    <div class="ekran">
      <div v-for="(e, i) in garaz" :key="e.id" class="eksponat" :class="{jest: i === 0}" :data-eksponat="e.id">
        <Plakat :nazwa="`garaz-${e.id}`" :opis="e.nazwa" />
        <div class="o-modelu">
          <h3>{{ e.nazwa }}</h3>
          <p>{{ e.zart }}</p>
        </div>
      </div>
      <div class="napis">
        <h2>{{ t.garaz.tytul }}</h2>
        <p>{{ t.garaz.tekst }}</p>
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

  <section class="liczby">
    <div class="srodek">
      <h2>{{ t.liczby.tytul }}</h2>
      <ul>
        <li v-for="[ile, podpis] in t.liczby.lista" :key="podpis"><b>{{ ile }}</b> <span>{{ podpis }}</span></li>
      </ul>
      <p>{{ t.liczby.dopisek }} <a :href="href('baza')">{{ t.garaz.calosc }}</a></p>
    </div>
    <div class="parada" aria-hidden="true">
      <img :src="obraz('parada-1')" alt="" width="3600" height="150" loading="lazy" />
      <img :src="obraz('parada-2')" alt="" width="3600" height="150" loading="lazy" />
    </div>
  </section>

  <Przypiety scena="podroz" :kroki="t.podroz.kroki" :obrazy="t.podroz.obrazy" :jasne="[3]" />

  <section class="rozdzial ludzie" data-scena="peron">
    <div class="ekran">
      <Plakat nazwa="peron" :opis="t.ludzie.obraz" />
      <div class="napis">
        <h2>{{ t.ludzie.tytul }}</h2>
        <p>{{ t.ludzie.tekst }}</p>
      </div>
    </div>
  </section>
  <section class="znajomi">
    <div class="srodek">
      <div class="teraz">
        <h2>{{ t.ludzie.naZywo }}</h2>
        <Wstawka nazwa="na-zywo" />
      </div>
      <ul class="karty">
        <li v-for="k in t.ludzie.karty" :key="k.id" :class="`karta-${k.id}`">
          <img :src="obraz(`karta-${k.id}`)" :alt="k.obraz" width="960" height="720" loading="lazy" decoding="async" />
          <div>
            <h3>{{ k.tytul }}</h3>
            <p>{{ k.tekst }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>

  <Przypiety scena="kraksa" :kroki="t.kraksa.kroki" :obrazy="t.kraksa.obrazy" :jasne="[0, 1, 2]">
    <template #krok="{nr}">
      <p v-if="nr === 2" class="cofnij">{{ t.kraksa.cofnij }}</p>
    </template>
  </Przypiety>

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

  <section class="pytania">
    <div class="srodek">
      <h2>{{ t.pytania.tytul }}</h2>
      <div>
        <details v-for="[pytanie, odpowiedz] in t.pytania.lista" :key="pytanie" name="pytania">
          <summary>{{ pytanie }}</summary>
          <p>{{ odpowiedz }}</p>
        </details>
        <p>
          <a :href="href('wiki')">{{ t.pytania.wiecej }}</a>
        </p>
      </div>
    </div>
  </section>

  <section class="rozdzial final" data-scena="final">
    <div class="ekran">
      <Plakat nazwa="final" :opis="t.final.obraz" />
      <div class="napis">
        <h2>{{ t.final.tytul }}</h2>
        <p class="zdanie">{{ t.final.tekst }}</p>
        <a class="guzik wielki-guzik" :href="href('gra')">{{ t.final.przycisk }} <Wstawka nazwa="online" /></a>
        <p class="dopisek">{{ t.hero.dopisek }}</p>
      </div>
    </div>
  </section>
</template>
