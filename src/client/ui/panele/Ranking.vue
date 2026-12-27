<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import type {RankingRow} from '../../../shared/protocol.ts'
import {act, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {ile, kwota, liczba} from '../slowa.ts'

const rzedy = ref<RankingRow[] | null>(null)
onMounted(async () => (rzedy.value = (await act({t: 'ranking'}))?.ranking ?? []))

type Co = 'passengers' | 'money' | 'towns'
const CO: readonly (readonly [Co, string])[] = [
  ['passengers', 'Pasażerowie'],
  ['money', 'Majątek'],
  ['towns', 'Miasta']
]
const co = ref<Co>('passengers')
const lista = computed(() => (rzedy.value ?? []).toSorted((a, b) => b[co.value] - a[co.value]))
const maks = computed(() => Math.max(1, lista.value[0]?.[co.value] ?? 1))
const napis = (r: RankingRow): string => (co.value === 'money' ? kwota(r.money) : liczba(r[co.value]))
const mojeMiejsce = computed(() => lista.value.findIndex(r => r.id === ui.me?.id))
</script>

<template>
  <Arkusz tytul="Ranking" :podtytul="mojeMiejsce >= 0 ? `Twoje miejsce: ${mojeMiejsce + 1}` : undefined">
    <template #gora>
      <nav class="zakladki" data-zakladki role="tablist" aria-label="Według czego">
        <button v-for="[id, nazwa] in CO" :key="id" type="button" role="tab" :aria-selected="co === id" @click="co = id">
          {{ nazwa }}
        </button>
      </nav>
    </template>
    <ol v-if="lista.length" class="sekcja">
      <li v-for="(r, i) in lista" :key="r.id" :class="{ja: r.id === ui.me?.id, podium: i < 3}">
        <b class="nr liczba">{{ i + 1 }}</b>
        <span class="kto"
          >{{ r.name }}
          <small>poziom {{ r.level }}{{ r.towns && co !== 'towns' ? `, ${ile(r.towns, 'miasto', 'miasta', 'miast')}` : '' }}</small></span
        >
        <b class="liczba">{{ napis(r) }}</b>
        <i :style="{width: `${(r[co] / maks) * 100}%`}" />
      </li>
    </ol>
    <p v-else class="sekcja">{{ rzedy ? 'Na razie pusto. Pierwszy pasażer ustawia tabelę.' : 'Liczymy bilety…' }}</p>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  padding: 0 8px;
}

.sekcja {
  padding-top: 6px;
}

li {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 54px;
  margin: 0 -16px;
  padding: 6px 16px 10px;
  font: 720 23px/1 var(--napis);
}

i {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 4px;
  background: var(--granat);
}

.nr {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 2px solid var(--linia);
  font-size: 22px;
}

.podium .nr {
  border-color: var(--granat);
  background: var(--granat);
  color: #fff;
}

.kto {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

small {
  display: block;
  margin-top: 3px;
  color: var(--szary);
  font: 550 17px/1 var(--napis);
}

.ja {
  background: var(--zolty);
}

.ja small {
  color: var(--druk);
}
</style>
