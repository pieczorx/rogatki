<script setup lang="ts">
import {computed, onMounted, onBeforeUnmount} from 'vue'
import {locale, tr} from '../../../shared/i18n/tlumacz.ts'
import {kartka, type Nowosc, WERSJE} from '../../../shared/nowosci/index.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {nowosciDlaMnie, obejrzane, swieze} from '../nowosci.ts'
import NowoscObraz from '../NowoscObraz.vue'
import {RODZAJE} from '../nowosciSlowa.ts'
import {pokazNowosc} from '../pokaz.ts'
import {uklad} from '../uklad.ts'

/** Co nowego: wszystkie wersje, od ostatniej, a w każdej najpierw to, co największe */
const czeka = computed(() => new Set(swieze.value.map(n => n.id)))
const wersje = WERSJE.map(w => ({
  ...w,
  kiedy: new Date(`${w.dzien}T12:00`).toLocaleDateString(locale(), {day: 'numeric', month: 'long', year: 'numeric'}),
  duze: nowosciDlaMnie(w).filter(n => n.wielka),
  male: nowosciDlaMnie(w).filter(n => !n.wielka)
})).filter(w => w.duze.length || w.male.length)
/** Liczy się raz: przy przewijaniu listy nikt nie buduje kolei */
const drogi = new Map(WERSJE.flatMap(w => w.nowosci).map((n): [Nowosc, (() => void) | null] => [n, pokazNowosc(n)]))

let zegar = 0
onMounted(() => {
  // Czego nie da się pokazać w grze, to właśnie zostało przeczytane tutaj
  zegar = window.setTimeout(() => obejrzane([...WERSJE.map(kartka), ...swieze.value.filter(n => !n.gdzie.length).map(n => n.id)]), 2500)
})
onBeforeUnmount(() => clearTimeout(zegar))
</script>

<template>
  <Arkusz :tytul="tr('Co nowego')" :podtytul="tr('Wersja {n}', {n: WERSJE[0]!.id})">
    <section v-for="w in wersje" :key="w.id" class="sekcja wersja">
      <header>
        <h3>{{ tr(w.nazwa) }}</h3>
        <time :datetime="w.dzien">{{ tr('{wersja}, {dzien}', {wersja: w.id, dzien: w.kiedy}) }}</time>
        <p>{{ tr(w.opis) }}</p>
      </header>
      <ul v-if="w.duze.length" class="duze">
        <li v-for="n in w.duze" :key="n.id" class="sciete">
          <NowoscObraz :obraz="n.obraz" :szer="uklad.ciasno ? 104 : 124" :wys="uklad.ciasno ? 92 : 104" />
          <div>
            <b v-if="czeka.has(n.id)" class="znaczek" :class="n.rodzaj">{{ RODZAJE[n.rodzaj] }}</b>
            <h4>{{ tr(n.tytul) }}</h4>
            <p>{{ tr(n.opis) }}</p>
            <button v-if="drogi.get(n)" type="button" class="guzik" @click="drogi.get(n)!()"><Ikona znak="oko" /> {{ tr('Pokaż') }}</button>
          </div>
        </li>
      </ul>
      <ul v-if="w.male.length" class="male">
        <li v-for="n in w.male" :key="n.id">
          <NowoscObraz :obraz="n.obraz" :szer="62" :wys="56" />
          <div>
            <h4>{{ tr(n.tytul) }} <b v-if="czeka.has(n.id)" class="znaczek" :class="n.rodzaj">{{ RODZAJE[n.rodzaj] }}</b></h4>
            <p>{{ tr(n.opis) }}</p>
          </div>
          <button
            v-if="drogi.get(n)"
            type="button"
            class="guzik"
            :aria-label="tr('Pokaż: {co}', {co: tr(n.tytul)})"
            @click="drogi.get(n)!()"
          >
            <Ikona znak="oko" />
          </button>
        </li>
      </ul>
    </section>
    <template v-if="swieze.length" #dol>
      <button type="button" class="guzik wszystko" @click="obejrzane([...WERSJE.map(kartka), ...swieze.map(n => n.id)])">
        <Ikona znak="gotowe" /> {{ tr('Znam już wszystko, zgaś „Nowe”') }}
      </button>
    </template>
  </Arkusz>
</template>

<style scoped>
.wersja header {
  margin-bottom: 12px;
}

.wersja h3 {
  font-size: 32px;
  line-height: 0.95;
}

time {
  color: var(--szary);
  font: 680 18px/1.3 var(--napis);
}

.wersja header p {
  margin-top: 4px;
  font-size: 16px;
}

h4 {
  margin: 0;
  font: 760 23px/1.02 var(--napis);
  text-wrap: balance;
}

li p {
  margin-top: 3px;
  font-size: 15.5px;
  line-height: 1.3;
}

.duze {
  display: grid;
  gap: 10px;
}

.duze li {
  --faza: 12px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 13px;
  padding: 10px 12px 8px 10px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.duze .znaczek {
  display: inline-block;
  margin-bottom: 5px;
}

.duze .guzik {
  margin-top: 9px;
}

.male {
  margin-top: 12px;
}

.male li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
}

.male li + li {
  border-top: 2px solid var(--papier-c);
}

.male h4 {
  font-size: 21px;
}

.male .znaczek {
  display: inline-block;
  margin-left: 4px;
  font-size: 15px;
  vertical-align: 2px;
}

.male .guzik {
  width: 46px;
  padding: 6px;
}

.wszystko {
  width: 100%;
}
</style>
