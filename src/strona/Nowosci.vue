<script setup lang="ts">
import {translate} from '../shared/i18n/tlumacz.ts'
import {WERSJE} from '../shared/nowosci/index.ts'
import {glue} from './baza/slowa.ts'
import {dzienWersji, kanal, obrazekNowosci} from './nowosci.ts'
import {useHere} from './strona.ts'
import {NOWOSCI} from './tresc/nowosci.ts'
import {SHARED} from './tresc/wspolne.ts'

/** Historia zmian: te same wpisy, które gra pokazuje w swoich panelach */
const {lang, pick, game, href} = useHere()
const wersje = WERSJE.map(w => ({
  ...w,
  podpis: translate(lang, pick(NOWOSCI.version), {n: w.id, day: dzienWersji(w, lang)}),
  duze: w.nowosci.filter(n => n.wielka),
  male: w.nowosci.filter(n => !n.wielka)
}))
</script>

<template>
  <div class="nowosci">
    <header>
      <h1>{{ pick(NOWOSCI.heading) }}</h1>
      <p class="wstep">{{ glue(pick(NOWOSCI.lead)) }}</p>
      <div class="ruszaj">
        <a class="guzik" :href="href('gra')">{{ SHARED[lang].play }}</a>
        <a class="rss" :href="kanal(lang)">{{ pick(NOWOSCI.rss) }}</a>
      </div>
    </header>
    <article v-for="(w, i) in wersje" :id="w.id" :key="w.id" class="wersja">
      <h2>{{ game(w.nazwa) }}</h2>
      <time :datetime="w.dzien">{{ w.podpis }}</time>
      <p class="opis">{{ glue(game(w.opis)) }}</p>
      <ul v-if="w.duze.length" class="duze">
        <li v-for="n in w.duze" :key="n.id">
          <span class="okno"><img :src="obrazekNowosci(n.obraz)" alt="" width="640" height="480" :loading="i ? 'lazy' : undefined" /></span>
          <h3>{{ game(n.tytul) }}</h3>
          <p>{{ glue(game(n.opis)) }}</p>
        </li>
      </ul>
      <ul v-if="w.male.length" class="male">
        <li v-for="n in w.male" :key="n.id">
          <span class="okno"><img :src="obrazekNowosci(n.obraz)" alt="" width="640" height="480" loading="lazy" /></span>
          <div>
            <h3>{{ game(n.tytul) }}</h3>
            <p>{{ glue(game(n.opis)) }}</p>
          </div>
        </li>
      </ul>
    </article>
  </div>
</template>
