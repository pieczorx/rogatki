<script setup lang="ts">
import {REPO} from './adres.ts'
import Jezyk from './Jezyk.vue'
import {useHere} from './strona.ts'
import {SHARED} from './tresc/wspolne.ts'

const {lang, page, href} = useHere()
const s = SHARED[lang]
const main = [
  ['wiki', s.links.wiki],
  ['baza', s.links.items],
  ['ranking', s.links.ranking],
  ['bilet', s.links.pass]
] as const
const legal = [
  ['prywatnosc', s.links.privacy],
  ['regulamin', s.links.terms],
  ['cookies', s.links.cookies],
  ['kontakt', s.links.contact]
] as const
const current = (id: string): 'page' | undefined => (page.id === id || page.id.startsWith(`${id}/`) ? 'page' : undefined)
</script>

<template>
  <a class="pomin" href="#tresc">{{ s.skip }}</a>
  <header class="naglowek">
    <a class="logo" :href="href('start')" :aria-label="s.home">
      <img src="/ikona.svg" alt="" width="36" height="36" />
      <span>Rogatki</span>
    </a>
    <nav :aria-label="s.menu">
      <a v-for="[id, text] in main" :key="id" :href="href(id)" :aria-current="current(id)">{{ text }}</a>
    </nav>
    <Jezyk />
    <a class="guzik" :href="href('gra')">{{ s.play }}</a>
    <details class="menu" data-lista>
      <summary :aria-label="s.menu"><i></i></summary>
      <ul>
        <li v-for="[id, text] in main" :key="id">
          <a :href="href(id)" :aria-current="current(id)">{{ text }}</a>
        </li>
      </ul>
    </details>
  </header>
  <main id="tresc"><slot /></main>
  <footer class="stopka">
    <div class="szlaban" aria-hidden="true"></div>
    <div class="srodek">
      <div class="o-grze">
        <a class="logo" :href="href('start')" :aria-label="s.home">
          <img src="/ikona.svg" alt="" width="36" height="36" loading="lazy" />
          <span>Rogatki</span>
        </a>
        <p>{{ s.free }}</p>
        <p class="zart">{{ s.joke }}</p>
      </div>
      <nav :aria-label="s.groups.game">
        <h2>{{ s.groups.game }}</h2>
        <a :href="href('gra')">{{ s.play }}</a>
        <a :href="href('nowosci')">{{ s.links.news }}</a>
        <a :href="href('ranking')">{{ s.links.ranking }}</a>
        <a :href="href('bilet')">{{ s.links.pass }}</a>
        <a :href="REPO" rel="noopener">{{ s.links.code }}</a>
      </nav>
      <nav :aria-label="s.groups.learn">
        <h2>{{ s.groups.learn }}</h2>
        <a :href="href('wiki')">{{ s.links.wiki }}</a>
        <a :href="href('baza')">{{ s.links.items }}</a>
      </nav>
      <nav :aria-label="s.groups.legal">
        <h2>{{ s.groups.legal }}</h2>
        <a v-for="[id, text] in legal" :key="id" :href="href(id)">{{ text }}</a>
        <div v-html="'<!--wstaw:zmien-zgode-->'" />
      </nav>
    </div>
  </footer>
  <aside class="ciastka" data-ciastka hidden>
    <p>{{ s.cookies.text }} <a :href="href('cookies')">{{ s.cookies.more }}</a></p>
    <button type="button" class="guzik">{{ s.cookies.ok }}</button>
  </aside>
  <div v-html="'<!--wstaw:zgoda-->'" />
</template>
