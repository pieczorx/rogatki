<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {RankingRow} from '../../../shared/protocol.ts'
import {lookKey} from '../../render/chars/figure.ts'
import {portrait} from '../../render/chars/portrait.ts'
import {act, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Flaga from '../Flaga.vue'
import Obraz from '../Obraz.vue'
import {zlNaMinute} from '../budynki.ts'
import {kwota, liczba} from '../slowa.ts'
import Znaczek from '../Znaczek.vue'

const rzedy = ref<RankingRow[] | null>(null)
onMounted(async () => (rzedy.value = (await act({t: 'ranking'}))?.ranking ?? []))

type Co = 'passengers' | 'money' | 'income' | 'towns'
const CO: readonly (readonly [Co, string])[] = [
  ['passengers', tr('Pasażerowie')],
  ['money', tr('Majątek')],
  ['income', tr('Czynsz')],
  ['towns', tr('Miasta')]
]
const co = ref<Co>('passengers')
const lista = computed(() => (rzedy.value ?? []).toSorted((a, b) => b[co.value] - a[co.value]).map((r, i) => ({r, nr: i + 1})))
const maks = computed(() => Math.max(1, lista.value[0]?.r[co.value] ?? 1))
const napis = (r: RankingRow): string =>
  co.value === 'money' ? kwota(r.money) : co.value === 'income' ? zlNaMinute(r.income) : liczba(r[co.value])
const mojeMiejsce = computed(() => lista.value.find(w => w.r.id === ui.me?.id)?.nr ?? 0)
/** Na podium drugie miejsce stoi z lewej, a trzecie z prawej */
const podium = computed(() => [lista.value[1], lista.value[0], lista.value[2]].filter(w => w !== undefined))
</script>

<template>
  <Arkusz :tytul="tr('Ranking')" :podtytul="mojeMiejsce ? tr('Twoje miejsce: {n}', {n: mojeMiejsce}) : undefined">
    <template #gora>
      <ol v-if="podium.length" class="podium niebo" :aria-label="tr('Podium')">
        <li v-for="{r, nr} in podium" :key="r.id" :class="[`m${nr}`, {ja: r.id === ui.me?.id}]">
          <span class="kto"><Flaga :kraj="r.country" /> {{ r.name }}<Znaczek :bilet="r.bilet" /></span>
          <b class="ile liczba">{{ napis(r) }}</b>
          <Obraz
            class="postac"
            :klucz="`podium:${lookKey(r.look)}`"
            :ksztalt="() => portrait(r.look, false)"
            widok="bok"
            :wys="86"
            :szer="86"
          />
          <span class="stopien liczba">{{ nr }}</span>
        </li>
      </ol>
      <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Według czego')">
        <button v-for="[id, nazwa] in CO" :key="id" type="button" role="tab" :data-karta="id" :aria-selected="co === id" @click="co = id">
          {{ nazwa }}
        </button>
      </nav>
    </template>
    <ol v-if="lista.length > 3" class="sekcja">
      <li v-for="{r, nr} in lista.slice(3)" :key="r.id" class="wiersz" :class="{ja: r.id === ui.me?.id}">
        <b class="nr liczba">{{ nr }}</b>
        <span class="osoba"
          ><Flaga :kraj="r.country" /> {{ r.name }}<Znaczek :bilet="r.bilet" />
          <small>{{
            r.towns && co !== 'towns'
              ? tr('poziom {n}, {ile} {ile|miasto|miasta|miast}', {n: r.level, ile: r.towns})
              : tr('poziom {n}', {n: r.level})
          }}</small></span
        >
        <b class="liczba">{{ napis(r) }}</b>
        <i :style="{width: `${(r[co] / maks) * 100}%`}" />
      </li>
    </ol>
    <p v-else class="sekcja">
      {{
        !rzedy
          ? tr('Liczymy bilety…')
          : lista.length
            ? tr('Reszta jeszcze szuka peronu.')
            : tr('Na razie pusto. Pierwszy pasażer ustawia tabelę.')
      }}
    </p>
  </Arkusz>
</template>

<style scoped>
.podium {
  display: grid;
  flex: none;
  grid-auto-columns: minmax(0, 118px);
  grid-auto-flow: column;
  justify-content: center;
  align-items: end;
  gap: 5px;
  padding: 12px 16px 0;
}

.podium li {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 0;
  color: var(--druk);
  font: 720 20px/1 var(--napis);
  text-align: center;
}

/* Stopy mają stać na wierzchu stopnia, a nie na jego krawędzi */
.postac {
  z-index: 1;
  margin-bottom: -14px;
}

@media (max-height: 520px) {
  .postac {
    display: none;
  }
}

.podium .kto {
  max-width: 100%;
  overflow-wrap: anywhere;
}

.podium .ile {
  font-size: 24px;
  font-weight: 830;
}

/* Stopień z jasnym wierzchem, jak klocek widziany lekko z góry */
.stopien {
  --lico: #b9c6de;
  --wierzch: #dbe4f2;
  display: grid;
  place-items: center;
  width: 100%;
  height: 58px;
  margin-top: 5px;
  padding-top: 13px;
  background: linear-gradient(var(--wierzch) 13px, var(--lico) 0);
  clip-path: polygon(9% 0, 91% 0, 100% 13px, 100% 100%, 0 100%, 0 13px);
  color: var(--druk);
  font: 850 38px/1 var(--napis);
}

.m1 .stopien {
  --lico: var(--zolty);
  --wierzch: #ffe08a;
  height: 88px;
}

.m3 .stopien {
  --lico: #d99a62;
  --wierzch: #efc095;
  height: 42px;
  font-size: 29px;
}

.podium .ja .kto {
  padding: 3px 9px 2px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
}

.zakladki {
  flex: none;
  padding: 0 8px;
}

.wiersz {
  position: relative;
  overflow: hidden;
  padding-bottom: 11px;
  font: 730 22px/1 var(--napis);
}

i {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 4px;
  background: var(--granat-j);
}

.nr {
  flex: none;
  min-width: 28px;
  color: var(--szary);
  font-size: 25px;
  text-align: center;
}

.osoba {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

small {
  display: block;
  margin-top: 3px;
  color: var(--szary);
  font: 580 17px/1 var(--napis);
}

.wiersz.ja {
  background: var(--zolty);
  box-shadow: 0 3px 0 var(--zolty-c);
}

.wiersz.ja :is(small, .nr) {
  color: var(--druk);
}
</style>
