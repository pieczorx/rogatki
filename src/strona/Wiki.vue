<script setup lang="ts">
import {useHere} from './strona.ts'
import Szukaj from './Szukaj.vue'
import {WIKI} from './tresc/wiki.ts'
import Karta from './wiki/Karta.vue'
import {GROUPS} from './wiki/naglowek.ts'
import {needImage} from './wiki/odnosniki.ts'
import {GUIDES} from './wiki/poradniki.ts'

const {lang, href} = useHere()
const s = WIKI[lang]
const ITEMS = '/obrazy/wiki/baza.webp'
needImage(ITEMS, 'wiki')
const groups = GROUPS.map(id => ({id, ...s.groups[id], guides: GUIDES.filter(g => g.group === id)})).filter(g => g.guides.length)
</script>

<template>
  <div class="wiki">
    <header class="wejscie">
      <h1>{{ s.h1 }}</h1>
      <p class="wstep">{{ s.lead }}</p>
      <Szukaj duze />
    </header>
    <section class="wyniki" data-wyniki hidden></section>
    <div data-poradniki>
      <nav class="grupy" :aria-label="s.contents">
        <a v-for="g in groups" :key="g.id" :href="`#${g.id}`">{{ g.name }}</a>
      </nav>
      <section v-for="g in groups" :id="g.id" :key="g.id" class="grupa">
        <h2>{{ g.name }}</h2>
        <p>{{ g.about }}</p>
        <div class="karty">
          <Karta v-for="guide in g.guides" :key="guide.id" :guide="guide" level="h3" />
        </div>
      </section>
      <section class="do-bazy">
        <div>
          <h2>{{ s.items.title }}</h2>
          <p>{{ s.items.text }}</p>
          <a class="guzik" :href="href('baza')">{{ s.items.link }}</a>
        </div>
        <img :src="ITEMS" :alt="s.items.alt" width="1200" height="675" loading="lazy" />
      </section>
    </div>
  </div>
</template>
