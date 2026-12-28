<script setup lang="ts">
import {useHere} from '../strona.ts'
import {thumbOf} from './odnosniki.ts'
import {type Guide, pageId} from './poradniki.ts'

/** Poradnik na liście; cała karta jest jednym odnośnikiem */
defineProps<{guide: Guide; level: 'h2' | 'h3'}>()
const {href, pick} = useHere()
</script>

<template>
  <a class="karta" :href="href(pageId(guide))">
    <img :src="thumbOf(guide.image)" alt="" width="480" height="270" loading="lazy" />
    <component :is="level">{{ pick(guide.name) }}</component>
    <p>{{ pick(guide.description) }}</p>
  </a>
</template>
