<script setup lang="ts">
import {zBiletem} from './baza/bilet.ts'
import {imageOf, nameOf, show} from './baza/dzialy.ts'
import {measureOf, type MeasureId} from './baza/miary.ts'
import {capital, glue} from './baza/slowa.ts'
import type {Item, Section} from './baza/typy.ts'
import {useBaza} from './baza/uzyj.ts'
import BazaLinki from './BazaLinki.vue'
import Znaczek from './bilet/Znaczek.vue'
import {LABELS} from './tresc/baza.ts'

/** Jedna rzecz w dziale. Większe prowadzą do swojej strony, a mniejsze mają na karcie wszystko, co o nich wiadomo. */
const {section, item, first} = defineProps<{section: Section; item: Item; first: boolean}>()
const {say, hrefTo} = useBaza()
const {measures} = item
const name = nameOf(say, item)
const kind = item.kind(say)
const real = item.real && say.game(item.real)
const price = measures.cena ?? measures['cena-pola']
const level = measures.poziom
const numbers = section.card
  .filter(id => measures[id] !== undefined)
  .slice(0, 2)
  .map(id => ({name: say(measureOf(id).name), value: show(say, id, measures[id]!)}))
/** Do sortowania i szukania w przeglądarce */
const data = {
  'data-grupa': item.group,
  'data-szukaj': [name, real, kind].filter(Boolean).join(' '),
  ...Object.fromEntries((Object.entries(measures) as [MeasureId, number][]).map(([id, n]) => [`data-${id}`, n]))
}
</script>

<template>
  <li v-bind="data" :id="section.pages ? undefined : item.id" :class="['karta', {teren: section.ground}]">
    <component :is="section.pages ? 'a' : 'div'" :href="section.pages ? hrefTo(section, item) : undefined">
      <img
        :src="imageOf(section, item)"
        :alt="`${name}, ${kind}`"
        width="640"
        height="480"
        :loading="first ? undefined : 'lazy'"
        :fetchpriority="first ? 'high' : undefined"
      />
      <h2>{{ name }}</h2>
      <p class="czym">
        <img v-if="item.flag" :src="`/flagi/${item.flag}.svg`" alt="" width="24" height="16" loading="lazy" />{{ capital(real ?? kind) }}
      </p>
      <p v-if="price !== undefined || level" class="cena">
        <b v-if="price !== undefined">{{ show(say, measures.cena === undefined ? 'cena-pola' : 'cena', price) }}</b>
        <b v-else>{{ say(LABELS.notForSale) }}</b>
        <span v-if="level" class="poziom">{{ say(LABELS.level, {n: level}) }}</span>
        <span v-if="zBiletem(section.id, item.id)" class="na-bilet" :title="say(LABELS.onPassLong)">
          <Znaczek />{{ say(LABELS.onPass) }}
        </span>
      </p>
      <dl v-if="numbers.length" class="liczby">
        <div v-for="n in numbers" :key="n.name">
          <dt>{{ n.name }}</dt>
          <dd>{{ n.value }}</dd>
        </div>
      </dl>
      <template v-if="!section.pages">
        <p v-if="item.joke || item.about" class="zart">{{ glue(item.joke ? say.game(item.joke) : say(item.about!)) }}</p>
        <div v-for="f in item.facts?.(say)" :key="f.name" class="fakt">
          <b>{{ f.name }}{{ f.value || f.refs ? ':' : '' }}</b> {{ f.value }}
          <BazaLinki v-if="f.refs?.length" :refs="f.refs" :limit="3" small />
        </div>
        <p v-for="m in item.marks?.(say)" :key="m.text" :class="['znak', {brak: !m.ok}]">
          <span class="slowo">{{ say(m.ok ? LABELS.yes : LABELS.no) }}</span> {{ m.text }}
        </p>
      </template>
    </component>
  </li>
</template>
