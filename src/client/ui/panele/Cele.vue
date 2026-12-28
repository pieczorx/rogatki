<script setup lang="ts">
import {computed} from 'vue'
import {xpForLevel} from '../../../shared/balance.ts'
import {GOALS} from '../../../shared/goals.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import {brylaCelu, nowosci} from '../cele.ts'
import Model from '../Model.vue'
import {liczba} from '../slowa.ts'
import Tor from '../Tor.vue'

const nr = computed(() => ui.me?.goal ?? 0)
const teraz = computed(() => GOALS[nr.value])
const mam = computed(() => (teraz.value ? Math.min(teraz.value.count, Math.floor(ui.me?.stats[teraz.value.stat] ?? 0)) : 0))
const zrobione = computed(() => GOALS.slice(0, nr.value))
const potem = computed(() => GOALS.slice(nr.value + 1, nr.value + 4))

const awans = computed(() => {
  const poziom = (ui.me?.level ?? 1) + 1
  const nowe = nowosci(poziom)
  if (!nowe) return null
  const od = xpForLevel(poziom - 1)
  return {poziom, nowe, jest: (ui.me?.xp ?? 0) - od, trzeba: xpForLevel(poziom) - od}
})
</script>

<template>
  <Arkusz :tytul="tr('Cele')" :podtytul="tr('Zaliczone {n} z {z}', {n: nr, z: GOALS.length})">
    <section v-if="teraz" class="teraz plakat">
      <Bryla :znak="brylaCelu(teraz.stat)" :wys="118" wybrana />
      <div>
        <h3>{{ tr(teraz.text) }}</h3>
        <p>{{ tr(teraz.hint) }}</p>
      </div>
      <div class="postep">
        <Tor :ile="mam" :z="teraz.count" :opis="tr(teraz.text)" />
        <span class="liczba"><b>{{ liczba(mam) }}</b>/{{ liczba(teraz.count) }}</span>
        <span class="nagroda liczba">+{{ liczba(teraz.reward) }} zł</span>
      </div>
    </section>
    <section v-else class="teraz plakat">
      <Bryla znak="ranking" :wys="118" />
      <div>
        <h3>{{ tr('Wszystkie cele zaliczone') }}</h3>
        <p>{{ tr('Rozkład się skończył. Dalej jedziesz po swojemu.') }}</p>
      </div>
    </section>

    <section v-if="awans" class="sekcja">
      <h3>
        {{ tr('Poziom {n}', {n: awans.poziom}) }}
        <span class="cicho liczba">{{ tr('jeszcze {n} pkt', {n: Math.round(awans.trzeba - awans.jest)}) }}</span>
      </h3>
      <Tor :ile="awans.jest" :z="awans.trzeba" :opis="tr('Droga do poziomu {n}', {n: awans.poziom})" />
      <ul v-if="awans.nowe.narzedzia.length || awans.nowe.pojazdy.length" class="nowe" :aria-label="tr('Co odblokuje')">
        <li v-for="n in awans.nowe.narzedzia" :key="n.nazwa"><Bryla :znak="n.bryla" :wys="58" /> {{ tr(n.nazwa) }}</li>
        <li v-if="awans.nowe.pojazdy[0]">
          <Model :pojazd="awans.nowe.pojazdy[0]" :szer="112" :wys="54" przytnij />
          {{ tr('{n} {n|nowy pojazd|nowe pojazdy|nowych pojazdów}', {n: awans.nowe.pojazdy.length}) }}
        </li>
      </ul>
    </section>

    <section v-if="potem.length" class="sekcja">
      <h3>{{ tr('Potem') }}</h3>
      <ol>
        <li v-for="g in potem" :key="g.text" class="wiersz">
          <Bryla :znak="brylaCelu(g.stat)" :wys="44" /> <span class="nazwa">{{ tr(g.text) }}</span>
          <span class="nagroda liczba">+{{ liczba(g.reward) }} zł</span>
        </li>
      </ol>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Zrobione') }}</h3>
      <ol v-if="zrobione.length" class="album">
        <li v-for="g in zrobione" :key="g.text" :title="tr(g.text)"><Bryla :znak="brylaCelu(g.stat)" :wys="54" :opis="tr(g.text)" /></li>
      </ol>
      <p v-else class="cicho">{{ tr('Tu będą naklejki. Pierwsza za tory do sąsiedniej wsi.') }}</p>
    </section>
  </Arkusz>
</template>

<style scoped>
.teraz {
  --faza: 0px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 2px 14px;
  margin: 0 -16px;
  padding: 16px 18px 15px 12px;
  box-shadow: inset 0 -4px 0 var(--zolty-c);
}

.teraz .bryla {
  margin: -6px 0;
  filter: drop-shadow(0 5px 4px rgb(120 70 0 / 0.35));
}

.teraz h3 {
  margin-bottom: 6px;
  font-size: 31px;
  font-weight: 820;
  line-height: 0.95;
}

.teraz p {
  line-height: 1.3;
}

.postep {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 14px;
  padding-left: 6px;
  font: 680 21px/1 var(--napis);
}

.postep b {
  font-size: 32px;
  font-weight: 840;
}

.nagroda {
  flex: none;
  padding: 6px 10px 5px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
  font: 790 20px/1 var(--napis);
}

.wiersz {
  padding: 4px 12px 4px 7px;
  font: 700 21px/1.05 var(--napis);
}

.nazwa {
  flex: 1;
}

.nowe {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 22px;
  margin-top: 10px;
  font: 720 19px/1 var(--napis);
}

.nowe li {
  display: grid;
  align-content: end;
  justify-items: center;
  gap: 3px;
}

/* Naklejki w albumie: każda przyklejona trochę krzywo */
.album {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(66px, 1fr));
  gap: 10px;
}

.album li {
  display: grid;
  place-items: center;
  height: 66px;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  rotate: -1.6deg;
}

.album li:nth-child(3n) {
  rotate: 2.2deg;
}

.album li:nth-child(4n + 1) {
  rotate: 1deg;
}
</style>
