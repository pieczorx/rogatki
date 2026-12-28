<script setup lang="ts">
import {SECTIONS} from './baza/dzialy.ts'
import {measureOf} from './baza/miary.ts'
import {glue} from './baza/slowa.ts'
import type {Section} from './baza/typy.ts'
import {useBaza} from './baza/uzyj.ts'
import BazaKarta from './BazaKarta.vue'
import Ogloszenie from './Ogloszenie.vue'
import Okruszki from './Okruszki.vue'
import {DEPARTMENTS, LABELS} from './tresc/baza.ts'

/** Dział bazy. Bez skryptów widać wszystkie karty, a filtry włącza `klient/baza.ts`. */
const {section} = defineProps<{section: Section}>()
const {say, href, guides} = useBaza()
const text = DEPARTMENTS[section.id]
const groups = section.groups.map(g => ({...g, count: section.items.filter(i => i.group === g.id).length})).filter(g => g.count)
const sorts = section.measures
  .filter(id => new Set(section.items.map(i => i.measures[id])).size > 2)
  .flatMap(id => {
    const {name, less} = measureOf(id)
    const option = (way: 1 | -1): {value: string; text: string} => ({
      value: `${id}:${way}`,
      text: say(way > 0 ? LABELS.up : LABELS.down, {name: say(name)})
    })
    return id === 'cena' ? [option(1), option(-1)] : [option(less ? 1 : -1)]
  })
const reading = guides(section.guides)
</script>

<template>
  <div class="baza">
    <Okruszki />
    <h1>{{ say(text.name) }}</h1>
    <p class="wstep">{{ glue(say(text.lead)) }}</p>

    <form class="filtry" data-filtry>
      <fieldset v-if="groups.length > 1">
        <legend>{{ say(LABELS.kinds) }}</legend>
        <label
          ><input type="radio" name="grupa" value="" checked /><span>{{ say(LABELS.all) }} <i>{{ section.items.length }}</i></span></label
        >
        <label v-for="g in groups" :key="g.id">
          <input type="radio" name="grupa" :value="g.id" /><span>{{ say(g.name) }} <i>{{ g.count }}</i></span>
        </label>
      </fieldset>
      <label class="pole">
        <span>{{ say(LABELS.sort) }}</span>
        <select name="kolejnosc">
          <option value="">{{ say(LABELS.byGame) }}</option>
          <option value="nazwa:1">{{ say(LABELS.byName) }}</option>
          <option v-for="s in sorts" :key="s.value" :value="s.value">{{ s.text }}</option>
        </select>
      </label>
      <label v-if="section.items.length > 24" class="pole">
        <span>{{ say(LABELS.search) }}</span>
        <input type="search" name="szukaj" :placeholder="say(LABELS.searchHint)" autocomplete="off" />
      </label>
    </form>

    <ul class="karty" data-karty>
      <BazaKarta v-for="(item, at) in section.items" :key="item.id" :section="section" :item="item" :first="at < 2" />
    </ul>
    <p class="pusto" data-pusto role="status" hidden>{{ say(LABELS.none) }}</p>
    <Ogloszenie />

    <section v-if="reading.length" class="czytaj">
      <h2>{{ say(LABELS.guides) }}</h2>
      <a v-for="g in reading" :key="g.href" class="guzik cichy" :href="g.href">{{ g.name }}</a>
    </section>
    <nav class="inne" :aria-label="say(LABELS.others)">
      <h2>{{ say(LABELS.others) }}</h2>
      <a v-for="s in SECTIONS.filter(x => x.id !== section.id)" :key="s.id" :href="href(`baza/${s.id}`)">{{
        say(DEPARTMENTS[s.id].name)
      }}</a>
    </nav>
  </div>
</template>
