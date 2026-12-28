<script setup lang="ts">
import {useHere} from './strona.ts'
import {CONTACT} from './tresc/prawne/kontakt.ts'

const {lang, page, href, pick} = useHere()
const {lead, matters, note} = CONTACT[lang]
const address = (to: string): string => {
  const [, id, anchor = ''] = /^@([^#]+)(#.+)?$/.exec(to) ?? []
  return id ? href(id) + anchor : to
}
</script>

<template>
  <div class="kontakt">
    <h1>{{ pick(page.title) }}</h1>
    <p class="wstep">{{ lead }}</p>
    <ul class="sprawy">
      <li v-for="m in matters" :key="m.title">
        <h2>{{ m.title }}</h2>
        <p>{{ m.text }}</p>
        <a class="guzik cichy" :href="address(m.to)" :rel="m.to.startsWith('@') ? undefined : 'noopener'">{{ m.button }}</a>
      </li>
    </ul>
    <section class="skrot">
      <h2>{{ note.title }}</h2>
      <p v-for="t in note.text" :key="t">{{ t }}</p>
    </section>
  </div>
</template>
