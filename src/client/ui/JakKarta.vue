<script setup lang="ts">
import {addressOf} from '../../shared/i18n/adresy.ts'
import {lang, tr} from '../../shared/i18n/tlumacz.ts'
import {otworzWiki} from '../wiki/okno.ts'
import Ikona from './Ikona.vue'
import {MAKIETKI} from './makietki.ts'
import type {Objasnienie} from './objasnienia.ts'
import Ruch from './Ruch.vue'
import {uklad} from './uklad.ts'

/** Ruchoma makietka i dwa zdania. Kto chce więcej, ma poradnik. */
defineProps<{o: Objasnienie}>()
defineEmits<{zamknij: []}>()
</script>

<template>
  <article class="karta sciete" :aria-label="o.tytul">
    <div class="okno niebo">
      <Ruch :klucz="`jak:${o.id}`" :makietka="MAKIETKI[o.makietka]" :szer="uklad.ciasno ? 150 : 316" :wys="uklad.ciasno ? 112 : 158" />
    </div>
    <div class="slowa">
      <h3>{{ o.tytul }}</h3>
      <p>{{ o.opis }}</p>
      <!-- Kto kliknie z Ctrl albo środkowym przyciskiem, dostaje zwykłą kartę przeglądarki -->
      <a :href="addressOf(o.wiki, lang())" target="_blank" rel="noopener" @click.exact.prevent="otworzWiki(addressOf(o.wiki, lang()))">{{
        tr('Cały poradnik')
      }}</a>
    </div>
    <button type="button" class="precz" :aria-label="tr('Zamknij')" @click="$emit('zamknij')"><Ikona znak="zamknij" /></button>
  </article>
</template>

<style scoped>
.karta {
  --faza: 14px;
  position: relative;
  overflow: clip;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 3px 0 var(--linia);
  pointer-events: auto;
  animation: wpadnij 0.5s var(--sprezyna);
}

@keyframes wpadnij {
  from {
    opacity: 0;
    scale: 0.92;
    translate: 0 10px;
  }
}

.okno {
  display: grid;
  place-items: end center;
  overflow: clip;
}

.slowa {
  padding: 10px 14px 6px;
}

h3 {
  font-size: 24px;
  line-height: 1;
  text-wrap: balance;
}

p {
  margin-top: 4px;
  font-size: 16px;
  line-height: 1.3;
  text-wrap: pretty;
}

a {
  display: inline-flex;
  align-items: center;
  min-height: 38px;
  color: var(--granat-j);
  font: 720 18px/1 var(--napis);
  text-underline-offset: 3px;
}

.precz {
  --ikona: 15px;
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border: 0;
  background: none;
  color: var(--granat);
}

.precz:hover {
  color: var(--druk);
}

/* Na telefonie obrazek stoi obok zdania, bo pod spodem trzeba jeszcze widzieć tor */
.ciasno .karta {
  display: grid;
  grid-template-columns: 124px minmax(0, 1fr);
}

.ciasno .okno {
  align-items: center;
}

.ciasno .slowa {
  padding: 8px 6px 2px 10px;
}

.ciasno h3 {
  padding-right: 36px;
  font-size: 21px;
}

.ciasno p {
  font-size: 15px;
  line-height: 1.22;
}

.ciasno a {
  min-height: 44px;
  margin: -6px 0;
}
</style>
