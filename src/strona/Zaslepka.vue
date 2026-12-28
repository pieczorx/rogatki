<script setup lang="ts">
import {useHere} from './strona.ts'

const {page, pick} = useHere()
</script>

<template>
  <div class="tekst">
    <h1>{{ pick(page.title) }}</h1>
    <p class="wstep">{{ pick(page.description) }}</p>
  </div>
</template>
