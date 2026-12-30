<script setup lang="ts">
import {language} from '../shared/i18n/jezyki.ts'
import Okruszki from './Okruszki.vue'
import {useHere} from './strona.ts'
import Szukaj from './Szukaj.vue'
import {SHARED} from './tresc/wspolne.ts'
import {WIKI} from './tresc/wiki.ts'
import Karta from './wiki/Karta.vue'
import {toArticle} from './wiki/markdown.ts'
import {addressFrom, needImage, thumbOf} from './wiki/odnosniki.ts'
import {type Guide, nextOf, pageId, relatedTo} from './wiki/poradniki.ts'

const props = defineProps<{guide: Guide}>()
const here = useHere()
const {lang, href, pick} = here
const s = WIKI[lang]
const {guide} = props
needImage(guide.image, here.page.id)
const {html, sections} = toArticle(guide.body[lang], addressFrom(here))
// Reklama stoi w środku tekstu, przed trzecim rozdziałem: daleko od przycisków i dopiero po czymś do czytania
const czesci = html.split(/(?=<h2)/)
const tresc = czesci.length > 3 ? [...czesci.slice(0, 3), '<!--wstaw:reklama-->', ...czesci.slice(3)].join('') : html
const next = nextOf(guide)
const related = relatedTo(guide, lang)
const updated = new Date(`${guide.updated}T12:00:00Z`).toLocaleDateString(language(lang).locale, {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
})
</script>

<template>
  <div class="wiki poradnik">
    <div class="nad">
      <Okruszki />
      <Szukaj />
    </div>
    <header>
      <h1>{{ pick(guide.title) }}</h1>
      <p class="wstep">{{ pick(guide.description) }}</p>
    </header>
    <!-- Obrazek nic nie dopowiada do tytułu, więc czytnik ekranu może go pominąć -->
    <img class="glowny" :src="guide.image" alt="" width="1200" height="675" fetchpriority="high" />
    <div class="uklad">
      <aside v-if="sections.length > 1">
        <nav class="spis" :aria-label="s.contents" data-spis>
          <p>{{ s.contents }}</p>
          <ul>
            <li v-for="h in sections" :key="h.id">
              <a :href="`#${h.id}`">{{ h.text }}</a>
            </li>
          </ul>
        </nav>
      </aside>
      <article>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="tresc" v-html="tresc" />
        <p class="zmiana">{{ s.updated }}: <time :datetime="guide.updated">{{ updated }}</time></p>
        <div class="zagraj" data-graj>
          <div>
            <p class="naglowek-zagraj">{{ s.play.title }}</p>
            <p>{{ s.play.text }}</p>
          </div>
          <a class="guzik duzy" :href="href('gra')">{{ SHARED[lang].play }}</a>
        </div>
      </article>
    </div>
    <a class="nastepny" :href="href(pageId(next))">
      <img :src="thumbOf(next.image)" alt="" width="480" height="270" loading="lazy" />
      <span>
        <small>{{ s.next }}</small>
        <b>{{ pick(next.name) }}</b>
        <span>{{ pick(next.description) }}</span>
      </span>
    </a>
    <section class="powiazane">
      <h2>{{ s.related }}</h2>
      <div class="karty">
        <Karta v-for="g in related" :key="g.id" :guide="g" level="h3" />
      </div>
    </section>
  </div>
</template>
