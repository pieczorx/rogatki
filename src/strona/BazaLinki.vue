<script setup lang="ts">
import type {Ref} from './baza/typy.ts'
import {useBaza} from './baza/uzyj.ts'
import {LABELS} from './tresc/baza.ts'

/** Odnośniki do rzeczy: ze zdjęciami na stronie rzeczy, a same nazwy na karcie */
const {refs, small, limit = 8} = defineProps<{refs: readonly Ref[]; small?: boolean; limit?: number}>()
const {say, link} = useBaza()
const all = refs.map(link)
// Chowanie jednego odnośnika pod przycisk nic by nie dało
const first = all.length > limit + 1 ? all.slice(0, limit) : all
const rest = all.slice(first.length)
</script>

<template>
  <ul :class="small ? 'nazwy' : 'linki'">
    <li v-for="l in first" :key="l.href" :class="{teren: l.ground}">
      <a :href="l.href"><img v-if="!small" :src="l.image" alt="" width="640" height="480" loading="lazy" />{{ l.name }}</a>
    </li>
  </ul>
  <details v-if="rest.length" class="reszta">
    <summary>{{ say(LABELS.seeAll, {n: rest.length}) }}</summary>
    <ul :class="small ? 'nazwy' : 'linki'">
      <li v-for="l in rest" :key="l.href" :class="{teren: l.ground}">
        <a :href="l.href"><img v-if="!small" :src="l.image" alt="" width="640" height="480" loading="lazy" />{{ l.name }}</a>
      </li>
    </ul>
  </details>
</template>
