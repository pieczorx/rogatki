<script setup lang="ts">
import {zBiletem} from './baza/bilet.ts'
import {imageOf, nameOf, neighbours, part, show} from './baza/dzialy.ts'
import {measureOf} from './baza/miary.ts'
import {capital, glue} from './baza/slowa.ts'
import type {Item, Section} from './baza/typy.ts'
import {useBaza} from './baza/uzyj.ts'
import BazaLinki from './BazaLinki.vue'
import Znaczek from './bilet/Znaczek.vue'
import Okruszki from './Okruszki.vue'
import {LABELS} from './tresc/baza.ts'
import {SHARED} from './tresc/wspolne.ts'

/** Strona jednej rzeczy */
const {section, item} = defineProps<{section: Section; item: Item}>()
const {say, lang, href, hrefTo, guides} = useBaza()
const {measures} = item
const name = nameOf(say, item)
const kind = item.kind(say)
const real = item.real && say.game(item.real)
const has = section.measures.filter(id => measures[id] !== undefined)
const tag = measures.cena === undefined && measures['cena-pola'] !== undefined ? 'cena-pola' : 'cena'

const bars = has
  .filter(id => measureOf(id).bar)
  .map(id => ({name: say(measureOf(id).name), value: show(say, id, measures[id]!), part: part(section, id, measures[id]!)}))
const facts = [
  ...has
    .filter(id => !measureOf(id).bar && id !== tag && id !== 'poziom')
    .map(id => ({name: say(measureOf(id).name), value: show(say, id, measures[id]!)})),
  ...(item.facts?.(say) ?? [])
]
const plain = facts.filter(f => !('refs' in f))
const linked = facts.flatMap(f => ('refs' in f && f.refs?.length ? [{name: f.name, refs: f.refs}] : []))
const marks = item.marks?.(say) ?? []
const naBilet = zBiletem(section.id, item.id)
const how = [...(naBilet ? [{name: say(LABELS.howPass)}] : []), ...(item.how?.(say) ?? [])]

const row = neighbours(section, item)
/** W tabeli tylko to, czym sąsiedzi naprawdę się różnią */
const columns = section.measures.filter(id => new Set(row.map(i => i.measures[id])).size > 1).slice(0, 4)
const best = Object.fromEntries(
  columns
    .filter(id => !measureOf(id).equal)
    .map(id => {
      const all = row.flatMap(i => i.measures[id] ?? [])
      return [id, measureOf(id).less ? Math.min(...all) : Math.max(...all)]
    })
)
const reading = guides(item.guides ?? [])
</script>

<template>
  <article class="baza rzecz">
    <Okruszki />
    <header>
      <div :class="['zdjecie', {teren: section.ground}]">
        <img :src="imageOf(section, item)" :alt="`${name}, ${kind}`" width="640" height="480" fetchpriority="high" />
      </div>
      <div class="opis">
        <p class="czym"><img v-if="item.flag" :src="`/flagi/${item.flag}.svg`" alt="" width="24" height="16" />{{ capital(kind) }}</p>
        <h1>{{ name }}</h1>
        <p v-if="real" class="naprawde">{{ say(LABELS.real) }} <b>{{ real }}</b></p>
        <p v-if="item.joke || item.about" class="zart">{{ glue(item.joke ? say.game(item.joke) : say(item.about!)) }}</p>
        <p v-if="tag in measures || measures.poziom" class="cena">
          <b v-if="measures[tag] !== undefined"
            >{{ show(say, tag, measures[tag]!) }}<small v-if="tag === 'cena-pola'"> {{ say(measureOf(tag).name).toLowerCase() }}</small></b
          >
          <b v-else>{{ say(LABELS.notForSale) }}</b>
          <span v-if="measures.poziom" class="poziom">{{ say(LABELS.level, {n: measures.poziom}) }}</span>
          <a v-if="naBilet" class="na-bilet" :href="href('bilet')"><Znaczek />{{ say(LABELS.onPassLong) }}</a>
        </p>
        <a class="guzik duzy" :href="href('gra')" data-graj>{{ SHARED[lang].play }}</a>
      </div>
    </header>

    <div class="szczegoly">
      <section v-if="bars.length || plain.length">
        <h2>{{ say(LABELS.stats) }}</h2>
        <dl v-if="bars.length" class="paski">
          <div v-for="b in bars" :key="b.name">
            <dt>{{ b.name }}</dt>
            <dd>{{ b.value }}</dd>
            <i :style="{'--ile': b.part.toFixed(3)}" aria-hidden="true"></i>
          </div>
        </dl>
        <dl v-if="plain.length" class="fakty">
          <div v-for="f in plain" :key="f.name">
            <dt>{{ f.name }}</dt>
            <dd>{{ f.value }}</dd>
          </div>
        </dl>
      </section>
      <section>
        <template v-if="how.length">
          <h2>{{ say(section.ground ? LABELS.howPlace : LABELS.how) }}</h2>
          <ol class="kroki">
            <li v-for="step in how" :key="step.name">
              {{ glue(step.name) }}
              <BazaLinki v-if="step.refs?.length" :refs="step.refs" :limit="6" />
            </li>
          </ol>
        </template>
        <template v-if="marks.length">
          <h2>{{ say(LABELS.good) }}</h2>
          <ul class="znaki">
            <li v-for="m in marks" :key="m.text" :class="['znak', {brak: !m.ok}]">
              <span class="slowo">{{ say(m.ok ? LABELS.yes : LABELS.no) }}</span> {{ m.text }}
            </li>
          </ul>
        </template>
      </section>
    </div>

    <section v-for="f in linked" :key="f.name" class="powiazane">
      <h2>{{ f.name }}</h2>
      <BazaLinki :refs="f.refs" :limit="12" />
    </section>

    <section v-if="columns.length" class="porownanie">
      <h2>{{ say(LABELS.compare) }}</h2>
      <div class="przewijane" tabindex="0" role="region" :aria-label="say(LABELS.compare)">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ say(LABELS.byName) }}</th>
              <th v-for="id in columns" :key="id" scope="col">{{ say(measureOf(id).name) }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in row" :key="i.id" :class="{ten: i === item}">
              <th scope="row">
                <div>
                  <img :src="imageOf(section, i)" alt="" width="640" height="480" loading="lazy" />
                  <span v-if="i === item">{{ name }}</span>
                  <a v-else :href="hrefTo(section, i)">{{ nameOf(say, i) }}</a>
                </div>
              </th>
              <td v-for="id in columns" :key="id" :class="{najlepszy: i.measures[id] === best[id]}">
                {{ i.measures[id] === undefined ? '–' : show(say, id, i.measures[id]!) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="reading.length" class="czytaj">
      <h2>{{ say(LABELS.guides) }}</h2>
      <a v-for="g in reading" :key="g.href" class="guzik cichy" :href="g.href">{{ g.name }}</a>
    </section>
  </article>
</template>
