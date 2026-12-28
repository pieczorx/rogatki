<script setup lang="ts">
import {imageOf, SECTIONS, TOTAL} from './baza/dzialy.ts'
import {useBaza} from './baza/uzyj.ts'
import {COVERS, DEPARTMENTS, LABELS} from './tresc/baza.ts'

/** Wejście do bazy: wszystkie działy ze zdjęciem i liczbą rzeczy */
const {say, href} = useBaza()
const shelves = SECTIONS.map(s => ({
  id: s.id,
  href: href(`baza/${s.id}`),
  name: say(DEPARTMENTS[s.id].name),
  count: say(LABELS.count, {n: s.items.length}),
  image: imageOf(s, s.items.find(i => i.id === COVERS[s.id]) ?? s.items[0]!),
  ground: s.ground
}))
</script>

<template>
  <div class="baza">
    <h1>{{ say(LABELS.heading) }}</h1>
    <p class="wstep">{{ say(LABELS.lead, {n: TOTAL}) }}</p>
    <ul class="dzialy">
      <li v-for="(s, at) in shelves" :key="s.id" :class="{teren: s.ground}">
        <a :href="s.href">
          <img
            :src="s.image"
            alt=""
            width="640"
            height="480"
            :loading="at > 3 ? 'lazy' : undefined"
            :fetchpriority="at ? undefined : 'high'"
          />
          <h2>{{ s.name }}</h2>
          <span>{{ s.count }}</span>
        </a>
      </li>
    </ul>
  </div>
</template>
