<script setup lang="ts">
import {useHere} from './strona.ts'
import {SHARED} from './tresc/wspolne.ts'

/** Ścieżka do nadrzędnych stron; te same okruszki trafiają do danych dla wyszukiwarek */
const {lang, page, href, titleOf} = useHere()
</script>

<template>
  <nav v-if="page.parents?.length" class="okruszki" :aria-label="SHARED[lang].crumbs">
    <a v-for="id in page.parents" :key="id" :href="href(id)">{{ titleOf(id) }}</a>
    <span aria-current="page">{{ titleOf(page.id) }}</span>
  </nav>
</template>
