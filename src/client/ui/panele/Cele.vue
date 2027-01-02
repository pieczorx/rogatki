<script setup lang="ts">
import {computed, ref} from 'vue'
import {xpForLevel} from '../../../shared/balance.ts'
import {chunkAt} from '../../../shared/geo.ts'
import {GOALS} from '../../../shared/goals.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {doCelu} from '../../doCelu.ts'
import {doGlownego} from '../../prowadzenie.ts'
import {samouczek} from '../../samouczek.ts'
import {actions, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import Gwiazdki from '../cele/Gwiazdki.vue'
import Kamienie from '../cele/Kamienie.vue'
import NaCzas from '../cele/NaCzas.vue'
import Rozdzial from '../cele/Rozdzial.vue'
import TrzyCele from '../cele/TrzyCele.vue'
import Tydzien from '../cele/Tydzien.vue'
import Ukryte from '../cele/Ukryte.vue'
import {brylaCelu, nowosci} from '../cele.ts'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {liczba} from '../slowa.ts'
import Tor from '../Tor.vue'

const nr = computed(() => ui.me?.goal ?? 0)
const teraz = computed(() => GOALS[nr.value])
const podtytul = computed(() =>
  teraz.value
    ? tr('Zaliczone {n} z {z}', {n: nr.value, z: GOALS.length})
    : tr('Zrobione: {n} {n|cel|cele|celów} i nie ma ostatniego', {n: GOALS.length + (ui.me?.cele.ile ?? 0)})
)
const mam = computed(() => (teraz.value ? Math.min(teraz.value.count, Math.floor(ui.me?.stats[teraz.value.stat] ?? 0)) : 0))
const zrobione = computed(() => GOALS.slice(0, nr.value))
const potem = computed(() => GOALS.slice(nr.value + 1, nr.value + 4))

/** Strzałka i słup światła wracają nad główny cel, a kamera na chwilę pokazuje to miejsce */
function prowadz(): void {
  const {at} = doCelu
  doGlownego()
  openPanel(null)
  if (at && doCelu.far > 20 && world.explored.has(chunkAt(at.x, at.y))) actions.lookAt(at.x, at.y)
}
/** Naklejka przypomina, jak zrobić to jeszcze raz */
const przypomnij = ref<string | null>(null)
const powtorka = computed(() => zrobione.value.find(g => g.id === przypomnij.value) ?? null)

const awans = computed(() => {
  const poziom = (ui.me?.level ?? 1) + 1
  const od = xpForLevel(poziom - 1)
  return {poziom, nowe: nowosci(poziom), jest: Math.max(0, (ui.me?.xp ?? 0) - od), trzeba: xpForLevel(poziom) - od}
})
</script>

<template>
  <Arkusz :tytul="tr('Cele')" :podtytul="podtytul">
    <section v-if="teraz" class="teraz plakat">
      <Bryla :znak="brylaCelu(teraz.stat)" :wys="118" wybrana />
      <div>
        <h3>{{ tr(teraz.text) }}</h3>
        <p>{{ tr(teraz.hint) }}</p>
        <p v-if="samouczek.krok" class="krok">{{ samouczek.krok.tekst }}</p>
      </div>
      <div class="postep">
        <Tor :ile="mam" :z="teraz.count" :opis="tr(teraz.text)" />
        <span class="liczba"><b>{{ liczba(mam) }}</b>/{{ liczba(teraz.count) }}</span>
        <span class="nagroda liczba">+{{ liczba(teraz.reward) }} zł</span>
      </div>
      <button v-if="doCelu.at" type="button" class="guzik prowadz" data-start @click="prowadz">
        <Ikona znak="strzalka" /> {{ tr('Pokaż mi, gdzie') }}
      </button>
    </section>
    <template v-else>
      <Rozdzial />
      <TrzyCele />
      <NaCzas />
    </template>
    <Tydzien v-if="!teraz" />

    <section class="sekcja">
      <h3>
        {{ tr('Poziom {n}', {n: awans.poziom}) }}
        <span class="cicho liczba">{{ tr('jeszcze {n} pkt', {n: Math.round(awans.trzeba - awans.jest)}) }}</span>
      </h3>
      <Tor :ile="awans.jest" :z="awans.trzeba" :opis="tr('Droga do poziomu {n}', {n: awans.poziom})" />
      <ul class="nowe" :aria-label="tr('Co odblokuje')">
        <li v-for="n in awans.nowe.narzedzia" :key="n.nazwa"><Bryla :znak="n.bryla" :wys="58" /> {{ tr(n.nazwa) }}</li>
        <li v-if="awans.nowe.pojazdy[0]">
          <Model :pojazd="awans.nowe.pojazdy[0]" :szer="112" :wys="54" przytnij />
          {{ tr('{n} {n|nowy pojazd|nowe pojazdy|nowych pojazdów}', {n: awans.nowe.pojazdy.length}) }}
        </li>
        <li v-for="l in awans.nowe.limity" :key="l.bryla"><Bryla :znak="l.bryla" :wys="58" /> {{ l.nazwa }}</li>
      </ul>
      <button type="button" class="odnosnik" @click="openPanel({kind: 'poziom'})">{{ tr('Skąd brać punkty') }}</button>
    </section>

    <template v-if="!teraz">
      <Kamienie />
      <Gwiazdki />
    </template>

    <section v-if="potem.length" class="sekcja">
      <h3>{{ tr('Potem') }}</h3>
      <ol>
        <li v-for="g in potem" :key="g.id" class="wiersz">
          <Bryla :znak="brylaCelu(g.stat)" :wys="44" /> <span class="nazwa">{{ tr(g.text) }}</span>
          <span class="nagroda liczba">+{{ liczba(g.reward) }} zł</span>
        </li>
      </ol>
    </section>

    <!-- Kto dopiero zaczyna, ma na górze jedną sprawę, a wspólny pasek niżej -->
    <Tydzien v-if="teraz" />
    <Ukryte />

    <section class="sekcja">
      <h3>{{ tr('Zrobione') }}</h3>
      <ol v-if="zrobione.length" class="album">
        <li v-for="g in zrobione" :key="g.id">
          <button
            type="button"
            :title="tr(g.text)"
            :aria-pressed="przypomnij === g.id"
            @click="przypomnij = przypomnij === g.id ? null : g.id"
          >
            <Bryla :znak="brylaCelu(g.stat)" :wys="54" :opis="tr(g.text)" />
          </button>
        </li>
      </ol>
      <p v-if="powtorka" class="powtorka" role="status"><b>{{ tr(powtorka.text) }}.</b> {{ tr(powtorka.hint) }}</p>
      <p v-if="!zrobione.length" class="cicho">{{ tr('Tu będą naklejki. Pierwsza za to, co leży w trawie.') }}</p>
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

.teraz .krok {
  margin-top: 7px;
  font-weight: 680;
}

.prowadz {
  grid-column: 1 / -1;
  justify-self: start;
  margin: 12px 0 0 6px;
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
  rotate: -1.6deg;
}

.album button {
  display: grid;
  place-items: center;
  width: 100%;
  height: 66px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.album button[aria-pressed='true'] {
  background: var(--zolty);
}

.powtorka {
  margin-top: 12px;
  line-height: 1.35;
}

.album li:nth-child(3n) {
  rotate: 2.2deg;
}

.album li:nth-child(4n + 1) {
  rotate: 1deg;
}
</style>
